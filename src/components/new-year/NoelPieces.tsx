'use client';

import { useId } from 'react';
import { useCountdown } from './CampaignPieces';
import type { NoelCopy } from './noelCopy';
import './newyear.css';

/** White satin bow with a sky-blue pinstripe, drawn by hand (no stock art). */
export function SatinBow({ width = 150, className = '' }: { width?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={width} height={width * 0.72} viewBox="-75 -54 150 108" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".55" stopColor="#EEF3F7" />
          <stop offset="1" stopColor="#C9D5E1" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".6" stopColor="#E6EDF3" />
          <stop offset="1" stopColor="#BCCAD8" />
        </linearGradient>
        <filter id={`${id}s`} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#3C000C" floodOpacity=".35" />
        </filter>
      </defs>
      <g filter={`url(#${id}s)`}>
        {/* tails */}
        <path d="M -6 6 C -16 24 -24 38 -30 52 L -18 48 L -10 54 C -6 38 -2 22 2 8 Z" fill={`url(#${id}b)`} />
        <path d="M 6 6 C 14 24 20 38 26 52 L 14 48 L 6 54 C 4 38 0 22 -2 8 Z" fill={`url(#${id}a)`} />
        {/* loops */}
        <path d="M -4 -2 C -26 -34 -66 -40 -68 -14 C -70 8 -38 12 -4 4 Z" fill={`url(#${id}a)`} />
        <path d="M 4 -2 C 26 -34 66 -40 68 -14 C 70 8 38 12 4 4 Z" fill={`url(#${id}b)`} />
        {/* inner fold shading */}
        <path d="M -6 -1 C -24 -22 -50 -26 -56 -14 C -44 -20 -24 -14 -6 2 Z" fill="#9FB1C3" opacity=".45" />
        <path d="M 6 -1 C 24 -22 50 -26 56 -14 C 44 -20 24 -14 6 2 Z" fill="#9FB1C3" opacity=".45" />
        {/* sky pinstripes along the loops */}
        <path d="M -8 -4 C -28 -30 -60 -34 -62 -14" fill="none" stroke="#0EA5E9" strokeWidth="1.2" opacity=".8" />
        <path d="M 8 -4 C 28 -30 60 -34 62 -14" fill="none" stroke="#0EA5E9" strokeWidth="1.2" opacity=".8" />
        {/* knot */}
        <rect x="-11" y="-10" width="22" height="20" rx="7" fill={`url(#${id}a)`} />
        <rect x="-11" y="-10" width="22" height="20" rx="7" fill="none" stroke="#0EA5E9" strokeOpacity=".55" strokeWidth="1" />
        <path d="M -6 -6 Q 0 -9 6 -6" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".9" />
      </g>
    </svg>
  );
}

/** A white paper gift tag on a string showing the discount, swinging gently. */
export function HangingTag({
  pct,
  label,
  string = 46,
  className = '',
  style,
}: {
  pct: number;
  label: string;
  string?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`noel-swing flex flex-col items-center ${className}`} style={style} aria-hidden="true">
      <span className="block w-px bg-white/70" style={{ height: string }} />
      <div className="noel-tag -mt-px">
        <p className="text-[22px] sm:text-[26px] font-extrabold leading-none tabular-nums tracking-[-0.03em]" dir="ltr">
          −{pct}%
        </p>
        <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.2em] text-[#0284c7]">{label}</p>
      </div>
    </div>
  );
}

