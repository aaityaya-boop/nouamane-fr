'use client';

import React from 'react';
import { Info, RotateCcw } from 'lucide-react';
import type { WheelPrizeSetting } from '@/lib/noelEventTypes';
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
