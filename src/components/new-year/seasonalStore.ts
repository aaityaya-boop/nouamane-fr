'use client';

import { useSyncExternalStore } from 'react';
import type { EventTexts } from '@/lib/noelEventTypes';

/**
 * Site-wide state of "Les Fêtes NAY", set once by <SeasonalSite/> in the locale layout and
 * read by the header (countdown bar, hide-on-entry) and the product page badge.
 */
export type SeasonState = {
  active: boolean;
  stage: 'upcoming' | 'live' | null;
  startDate: string;
  endDate: string;
  pct: number;
  preview: boolean;
  /** Texts rewritten in the admin. */
  texts?: EventTexts;
  /** The wheel switched on in the admin. */
  wheelEnabled?: boolean;
  /** "Vendu à X %" of the products on sale today (productId → percent). */
  sold?: Record<number, number>;
};

const INITIAL: SeasonState = { active: false, stage: null, startDate: '', endDate: '', pct: 20, preview: false };
let state: SeasonState = INITIAL;
const listeners = new Set<() => void>();

export function setSeason(next: SeasonState) {
  state = next;
  listeners.forEach((l) => l());
}

export function useSeason(): SeasonState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => INITIAL
  );
}

const PREVIEW_KEY = 'nay-fetes-preview';

/** Preview mode for the event look: ?ny=preview turns it on for the visit, ?ny=off turns it off. */
export function readSeasonPreview(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search).get('ny');
    if (q === 'preview') sessionStorage.setItem(PREVIEW_KEY, '1');
    if (q === 'off') sessionStorage.removeItem(PREVIEW_KEY);
    return sessionStorage.getItem(PREVIEW_KEY) === '1';
  } catch {
    return new URLSearchParams(window.location.search).get('ny') === 'preview';
  }
}

/** Keeps preview on when following a link to the event page (it reads ?ny=preview on the server). */
export function noelQs(): string {
  return state.preview ? '?ny=preview' : '';
}
