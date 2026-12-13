'use client';

import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { getNoelCopy } from '@/components/new-year/noelCopy';
import type { EventTextKey } from '@/lib/noelEventTypes';
import { Card, Toggle, useFetes } from '../FetesAdminContext';

/*
 * Événements → Les Fêtes NAY → Règles & textes: the "no code on Fêtes prices" rule, and the
 * main texts of the event, per language. An empty field keeps the built-in text.
 */

type Lang = 'fr' | 'en' | 'ar';

const LANGS: [Lang, string][] = [
  ['fr', 'Français'],
  ['en', 'English'],
  ['ar', 'العربية'],
];

// built-in texts of the wheel page (src/components/new-year/WheelPage.tsx)
const WHEEL_DEFAULTS: Record<Lang, { wheelTitle: string; wheelIntro: string }> = {
  fr: {
    wheelTitle: 'La roue des Fêtes',
    wheelIntro: 'Chaque jour, un tour offert à nos clients inscrits. Votre gain devient un code personnel, à utiliser sur votre panier.',
  },
  en: { wheelTitle: 'The holiday wheel', wheelIntro: 'One free spin every day for our registered customers. Your prize becomes a personal code for your bag.' },
  ar: { wheelTitle: 'عجلة الأعياد', wheelIntro: 'كل يوم، دورة مجانية لعملائنا المسجلين. يتحول ربحك إلى رمز شخصي تستعمله على سلتك.' },
};

const FIELDS: { group: string; items: { key: EventTextKey; label: string; long?: boolean }[] }[] = [
  {
    group: 'Accueil',
    items: [
      { key: 'heroA', label: 'Grand titre, ligne 1' },
      { key: 'heroB', label: 'Grand titre, ligne 2' },
    ],
  },
  {
    group: 'Page de l’événement',
    items: [
      { key: 'headlineA', label: 'Titre, ligne 1' },
      { key: 'headlineB', label: 'Titre, ligne 2' },
      { key: 'intro', label: 'Introduction', long: true },
      { key: 'closingTitle', label: 'Titre de fin de page' },
      { key: 'closingText', label: 'Texte de fin de page', long: true },
    ],
  },
  {
    group: 'Page de la roue',
    items: [
      { key: 'wheelTitle', label: 'Titre' },
      { key: 'wheelIntro', label: 'Introduction', long: true },
    ],
  },
];

export default function FetesTextsPage() {
  const { draft, setDraft } = useFetes();
  const [lang, setLang] = useState<Lang>('fr');
  const builtIn = getNoelCopy(lang, { startDate: draft.startDate, endDate: draft.endDate });
  const defaults: Record<EventTextKey, string> = {
    heroA: builtIn.heroA,
    heroB: builtIn.heroB,
    headlineA: builtIn.headlineA,
    headlineB: builtIn.headlineB,
    intro: builtIn.intro,
    closingTitle: builtIn.closingTitle,
    closingText: builtIn.closingText,
    ...WHEEL_DEFAULTS[lang],
  };
  const own = draft.texts[lang] ?? {};
  const edited = Object.values(draft.texts).reduce((n, t) => n + Object.keys(t ?? {}).length, 0);

  const setText = (key: EventTextKey, value: string) =>
    setDraft((d) => {
      const forLang = { ...(d.texts[lang] ?? {}) };
      if (value) forLang[key] = value;
      else delete forLang[key];
      const texts = { ...d.texts, [lang]: forLang };
      if (!Object.keys(forLang).length) delete texts[lang];
      return { ...d, texts };
    });

  return (
    <div className="space-y-5">
      <Card
        title="Règle : codes non cumulables"
        hint="Activée, un panier qui contient un produit au prix des Fêtes n’accepte aucun code promo ni code de la roue (le code est mis en pause dans le panier, et refusé à la commande)."
        aside={<Toggle on={draft.codesBlocked} onChange={(v) => setDraft((d) => ({ ...d, codesBlocked: v }))} label="Codes non cumulables" />}
      >
        <p className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-600">
          <ShieldCheck size={15} className={draft.codesBlocked ? 'text-emerald-600' : 'text-slate-400'} />
          {draft.codesBlocked
            ? 'Activée : les prix des Fêtes ne se cumulent pas avec les codes.'
            : 'Désactivée : les clients peuvent utiliser un code en plus des prix des Fêtes.'}
        </p>
      </Card>

      <Card
        title="Textes de l’événement"
        hint="Laissez un champ vide pour garder le texte d’origine (affiché en gris). Vous pouvez écrire {range}, {start}, {end} ou {days} : ils sont remplacés par les dates de l’événement."
        aside={edited ? <span className="text-[12px] font-bold text-[#b5122f] whitespace-nowrap">{edited} texte(s) modifié(s)</span> : null}
      >
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Langue">
          {LANGS.map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={lang === k}
              onClick={() => setLang(k)}
              className={`rounded-lg px-4 py-1.5 text-[12.5px] font-bold cursor-pointer ${lang === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
            >
              {label}
              {Object.keys(draft.texts[k] ?? {}).length ? <span className="ms-1.5 text-[#b5122f] tabular-nums">({Object.keys(draft.texts[k] ?? {}).length})</span> : null}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-6">
          {FIELDS.map((g) => (
            <fieldset key={g.group}>
              <legend className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">{g.group}</legend>
              <div className="mt-2 grid md:grid-cols-2 gap-3">
                {g.items.map((f) => (
                  <label key={f.key} className={`block ${f.long ? 'md:col-span-2' : ''}`}>
                    <span className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
                      {f.label}
                      {own[f.key] ? (
                        <button type="button" onClick={() => setText(f.key, '')} className="font-bold text-[#b5122f] cursor-pointer">
                          Texte d’origine
                        </button>
                      ) : null}
                    </span>
                    {f.long ? (
                      <textarea
                        dir={lang === 'ar' ? 'rtl' : 'ltr'}
                        rows={3}
                        maxLength={400}
                        value={own[f.key] ?? ''}
                        placeholder={defaults[f.key]}
                        onChange={(e) => setText(f.key, e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-rose-200"
                      />
                    ) : (
                      <input
                        dir={lang === 'ar' ? 'rtl' : 'ltr'}
                        maxLength={400}
                        value={own[f.key] ?? ''}
                        placeholder={defaults[f.key]}
                        onChange={(e) => setText(f.key, e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-rose-200"
                      />
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Card>
    </div>
  );
}
