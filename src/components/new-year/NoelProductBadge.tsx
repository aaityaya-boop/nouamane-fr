'use client';

import Link from 'next/link';
import { Gift } from 'lucide-react';
import { useCountdown } from './CampaignPieces';
import { getNoelCopy } from './noelCopy';
import { useSeason, noelQs } from './seasonalStore';
import { NOEL_EVENT_TAG } from '@/lib/noelEventTypes';

/** Product page: holiday-price box with the live countdown, shown only during the event. */
export default function NoelProductBadge({ locale, tags = [], discounted }: { locale: string; tags?: string[]; discounted: boolean }) {
  const season = useSeason();
  const t = getNoelCopy(locale, season);
  const live = season.stage === 'live';
  const left = useCountdown(live ? season.endDate : season.startDate || '1970-01-01T00:00:00Z');
  if (!season.active) return null;
  const inEvent = tags.includes(NOEL_EVENT_TAG) || (season.preview && discounted);
  const pad = (v?: number) => (v === undefined ? '--' : String(v).padStart(2, '0'));
  return (
    <div className="mb-3 rounded-[16px] bg-[#b5122f] text-white px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-9 h-9 shrink-0 rounded-full bg-white text-[#b5122f] flex items-center justify-center">
          <Gift size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em]">
            {inEvent && live ? t.band[0] : t.eventName}
          </p>
          <p className="text-[11.5px] font-semibold text-white/80 truncate">
            {live ? t.endsIn : inEvent ? t.pricesFrom : t.startsIn}
          </p>
        </div>
      </div>
      {live || !inEvent ? (
        <span className="shrink-0 text-[15px] sm:text-[17px] font-extrabold tabular-nums" dir="ltr" suppressHydrationWarning>
          {pad(left?.d)}j {pad(left?.h)}:{pad(left?.m)}:{pad(left?.s)}
        </span>
      ) : (
        <Link href={`/${locale}/noel${noelQs()}`} className="shrink-0 rounded-full bg-white text-[#b5122f] px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.08em]">
          {t.discover}
        </Link>
      )}
    </div>
  );
}
