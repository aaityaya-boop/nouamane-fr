'use client';

import React from 'react';
import { Info, Lock, RotateCcw } from 'lucide-react';
import { DEFAULT_WHEEL_RULES, type WheelPrizeSetting, type WheelRules } from '@/lib/noelEventTypes';
import { Card, Toggle, useFetes } from '../FetesAdminContext';

/*
 * Événements → Les Fêtes NAY → Roue des Fêtes: on/off, and for every prize its minimum
 * purchase and its chance of being won. Clients see the minimums, never the chances.
 */

const KIND = { percentage: 'Remise en %', fixed: 'Remise en MAD', free_shipping: 'Livraison' } as const;

const fmtPct = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} %`;

export default function FetesWheelPage() {
  const { data, draft, setDraft } = useFetes();
  const prizes = data?.wheel.prizes ?? [];
  const set = draft.wheel.prizes;

  const patch = (id: string, change: WheelPrizeSetting) =>
    setDraft((d) => {
      const next = { ...(d.wheel.prizes[id] ?? {}), ...change };
      if (next.minOrder === undefined) delete next.minOrder;
      if (next.odds === undefined) delete next.odds;
      const all = { ...d.wheel.prizes };
      if (Object.keys(next).length) all[id] = next;
      else delete all[id];
      return { ...d, wheel: { ...d.wheel, prizes: all } };
    });

  const oddsOf = (id: string, fallback: number) => (typeof set[id]?.odds === 'number' ? (set[id].odds as number) : fallback);
  const total = prizes.reduce((sum, p) => sum + oddsOf(p.id, p.defaultOdds), 0);
  const changed = Object.keys(set).length > 0;

  return (
    <div className="space-y-5">
      <Card
        title="La roue des Fêtes"
        hint="Un tour par jour et par client inscrit, pendant l’événement. Désactivée, le bouton de la roue disparaît de l’accueil et la page de la roue affiche qu’elle est en pause."
        aside={<Toggle on={draft.wheel.enabled} onChange={(v) => setDraft((d) => ({ ...d, wheel: { ...d.wheel, enabled: v } }))} label="Activer la roue" />}
      >
        <div className="flex flex-wrap gap-3 text-[12.5px]">
          <span className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 font-semibold text-slate-600">
            Roue {draft.wheel.enabled ? <b className="text-emerald-600">activée</b> : <b className="text-slate-800">en pause</b>}
          </span>
          <span className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 font-semibold text-slate-600">
            <b className="text-slate-800 tabular-nums">{data?.wheel.totalSpins ?? 0}</b> tours enregistrés
          </span>
        </div>
      </Card>

      <CodeRules />

      <Card
        title="Les gains"
        hint="Minimum : montant des articles (hors livraison) à partir duquel le code s’utilise. Chance : probabilité de gagner ce lot à chaque tour."
        aside={
          changed ? (
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, wheel: { ...d.wheel, prizes: {} } }))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-600 hover:border-rose-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={13} /> Tout remettre par défaut
            </button>
          ) : null
        }
      >
        <div className="overflow-x-auto -mx-5 sm:-mx-6">
          <table className="w-full text-[12.5px] min-w-[720px]">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 sm:px-6 py-2.5 font-semibold">Gain</th>
                <th className="text-left px-3 py-2.5 font-semibold">Type</th>
                <th className="text-left px-3 py-2.5 font-semibold">Minimum d’achat</th>
                <th className="text-left px-3 py-2.5 font-semibold">Chance (%)</th>
                <th className="text-right px-3 py-2.5 font-semibold">Chance réelle</th>
                <th className="text-right px-5 sm:px-6 py-2.5 font-semibold">Gagné</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prizes.map((p) => {
                const odds = oddsOf(p.id, p.defaultOdds);
                const own = set[p.id] ?? {};
                return (
                  <tr key={p.id} className={own.minOrder !== undefined || own.odds !== undefined ? 'bg-rose-50/40' : ''}>
                    <td className="px-5 sm:px-6 py-3 font-extrabold text-slate-900 whitespace-nowrap">{p.label}</td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{KIND[p.kind]}</td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step={5}
                          value={own.minOrder ?? ''}
                          placeholder={String(p.defaultMinOrder)}
                          onChange={(e) => patch(p.id, { minOrder: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) })}
                          className="w-[90px] rounded-lg border border-slate-200 px-2 py-1.5 font-bold text-slate-800"
                          aria-label={`Minimum pour ${p.label}`}
                        />
                        <span className="text-slate-400">MAD</span>
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.001}
                        value={own.odds ?? ''}
                        placeholder={String(p.defaultOdds)}
                        onChange={(e) => patch(p.id, { odds: e.target.value === '' ? undefined : Math.max(0, Math.min(100, Number(e.target.value))) })}
                        className="w-[90px] rounded-lg border border-slate-200 px-2 py-1.5 font-bold text-slate-800"
                        aria-label={`Chance pour ${p.label}`}
                      />
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold text-slate-700 whitespace-nowrap">{total > 0 ? fmtPct((odds / total) * 100) : '—'}</td>
                    <td className="px-5 sm:px-6 py-3 text-right tabular-nums text-slate-500">{p.won}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <td colSpan={3} className="px-5 sm:px-6 py-3 text-[12px] font-bold text-slate-700">Total des chances</td>
                <td className={`px-3 py-3 font-extrabold tabular-nums ${Math.abs(total - 100) < 0.0005 ? 'text-emerald-600' : 'text-amber-600'}`}>{fmtPct(total)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
        <ul className="mt-4 space-y-2 text-[12px] leading-relaxed text-slate-600">
          <li className="flex gap-2">
            <Info size={14} className="mt-[2px] shrink-0 text-[#b5122f]" />
            Champ vide = valeur par défaut (affichée en gris). Si le total n’est pas 100 %, les chances sont ramenées à 100 % (colonne « Chance réelle »).
          </li>
          <li className="flex gap-2">
            <Info size={14} className="mt-[2px] shrink-0 text-[#b5122f]" />
            Un gain déjà obtenu ne change jamais : les nouvelles chances valent pour les tours suivants. Un nouveau minimum s’applique aussi aux codes déjà gagnés et non utilisés.
          </li>
        </ul>
      </Card>
    </div>
  );
}

const VALIDITY = [1, 2, 3, 5, 7];
const CAPS = [100, 200, 300, 500];

/** Rules of the codes won on the wheel: how long they last, the cap, what they combine with. */
function CodeRules() {
  const { draft, setDraft, data } = useFetes();
  const rules: WheelRules = draft.wheel.rules ?? DEFAULT_WHEEL_RULES;
  const set = (change: Partial<WheelRules>) => setDraft((d) => ({ ...d, wheel: { ...d.wheel, rules: { ...(d.wheel.rules ?? DEFAULT_WHEEL_RULES), ...change } } }));
  const changed = JSON.stringify(rules) !== JSON.stringify(DEFAULT_WHEEL_RULES);
  const hours = rules.validDays * 24;
  // the biggest % prize, to show what the cap means on a real cart
  const bigPct = Math.max(0, ...(data?.wheel.prizes ?? []).filter((p) => p.kind === 'percentage').map((p) => Number(/(\d+)/.exec(p.label)?.[1] ?? 0)));
  const example = 2000;

  const row = (title: string, hint: React.ReactNode, control: React.ReactNode) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-slate-800">{title}</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500 max-w-[560px]">{hint}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${on ? 'bg-[#b5122f] text-white border-[#b5122f]' : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'}`}
    >
      {label}
    </button>
  );

  const summary = [
    `Valable ${hours} h (${rules.validDays === 1 ? 'le jour du gain' : `le jour du gain et les ${rules.validDays - 1} jour(s) suivant(s)`}), une seule fois.`,
    rules.afterClose ? 'Encore accepté après la clôture, tant qu’il est valable.' : 'Accepté seulement pendant l’événement.',
    rules.maxDiscount > 0 ? `Remise en % limitée à ${rules.maxDiscount} MAD par commande.` : 'Remise en % sans plafond.',
    rules.keepFreeShipping ? 'La livraison offerte dès le seuil de la boutique est conservée.' : 'Avec un code, la livraison est payante (sauf gain « livraison offerte »).',
    draft.codesBlocked ? 'Refusé si le panier contient un produit au prix des Fêtes.' : 'Accepté aussi avec les produits au prix des Fêtes.',
  ];

  return (
    <Card
      title="Règles des codes"
      hint="Comment s’utilisent les codes gagnés sur la roue. Ces règles valent au panier, à la commande et sur la page de la roue, y compris pour les codes déjà gagnés et pas encore utilisés."
      aside={
        changed ? (
          <button
            type="button"
            onClick={() => set(DEFAULT_WHEEL_RULES)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-bold text-slate-600 hover:border-rose-300 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw size={13} /> Règles par défaut
          </button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6">
        <div className="divide-y divide-slate-100">
          {row(
            'Durée de validité',
            <>Le jour du gain compte comme le jour 1 ; le code expire à minuit (heure du Maroc) le dernier jour. Actuellement : <b>{hours} h</b>.</>,
            <div className="flex flex-wrap gap-1.5">{VALIDITY.map((v) => chip(rules.validDays === v, v === 1 ? '1 jour' : `${v} jours`, () => set({ validDays: v })))}</div>
          )}
          {row(
            'Plafond des remises en %',
            bigPct > 0 && rules.maxDiscount > 0 ? (
              <>
                Ex. −{bigPct}% sur un panier de {example.toLocaleString('fr-FR')} MAD : {Math.min((example * bigPct) / 100, rules.maxDiscount).toLocaleString('fr-FR')} MAD de remise au lieu de{' '}
                {((example * bigPct) / 100).toLocaleString('fr-FR')} MAD. Les gains en MAD et la livraison offerte ne changent pas.
              </>
            ) : (
              'Montant maximum qu’un gain en % peut retirer d’une commande. Protège la marge sur les gros paniers.'
            ),
            <div className="flex flex-wrap items-center gap-1.5">
              {chip(rules.maxDiscount === 0, 'Aucun', () => set({ maxDiscount: 0 }))}
              {CAPS.map((v) => chip(rules.maxDiscount === v, `${v} MAD`, () => set({ maxDiscount: v })))}
              <input
                type="number"
                min={0}
                step={10}
                value={rules.maxDiscount || ''}
                placeholder="Autre"
                onChange={(e) => set({ maxDiscount: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                className="w-[80px] rounded-lg border border-slate-200 px-2 py-1.5 text-[12px] font-bold"
                aria-label="Plafond en MAD"
              />
            </div>
          )}
          {row(
            'Accepter les codes après la clôture',
            'Un code gagné le dernier jour reste utilisable jusqu’à la fin de sa validité, même après la fin de l’événement.',
            <Toggle on={rules.afterClose} onChange={(v) => set({ afterClose: v })} label="Codes après la clôture" />
          )}
          {row(
            'Garder la livraison offerte',
            'Par défaut, utiliser un code fait payer la livraison même au-dessus du seuil de livraison offerte (800 MAD). Activé : un code de la roue garde la livraison offerte au-dessus du seuil.',
            <Toggle on={rules.keepFreeShipping} onChange={(v) => set({ keepFreeShipping: v })} label="Garder la livraison offerte" />
          )}
          {row(
            'Refuser avec les produits au prix des Fêtes',
            'Un produit déjà remisé pour les Fêtes ne se cumule pas avec un code. Même réglage que dans « Règles & textes ».',
            <Toggle on={draft.codesBlocked} onChange={(v) => setDraft((d) => ({ ...d, codesBlocked: v }))} label="Codes non cumulables" />
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-rose-50/60 border border-rose-100 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9e0f28]">Ce qui s’applique</p>
            <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-slate-700">
              {summary.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-[#b5122f] shrink-0" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Lock size={12} /> Toujours en place
            </p>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-slate-600">
              <li>Un tour par jour et par compte client.</li>
              <li>Code personnel : il ne marche qu’avec le compte qui l’a gagné.</li>
              <li>Une seule commande par code (une commande annulée libère le code).</li>
              <li>Un seul code par commande.</li>
              <li>Minimum d’achat propre à chaque gain : voir le tableau ci-dessous.</li>
            </ul>
          </div>
          <p className="text-[11.5px] leading-relaxed text-slate-500">
            La page de la roue affiche la nouvelle durée ({hours} h) dès l’enregistrement.
          </p>
        </div>
      </div>
    </Card>
  );
}
