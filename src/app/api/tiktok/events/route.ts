import { NextResponse, after } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import {
  ALLOWED_TIKTOK_EVENTS,
  extractTikTokRequestContext,
  sendTikTokServerEvent,
  type TikTokServerContentItem,
  type TikTokStandardEvent,
} from '@/lib/tiktok-events-api';

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = checkRateLimit(`tt_eapi:${clientIp}`, 60, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json({ ok: false, error: 'Rate limit exceeded' }, { status: 429 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ ok: false, error: 'Invalid JSON payload' }, { status: 400 });
    }

    const eventName = body.event as TikTokStandardEvent;
    if (!ALLOWED_TIKTOK_EVENTS.has(eventName)) {
      return NextResponse.json({ ok: false, error: 'Unsupported event type' }, { status: 400 });
    }

    const reqCtx = extractTikTokRequestContext(request);
    const contents: TikTokServerContentItem[] | undefined = Array.isArray(body.contents)
      ? body.contents
          .slice(0, 50)
          .filter((item: unknown) => item && typeof item === 'object' && 'content_id' in item)
          .map((item: Record<string, unknown>) => ({
            content_id: String(item.content_id),
            content_type: item.content_type === 'product_group' ? 'product_group' : 'product',
            content_name: typeof item.content_name === 'string' ? item.content_name.slice(0, 200) : undefined,
            quantity: typeof item.quantity === 'number' ? item.quantity : undefined,
            price: typeof item.price === 'number' ? item.price : undefined,
          }))
      : undefined;

    const eventPayload = {
      event: eventName,
      eventId: typeof body.eventId === 'string' && body.eventId.trim() ? body.eventId.trim().slice(0, 128) : undefined,
      url: typeof body.url === 'string' && body.url.startsWith('http') ? body.url.slice(0, 1000) : reqCtx.url,
      referrer: typeof body.referrer === 'string' && body.referrer.startsWith('http') ? body.referrer.slice(0, 1000) : reqCtx.referrer,
      value: typeof body.value === 'number' ? body.value : undefined,
      currency: typeof body.currency === 'string' ? body.currency.slice(0, 8) : 'MAD',
      searchString: typeof body.searchString === 'string' ? body.searchString.slice(0, 200) : undefined,
      contents,
      user: {
        email: typeof body.email === 'string' ? body.email : undefined,
        phone: typeof body.phone === 'string' ? body.phone : undefined,
        externalId: typeof body.externalId === 'string' ? body.externalId.slice(0, 128) : undefined,
        ip: reqCtx.ip,
        userAgent: reqCtx.userAgent,
        ttp: reqCtx.ttp,
        ttclid: (typeof body.ttclid === 'string' && body.ttclid.trim()) ? body.ttclid.trim().slice(0, 256) : reqCtx.ttclid,
      },
    };

    after(async () => {
      await sendTikTokServerEvent(eventPayload);
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[API /api/tiktok/events] Error:', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
