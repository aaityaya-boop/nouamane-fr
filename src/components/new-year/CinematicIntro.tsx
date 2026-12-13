'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import WinterAmbience from './WinterAmbience';
import { getNoelCopy } from './noelCopy';
import { useSeason } from './seasonalStore';
import './newyear.css';

const SESSION_KEY = 'nay-fetes-2026-gift';

/**
 * Opening of Les Fêtes NAY: the screen is a red lacquered gift box tied with a white satin
 * ribbon. The NAY logo sits above the ribbon, the event and the offer below it; on click (or
 * after ~3.5 s) the ribbon parts and the two doors slide open onto the website.
 * Once per visit; any key or click opens it; skipped for reduced-motion visitors.
 */
export default function CinematicIntro({
  locale,
  stage,
  startDate,
  endDate,
  pct,
}: {
  locale: string;
  stage: 'upcoming' | 'live';
  startDate: string;
  endDate: string;
  pct: number;
}) {
  const [phase, setPhase] = useState<'hidden' | 'playing' | 'leaving'>('hidden');
  const [now, setNow] = useState(0);
  const season = useSeason();
  const t = getNoelCopy(locale, season);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      return;
    }
    setNow(Date.now());
    setPhase('playing');
  }, []);

  const leave = useCallback(() => setPhase((s) => (s === 'playing' ? 'leaving' : s)), []);

  useEffect(() => {
    if (phase === 'playing') {
      document.documentElement.style.overflow = 'hidden';
      const timer = window.setTimeout(leave, 3600);
      window.addEventListener('keydown', leave);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('keydown', leave);
      };
    }
    if (phase === 'leaving') {
      document.documentElement.style.overflow = '';
      const timer = window.setTimeout(() => setPhase('hidden'), 1700);
      return () => window.clearTimeout(timer);
    }
  }, [phase, leave]);

  useEffect(() => () => void (document.documentElement.style.overflow = ''), []);

  // Under the offer: time to the opening, or the dates while it runs.
  const line = useMemo(() => {
    if (stage === 'live') return t.dates;
    const ms = Math.max(0, Date.parse(startDate) - now);
    const d = Math.floor(ms / 86400000);
    const hh = String(Math.floor((ms % 86400000) / 3600000)).padStart(2, '0');
    if (locale === 'ar') return `${t.startsIn} ${d} ي ${hh} س · ${t.dates}`;
    return `${t.startsIn} ${d}${locale === 'en' ? 'd' : 'j'} ${hh}h · ${t.dates}`;
  }, [stage, startDate, t, locale, now]);
  void endDate;

  if (phase === 'hidden') return null;

  return (
    <div
      className={`gift-intro ${phase === 'leaving' ? 'is-open' : ''}`}
      onClick={leave}
      role="presentation"
      aria-hidden="true"
    >
      <div className="gift-door gift-door--l">
        <span className="gift-ribbon-h" />
      </div>
      <div className="gift-door gift-door--r">
        <span className="gift-ribbon-h" />
      </div>

      <div className="gift-snow">
        <WinterAmbience mode="contained" tone="dark" density={0.4} />
      </div>
      <div className="gift-sheen" />

      <div className="gift-copy gift-copy--top">
        <div className="gift-logo" />
        <p className="gift-house">{t.house}</p>
      </div>

      <div className="gift-copy gift-copy--bottom">
        <p className="gift-event">{t.eventName}</p>
        <p className="gift-offer">
          {t.upTo} <span dir="ltr">−{pct}%</span>
        </p>
        <p className="gift-line">{line}</p>
      </div>

      <p className="gift-hint">{t.enter}</p>
    </div>
  );
}
