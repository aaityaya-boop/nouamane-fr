'use client';

import Link from 'next/link';
import { ArrowRight, Gift } from 'lucide-react';
import { useCountdown } from './CampaignPieces';
import { getNoelCopy } from './noelCopy';
import { noelQs, useSeason } from './seasonalStore';

const WHEEL = { fr: 'La roue des Fêtes', en: 'The holiday wheel', ar: 'عجلة الأعياد' } as const;

/**
 * Top of the footer during "Les Fêtes NAY": a large holiday coupon with snow on its edge,
 * the event's message on the left and, past the perforation, the countdown and the way in.
 * Renders nothing outside the event.
 */
export default function FooterFetes({ locale }: { locale: string }) {
  const season = useSeason();
  const t = getNoelCopy(locale, season);
  const upcoming = season.stage === 'upcoming';
  const left = useCountdown((upcoming ? season.startDate : season.endDate) || '');
  if (!season.active) return null;

  const lang = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const two = (n?: number) => (n === undefined ? '--' : String(n).padStart(2, '0'));
  const cells: [number | undefined, string][] = [
    [left?.d, t.days],
    [left?.h, t.hours],
    [left?.m, t.minutes],
    [left?.s, t.seconds],
  ];

  return (
    <div className="ny-footcoupon mb-10 sm:mb-14">
      <span className="ny-footcoupon-snow" aria-hidden="true" />
      <div className="ny-footcoupon-body grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* the message */}
        <div className="ny-footcoupon-main px-6 sm:px-10 py-8 sm:py-10">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.22em]">
            <span className="text-[#b5122f]">{t.eventName}</span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="text-slate-500">{t.dates}</span>
          </p>
          <p className="mt-3 text-[28px] sm:text-[40px] font-extrabold uppercase leading-[1.02] tracking-[-0.03em] text-[#1c0a10]">
            {t.closingTitle}
          </p>
          <p className="mt-3 max-w-[520px] text-[13.5px] sm:text-[14.5px] leading-relaxed text-slate-500">
            {upcoming ? t.soon : t.closingText}
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {t.services.map((s) => (
              <li key={s} className="rounded-full bg-[#f6eff0] px-3 py-1.5 text-[11.5px] font-bold text-[#8a0b22]">
                {s}
              </li>
            ))}
          </ul>
        </div>

        {/* past the perforation: the countdown and the way in */}
        <div className="ny-footcoupon-stub px-6 sm:px-10 py-8 sm:py-10 flex flex-col justify-center">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.22em] text-white/75">{upcoming ? t.startsIn : t.endsIn}</p>
          <div className="mt-3 flex items-start gap-1.5 sm:gap-2.5" dir="ltr" role="timer" aria-live="off">
            {cells.map(([v, unit]) => (
              <div key={unit} className="ny-footcoupon-cell">
                <span className="block text-[26px] sm:text-[32px] font-extrabold leading-none tabular-nums tracking-[-0.03em]" suppressHydrationWarning>
                  {two(v)}
                </span>
                <span className="mt-1.5 block text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/70">{unit}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <Link
              href={`/${locale}/noel${noelQs()}`}
              className="inline-flex items-center justify-center gap-2 h-12 rounded-full bg-[#ffffff] px-6 text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#a50f2b] hover:bg-[#fdf1f3] transition-colors"
            >
              {t.seeAll}
              <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
            {season.wheelEnabled !== false && (
              <Link
                href={`/${locale}/roue-des-fetes${noelQs()}`}
                className="inline-flex items-center justify-center gap-2 h-12 rounded-full border border-white/40 px-5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-white hover:bg-white/10 transition-colors"
              >
                <Gift size={15} />
                {WHEEL[lang]}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
