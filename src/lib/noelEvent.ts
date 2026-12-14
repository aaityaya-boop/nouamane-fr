import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import {
  DEFAULT_NOEL_EVENT,
  DEFAULT_WHEEL_RULES,
  NOEL_EVENT_TAG,
  clampPercent,
  computeEventPrice,
  getNoelEventPhase,
  publishedItems,
  dayKey,
  scaleSizes,
  EVENT_TEXT_KEYS,
  type NoelEventConfig,
  type NoelEventItem,
  type EventTexts,
  type WheelSettings,
  type WheelRules,
} from '@/lib/noelEventTypes';
import { WHEEL_PRIZES } from '@/lib/luckyWheelPrizes';

/* =====================================================================
   LES FÊTES NAY — server engine

   How prices change: when the event window opens, each selected product's
   price, size prices and crossed-out price are WRITTEN to the database, and the
   product is tagged `fetes-2026`. Every page, the cart and the order API then
   show and charge the same event price with no special code paths.
   When the window closes (or the event is switched off) the exact previous
   values are restored from a snapshot. A product whose price an admin changed
   by hand during the event is left as the admin set it.

   Transitions run lazily (from traffic: homepage, product pages, orders, the
   cron route) under a Postgres advisory lock, so they happen exactly once.
   ===================================================================== */

const CONFIG_ID = 'noel_event_2026';
const STATE_ID = 'noel_event_2026_state';
const LOCK_KEY = 727202612;

type ProductSnapshot = {
  id: number;
  before: { price: number; originalPrice: number | null; sizes: string; tags: string };
  after: { price: number; originalPrice: number | null; sizes: string };
};

export type NoelEventState = {
  status: 'idle' | 'applied';
  appliedAt?: string;
  revertedAt?: string;
  /** The event day ('YYYY-MM-DD', GMT) whose products were last added to the sale. */
  pricedDay?: string;
  entries: ProductSnapshot[];
  /** Products an admin repriced by hand during the event: not restored. */
  keptManual?: number[];
  lastError?: string;
};

