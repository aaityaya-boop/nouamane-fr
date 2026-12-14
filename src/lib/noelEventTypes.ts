/**
 * "Les Fêtes NAY" — Christmas & year-end price event (20 → 31 December 2026, editable in the admin).
 * Shared, client-safe types and helpers. Server logic lives in src/lib/noelEvent.ts.
 */

export type NoelEventItem = {
  productId: number;
  /** Discount for this product, in % (overrides the default). */
  discountPercent?: number;
  /** Exact event price in MAD for the product's base price (overrides any %). */
  eventPrice?: number;
  /**
   * The day the product joins the sale ('YYYY-MM-DD', GMT). It keeps its Fêtes price from that
   * day to the end of the event. Without a day it is on sale from the first day.
   */
  day?: string;
};

/** Texts of the event the admin can rewrite, per language. Empty = the built-in text. */
export const EVENT_TEXT_KEYS = ['heroA', 'heroB', 'headlineA', 'headlineB', 'intro', 'closingTitle', 'closingText', 'wheelTitle', 'wheelIntro'] as const;
export type EventTextKey = (typeof EVENT_TEXT_KEYS)[number];
export type EventTexts = Partial<Record<'fr' | 'en' | 'ar', Partial<Record<EventTextKey, string>>>>;

/**
 * La roue des Fêtes as set in the admin. Prizes missing here keep their built-in minimum and
 * odds (the built-in odds live on the server only). odds: chance of winning, in %.
 */
export type WheelPrizeSetting = { minOrder?: number; odds?: number };
/** Rules of the codes won on the wheel, set in the admin. */
export type WheelRules = {
  /** Days a code can be used, the day it is won counting as day 1 (1 to 7). */
  validDays: number;
  /** Codes keep working after the event closes, until they expire. */
  afterClose: boolean;
  /** Most a percentage prize can take off an order, in MAD. 0 = no cap. */
  maxDiscount: number;
  /** A wheel code keeps the shop's free delivery threshold (otherwise any code cancels it). */
  keepFreeShipping: boolean;
};

export const DEFAULT_WHEEL_RULES: WheelRules = { validDays: 2, afterClose: false, maxDiscount: 0, keepFreeShipping: false };

export type WheelSettings = { enabled: boolean; prizes: Record<string, WheelPrizeSetting>; rules: WheelRules };

export type NoelEventConfig = {
  /** Master switch. Off = nothing is shown and no price changes. */
  enabled: boolean;
  /**
   * Scheduled switch-on (ISO, set at 00:00 GMT in the admin): from this moment the event counts as
   * enabled, exactly as if "Activer" had been saved. '' = nothing scheduled.
   */
  enableAt?: string;
  name: string;
  startDate: string;
  endDate: string;
  /** Default discount applied to every selected product without its own value. */
  defaultDiscountPercent: number;
  /**
   * Crossed-out price during the event:
   * 'keep'     – keep the product's current crossed-out price when it is higher (like today's cards),
   * 'previous' – cross out the price the product had just before the event.
   */
  compareAt: 'keep' | 'previous';
  /** Round event prices to a …9 ending (239, 319). */
  charmPricing: boolean;
  items: NoelEventItem[];
  /** How many products join the sale each day (a target shown in the admin). */
  dailyCount: number;
  /** Rule: a product at its Fêtes price does not combine with any promo code or wheel code. */
  codesBlocked: boolean;
  wheel: WheelSettings;
  texts: EventTexts;
  updatedAt?: string;
};

export type NoelEventPhase = 'off' | 'upcoming' | 'live' | 'ended';

export const NOEL_EVENT_TAG = 'fetes-2026';

export const DEFAULT_NOEL_EVENT: NoelEventConfig = {
  enabled: false,
  name: 'Les Fêtes NAY',
  // GMT (UTC+0), as decided by the Maison: opens 20/12/2026 00:00 GMT, closes 31/12/2026 23:59:59 GMT.
  startDate: '2026-12-20T00:00:00Z',
  endDate: '2026-12-31T23:59:59Z',
  defaultDiscountPercent: 20,
  compareAt: 'keep',
  charmPricing: true,
  items: [],
  dailyCount: 7,
  codesBlocked: true,
  wheel: { enabled: true, prizes: {}, rules: DEFAULT_WHEEL_RULES },
  texts: {},
};

