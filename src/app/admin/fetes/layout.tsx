'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, CalendarDays, CheckCircle2, ExternalLink, Gift, Loader2, Percent, Save, ShoppingBag, Tag } from 'lucide-react';
import { eventDays, itemDay } from '@/lib/noelEventTypes';
import { FetesAdminProvider, fmtDate, mad, phaseOf, useFetes } from './FetesAdminContext';

/*
 * "Événements" in the admin: Les Fêtes NAY in four tabs (settings, products of the day,
 * the wheel, rules & texts). The layout keeps one draft for all tabs: moving between tabs
 * keeps unsaved changes, and one "Enregistrer" saves everything.
 */

const TABS = [
  { href: '/admin/fetes', label: 'Réglages' },
  { href: '/admin/fetes/produits', label: 'Produits du jour' },
  { href: '/admin/fetes/roue', label: 'Roue des Fêtes' },
  { href: '/admin/fetes/textes', label: 'Règles & textes' },
];

const PHASE_UI = {
  off: { label: 'Désactivé', chip: 'bg-white/15 text-white border-white/30' },
  upcoming: { label: 'Programmé', chip: 'bg-white text-[#9e0f28] border-white' },
  live: { label: 'En cours', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ended: { label: 'Terminé', chip: 'bg-white/15 text-white border-white/30' },
} as const;

export default function FetesAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <FetesAdminProvider>
      <Shell>{children}</Shell>
    </FetesAdminProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const { data, draft, setDraft, loading, error, setError, reload, dirty, priced } = useFetes();
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const phase = phaseOf(draft);
  const days = eventDays(draft);
  const valid = priced.filter((x) => x.ev);
  const avgPct = valid.length ? Math.round(valid.reduce((s, x) => s + x.pct, 0) / valid.length) : 0;
  const datesOk = Date.parse(draft.endDate) > Date.parse(draft.startDate);
  const outside = draft.items.filter((it) => !days.includes(itemDay(it, draft))).length;

  const save = async () => {
    setConfirmOpen(false);
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/noel-event', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Enregistrement impossible');
      setToast(
        json.phase === 'live'
          ? `Enregistré. ${json.applied} produit(s) affichent maintenant le prix des Fêtes.`
          : json.phase === 'upcoming'
          ? 'Enregistré. Les prix changeront automatiquement, jour après jour.'
          : 'Enregistré. Les prix normaux sont en place.'
      );
      setTimeout(() => setToast(''), 5000);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  };

  // anything that changes prices on the live shop right now is confirmed first
  const requestSave = () => (phase === 'live' || data?.phase === 'live' ? setConfirmOpen(true) : save());

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-32 text-slate-500 gap-2">
        <Loader2 className="animate-spin" size={18} /> Chargement de l’événement…
      </div>
    );
  }

  const ui = PHASE_UI[phase];
  const kpis = [
    { icon: <CalendarDays size={16} />, label: 'Durée', value: `${days.length} jours`, hint: `${draft.dailyCount} produits par jour` },
    {
      icon: <Tag size={16} />,
      label: 'Produits programmés',
      value: `${draft.items.length} / ${days.length * draft.dailyCount}`,
      hint: outside ? `${outside} hors des dates de l’événement` : valid.length < priced.length ? `${priced.length - valid.length} sans remise valide` : 'Calendrier prêt',
    },
    { icon: <Percent size={16} />, label: 'Remise moyenne', value: `−${avgPct}%`, hint: `Par défaut −${draft.defaultDiscountPercent}%` },
    { icon: <ShoppingBag size={16} />, label: 'Commandes', value: String(data?.stats.orders ?? 0), hint: `CA ${mad(data?.stats.revenue ?? 0)}` },
  ];

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-32">
      {/* header */}
      <div className="rounded-3xl text-white px-6 sm:px-8 py-7" style={{ background: 'linear-gradient(135deg, #d6304b, #b5122f 45%, #7d0b20)' }}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">Événements</span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ui.chip}`}>{ui.label}</span>
            </div>
            <h1 className="mt-2 text-[28px] sm:text-[34px] font-extrabold tracking-tight flex items-center gap-3">
              <Gift size={26} /> {draft.name || 'Les Fêtes NAY'}
            </h1>
            <p className="mt-1 text-[13px] text-white/80 max-w-[680px]">
              Du {fmtDate(draft.startDate)} au {fmtDate(draft.endDate)} (GMT). Chaque jour à minuit, {draft.dailyCount} nouveaux produits passent au prix des Fêtes et
              y restent jusqu’à la clôture ; les prix reviennent ensuite exactement à leur valeur d’origine.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/fr/noel?ny=preview" target="_blank" className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-4 py-2.5 text-[12.5px] font-bold">
              <ExternalLink size={14} /> Page de l’événement
            </Link>
            <Link href="/fr/roue-des-fetes?ny=preview" target="_blank" className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-4 py-2.5 text-[12.5px] font-bold">
              <ExternalLink size={14} /> Page de la roue
            </Link>
            <Link href="/fr?ny=preview" target="_blank" className="inline-flex items-center gap-2 rounded-xl bg-white text-[#9e0f28] px-4 py-2.5 text-[12.5px] font-extrabold">
              <ExternalLink size={14} /> Accueil
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-slate-500 text-[11.5px] font-semibold">
              <span className="w-7 h-7 rounded-lg bg-rose-50 text-[#b5122f] flex items-center justify-center">{k.icon}</span>
              {k.label}
            </div>
            <p className="mt-3 text-[22px] sm:text-[26px] font-extrabold tracking-tight text-slate-900 tabular-nums">{k.value}</p>
            <p className="mt-0.5 text-[11.5px] text-slate-500">{k.hint}</p>
          </div>
        ))}
      </div>

      {/* tabs */}
      <nav className="flex gap-1 overflow-x-auto rounded-2xl bg-white border border-slate-200 p-1.5" aria-label="Sections de l’événement">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-colors ${
                active ? 'bg-[#b5122f] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {children}

      {/* save bar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(760px,calc(100%-2rem))]">
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 text-white px-4 sm:px-5 py-3 shadow-2xl">
          <p className="text-[12.5px] text-white/80 flex items-center gap-2">
            {toast ? (
              <>
                <CheckCircle2 size={16} className="text-emerald-400" /> {toast}
              </>
            ) : !datesOk ? (
              'La clôture doit être après l’ouverture.'
            ) : dirty ? (
              'Modifications non enregistrées (tous les onglets).'
            ) : (
              'Tout est enregistré.'
            )}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <button type="button" onClick={() => data && setDraft(data.config)} className="rounded-xl px-3 py-2 text-[12.5px] font-bold text-white/70 hover:text-white cursor-pointer">
                Annuler
              </button>
            )}
            <button
              type="button"
              disabled={!dirty || saving || !datesOk}
              onClick={requestSave}
              className="inline-flex items-center gap-2 rounded-xl bg-[#b5122f] hover:bg-[#9e0f28] disabled:opacity-40 px-4 py-2 text-[12.5px] font-extrabold cursor-pointer"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Enregistrer
            </button>
          </div>
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[440px] rounded-2xl bg-white p-6 shadow-2xl">
            <p className="text-[16px] font-extrabold text-slate-900 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" /> Changer les prix maintenant ?
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
              L’événement est en cours : en enregistrant, les prix de la boutique sont mis à jour immédiatement
              {phase === 'live' ? ' (les produits des jours déjà ouverts passent au prix des Fêtes)' : ' (retour aux prix normaux)'}. Les commandes déjà passées ne
              changent pas.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-bold text-slate-700 cursor-pointer">
                Annuler
              </button>
              <button type="button" onClick={save} className="rounded-xl bg-[#b5122f] px-4 py-2 text-[13px] font-extrabold text-white cursor-pointer">
                Oui, mettre à jour
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
