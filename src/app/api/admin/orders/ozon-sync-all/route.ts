import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import { getOzonBulkTracking } from '@/lib/ozonExpress';
import { applyOzonStatusUpdate } from '@/lib/ozonStatusSync';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/orders/ozon-sync-all
 * Syncs ALL active orders linked to Ozon Express using Ozon's official
 * bulk tracking JSON endpoint in a single HTTP request.
 * Automatically updates status, stock, timeline, and admin notifications.
 */
export async function POST(request: Request) {
  const { user: admin, errorResponse } = await requireAnyPermission(request, [
    'orders.edit',
    'orders.change_status',
    'orders.view',
  ]);
  if (errorResponse || !admin) return errorResponse!;

  try {
    const activeOrders = await prisma.order.findMany({
      where: {
        status: { notIn: ['delivered', 'returned'] },
      },
      include: { timeline: { orderBy: { createdAt: 'desc' } } },
    });

    const trackedOrders = activeOrders
      .map((order) => {
        const tracking = order.timeline.find(
          (ev) => ev.carrier === 'Ozon Express' && ev.trackingNumber
        )?.trackingNumber;
        return tracking ? { order, tracking: tracking.trim() } : null;
      })
      .filter((x): x is { order: typeof activeOrders[number]; tracking: string } => Boolean(x));

    if (trackedOrders.length === 0) {
      return NextResponse.json({
        success: true,
        checked: 0,
        updated: 0,
        message: 'Aucun colis Ozon Express actif à synchroniser.',
      });
    }

    const bulkRes = await getOzonBulkTracking(trackedOrders.map((t) => t.tracking));
    if (!bulkRes.ok) {
      return NextResponse.json(
        {
          success: false,
          maintenance: bulkRes.maintenance,
          error: bulkRes.message,
        },
        { status: bulkRes.status === 503 ? 503 : 502 }
      );
    }

    let updatedCount = 0;
    const changes: Array<{
      orderNumber: string;
      tracking: string;
      from: string;
      to: string;
      statusText: string;
    }> = [];

    for (const { order, tracking } of trackedOrders) {
      const tr = bulkRes.results.get(tracking);
      if (!tr || !tr.found || !tr.statusText) continue;

      const res = await applyOzonStatusUpdate({
        order,
        trackingNumber: tracking,
        rawStatusText: tr.statusText,
        comment: tr.latestComment || tr.comment,
        livreurName: tr.livreurName,
        livreurPhone: tr.livreurPhone,
        source: 'bulk_sync',
        actor: admin,
      });

      if (res.changed) {
        updatedCount++;
        changes.push({
          orderNumber: order.orderNumber,
          tracking,
          from: res.previousStatus,
          to: res.newStatus,
          statusText: tr.statusText,
        });
      }
    }

    return NextResponse.json({
      success: true,
      checked: trackedOrders.length,
      updated: updatedCount,
      changes,
      message: `${trackedOrders.length} colis vérifiés · ${updatedCount} statut${updatedCount > 1 ? 's' : ''} mis à jour.`,
    });
  } catch (err) {
    console.error('[OzonExpress Sync All] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la synchronisation Ozon Express.' },
      { status: 500 }
    );
  }
}
