'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useCountdown } from './CampaignPieces';
import { getNoelCopy } from './noelCopy';
import { useSeason, noelQs } from './seasonalStore';

/** One quiet line under the menu bar on every page except the homepage (its hero has the countdown). */
export default function SeasonStrip({ locale }: { locale: string }) {
  const season = useSeason();
  const t = getNoelCopy(locale, season);
  const live = season.stage === 'live';
  const left = useCountdown(live ? season.endDate : season.startDate || '1970-01-01T00:00:00Z');
  if (!season.active) return null;
  const parts = [left?.d, left?.h, left?.m, left?.s].map((v) => (v === undefined ? '--' : String(v).padStart(2, '0')));
  const units = [t.days, t.hours, t.minutes, t.seconds].map((u) => u.charAt(0).toLowerCase());
  return (
    <Link
      data-ny-strip
      href={`/${locale}/noel${noelQs()}`}
      className="noel-strip group relative block text-white"
    >
      <div className="max-w-[1600px] mx-auto h-[36px] px-4 flex items-center justify-center gap-3 sm:gap-4 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.2em] whitespace-nowrap">
        <span className="hidden md:inline font-extrabold">{t.eventName}</span>
        <span className="hidden md:inline h-3.5 w-px bg-white/20" />
        <span className="hidden sm:inline-flex items-center gap-2 text-white/75">
          {t.upTo}
          <span className="noel-strip-pill tracking-[0.02em]" dir="ltr">−{season.pct}%</span>
        </span>
        <span className="hidden sm:inline h-3.5 w-px bg-white/20" />
        <span className="text-white/70">{live ? t.endsIn : t.startsIn}</span>
        <span className="flex items-center gap-1 tabular-nums tracking-normal" dir="ltr" role="timer" aria-live="off" suppressHydrationWarning>
          {parts.map((v, i) => (
            <span key={i} className="noel-strip-tile">
              {v}
              {locale !== 'ar' && <small>{units[i]}</small>}
            </span>
          ))}
        </span>
        <span className="hidden lg:inline-flex items-center gap-1.5 ms-2 text-white/85 group-hover:text-white">
          <span className="underline decoration-white/30 underline-offset-4 group-hover:decoration-white">{t.seeAll}</span>
          <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
