import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import { recordTimelineEvent, recordStatusTransition } from '@/lib/orders/timeline';
import {
  createOzonDeliveryNoteForParcels,
  createOzonParcel,
} from '@/lib/ozonExpress';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, errorResponse } = await requireAnyPermission(request, [
    'orders.edit',
    'orders.change_status',
    'orders.prepare',
  ]);
  if (errorResponse || !admin) return errorResponse!;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    const order = await prisma.order.findUnique({
      where: { id },
      include: { timeline: { orderBy: { createdAt: 'desc' } } },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Commande introuvable.' },
        { status: 404 }
      );
    }

    // Prevent accidental duplicate parcel creation unless explicitly forced
    const existingTracking = order.timeline.find(
      (ev) => ev.carrier === 'Ozon Express' && ev.trackingNumber
    )?.trackingNumber;

    if (existingTracking && !body?.force) {
      return NextResponse.json(
        {
          success: false,
          alreadyDispatched: true,
          trackingNumber: existingTracking,
          error: `Ce colis a déjà été créé sur Ozon Express (${existingTracking}).`,
        },
        { status: 409 }
      );
    }

    let parsedItems: Array<{ name?: string; quantity?: number; size?: string }> = [];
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
      cityId: body?.cityId ?? null,
      address: order.shippingAddress || order.shippingCity || 'Maroc',
      codPrice: codRemaining,
      declaredValue: total,
      productName: productSummary,
      quantity: totalQty,
      note: order.paymentNotes || undefined,
      openParcel: typeof body?.openParcel === 'boolean' ? body.openParcel : undefined,
      fragile: typeof body?.fragile === 'boolean' ? body.fragile : undefined,
      stock: typeof body?.stock === 'boolean' ? body.stock : undefined,
      customTracking: typeof body?.customTracking === 'string' ? body.customTracking : undefined,
    });

    if (!parcelRes.ok) {
      return NextResponse.json(
        {
          success: false,
          maintenance: parcelRes.maintenance,
          retryAfter: parcelRes.retryAfter,
          error: parcelRes.message,
        },
        { status: parcelRes.status === 503 ? 503 : parcelRes.status === 422 ? 422 : 502 }
      );
    }

    const actorName = admin.name || 'Équipe NAY';
    const actorRole = admin.jobTitle || admin.role || 'STAFF';

    // Automatically create + attach + save official Bon de livraison (BL) so it appears under "Mes bons de ramassage"
    let blRef: string | null = null;
    let blUrls: { standardPdf: string; ticketsA4: string; tickets4x4: string } | null = null;
    if (body?.createDeliveryNote !== false) {
      const blRes = await createOzonDeliveryNoteForParcels([parcelRes.trackingNumber]).catch(
        () => null
      );
      if (blRes && blRes.ok) {
        blRef = blRes.ref;
        blUrls = blRes.urls;
      }
    }

    // Persist carrier + tracking number (+ BL ref) on the order timeline
    await recordTimelineEvent({
      orderId: order.id,
      status: 'SHIPPED',
      title: blRef
        ? `Colis & BL Ozon Express créés (${blRef})`
        : 'Colis créé via API Ozon Express',
      description: `N° de suivi : ${parcelRes.trackingNumber}${blRef ? ` · BL : ${blRef}` : ''} · Ville Ozon : ${parcelRes.cityMatched} · COD : ${codRemaining} MAD`,
      actorId: admin.id || null,
      actorName,
      actorRole,
      actorAvatar: admin.avatar || null,
      carrier: 'Ozon Express',
      trackingNumber: parcelRes.trackingNumber,
      metadata: {
        provider: 'ozon_express',
        cityId: parcelRes.cityId,
        cityMatched: parcelRes.cityMatched,
        deliveryPrice: parcelRes.deliveryPrice,
        codAmount: codRemaining,
        ...(blRef ? { blRef } : {}),
      },
    });

    // Automatically move order status to 'shipped' if it isn't already delivered/returned/shipped
    const nextStatus =
      body?.markAsShipped !== false &&
      ['pending', 'unconfirmed', 'confirmed', 'processing'].includes(order.status)
        ? 'shipped'
        : order.status;

    if (nextStatus !== order.status) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: nextStatus },
      });
      await recordStatusTransition({
        orderId: order.id,
        oldStatus: order.status,
        newStatus: nextStatus,
        actor: admin,
        carrier: 'Ozon Express',
        trackingNumber: parcelRes.trackingNumber,
        customNote: `Expédition automatique via API Ozon Express (${parcelRes.trackingNumber})`,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      carrier: 'Ozon Express',
      trackingNumber: parcelRes.trackingNumber,
      blRef,
      blUrls,
      cityMatched: parcelRes.cityMatched,
      codAmount: codRemaining,
      newStatus: nextStatus,
      message: blRef
        ? `Colis (${parcelRes.trackingNumber}) & Bon de ramassage (${blRef}) créés.`
        : `Colis Ozon Express créé avec succès (${parcelRes.trackingNumber}).`,
    });
  } catch (err: any) {
    console.error('[OzonExpress Ship API] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la création du colis Ozon Express.' },
      { status: 500 }
    );
  }
}
