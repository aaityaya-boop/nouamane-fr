'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Download, Eye, Gift, Loader2, MousePointerClick, RefreshCw, Search, ShoppingBag, Ticket, Users } from 'lucide-react';
import type { NoelStats } from '@/lib/noelEventStats';
import { Card, fmtDay, mad, useFetes } from '../FetesAdminContext';
import { downloadText } from '../fetesPlanning';

/*
 * Événements → Les Fêtes NAY → Statistiques: who saw the event (pages and products), what
 * sold, and every turn of the wheel with the prize and whether its code was used. Read only.
 */

type Range = 'event' | '7' | '30';
type Series = 'product' | 'event' | 'wheel';
type WheelFilter = 'all' | 'used' | 'active' | 'expired';
type ProductSort = 'views' | 'visitors' | 'units' | 'revenue';

const SERIES: [Series, string][] = [
  ['product', 'Produits des Fêtes'],
  ['event', 'Page de l’événement'],
  ['wheel', 'Page de la roue'],
];

const STATUS_UI = {
  used: { label: 'Utilisé', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  active: { label: 'Valable', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  expired: { label: 'Expiré', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
} as const;

const n = (v: number) => v.toLocaleString('fr-FR');
const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : '—');
const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { timeZone: 'Africa/Casablanca', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function FetesStatsPage() {
  const { draft } = useFetes();
  const [openedAt] = useState(() => Date.now());
  const started = openedAt >= Date.parse(draft.startDate);
  const [range, setRange] = useState<Range>(started ? 'event' : '30');
  const [stats, setStats] = useState<NoelStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const now = Date.now();
    const from = range === 'event' ? draft.startDate : new Date(now - Number(range) * 86_400_000).toISOString();
    const to = range === 'event' ? draft.endDate : new Date(now).toISOString();
    try {
      const res = await fetch(`/api/admin/noel-event/stats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Statistiques indisponibles');
      setStats(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Statistiques indisponibles');
    } finally {
      setLoading(false);
    }
  }, [range, draft.startDate, draft.endDate]);

  useEffect(() => {
    load();
  }, [load]);

  const ranges: [Range, string, boolean][] = [
    ['event', 'Pendant l’événement', started],
    ['7', '7 derniers jours', true],
    ['30', '30 derniers jours', true],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Période">
          {ranges.map(([v, label, ok]) => (
            <button
              key={v}
              type="button"
              disabled={!ok}
              title={ok ? undefined : 'Disponible à partir de l’ouverture'}
              onClick={() => setRange(v)}
              aria-pressed={range === v}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                range === v ? 'bg-[#b5122f] text-white border-[#b5122f]' : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {stats && (
            <span className="text-[12px] text-slate-500">
              Du {fmtDay(stats.range.from.slice(0, 10), { day: 'numeric', month: 'long' })} au {fmtDay(stats.range.to.slice(0, 10), { day: 'numeric', month: 'long' })}
            </span>
          )}
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-700 hover:border-rose-300 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Actualiser
          </button>
        </div>
      </div>

      {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}

      {!stats ? (
        <div className="flex items-center justify-center py-24 text-slate-500 gap-2">
          <Loader2 className="animate-spin" size={18} /> Calcul des statistiques…
        </div>
      ) : (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <Kpis s={stats} />
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
            <DailyChart s={stats} />
            <Audience s={stats} />
          </div>
          <ProductsTable s={stats} />
          <WheelSection s={stats} />
        </div>
      )}
    </div>
  );
}

function Kpis({ s }: { s: NoelStats }) {
  const items = [
    { icon: <Users size={16} />, label: 'Visiteurs touchés', value: n(s.traffic.reach), hint: 'Ont vu l’événement, la roue ou un produit des Fêtes' },
    {
      icon: <Eye size={16} />,
      label: 'Produits des Fêtes vus',
      value: n(s.traffic.products.views),
      hint: `${n(s.traffic.products.visitors)} visiteurs uniques`,
    },
    { icon: <MousePointerClick size={16} />, label: 'Page de l’événement', value: n(s.traffic.eventPage.visitors), hint: `${n(s.traffic.eventPage.views)} vues` },
    { icon: <Gift size={16} />, label: 'Page de la roue', value: n(s.traffic.wheelPage.visitors), hint: `${n(s.traffic.wheelPage.views)} vues` },
    {
      icon: <ShoppingBag size={16} />,
      label: 'Commandes avec produits des Fêtes',
      value: n(s.sales.withEvent),
      hint: `${mad(s.sales.eventRevenue)} · conversion ${pct(s.sales.withEvent, s.traffic.products.visitors)}`,
    },
    { icon: <Ticket size={16} />, label: 'Tours de roue', value: n(s.wheel.spins), hint: `${n(s.wheel.players)} joueurs · ${n(s.wheel.used)} codes utilisés` },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
      {items.map((k) => (
        <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-[11.5px] font-semibold leading-tight">
            <span className="w-7 h-7 shrink-0 rounded-lg bg-rose-50 text-[#b5122f] flex items-center justify-center">{k.icon}</span>
            {k.label}
          </div>
          <p className="mt-3 text-[24px] font-extrabold tracking-tight text-slate-900 tabular-nums">{k.value}</p>
          <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500">{k.hint}</p>
        </div>
      ))}
    </div>
  );
}

function DailyChart({ s }: { s: NoelStats }) {
  // open on the series that has the most views
  const [series, setSeries] = useState<Series>(() => {
    const total = (k: Series) => s.traffic.days.reduce((a, d) => a + d[k], 0);
    return SERIES.map(([k]) => k).sort((a, b) => total(b) - total(a))[0];
  });
  const [hover, setHover] = useState<number | null>(null);
  const days = s.traffic.days;
  const values = days.map((d) => d[series]);
  const max = Math.max(1, ...values);
  const nice = max <= 4 ? 4 : max <= 10 ? 10 : Math.ceil(max / 20) * 20;
  const total = values.reduce((a, b) => a + b, 0);
  const every = Math.max(1, Math.ceil(days.length / 12));
  const h = hover !== null ? days[hover] : null;

  return (
    <Card
      title="Vues par jour"
      hint={`${n(total)} vues sur la période. Survolez une barre pour le détail du jour.`}
      aside={
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Série affichée">
          {SERIES.map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setSeries(v)}
              aria-pressed={series === v}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${series === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      <div className="relative">
        <div className="relative h-[200px] ms-8">
          {[1, 0.5, 0].map((f) => (
            <div key={f} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${f * 100}%` }}>
              <span className="absolute -start-8 -translate-y-1/2 text-[10.5px] text-slate-400 tabular-nums">{n(Math.round(nice * f))}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
            {days.map((d, k) => (
              <div
                key={d.day}
                className="relative flex-1 h-full flex items-end cursor-default"
                onMouseEnter={() => setHover(k)}
                onFocus={() => setHover(k)}
                tabIndex={0}
                aria-label={`${fmtDay(d.day, { day: 'numeric', month: 'long' })} : ${d[series]} vues`}
              >
                <div
                  className={`w-full rounded-t-[4px] transition-colors ${hover === k ? 'bg-[#8a0d24]' : 'bg-[#b5122f]'}`}
                  style={{ height: `${(d[series] / nice) * 100}%`, minHeight: d[series] > 0 ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
          {h && hover !== null && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl bg-slate-900 text-white px-3 py-2 text-[11.5px] shadow-xl whitespace-nowrap"
              style={{ left: `clamp(90px, ${((hover + 0.5) / days.length) * 100}%, calc(100% - 90px))`, top: `${Math.max(38, 100 - (h[series] / nice) * 100)}%`, marginTop: -6 }}
            >
              <p className="font-bold">{cap(fmtDay(h.day, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
              {SERIES.map(([v, label]) => (
                <p key={v} className={v === series ? 'text-white' : 'text-white/60'}>
                  {label} : <b className="tabular-nums">{n(h[v])}</b>
                </p>
              ))}
            </div>
          )}
        </div>
        <div className="ms-8 mt-1.5 flex gap-[2px]">
          {days.map((d, k) => (
            <span key={d.day} className="flex-1 text-center text-[10px] text-slate-400 tabular-nums">
              {k % every === 0 ? Number(d.day.slice(8)) : ''}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

function Bars({ rows, unit }: { rows: { label: string; views: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.views));
  if (!rows.length) return <p className="text-[12px] text-slate-400">Pas encore de données.</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between gap-2 text-[12px]">
            <span className="font-semibold text-slate-700 truncate">{r.label}</span>
            <span className="text-slate-500 tabular-nums shrink-0">
              {n(r.views)} {unit}
            </span>
          </div>
          <span className="mt-1 block h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <span className="block h-full rounded-full bg-[#b5122f]" style={{ width: `${(r.views / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Audience({ s }: { s: NoelStats }) {
  return (
    <Card title="D’où viennent les visiteurs" hint="Visiteurs uniques de l’événement, de la roue et des produits des Fêtes.">
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Sources</p>
          <Bars rows={s.traffic.sources} unit="visiteurs" />
        </div>
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Appareils</p>
          <Bars rows={s.traffic.devices} unit="visiteurs" />
        </div>
      </div>
    </Card>
  );
}

function ProductsTable({ s }: { s: NoelStats }) {
  const [sort, setSort] = useState<ProductSort>('views');
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return s.products.filter((p) => !t || `${p.name} ${p.brand}`.toLowerCase().includes(t)).sort((a, b) => b[sort] - a[sort]);
  }, [s.products, sort, q]);
  const head: [ProductSort | null, string][] = [
    [null, 'Produit'],
    [null, 'Jour'],
    ['views', 'Vues'],
    ['visitors', 'Visiteurs'],
    ['units', 'Vendus'],
    ['revenue', 'CA'],
    [null, 'Conversion'],
  ];
  const exportCsv = () => {
    const lines = ['Produit;Marque;Jour;Vues;Visiteurs;Vendus;Commandes;CA (MAD);Conversion'];
    for (const p of rows) lines.push([p.name, p.brand, p.day ?? '', p.views, p.visitors, p.units, p.orders, p.revenue, pct(p.orders, p.visitors)].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'));
    downloadText('fetes-nay-produits.csv', `﻿${lines.join('\r\n')}`);
  };

  return (
    <Card
      title="Produits des Fêtes"
      hint="Combien de personnes ont vu chaque produit de l’événement, et combien l’ont acheté sur la période."
      aside={
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" className="w-[180px] rounded-lg border border-slate-200 pl-8 pr-2 py-1.5 text-[12px]" />
          </div>
          <button type="button" onClick={exportCsv} disabled={!rows.length} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-700 hover:border-rose-300 disabled:opacity-40 cursor-pointer">
            <Download size={13} /> Exporter
          </button>
        </div>
      }
    >
      {s.products.length === 0 ? (
        <p className="text-[13px] text-slate-500">
          Aucun produit programmé. Ajoutez-en dans{' '}
          <Link href="/admin/fetes/produits" className="font-bold text-[#b5122f]">
            Produits du jour
          </Link>
          .
        </p>
      ) : (
        <div className="overflow-x-auto -mx-5 sm:-mx-6">
          <table className="w-full min-w-[760px] text-[12.5px]">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500">
                {head.map(([k, label]) => (
                  <th key={label} className={`px-4 py-2.5 font-bold ${k || label === 'Conversion' ? 'text-right' : 'text-left'}`}>
                    {k ? (
                      <button type="button" onClick={() => setSort(k)} className={`uppercase cursor-pointer ${sort === k ? 'text-[#b5122f]' : ''}`}>
                        {label}
                        {sort === k ? ' ↓' : ''}
                      </button>
                    ) : (
                      label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-3">
                      <span className="relative w-9 h-9 rounded-lg bg-white border border-slate-100 overflow-hidden shrink-0">
                        {p.image && <Image src={p.image} alt="" fill sizes="36px" className="object-contain p-0.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold text-slate-800 truncate max-w-[280px]">{p.name}</span>
                        <span className="block text-[11px] text-slate-500">{p.brand}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 capitalize whitespace-nowrap">{p.day ? fmtDay(p.day) : '—'}</td>
                  <td className="px-4 py-2.5 text-right font-bold tabular-nums text-slate-900">{n(p.views)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{n(p.visitors)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{n(p.units)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{p.revenue ? mad(p.revenue) : '—'}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{pct(p.orders, p.visitors)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function WheelSection({ s }: { s: NoelStats }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<WheelFilter>('all');
  const [limit, setLimit] = useState(50);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return s.wheel.rows.filter(
      (r) => (filter === 'all' || r.status === filter) && (!t || `${r.name} ${r.email} ${r.phone ?? ''} ${r.code} ${r.prize}`.toLowerCase().includes(t))
    );
  }, [s.wheel.rows, q, filter]);
  const maxWon = Math.max(1, ...s.wheel.prizes.map((p) => p.won));
  const count = (f: WheelFilter) => (f === 'all' ? s.wheel.rows.length : s.wheel.rows.filter((r) => r.status === f).length);

  const exportCsv = () => {
    const lines = ['Client;Email;Téléphone;Tourné le;Gain;Code;Statut;Commande;Total commande (MAD);Remise (MAD)'];
    for (const r of rows)
      lines.push(
        [r.name, r.email, r.phone ?? '', fmtDateTime(r.spunAt), r.prize, r.code, STATUS_UI[r.status].label, r.orderNumber ?? '', r.orderTotal ?? '', r.orderDiscount ?? '']
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(';')
      );
    downloadText('fetes-nay-roue.csv', `﻿${lines.join('\r\n')}`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-5 items-start">
      <Card title="Gains de la roue" hint="Gains tirés depuis l’ouverture de la roue, et combien ont servi dans une commande.">
        <div className="grid grid-cols-3 gap-2 mb-5">
          {[
            ['Joueurs', n(s.wheel.players)],
            ['Codes utilisés', pct(s.wheel.used, s.wheel.spins)],
            ['CA généré', mad(s.wheel.revenue)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5">
              <p className="text-[10.5px] font-semibold text-slate-500">{label}</p>
              <p className="text-[15px] font-extrabold text-slate-900 tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <ul className="space-y-2.5">
          {s.wheel.prizes.map((p) => (
            <li key={p.id}>
              <div className="flex justify-between gap-2 text-[12px]">
                <span className="font-semibold text-slate-700">{p.label}</span>
                <span className="text-slate-500 tabular-nums shrink-0">
                  {n(p.won)} gagnés · {n(p.used)} utilisés
                </span>
              </div>
              <span className="mt-1 block h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <span className="block h-full rounded-full bg-[#b5122f]" style={{ width: `${(p.won / maxWon) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
        {s.wheel.discount > 0 && <p className="mt-4 text-[11.5px] text-slate-500">Remises accordées par les codes de la roue : {mad(s.wheel.discount)}.</p>}
      </Card>

      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="p-5 sm:p-6 pb-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-900">Tours de roue, client par client</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">Chaque tour : le client, son gain, son code, et la commande où il l’a utilisé.</p>
            </div>
            <button type="button" onClick={exportCsv} disabled={!rows.length} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-700 hover:border-rose-300 disabled:opacity-40 cursor-pointer">
              <Download size={13} /> Exporter
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setLimit(50);
                }}
                placeholder="Nom, e-mail, téléphone ou code…"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-[12.5px] focus:outline-none focus:ring-2 focus:ring-rose-200"
              />
            </div>
            {(['all', 'used', 'active', 'expired'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${
                  filter === f ? 'bg-rose-50 text-[#9e0f28] border-rose-200' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {f === 'all' ? 'Tous' : STATUS_UI[f].label} <span className="text-slate-400 tabular-nums">{count(f)}</span>
              </button>
            ))}
          </div>
        </div>
        {s.wheel.rows.length === 0 ? (
          <p className="px-6 pb-8 text-[13px] text-slate-500">Personne n’a encore tourné la roue. Les tours apparaîtront ici dès l’ouverture.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[12.5px]">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500 text-left">
                  <th className="px-4 py-2.5 font-bold">Client</th>
                  <th className="px-4 py-2.5 font-bold">Tourné le</th>
                  <th className="px-4 py-2.5 font-bold">Gain</th>
                  <th className="px-4 py-2.5 font-bold">Code</th>
                  <th className="px-4 py-2.5 font-bold">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.slice(0, limit).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 align-top">
                    <td className="px-4 py-2.5">
                      <span className="block font-bold text-slate-800">{r.name}</span>
                      <span className="block text-[11px] text-slate-500">
                        {r.email}
                        {r.phone ? ` · ${r.phone}` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{fmtDateTime(r.spunAt)}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{r.prize}</td>
                    <td className="px-4 py-2.5 font-mono text-[11.5px] text-slate-600">{r.code}</td>
                    <td className="px-4 py-2.5">
                      <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-bold ${STATUS_UI[r.status].cls}`}>{STATUS_UI[r.status].label}</span>
                      <span className="block mt-1 text-[11px] text-slate-500 whitespace-nowrap">
                        {r.status === 'used'
                          ? `Commande ${r.orderNumber} · ${mad(r.orderTotal ?? 0)}`
                          : r.status === 'active'
                          ? `Jusqu’au ${fmtDateTime(r.expiresAt)}`
                          : `Depuis le ${fmtDateTime(r.expiresAt)}`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="py-8 text-center text-[13px] text-slate-500">Aucun tour ne correspond.</p>}
            {rows.length > limit && (
              <div className="p-3 text-center border-t border-slate-100">
                <button type="button" onClick={() => setLimit((l) => l + 100)} className="rounded-xl border border-slate-200 px-4 py-2 text-[12px] font-bold text-slate-700 cursor-pointer">
                  Afficher plus ({rows.length - limit} restants)
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
