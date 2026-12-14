import crypto from 'crypto';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { verifyCustomerToken } from '@/lib/security/jwt';
import { getNoelEventConfig } from '@/lib/noelEvent';
import { DEFAULT_WHEEL_RULES, getNoelEventPhase, type WheelRules } from '@/lib/noelEventTypes';
import { WHEEL_CODE_PREFIX, WHEEL_PRIZES, type WheelPrize } from '@/lib/luckyWheelPrizes';

/**
 * SERVER ONLY. The real odds of "La roue des Fêtes", in thousandths of a percent
 * (100 000 = 100 %). Never sent to the browser and never shown to customers.
 */
const ODDS: Record<string, number> = {
  ship: 30_000, //    30 %      livraison offerte
  pct5: 26_000, //    26 %      −5 %
  pct10: 16_000, //   16 %      −10 %
  pct15: 6_000, //     6 %      −15 %
  mad20: 14_000, //   14 %      −20 MAD
  mad30: 7_995, //     7.995 %  −30 MAD
  pct20: 1, //         0.001 %  −20 %
  pct40: 1, //         0.001 %  −40 %
  mad60: 1, //         0.001 %  −60 MAD
  mad100: 1, //        0.001 %  −100 MAD
  mad200: 1, //        0.001 %  −200 MAD
};

/** Built-in odds, in %, for the admin screen (server only). */
export const DEFAULT_WHEEL_ODDS: Record<string, number> = Object.fromEntries(Object.entries(ODDS).map(([id, w]) => [id, w / 1000]));

export type WheelSetup = {
  enabled: boolean;
  /** Prizes with the minimum set in the admin (or the built-in one). */
  prizes: WheelPrize[];
  /** Draw weights, same order as the prizes (thousandths of a percent). */
  weights: number[];
  /** Rules of the codes (validity, cap, free delivery), as set in the admin. */
  rules: WheelRules;
};

/** The wheel as set in the admin, built-in values for anything not set. */
export async function wheelSetup(): Promise<WheelSetup> {
  const c = await getNoelEventConfig();
  const set = c.wheel?.prizes ?? {};
  const prizes = WHEEL_PRIZES.map((p) => (typeof set[p.id]?.minOrder === 'number' ? { ...p, minOrder: set[p.id].minOrder as number } : p));
  let weights = WHEEL_PRIZES.map((p) => (typeof set[p.id]?.odds === 'number' ? Math.round((set[p.id].odds as number) * 1000) : ODDS[p.id] ?? 0));
  if (weights.reduce((a, b) => a + b, 0) <= 0) weights = WHEEL_PRIZES.map((p) => ODDS[p.id] ?? 0);
  return { enabled: c.wheel?.enabled !== false, prizes, weights, rules: c.wheel?.rules ?? DEFAULT_WHEEL_RULES };
}

/** What the pages may know: on or off, and each prize's minimum. Never the odds. */
export async function wheelPublic(): Promise<{ enabled: boolean; minOrders: Record<string, number>; rules: WheelRules }> {
  const w = await wheelSetup();
  return { enabled: w.enabled, minOrders: Object.fromEntries(w.prizes.map((p) => [p.id, p.minOrder])), rules: w.rules };
}

/** The discount a prize gives on a products total, with the cap set in the admin. */
export function wheelDiscount(prize: WheelPrize, subtotal: number, rules: WheelRules): number {
  if (prize.kind === 'percentage') {
    const raw = Math.round(((subtotal * Math.min(100, prize.value)) / 100) * 100) / 100;
    return rules.maxDiscount > 0 ? Math.min(raw, rules.maxDiscount) : raw;
  }
  if (prize.kind === 'fixed') return Math.min(prize.value, subtotal);
  return 0;
}

/* How many days a code can be used is set in the admin (rules.validDays, 2 by default). */
/** Days roll over at midnight, Morocco time (GMT+1). */
const DAY_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function secret(): string {
  const s = process.env.JWT_SECRET?.trim();
  if (!s) throw new Error('JWT_SECRET is not set');
  return s;
}

