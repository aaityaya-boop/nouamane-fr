import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import {
  createOzonDeliveryNoteForParcels,
  getOzonDeliveryNoteUrls,
} from '@/lib/ozonExpress';
import { recordTimelineEvent } from '@/lib/orders/timeline';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/orders/[id]/ozon-bl
 * Creates, attaches, and saves an official Ozon Express Bon de livraison (BL)
 * for an already-created Ozon parcel so it appears immediately under
 * "Mes bons de ramassage" with printable PDF / A4 / 4x4 label links.
 */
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

    const trackingNumber = String(
      body?.trackingNumber ||
        order.timeline.find((ev) => ev.carrier === 'Ozon Express' && ev.trackingNumber)
          ?.trackingNumber ||
        order.timeline.find((ev) => ev.trackingNumber)?.trackingNumber ||
        ''
    ).trim();

    if (!trackingNumber) {
      return NextResponse.json(
        {
          success: false,
          error: 'Aucun numéro de suivi Ozon Express lié à cette commande.',
        },
        { status: 400 }
      );
    }

    // Check if a BL already exists on this order timeline (avoid duplicate BLs)
    for (const ev of order.timeline) {
      const metaRaw = (ev as any).metadata;
      if (!metaRaw) continue;
      try {
        const meta = typeof metaRaw === 'string' ? JSON.parse(metaRaw) : metaRaw;
        if (meta?.blRef && !body?.force) {
          return NextResponse.json({
            success: true,
            alreadyExists: true,
            blRef: meta.blRef,
            urls: getOzonDeliveryNoteUrls(meta.blRef),
            message: `Bon de ramassage déjà créé (${meta.blRef}).`,
          });
        }
      } catch {
        // Ignore malformed metadata
      }
    }

    const blRes = await createOzonDeliveryNoteForParcels([trackingNumber]);
    if (!blRes.ok) {
      return NextResponse.json(
        {
          success: false,
          maintenance: blRes.maintenance,
          error: blRes.message,
        },
        { status: blRes.status === 503 ? 503 : 502 }
      );
    }

    await recordTimelineEvent({
      orderId: order.id,
      status: 'NOTE',
      title: `Bon de ramassage Ozon créé : ${blRes.ref}`,
      description: `Colis ${trackingNumber} ajouté et enregistré dans Mes bons de ramassage.`,
      actorId: admin.id || null,
      actorName: admin.name || 'Équipe NAY',
      actorRole: admin.jobTitle || admin.role || 'STAFF',
      actorAvatar: admin.avatar || null,
      carrier: 'Ozon Express',
      trackingNumber,
      metadata: {
        provider: 'ozon_express_bl',
        blRef: blRes.ref,
        trackingNumber,
      },
    });

    return NextResponse.json({
      success: true,
      blRef: blRes.ref,
      urls: blRes.urls,
      message: `Bon de ramassage créé (${blRes.ref}) — visible dans Mes bons de ramassage.`,
    });
  } catch (err) {
    console.error('[OzonExpress BL API] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Impossible de créer le Bon de ramassage Ozon Express.' },
      { status: 500 }
    );
  }
}
