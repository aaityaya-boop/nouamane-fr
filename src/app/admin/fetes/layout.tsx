'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  ExternalLink,
  Gift,
  Loader2,
  Percent,
  Power,
  Save,
  ShoppingBag,
  Tag,
  Wallet,
} from 'lucide-react';
import { eventDays, itemDay } from '@/lib/noelEventTypes';
import { FetesAdminProvider, fmtDate, fmtDay, mad, phaseOf, useFetes } from './FetesAdminContext';
import { keyDayOf } from './fetesPlanning';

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
  { href: '/admin/fetes/stats', label: 'Statistiques' },
];

const PHASE_UI = {
  off: { label: 'Désactivé', chip: 'bg-white/15 text-white border-white/30' },
  upcoming: { label: 'Programmé', chip: 'bg-white text-[#9e0f28] border-white' },
  live: { label: 'En cours', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ended: { label: 'Terminé', chip: 'bg-white/15 text-white border-white/30' },
} as const;

const STEPS = [
  { phase: 'off', label: 'Préparation', hint: 'Rien ne change sur le site' },
  { phase: 'upcoming', label: 'Site aux couleurs des Fêtes', hint: 'Compte à rebours, prix normaux' },
  { phase: 'live', label: 'Ventes ouvertes', hint: 'Nouveaux produits chaque jour' },
  { phase: 'ended', label: 'Clôture', hint: 'Retour aux prix d’origine' },
] as const;

function useNow(every = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** The coming midnights (00:00 GMT) up to the opening day, for the scheduled switch-on. */
function nextMidnights(now: number, startDate: string): string[] {
  const out: string[] = [];
  const first = Math.floor(now / 86_400_000) * 86_400_000 + 86_400_000;
  const start = Date.parse(startDate);
  const last = Number.isFinite(start) && start >= first ? Math.floor(start / 86_400_000) * 86_400_000 : first + 6 * 86_400_000;
  for (let t = first; t <= last && out.length < 14; t += 86_400_000) out.push(new Date(t).toISOString());
  return out;
}
const gmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const moroccoTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Casablanca' });
function untilText(ms: number): string {
  if (ms <= 0) return 'maintenant';
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return d ? `${d} j ${h} h` : h ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
}

function remaining(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const min = m % 60;
  return d > 0 ? `${d} j ${h} h ${min} min` : h > 0 ? `${h} h ${min} min` : `${min} min`;
}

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
  const [checklistOpen, setChecklistOpen] = useState<boolean | null>(null);
  const now = useNow();

  const phase = phaseOf(draft);
  const days = eventDays(draft);
  const valid = priced.filter((x) => x.ev);
  const avgPct = valid.length ? Math.round(valid.reduce((s, x) => s + x.pct, 0) / valid.length) : 0;
  const avgSaving = valid.length ? valid.reduce((s, x) => s + (x.p.price - (x.ev ?? x.p.price)), 0) / valid.length : 0;
  const avgEventPrice = valid.length ? valid.reduce((s, x) => s + (x.ev ?? 0), 0) / valid.length : 0;
  const avgNormal = valid.length ? valid.reduce((s, x) => s + x.p.price, 0) / valid.length : 0;
  const datesOk = Date.parse(draft.endDate) > Date.parse(draft.startDate);

  const perDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of draft.items) m.set(itemDay(it, draft), (m.get(itemDay(it, draft)) ?? 0) + 1);
    return m;
  }, [draft]);
  const slots = days.length * draft.dailyCount;
  const filled = days.reduce((s, key) => s + Math.min(perDay.get(key) ?? 0, draft.dailyCount), 0);
  const outside = draft.items.filter((it) => !days.includes(itemDay(it, draft))).length;
  const outOfStock = priced.filter((x) => !x.p.inStock).length;
  const invalid = priced.length - valid.length;
  const keyDays = days.filter((key) => keyDayOf(key));
  const keyDaysReady = keyDays.every((key) => (perDay.get(key) ?? 0) >= draft.dailyCount);
  const savedEnabled = !!data?.config.enabled;
  const savedEnableAt = data?.config.enableAt || '';
  const midnights = nextMidnights(now, draft.startDate);
  const scheduleLabel = (iso: string) =>
    `${cap(gmtDay(iso))} à 00:00 GMT (${moroccoTime(iso)} au Maroc)${iso === new Date(Date.parse(draft.startDate)).toISOString() ? ' · ouverture' : ''}`;
  // strongest discount planned (the default counts as soon as a product uses it, or while nothing is planned)
  const maxPct = Math.max(valid.length ? 0 : draft.defaultDiscountPercent, ...valid.map((x) => x.pct));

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
  const start = Date.parse(draft.startDate);
  const end = Date.parse(draft.endDate);
  const dayNumber = Math.min(days.length, Math.max(1, Math.floor((now - Date.parse(`${days[0]}T00:00:00Z`)) / 86_400_000) + 1));
  const clock =
    phase === 'upcoming'
      ? { label: 'Ouverture dans', value: remaining(start - now), sub: cap(`${fmtDay(days[0] ?? '', { weekday: 'long', day: 'numeric', month: 'long' })}, ${new Date(start).toISOString().slice(11, 16)} GMT`) }
      : phase === 'live'
      ? { label: 'Clôture dans', value: remaining(end - now), sub: `Jour ${dayNumber} sur ${days.length}` }
      : phase === 'ended'
      ? { label: 'Événement terminé', value: fmtDate(draft.endDate), sub: 'Les prix sont revenus à la normale' }
      : { label: 'Ouverture prévue', value: fmtDay(days[0] ?? '', { day: 'numeric', month: 'long' }), sub: savedEnableAt ? `Activation programmée : ${gmtDay(savedEnableAt)} à 00:00 GMT` : 'Activez l’événement pour lancer le compte à rebours' };
  const stepIndex = STEPS.findIndex((s) => s.phase === phase);

  const kpis = [
    {
      icon: <CalendarDays size={16} />,
      label: 'Calendrier',
      value: `${filled} / ${slots}`,
      hint: slots - filled > 0 ? `${slots - filled} emplacement(s) libre(s)` : 'Tous les jours sont complets',
      bar: slots ? filled / slots : 0,
    },
    { icon: <Percent size={16} />, label: 'Remise moyenne', value: valid.length ? `−${avgPct}%` : '—', hint: `Par défaut −${draft.defaultDiscountPercent}%` },
    { icon: <Wallet size={16} />, label: 'Économie client', value: valid.length ? mad(avgSaving) : '—', hint: 'En moyenne, par produit' },
    { icon: <Tag size={16} />, label: 'Prix moyen des Fêtes', value: valid.length ? mad(avgEventPrice) : '—', hint: valid.length ? `Au lieu de ${mad(avgNormal)}` : 'Aucun produit programmé' },
    { icon: <ShoppingBag size={16} />, label: 'Commandes', value: String(data?.stats.orders ?? 0), hint: `CA ${mad(data?.stats.revenue ?? 0)}` },
  ];

  const checks = [
    { ok: savedEnabled || !!savedEnableAt, required: true, label: 'Événement activé', detail: savedEnabled ? 'Le site suit le calendrier' : savedEnableAt ? `Programmé : ${gmtDay(savedEnableAt)} à 00:00 GMT` : 'Désactivé : rien ne démarrera', href: '/admin/fetes' },
    { ok: datesOk, required: true, label: 'Dates valides', detail: datesOk ? `${days.length} jours, en GMT` : 'La clôture est avant l’ouverture', href: '/admin/fetes' },
    { ok: slots > 0 && filled >= slots, required: true, label: 'Calendrier complet', detail: `${filled} / ${slots} produits programmés`, href: '/admin/fetes/produits' },
    { ok: priced.length > 0 && invalid === 0, required: true, label: 'Remises valides', detail: invalid ? `${invalid} produit(s) sans vraie remise` : priced.length ? 'Chaque produit a un vrai prix réduit' : 'Aucun produit', href: '/admin/fetes/produits' },
    { ok: outOfStock === 0, required: true, label: 'Produits en stock', detail: outOfStock ? `${outOfStock} produit(s) en rupture` : 'Aucune rupture programmée', href: '/admin/fetes/produits' },
    { ok: outside === 0, required: true, label: 'Tout dans les dates', detail: outside ? `${outside} produit(s) hors des dates` : 'Aucun produit hors dates', href: '/admin/fetes/produits' },
    {
      ok: maxPct <= 60,
      required: false,
      label: 'Remises maîtrisées',
      detail: maxPct > 60 ? `Jusqu’à −${maxPct}% : vérifiez votre marge` : `Remise la plus forte −${maxPct}%`,
      href: draft.defaultDiscountPercent > 60 ? '/admin/fetes' : '/admin/fetes/produits',
    },
    { ok: keyDays.length === 0 || keyDaysReady, required: false, label: 'Jours forts prêts', detail: 'Noël et les réveillons au complet', href: '/admin/fetes/produits' },
    { ok: draft.wheel.enabled, required: false, label: 'Roue des Fêtes active', detail: draft.wheel.enabled ? 'Un tour par jour et par client' : 'La roue est coupée', href: '/admin/fetes/roue' },
    { ok: !dirty, required: true, label: 'Tout est enregistré', detail: dirty ? 'Des modifications attendent' : 'Aucune modification en attente', href: '' },
  ];
  const done = checks.filter((c) => c.ok).length;
  const blocking = checks.filter((c) => c.required && !c.ok).length;
  const showChecklist = checklistOpen ?? blocking > 0;

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-32">
      {/* header */}
      <header className="rounded-3xl text-white overflow-hidden shadow-[0_18px_40px_-24px_rgba(125,11,32,0.7)]" style={{ background: 'linear-gradient(135deg, #d6304b 0%, #b5122f 46%, #7d0b20 100%)' }}>
        <div className="px-6 sm:px-8 pt-7 pb-6 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">Événements · Saison {new Date(start || now).getUTCFullYear()}</span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ui.chip}`}>{ui.label}</span>
            </div>
            <h1 className="mt-2 text-[28px] sm:text-[36px] leading-tight font-extrabold tracking-tight flex items-center gap-3">
              <Gift size={28} className="shrink-0" /> {draft.name || 'Les Fêtes NAY'}
            </h1>
            <div className="mt-4 flex flex-wrap gap-2 text-[12px] font-semibold">
              {[
                `${fmtDay(days[0] ?? '', { day: 'numeric', month: 'short' })} → ${fmtDay(days[days.length - 1] ?? '', { day: 'numeric', month: 'short' })} (GMT)`,
                `${days.length} jours`,
                `${draft.dailyCount} produits par jour`,
                `Remise par défaut −${draft.defaultDiscountPercent}%`,
                draft.codesBlocked ? 'Non cumulable avec les codes' : 'Cumulable avec les codes',
              ].map((t) => (
                <span key={t} className="rounded-lg bg-white/12 border border-white/20 px-2.5 py-1">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/20 p-4 backdrop-blur-sm">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/75">
              <Clock size={13} /> {clock.label}
            </p>
            <p className="mt-1.5 text-[24px] font-extrabold tracking-tight tabular-nums">{cap(clock.value)}</p>
            <p className="mt-0.5 text-[12px] text-white/75">{clock.sub}</p>
          </div>
        </div>

        <div className="px-6 sm:px-8 py-4 border-t border-white/15 bg-black/10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Étapes de l’événement">
            {STEPS.map((s, k) => {
              const state = k < stepIndex ? 'done' : k === stepIndex ? 'now' : 'next';
              return (
                <li key={s.phase} className="flex items-center gap-2">
                  {k > 0 && <span className={`hidden sm:block w-6 h-px ${k <= stepIndex ? 'bg-white/70' : 'bg-white/25'}`} />}
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      state === 'done' ? 'bg-white/80 text-[#9e0f28]' : state === 'now' ? 'bg-white text-[#9e0f28] ring-4 ring-white/25' : 'bg-white/20'
                    }`}
                  >
                    {state === 'done' ? <Check size={12} strokeWidth={3} /> : state === 'now' ? <span className="w-2 h-2 rounded-full bg-[#b5122f]" /> : null}
                  </span>
                  <span className="leading-tight">
                    <span className={`block text-[12px] font-bold ${state === 'next' ? 'text-white/60' : 'text-white'}`}>{s.label}</span>
                    <span className="block text-[10.5px] text-white/55">{s.hint}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap gap-2">
            {[
              ['/fr/noel?ny=preview', 'Page de l’événement'],
              ['/fr/roue-des-fetes?ny=preview', 'Page de la roue'],
              ['/fr?ny=preview', 'Accueil en aperçu'],
            ].map(([href, label]) => (
              <Link key={href} href={href} target="_blank" className="inline-flex items-center gap-2 rounded-xl bg-white/12 hover:bg-white/25 border border-white/25 px-3.5 py-2 text-[12px] font-bold transition-colors">
                <ExternalLink size={13} /> {label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* the event is switched off on the live site: switch it on now, or at a coming midnight (GMT) */}
      {!savedEnabled && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <div className="flex gap-3">
            <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              {draft.enableAt && !draft.enabled ? <Clock size={17} /> : <Power size={17} />}
            </span>
            <div>
              <p className="text-[14px] font-extrabold text-amber-900">
                {draft.enabled
                  ? 'Activation prête : il reste à enregistrer'
                  : draft.enableAt
                  ? draft.enableAt === savedEnableAt
                    ? `Activation programmée dans ${untilText(Date.parse(draft.enableAt) - now)}`
                    : 'Programmation prête : il reste à enregistrer'
                  : 'L’événement est désactivé sur le site'}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-amber-800 max-w-[760px]">
                {draft.enabled
                  ? 'Cliquez sur Enregistrer en bas de l’écran : le site passe aussitôt aux couleurs des Fêtes avec le compte à rebours, et les prix changeront tout seuls à l’ouverture.'
                  : draft.enableAt
                  ? `${scheduleLabel(draft.enableAt)} : le site passe tout seul aux couleurs des Fêtes${Date.parse(draft.startDate) > Date.parse(draft.enableAt) ? ', avec le compte à rebours jusqu’à l’ouverture' : ''}, sans rien faire de plus. Les prix changent à l’ouverture, comme prévu dans le calendrier.`
                  : `Les clients ne voient ni les couleurs des Fêtes ni la page de l’événement, et le ${fmtDay(days[0] ?? '', { day: 'numeric', month: 'long' })} aucun prix ne changera. Activez-le maintenant ou programmez l’activation à minuit (GMT).`}
              </p>
            </div>
          </div>
          {!draft.enabled && (
            <div className="shrink-0 flex flex-col sm:flex-row gap-2">
              <select
                value={draft.enableAt || ''}
                onChange={(e) => setDraft((d) => ({ ...d, enableAt: e.target.value }))}
                aria-label="Programmer l’activation"
                className="rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-[12.5px] font-bold text-slate-800 cursor-pointer w-full sm:w-[370px]"
              >
                <option value="">{draft.enableAt ? 'Annuler la programmation' : 'Programmer à 00:00 GMT…'}</option>
                {[...new Set([...(draft.enableAt ? [draft.enableAt] : []), ...midnights])].sort().map((iso) => (
                  <option key={iso} value={iso}>
                    {scheduleLabel(iso)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, enabled: true, enableAt: '' }))}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b5122f] hover:bg-[#9e0f28] text-white px-4 py-2.5 text-[12.5px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                <Power size={14} /> Activer maintenant
              </button>
            </div>
          )}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-slate-500 text-[11.5px] font-semibold">
              <span className="w-7 h-7 rounded-lg bg-rose-50 text-[#b5122f] flex items-center justify-center">{k.icon}</span>
              {k.label}
            </div>
            <p className="mt-3 text-[22px] sm:text-[24px] font-extrabold tracking-tight text-slate-900 tabular-nums">{k.value}</p>
            {'bar' in k && k.bar !== undefined && (
              <span className="mt-2 block h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <span className={`block h-full rounded-full ${k.bar >= 1 ? 'bg-emerald-500' : 'bg-[#b5122f]'}`} style={{ width: `${Math.min(100, k.bar * 100)}%` }} />
              </span>
            )}
            <p className="mt-1.5 text-[11.5px] text-slate-500">{k.hint}</p>
          </div>
        ))}
      </div>

      {/* launch checklist */}
      <section className="rounded-2xl bg-white border border-slate-200">
        <button type="button" onClick={() => setChecklistOpen(!showChecklist)} aria-expanded={showChecklist} className="w-full flex items-center gap-4 px-5 py-4 text-left cursor-pointer">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${blocking ? 'bg-rose-50 text-[#b5122f]' : 'bg-emerald-50 text-emerald-600'}`}>
            {blocking ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold text-slate-900">Prêt pour le lancement</span>
            <span className="block text-[12px] text-slate-500">
              {blocking ? `${blocking} point(s) à régler avant l’ouverture` : 'Tout est prêt : l’événement démarrera tout seul à la date prévue'}
            </span>
          </span>
          <span className="hidden sm:flex items-center gap-3 shrink-0">
            <span className="w-40 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <span className={`block h-full rounded-full ${blocking ? 'bg-[#b5122f]' : 'bg-emerald-500'}`} style={{ width: `${(done / checks.length) * 100}%` }} />
            </span>
            <span className="text-[12.5px] font-extrabold text-slate-700 tabular-nums">
              {done} / {checks.length}
            </span>
          </span>
          <ChevronDown size={18} className={`text-slate-400 transition-transform ${showChecklist ? 'rotate-180' : ''}`} />
        </button>
        {showChecklist && (
          <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2 px-5 pb-5">
            {checks.map((c) => {
              const body = (
                <>
                  <span className="mt-0.5 shrink-0">
                    {c.ok ? (
                      <CheckCircle2 size={16} className="text-emerald-500" />
                    ) : c.required ? (
                      <AlertTriangle size={16} className="text-[#b5122f]" />
                    ) : (
                      <Circle size={16} className="text-amber-500" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-bold text-slate-800">
                      {c.label}
                      {!c.required && <span className="ms-1.5 text-[10.5px] font-semibold text-slate-400">conseillé</span>}
                    </span>
                    <span className="block text-[11.5px] text-slate-500">{c.detail}</span>
                  </span>
                </>
              );
              const cls = `flex gap-2.5 rounded-xl border px-3 py-2.5 ${c.ok ? 'border-slate-100 bg-slate-50/60' : c.required ? 'border-rose-200 bg-rose-50/50' : 'border-amber-200 bg-amber-50/50'}`;
              return (
                <li key={c.label}>
                  {c.href && !c.ok && pathname !== c.href ? (
                    <Link href={c.href} className={`${cls} hover:border-rose-300 transition-colors`}>
                      {body}
                    </Link>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* tabs */}
      <nav className="flex gap-1 overflow-x-auto rounded-2xl bg-white border border-slate-200 p-1.5" aria-label="Sections de l’événement">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-colors ${active ? 'bg-[#b5122f] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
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