function hmac(text: string): Buffer {
  return crypto.createHmac('sha256', secret()).update(text).digest();
}

export function wheelDay(now = Date.now()): number {
  return Math.floor((now + DAY_OFFSET_MS) / DAY_MS);
}

/** When the next daily spin opens (next midnight, Morocco time). */
export function nextSpinAt(now = Date.now()): string {
  return new Date((wheelDay(now) + 1) * DAY_MS - DAY_OFFSET_MS).toISOString();
}

/**
 * One draw per account per day. The draw is derived from a secret, the customer and the
 * day, so spinning again the same day always gives the same prize: nothing has to be
 * stored to keep it to one spin a day.
 */
export function drawFor(customerId: string, day: number, weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const ticket = hmac(`nay-wheel-draw:${customerId}:${day}`).readUIntBE(0, 6) % total;
  let left = ticket;
  for (let i = 0; i < weights.length; i++) {
    left -= weights[i] ?? 0;
    if (left < 0) return i;
  }
  return 0;
}

/**
 * The prize of a customer's day: the one saved when they spun, else the draw with today's
 * odds. A saved spin never changes, even if the odds are changed in the admin afterwards.
 */
export async function prizeOfDay(customerId: string, day: number, weights?: number[]): Promise<number> {
  try {
    const row = await prisma.wheelSpin.findUnique({ where: { customerId_day: { customerId, day } }, select: { prizeIndex: true } });
    if (row && WHEEL_PRIZES[row.prizeIndex]) return row.prizeIndex;
  } catch {}
  return drawFor(customerId, day, weights ?? (await wheelSetup()).weights);
}

function sign(customerId: string, payload: string): string {
  return hmac(`nay-wheel:${customerId}:${payload}`).toString('hex').slice(0, 8).toUpperCase();
}

/** ROUE-<prize><day>-<signature>. The signature ties the code to the customer who won it. */
export function makeWheelCode(customerId: string, day: number, index: number): string {
  const payload = (index.toString(36) + day.toString(36).padStart(4, '0')).toUpperCase();
  return `${WHEEL_CODE_PREFIX}${payload}-${sign(customerId, payload)}`;
}

export function readWheelCode(code: string, customerId: string): { index: number; day: number; prize: WheelPrize; code: string } | null {
  const clean = code.trim().toUpperCase().replace(/\s+/g, '');
  const m = /^ROUE-([0-9A-Z]{5})-([0-9A-F]{8})$/.exec(clean);
  if (!m) return null;
  const expected = sign(customerId, m[1]);
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(m[2]))) return null;
  const index = parseInt(m[1][0], 36);
  const day = parseInt(m[1].slice(1), 36);
  // the signature proves the server issued this prize to this customer on this day
  const prize = WHEEL_PRIZES[index];
  if (!prize) return null;
  return { index, day, prize, code: clean };
}

/** The signed-in customer, from the session cookie. */
export async function wheelCustomerId(): Promise<string | null> {
  const token = (await cookies()).get('customer_token')?.value;
  if (!token) return null;
  const payload = await verifyCustomerToken(token);
  return payload?.id ? String(payload.id) : null;
}

/** The wheel is open only while the event runs: never before its first day, never after its last. */
export async function wheelWindow(): Promise<{ open: boolean; startDate: string; endDate: string }> {
  const c = await getNoelEventConfig();
  const live = getNoelEventPhase(c) === 'live';
  const enabled = c.wheel?.enabled !== false;
  return { open: enabled && live, startDate: c.startDate, endDate: c.endDate };
}

/** Each code works for one order. Cancelled orders free it again. */
export async function wheelCodeAlreadyUsed(code: string): Promise<boolean> {
  const used = await prisma.order.findFirst({
    where: {
      promoCode: { equals: code, mode: 'insensitive' },
      status: { notIn: ['cancelled', 'canceled', 'annulee', 'annulée'] },
    },
    select: { id: true },
  });
  return Boolean(used);
}