const DAY_MS = 86_400_000;

/** 'YYYY-MM-DD' of a moment, in GMT. */
export function dayKey(at: Date | number | string): string {
  return new Date(at).toISOString().slice(0, 10);
}

/** Every day of the event, first to last ('YYYY-MM-DD', GMT). */
export function eventDays(config: Pick<NoelEventConfig, 'startDate' | 'endDate'>): string[] {
  const first = Date.parse(dayKey(config.startDate));
  const last = Date.parse(dayKey(config.endDate));
  if (!Number.isFinite(first) || !Number.isFinite(last) || last < first) return [];
  return Array.from({ length: Math.min(62, (last - first) / DAY_MS + 1) }, (_, k) => dayKey(first + k * DAY_MS));
}

/** The day a product joins the sale (its own day, else the first day of the event). */
export function itemDay(item: NoelEventItem, config: Pick<NoelEventConfig, 'startDate'>): string {
  return item.day && /^\d{4}-\d{2}-\d{2}$/.test(item.day) ? item.day : dayKey(config.startDate);
}

/** Products on sale at this moment: event live, and their day has come. */
export function publishedItems(config: NoelEventConfig, now: Date = new Date()): NoelEventItem[] {
  if (getNoelEventPhase(config, now) !== 'live') return [];
  const today = dayKey(now);
  return config.items.filter((item) => itemDay(item, config) <= today);
}

/** Switched on in the admin, or its scheduled switch-on time has come. */
export function isNoelEventOn(config: Pick<NoelEventConfig, 'enabled' | 'enableAt'>, now: Date = new Date()): boolean {
  if (config.enabled) return true;
  const at = config.enableAt ? Date.parse(config.enableAt) : NaN;
  return Number.isFinite(at) && now.getTime() >= at;
}

export function getNoelEventPhase(config: NoelEventConfig, now: Date = new Date()): NoelEventPhase {
  if (!isNoelEventOn(config, now)) return 'off';
  const start = Date.parse(config.startDate);
  const end = Date.parse(config.endDate);
  const t = now.getTime();
  if (Number.isFinite(start) && t < start) return 'upcoming';
  if (Number.isFinite(end) && t > end) return 'ended';
  return 'live';
}

/** 239.2 → 239, 320 → 319 (never above the computed value). */
export function charmRound(value: number): number {
  if (value < 20) return Math.max(1, Math.round(value));
  const v = Math.floor((value + 1) / 10) * 10 - 1;
  return v > 0 ? v : Math.round(value);
}

/**
 * Event price for one base price. Returns null when the result would not be a real
 * discount (so a product is never shown "on sale" at its normal price).
 */
export function computeEventPrice(
  basePrice: number,
  item: NoelEventItem,
  config: Pick<NoelEventConfig, 'defaultDiscountPercent' | 'charmPricing'>
): number | null {
  if (!(basePrice > 0)) return null;
  let target: number;
  if (item.eventPrice && item.eventPrice > 0) {
    target = Math.round(item.eventPrice);
  } else {
    const pct = clampPercent(item.discountPercent ?? config.defaultDiscountPercent);
    if (pct <= 0) return null;
    const raw = basePrice * (1 - pct / 100);
    target = config.charmPricing ? charmRound(raw) : Math.round(raw);
  }
  if (target <= 0 || target >= basePrice) return null;
  return target;
}

export function clampPercent(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(90, Math.max(0, Math.round(n)));
}

/** Scale every size price by the same ratio as the base price. */
export function scaleSizes<T extends { price?: number }>(
  sizes: T[],
  ratio: number,
  charm: boolean
): T[] {
  return sizes.map((s) => {
    if (typeof s?.price !== 'number' || !(s.price > 0)) return s;
    const raw = s.price * ratio;
    const next = charm ? charmRound(raw) : Math.round(raw);
    return { ...s, price: next < s.price ? next : s.price };
  });
}

/**
 * Rule of the Maison: a product sold at its Fêtes price cannot be combined with any promo
 * code, the codes of La roue des Fêtes included.
 */
export const EVENT_CODE_BLOCKED_MESSAGE =
  'Code non applicable : votre panier contient un produit au prix des Fêtes. Ce prix est déjà une remise, il ne se cumule pas avec un code promo ni avec un code de la roue. Retirez ce produit pour utiliser votre code.';
