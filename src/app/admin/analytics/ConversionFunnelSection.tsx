'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingDown, TrendingUp, AlertTriangle, ArrowRight,
  SlidersHorizontal, CheckCircle2, Target
} from 'lucide-react';
import { formatMAD } from '@/lib/products';
import { ConversionFunnelData } from './types';

interface ConversionFunnelSectionProps {
  funnel?: ConversionFunnelData;
  grossRevenue: number;
  aov?: number;
  visitorsCount?: number;
  conversionRate?: number;
}

const STEP_PALETTE = ['#0ea5e9', '#38bdf8', '#6366f1', '#0284c7', '#10b981'];

export default function ConversionFunnelSection({
  funnel,
  grossRevenue,
  aov = 430,
  visitorsCount = 0,
  conversionRate = 0,
}: ConversionFunnelSectionProps) {
  const [upliftPoints, setUpliftPoints] = useState<number>(0.5);
  const [aovBoost, setAovBoost] = useState<number>(50);

  const steps = useMemo(() => funnel?.steps || [], [funnel]);
  const cartAbandonment = funnel?.cartAbandonmentRate ?? 0;
  const checkoutConversion = funnel?.checkoutConversionRate ?? 0;

  // Detect the single biggest bottleneck step automatically from live data
  const bottleneck = useMemo(() => {
    if (steps.length < 2) return null;
    let worstIdx = -1;
    let worstDropPct = -1;
    let worstLostCount = 0;

    for (let i = 0; i < steps.length - 1; i++) {
      const curr = steps[i];
      const next = steps[i + 1];
      if (curr.count <= 0) continue;
      const lost = Math.max(0, curr.count - next.count);
      const dropPct = Number(((lost / curr.count) * 100).toFixed(1));
      if (dropPct > worstDropPct) {
        worstDropPct = dropPct;
        worstIdx = i;
        worstLostCount = lost;
      }
    }

    if (worstIdx === -1) return null;
    return {
      fromStep: steps[worstIdx],
      toStep: steps[worstIdx + 1],
      lostCount: worstLostCount,
      dropPct: worstDropPct,
      stageIndex: worstIdx,
    };
  }, [steps]);

  const effectiveVisitors = visitorsCount || steps[0]?.count || 0;
  const effectiveAov = aov > 0 ? aov : 430;
  const projectedConvRate = Number((conversionRate + upliftPoints).toFixed(2));
  const currentOrdersEst = steps[steps.length - 1]?.count ?? Math.round((effectiveVisitors * conversionRate) / 100);
  const projectedOrders = Math.round((effectiveVisitors * projectedConvRate) / 100);
  const extraOrders = Math.max(0, projectedOrders - currentOrdersEst);
  const projectedRevenue = Math.round(projectedOrders * (effectiveAov + aovBoost));
  const extraRevenue = Math.max(0, projectedRevenue - grossRevenue);

  const bottleneckAdvice = useMemo(() => {
    if (!bottleneck) return null;
    const map: Record<number, { title: string; action: string }> = {
      0: {
        title: 'Friction d’entrée vers les fiches produits',
        action: 'Simplifiez l’accès aux catégories (Master Qualité, Testeurs, Originaux) dès le premier écran mobile et mettez vos 4 meilleures ventes au-dessus de la ligne de flottaison.',
      },
      1: {
        title: 'Hésitation sur la fiche parfum (ajout au panier)',
        action: 'Affichez les notes olfactives, les photos flacon + boîte et la réassurance « Vérification avant paiement COD » juste au-dessus du bouton d’achat.',
      },
      2: {
        title: 'Abandon entre le panier et la validation livraison',
        action: 'Activez une jauge d’incitation vers la livraison offerte ou le pack triplette (-10%) dans le tiroir panier et relancez les paniers chauds sous 30 minutes sur WhatsApp.',
      },
      3: {
        title: 'Abandon au formulaire de commande (Checkout)',
        action: 'Réduisez le nombre de champs requis (Nom, Téléphone, Ville), rappelez la livraison 24–48h partout au Maroc et le paiement à la livraison sans carte bancaire.',
      },
    };
    return map[bottleneck.stageIndex] || map[2];
  }, [bottleneck]);

  return (
    <div className="space-y-5">
      {/* ── 1. PROPORTIONAL CONVERSION FUNNEL ───────────────────────────────── */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Entonnoir de conversion e-commerce
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Passage étape par étape depuis l&apos;arrivée sur la boutique jusqu&apos;à la commande validée.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold">
              Abandon panier : {cartAbandonment}%
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
              Caisse → Achat : {checkoutConversion}%
            </span>
          </div>
        </div>

        {/* Visual Proportional Funnel Rows */}
        <div className="space-y-3">
          {steps.map((step, idx) => {
            const nextStep = steps[idx + 1];
            const hasNext = Boolean(nextStep);
            const retainedFromPrev =
              idx === 0 || steps[idx - 1].count <= 0
                ? 100
                : Number(((step.count / steps[idx - 1].count) * 100).toFixed(1));
            const dropOffCount = hasNext ? Math.max(0, step.count - nextStep.count) : 0;
            const dropOffPct =
              hasNext && step.count > 0 ? Number(((dropOffCount / step.count) * 100).toFixed(1)) : 0;
            const color = STEP_PALETTE[idx % STEP_PALETTE.length];
            const isWorst = bottleneck?.stageIndex === idx;

            return (
              <div key={idx} className="space-y-1.5">
                <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {step.name}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {step.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs shrink-0 tabular-nums">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {step.count.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {step.rate}% total
                      </span>
                      {idx > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
                          {retainedFromPrev}% étape préc.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Centered proportional funnel bar */}
                  <div className="w-full h-2.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(3, step.rate)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>

                {hasNext && (
                  <div className="flex items-center justify-between px-3 py-0.5 text-[11px] font-mono">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        isWorst
                          ? 'text-rose-600 dark:text-rose-400 font-semibold'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <TrendingDown size={11} className={isWorst ? 'text-rose-500' : 'text-slate-400'} />
                      <span>
                        Déperdition : -{dropOffCount.toLocaleString()} ({dropOffPct}%)
                        {isWorst ? ' · Point de friction principal' : ''}
                      </span>
                    </span>
                    <span className="text-[10.5px] text-slate-400 inline-flex items-center gap-1">
                      <ArrowRight size={10} />
                      <span>{nextStep.name}</span>
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 2. BOTTLENECK DIAGNOSTIC + INTERACTIVE UPLIFT CALCULATOR ────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Automatic Bottleneck Focus */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <AlertTriangle size={13} />
                <span>Priorité d&apos;optimisation</span>
              </span>
              {bottleneck && (
                <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-mono text-[10.5px] font-bold tabular-nums">
                  -{bottleneck.dropPct}%
                </span>
              )}
            </div>

            {bottleneck && bottleneckAdvice ? (
              <>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {bottleneckAdvice.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Entre <strong className="text-slate-800 dark:text-slate-200">{bottleneck.fromStep.name}</strong> et{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{bottleneck.toStep.name}</strong>,{' '}
                  <strong className="font-mono text-slate-900 dark:text-white">{bottleneck.lostCount.toLocaleString()}</strong> visiteurs quittent le parcours.
                </p>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-1.5">
                  <div className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 size={12} />
                    <span>Levier prioritaire</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {bottleneckAdvice.action}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Collectez davantage de sessions sur cette période pour identifier l&apos;étape la plus sensible.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>CA brut actuel</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {formatMAD(grossRevenue)}
            </span>
          </div>
        </div>

        {/* Right: Interactive "What-If" Conversion & AOV Uplift Simulator */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal size={14} className="text-[#0ea5e9]" />
                <span>Simulateur d&apos;impact conversion &amp; panier moyen</span>
              </h4>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Mesurez le chiffre d&apos;affaires additionnel à trafic constant ({effectiveVisitors.toLocaleString()} visiteurs).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Gain taux de conversion</span>
                <span className="font-mono font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                  +{upliftPoints.toFixed(2)} pts ({projectedConvRate}%)
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.5}
                step={0.1}
                value={upliftPoints}
                onChange={(e) => setUpliftPoints(Number(e.target.value))}
                className="w-full accent-[#0ea5e9] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>+0.1 pt</span>
                <span>Actuel : {conversionRate}%</span>
                <span>+2.5 pts</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Hausse panier moyen (upsell)</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  +{aovBoost} MAD ({formatMAD(effectiveAov + aovBoost)})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={300}
                step={25}
                value={aovBoost}
                onChange={(e) => setAovBoost(Number(e.target.value))}
                className="w-full accent-[#0ea5e9] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>+0 MAD</span>
                <span>Actuel : {formatMAD(effectiveAov)}</span>
                <span>+300 MAD</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07]">
              <div className="text-[10px] font-mono uppercase text-slate-400">Commandes en plus</div>
              <div className="text-lg font-mono font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums flex items-center gap-1">
                <TrendingUp size={14} className="text-[#0ea5e9]" />
                <span>+{extraOrders}</span>
              </div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">Total : {projectedOrders} cmd</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07]">
              <div className="text-[10px] font-mono uppercase text-slate-400">CA projeté</div>
              <div className="text-lg font-mono font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {formatMAD(projectedRevenue)}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">à trafic identique</div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09] border border-emerald-500/25">
              <div className="text-[10px] font-mono uppercase text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <Target size={10} />
                <span>Gain mensuel est.</span>
              </div>
              <div className="text-lg font-mono font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                +{formatMAD(extraRevenue)}
              </div>
              <div className="text-[10.5px] text-emerald-700/80 dark:text-emerald-300/80 mt-0.5">sans budget pub supp.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
