'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { SEASONAL_DESIGN_ENABLED } from '@/lib/seasonalTheme';
import { setSeason, useSeason, readSeasonPreview } from './seasonalStore';
import SnowButtons from './SnowButtons';
import type { EventTexts } from '@/lib/noelEventTypes';
import './newyear.css';
import './eventSkin.css';

const WinterAmbience = dynamic(() => import('./WinterAmbience'), { ssr: false });

type EventInfo = { phase: string; startDate: string; endDate: string; headlinePct?: number; defaultDiscountPercent?: number; texts?: EventTexts; wheelEnabled?: boolean; sold?: Record<number, number> };

/**
 * Turns the Les Fêtes NAY design on across the whole website while the event is
 * scheduled or running (or in preview with ?ny=preview, kept for the visit).
 * Mounted once in the locale layout. Switch everything off with SEASONAL_DESIGN_ENABLED.
 */
export default function SeasonalSite() {
  const pathname = usePathname() || '';
  const season = useSeason();
  const [info, setInfo] = useState<EventInfo | null>(null);

  useEffect(() => {
    if (!SEASONAL_DESIGN_ENABLED) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The database can be waking up: a failed answer is retried (1.5 s, 3 s, 6 s, 10 s…)
    // so the festive header, buttons and cards never stay off for the whole visit.
    const load = (attempt: number) => {
      fetch('/api/noel-event', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => {
          if (!cancelled && d && typeof d.phase === 'string') setInfo(d);
          else if (!cancelled) throw new Error('bad answer');
        })
        .catch(() => {
          if (cancelled || attempt >= 7) return;
          timer = setTimeout(() => load(attempt + 1), Math.min(1500 * 2 ** attempt, 10000));
        });
    };
    load(0);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Work out the stage; preview (?ny=preview) follows the real calendar.
  useEffect(() => {
    if (!SEASONAL_DESIGN_ENABLED || !info) return;
    const preview = readSeasonPreview();
    const real = info.phase === 'upcoming' || info.phase === 'live' ? (info.phase as 'upcoming' | 'live') : null;
    const stage = real ?? (preview ? (Date.now() < Date.parse(info.startDate) ? 'upcoming' : 'live') : null);
    setSeason({
      active: !!stage,
      stage,
      startDate: info.startDate,
      endDate: info.endDate,
      pct: info.headlinePct || info.defaultDiscountPercent || 20,
      preview,
      texts: info.texts,
      wheelEnabled: info.wheelEnabled !== false,
      sold: info.sold && typeof info.sold === 'object' ? info.sold : {},
    });
  }, [info, pathname]);

  // Keep the theme classes on <html> on every page (pages may toggle ny27-on themselves).
  useEffect(() => {
    const root = document.documentElement;
    if (!season.active) {
      root.classList.remove('ny27-site');
      return;
    }
    root.classList.add('ny27-site', 'ny27-on');
    root.classList.toggle('ny27-preview', season.preview);
  }, [season.active, season.preview, pathname]);

  // Product cards follow the cursor: light position and a gentle tilt ([data-ny-card], CSS in newyear.css).
  useEffect(() => {
    if (!season.active || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let current: HTMLElement | null = null;
    let last: PointerEvent | null = null;
    let frame = 0;
    const reset = (el: HTMLElement) => {
      for (const v of ['--mx', '--my', '--rx', '--ry']) el.style.removeProperty(v);
    };
    const apply = () => {
      frame = 0;
      if (!last) return;
      const target = last.target instanceof Element ? last.target : null;
      const card = (target?.closest('[data-ny-card]') as HTMLElement | null) ?? null;
      if (card !== current) {
        if (current) reset(current);
        current = card;
      }
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = last.clientX - r.left;
      const y = last.clientY - r.top;
      card.style.setProperty('--mx', `${x.toFixed(0)}px`);
      card.style.setProperty('--my', `${y.toFixed(0)}px`);
      if (!reduce) {
        card.style.setProperty('--rx', `${((x / r.width - 0.5) * 7).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(-(y / r.height - 0.5) * 7).toFixed(2)}deg`);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (current) reset(current);
      current = null;
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
      if (current) reset(current);
    };
  }, [season.active]);

  if (!season.active) return null;
  // The homepage and /noel run their own snow.
  const own = /^\/(fr|en|ar)\/?$/.test(pathname) || /\/noel\/?$/.test(pathname);
  return (
    <>
      <SnowButtons />
      {own ? null : <WinterAmbience mode="page" density={0.55} />}
    </>
  );
}
