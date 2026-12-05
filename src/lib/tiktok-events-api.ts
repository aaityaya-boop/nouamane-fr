import crypto from 'crypto';

export type TikTokStandardEvent =
  | 'ViewContent'
  | 'AddToWishlist'
  | 'Search'
  | 'AddToCart'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'PlaceAnOrder'
  | 'Purchase'
  | 'CompleteRegistration';

export const ALLOWED_TIKTOK_EVENTS = new Set<TikTokStandardEvent>([
  'ViewContent',
  'AddToWishlist',
  'Search',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
  'PlaceAnOrder',
  'Purchase',
  'CompleteRegistration',
]);

export interface TikTokServerContentItem {
  content_id: string;
  content_type?: 'product' | 'product_group';
  content_name?: string;
  quantity?: number;
  price?: number;
}

export interface TikTokServerEventInput {
  event: TikTokStandardEvent;
  eventId?: string;
  eventTime?: number;
  url?: string;
  referrer?: string;
  value?: number;
  currency?: string;
  searchString?: string;
  contents?: TikTokServerContentItem[];
  user?: {
    email?: string | null;
    phone?: string | null;
    externalId?: string | null;
    ip?: string | null;
    userAgent?: string | null;
    ttclid?: string | null;
    ttp?: string | null;
  };
  testEventCode?: string | null;
}

const TIKTOK_EAPI_ENDPOINT = 'https://business-api.tiktok.com/open_api/v1.3/event/track/';

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normalizeEmail(email?: string | null): string | undefined {
  if (!email) return undefined;
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes('@') || clean.endsWith('@noemail.nayparfum.local')) {
    return undefined;
  }
  return sha256(clean);
}

function normalizePhone(phone?: string | null): string | undefined {
  if (!phone) return undefined;
  const trimmed = phone.trim().replace(/[\s\-().]/g, '');
  if (!trimmed) return undefined;
  const e164 = trimmed.startsWith('+') ? trimmed : `+${trimmed.replace(/^\+/, '')}`;
  if (e164.length < 8) return undefined;
  return sha256(e164);
}

function normalizeExternalId(externalId?: string | null): string | undefined {
  if (!externalId) return undefined;
  const clean = String(externalId).trim();
  if (!clean) return undefined;
  return sha256(clean);
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return pair.slice(idx + 1).trim();
      }
    }
  }
  return undefined;
}

export function extractTikTokRequestContext(request: Request): {
  ip?: string;
  userAgent?: string;
  ttp?: string;
  ttclid?: string;
  url?: string;
  referrer?: string;
} {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip =
    (forwarded ? forwarded.split(',')[0]?.trim() : null) ||
    request.headers.get('x-real-ip')?.trim() ||
    undefined;

  const userAgent = request.headers.get('user-agent')?.trim() || undefined;
  const cookieHeader = request.headers.get('cookie');
  const ttp = parseCookieHeader(cookieHeader, '_ttp');
  const ttclid = parseCookieHeader(cookieHeader, 'ttclid');
  const referer = request.headers.get('referer')?.trim() || undefined;

  return {
    ip,
    userAgent,
    ttp,
    ttclid,
    url: referer,
    referrer: referer,
  };
}

function sanitizeAmount(value?: number): number | undefined {
  if (value === undefined || value === null) return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Number(Math.max(num, 0.01).toFixed(2));
}

export async function sendTikTokServerEvents(events: TikTokServerEventInput[]): Promise<{
  sent: boolean;
  status?: number;
  error?: string;
}> {
  const accessToken = process.env.TIKTOK_EVENTS_API_TOKEN?.trim();
  const pixelId = (process.env.TIKTOK_PIXEL_ID || 'DCA0CBJC77U6K0A44MC0').trim();

  if (!accessToken || !pixelId || events.length === 0) {
    return { sent: false, error: !accessToken ? 'TIKTOK_EVENTS_API_TOKEN not configured' : 'Empty events' };
  }

  const data = events.map((ev) => {
    const user: Record<string, string> = {};
    const hashedEmail = normalizeEmail(ev.user?.email);
    const hashedPhone = normalizePhone(ev.user?.phone);
    const hashedExternalId = normalizeExternalId(ev.user?.externalId);

    if (hashedEmail) user.email = hashedEmail;
    if (hashedPhone) user.phone = hashedPhone;
    if (hashedExternalId) user.external_id = hashedExternalId;
    if (ev.user?.ip) user.ip = ev.user.ip;
    if (ev.user?.userAgent) user.user_agent = ev.user.userAgent;
    if (ev.user?.ttclid) user.ttclid = ev.user.ttclid;
    if (ev.user?.ttp) user.ttp = ev.user.ttp;

    const properties: Record<string, unknown> = {};
    const value = sanitizeAmount(ev.value);
    if (value !== undefined) {
      properties.value = value;
      properties.currency = ev.currency || 'MAD';
    } else if (ev.currency) {
      properties.currency = ev.currency;
    }

    if (ev.searchString && ev.searchString.trim()) {
      properties.search_string = ev.searchString.trim();
    }

    if (ev.contents && ev.contents.length > 0) {
      properties.content_type = ev.contents[0].content_type || 'product';
      properties.contents = ev.contents.map((item) => {
        const mapped: Record<string, unknown> = {
          content_id: String(item.content_id),
          content_type: item.content_type || 'product',
        };
        if (item.content_name) mapped.content_name = item.content_name;
        if (item.quantity !== undefined) mapped.quantity = Math.max(1, Math.round(item.quantity));
        const price = sanitizeAmount(item.price);
        if (price !== undefined) mapped.price = price;
        return mapped;
      });
    }

    const page: Record<string, string> = {
      url: ev.url || 'https://nayparfum.ma/fr',
    };
    if (ev.referrer) {
      page.referrer = ev.referrer;
    }

    return {
      event: ev.event,
      event_time: ev.eventTime || Math.floor(Date.now() / 1000),
      event_id: ev.eventId || crypto.randomUUID(),
      user,
      page,
      properties,
    };
  });

  const payload: Record<string, unknown> = {
    event_source: 'web',
    event_source_id: pixelId,
    data,
  };

  const testCode = (events[0]?.testEventCode || process.env.TIKTOK_TEST_EVENT_CODE || '').trim();
  if (testCode) {
    payload.test_event_code = testCode;
  }

  try {
    const res = await fetch(TIKTOK_EAPI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Access-Token': accessToken,
      },
      body: JSON.stringify(payload),
    });

    const body = await res.json().catch(() => null);
    if (!res.ok || (body && typeof body.code === 'number' && body.code !== 0)) {
      console.error('[TikTok eAPI] Error response:', res.status, body);
      return { sent: false, status: res.status, error: body?.message || `HTTP ${res.status}` };
    }

    return { sent: true, status: res.status };
  } catch (err) {
    console.error('[TikTok eAPI] Network error:', err);
    return { sent: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function sendTikTokServerEvent(event: TikTokServerEventInput) {
  return sendTikTokServerEvents([event]);
}
