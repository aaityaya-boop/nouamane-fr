import crypto from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requirePermission, requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import { recordStatusTransition, generateFallbackTimeline } from '@/lib/orders/timeline';
import { createAdminNotification } from '@/lib/notificationService';
import { validateAndNormalizePhone } from '@/lib/phone';
import {
  classifyOzonStatus,
  createOzonDeliveryNoteForParcels,
  createOzonParcel,
  getOzonConfig,
} from '@/lib/ozonExpress';

const ALLOWED_MANUAL_SOURCES = new Set([
  'whatsapp',
  'instagram',
  'tiktok',
  'phone',
  'boutique',
  'other',
]);

const SOURCE_LABELS_FR: Record<string, string> = {
  website: 'Site Web',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  phone: 'Téléphone',
  boutique: 'Boutique',
  other: 'Autre canal',
};

const extractOrderSource = (
  timeline: Array<{ metadata?: string | null; title?: string | null }> | undefined
): string => {
  if (!Array.isArray(timeline) || timeline.length === 0) return 'website';
  for (const ev of timeline) {
    if (ev?.metadata) {
      try {
        const meta = typeof ev.metadata === 'string' ? JSON.parse(ev.metadata) : ev.metadata;
        if (meta && typeof meta.source === 'string' && meta.source.trim()) {
          return meta.source.trim().toLowerCase();
        }
      } catch {
        // Ignore malformed metadata
      }
    }
  }
  return 'website';
};

const extractOzonSnapshot = (
  timeline: Array<{ metadata?: string | null; carrier?: string | null; trackingNumber?: string | null }> | undefined
) => {
  let ozonStatus: string | null = null;
  let ozonStage: string | null = null;
  let livreurName: string | null = null;
  let livreurPhone: string | null = null;
  if (!Array.isArray(timeline) || timeline.length === 0) {
    return { ozonStatus, ozonStage, livreurName, livreurPhone };
  }
  for (let i = timeline.length - 1; i >= 0; i--) {
    const ev = timeline[i];
    if (!ev?.metadata) continue;
    try {
      const meta = typeof ev.metadata === 'string' ? JSON.parse(ev.metadata) : ev.metadata;
      if (!ozonStatus && typeof meta?.rawStatus === 'string' && meta.rawStatus.trim()) {
        ozonStatus = meta.rawStatus.trim();
        ozonStage =
          typeof meta?.ozonStage === 'string' && meta.ozonStage.trim()
            ? meta.ozonStage.trim()
            : classifyOzonStatus(ozonStatus).stage;
      }
      if (!livreurName && typeof meta?.livreurName === 'string' && meta.livreurName.trim()) {
        livreurName = meta.livreurName.trim();
      }
      if (!livreurPhone && typeof meta?.livreurPhone === 'string' && meta.livreurPhone.trim()) {
        livreurPhone = meta.livreurPhone.trim();
      }
      if (ozonStatus && livreurName && livreurPhone) break;
    } catch {
      // Ignore malformed metadata
    }
  }
  return { ozonStatus, ozonStage, livreurName, livreurPhone };
};

const extractLatestLogistics = (timeline: Array<{ carrier?: string | null; trackingNumber?: string | null }> | undefined) => {
  if (!Array.isArray(timeline) || timeline.length === 0) {
    return { carrier: null as string | null, trackingNumber: null as string | null };
  }
  let carrier: string | null = null;
  let trackingNumber: string | null = null;
  for (let i = timeline.length - 1; i >= 0; i--) {
    if (!carrier && timeline[i]?.carrier) carrier = timeline[i].carrier || null;
    if (!trackingNumber && timeline[i]?.trackingNumber) trackingNumber = timeline[i].trackingNumber || null;
    if (carrier && trackingNumber) break;
  }
  return { carrier, trackingNumber };
};