/** Countdown set like a watch dial: serif numerals, hairline separators, no boxes. */
export function MaisonCountdown({ target, label, t }: { target: string; label: string; t: NoelCopy }) {
  const left = useCountdown(target);
  const cells: [number | undefined, string][] = [
    [left?.d, t.days],
    [left?.h, t.hours],
    [left?.m, t.minutes],
    [left?.s, t.seconds],
  ];
  return (
    <div>
      <p className="text-[9.5px] font-bold uppercase tracking-[0.36em] text-white/55">{label}</p>
      <div className="mt-3 flex items-stretch" dir="ltr" role="timer" aria-live="off">
        {cells.map(([v, unit], i) => (
          <div key={unit} className={`flex flex-col items-center px-4 sm:px-6 first:ps-0 ${i ? 'border-s border-white/15' : ''}`}>
            <span className="font-display-serif noel-serif-num text-[34px] sm:text-[44px] text-white tabular-nums" suppressHydrationWarning>
              {v === undefined ? '––' : String(v).padStart(2, '0')}
            </span>
            <span className="mt-2 text-[8.5px] font-bold uppercase tracking-[0.24em] text-white/45">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Countdown tiles on the red wrap. */
export function NoelCountdown({ target, label, t, compact = false }: { target: string; label: string; t: NoelCopy; compact?: boolean }) {
  const left = useCountdown(target);
  const cells: [number | undefined, string][] = [
    [left?.d, t.days],
    [left?.h, t.hours],
    [left?.m, t.minutes],
    [left?.s, t.seconds],
  ];
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/70 mb-2.5">{label}</p>
      <div className="flex items-stretch gap-2" dir="ltr" role="timer" aria-live="off">
        {cells.map(([v, unit]) => (
          <div
            key={unit}
            className={`noel-tile rounded-xl flex flex-col items-center justify-center ${compact ? 'w-[56px] h-[58px]' : 'w-[62px] h-[66px] sm:w-[72px] sm:h-[76px]'}`}
          >
            <span
              className={`font-extrabold tabular-nums text-white leading-none tracking-[-0.02em] ${compact ? 'text-[22px]' : 'text-[26px] sm:text-[30px]'}`}
              suppressHydrationWarning
            >
              {v === undefined ? '––' : String(v).padStart(2, '0')}
            </span>
            <span className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.16em] text-white/60">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Scrolling white band with red type. */
export function NoelBand({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="noel-band overflow-hidden" aria-hidden="true">
      <div className="ny27-marquee-track items-center gap-8 py-2.5">
        {row.map((it, i) => (
          <span key={i} className="flex items-center gap-8 text-[10.5px] font-extrabold uppercase tracking-[0.22em] whitespace-nowrap">
            {it}
            <svg width="9" height="9" viewBox="-5 -5 10 10" className="text-[#0ea5e9]">
              <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="currentColor" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}

export type DealProduct = { price: number; originalPrice?: number | null };

export function discountOf(p: DealProduct): number {
  if (!p.originalPrice || !(p.originalPrice > p.price)) return 0;
  return Math.round((1 - p.price / p.originalPrice) * 100);
}

/** Big-sale countdown: huge bold numerals with colons, labels underneath. */
export function SaleCountdown({ target, label, t }: { target: string; label: string; t: NoelCopy }) {
  const left = useCountdown(target);
  const cells: [number | undefined, string][] = [
    [left?.d, t.days],
    [left?.h, t.hours],
    [left?.m, t.minutes],
    [left?.s, t.seconds],
  ];
  return (
    <div>
      <p className="flex items-center gap-2.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.22em] text-white">
        <span className="relative flex w-2 h-2">
          <span className="absolute inset-0 rounded-full bg-white animate-ping opacity-70" />
          <span className="relative w-2 h-2 rounded-full bg-white" />
        </span>
        {label}
      </p>
      <div className="mt-3 flex items-start" dir="ltr" role="timer" aria-live="off">
        {cells.map(([v, unit], i) => (
          <div key={unit} className="flex items-start">
            {i > 0 && (
              <span className="px-1 sm:px-2 text-[40px] sm:text-[64px] lg:text-[76px] font-extrabold leading-[0.95] text-white/35">:</span>
            )}
            <div className="flex flex-col items-center">
              <span
                className="text-[48px] sm:text-[76px] lg:text-[92px] font-extrabold leading-[0.95] tracking-[-0.04em] tabular-nums text-white"
                suppressHydrationWarning
              >
                {v === undefined ? '--' : String(v).padStart(2, '0')}
              </span>
              <span className="mt-1.5 text-[9.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/70">{unit}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** White ticker under the red block: the event's promises on a loop. */
export function SaleTicker({ items }: { items: string[] }) {
  const row = [...items, ...items, ...items, ...items];
  return (
    <div className="ny27-marquee relative bg-white text-[#b5122f] overflow-hidden border-b border-[#b5122f]/15" dir="ltr" aria-hidden="true">
      <div className="ny27-marquee-track items-center py-3 sm:py-3.5">
        {row.map((it, i) => (
          <span key={i} className="flex items-center whitespace-nowrap text-[12px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em]">
            <span className="px-5 sm:px-7" dir="auto">{it}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]" />
          </span>
        ))}
      </div>
    </div>
  );
}
