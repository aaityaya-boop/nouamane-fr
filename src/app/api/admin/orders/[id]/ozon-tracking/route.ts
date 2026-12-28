import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';
import {
  getOzonParcelInfo,
  getOzonTracking,
  mapOzonStatusToNayStatus,
} from '@/lib/ozonExpress';
import { applyOzonStatusUpdate } from '@/lib/ozonStatusSync';
import { recordTimelineEvent } from '@/lib/orders/timeline';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, errorResponse } = await requirePermission(request, 'orders.view');
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const shouldSync = searchParams.get('sync') === '1';
    let trackingNumber = (searchParams.get('tracking') || '').trim();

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

    if (!trackingNumber) {
      trackingNumber =
        order.timeline.find((ev) => ev.trackingNumber)?.trackingNumber?.trim() || '';
    }

    if (!trackingNumber) {
      return NextResponse.json(
        { success: false, error: 'Aucun numéro de suivi associé à cette commande.' },
        { status: 400 }
      );
    }

    const [trackingRes, infoRes] = await Promise.all([
      getOzonTracking(trackingNumber),
      getOzonParcelInfo(trackingNumber),
    ]);

    if (!trackingRes.ok && !infoRes.ok) {
      return NextResponse.json(
        {
          success: false,
          maintenance: trackingRes.maintenance || infoRes.maintenance,
          retryAfter: trackingRes.retryAfter || infoRes.retryAfter,
          error: trackingRes.message || infoRes.message,
        },
        { status: trackingRes.status === 503 || infoRes.status === 503 ? 503 : 502 }
      );
    }

    const parsed = trackingRes.ok ? trackingRes.parsed : null;
    const infoStatus =
      (infoRes.ok && infoRes.data?.['PARCEL-INFO']?.['PARCEL-INFO']?.STATUT) ||
      (infoRes.ok && infoRes.data?.['PARCEL-INFO']?.STATUT) ||
      null;
    const latestStatus = parsed?.statusText || (infoStatus ? String(infoStatus) : null);
    const latestComment = parsed?.latestComment || parsed?.comment || null;
    const mappedStatus = mapOzonStatusToNayStatus(latestStatus);

    let syncedToStatus: string | null = null;
    if (shouldSync && latestStatus) {
      const syncRes = await applyOzonStatusUpdate({
        order,
        trackingNumber,
        rawStatusText: latestStatus,
        comment: latestComment,
        source: 'single_sync',
        actor: admin,
      });
      if (syncRes.changed) {
        syncedToStatus = syncRes.newStatus;
      } else if (latestComment) {
        // Persist courier comment once into the order audit timeline if not already saved
        const normalizedComment = latestComment.toLowerCase();
        const alreadyLogged = order.timeline.some(
          (ev) =>
            (ev.description || '').toLowerCase().includes(normalizedComment) ||
            (ev.title || '').toLowerCase().includes(normalizedComment)
        );
        if (!alreadyLogged) {
          await recordTimelineEvent({
            orderId: order.id,
            status: 'NOTE',
            title: `Commentaire Ozon Express${latestStatus ? ` : ${latestStatus}` : ''}`,
            description: latestComment,
            actorId: admin?.id || null,
            actorName: admin?.name || 'Sync Ozon',
            actorRole: admin?.jobTitle || admin?.role || 'STAFF',
            carrier: 'Ozon Express',
            trackingNumber,
            metadata: {
              provider: 'ozon_single_sync',
              rawStatus: latestStatus,
              isComment: true,
            },
          }).catch(() => {});
        }
      }
    }

    return NextResponse.json({
      success: true,
      trackingNumber,
      found: Boolean(parsed?.found || (infoRes.ok && infoRes.found)),
      latestStatus,
      latestComment,
      history: parsed?.history || [],
      updatedAt: parsed?.updatedAt || null,
      mappedStatus,
      syncedToStatus,
      errorMessage:
        !parsed?.found && !(infoRes.ok && infoRes.found)
          ? parsed?.errorMessage || (infoRes.ok ? infoRes.errorMessage : undefined) || 'Colis introuvable sur Ozon Express.'
          : undefined,
      parsed,
      info: infoRes.ok ? infoRes.data : null,
    });
  } catch (err: any) {
    console.error('[OzonExpress Tracking API] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Impossible de récupérer le suivi Ozon Express.' },
      { status: 500 }
    );
  }
}
