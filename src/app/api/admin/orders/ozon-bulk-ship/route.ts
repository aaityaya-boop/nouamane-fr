import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import {
  createOzonDeliveryNoteForParcels,
  createOzonParcel,
} from '@/lib/ozonExpress';
import { recordStatusTransition, recordTimelineEvent } from '@/lib/orders/timeline';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/orders/ozon-bulk-ship
 * Dispatches up to 25 selected orders to Ozon Express in one batch.
 */
export async function POST(request: Request) {
  const { user: admin, errorResponse } = await requireAnyPermission(request, [
    'orders.edit',
    'orders.change_status',
    'orders.prepare',
  ]);
  if (errorResponse || !admin) return errorResponse!;

  try {
    const body = await request.json();
    const orderIds: string[] = Array.isArray(body?.orderIds)
      ? body.orderIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0).slice(0, 25)
      : [];

    if (orderIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Aucune commande sélectionnée.' },
        { status: 400 }
      );
    }

    const orders = await prisma.order.findMany({
      where: { id: { in: orderIds } },
      include: { timeline: { orderBy: { createdAt: 'desc' } } },
    });

    const results: Array<{
      orderId: string;
      orderNumber: string;
      status: 'created' | 'skipped' | 'error';
      trackingNumber?: string;
      cityMatched?: string;
      message: string;
    }> = [];

    for (const order of orders) {
      const existingTracking = order.timeline.find(
        (ev) => ev.carrier === 'Ozon Express' && ev.trackingNumber
      )?.trackingNumber;

      if (existingTracking) {
        results.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: 'skipped',
          trackingNumber: existingTracking,
          message: `Déjà expédié (${existingTracking})`,
        });
        continue;
      }

      if (['delivered', 'returned', 'refused'].includes(order.status)) {
        results.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: 'skipped',
          message: `Statut clôturé (${order.status})`,
        });
        continue;
      }

      let parsedItems: Array<{ name?: string; quantity?: number }> = [];
      try {
        parsedItems = JSON.parse(order.items || '[]');
      } catch {
        parsedItems = [];
      }

      const totalQty =
        parsedItems.reduce((sum, it) => sum + Math.max(1, Number(it?.quantity) || 1), 0) || 1;
      const productSummary =
        parsedItems
          .map((it) => `${Math.max(1, Number(it?.quantity) || 1)}x ${it?.name || 'Parfum'}`)
          .join(', ') || `Commande #${order.orderNumber}`;

      const total = Math.max(0, Number(order.total) || 0);
      const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
      const codRemaining = Math.max(0, total - paid);

      const parcelRes = await createOzonParcel({
        orderNumber: order.orderNumber,
        receiverName: order.customerName,
        receiverPhone: order.customerPhone,
        city: order.shippingCity || 'Casablanca',
        address: order.shippingAddress || order.shippingCity || 'Maroc',
        codPrice: codRemaining,
        declaredValue: total,
        productName: productSummary,
        quantity: totalQty,
        note: order.paymentNotes || undefined,
      });

      if (!parcelRes.ok) {
        results.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: 'error',
          message: parcelRes.message,
        });
        continue;
      }

      await recordTimelineEvent({
        orderId: order.id,
        status: 'SHIPPED',
        title: 'Colis créé via API Ozon Express (Batch)',
        description: `N° de suivi : ${parcelRes.trackingNumber} · Ville Ozon : ${parcelRes.cityMatched} · COD : ${codRemaining} MAD`,
        actorId: admin.id || null,
        actorName: admin.name || 'Équipe NAY',
        actorRole: admin.jobTitle || admin.role || 'STAFF',
        actorAvatar: admin.avatar || null,
        carrier: 'Ozon Express',
        trackingNumber: parcelRes.trackingNumber,
        metadata: {
          provider: 'ozon_express',
          cityId: parcelRes.cityId,
          cityMatched: parcelRes.cityMatched,
          deliveryPrice: parcelRes.deliveryPrice,
          codAmount: codRemaining,
        },
      });

      if (['pending', 'unconfirmed', 'confirmed', 'processing'].includes(order.status)) {
        await prisma.order.update({
          where: { id: order.id },
          data: { status: 'shipped' },
        });
        await recordStatusTransition({
          orderId: order.id,
          oldStatus: order.status,
          newStatus: 'shipped',
          actor: admin,
          carrier: 'Ozon Express',
          trackingNumber: parcelRes.trackingNumber,
          customNote: `Expédition groupée Ozon Express (${parcelRes.trackingNumber})`,
        }).catch(() => {});
      }

      results.push({
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: 'created',
        trackingNumber: parcelRes.trackingNumber,
        cityMatched: parcelRes.cityMatched,
        message: `Créé (${parcelRes.trackingNumber})`,
      });
    }

    const createdTrackings = results
      .filter((r) => r.status === 'created' && r.trackingNumber)
      .map((r) => r.trackingNumber as string);

    // Bundle all newly created parcels into ONE single official Bon de ramassage (BL)
    let blRef: string | null = null;
    let blUrls: { standardPdf: string; ticketsA4: string; tickets4x4: string } | null = null;
    if (createdTrackings.length > 0) {
      const blRes = await createOzonDeliveryNoteForParcels(createdTrackings).catch(() => null);
      if (blRes && blRes.ok) {
        blRef = blRes.ref;
        blUrls = blRes.urls;
        for (const r of results) {
          if (r.status === 'created' && r.trackingNumber) {
            await recordTimelineEvent({
              orderId: r.orderId,
              status: 'NOTE',
              title: `Ajouté au Bon de ramassage ${blRef}`,
              description: `Colis ${r.trackingNumber} regroupé dans le BL officiel Ozon Express.`,
              actorId: admin.id || null,
              actorName: admin.name || 'Équipe NAY',
              actorRole: admin.jobTitle || admin.role || 'STAFF',
              carrier: 'Ozon Express',
              trackingNumber: r.trackingNumber,
              metadata: { provider: 'ozon_express_bl', blRef },
            }).catch(() => {});
          }
        }
      }
    }

    const createdCount = results.filter((r) => r.status === 'created').length;
    const skippedCount = results.filter((r) => r.status === 'skipped').length;
    const errorCount = results.filter((r) => r.status === 'error').length;

    return NextResponse.json({
      success: true,
      summary: { createdCount, skippedCount, errorCount },
      blRef,
      blUrls,
      results,
      message: `${createdCount} colis créés${blRef ? ` (BL : ${blRef})` : ''} · ${skippedCount} ignorés · ${errorCount} erreurs.`,
    });
  } catch (err: any) {
    console.error('[OzonExpress Bulk Ship] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Erreur lors de l’expédition groupée Ozon Express.' },
      { status: 500 }
    );
  }
}
