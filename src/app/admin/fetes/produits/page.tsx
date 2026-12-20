'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { AlertTriangle, ArrowRightLeft, Check, Download, Eraser, PackageX, Plus, RefreshCw, Search, Star, Trash2, Wand2, X } from 'lucide-react';
import { computeEventPrice, dayKey, eventDays, itemDay, type NoelEventItem } from '@/lib/noelEventTypes';
import { Card, Toggle, fmtDay, mad, useFetes, type CatalogueRow } from '../FetesAdminContext';
import {
  DEFAULT_AUTOFILL,
  GENDER_LABEL,
  autoFill,
  calendarCsv,
  downloadText,
  findReplacement,
  genderOf,
  keyDayOf,
  type AutoFillOptions,
} from '../fetesPlanning';

/*
 * Événements → Les Fêtes NAY → Produits du jour. Each day of the event gets its products
 * (7 by default); at midnight GMT they go on sale and stay there until the end.
 * Tools: automatic filling, replacement of out-of-stock products, one discount for a whole
 * day, CSV export. Everything edits the draft; nothing reaches the shop before "Enregistrer".
 */

type Filter = 'all' | 'free' | 'women' | 'men' | 'unisex' | 'testeurs' | 'coffrets';
type Sort = 'name' | 'price_desc' | 'price_asc';

const FILTERS: [Filter, string][] = [
  ['all', 'Tous'],
  ['free', 'Non programmés'],
  ['women', 'Femme'],
  ['men', 'Homme'],
  ['unisex', 'Mixte'],
  ['testeurs', 'Testeurs'],
  ['coffrets', 'Coffrets'],
];

const DAY_DISCOUNTS = [20, 30, 40, 50];

