import prisma from '@/lib/prisma';
import { classifyOzonStatus, mapOzonStatusToNayStatus } from '@/lib/ozonExpress';
import { recordStatusTransition, recordTimelineEvent } from '@/lib/orders/timeline';
import { createAdminNotification } from '@/lib/notificationService';
import type { AdminUserSafe } from '@/lib/auth/adminAuth';

export interface ApplyOzonStatusInput {
  order: {
    id: string;
    orderNumber: string;
    customerName: string;
    shippingCity?: string | null;
    items: string;
    total: number;
    status: string;
  };
  trackingNumber: string;
  rawStatusText: string;
  rawStatusCode?: string | null;
  comment?: string | null;
  livreurName?: string | null;
  livreurPhone?: string | null;
  source: 'webhook' | 'bulk_sync' | 'single_sync';
  actor?: AdminUserSafe | null;
  logNoteEvenIfUnchanged?: boolean;
}

export interface ApplyOzonStatusResult {
  changed: boolean;
  previousStatus: string;
  newStatus: string;
  mappedStatus: 'delivered' | 'refused' | 'returned' | 'shipped' | null;
}

const FINAL_LOCKED_STATUSES = new Set(['delivered', 'returned']);

async function adjustStockForTransition(
  itemsJson: string,
  oldStatus: string,
  newStatus: string
): Promise<void> {
  let items: Array<{ slug?: string; quantity?: number; product?: { slug?: string } }> = [];
  try {
    items = JSON.parse(itemsJson || '[]');
  } catch {
    items = [];
  }
  if (!Array.isArray(items) || items.length === 0) return;

  if (oldStatus !== 'delivered' && newStatus === 'delivered') {
    for (const item of items) {
      const slug = item?.product?.slug || item?.slug;
      const qty = Math.max(1, Number(item?.quantity) || 1);
      if (!slug) continue;
      const p = await prisma.product.findUnique({ where: { slug }, select: { id: true, stock: true } });
      if (!p) continue;
      const nextStock = Math.max(0, p.stock - qty);
      await prisma.product.update({
        where: { id: p.id },
        data: { stock: nextStock, inStock: nextStock > 0 },
      });
    }
  } else if (oldStatus === 'delivered' && (newStatus === 'returned' || newStatus === 'refused')) {
    for (const item of items) {
      const slug = item?.product?.slug || item?.slug;
      const qty = Math.max(1, Number(item?.quantity) || 1);
      if (!slug) continue;
      const p = await prisma.product.findUnique({ where: { slug }, select: { id: true, stock: true } });
      if (!p) continue;
      const nextStock = p.stock + qty;
      await prisma.product.update({
        where: { id: p.id },
        data: { stock: nextStock, inStock: nextStock > 0 },
      });
    }
  }
}

/**
 * Single source of truth for applying an Ozon Express status update onto a NAY order.
 * Handles:
 *  - Mapping Ozon French/English status codes to NAY order statuses
 *  - Updating Order.status
 *  - Adjusting inventory stock on delivered / returned transitions
 *  - Recording audit timeline events
 *  - Dispatching real-time admin notifications for delivered / refused / returned
 */
