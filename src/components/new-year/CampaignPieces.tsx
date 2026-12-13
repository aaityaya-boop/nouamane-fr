'use client';

import { useEffect, useState } from 'react';
import { Check, Snowflake, Sparkles } from 'lucide-react';
import type { CampaignCopy } from './campaignCopy';
import { useSnowPreference } from './snowPreference';
import './newyear.css';

/* ---------------------------------------------------------------
   Countdown
   --------------------------------------------------------------- */

type Remaining = { d: number; h: number; m: number; s: number };

/** Time left until `target`; null until mounted, so server and client markup match. */
export function useCountdown(target: string): Remaining | null {
  const [left, setLeft] = useState<Remaining | null>(null);
  useEffect(() => {
    const end = Date.parse(target);
    const compute = () => {
      const ms = Math.max(0, end - Date.now());
      setLeft({
        d: Math.floor(ms / 86400000),
        h: Math.floor((ms % 86400000) / 3600000),
        m: Math.floor((ms % 3600000) / 60000),
        s: Math.floor((ms % 60000) / 1000),
      });
    };
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [target]);
  return left;
}

export function Countdown({
  target,
  label,
  t,
  size = 'md',
}: {
  target: string;
  label: string;
  t: CampaignCopy;
  size?: 'sm' | 'md';
}) {
  const left = useCountdown(target);
  const cells: [number | undefined, string][] = [
    [left?.d, t.days],
    [left?.h, t.hours],
    [left?.m, t.minutes],
    [left?.s, t.seconds],
  ];
  const big = size === 'md';
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#C9B79C]/80 mb-3">{label}</p>
      <div className="flex items-stretch gap-2 sm:gap-2.5" dir="ltr" role="timer" aria-live="off">
        {cells.map(([v, unit], i) => (
          <div
            key={unit}
            className={`ny27-glass rounded-2xl flex flex-col items-center justify-center ${big ? 'w-[68px] h-[74px] sm:w-[78px] sm:h-[84px]' : 'w-[58px] h-[62px]'}`}
          >
            <span
              className={`font-display-serif tabular-nums text-white leading-none ${big ? 'text-[30px] sm:text-[36px]' : 'text-[24px]'}`}
              suppressHydrationWarning
            >
              {v === undefined ? '––' : String(v).padStart(2, '0')}
            </span>
            <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">{unit}</span>
            <span className="sr-only">{i < 3 ? ',' : ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   Offer tickets (Duo / Trio)
   --------------------------------------------------------------- */

function Ticket({
  label,
  percent,
  condition,
  perks,
  featured,
  t,
}: {
  label: string;
  percent: number;
  condition: string;
  perks: readonly string[];
  featured?: boolean;
  t: CampaignCopy;
}) {
  return (
    <article
      className={`relative rounded-[18px] sm:rounded-[22px] ny27-glass overflow-visible transition-transform duration-500 hover:-translate-y-1 ${
        featured ? 'border-[#C9B79C]/55 shadow-[0_30px_60px_-30px_rgba(201,183,156,0.45)]' : ''
      }`}
    >
      {featured && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-full ny27-btn-foil px-2.5 sm:px-3 py-1 text-[8.5px] sm:text-[9.5px] font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.2em]">
          <Sparkles size={11} /> {t.mostGenerous}
        </span>
      )}
      <div className="px-3 sm:px-6 pt-6 sm:pt-7 pb-4 sm:pb-5 text-center">
        <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.34em] text-[#C9B79C]">{label}</p>
        <p className="mt-2 font-display-serif leading-none">
          <span className="ny27-foil ny27-foil-animate text-[44px] sm:text-[72px]" dir="ltr">
            −{percent}%
          </span>
        </p>
        <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-[12.5px] font-semibold text-white/80">{condition}</p>
      </div>
      <div className="ny27-perforation mx-0" />
      <ul className="px-3.5 sm:px-6 pt-4 sm:pt-5 pb-5 sm:pb-6 space-y-2 sm:space-y-2.5">
        {perks.map((perk) => (
          <li key={perk} className="flex items-start sm:items-center gap-2 sm:gap-2.5 text-[11px] sm:text-[12.5px] leading-snug text-white/75">
            <span className="grid place-items-center w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] rounded-full bg-[#C9B79C]/15 text-[#EADBC0] shrink-0">
              <Check size={11} strokeWidth={3} />
            </span>
            {perk}
          </li>
        ))}
      </ul>
    </article>
  );
}

export function OfferTickets({
  t,
  duo,
  trio,
  className = '',
}: {
  t: CampaignCopy;
  duo: number;
  trio: number;
  className?: string;
}) {
  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-6 ${className}`}>
      <Ticket label={t.duoLabel} percent={duo} condition={t.duoCond} perks={t.duoPerks} t={t} />
      <Ticket label={t.trioLabel} percent={trio} condition={t.trioCond} perks={t.trioPerks} featured t={t} />
    </div>
  );
}

/* ---------------------------------------------------------------
   Marquee band
   --------------------------------------------------------------- */

export function CampaignMarquee({ items, className = '' }: { items: readonly string[]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul className="flex items-center shrink-0" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <li key={i} className="flex items-center">
          <span className="px-6 sm:px-8 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.28em] text-[#EADBC0] whitespace-nowrap">
            {item}
          </span>
          <Snowflake size={11} className="text-[#C9B79C]/60 shrink-0" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div
      className={`ny27-marquee relative overflow-hidden py-3 ${className}`}
      style={{
        maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
      }}
    >
      <div className="ny27-marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   Snow on/off switch
   --------------------------------------------------------------- */

export function SnowToggle({ t, className = '' }: { t: CampaignCopy; className?: string }) {
  const [on, setOn] = useSnowPreference();
  return (
    <button
      type="button"
      onClick={() => setOn(!on)}
      aria-pressed={on}
      aria-label={on ? t.snowLabelOn : t.snowLabelOff}
      title={on ? t.snowLabelOn : t.snowLabelOff}
      className={`group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors ${
        on
          ? 'border-[#C9B79C]/40 text-[#EADBC0] bg-white/5 hover:bg-white/10'
          : 'border-white/15 text-white/45 hover:text-white/75'
      } ${className}`}
    >
      <Snowflake size={12} className={on ? 'text-[#EADBC0]' : 'text-white/40'} />
      {t.snowOn}
      <span
        className={`relative inline-block w-6 h-3.5 rounded-full transition-colors ${on ? 'bg-[#C9B79C]/70' : 'bg-white/15'}`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all ${on ? 'left-3' : 'left-0.5'}`}
        />
      </span>
    </button>
  );
}