const EMPTY_STATE: NoelEventState = { status: 'idle', entries: [] };

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "CampaignConfig" (
      "id" TEXT PRIMARY KEY,
      "payload" TEXT NOT NULL,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

async function readRow<T>(id: string): Promise<{ value: T; updatedAt?: string } | null> {
  await ensureTable();
  const rows: Array<{ payload: string; updatedAt: Date | string }> = await prisma.$queryRawUnsafe(
    `SELECT "payload", "updatedAt" FROM "CampaignConfig" WHERE "id" = $1 LIMIT 1`,
    id
  );
  if (!rows?.[0]?.payload) return null;
  return { value: JSON.parse(rows[0].payload) as T, updatedAt: new Date(rows[0].updatedAt).toISOString() };
}

async function writeRow(id: string, value: unknown, db: { $executeRawUnsafe: typeof prisma.$executeRawUnsafe } = prisma) {
  await ensureTable();
  await db.$executeRawUnsafe(
    `INSERT INTO "CampaignConfig" ("id", "payload", "updatedAt") VALUES ($1, $2, NOW())
     ON CONFLICT ("id") DO UPDATE SET "payload" = EXCLUDED."payload", "updatedAt" = NOW()`,
    id,
    JSON.stringify(value)
  );
}

function normalize(raw: Partial<NoelEventConfig> | null | undefined): NoelEventConfig {
  const c = { ...DEFAULT_NOEL_EVENT, ...(raw || {}) };
  const seen = new Set<number>();
  const items: NoelEventItem[] = [];
  for (const it of Array.isArray(c.items) ? c.items : []) {
    const id = Number(it?.productId);
    if (!Number.isInteger(id) || seen.has(id)) continue;
    seen.add(id);
    const item: NoelEventItem = { productId: id };
    if (it.discountPercent !== undefined && it.discountPercent !== null && String(it.discountPercent) !== '') {
      item.discountPercent = clampPercent(it.discountPercent);
    }
    if (Number(it.eventPrice) > 0) item.eventPrice = Math.round(Number(it.eventPrice));
    if (typeof it.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(it.day)) item.day = it.day;
    items.push(item);
  }

  const rawWheel = (c.wheel || {}) as Partial<WheelSettings>;
  const prizes: WheelSettings['prizes'] = {};
  for (const prize of WHEEL_PRIZES) {
    const set = rawWheel.prizes?.[prize.id];
    if (!set) continue;
    const entry: WheelSettings['prizes'][string] = {};
    const min = Number(set.minOrder);
    if (set.minOrder !== undefined && set.minOrder !== null && String(set.minOrder) !== '' && Number.isFinite(min)) {
      entry.minOrder = Math.min(100_000, Math.max(0, Math.round(min)));
    }
    const odds = Number(set.odds);
    if (set.odds !== undefined && set.odds !== null && String(set.odds) !== '' && Number.isFinite(odds)) {
      entry.odds = Math.min(100, Math.max(0, Math.round(odds * 1000) / 1000));
    }
    if (Object.keys(entry).length) prizes[prize.id] = entry;
  }

  const texts: EventTexts = {};
  for (const lang of ['fr', 'en', 'ar'] as const) {
    const src = (c.texts || {})[lang] || {};
    const out: Record<string, string> = {};
    for (const key of EVENT_TEXT_KEYS) {
      const v = typeof src[key] === 'string' ? src[key]!.trim().slice(0, 400) : '';
      if (v) out[key] = v;
    }
    if (Object.keys(out).length) texts[lang] = out;
  }
  // A scheduled switch-on whose time has come becomes a plain "enabled", so switching the event
  // off later in the admin works as usual.
  const enableAt = c.enableAt && Number.isFinite(Date.parse(c.enableAt)) ? new Date(c.enableAt).toISOString() : '';
  const scheduledOn = !!enableAt && Date.now() >= Date.parse(enableAt);
  return {
    enabled: Boolean(c.enabled) || scheduledOn,
    enableAt: c.enabled || scheduledOn ? '' : enableAt,
    name: String(c.name || DEFAULT_NOEL_EVENT.name).slice(0, 60),
    startDate: Number.isFinite(Date.parse(c.startDate)) ? c.startDate : DEFAULT_NOEL_EVENT.startDate,
    endDate: Number.isFinite(Date.parse(c.endDate)) ? c.endDate : DEFAULT_NOEL_EVENT.endDate,
    defaultDiscountPercent: clampPercent(c.defaultDiscountPercent) || DEFAULT_NOEL_EVENT.defaultDiscountPercent,
    compareAt: c.compareAt === 'previous' ? 'previous' : 'keep',
    charmPricing: c.charmPricing !== false,
    items,
    dailyCount: Math.min(50, Math.max(1, Math.round(Number(c.dailyCount) || DEFAULT_NOEL_EVENT.dailyCount))),
    codesBlocked: c.codesBlocked !== false,
    wheel: { enabled: rawWheel.enabled !== false, prizes, rules: normalizeRules(rawWheel.rules) },
    texts,
    updatedAt: c.updatedAt,
  };
}

function normalizeRules(raw: Partial<WheelRules> | undefined): WheelRules {
  const r = raw || {};
  const days = Math.round(Number(r.validDays));
  const cap = Math.round(Number(r.maxDiscount));
  return {
    validDays: Number.isFinite(days) && days >= 1 ? Math.min(7, days) : DEFAULT_WHEEL_RULES.validDays,
    afterClose: r.afterClose === true,
    maxDiscount: Number.isFinite(cap) && cap > 0 ? Math.min(100_000, cap) : 0,
    keepFreeShipping: r.keepFreeShipping === true,
  };
}

export async function getNoelEventConfig(): Promise<NoelEventConfig> {
  try {
    const row = await readRow<Partial<NoelEventConfig>>(CONFIG_ID);
    return normalize(row ? { ...row.value, updatedAt: row.updatedAt } : null);
  } catch (err) {
    console.warn('[NoelEvent] config unavailable, using defaults:', err);
    return DEFAULT_NOEL_EVENT;
  }
}

export async function getNoelEventState(): Promise<NoelEventState> {
  try {
    const row = await readRow<NoelEventState>(STATE_ID);
    return row?.value ? { ...EMPTY_STATE, ...row.value } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  try {
    const v = JSON.parse(raw || '');
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}

type PricedRow = {
  id: number;
  price: number;
  originalPrice: number | null;
  sizes: string;
  tags: string;
};

/** What the event would do to one product, computed from its normal (pre-event) values. */
export function planProduct(row: PricedRow, item: NoelEventItem, config: NoelEventConfig) {
  const eventPrice = computeEventPrice(row.price, item, config);
  if (eventPrice === null) return null;
  const ratio = eventPrice / row.price;
  const sizes = parseJson<Array<{ price?: number }>>(row.sizes, []);
  const eventSizes = Array.isArray(sizes) ? scaleSizes(sizes, ratio, config.charmPricing) : sizes;
  const keepHigher = config.compareAt === 'keep' && row.originalPrice && row.originalPrice > row.price;
  const compareAt = keepHigher ? (row.originalPrice as number) : row.price;
  const tags = parseJson<string[]>(row.tags, []);
  const nextTags = Array.isArray(tags) ? Array.from(new Set([...tags, NOEL_EVENT_TAG])) : [NOEL_EVENT_TAG];
  return {
    price: eventPrice,
    originalPrice: compareAt,
    sizes: JSON.stringify(eventSizes),
    tags: JSON.stringify(nextTags),
    discountPercent: Math.round((1 - eventPrice / row.price) * 100),
  };
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Gives their Fêtes price to the published products not priced yet (all of them on a fresh apply). */
async function applyAll(tx: Tx, config: NoelEventConfig, current?: NoelEventState): Promise<NoelEventState> {
  const done = new Set((current?.entries ?? []).map((e) => e.id));
  const due = publishedItems(config).filter((i) => !done.has(i.productId));
  const ids = due.map((i) => i.productId);
  const rows: PricedRow[] = ids.length
    ? await tx.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, price: true, originalPrice: true, sizes: true, tags: true },
      })
    : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const entries: ProductSnapshot[] = [...(current?.entries ?? [])];
  for (const item of due) {
    const row = byId.get(item.productId);
    if (!row) continue;
    const plan = planProduct(row, item, config);
    if (!plan) continue;
    await tx.product.update({
      where: { id: row.id },
      data: { price: plan.price, originalPrice: plan.originalPrice, sizes: plan.sizes, tags: plan.tags },
    });
    entries.push({
      id: row.id,
      before: { price: row.price, originalPrice: row.originalPrice, sizes: row.sizes, tags: row.tags },
      after: { price: plan.price, originalPrice: plan.originalPrice, sizes: plan.sizes },
    });
  }
  return { status: 'applied', appliedAt: current?.appliedAt ?? new Date().toISOString(), pricedDay: dayKey(new Date()), entries };
}

async function revertAll(tx: Tx, state: NoelEventState): Promise<NoelEventState> {
  const keptManual: number[] = [];
  const rows = state.entries.length
    ? await tx.product.findMany({
        where: { id: { in: state.entries.map((e) => e.id) } },
        select: { id: true, price: true, tags: true },
      })
    : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const e of state.entries) {
    const current = byId.get(e.id);
    if (!current) continue;
    const tags = parseJson<string[]>(current.tags, []).filter((t) => t !== NOEL_EVENT_TAG);
    if (current.price !== e.after.price) {
      // Repriced by hand during the event: keep the admin's price, just drop the event tag.
      keptManual.push(e.id);
      await tx.product.update({ where: { id: e.id }, data: { tags: JSON.stringify(tags) } });
      continue;
    }
    await tx.product.update({
      where: { id: e.id },
      data: { price: e.before.price, originalPrice: e.before.originalPrice, sizes: e.before.sizes, tags: JSON.stringify(tags) },
    });
  }
  return { status: 'idle', revertedAt: new Date().toISOString(), entries: [], keptManual };
}

