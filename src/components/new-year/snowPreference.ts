'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'nay-ny2027-snow';
const EVENT = 'nay-snow-change';

function read(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** Visitor's snow on/off choice, shared by every component on the page and kept across visits. */
export function useSnowPreference(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);

  useEffect(() => {
    setOn(read());
    const sync = () => setOn(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback((next: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {}
    setOn(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [on, update];
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return reduced;
}

/** Marks the page as "in season" (html.ny27-on) so CSS can dress cards with snow. */
export function useSeasonClass(active: boolean, preview = false) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    root.classList.add('ny27-on');
    if (preview) root.classList.add('ny27-preview');
    return () => root.classList.remove('ny27-on', 'ny27-preview');
  }, [active, preview]);
}