export type WheelCheck = { ok: true; prize: WheelPrize; code: string; rules: WheelRules } | { ok: false; error: string; needsAccount?: boolean };

/** Everything that must hold for a wheel code to be used on an order. */
/** subtotal: products total of the cart or order (MAD). When given, the prize minimum is enforced. */
export async function checkWheelCode(code: string, customerId: string | null, subtotal?: number): Promise<WheelCheck> {
  if (!customerId) {
    return { ok: false, needsAccount: true, error: 'Connectez-vous au compte avec lequel vous avez tourné la roue pour utiliser ce code.' };
  }
  const read = readWheelCode(code, customerId);
  if (!read) return { ok: false, error: 'Ce code n’est pas valable pour ce compte.' };
  const today = wheelDay();
  const setup = await wheelSetup();
  const { rules } = setup;
  if (read.day > today || today - read.day >= rules.validDays) return { ok: false, error: 'Ce code a expiré.' };
  const w = await wheelWindow();
  // after the closing, codes still valid are accepted only if the admin allows it
  const ended = !w.open && setup.enabled && Date.now() > Date.parse(w.endDate);
  if (!w.open && !(rules.afterClose && ended)) return { ok: false, error: "Ce code n'est valable que pendant Les Fêtes NAY." };
  const prize = setup.prizes[read.index] ?? read.prize;
  if (typeof subtotal === 'number' && prize.minOrder > 0 && subtotal < prize.minOrder) {
    return {
      ok: false,
      error: `Ce code est valable dès ${prize.minOrder} MAD d’achat (panier actuel : ${Math.floor(subtotal)} MAD).`,
    };
  }
  if (await wheelCodeAlreadyUsed(read.code)) return { ok: false, error: 'Ce code a déjà été utilisé.' };
  return { ok: true, prize, code: read.code, rules };
}

/* ---------------------------------------------------------------------------------------
   Spin history. The days a customer spun are kept in a cookie signed with the server
   secret and bound to the account, so it cannot be edited to reveal another day's code.
   One cookie per account, so several accounts can share a device.
   --------------------------------------------------------------------------------------- */

/** Morocco midnight that starts a wheel day, and when a code won that day stops working. */
export function wheelDayStart(day: number): string {
  return new Date(day * DAY_MS - DAY_OFFSET_MS).toISOString();
}
export function wheelCodeExpiresAt(day: number, validDays: number = DEFAULT_WHEEL_RULES.validDays): string {
  return new Date((day + validDays) * DAY_MS - DAY_OFFSET_MS).toISOString();
}

export function spunCookieName(customerId: string): string {
  return `nay_wheel_${hmac(`nay-wheel-cookie:${customerId}`).toString('hex').slice(0, 10)}`;
}

function spunSignature(customerId: string, list: string): string {
  return hmac(`nay-wheel-days:${customerId}:${list}`).toString('hex').slice(0, 16);
}

export function readSpunDays(raw: string | undefined, customerId: string): number[] {
  if (!raw) return [];
  const [list, sig] = raw.split('.');
  if (!list || !sig) return [];
  const expected = spunSignature(customerId, list);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return [];
  const today = wheelDay();
  return list
    .split('-')
    .map((d) => parseInt(d, 36))
    .filter((d) => Number.isFinite(d) && d > 0 && d <= today);
}

export function writeSpunDays(days: number[], customerId: string): string {
  const list = [...new Set(days)]
    .sort((a, b) => a - b)
    .slice(-60)
    .map((d) => d.toString(36))
    .join('-');
  return `${list}.${spunSignature(customerId, list)}`;
}

export const SPUN_COOKIE_MAX_AGE = 60 * 24 * 60 * 60;

