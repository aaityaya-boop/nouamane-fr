import prisma from '@/lib/prisma';
import { getNoelEventConfig } from '@/lib/noelEvent';
import { itemDay } from '@/lib/noelEventTypes';
import { WHEEL_PRIZES, prizeLines } from '@/lib/luckyWheelPrizes';
import { wheelCodeExpiresAt, wheelDayStart } from '@/lib/luckyWheel.server';

/*
 * Statistics of Les Fêtes NAY for the admin. Read only: page views come from the site's own
 * visit log (PageView), sales from the orders, and the wheel from WheelSpin.
 */

const CANCELLED = ['cancelled', 'canceled', 'annulee', 'annulée', 'returned'];
const LOCALES = ['fr', 'en', 'ar'];
const DAY_MS = 86_400_000;

type Kind = 'event' | 'wheel' | 'product';

export type NoelStats = Awaited<ReturnType<typeof buildNoelStats>>;

/** Default period: the event itself once it has started, else the last 30 days. */
export function statsRange(fromParam: string | null, toParam: string | null, start: string, end: string) {
  const now = Date.now();
  let from = Date.parse(fromParam || '');
  let to = Date.parse(toParam || '');
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    const s = Date.parse(start);
    const e = Date.parse(end);
    if (now >= s) {
      from = s;
      to = Math.min(now, e);
    } else {
      from = now - 30 * DAY_MS;
      to = now;
    }
  }
  to = Math.min(to, now);
  if (to - from > 120 * DAY_MS) from = to - 120 * DAY_MS;
  if (!(to > from)) from = to - DAY_MS;
  return { from: new Date(from), to: new Date(to) };
}