export async function applyOzonStatusUpdate(
  input: ApplyOzonStatusInput
): Promise<ApplyOzonStatusResult> {
  const {
    order,
    trackingNumber,
    rawStatusText,
    rawStatusCode,
    comment,
    livreurName,
    livreurPhone,
    source,
    actor,
  } = input;
  const label = (rawStatusText || rawStatusCode || '').trim();
  const stageMeta = classifyOzonStatus(label);
  const mappedStatus =
    mapOzonStatusToNayStatus(rawStatusText) || mapOzonStatusToNayStatus(rawStatusCode);

  const metaPayload = {
    provider: `ozon_${source}`,
    rawStatus: label,
    ozonStage: stageMeta.stage,
    rawCode: rawStatusCode || null,
    ...(livreurName ? { livreurName } : {}),
    ...(livreurPhone ? { livreurPhone } : {}),
  };

  // Check if this exact raw Ozon status / livreur info is already saved on the latest Ozon event
  let shouldLogRawMilestone = Boolean(input.logNoteEvenIfUnchanged && label);
  if (!shouldLogRawMilestone && label) {
    const lastOzonEvent = await prisma.orderTimelineEvent
      .findFirst({
        where: { orderId: order.id, trackingNumber },
        orderBy: { createdAt: 'desc' },
        select: { metadata: true, title: true },
      })
      .catch(() => null);
    let prevRaw = '';
    let prevPhone = '';
    if (lastOzonEvent?.metadata) {
      try {
        const parsedMeta = JSON.parse(lastOzonEvent.metadata);
        prevRaw = String(parsedMeta?.rawStatus || '').trim().toLowerCase();
        prevPhone = String(parsedMeta?.livreurPhone || '').trim();
      } catch {
        // Ignore
      }
    }
    const rawChanged = prevRaw !== label.toLowerCase();
    const phoneAdded = Boolean(livreurPhone && livreurPhone !== prevPhone);
    shouldLogRawMilestone = rawChanged || phoneAdded;
  }

  // Persist every new Ozon milestone (e.g. Nouveau Colis -> Ramassé -> Reçu -> Mise en distribution -> Pas de réponse)
  if (shouldLogRawMilestone && (!mappedStatus || mappedStatus === order.status || FINAL_LOCKED_STATUSES.has(order.status))) {
    const descParts: string[] = [];
    if (comment?.trim()) descParts.push(comment.trim());
    if (livreurName || livreurPhone) {
      descParts.push(
        `Livreur : ${[livreurName, livreurPhone].filter(Boolean).join(' · ')}`
      );
    }
    await recordTimelineEvent({
      orderId: order.id,
      status: 'NOTE',
      title: `Ozon Express : ${label}`,
      description: descParts.join(' — ') || `Mise à jour reçue pour le colis ${trackingNumber}.`,
      actorId: actor?.id || null,
      actorName: source === 'webhook' ? 'Ozon Express (Auto)' : actor?.name || 'Sync Ozon',
      actorRole: source === 'webhook' ? 'CARRIER' : actor?.jobTitle || actor?.role || 'STAFF',
      carrier: 'Ozon Express',
      trackingNumber,
      metadata: metaPayload,
    }).catch(() => {});
  }

  // Do not downgrade already-finalized orders automatically
  if (!mappedStatus || mappedStatus === order.status || FINAL_LOCKED_STATUSES.has(order.status)) {
    return {
      changed: false,
      previousStatus: order.status,
      newStatus: order.status,
      mappedStatus,
    };
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: mappedStatus },
  });

  await adjustStockForTransition(order.items, order.status, mappedStatus).catch((err) => {
    console.error('[OzonStatusSync] Stock adjustment failed:', err);
  });

  const sourceLabel =
    source === 'webhook'
      ? 'Webhook Ozon Express'
      : source === 'bulk_sync'
      ? 'Synchronisation auto Ozon Express'
      : 'Suivi API Ozon Express';

  const transitionDetails = [
    `${sourceLabel} : ${label}`,
    comment?.trim() ? comment.trim() : null,
    livreurName || livreurPhone
      ? `Livreur : ${[livreurName, livreurPhone].filter(Boolean).join(' · ')}`
      : null,
  ]
    .filter(Boolean)
    .join(' — ');

  await recordStatusTransition({
    orderId: order.id,
    oldStatus: order.status,
    newStatus: mappedStatus,
    actor: actor || null,
    carrier: 'Ozon Express',
    trackingNumber,
    customNote: transitionDetails,
    metadata: metaPayload,
  }).catch(() => {});

  // Real-time team alerts for key logistics outcomes
  if (mappedStatus === 'delivered' || mappedStatus === 'refused' || mappedStatus === 'returned') {
    const titleMap = {
      delivered: `Commande Livrée #${order.orderNumber} (${order.total} DH)`,
      refused: `Colis Refusé #${order.orderNumber}`,
      returned: `Colis Retourné #${order.orderNumber}`,
    };
    await createAdminNotification({
      type: 'ORDER',
      title: titleMap[mappedStatus],
      message: `Ozon Express (${trackingNumber}) : ${label} — ${order.customerName} (${order.shippingCity || 'Maroc'}).`,
      link: '/admin/orders',
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        trackingNumber,
        ozonStatus: label,
        source,
      },
    }).catch(() => {});
  }

  return {
    changed: true,
    previousStatus: order.status,
    newStatus: mappedStatus,
    mappedStatus,
  };
}