/** Saves a spin in the WheelSpin table: one row per customer per day, so a repeat spin changes nothing. */
export async function recordSpin(customerId: string, day: number, index: number, code: string): Promise<void> {
  try {
    await prisma.wheelSpin.upsert({
      where: { customerId_day: { customerId, day } },
      create: { customerId, day, prizeIndex: index, prizeId: WHEEL_PRIZES[index]?.id ?? String(index), code },
      update: {},
    });
  } catch (err) {
    // the spin itself still counts (the cookie keeps it on this device)
    console.error('[wheel] could not save the spin:', err);
  }
}

/** Days the customer spun, from the WheelSpin table. */
export async function storedSpinDays(customerId: string): Promise<number[]> {
  try {
    const rows = await prisma.wheelSpin.findMany({ where: { customerId }, select: { day: true } });
    return rows.map((r) => r.day);
  } catch (err) {
    console.error('[wheel] could not read the spins:', err);
    return [];
  }
}

export type WheelHistoryItem = {
  day: number;
  date: string;
  index: number;
  code: string;
  status: 'active' | 'used' | 'expired';
  expiresAt: string;
  order: { number: string; date: string; total: number; discount: number | null } | null;
};

/**
 * Every spin of the customer, newest first: the days saved in the WheelSpin table, the days
 * recorded on this device, and any day whose code was used on one of the customer's orders.
 */
export async function wheelHistory(customerId: string, spunDays: number[]): Promise<WheelHistoryItem[]> {
  const today = wheelDay();
  const { weights, rules } = await wheelSetup();
  let rows: Array<{ day: number; prizeIndex: number }> = [];
  try {
    rows = await prisma.wheelSpin.findMany({ where: { customerId }, select: { day: true, prizeIndex: true } });
  } catch (err) {
    console.error('[wheel] could not read the spins:', err);
  }
  const savedIndex = new Map(rows.filter((r) => WHEEL_PRIZES[r.prizeIndex]).map((r) => [r.day, r.prizeIndex]));
  const indexOf = (day: number) => savedIndex.get(day) ?? drawFor(customerId, day, weights);
  const codeOf = (day: number) => makeWheelCode(customerId, day, indexOf(day));
  const stored = rows.map((r) => r.day).filter((d) => d <= today);
  const allDays = [...new Set([...spunDays, ...stored])];
  const known = allDays.map(codeOf);

  const orders = await prisma.order.findMany({
    where: {
      status: { notIn: ['cancelled', 'canceled', 'annulee', 'annulée'] },
      OR: [
        { customerId, promoCode: { startsWith: WHEEL_CODE_PREFIX, mode: 'insensitive' } },
        ...(known.length ? [{ promoCode: { in: known } }] : []),
      ],
    },
    select: { orderNumber: true, createdAt: true, total: true, discount: true, promoCode: true },
    orderBy: { createdAt: 'asc' },
  });

  const byCode = new Map<string, (typeof orders)[number]>();
  const days = new Set(allDays);
  for (const o of orders) {
    const read = o.promoCode ? readWheelCode(o.promoCode, customerId) : null;
    if (!read || read.day > today) continue;
    days.add(read.day);
    if (!savedIndex.has(read.day)) savedIndex.set(read.day, read.index);
    if (!byCode.has(read.code)) byCode.set(read.code, o);
  }

  return [...days]
    .sort((a, b) => b - a)
    .map((day) => {
      const index = indexOf(day);
      const code = makeWheelCode(customerId, day, index);
      const o = byCode.get(code) ?? null;
      const expiresAt = wheelCodeExpiresAt(day, rules.validDays);
      return {
        day,
        date: wheelDayStart(day),
        index,
        code,
        status: o ? 'used' : Date.now() < Date.parse(expiresAt) ? 'active' : 'expired',
        expiresAt,
        order: o ? { number: o.orderNumber, date: o.createdAt.toISOString(), total: o.total, discount: o.discount } : null,
      };
    });
}