const parseItems = (raw: string): { id?: number; sku?: string; price?: number; quantity?: number }[] => {
  try {
    const v = JSON.parse(raw || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

const firstImage = (raw: string | null) => {
  try {
    const v = JSON.parse(raw || '[]');
    return Array.isArray(v) && typeof v[0] === 'string' ? v[0] : '';
  } catch {
    return '';
  }
};

export async function buildNoelStats(fromParam: string | null, toParam: string | null) {
  const config = await getNoelEventConfig();
  const { from, to } = statsRange(fromParam, toParam, config.startDate, config.endDate);

  // ---- the products of the event and their page addresses
  const ids = config.items.map((i) => Number(i.productId)).filter(Number.isFinite);
  const products = ids.length
    ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true, name: true, brandLabel: true, images: true } })
    : [];
  const bySlug = new Map(products.map((p) => [p.slug, p.id]));
  const paths = products.flatMap((p) => [`/product/${p.slug}`, ...LOCALES.map((l) => `/${l}/product/${p.slug}`)]);
  const pagePattern = '^(/(fr|en|ar))?/(noel|roue-des-fetes)/?$';
  const pathsParam = paths.length ? paths : ['__none__'];

  const visits = `
    SELECT "visitorId", "createdAt", "device", "referrer", "pathname",
      CASE WHEN "pathname" ~ '^(/(fr|en|ar))?/noel/?$' THEN 'event'
           WHEN "pathname" ~ '^(/(fr|en|ar))?/roue-des-fetes/?$' THEN 'wheel'
           ELSE 'product' END AS kind
    FROM "PageView"
    WHERE "createdAt" >= $1 AND "createdAt" < $2 AND ("pathname" = ANY($3::text[]) OR "pathname" ~ $4)`;
  const args = [from, to, pathsParam, pagePattern] as const;

  type Row = { kind: Kind; views: number; visitors: number };
  const [perKind, perDay, perPath, devices, sources, reach] = await Promise.all([
    prisma.$queryRawUnsafe<Row[]>(`WITH v AS (${visits}) SELECT kind, COUNT(*)::int AS views, COUNT(DISTINCT "visitorId")::int AS visitors FROM v GROUP BY kind`, ...args),
    prisma.$queryRawUnsafe<(Row & { day: string })[]>(
      `WITH v AS (${visits}) SELECT to_char("createdAt", 'YYYY-MM-DD') AS day, kind, COUNT(*)::int AS views, COUNT(DISTINCT "visitorId")::int AS visitors FROM v GROUP BY 1, 2 ORDER BY 1`,
      ...args
    ),
    prisma.$queryRawUnsafe<{ pathname: string; views: number; visitors: number }[]>(
      `WITH v AS (${visits}) SELECT "pathname", COUNT(*)::int AS views, COUNT(DISTINCT "visitorId")::int AS visitors FROM v WHERE kind = 'product' GROUP BY 1`,
      ...args
    ),
    prisma.$queryRawUnsafe<{ label: string; views: number }[]>(
      `WITH v AS (${visits}) SELECT COALESCE("device", 'Inconnu') AS label, COUNT(DISTINCT "visitorId")::int AS views FROM v GROUP BY 1 ORDER BY 2 DESC`,
      ...args
    ),
    prisma.$queryRawUnsafe<{ label: string; views: number }[]>(
      `WITH v AS (${visits}) SELECT COALESCE(NULLIF("referrer", ''), 'Direct') AS label, COUNT(DISTINCT "visitorId")::int AS views FROM v GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
      ...args
    ),
    prisma.$queryRawUnsafe<{ visitors: number }[]>(`WITH v AS (${visits}) SELECT COUNT(DISTINCT "visitorId")::int AS visitors FROM v`, ...args),
  ]);

  const kindTotals = (k: Kind) => perKind.find((r) => r.kind === k) ?? { views: 0, visitors: 0 };

  // every day of the period, with zeros
  const days: { day: string; event: number; wheel: number; product: number }[] = [];
  for (let t = Date.parse(from.toISOString().slice(0, 10)); t <= to.getTime(); t += DAY_MS) {
    const day = new Date(t).toISOString().slice(0, 10);
    const pick = (k: Kind) => perDay.find((r) => r.day === day && r.kind === k)?.views ?? 0;
    days.push({ day, event: pick('event'), wheel: pick('wheel'), product: pick('product') });
  }

  // ---- views per product (a visitor seen on two language versions counts once per version)
  const views = new Map<number, { views: number; visitors: number }>();
  for (const r of perPath) {
    const id = bySlug.get(r.pathname.replace(/^\/(fr|en|ar)/, '').replace(/^\/product\//, ''));
    if (!id) continue;
    const cur = views.get(id) ?? { views: 0, visitors: 0 };
    views.set(id, { views: cur.views + r.views, visitors: cur.visitors + r.visitors });
  }

  // ---- orders of the period
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: from, lt: to }, status: { notIn: CANCELLED } },
    select: { id: true, items: true, total: true, promoCode: true },
  });
  const eventIds = new Set(ids);
  const sold = new Map<number, { units: number; revenue: number; orders: number }>();
  let withEvent = 0;
  let eventRevenue = 0;
  let revenue = 0;
  for (const o of orders) {
    revenue += o.total || 0;
    let hit = false;
    const seen = new Set<number>();
    for (const it of parseItems(o.items)) {
      const id = Number(it.id);
      if (!eventIds.has(id) || it.sku === 'GIFT-5ML' || !(Number(it.price) > 0)) continue;
      const q = Math.max(1, Number(it.quantity) || 1);
      const cur = sold.get(id) ?? { units: 0, revenue: 0, orders: 0 };
      cur.units += q;
      cur.revenue += Number(it.price) * q;
      if (!seen.has(id)) cur.orders++;
      seen.add(id);
      sold.set(id, cur);
      eventRevenue += Number(it.price) * q;
      hit = true;
    }
    if (hit) withEvent++;
  }

  const productRows = products
    .map((p) => {
      const item = config.items.find((i) => Number(i.productId) === p.id);
      const v = views.get(p.id) ?? { views: 0, visitors: 0 };
      const s = sold.get(p.id) ?? { units: 0, revenue: 0, orders: 0 };
      return {
        id: p.id,
        name: p.name,
        brand: p.brandLabel,
        slug: p.slug,
        image: firstImage(p.images),
        day: item ? itemDay(item, config) : null,
        views: v.views,
        visitors: v.visitors,
        units: s.units,
        orders: s.orders,
        revenue: Math.round(s.revenue),
      };
    })
    .sort((a, b) => b.views - a.views);

  // ---- the wheel: every spin, who won what, and whether the code was used
  const spins = await prisma.wheelSpin.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5000,
    select: { id: true, day: true, prizeId: true, code: true, createdAt: true, customer: { select: { id: true, name: true, email: true, phone: true } } },
  });
  const codes = spins.map((s) => s.code);
  const used = codes.length
    ? await prisma.order.findMany({
        where: { promoCode: { in: [...codes, ...codes.map((c) => c.toUpperCase())] }, status: { notIn: CANCELLED } },
        select: { promoCode: true, orderNumber: true, total: true, discount: true, createdAt: true },
      })
    : [];
  const usedBy = new Map(used.map((o) => [String(o.promoCode).toUpperCase(), o]));
  const label = (id: string) => {
    const p = WHEEL_PRIZES.find((x) => x.id === id);
    return p ? prizeLines(p, 'fr').join(' ') : id;
  };
  const now = Date.now();
  const wheelRows = spins.map((s) => {
    const o = usedBy.get(s.code.toUpperCase());
    const expiresAt = wheelCodeExpiresAt(s.day, config.wheel.rules.validDays);
    return {
      id: s.id,
      customerId: s.customer.id,
      name: s.customer.name,
      email: s.customer.email,
      phone: s.customer.phone,
      date: wheelDayStart(s.day),
      spunAt: s.createdAt.toISOString(),
      prizeId: s.prizeId,
      prize: label(s.prizeId),
      code: s.code,
      expiresAt,
      status: (o ? 'used' : Date.parse(expiresAt) < now ? 'expired' : 'active') as 'used' | 'expired' | 'active',
      orderNumber: o?.orderNumber ?? null,
      orderTotal: o ? Math.round(o.total) : null,
      orderDiscount: o?.discount ? Math.round(o.discount) : null,
    };
  });
  const prizes = WHEEL_PRIZES.map((p) => ({
    id: p.id,
    label: label(p.id),
    won: wheelRows.filter((r) => r.prizeId === p.id).length,
    used: wheelRows.filter((r) => r.prizeId === p.id && r.status === 'used').length,
  }));
  const wheelUsed = wheelRows.filter((r) => r.status === 'used');

  return {
    success: true,
    range: { from: from.toISOString(), to: to.toISOString() },
    event: { startDate: config.startDate, endDate: config.endDate },
    traffic: {
      reach: reach[0]?.visitors ?? 0,
      eventPage: kindTotals('event'),
      wheelPage: kindTotals('wheel'),
      products: kindTotals('product'),
      days,
      devices,
      sources,
    },
    sales: { orders: orders.length, revenue: Math.round(revenue), withEvent, eventRevenue: Math.round(eventRevenue) },
    products: productRows,
    wheel: {
      spins: wheelRows.length,
      players: new Set(wheelRows.map((r) => r.customerId)).size,
      used: wheelUsed.length,
      revenue: Math.round(wheelUsed.reduce((s, r) => s + (r.orderTotal ?? 0), 0)),
      discount: Math.round(wheelUsed.reduce((s, r) => s + (r.orderDiscount ?? 0), 0)),
      prizes,
      rows: wheelRows,
    },
  };
}
