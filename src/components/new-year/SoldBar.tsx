'use client';

import { useParams } from 'next/navigation';
import { Flame } from 'lucide-react';
import { useSeason } from './seasonalStore';

/*
 * The stock meter of a Fêtes product: a status that rises with the sales, the percent already
 * gone, and a ten-step meter. The percent comes from the admin, or the real sales.
 */

type Lang = 'fr' | 'en' | 'ar';
const LEVELS: { from: number; fr: string; en: string; ar: string }[] = [
  { from: 85, fr: 'Bientôt épuisé', en: 'Almost gone', ar: 'آخر القطع' },
  { from: 60, fr: 'Très demandé', en: 'In high demand', ar: 'مطلوب بكثرة' },
  { from: 30, fr: 'Part très vite', en: 'Selling fast', ar: 'يُباع بسرعة' },
  { from: 0, fr: 'Stock limité', en: 'Limited stock', ar: 'كمية محدودة' },
];
/** "68 % écoulés": the number always, the word only where the card has room. */
const GONE: Record<Lang, { pre: string; num: (n: number) => string; post: string }> = {
  fr: { pre: '', num: (n) => `${n} %`, post: ' écoulés' },
  en: { pre: '', num: (n) => `${n}%`, post: ' claimed' },
  ar: { pre: 'نفد ', num: (n) => `${n}%`, post: '' },
};
const LABEL: Record<Lang, (n: number) => string> = {
  fr: (n) => `Stock des Fêtes : ${n} % déjà écoulés`,
  en: (n) => `Fêtes stock: ${n}% already claimed`,
  ar: (n) => `مخزون الأعياد: نفد ${n}%`,
};

const STEPS = 10;

export default function SoldBar({
  productId,
  tone = 'light',
  size = 'sm',
  className = '',
}: {
  productId: number | string | undefined;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
  className?: string;
}) {
  const season = useSeason();
  const params = useParams();
  const lang: Lang = params?.locale === 'ar' || params?.locale === 'en' ? (params.locale as Lang) : 'fr';
  const pct = season.stage === 'live' ? season.sold?.[Number(productId)] : undefined;
  if (pct === undefined || !Number.isFinite(pct)) return null;
  const n = Math.min(100, Math.max(0, Math.round(pct)));
  const level = LEVELS.find((l) => n >= l.from) ?? LEVELS[LEVELS.length - 1];
  const hot = n >= 60;
  const dark = tone === 'dark';
  const md = size === 'md';
  // how full each of the ten steps is (0..1)
  const steps = Array.from({ length: STEPS }, (_, i) => Math.min(1, Math.max(0, (n / 100) * STEPS - i)));

  return (
    <div className={`@container w-full ${className}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={n} aria-label={LABEL[lang](n)}>
      <div className={`flex items-center justify-between gap-1.5 leading-none ${md ? 'text-[12px]' : 'text-[10.5px] @max-[150px]:text-[9.5px]'}`}>
        <span
          className={`inline-flex min-w-0 items-center gap-1 whitespace-nowrap font-extrabold ${
            dark ? 'text-white' : hot ? 'text-[#b5122f]' : 'text-[#111827]'
          }`}
        >
          <Flame size={md ? 13 : 11} strokeWidth={2.4} className={`shrink-0 @max-[140px]:hidden ${dark ? 'text-white' : 'text-[#e0435f]'}`} aria-hidden="true" />
          <span className="truncate">{level[lang]}</span>
        </span>
        <span className={`shrink-0 whitespace-nowrap tabular-nums ${dark ? 'text-white/80' : 'text-slate-500'}`}>
          {GONE[lang].pre && <span className="hidden @[220px]:inline">{GONE[lang].pre}</span>}
          <span className={`font-extrabold ${dark ? 'text-white' : 'text-[#111827]'}`}>{GONE[lang].num(n)}</span>
          {GONE[lang].post && <span className="hidden @[220px]:inline font-semibold">{GONE[lang].post}</span>}
        </span>
      </div>
      <div className={`mt-1.5 grid gap-[3px] ${md ? 'h-[7px]' : 'h-[5px]'}`} style={{ gridTemplateColumns: `repeat(${STEPS}, minmax(0, 1fr))` }} aria-hidden="true">
        {steps.map((fill, i) => (
          <span key={i} className={`relative overflow-hidden rounded-[2px] ${dark ? 'bg-white/20' : 'bg-[#b5122f]/10'}`}>
            {fill > 0 && (
              <span
                className={`absolute inset-y-0 start-0 rounded-[2px] ${dark ? 'bg-white' : hot ? 'bg-[#b5122f]' : 'bg-[#e0435f]'}`}
                style={{ width: `${fill * 100}%` }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
