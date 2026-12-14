import { computeEventPrice, itemDay, type NoelEventConfig, type NoelEventItem } from '@/lib/noelEventTypes';
import type { CatalogueRow } from './FetesAdminContext';

/*
 * Planning helpers of the "Produits du jour" tab: key days of the season, automatic filling of
 * the calendar, replacement of out-of-stock products and the CSV export. Pure functions: they
 * only return new draft items, nothing is saved until "Enregistrer".
 */

/** Days that sell the most in the season: they get the first pick of the best offers. */
export const KEY_DAYS: Record<string, string> = {
  '12-24': 'Réveillon de Noël',
  '12-25': 'Noël',
  '12-31': 'Réveillon du Nouvel An',
};

export const keyDayOf = (key: string): string | null => KEY_DAYS[key.slice(5)] ?? null;

export type GenderGroup = 'women' | 'men' | 'unisex';
export const genderOf = (p: Pick<CatalogueRow, 'gender'>): GenderGroup =>
  p.gender === 'women' ? 'women' : p.gender === 'men' ? 'men' : 'unisex';
export const GENDER_LABEL: Record<GenderGroup, string> = { women: 'Femme', men: 'Homme', unisex: 'Mixte' };

const isTester = (p: CatalogueRow) => /test/i.test(`${p.subcategory ?? ''} ${p.name}`);

export type AutoFillOptions = {
  /** Fill every day, or only the selected one. */
  scope: 'all' | 'day';
  inStockOnly: boolean;
  /** Alternate Femme / Homme / Mixte inside a day. */
  mixGender: boolean;
  /** Never two products of the same brand on the same day. */
  uniqueBrand: boolean;
  includeCoffrets: boolean;
  /** price: highest prices first (largest savings in MAD); mixed: high and low prices alternate. */
  order: 'price' | 'mixed' | 'random';
};

export const DEFAULT_AUTOFILL: AutoFillOptions = {
  scope: 'all',
  inStockOnly: true,
  mixGender: true,
  uniqueBrand: true,
  includeCoffrets: true,
  order: 'mixed',
};

/**
 * Products to add so that each target day reaches `dailyCount`. Slots are filled round by round
 * across the days (key days first), so the best offers are spread over the whole event instead
 * of all landing on day 1.
 */
export function autoFill(args: {
  catalogue: CatalogueRow[];
  items: NoelEventItem[];
  config: Pick<NoelEventConfig, 'startDate'>;
  days: string[];
  targetDays: string[];
  dailyCount: number;
  options: AutoFillOptions;
}): NoelEventItem[] {
  const { catalogue, items, config, days, targetDays, dailyCount, options } = args;
  const scheduled = new Set(items.map((i) => i.productId));
  const byId = new Map(catalogue.map((p) => [p.id, p]));

  let pool = catalogue.filter(
    (p) =>
      !scheduled.has(p.id) &&
      p.price > 0 &&
      (!options.inStockOnly || p.inStock) &&
      (options.includeCoffrets || p.subcategory !== 'coffrets')
  );
  pool.sort((a, b) => b.price - a.price);
  if (options.order === 'mixed') {
    const mixed: CatalogueRow[] = [];
    for (let i = 0, j = pool.length - 1; i <= j; i++, j--) {
      mixed.push(pool[i]);
      if (i !== j) mixed.push(pool[j]);
    }
    pool = mixed;
  } else if (options.order === 'random') {
    for (let i = pool.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[k]] = [pool[k], pool[i]];
    }
  }

  // what each day already holds
  const state = new Map<string, { count: number; brands: Set<string>; genders: GenderGroup[] }>();
  for (const key of days) state.set(key, { count: 0, brands: new Set(), genders: [] });
  for (const it of items) {
    const s = state.get(itemDay(it, config));
    const p = byId.get(it.productId);
    if (!s) continue;
    s.count++;
    if (p?.brand) s.brands.add(p.brand.toLowerCase());
    if (p) s.genders.push(genderOf(p));
  }

  const order = [...targetDays].sort((a, b) => Number(!!keyDayOf(b)) - Number(!!keyDayOf(a)) || a.localeCompare(b));
  const rotation: GenderGroup[] = ['women', 'men', 'unisex'];
  const added: NoelEventItem[] = [];

  const take = (key: string): boolean => {
    const s = state.get(key)!;
    const want = options.mixGender ? rotation[(s.genders.length + days.indexOf(key)) % rotation.length] : null;
    const fits = (p: CatalogueRow, gender: boolean, brand: boolean) =>
      (!gender || !want || genderOf(p) === want) && (!brand || !options.uniqueBrand || !p.brand || !s.brands.has(p.brand.toLowerCase()));
    let idx = pool.findIndex((p) => fits(p, true, true));
    if (idx < 0) idx = pool.findIndex((p) => fits(p, false, true));
    if (idx < 0) idx = pool.findIndex((p) => fits(p, false, false));
    if (idx < 0) return false;
    const [p] = pool.splice(idx, 1);
    s.count++;
    if (p.brand) s.brands.add(p.brand.toLowerCase());
    s.genders.push(genderOf(p));
    added.push({ productId: p.id, day: key });
    return true;
  };

  for (let round = 0; round < dailyCount; round++) {
    let progress = false;
    for (const key of order) {
      if ((state.get(key)?.count ?? dailyCount) >= dailyCount) continue;
      if (take(key)) progress = true;
    }
    if (!progress || pool.length === 0) break;
  }
  return added;
}

/** The closest in-stock, unscheduled product to replace `p`: same gender and kind, nearest price. */
export function findReplacement(p: CatalogueRow, catalogue: CatalogueRow[], scheduled: Set<number>): CatalogueRow | null {
  const candidates = catalogue.filter((c) => c.id !== p.id && c.inStock && c.price > 0 && !scheduled.has(c.id));
  const score = (c: CatalogueRow) =>
    (genderOf(c) === genderOf(p) ? 0 : 1_000_000) +
    (isTester(c) === isTester(p) ? 0 : 500_000) +
    ((c.subcategory === 'coffrets') === (p.subcategory === 'coffrets') ? 0 : 250_000) +
    Math.abs(c.price - p.price);
  return candidates.sort((a, b) => score(a) - score(b))[0] ?? null;
}

/** The whole calendar as a CSV file (semicolons, for Excel in French). */
export function calendarCsv(
  days: string[],
  items: NoelEventItem[],
  byId: Map<number, CatalogueRow>,
  config: Pick<NoelEventConfig, 'startDate' | 'defaultDiscountPercent' | 'charmPricing'>
): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [['Jour', 'Date', 'Produit', 'Marque', 'Genre', 'Stock', 'Prix normal (MAD)', 'Prix des Fêtes (MAD)', 'Remise'].join(';')];
  const sorted = [...items].sort((a, b) => itemDay(a, config).localeCompare(itemDay(b, config)));
  for (const it of sorted) {
    const p = byId.get(it.productId);
    if (!p) continue;
    const key = itemDay(it, config);
    const ev = computeEventPrice(p.price, it, config);
    lines.push(
      [
        days.includes(key) ? days.indexOf(key) + 1 : 'Hors dates',
        key,
        p.name,
        p.brand ?? '',
        GENDER_LABEL[genderOf(p)],
        p.inStock ? 'En stock' : 'Rupture',
        Math.round(p.price),
        ev ?? '',
        ev ? `-${Math.round((1 - ev / p.price) * 100)}%` : '',
      ]
        .map(esc)
        .join(';')
    );
  }
  return `﻿${lines.join('\r\n')}`;
}

export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
