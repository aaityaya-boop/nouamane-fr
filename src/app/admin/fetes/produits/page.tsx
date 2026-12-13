'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { AlertTriangle, ArrowRightLeft, Check, Plus, Search, Trash2, X } from 'lucide-react';
import { computeEventPrice, dayKey, eventDays, itemDay, type NoelEventItem } from '@/lib/noelEventTypes';
import { Card, fmtDay, mad, useFetes, type CatalogueRow } from '../FetesAdminContext';

/*
 * Événements → Les Fêtes NAY → Produits du jour. Each day of the event gets its products
 * (7 by default); at midnight GMT they go on sale and stay there until the end.
 */

type Filter = 'all' | 'free' | 'women' | 'men' | 'unisex' | 'testeurs' | 'coffrets';

const FILTERS: [Filter, string][] = [
  ['all', 'Tous'],
  ['free', 'Non programmés'],
  ['women', 'Femme'],
  ['men', 'Homme'],
  ['unisex', 'Mixte'],
  ['testeurs', 'Testeurs'],
  ['coffrets', 'Coffrets'],
];

export default function FetesProductsPage() {
  const { data, draft, setDraft, byId, itemById, setItems, patchItem } = useFetes();
  const days = eventDays(draft);
  const today = dayKey(new Date());
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked && days.includes(picked) ? picked : days.includes(today) ? today : days[0] ?? '';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(60);

  const dayOf = (it: NoelEventItem) => itemDay(it, draft);
  const numberOf = (key: string) => days.indexOf(key) + 1;
  const perDay = useMemo(() => {
    const m = new Map<string, NoelEventItem[]>();
    for (const it of draft.items) m.set(itemDay(it, draft), [...(m.get(itemDay(it, draft)) ?? []), it]);
    return m;
  }, [draft]);
  const dayItems = perDay.get(selected) ?? [];
  const outside = draft.items.filter((it) => !days.includes(dayOf(it)));

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.catalogue || []).filter((p) => {
      if (q && !`${p.name} ${p.brand || ''}`.toLowerCase().includes(q)) return false;
      if (filter === 'free') return !itemById.has(p.id);
      if (filter === 'coffrets') return p.subcategory === 'coffrets';
      if (filter === 'testeurs') return /test/i.test(`${p.subcategory} ${p.name}`);
      if (filter === 'women' || filter === 'men' || filter === 'unisex') return p.gender === filter && p.subcategory !== 'coffrets';
      return true;
    });
  }, [data, query, filter, itemById]);

  const add = (id: number) => setItems([...draft.items, { productId: id, day: selected }]);
  const remove = (id: number) => setItems(draft.items.filter((i) => i.productId !== id));
  const moveHere = (id: number) => patchItem(id, { day: selected });

  const stateOf = (key: string) => (key < today ? 'past' : key === today ? 'today' : 'next');

  return (
    <div className="space-y-5">
      <Card
        title="Calendrier des drops"
        hint="Chaque jour à minuit (GMT), les produits du jour passent au prix des Fêtes et y restent jusqu’à la clôture. Les clients ne voient pas les produits des jours suivants avant leur jour."
        aside={
          <label className="flex items-center gap-2 text-[12px] font-bold text-slate-700 whitespace-nowrap">
            Produits par jour
            <input
              type="number"
              min={1}
              max={50}
              value={draft.dailyCount}
              onChange={(e) => setDraft((d) => ({ ...d, dailyCount: Math.max(1, Math.min(50, Number(e.target.value) || 1)) }))}
              className="w-[64px] rounded-lg border border-slate-200 px-2 py-1.5 text-center font-bold"
            />
          </label>
        }
      >
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          {days.map((key, k) => {
            const count = perDay.get(key)?.length ?? 0;
            const full = count >= draft.dailyCount;
            const over = count > draft.dailyCount;
            const st = stateOf(key);
            const active = key === selected;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPicked(key)}
                aria-pressed={active}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                  active ? 'border-[#b5122f] bg-rose-50/60 ring-1 ring-[#b5122f]' : 'border-slate-200 hover:border-rose-300 bg-white'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#b5122f]">Jour {k + 1}</span>
                  {st === 'today' ? (
                    <span className="text-[9.5px] font-bold uppercase rounded bg-[#b5122f] text-white px-1.5 py-0.5">Aujourd’hui</span>
                  ) : st === 'past' ? (
                    <span className="text-[9.5px] font-bold uppercase text-slate-400">Passé</span>
                  ) : null}
                </span>
                <span className="mt-1 block text-[13px] font-bold text-slate-800 capitalize">{fmtDay(key)}</span>
                <span className={`mt-2 block text-[12px] font-extrabold tabular-nums ${over ? 'text-amber-600' : full ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {count} / {draft.dailyCount}
                </span>
                <span className="mt-1.5 block h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <span
                    className={`block h-full rounded-full ${over ? 'bg-amber-500' : full ? 'bg-emerald-500' : 'bg-[#b5122f]'}`}
                    style={{ width: `${Math.min(100, (count / draft.dailyCount) * 100)}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>
        {days.length === 0 && <p className="text-[13px] text-slate-500">Choisissez d’abord les dates dans Réglages.</p>}
      </Card>

      {outside.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-[13px] font-bold text-amber-800">
            <AlertTriangle size={16} /> {outside.length} produit(s) programmé(s) en dehors des dates de l’événement : ils ne passeront pas en promotion.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {outside.map((it) => (
              <span key={it.productId} className="inline-flex items-center gap-2 rounded-lg bg-white border border-amber-200 px-2.5 py-1.5 text-[12px]">
                {byId.get(it.productId)?.name ?? `#${it.productId}`}
                <span className="text-amber-700">({it.day})</span>
                <button type="button" onClick={() => moveHere(it.productId)} className="font-bold text-[#b5122f] cursor-pointer">
                  Placer au jour {numberOf(selected)}
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-5 items-start">
        {/* the selected day */}
        <Card
          title={selected ? `Jour ${numberOf(selected)} · ${fmtDay(selected, { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Jour'}
          hint={`${dayItems.length} produit(s) sur ${draft.dailyCount}. Remise par défaut −${draft.defaultDiscountPercent}% ; vous pouvez donner une remise ou un prix fixe à chaque produit.`}
        >
          <ul className="space-y-2">
            {dayItems.map((it) => {
              const p = byId.get(it.productId);
              return p ? <DayRow key={it.productId} p={p} it={it} days={days} onRemove={() => remove(p.id)} /> : null;
            })}
            {Array.from({ length: Math.max(0, draft.dailyCount - dayItems.length) }, (_, k) => (
              <li key={`slot-${k}`} className="rounded-xl border border-dashed border-slate-300 px-4 py-3.5 text-[12.5px] text-slate-400">
                Emplacement libre : ajoutez un produit depuis le catalogue.
              </li>
            ))}
          </ul>
          {dayItems.length > draft.dailyCount && (
            <p className="mt-3 flex items-center gap-2 text-[12px] font-semibold text-amber-700">
              <AlertTriangle size={14} /> Plus de {draft.dailyCount} produits ce jour-là : ils passeront tous en promotion.
            </p>
          )}
        </Card>

        {/* the catalogue */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden xl:sticky xl:top-4">
          <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-900">Catalogue</h2>
              <p className="text-[12px] text-slate-500">Ajoutez des produits au jour {numberOf(selected)}, ou déplacez-y un produit d’un autre jour.</p>
            </div>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(60);
                }}
                placeholder="Rechercher un parfum ou une marque…"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-200"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto">
              {FILTERS.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setFilter(k);
                    setLimit(60);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${
                    filter === k ? 'bg-rose-50 text-[#9e0f28] border-rose-200' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ul className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
            {rows.slice(0, limit).map((p) => {
              const it = itemById.get(p.id);
              const on = it ? dayOf(it) : null;
              return (
                <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Thumb src={p.image} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-slate-800 truncate">{p.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.brand} · {mad(p.price)}
                      {!p.inStock && <span className="ms-2 font-semibold text-amber-600">Rupture</span>}
                    </p>
                  </div>
                  {on === selected ? (
                    <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-600">
                      <Check size={14} /> Ce jour
                    </span>
                  ) : on ? (
                    <button
                      type="button"
                      onClick={() => moveHere(p.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11.5px] font-bold text-slate-600 hover:border-rose-300 cursor-pointer"
                      title="Déplacer vers le jour sélectionné"
                    >
                      <ArrowRightLeft size={13} /> {days.includes(on) ? `Jour ${numberOf(on)}` : 'Hors dates'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => add(p.id)}
                      disabled={!selected}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-2.5 py-1.5 text-[11.5px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      <Plus size={13} /> Ajouter
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {rows.length === 0 && <p className="py-10 text-center text-[13px] text-slate-500">Aucun produit.</p>}
          {rows.length > limit && (
            <div className="p-3 text-center border-t border-slate-100">
              <button type="button" onClick={() => setLimit((l) => l + 120)} className="rounded-xl border border-slate-200 px-4 py-2 text-[12px] font-bold text-slate-700 cursor-pointer">
                Afficher plus ({rows.length - limit} restants)
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function DayRow({ p, it, days, onRemove }: { p: CatalogueRow; it: NoelEventItem; days: string[]; onRemove: () => void }) {
  const { draft, patchItem } = useFetes();
  const ev = computeEventPrice(p.price, it, draft);
  const pct = ev ? Math.round((1 - ev / p.price) * 100) : 0;
  return (
    <li className="rounded-xl border border-slate-200 p-3">
      <div className="flex items-center gap-3">
        <Thumb src={p.image} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-slate-800 truncate">{p.name}</p>
          <p className="text-[11px] text-slate-500">
            {p.brand} · prix normal {mad(p.price)}
            {!p.inStock && <span className="ms-2 font-semibold text-amber-600">Rupture</span>}
          </p>
        </div>
        <div className="text-right shrink-0">
          {ev ? (
            <>
              <p className="text-[14px] font-extrabold text-[#b5122f] tabular-nums">{mad(ev)}</p>
              <p className="text-[10.5px] font-bold text-slate-500">−{pct}%</p>
            </>
          ) : (
            <p className="text-[11px] font-semibold text-amber-600">Pas une remise</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
          Remise %
          <input
            type="number"
            min={1}
            max={90}
            value={it.discountPercent ?? ''}
            placeholder={String(draft.defaultDiscountPercent)}
            disabled={!!it.eventPrice}
            onChange={(e) => patchItem(p.id, { discountPercent: e.target.value === '' ? undefined : Number(e.target.value) })}
            className="w-[60px] rounded-lg border border-slate-200 px-2 py-1 text-center font-bold text-slate-800 disabled:opacity-40"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
          ou prix fixe
          <input
            type="number"
            min={1}
            value={it.eventPrice ?? ''}
            placeholder="—"
            onChange={(e) => patchItem(p.id, { eventPrice: e.target.value === '' ? undefined : Number(e.target.value) })}
            className="w-[80px] rounded-lg border border-slate-200 px-2 py-1 text-center font-bold text-slate-800"
          />
          {it.eventPrice ? (
            <button type="button" onClick={() => patchItem(p.id, { eventPrice: undefined })} className="text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Effacer le prix fixe">
              <X size={14} />
            </button>
          ) : null}
        </label>
        <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
          Jour
          <select
            value={itemDay(it, draft)}
            onChange={(e) => patchItem(p.id, { day: e.target.value })}
            className="rounded-lg border border-slate-200 px-2 py-1 font-bold text-slate-800"
          >
            {days.map((key, k) => (
              <option key={key} value={key}>
                Jour {k + 1} · {fmtDay(key)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onRemove}
          className="ms-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-[11.5px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
        >
          <Trash2 size={13} /> Retirer
        </button>
      </div>
    </li>
  );
}

function Thumb({ src }: { src: string }) {
  return (
    <span className="relative w-10 h-10 rounded-lg bg-white border border-slate-100 overflow-hidden shrink-0">
      {src && <Image src={src} alt="" fill sizes="40px" className="object-contain p-0.5" />}
    </span>
  );
}
