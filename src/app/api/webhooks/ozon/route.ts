import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { extractOzonLivreur, getOzonConfig } from '@/lib/ozonExpress';
import { applyOzonStatusUpdate } from '@/lib/ozonStatusSync';

export const dynamic = 'force-dynamic';

/**
 * POST /api/webhooks/ozon?token=<webhookSecret>
 * Receives real-time status notifications from Ozon Express:
 * { "orderId": "OZ123456", "orderStatus": "DELIVERED", "situation": "Livré au client", "note": "" }
 * Automatically updates Order.status, adjusts inventory stock, logs timeline, and notifies team.
 */
export async function POST(request: Request) {
  try {
    const { config } = await getOzonConfig();
    const { searchParams } = new URL(request.url);
    const token =
      searchParams.get('token') || request.headers.get('x-ozon-webhook-token') || '';

    if (!config.webhookSecret || token !== config.webhookSecret) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    let payload: Record<string, any> = {};
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await request.json().catch(() => ({}));
    } else if (contentType.includes('form')) {
      const form = await request.formData().catch(() => null);
      if (form) {
        form.forEach((v, k) => {
          payload[k] = typeof v === 'string' ? v : '';
        });
      }
    }

    const trackingNumber = String(
      payload.orderId ||
        payload['tracking-number'] ||
        payload.tracking_number ||
        payload.trackingNumber ||
        payload.TRACKING_NUMBER ||
        ''
    ).trim();
    const orderStatusCode = String(
      payload.orderStatus ||
        payload.status ||
        payload.STATUT ||
        payload.statut ||
        payload.state ||
        ''
    ).trim();
    const situationText = String(payload.situation || '').trim();
    const comment = String(
      payload.note || payload.comment || payload.COMMENT || ''
    ).trim();

    if (!trackingNumber) {
      return NextResponse.json({ ok: false, error: 'Missing tracking number' }, { status: 400 });
    }

    const eventMatch = await prisma.orderTimelineEvent.findFirst({
      where: { trackingNumber },
      orderBy: { createdAt: 'desc' },
      select: { orderId: true },
    });

    if (!eventMatch) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'Order not found for tracking' });
    }

    const order = await prisma.order.findUnique({ where: { id: eventMatch.orderId } });
    if (!order) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const livreur = extractOzonLivreur(payload, `${situationText} ${comment}`, order.customerPhone);

    const result = await applyOzonStatusUpdate({
      order,
      trackingNumber,
      rawStatusText: situationText || orderStatusCode,
      rawStatusCode: orderStatusCode,
      comment,
      livreurName: livreur.name,
      livreurPhone: livreur.phone,
      source: 'webhook',
      logNoteEvenIfUnchanged: true,
    });

    return NextResponse.json({
      ok: true,
      orderNumber: order.orderNumber,
      changed: result.changed,
      previousStatus: result.previousStatus,
      newStatus: result.newStatus,
      mappedStatus: result.mappedStatus,
    });
  } catch (err) {
    console.error('[Ozon Webhook] Error:', err);
    return NextResponse.json({ ok: false, error: 'Webhook processing error' }, { status: 500 });
  }
}