export default function FetesProductsPage() {
  const { data, draft, setDraft, byId, itemById, setItems, patchItem } = useFetes();
  const days = eventDays(draft);
  const today = dayKey(new Date());
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked && days.includes(picked) ? picked : days.includes(today) ? today : days[0] ?? '';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('name');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [limit, setLimit] = useState(60);
  const [fillOpen, setFillOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const catalogue = useMemo(() => data?.catalogue ?? [], [data]);
  const dayOf = (it: NoelEventItem) => itemDay(it, draft);
  const numberOf = (key: string) => days.indexOf(key) + 1;
  const perDay = useMemo(() => {
    const m = new Map<string, NoelEventItem[]>();
    for (const it of draft.items) m.set(itemDay(it, draft), [...(m.get(itemDay(it, draft)) ?? []), it]);
    return m;
  }, [draft]);
  const dayItems = perDay.get(selected) ?? [];
  const outside = draft.items.filter((it) => !days.includes(dayOf(it)));
  const outOfStock = draft.items.filter((it) => byId.get(it.productId) && !byId.get(it.productId)!.inStock);
  const scheduled = useMemo(() => new Set(draft.items.map((i) => i.productId)), [draft.items]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = catalogue.filter((p) => {
      if (q && !`${p.name} ${p.brand || ''}`.toLowerCase().includes(q)) return false;
      if (inStockOnly && !p.inStock) return false;
      if (filter === 'free') return !itemById.has(p.id);
      if (filter === 'coffrets') return p.subcategory === 'coffrets';
      if (filter === 'testeurs') return /test/i.test(`${p.subcategory} ${p.name}`);
      if (filter === 'women' || filter === 'men' || filter === 'unisex') return p.gender === filter && p.subcategory !== 'coffrets';
      return true;
    });
    if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    return list;
  }, [catalogue, query, filter, itemById, sort, inStockOnly]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 4500);
  };
  const add = (id: number) => setItems([...draft.items, { productId: id, day: selected }]);
  const remove = (id: number) => setItems(draft.items.filter((i) => i.productId !== id));
  const moveHere = (id: number) => patchItem(id, { day: selected });
  const clearDay = () => setItems(draft.items.filter((i) => dayOf(i) !== selected));
  const discountDay = (pct: number) =>
    setItems(draft.items.map((i) => (dayOf(i) === selected ? { ...i, discountPercent: pct, eventPrice: undefined } : i)));

  /** Swap a product for the closest one in stock, keeping its day and its discount. */
  const replace = (id: number, taken: Set<number> = scheduled) => {
    const p = byId.get(id);
    const next = p ? findReplacement(p, catalogue, taken) : null;
    if (!p || !next) return null;
    return next;
  };
  const replaceOne = (id: number) => {
    const next = replace(id);
    if (!next) return flash('Aucun produit équivalent en stock.');
    setItems(draft.items.map((i) => (i.productId === id ? { ...i, productId: next.id } : i)));
    flash(`Remplacé par ${next.name}.`);
  };
  const replaceAll = () => {
    const taken = new Set(scheduled);
    let n = 0;
    const items = draft.items.map((i) => {
      const p = byId.get(i.productId);
      if (!p || p.inStock) return i;
      const next = replace(i.productId, taken);
      if (!next) return i;
      taken.add(next.id);
      n++;
      return { ...i, productId: next.id };
    });
    setItems(items);
    flash(n ? `${n} produit(s) remplacé(s) par un équivalent en stock.` : 'Aucun produit équivalent en stock.');
  };

  const exportCsv = () => downloadText(`fetes-nay-calendrier-${dayKey(new Date())}.csv`, calendarCsv(days, draft.items, byId, draft));

  const stateOf = (key: string) => (key < today ? 'past' : key === today ? 'today' : 'next');
  const keyDay = keyDayOf(selected);

  // the selected day at a glance
  const dayPriced = dayItems
    .map((it) => {
      const p = byId.get(it.productId);
      const ev = p ? computeEventPrice(p.price, it, draft) : null;
      return p && ev ? { p, pct: Math.round((1 - ev / p.price) * 100) } : null;
    })
    .filter(Boolean) as { p: CatalogueRow; pct: number }[];
  const dayAvg = dayPriced.length ? Math.round(dayPriced.reduce((s, x) => s + x.pct, 0) / dayPriced.length) : 0;
  const split = (['women', 'men', 'unisex'] as const).map((g) => [g, dayItems.filter((it) => byId.get(it.productId) && genderOf(byId.get(it.productId)!) === g).length] as const);

  return (
    <div className="space-y-5">
      <Card
        title="Calendrier des drops"
        hint="Chaque jour à minuit (GMT), les produits du jour passent au prix des Fêtes et y restent jusqu’à la clôture. Les clients ne voient pas les produits des jours suivants avant leur jour."
        aside={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <label className="flex items-center gap-2 text-[12px] font-bold text-slate-700 whitespace-nowrap">
              Produits par jour
              <input
                type="number"
                min={1}
                max={50}
                value={draft.dailyCount}
                onChange={(e) => setDraft((d) => ({ ...d, dailyCount: Math.max(1, Math.min(50, Number(e.target.value) || 1)) }))}
                className="w-[60px] rounded-lg border border-slate-200 px-2 py-1.5 text-center font-bold"
              />
            </label>
            <button
              type="button"
              onClick={exportCsv}
              disabled={draft.items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-700 hover:border-rose-300 disabled:opacity-40 cursor-pointer"
            >
              <Download size={14} /> Exporter
            </button>
            <button
              type="button"
              onClick={() => setFillOpen(true)}
              disabled={days.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#b5122f] hover:bg-[#9e0f28] text-white px-3 py-1.5 text-[12px] font-extrabold disabled:opacity-40 cursor-pointer"
            >
              <Wand2 size={14} /> Remplir automatiquement
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-2.5">
          {days.map((key, k) => {
            const list = perDay.get(key) ?? [];
            const count = list.length;
            const full = count >= draft.dailyCount;
            const over = count > draft.dailyCount;
            const st = stateOf(key);
            const active = key === selected;
            const special = keyDayOf(key);
            const rupture = list.some((it) => byId.get(it.productId) && !byId.get(it.productId)!.inStock);
            const thumbs = list.slice(0, 5).map((it) => byId.get(it.productId)).filter(Boolean) as CatalogueRow[];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPicked(key)}
                aria-pressed={active}
                className={`relative text-left rounded-xl border p-3 transition-all cursor-pointer ${
                  active ? 'border-[#b5122f] bg-rose-50/60 ring-1 ring-[#b5122f] shadow-sm' : 'border-slate-200 hover:border-rose-300 hover:shadow-sm bg-white'
                } ${st === 'past' && !active ? 'opacity-70' : ''}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#b5122f]">Jour {k + 1}</span>
                  {st === 'today' ? (
                    <span className="text-[9.5px] font-bold uppercase rounded bg-[#b5122f] text-white px-1.5 py-0.5">Aujourd’hui</span>
                  ) : st === 'past' ? (
                    <span className="text-[9.5px] font-bold uppercase text-slate-400">Passé</span>
                  ) : rupture ? (
                    <PackageX size={14} className="text-amber-500" aria-label="Produit en rupture" />
                  ) : null}
                </span>
                <span className="mt-1 block text-[13px] font-bold text-slate-800 capitalize">{fmtDay(key)}</span>
                <span className={`mt-0.5 flex items-center gap-1 text-[10.5px] font-bold min-h-[15px] ${special ? 'text-[#b5122f]' : 'text-transparent'}`}>
                  {special && <Star size={11} className="fill-current" />} {special ?? '·'}
                </span>
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="flex -space-x-2">
                    {thumbs.length ? (
                      thumbs.map((p) => (
                        <span key={p.id} className="relative w-7 h-7 rounded-full bg-white border-2 border-white ring-1 ring-slate-200 overflow-hidden">
                          {p.image && <Image src={p.image} alt="" fill sizes="28px" className="object-contain" />}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-slate-400">Aucun produit</span>
                    )}
                  </span>
                  <span className={`text-[12px] font-extrabold tabular-nums ${over ? 'text-amber-600' : full ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {count}/{draft.dailyCount}
                  </span>
                </span>
                <span className="mt-2 block h-1.5 rounded-full bg-slate-100 overflow-hidden">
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

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-800">
          <Check size={16} /> {notice} Pensez à enregistrer.
        </div>
      )}

      {outOfStock.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-[13px] font-bold text-amber-800">
              <PackageX size={16} /> {outOfStock.length} produit(s) programmé(s) en rupture de stock : les clients ne pourront pas les commander.
            </p>
            <button type="button" onClick={replaceAll} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-[12px] font-extrabold cursor-pointer">
              <RefreshCw size={13} /> Tout remplacer
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {outOfStock.map((it) => (
              <span key={it.productId} className="inline-flex items-center gap-2 rounded-lg bg-white border border-amber-200 px-2.5 py-1.5 text-[12px]">
                {byId.get(it.productId)?.name}
                <span className="text-amber-700">{days.includes(dayOf(it)) ? `Jour ${numberOf(dayOf(it))}` : 'Hors dates'}</span>
                <button type="button" onClick={() => replaceOne(it.productId)} className="font-bold text-[#b5122f] cursor-pointer">
                  Remplacer
                </button>
                <button type="button" onClick={() => remove(it.productId)} className="text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Retirer">
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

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
          aside={
            dayItems.length > 0 ? (
              <button
                type="button"
                onClick={clearDay}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11.5px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <Eraser size={13} /> Vider le jour
              </button>
            ) : null
          }
        >
          {keyDay && (
            <div className="mb-4 flex gap-2.5 rounded-xl bg-rose-50 border border-rose-100 px-3.5 py-3 text-[12px] leading-relaxed text-[#8a0d24]">
              <Star size={15} className="mt-0.5 shrink-0 fill-current" />
              <span>
                <b>{keyDay} : jour fort.</b> C’est l’un des jours où l’on achète le plus de cadeaux. Placez ici vos parfums les plus demandés et vos plus belles remises.
              </span>
            </div>
          )}

          {dayItems.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-3">
              <span className="text-[12px] text-slate-500">
                Remise moyenne <b className="text-slate-900 tabular-nums">−{dayAvg}%</b>
              </span>
              <span className="text-[12px] text-slate-500">
                {split
                  .filter(([, n]) => n > 0)
                  .map(([g, n]) => `${n} ${GENDER_LABEL[g]}`)
                  .join(' · ')}
              </span>
              <span className="ms-auto flex items-center gap-1.5">
                <span className="text-[11.5px] font-semibold text-slate-500">Tout le jour à</span>
                {DAY_DISCOUNTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => discountDay(v)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-bold text-slate-700 hover:border-[#b5122f] hover:text-[#b5122f] cursor-pointer"
                  >
                    −{v}%
                  </button>
                ))}
              </span>
            </div>
          )}

          <ul className="space-y-2">
            {dayItems.map((it) => {
              const p = byId.get(it.productId);
              return p ? <DayRow key={it.productId} p={p} it={it} days={days} onRemove={() => remove(p.id)} onReplace={() => replaceOne(p.id)} /> : null;
            })}
            {Array.from({ length: Math.max(0, draft.dailyCount - dayItems.length) }, (_, k) => (
              <li key={`slot-${k}`} className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3.5 text-[12.5px] text-slate-400">
                <span className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center">
                  <Plus size={15} />
                </span>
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
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-extrabold text-slate-900">Catalogue</h2>
                <p className="text-[12px] text-slate-500">
                  Ajoutez des produits au jour {numberOf(selected)}, ou déplacez-y un produit d’un autre jour. {scheduled.size} / {catalogue.length} programmés.
                </p>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-2">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  aria-label="Trier le catalogue"
                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-[12px] font-bold text-slate-700"
                >
                  <option value="name">Nom A→Z</option>
                  <option value="price_desc">Prix décroissant</option>
                  <option value="price_asc">Prix croissant</option>
                </select>
                <label className="flex items-center gap-2 text-[11.5px] font-bold text-slate-600">
                  En stock seulement
                  <Toggle on={inStockOnly} onChange={setInStockOnly} label="Seulement les produits en stock" />
                </label>
              </div>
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
              const preview = computeEventPrice(p.price, it ?? { productId: p.id }, draft);
              return (
                <li key={p.id} className={`flex items-center gap-3 px-4 py-2.5 ${on === selected ? 'bg-emerald-50/40' : ''}`}>
                  <Thumb src={p.image} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-slate-800 truncate">{p.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {p.brand} · <span className="line-through decoration-slate-300">{mad(p.price)}</span>
                      {preview ? <b className="ms-1 text-[#b5122f]">{mad(preview)}</b> : null}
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-[#b5122f] text-white px-2.5 py-1.5 text-[11.5px] font-bold disabled:opacity-40 cursor-pointer transition-colors"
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

      {fillOpen && (
        <AutoFillDialog
          selected={selected}
          selectedLabel={`Jour ${numberOf(selected)} · ${fmtDay(selected)}`}
          onClose={() => setFillOpen(false)}
          onDone={(n) => {
            setFillOpen(false);
            flash(n ? `${n} produit(s) ajouté(s) au calendrier.` : 'Aucun produit à ajouter : les jours sont déjà complets.');
          }}
        />
      )}
    </div>
  );
}

function AutoFillDialog({ selected, selectedLabel, onClose, onDone }: { selected: string; selectedLabel: string; onClose: () => void; onDone: (n: number) => void }) {
  const { data, draft, setItems } = useFetes();
  const [opts, setOpts] = useState<AutoFillOptions>(DEFAULT_AUTOFILL);
  const days = eventDays(draft);
  const run = (options: AutoFillOptions) =>
    autoFill({
      catalogue: data?.catalogue ?? [],
      items: draft.items,
      config: draft,
      days,
      targetDays: options.scope === 'all' ? days : [selected],
      dailyCount: draft.dailyCount,
      options,
    });
  // count without the random order, so the preview number is stable
  const preview = run({ ...opts, order: opts.order === 'random' ? 'price' : opts.order }).length;
  const set = <K extends keyof AutoFillOptions>(k: K, v: AutoFillOptions[K]) => setOpts((o) => ({ ...o, [k]: v }));

  const apply = () => {
    const added = run(opts);
    setItems([...draft.items, ...added]);
    onDone(added.length);
  };

  const rules: [keyof AutoFillOptions, string, string][] = [
    ['inStockOnly', 'Seulement les produits en stock', 'Aucune rupture dans le calendrier.'],
    ['mixGender', 'Mélanger Femme, Homme et Mixte', 'Chaque jour parle à toute la clientèle.'],
    ['uniqueBrand', 'Une seule fois chaque marque par jour', 'Plus de choix, moins de doublons.'],
    ['includeCoffrets', 'Inclure les coffrets', 'Idéal pour les cadeaux de fin d’année.'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-labelledby="autofill-title">
      <div className="w-full max-w-[520px] rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div>
            <p id="autofill-title" className="text-[17px] font-extrabold text-slate-900 flex items-center gap-2">
              <Wand2 size={18} className="text-[#b5122f]" /> Remplir automatiquement
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
              Complète les emplacements libres sans toucher aux produits déjà choisis. Les jours forts (Noël, réveillons) sont servis en premier. Rien n’est mis en ligne
              avant l’enregistrement.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div>
            <p className="text-[12px] font-bold text-slate-700">Jours à remplir</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  ['all', 'Tout le calendrier', `${days.length} jours`],
                  ['day', 'Le jour sélectionné', selectedLabel],
                ] as const
              ).map(([v, title, hint]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set('scope', v)}
                  className={`text-left rounded-xl border p-3 cursor-pointer ${opts.scope === v ? 'border-[#b5122f] bg-rose-50/60 ring-1 ring-[#b5122f]' : 'border-slate-200'}`}
                >
                  <span className="block text-[12.5px] font-bold text-slate-800">{title}</span>
                  <span className="block text-[11px] text-slate-500">{hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[12px] font-bold text-slate-700">Ordre de choix</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(
                [
                  ['mixed', 'Prix variés'],
                  ['price', 'Les plus chers d’abord'],
                  ['random', 'Au hasard'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set('order', v)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${
                    opts.order === v ? 'bg-[#b5122f] text-white border-[#b5122f]' : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {opts.order === 'mixed'
                ? 'Chaque jour mêle des parfums haut de gamme et des petits prix : il y a une offre pour chaque budget.'
                : opts.order === 'price'
                ? 'Les plus grosses économies en MAD, réparties sur tous les jours.'
                : 'Un calendrier différent à chaque clic.'}
            </p>
          </div>

          <ul className="space-y-2.5">
            {rules.map(([k, title, hint]) => (
              <li key={k} className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-[12.5px] font-bold text-slate-800">{title}</span>
                  <span className="block text-[11px] text-slate-500">{hint}</span>
                </span>
                <Toggle on={opts[k] as boolean} onChange={(v) => set(k, v as never)} label={title} />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <p className="text-[12.5px] text-slate-600">
            <b className="text-slate-900 tabular-nums">{preview}</b> produit(s) à ajouter
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700 cursor-pointer">
              Annuler
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={preview === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#b5122f] hover:bg-[#9e0f28] px-4 py-2 text-[13px] font-extrabold text-white disabled:opacity-40 cursor-pointer"
            >
              <Wand2 size={14} /> Remplir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DayRow({ p, it, days, onRemove, onReplace }: { p: CatalogueRow; it: NoelEventItem; days: string[]; onRemove: () => void; onReplace: () => void }) {
  const { draft, patchItem } = useFetes();
  const ev = computeEventPrice(p.price, it, draft);
  const pct = ev ? Math.round((1 - ev / p.price) * 100) : 0;
  return (
    <li className={`rounded-xl border p-3 ${p.inStock ? 'border-slate-200' : 'border-amber-300 bg-amber-50/40'}`}>
      <div className="flex items-center gap-3">
        <Thumb src={p.image} size={48} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-slate-800 truncate">{p.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span>{p.brand}</span>
            <span className="rounded bg-slate-100 px-1.5 py-px font-semibold text-slate-600">{GENDER_LABEL[genderOf(p)]}</span>
            {!p.inStock && (
              <button type="button" onClick={onReplace} className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-px font-bold text-amber-800 cursor-pointer">
                <PackageX size={11} /> Rupture · remplacer
              </button>
            )}
          </p>
        </div>
        <div className="text-right shrink-0">
          {ev ? (
            <>
              <p className="text-[11px] text-slate-400 line-through tabular-nums">{mad(p.price)}</p>
              <p className="text-[15px] font-extrabold text-[#b5122f] tabular-nums leading-tight">{mad(ev)}</p>
              <p className="text-[10.5px] font-bold text-emerald-700">
                −{pct}% · {mad(p.price - ev)} d’économie
              </p>
            </>
          ) : (
            <p className="text-[11px] font-semibold text-amber-600">Pas une remise</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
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
          <select value={itemDay(it, draft)} onChange={(e) => patchItem(p.id, { day: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 font-bold text-slate-800">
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
      <SoldControl p={p} it={it} />
    </li>
  );
}

/** "X % écoulés" stock meter shown to customers: automatic (real sales) or set by hand. */
function SoldControl({ p, it }: { p: CatalogueRow; it: NoelEventItem }) {
  const { data, patchItem } = useFetes();
  const real = data?.sold?.find((s) => s.productId === p.id);
  const auto = real?.auto ?? 0;
  const manual = typeof it.soldPercent === 'number';
  const shown = manual ? (it.soldPercent as number) : auto;
  const set = (v: string) => {
    if (v === '') return patchItem(p.id, { soldPercent: undefined });
    const n = Math.min(100, Math.max(0, Math.round(Number(v))));
    if (Number.isFinite(n)) patchItem(p.id, { soldPercent: n });
  };
  return (
    <div className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-[11.5px] font-bold text-slate-600">Stock écoulé affiché</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={shown}
          onChange={(e) => set(e.target.value)}
          aria-label={`Pourcentage de stock écoulé affiché pour ${p.name}`}
          className="h-1.5 w-[160px] cursor-pointer accent-[#b5122f]"
        />
        <label className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-500">
          <input
            type="number"
            min={0}
            max={100}
            value={manual ? (it.soldPercent as number) : ''}
            placeholder={String(auto)}
            onChange={(e) => set(e.target.value)}
            className="w-[58px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold text-slate-800"
          />
          %
        </label>
        <span className={`rounded px-1.5 py-px text-[10.5px] font-bold ${manual ? 'bg-[#fdecef] text-[#b5122f]' : 'bg-emerald-50 text-emerald-700'}`}>
          {manual ? 'Réglé à la main' : 'Automatique'}
        </span>
        {manual && (
          <button type="button" onClick={() => set('')} className="text-[11px] font-bold text-slate-500 underline underline-offset-2 hover:text-slate-800 cursor-pointer">
            Revenir à l’automatique
          </button>
        )}
        <span className="ms-auto text-[10.5px] text-slate-400">
          Ventes réelles : {real?.units ?? 0} vendu{(real?.units ?? 0) > 1 ? 's' : ''} · stock {real?.stock ?? '—'} · {auto} %
        </span>
      </div>
    </div>
  );
}

function Thumb({ src, size = 40 }: { src: string; size?: number }) {
  return (
    <span className="relative rounded-lg bg-white border border-slate-100 overflow-hidden shrink-0" style={{ width: size, height: size }}>
      {src && <Image src={src} alt="" fill sizes={`${size}px`} className="object-contain p-0.5" />}
    </span>
  );
}