/**
 * Bring product prices in line with the event: apply when live, restore otherwise.
 * `reapply` re-runs the apply step (used after the admin edits the product list while live).
 * Safe to call often: it is throttled and runs under an advisory lock.
 */
let lastCheck = 0;
export async function syncNoelEventPrices(opts: { force?: boolean; reapply?: boolean } = {}): Promise<NoelEventState | null> {
  const now = Date.now();
  if (!opts.force && now - lastCheck < 15000) return null;
  lastCheck = now;
  try {
    const [config, state] = await Promise.all([getNoelEventConfig(), getNoelEventState()]);
    const live = getNoelEventPhase(config) === 'live';
    // a new day: its products join the sale (7 a day, added to the days before)
    const newDay = live && state.status === 'applied' && state.pricedDay !== dayKey(new Date());
    const needsApply = live && (state.status !== 'applied' || opts.reapply || newDay);
    const needsRevert = state.status === 'applied' && (!live || opts.reapply);
    if (!needsApply && !needsRevert) return state;

    const result = await prisma.$transaction(
      async (tx) => {
        const lock: Array<{ locked: boolean }> = await tx.$queryRawUnsafe(
          `SELECT pg_try_advisory_xact_lock(${LOCK_KEY}) AS locked`
        );
        if (!lock?.[0]?.locked) return null;
        // Re-read inside the lock: another instance may have just done the work.
        const rows: Array<{ payload: string }> = await tx.$queryRawUnsafe(
          `SELECT "payload" FROM "CampaignConfig" WHERE "id" = $1 LIMIT 1`,
          STATE_ID
        );
        let current: NoelEventState = rows?.[0]?.payload ? { ...EMPTY_STATE, ...JSON.parse(rows[0].payload) } : EMPTY_STATE;
        if (current.status === 'applied' && (!live || opts.reapply)) {
          current = await revertAll(tx, current);
        }
        if (live && current.status !== 'applied') {
          current = await applyAll(tx, config);
        } else if (live && current.status === 'applied') {
          current = await applyAll(tx, config, current);
        }
        await writeRow(STATE_ID, current, tx);
        return current;
      },
      { timeout: 120000, maxWait: 10000 }
    );
    if (result) refreshStorefront();
    return result;
  } catch (err) {
    console.error('[NoelEvent] price sync failed:', err);
    return null;
  }
}

