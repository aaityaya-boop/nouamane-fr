/**
 * Turns the event's start and end dates into the phrases its texts use, in fr / en / ar,
 * so changing the dates in the admin changes every page. Client-safe. Dates are read in GMT,
 * as the Maison decided for Les Fêtes NAY.
 *
 * Tokens, used in copy as {name}:
 *   range / Range        du 20 au 31 décembre · December 20 – 31 · من 20 إلى 31 دجنبر
 *   rangeYear / RangeYear  the same with the year
 *   start / startYear    20 décembre (2026)
 *   end / endYear        31 décembre (2026)
 *   ring                 20 — 31 DÉCEMBRE (the rotating ring on the hero)
 *   days                 number of days of the event (12)
 *   d1 / d2              first and last day numbers (20, 31)
 */

const MONTHS: Record<'fr' | 'en' | 'ar', string[]> = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
};

export type EventDateTokens = Record<string, string>;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function eventDateTokens(startISO: string, endISO: string, locale: string): EventDateTokens {
  const lang = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const s = new Date(startISO);
  const e = new Date(endISO);
  if (!Number.isFinite(s.getTime()) || !Number.isFinite(e.getTime())) return {};
  const [d1, m1, y1] = [s.getUTCDate(), s.getUTCMonth(), s.getUTCFullYear()];
  const [d2, m2, y2] = [e.getUTCDate(), e.getUTCMonth(), e.getUTCFullYear()];
  const M = MONTHS[lang];
  const sameMonth = m1 === m2 && y1 === y2;
  const nums = { d1: String(d1), d2: String(d2) };
  const days = String(Math.round((Date.UTC(y2, m2, d2) - Date.UTC(y1, m1, d1)) / 86_400_000) + 1);

  if (lang === 'en') {
    const range = sameMonth ? `${M[m1]} ${d1} – ${d2}` : `${M[m1]} ${d1} – ${M[m2]} ${d2}`;
    return {
      range,
      Range: range,
      rangeYear: `${range}, ${y2}`,
      RangeYear: `${range}, ${y2}`,
      start: `${M[m1]} ${d1}`,
      startYear: `${M[m1]} ${d1}, ${y1}`,
      end: `${M[m2]} ${d2}`,
      endYear: `${M[m2]} ${d2}, ${y2}`,
      ring: (sameMonth ? `${M[m1]} ${d1} — ${d2}` : `${M[m1]} ${d1} — ${M[m2]} ${d2}`).toUpperCase(),
      days,
      ...nums,
    };
  }
  if (lang === 'ar') {
    const range = sameMonth ? `من ${d1} إلى ${d2} ${M[m1]}` : `من ${d1} ${M[m1]} إلى ${d2} ${M[m2]}`;
    return {
      range,
      Range: range,
      rangeYear: `${range} ${y2}`,
      RangeYear: `${range} ${y2}`,
      start: `${d1} ${M[m1]}`,
      startYear: `${d1} ${M[m1]} ${y1}`,
      end: `${d2} ${M[m2]}`,
      endYear: `${d2} ${M[m2]} ${y2}`,
      ring: sameMonth ? `${d1} — ${d2} ${M[m1]}` : `${d1} ${M[m1]} — ${d2} ${M[m2]}`,
      days,
      ...nums,
    };
  }
  const range = sameMonth ? `du ${d1} au ${d2} ${M[m1]}` : `du ${d1} ${M[m1]} au ${d2} ${M[m2]}`;
  return {
    range,
    Range: cap(range),
    rangeYear: `${range} ${y2}`,
    RangeYear: cap(`${range} ${y2}`),
    start: `${d1} ${M[m1]}`,
    startYear: `${d1} ${M[m1]} ${y1}`,
    end: `${d2} ${M[m2]}`,
    endYear: `${d2} ${M[m2]} ${y2}`,
    ring: (sameMonth ? `${d1} — ${d2} ${M[m1]}` : `${d1} ${M[m1]} — ${d2} ${M[m2]}`).toUpperCase(),
    days,
    ...nums,
  };
}

/** Replaces {token} in a string; unknown tokens are left as they are. */
export function fillDates(text: string, tokens: EventDateTokens): string {
  return text.replace(/\{(\w+)\}/g, (all, key: string) => tokens[key] ?? all);
}

/** Fills the tokens everywhere in a copy object: strings, arrays, nested objects and string-returning functions. */
export function withEventDates<T>(value: T, tokens: EventDateTokens): T {
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return fillDates(v, tokens);
    if (typeof v === 'function') {
      const fn = v as (...args: unknown[]) => unknown;
      return (...args: unknown[]) => walk(fn(...args));
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value) as T;
}
