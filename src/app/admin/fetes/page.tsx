'use client';

import React from 'react';
import { CalendarClock, Power } from 'lucide-react';
import { Card, Toggle, fromInput, toInput, useFetes } from './FetesAdminContext';

/* Événements → Les Fêtes NAY → Réglages: on/off, name, dates, discounts, how prices are shown. */
export default function FetesSettingsPage() {
  const { data, draft, setDraft } = useFetes();
  const datesOk = Date.parse(draft.endDate) > Date.parse(draft.startDate);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
      <Card
        title="L’événement"
        hint="Désactivé, rien ne change sur le site. Activé, le site passe aux couleurs des Fêtes à l’approche de l’ouverture et les prix changent tout seuls aux dates prévues."
        aside={<Toggle on={draft.enabled} onChange={(v) => setDraft((d) => ({ ...d, enabled: v }))} label="Activer l'événement" />}
      >
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-[12.5px] font-bold text-slate-700">
            <Power size={14} className="text-[#b5122f]" /> {draft.enabled ? 'Événement activé' : 'Événement désactivé'}
          </p>
          <label className="block">
            <span className="text-[11.5px] font-semibold text-slate-500">Nom de l’événement (admin)</span>
            <input
              value={draft.name}
              maxLength={60}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-200"
            />
          </label>
          <div>
            <p className="text-[12px] font-bold text-slate-700 flex items-center gap-1.5">
              <CalendarClock size={14} /> Période (heure GMT)
            </p>
            <div className="mt-2 grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Ouverture</span>
                <input
                  type="datetime-local"
                  value={toInput(draft.startDate)}
                  onChange={(e) => e.target.value && setDraft((d) => ({ ...d, startDate: fromInput(e.target.value) }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Clôture</span>
                <input
                  type="datetime-local"
                  value={toInput(draft.endDate)}
                  onChange={(e) => e.target.value && setDraft((d) => ({ ...d, endDate: fromInput(e.target.value) }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
              </label>
            </div>
            {!datesOk && <p className="mt-2 text-[11.5px] text-rose-600">La clôture doit être après l’ouverture.</p>}
            <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
              Toutes les dates affichées sur le site (bandeaux, page de l’événement, roue, FAQ) suivent ces dates automatiquement.
            </p>
          </div>
        </div>
      </Card>

      <Card title="Prix des Fêtes" hint="Comment le prix des Fêtes est calculé et affiché sur chaque produit.">
        <div className="space-y-5">
          <div>
            <p className="text-[12px] font-bold text-slate-700">Remise par défaut</p>
            <p className="text-[11px] text-slate-500">Appliquée aux produits sans remise propre.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[10, 15, 20, 25, 30, 40].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, defaultDiscountPercent: v }))}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${
                    draft.defaultDiscountPercent === v ? 'bg-[#b5122f] text-white border-[#b5122f]' : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  −{v}%
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={90}
                value={draft.defaultDiscountPercent}
                onChange={(e) => setDraft((d) => ({ ...d, defaultDiscountPercent: Math.max(1, Math.min(90, Number(e.target.value) || 0)) }))}
                className="w-[70px] rounded-lg border border-slate-200 px-2 py-1.5 text-[12px] font-bold"
                aria-label="Remise par défaut en %"
              />
            </div>
          </div>

          <div>
            <p className="text-[12px] font-bold text-slate-700">Prix barré affiché</p>
            <div className="mt-2 grid gap-2">
              {(
                [
                  ['keep', 'Garder le prix barré actuel', 'Si le produit a déjà un prix barré plus élevé, il reste affiché.'],
                  ['previous', 'Barrer le prix d’avant l’événement', 'Le prix barré est le prix réel de la veille : la remise affichée est exacte.'],
                ] as const
              ).map(([v, title, hint]) => (
                <label key={v} className={`flex gap-3 rounded-xl border p-3 cursor-pointer ${draft.compareAt === v ? 'border-[#b5122f] bg-rose-50/50' : 'border-slate-200'}`}>
                  <input type="radio" name="compareAt" checked={draft.compareAt === v} onChange={() => setDraft((d) => ({ ...d, compareAt: v }))} className="mt-0.5 accent-[#b5122f]" />
                  <span>
                    <span className="block text-[12.5px] font-bold text-slate-800">{title}</span>
                    <span className="block text-[11px] text-slate-500">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold text-slate-700">Prix ronds en …9</p>
              <p className="text-[11px] text-slate-500">Ex. 239 MAD au lieu de 240 MAD.</p>
            </div>
            <Toggle on={draft.charmPricing} onChange={(v) => setDraft((d) => ({ ...d, charmPricing: v }))} label="Prix ronds" />
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11.5px] leading-relaxed text-slate-600">
            Pendant l’événement, si vous modifiez à la main le prix d’un produit en promotion, votre prix est conservé à la clôture.
            {data?.state.keptManual?.length ? ` Dernière clôture : ${data.state.keptManual.length} prix modifié(s) à la main conservé(s).` : ''}
          </div>
        </div>
      </Card>
    </div>
  );
}
