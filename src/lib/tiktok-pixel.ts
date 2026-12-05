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

export function trackTikTokViewContent(params: {
  id: string;
  name: string;
  price: number;
  currency?: string;
}) {
  const ttq = getTtq();
  if (!ttq) return;

  const price = sanitizeAmount(params.price);
  ttq.track('ViewContent', {
    contents: [
      {
        content_id: params.id,
        content_type: 'product',
        content_name: params.name,
        quantity: 1,
        price,
      },
    ],
    value: price,
    currency: params.currency || 'MAD',
  });
}

export function trackTikTokAddToCart(params: {
  id: string;
  name: string;
  price: number;
  quantity: number;
  currency?: string;
}) {
  const ttq = getTtq();
  if (!ttq) return;

  const qty = Math.max(1, Math.round(params.quantity || 1));
  const unitPrice = sanitizeAmount(params.price);
  ttq.track('AddToCart', {
    contents: [
      {
        content_id: params.id,
        content_type: 'product',
        content_name: params.name,
        quantity: qty,
        price: unitPrice,
      },
    ],
    value: sanitizeAmount(unitPrice * qty),
    currency: params.currency || 'MAD',
  });
}

export function trackTikTokInitiateCheckout(params: {
  items: TikTokContentItem[];
  value: number;
  currency?: string;
}) {
  const ttq = getTtq();
  if (!ttq || params.items.length === 0) return;

  ttq.track('InitiateCheckout', {
    contents: params.items.map((item) => ({
      content_id: item.content_id,
      content_type: item.content_type || 'product',
      content_name: item.content_name,
      quantity: Math.max(1, Math.round(item.quantity || 1)),
      price: item.price !== undefined ? sanitizeAmount(item.price) : undefined,
    })),
    value: sanitizeAmount(params.value),
    currency: params.currency || 'MAD',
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

  const options = params.orderNumber ? { event_id: params.orderNumber } : undefined;

  ttq.track('PlaceAnOrder', payload, options);
  ttq.track('CompletePayment', payload, options);
}
