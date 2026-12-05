export interface TikTokContentItem {
  content_id: string;
  content_type?: 'product' | 'product_group';
  content_name?: string;
  quantity?: number;
  price?: number;
}

function getTtq() {
  if (typeof window === 'undefined' || !window.ttq) return null;
  return window.ttq;
}

function sanitizeAmount(value: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0.01;
  return Number(num.toFixed(2));
}

function generateEventId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getExternalVisitorId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage.getItem('nay_vid') || undefined;
  } catch {
    return undefined;
  }
}

function relayToServerEventsApi(body: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      ...body,
      url: window.location.href,
      referrer: document.referrer || undefined,
      externalId: body.externalId || getExternalVisitorId(),
    };
    fetch('/api/tiktok/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking
  }
}

export function trackTikTokViewContent(params: {
  id: string;
  name: string;
  price: number;
  currency?: string;
}) {
  const price = sanitizeAmount(params.price);
  const currency = params.currency || 'MAD';
  const eventId = generateEventId('vc');
  const contents: TikTokContentItem[] = [
    {
      content_id: params.id,
      content_type: 'product',
      content_name: params.name,
      quantity: 1,
      price,
    },
  ];

  const ttq = getTtq();
  if (ttq) {
    ttq.track('ViewContent', { contents, value: price, currency }, { event_id: eventId });
  }

  relayToServerEventsApi({
    event: 'ViewContent',
    eventId,
    contents,
    value: price,
    currency,
  });
}

export function trackTikTokAddToWishlist(params: {
  id: string;
  name?: string;
  price?: number;
  currency?: string;
}) {
  const currency = params.currency || 'MAD';
  const eventId = generateEventId('wl');
  const price = params.price !== undefined ? sanitizeAmount(params.price) : undefined;
  const contents: TikTokContentItem[] = [
    {
      content_id: params.id,
      content_type: 'product',
      content_name: params.name || params.id,
      quantity: 1,
      ...(price !== undefined ? { price } : {}),
    },
  ];

  const ttq = getTtq();
  if (ttq) {
    ttq.track(
      'AddToWishlist',
      { contents, ...(price !== undefined ? { value: price, currency } : { currency }) },
      { event_id: eventId }
    );
  }

  relayToServerEventsApi({
    event: 'AddToWishlist',
    eventId,
    contents,
    ...(price !== undefined ? { value: price } : {}),
    currency,
  });
}

export function trackTikTokSearch(searchString: string) {
  const clean = searchString.trim();
  if (!clean) return;
  const eventId = generateEventId('srch');

  const ttq = getTtq();
  if (ttq) {
    ttq.track('Search', { search_string: clean }, { event_id: eventId });
  }

  relayToServerEventsApi({
    event: 'Search',
    eventId,
    searchString: clean,
  });
}

export function trackTikTokAddToCart(params: {
  id: string;
  name: string;
  price: number;
  quantity: number;
  currency?: string;
}) {
  const qty = Math.max(1, Math.round(params.quantity || 1));
  const unitPrice = sanitizeAmount(params.price);
  const value = sanitizeAmount(unitPrice * qty);
  const currency = params.currency || 'MAD';
  const eventId = generateEventId('atc');
  const contents: TikTokContentItem[] = [
    {
      content_id: params.id,
      content_type: 'product',
      content_name: params.name,
      quantity: qty,
      price: unitPrice,
    },
  ];

  const ttq = getTtq();
  if (ttq) {
    ttq.track('AddToCart', { contents, value, currency }, { event_id: eventId });
  }

  relayToServerEventsApi({
    event: 'AddToCart',
    eventId,
    contents,
    value,
    currency,
  });
}

export function trackTikTokInitiateCheckout(params: {
  items: TikTokContentItem[];
  value: number;
  currency?: string;
}) {
  if (params.items.length === 0) return;
  const value = sanitizeAmount(params.value);
  const currency = params.currency || 'MAD';
  const eventId = generateEventId('ic');
  const contents: TikTokContentItem[] = params.items.map((item) => ({
    content_id: item.content_id,
    content_type: item.content_type || 'product',
    content_name: item.content_name,
    quantity: Math.max(1, Math.round(item.quantity || 1)),
    price: item.price !== undefined ? sanitizeAmount(item.price) : undefined,
  }));

  const ttq = getTtq();
  if (ttq) {
    ttq.track('InitiateCheckout', { contents, value, currency }, { event_id: eventId });
  }

  relayToServerEventsApi({
    event: 'InitiateCheckout',
    eventId,
    contents,
    value,
    currency,
  });
}

export function trackTikTokOrderCompleted(params: {
  orderNumber?: string;
  items: TikTokContentItem[];
  value: number;
  currency?: string;
  email?: string;
  phone?: string;
}) {
  const ttq = getTtq();
  if (!ttq) return;

  const identifyPayload: Record<string, string> = {};
  if (params.email && params.email.trim()) {
    identifyPayload.email = params.email.trim().toLowerCase();
  }
  if (params.phone && params.phone.trim()) {
    identifyPayload.phone_number = params.phone.trim().replace(/\s+/g, '');
  }
  if (Object.keys(identifyPayload).length > 0 && typeof ttq.identify === 'function') {
    ttq.identify(identifyPayload);
  }

  const payload = {
    contents: params.items.map((item) => ({
      content_id: item.content_id,
      content_type: item.content_type || 'product',
      content_name: item.content_name,
      quantity: Math.max(1, Math.round(item.quantity || 1)),
      price: item.price !== undefined ? sanitizeAmount(item.price) : undefined,
    })),
    value: sanitizeAmount(params.value),
    currency: params.currency || 'MAD',
  };

  // Shared event_id values match the server-side Events API calls in /api/orders for exact deduplication
  const baseId = params.orderNumber || generateEventId('ord');
  ttq.track('AddPaymentInfo', payload, { event_id: `${baseId}_payment` });
  ttq.track('PlaceAnOrder', payload, { event_id: `${baseId}_place` });
  ttq.track('Purchase', payload, { event_id: baseId });
}