/** Listing pages are cached (ISR): refresh them when prices switch. No-op when called during a render. */
export function refreshStorefront() {
  for (const locale of ['fr', 'en', 'ar']) {
    for (const p of ['', '/noel', '/shop', '/testeurs', '/parfums-originaux', '/coffrets', '/master-quality']) {
      try { revalidatePath(`/${locale}${p}`); } catch {}
    }
  }
  try { revalidatePath('/[locale]/shop/[gender]', 'page'); } catch {}
  try { revalidatePath('/[locale]/testeurs/[gender]', 'page'); } catch {}
  try { revalidatePath('/[locale]/brands/[brand]', 'page'); } catch {}
}

export async function saveNoelEventConfig(patch: Partial<NoelEventConfig>): Promise<NoelEventConfig> {
  const current = await getNoelEventConfig();
  const next = normalize({ ...current, ...patch, updatedAt: new Date().toISOString() });
  await writeRow(CONFIG_ID, next);
  // Apply / restore / re-apply prices immediately so the shop matches what was just saved.
  await syncNoelEventPrices({ force: true, reapply: true });
  return next;
}

/** Orders placed during the event window (for the admin dashboard). */
export async function getNoelEventStats(config: NoelEventConfig) {
  const start = new Date(config.startDate);
  const end = new Date(Math.min(Date.now(), Date.parse(config.endDate)));
  if (!(end > start)) return { orders: 0, revenue: 0 };
  try {
    const agg = await prisma.order.aggregate({
      where: { createdAt: { gte: start, lte: end }, status: { notIn: ['cancelled', 'canceled', 'annulee', 'returned'] } },
      _count: { _all: true },
      _sum: { total: true },
    });
    return { orders: agg._count._all, revenue: Math.round(agg._sum.total || 0) };
  } catch {
    return { orders: 0, revenue: 0 };
  }
}

/** Exposed for unit tests only. */
export const __noelTest = { applyAll, revertAll };

/** Products sold at their Fêtes price right now (empty outside the live event). Read only. */
export async function eventPromoProductIds(): Promise<number[]> {
  try {
    const config = await getNoelEventConfig();
    if (!config.codesBlocked) return [];
    return publishedItems(config).map((i) => Number(i.productId)).filter((id) => Number.isFinite(id));
  } catch {
    return [];
  }
}

/** True when one of the items is sold at its Fêtes price: no promo code can be used then. */
export async function hasEventPromoItem(items: Array<{ id?: unknown }>): Promise<boolean> {
  if (!Array.isArray(items) || items.length === 0) return false;
  const ids = new Set(await eventPromoProductIds());
  return ids.size > 0 && items.some((it) => ids.has(Number(it?.id)));
}