export async function GET(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'orders.view');
    if (errorResponse) return errorResponse;

    const [orders, products] = await Promise.all([
      prisma.order.findMany({
        include: {
          timeline: {
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        select: {
          id: true,
          slug: true,
          name: true,
          sku: true,
          images: true,
          stock: true,
          brandLabel: true,
          subcategoryLabel: true,
        },
      }),
    ]);

    const getPrimaryImage = (rawImages: string | null | undefined): string | null => {
      if (!rawImages) return null;
      try {
        const parsed = JSON.parse(rawImages);
        if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
          return parsed[0];
        }
      } catch {
        if (typeof rawImages === 'string' && rawImages.trim().startsWith('/')) {
          return rawImages.trim();
        }
      }
      return null;
    };

    const byId = new Map<number, (typeof products)[number]>();
    const bySlug = new Map<string, (typeof products)[number]>();
    const bySku = new Map<string, (typeof products)[number]>();
    const byName = new Map<string, (typeof products)[number]>();

    for (const p of products) {
      byId.set(p.id, p);
      if (p.slug) bySlug.set(p.slug.toLowerCase(), p);
      if (p.sku) bySku.set(p.sku.toLowerCase(), p);
      if (p.name) byName.set(p.name.trim().toLowerCase(), p);
    }

    const phoneOrderCounts = new Map<string, number>();
    const emailOrderCounts = new Map<string, number>();
    for (const o of orders) {
      const ph = (o.customerPhone || '').replace(/\D/g, '').slice(-9);
      if (ph) phoneOrderCounts.set(ph, (phoneOrderCounts.get(ph) || 0) + 1);
      const em = (o.customerEmail || '').trim().toLowerCase();
      if (em) emailOrderCounts.set(em, (emailOrderCounts.get(em) || 0) + 1);
    }

    // Attach enriched timeline, real product bottle images & stock, and customer order frequency
    const enrichedOrders = orders.map((order) => {
      const timeline = order.timeline && order.timeline.length > 0
        ? order.timeline
        : generateFallbackTimeline(order);

      let parsedItems: any[] = [];
      try {
        parsedItems = JSON.parse(order.items || '[]');
      } catch {
        parsedItems = [];
      }

      const enrichedItems = parsedItems.map((item: any) => {
        const itemId = Number(item.productId || item.id || item.product?.id || 0);
        const itemSku = (item.sku || item.product?.sku || '').toString().trim().toLowerCase();
        const itemSlug = (item.slug || item.product?.slug || '').toString().trim().toLowerCase();
        const itemName = (item.name || item.product?.name || '').toString().trim().toLowerCase();

        const matched =
          (itemId ? byId.get(itemId) : undefined) ||
          (itemSku ? bySku.get(itemSku) : undefined) ||
          (itemSlug ? bySlug.get(itemSlug) : undefined) ||
          (itemName ? byName.get(itemName) : undefined);

        const resolvedImage =
          item.image ||
          item.product?.image ||
          getPrimaryImage(matched?.images) ||
          null;

        return {
          ...item,
          image: resolvedImage,
          slug: item.slug || matched?.slug || null,
          sku: item.sku || matched?.sku || null,
          brandLabel: matched?.brandLabel || item.brandLabel || null,
          categoryLabel: matched?.subcategoryLabel || null,
          currentStock: typeof matched?.stock === 'number' ? matched.stock : null,
        };
      });

      const phKey = (order.customerPhone || '').replace(/\D/g, '').slice(-9);
      const emKey = (order.customerEmail || '').trim().toLowerCase();
      const customerOrdersCount = Math.max(
        phKey ? phoneOrderCounts.get(phKey) || 1 : 1,
        emKey ? emailOrderCounts.get(emKey) || 1 : 1
      );

      const logistics = extractLatestLogistics(timeline);
      const orderSource = extractOrderSource(timeline);
      const ozonSnap = extractOzonSnapshot(timeline);

      return {
        ...order,
        timeline,
        enrichedItems,
        customerOrdersCount,
        orderSource,
        ...(ozonSnap.ozonStatus ? { ozonStatus: ozonSnap.ozonStatus } : {}),
        ...(ozonSnap.ozonStage ? { ozonStage: ozonSnap.ozonStage } : {}),
        ...(ozonSnap.livreurName ? { livreurName: ozonSnap.livreurName } : {}),
        ...(ozonSnap.livreurPhone ? { livreurPhone: ozonSnap.livreurPhone } : {}),
        ...(logistics.carrier ? { carrier: logistics.carrier } : {}),
        ...(logistics.trackingNumber ? { trackingNumber: logistics.trackingNumber } : {}),
      };
    });

    return NextResponse.json(enrichedOrders);
  } catch (error) {
    console.error('Error fetching admin orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

/**
 * POST /api/admin/orders
 * Creates a manual order directly from the Admin Panel (WhatsApp, Instagram, TikTok, Phone, Boutique).
 */
export async function POST(request: Request) {
  try {
    const { user: admin, errorResponse } = await requireAnyPermission(request, [
      'orders.create',
      'orders.edit',
      'orders.confirm',
    ]);
    if (errorResponse || !admin) return errorResponse!;

    const body = await request.json();
    const {
      source,
      customerName,
      customerPhone,
      customerEmail,
      shippingCity,
      shippingAddress,
      shippingPostalCode,
      casablancaSectorId,
      casablancaSectorLabel,
      items,
      shippingCost,
      discount,
      paidAmount,
      advancePaymentMethod,
      paymentMethod,
      notes,
      initialStatus,
      pushToOzon,
    } = body || {};

    const cleanSource = String(source || 'whatsapp').trim().toLowerCase();
    const orderSource = ALLOWED_MANUAL_SOURCES.has(cleanSource) ? cleanSource : 'whatsapp';
    const sourceLabel = SOURCE_LABELS_FR[orderSource] || 'WhatsApp';

    const cleanName = typeof customerName === 'string' ? customerName.replace(/\s+/g, ' ').trim() : '';
    const cleanEmail = typeof customerEmail === 'string' ? customerEmail.trim().toLowerCase() : '';
    const cleanCity = typeof shippingCity === 'string' ? shippingCity.trim() : '';
    const cleanAddressBase =
      typeof shippingAddress === 'string' ? shippingAddress.replace(/\s+/g, ' ').trim() : '';
    const cleanPostal =
      typeof shippingPostalCode === 'string' ? shippingPostalCode.trim() : '';
    const cleanNotes = typeof notes === 'string' ? notes.trim().slice(0, 400) : '';

    if (cleanName.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Le nom complet du client est requis (min. 2 caractères).' },
        { status: 400 }
      );
    }

    const phoneRes = validateAndNormalizePhone(String(customerPhone || ''));
    if (!phoneRes.isValid) {
      return NextResponse.json(
        {
          success: false,
          error:
            phoneRes.error ||
            'Numéro de téléphone invalide (ex : 06XXXXXXXX ou 07XXXXXXXX).',
        },
        { status: 400 }
      );
    }
    const normalizedPhone = phoneRes.normalized;

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: 'Adresse email invalide (ou laissez le champ vide).' },
        { status: 400 }
      );
    }

    if (!cleanCity) {
      return NextResponse.json(
        { success: false, error: 'La ville de livraison est obligatoire.' },
        { status: 400 }
      );
    }

    const cleanSectorLabel =
      typeof casablancaSectorLabel === 'string' ? casablancaSectorLabel.trim() : '';
    const cleanSectorId =
      casablancaSectorId !== undefined && casablancaSectorId !== null
        ? String(casablancaSectorId).trim()
        : '';

    const fullAddress =
      cleanCity.toLowerCase().includes('casa') &&
      cleanSectorLabel &&
      !cleanAddressBase.toLowerCase().includes(cleanSectorLabel.toLowerCase())
        ? `${cleanAddressBase}${cleanAddressBase ? ', ' : ''}${cleanSectorLabel}`
        : cleanAddressBase;

    if (fullAddress.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Veuillez saisir l’adresse complète du client.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Ajoutez au moins un parfum à la commande.' },
        { status: 400 }
      );
    }

    const normalizedItems = items
      .map((it: any) => {
        const name = String(it?.name || '').trim();
        const quantity = Math.max(1, Math.min(50, Math.floor(Number(it?.quantity) || 1)));
        const price = Math.max(0, Number(it?.price) || 0);
        if (!name) return null;
        return {
          ...(Number(it?.id) > 0 ? { id: Number(it.id) } : {}),
          ...(it?.sku ? { sku: String(it.sku).trim() } : {}),
          ...(it?.slug ? { slug: String(it.slug).trim() } : {}),
          name,
          quantity,
          price,
          size: String(it?.size || '100ml').trim() || '100ml',
          ...(it?.image ? { image: String(it.image).trim() } : {}),
          ...(it?.brandLabel ? { brandLabel: String(it.brandLabel).trim() } : {}),
        };
      })
      .filter(Boolean) as Array<{
      id?: number;
      sku?: string;
      slug?: string;
      name: string;
      quantity: number;
      price: number;
      size: string;
      image?: string;
      brandLabel?: string;
    }>;

    if (normalizedItems.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Aucun article valide trouvé dans la commande.' },
        { status: 400 }
      );
    }

    const subtotal =
      Math.round(
        normalizedItems.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100
      ) / 100;
    const cleanShipping = Math.max(0, Math.round((Number(shippingCost) || 0) * 100) / 100);
    const cleanDiscount = Math.min(
      subtotal,
      Math.max(0, Math.round((Number(discount) || 0) * 100) / 100)
    );
    const total = Math.max(0, Math.round((subtotal - cleanDiscount + cleanShipping) * 100) / 100);
    const cleanPaid = Math.min(total, Math.max(0, Math.round((Number(paidAmount) || 0) * 100) / 100));
    const paymentStatus =
      cleanPaid >= total && total > 0 ? 'paid' : cleanPaid > 0 ? 'partial' : 'unpaid';

    const allowedStatus = initialStatus === 'processing' ? 'processing' : 'pending';
    const orderNumber = `NF-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(100, 1000)}`;

    // Link existing customer by last 9 phone digits or email if available
    const phoneSuffix = normalizedPhone.replace(/\D/g, '').slice(-9);
    let linkedCustomerId: string | null = null;
    if (cleanEmail) {
      const byEmail = await prisma.customer.findFirst({
        where: { email: cleanEmail },
        select: { id: true },
      });
      if (byEmail) linkedCustomerId = byEmail.id;
    }
    if (!linkedCustomerId && phoneSuffix.length >= 8) {
      const byPhone = await prisma.customer.findFirst({
        where: { phone: { endsWith: phoneSuffix } },
        select: { id: true },
      });
      if (byPhone) linkedCustomerId = byPhone.id;
    }

    const createdOrder = await prisma.order.create({
      data: {
        orderNumber,
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: normalizedPhone,
        shippingAddress: fullAddress,
        shippingCity: cleanCity,
        shippingPostalCode: cleanPostal,
        paymentMethod: paymentMethod === 'transfer' ? 'transfer' : 'cod',
        items: JSON.stringify(normalizedItems),
        subtotal,
        shippingCost: cleanShipping,
        discount: cleanDiscount > 0 ? cleanDiscount : null,
        total,
        paidAmount: cleanPaid,
        paymentStatus,
        advancePaymentMethod:
          cleanPaid > 0 && typeof advancePaymentMethod === 'string'
            ? advancePaymentMethod.trim()
            : null,
        paymentNotes: cleanNotes || null,
        status: allowedStatus,
        customerId: linkedCustomerId,
        timeline: {
          create: {
            status: allowedStatus,
            title: `Commande créée via ${sourceLabel}`,
            description: `${allowedStatus === 'processing' ? 'Confirmée et mise en préparation.' : 'En attente de traitement.'}${cleanNotes ? ` Note : ${cleanNotes}` : ''}`,
            actorId: admin.id,
            actorName: admin.name || 'Admin NAY',
            actorRole: admin.jobTitle || admin.role || 'STAFF',
            metadata: JSON.stringify({
              source: orderSource,
              createdManually: true,
              ...(cleanSectorId ? { ozonCityId: cleanSectorId } : {}),
            }),
          },
        },
      },
      include: {
        timeline: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    // Optional immediate dispatch to Ozon Express when logged as confirmed/processing
    let ozonAutoPush: {
      success: boolean;
      trackingNumber?: string;
      blRef?: string | null;
      cityMatched?: string;
      error?: string;
    } | null = null;

    if (allowedStatus === 'processing' && pushToOzon === true) {
      try {
        const { config: ozonCfg } = await getOzonConfig();
        if (ozonCfg.enabled && ozonCfg.customerId && ozonCfg.apiKey) {
          const totalQty =
            normalizedItems.reduce((sum, it) => sum + it.quantity, 0) || 1;
          const productSummary = normalizedItems
            .map((it) => `${it.quantity}x ${it.name}`)
            .join(', ');
          const codRemaining = Math.max(0, total - cleanPaid);

          const parcelRes = await createOzonParcel({
            orderNumber: createdOrder.orderNumber,
            receiverName: cleanName,
            receiverPhone: normalizedPhone,
            city: cleanCity,
            cityId: cleanSectorId || null,
            address: fullAddress,
            codPrice: codRemaining,
            declaredValue: total,
            productName: productSummary,
            quantity: totalQty,
            note: cleanNotes || undefined,
          });

          if (parcelRes.ok) {
            const blRes = await createOzonDeliveryNoteForParcels([
              parcelRes.trackingNumber,
            ]).catch(() => null);
            const blRef = blRes && blRes.ok ? blRes.ref : null;
            ozonAutoPush = {
              success: true,
              trackingNumber: parcelRes.trackingNumber,
              blRef,
              cityMatched: parcelRes.cityMatched,
            };
            const ev = await prisma.orderTimelineEvent.create({
              data: {
                orderId: createdOrder.id,
                status: allowedStatus,
                title: blRef
                  ? `Colis & BL créés sur Ozon Express (${blRef})`
                  : 'Colis créé automatiquement sur Ozon Express',
                description: `N° de suivi : ${parcelRes.trackingNumber}${blRef ? ` · BL : ${blRef}` : ''} · Ville Ozon : ${parcelRes.cityMatched} · COD : ${codRemaining} MAD`,
                actorId: admin.id,
                actorName: admin.name || 'Admin NAY',
                actorRole: admin.jobTitle || admin.role || 'STAFF',
                carrier: 'Ozon Express',
                trackingNumber: parcelRes.trackingNumber,
                metadata: JSON.stringify({
                  provider: 'ozon_express_manual_create',
                  cityId: parcelRes.cityId,
                  cityMatched: parcelRes.cityMatched,
                  deliveryPrice: parcelRes.deliveryPrice,
                  codAmount: codRemaining,
                  ...(blRef ? { blRef } : {}),
                }),
              },
            });
            createdOrder.timeline.push(ev);
          } else {
            ozonAutoPush = { success: false, error: parcelRes.message };
            const ev = await prisma.orderTimelineEvent
              .create({
                data: {
                  orderId: createdOrder.id,
                  status: allowedStatus,
                  title: 'Échec envoi auto Ozon Express',
                  description: parcelRes.message,
                  actorId: admin.id,
                  actorName: admin.name || 'Admin NAY',
                  actorRole: admin.jobTitle || admin.role || 'STAFF',
                },
              })
              .catch(() => null);
            if (ev) createdOrder.timeline.push(ev);
          }
        } else {
          ozonAutoPush = {
            success: false,
            error: "Ozon Express n'est pas actif ou configuré.",
          };
        }
      } catch {
        ozonAutoPush = {
          success: false,
          error: 'Erreur technique lors de l’envoi vers Ozon Express.',
        };
      }
    }

    createAdminNotification({
      type: 'ORDER',
      title: `Commande ${sourceLabel} #${createdOrder.orderNumber} (${total} DH)`,
      message: `${cleanName} (${cleanCity}) — ajoutée par ${admin.name || 'Équipe NAY'}.`,
      link: '/admin/orders',
      metadata: {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        source: orderSource,
      },
    }).catch(() => {});

    const logistics = extractLatestLogistics(createdOrder.timeline);

    return NextResponse.json(
      {
        success: true,
        order: {
          ...createdOrder,
          orderSource,
          enrichedItems: normalizedItems,
          customerOrdersCount: 1,
          ...(logistics.carrier ? { carrier: logistics.carrier } : {}),
          ...(logistics.trackingNumber ? { trackingNumber: logistics.trackingNumber } : {}),
        },
        ozonAutoPush,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating manual admin order:', error);
    return NextResponse.json(
      { success: false, error: 'Impossible de créer la commande.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const { user: admin, errorResponse } = await requireAnyPermission(request, [
      'orders.edit',
      'orders.change_status',
      'orders.confirm',
      'orders.prepare',
      'orders.cancel',
      'orders.refund',
    ]);
    if (errorResponse || !admin) return errorResponse!;

    const body = await request.json();
    const { id, status, customerName, city, total, carrier, trackingNumber, customNote, actorNameOverride } = body;

    if (!id) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    const currentOrder = await prisma.order.findUnique({
      where: { id },
      include: { timeline: true },
    });

    if (!currentOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Logic for Stock update
    if (status && status !== currentOrder.status) {
      const oldStatus = currentOrder.status;
      const newStatus = status;

      if (oldStatus !== 'delivered' && newStatus === 'delivered') {
        // Withdraw stock
        const items = JSON.parse(currentOrder.items || '[]');
        for (const item of items) {
          const productSlug = item.product?.slug || item.slug;
          const qty = item.quantity || 1;
          if (productSlug) {
            const p = await prisma.product.findUnique({ where: { slug: productSlug } });
            if (p) {
              const newStock = Math.max(0, p.stock - qty);
              await prisma.product.update({
                where: { id: p.id },
                data: { stock: newStock, inStock: newStock > 0 },
              });
            }
          }
        }
      } else if (oldStatus === 'delivered' && (newStatus === 'returned' || newStatus === 'refused')) {
        // Restore stock
        const items = JSON.parse(currentOrder.items || '[]');
        for (const item of items) {
          const productSlug = item.product?.slug || item.slug;
          const qty = item.quantity || 1;
          if (productSlug) {
            const p = await prisma.product.findUnique({ where: { slug: productSlug } });
            if (p) {
              const newStock = p.stock + qty;
              await prisma.product.update({
                where: { id: p.id },
                data: { stock: newStock, inStock: newStock > 0 },
              });
            }
          }
        }
      }

      // Record timeline transition event
      const effectiveActor = admin || (actorNameOverride ? {
        id: 'manual',
        name: actorNameOverride,
        role: 'STAFF',
        jobTitle: 'Équipe NAY',
        status: 'ACTIVE',
        avatar: null,
      } as any : null);

      await recordStatusTransition({
        orderId: currentOrder.id,
        oldStatus,
        newStatus,
        actor: effectiveActor,
        carrier,
        trackingNumber,
        customNote,
      });
    }

    const effectiveTotal = total !== undefined ? Number(total) : currentOrder.total;
    let computedPaymentStatus = body.paymentStatus;
    let parsedPaidAmount: number | undefined = undefined;

    if (body.paidAmount !== undefined) {
      parsedPaidAmount = Math.max(0, Number(body.paidAmount) || 0);
      if (!computedPaymentStatus) {
        if (parsedPaidAmount >= effectiveTotal && effectiveTotal > 0) {
          computedPaymentStatus = 'paid';
        } else if (parsedPaidAmount > 0) {
          computedPaymentStatus = 'partial';
        } else {
          computedPaymentStatus = 'unpaid';
        }
      }

      // Record payment event in timeline if changed
      if (parsedPaidAmount !== (currentOrder.paidAmount || 0)) {
        const remaining = Math.max(0, effectiveTotal - parsedPaidAmount);
        const paymentTitle = parsedPaidAmount >= effectiveTotal
          ? 'Commande intégralement réglée'
          : parsedPaidAmount > 0
          ? `Acompte enregistré : ${parsedPaidAmount} MAD`
          : 'Paiement à la livraison';
        await prisma.orderTimelineEvent.create({
          data: {
            orderId: currentOrder.id,
            status: status || currentOrder.status,
            title: paymentTitle,
            description: `Montant encaissé : ${parsedPaidAmount} MAD. Solde restant à la livraison : ${remaining} MAD.${body.advancePaymentMethod ? ` Mode : ${body.advancePaymentMethod}.` : ''}${body.paymentNotes ? ` Note : ${body.paymentNotes}` : ''}`,
            actorName: admin?.name || actorNameOverride || 'Admin NAY',
            actorRole: admin?.role || 'STAFF',
            metadata: JSON.stringify({
              paidAmount: parsedPaidAmount,
              remaining,
              advancePaymentMethod: body.advancePaymentMethod,
            }),
          },
        }).catch((err) => console.error('Error logging payment timeline:', err));
      }
    }

    // Persist carrier / tracking updates to timeline even when status didn't change
    const statusChanged = Boolean(status && status !== currentOrder.status);
    if (!statusChanged && (carrier !== undefined || trackingNumber !== undefined)) {
      const prevLogistics = extractLatestLogistics(currentOrder.timeline);
      const nextCarrier = typeof carrier === 'string' ? carrier.trim() : '';
      const nextTracking = typeof trackingNumber === 'string' ? trackingNumber.trim() : '';
      if (
        (nextCarrier && nextCarrier !== (prevLogistics.carrier || '')) ||
        (nextTracking && nextTracking !== (prevLogistics.trackingNumber || ''))
      ) {
        await prisma.orderTimelineEvent.create({
          data: {
            orderId: currentOrder.id,
            status: status || currentOrder.status,
            title: 'Bordereau transporteur mis à jour',
            description: `${nextCarrier || prevLogistics.carrier || 'Transporteur'}${nextTracking ? ` • Suivi : ${nextTracking}` : ''}`,
            actorName: admin?.name || actorNameOverride || 'Admin NAY',
            actorRole: admin?.role || 'STAFF',
            carrier: nextCarrier || prevLogistics.carrier || null,
            trackingNumber: nextTracking || prevLogistics.trackingNumber || null,
          },
        }).catch((err) => console.error('Error logging carrier/tracking timeline:', err));
      }
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(customerName && { customerName }),
        ...(city && { shippingCity: city }),
        ...(total !== undefined && { total: Number(total) }),
        ...(parsedPaidAmount !== undefined && { paidAmount: parsedPaidAmount }),
        ...(computedPaymentStatus && { paymentStatus: computedPaymentStatus }),
        ...(body.advancePaymentMethod !== undefined && { advancePaymentMethod: body.advancePaymentMethod }),
        ...(body.paymentNotes !== undefined && { paymentNotes: body.paymentNotes }),
      },
      include: {
        timeline: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    let ozonAutoPush: {
      success: boolean;
      trackingNumber?: string;
      cityMatched?: string;
      deliveryPrice?: number | null;
      error?: string;
    } | null = null;

    // Auto-dispatch to Ozon Express when confirming an order (idempotent, non-blocking)
    const isConfirmTransition =
      Boolean(status && status !== currentOrder.status) &&
      ['pending', 'unconfirmed'].includes(currentOrder.status) &&
      ['confirmed', 'processing'].includes(status);

    if (isConfirmTransition) {
      const existingOzonTracking = updated.timeline.find(
        (ev) => ev.carrier === 'Ozon Express' && ev.trackingNumber
      )?.trackingNumber;

      if (!existingOzonTracking) {
        try {
          const { config: ozonCfg } = await getOzonConfig();
          if (
            ozonCfg.enabled &&
            ozonCfg.autoPushOnConfirm !== false &&
            ozonCfg.customerId &&
            ozonCfg.apiKey
          ) {
            let parsedItems: Array<{ name?: string; quantity?: number }> = [];
            try {
              parsedItems = JSON.parse(updated.items || '[]');
            } catch {
              parsedItems = [];
            }
            const totalQty =
              parsedItems.reduce(
                (sum, it) => sum + Math.max(1, Number(it?.quantity) || 1),
                0
              ) || 1;
            const productSummary =
              parsedItems
                .map(
                  (it) =>
                    `${Math.max(1, Number(it?.quantity) || 1)}x ${it?.name || 'Parfum'}`
                )
                .join(', ') || `Commande #${updated.orderNumber}`;
            const orderTotal = Math.max(0, Number(updated.total) || 0);
            const orderPaid = Math.min(orderTotal, Math.max(0, Number(updated.paidAmount) || 0));
            const codRemaining = Math.max(0, orderTotal - orderPaid);

            const parcelRes = await createOzonParcel({
              orderNumber: updated.orderNumber,
              receiverName: updated.customerName,
              receiverPhone: updated.customerPhone,
              city: updated.shippingCity || 'Casablanca',
              address: updated.shippingAddress || updated.shippingCity || 'Maroc',
              codPrice: codRemaining,
              declaredValue: orderTotal,
              productName: productSummary,
              quantity: totalQty,
              note: updated.paymentNotes || undefined,
            });

            if (parcelRes.ok) {
              // Immediately wrap parcel in an official Bon de ramassage (BL) so it shows under "Mes bons de ramassage"
              const blRes = await createOzonDeliveryNoteForParcels([
                parcelRes.trackingNumber,
              ]).catch(() => null);
              const blRef = blRes && blRes.ok ? blRes.ref : null;

              ozonAutoPush = {
                success: true,
                trackingNumber: parcelRes.trackingNumber,
                cityMatched: parcelRes.cityMatched,
                deliveryPrice: parcelRes.deliveryPrice,
              };
              const ev = await prisma.orderTimelineEvent.create({
                data: {
                  orderId: updated.id,
                  status: status || updated.status,
                  title: blRef
                    ? `Colis & BL créés sur Ozon Express (${blRef})`
                    : 'Colis créé automatiquement sur Ozon Express',
                  description: `N° de suivi : ${parcelRes.trackingNumber}${blRef ? ` · BL : ${blRef}` : ''} · Ville Ozon : ${parcelRes.cityMatched}${parcelRes.deliveryPrice ? ` (${parcelRes.deliveryPrice} DH)` : ''} · COD : ${codRemaining} MAD`,
                  actorName: admin?.name || actorNameOverride || 'Admin NAY',
                  actorRole: admin?.role || 'STAFF',
                  carrier: 'Ozon Express',
                  trackingNumber: parcelRes.trackingNumber,
                  metadata: JSON.stringify({
                    provider: 'ozon_express_auto_confirm',
                    cityId: parcelRes.cityId,
                    cityMatched: parcelRes.cityMatched,
                    deliveryPrice: parcelRes.deliveryPrice,
                    codAmount: codRemaining,
                    ...(blRef ? { blRef } : {}),
                  }),
                },
              });
              updated.timeline.push(ev);
            } else {
              ozonAutoPush = {
                success: false,
                error: parcelRes.message,
              };
              const ev = await prisma.orderTimelineEvent
                .create({
                  data: {
                    orderId: updated.id,
                    status: status || updated.status,
                    title: 'Échec envoi auto Ozon Express',
                    description: parcelRes.message,
                    actorName: admin?.name || actorNameOverride || 'Admin NAY',
                    actorRole: admin?.role || 'STAFF',
                  },
                })
                .catch(() => null);
              if (ev) updated.timeline.push(ev);
            }
          }
        } catch (ozonErr: any) {
          console.error('[OzonExpress AutoPush] Error:', ozonErr);
          ozonAutoPush = {
            success: false,
            error: 'Erreur technique lors de l’envoi automatique vers Ozon Express.',
          };
        }
      }
    }

    const updatedLogistics = extractLatestLogistics(updated.timeline);

    if (status && (status.toLowerCase().includes('cancel') || status.toLowerCase().includes('annul'))) {
      createAdminNotification({
        type: 'ORDER',
        title: `Commande Annulée #${updated.orderNumber} ❌`,
        message: `La commande #${updated.orderNumber} (${updated.customerName}) a été annulée.`,
        link: '/admin/orders',
        metadata: { orderId: updated.id, orderNumber: updated.orderNumber },
      }).catch(() => {});
    }

    return NextResponse.json({
      ...updated,
      ...(updatedLogistics.carrier ? { carrier: updatedLogistics.carrier } : {}),
      ...(updatedLogistics.trackingNumber ? { trackingNumber: updatedLogistics.trackingNumber } : {}),
      ...(ozonAutoPush ? { ozonAutoPush } : {}),
    });
  } catch (error) {
    console.error('Error updating admin order:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { user: admin, errorResponse } = await requirePermission(request, 'orders.delete');
    if (errorResponse || !admin) return errorResponse!;

    const body = await request.json().catch(() => ({}));
    const { searchParams } = new URL(request.url);
    const id = body.id || searchParams.get('id');
    const ids: string[] = body.ids || (id ? [id] : []);
    const targetIds: string[] = Array.isArray(ids) ? ids.filter(Boolean) : [];

    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'Aucune commande à supprimer trouvée.' }, { status: 400 });
    }

    // Perform transaction delete
    await prisma.$transaction(async (tx) => {
      // Delete timeline events
      await tx.orderTimelineEvent.deleteMany({
        where: { orderId: { in: targetIds } },
      });
      // Delete claim refunds associated with these orders
      await tx.claimRefund.deleteMany({
        where: { orderId: { in: targetIds } },
      });
      // Delete claims associated
      await tx.claimTicket.deleteMany({
        where: { orderId: { in: targetIds } },
      });
      // Delete the orders
      await tx.order.deleteMany({
        where: { id: { in: targetIds } },
      });
    });

    // Notify audit
    createAdminNotification({
      type: 'ORDER',
      title: 'Suppression de commandes 🗑️',
      message: `${targetIds.length} commande(s) ont été définitivement supprimées par ${admin?.name || 'Admin'}.`,
      link: '/admin/orders',
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      deletedCount: targetIds.length,
      deletedIds: targetIds,
    });
  } catch (error) {
    console.error('Error deleting order(s):', error);
    return NextResponse.json({ error: 'Échec de la suppression des commandes' }, { status: 500 });
  }
}
