'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_NOEL_EVENT,
  computeEventPrice,
  type NoelEventConfig,
  type NoelEventItem,
  type NoelEventPhase,
} from '@/lib/noelEventTypes';

/* Shared state of the "Événements" admin: one draft for every tab, saved in one go. */

export type CatalogueRow = {
  id: number;
  name: string;
  slug: string;
  brand?: string | null;
  gender?: string | null;
  subcategory?: string | null;
  image: string;
  inStock: boolean;
  onSaleNow: boolean;
  price: number;
  originalPrice: number | null;
};

export type WheelPrizeRow = {
  id: string;
  label: string;
  kind: 'percentage' | 'fixed' | 'free_shipping';
  defaultMinOrder: number;
  defaultOdds: number;
  won: number;
};

export type ApiState = {
  config: NoelEventConfig;
  phase: NoelEventPhase;
  state: { status: string; appliedAt?: string; revertedAt?: string; applied: number; keptManual: number[] };
  stats: { orders: number; revenue: number };
  catalogue: CatalogueRow[];
  wheel: { prizes: WheelPrizeRow[]; totalSpins: number };
  /** "Vendu à X %": real figure per event product (auto), and what the customers see. */
  sold?: { productId: number; auto: number; units: number; stock: number; manual: number | null; shown: number }[];
};

export const RED = '#b5122f';
export const mad = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} MAD`;

/* Dates are edited and shown in GMT (UTC+0). */
export const toInput = (iso: string) => new Date(iso).toISOString().slice(0, 16);
export const fromInput = (v: string) => `${v}:00Z`;
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { timeZone: 'UTC', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });
export const fmtDay = (key: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(`${key}T00:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...opts });

export function phaseOf(c: NoelEventConfig): NoelEventPhase {
  if (!c.enabled) return 'off';
  const now = Date.now();
  if (now < Date.parse(c.startDate)) return 'upcoming';
  if (now > Date.parse(c.endDate)) return 'ended';
  return 'live';
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative shrink-0 w-11 h-6 rounded-full transition-colors cursor-pointer ${on ? 'bg-[#b5122f]' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

/** A white settings card with a title. */
export function Card({ title, hint, children, aside }: { title: string; hint?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-extrabold text-slate-900">{title}</h2>
          {hint && <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500 max-w-[720px]">{hint}</p>}
        </div>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

type Priced = { p: CatalogueRow; it: NoelEventItem; ev: number | null; pct: number };

type Ctx = {
  data: ApiState | null;
  draft: NoelEventConfig;
  setDraft: React.Dispatch<React.SetStateAction<NoelEventConfig>>;
  loading: boolean;
  error: string;
  setError: (v: string) => void;
  reload: () => Promise<void>;
  dirty: boolean;
  byId: Map<number, CatalogueRow>;
  itemById: Map<number, NoelEventItem>;
  priced: Priced[];
  setItems: (items: NoelEventItem[]) => void;
  patchItem: (id: number, patch: Partial<NoelEventItem>) => void;
};

const FetesCtx = createContext<Ctx | null>(null);

export function useFetes(): Ctx {
  const v = useContext(FetesCtx);
  if (!v) throw new Error('useFetes outside FetesAdminProvider');
  return v;
}

export function FetesAdminProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<ApiState | null>(null);
  const [draft, setDraft] = useState<NoelEventConfig>(DEFAULT_NOEL_EVENT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/noel-event', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Chargement impossible');
      setData(json);
      setDraft(json.config);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const byId = useMemo(() => new Map((data?.catalogue || []).map((p) => [p.id, p])), [data]);
  const itemById = useMemo(() => new Map(draft.items.map((i) => [i.productId, i])), [draft.items]);
  const dirty = useMemo(
    () => !!data && JSON.stringify({ ...draft, updatedAt: undefined }) !== JSON.stringify({ ...data.config, updatedAt: undefined }),
    [draft, data]
  );
  const priced = useMemo(
    () =>
      draft.items
        .map((it) => {
          const p = byId.get(it.productId);
          if (!p) return null;
          const ev = computeEventPrice(p.price, it, draft);
          return { p, it, ev, pct: ev ? Math.round((1 - ev / p.price) * 100) : 0 };
        })
        .filter(Boolean) as Priced[],
    [draft, byId]
  );

  const setItems = useCallback((items: NoelEventItem[]) => setDraft((d) => ({ ...d, items })), []);
  const patchItem = useCallback(
    (id: number, patch: Partial<NoelEventItem>) =>
      setDraft((d) => ({ ...d, items: d.items.map((i) => (i.productId === id ? { ...i, ...patch } : i)) })),
    []
  );

  const value: Ctx = { data, draft, setDraft, loading, error, setError, reload, dirty, byId, itemById, priced, setItems, patchItem };
  return <FetesCtx.Provider value={value}>{children}</FetesCtx.Provider>;
}
