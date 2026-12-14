'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ExternalLink, AlertTriangle, Copy, Check, Package, Layers
} from 'lucide-react';
import { formatMAD } from '@/lib/products';
import { PerfumeAnalytics, PerfumeProductSale } from './types';

interface PerfumesIntelligenceSectionProps {
  perfumes?: PerfumeAnalytics;
}

const OLF_COLORS = [
  '#0ea5e9', '#6366f1', '#10b981', '#38bdf8', '#64748b', '#f43f5e'
];

export default function PerfumesIntelligenceSection({
  perfumes,
}: PerfumesIntelligenceSectionProps) {
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const bestSellers = perfumes?.bestSellers || [];
  const olfactoryFamilies = perfumes?.olfactoryFamilies || [];
  const genderBreakdown = perfumes?.genderBreakdown || [];
  const crossSellingPairs = perfumes?.crossSellingPairs || [];
  const lowStockAlerts = perfumes?.lowStockAlerts || [];

  const maxRevenue = bestSellers[0]?.revenue || 1;

  const handleCopyAdBrief = (prod: PerfumeProductSale) => {
    const brief = [
      `BRIEF PUBLICITAIRE · MAISON NAY PARFUMS`,
      `Produit : ${prod.name} (${prod.brandLabel})`,
      `Catégorie : ${prod.category} · Cible : ${prod.gender}`,
      `Prix : ${formatMAD(prod.price)} · Stock actuel : ${prod.stock} u.`,
      `Performance : ${prod.unitsSold} vendus · ${formatMAD(prod.revenue)} CA`,
      `Lien direct : https://nayparfum.ma/fr/product/${prod.slug}`,
      `Angle recommandé : Mise en avant tenue longue durée + vérification du colis avant paiement à la livraison (COD 24-48h).`,
    ].join('\n');
    navigator.clipboard?.writeText(brief);
    setCopiedSlug(prod.slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* ── 1. LOW-STOCK AD-WASTE PROTECTION STRIP ─────────────────────────── */}
      {lowStockAlerts.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-rose-500/25 dark:border-rose-500/25 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-500 flex items-center justify-center shrink-0">
              <AlertTriangle size={15} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Alerte stock bas ({lowStockAlerts.length} référence{lowStockAlerts.length > 1 ? 's' : ''} ≤ 4 unités)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Vérifiez vos campagnes actives avant rupture pour éviter les clics publicitaires perdus.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {lowStockAlerts.slice(0, 4).map((p: any) => (
              <span
                key={p.id || p.slug}
                className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[10.5px] font-medium text-rose-600 dark:text-rose-300"
              >
                {p.name} <strong className="font-mono">({p.stock} u.)</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── 2. MERCHANDISING MATRIX (TOP PERFORMERS + CONVERSION %) ─────────── */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/[0.06] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Performance commerciale par parfum
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chiffre d&apos;affaires, taux de transformation vues → ventes, état du stock et brief pub 1-clic.
            </p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 rounded-lg border border-slate-200/80 dark:border-white/[0.08]">
            {bestSellers.length} référence{bestSellers.length > 1 ? 's' : ''} vendue{bestSellers.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Parfum</th>
                <th className="py-3 px-3">Maison</th>
                <th className="py-3 px-3 text-center">Vendus</th>
                <th className="py-3 px-3 text-center">Vues / Conv.</th>
                <th className="py-3 px-3 text-right">CA généré</th>
                <th className="py-3 px-3 text-center">Stock</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] text-slate-700 dark:text-slate-300">
              {bestSellers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Package size={22} className="mx-auto mb-2 opacity-35" />
                    <p className="text-xs font-medium">Aucune vente produit enregistrée sur cette période.</p>
                  </td>
                </tr>
              ) : (
                bestSellers.slice(0, 12).map((prod, idx) => {
                  const convPct =
                    prod.viewsCount && prod.viewsCount > 0
                      ? Number(((prod.unitsSold / prod.viewsCount) * 100).toFixed(1))
                      : null;
                  const barPct = Math.max(6, Math.round((prod.revenue / maxRevenue) * 100));
                  return (
                    <tr key={prod.slug || idx} className="hover:bg-sky-500/[0.03] dark:hover:bg-white/[0.025] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px] text-slate-400 w-5 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {prod.image && (
                            <div className="w-8 h-8 relative rounded-lg overflow-hidden bg-slate-100 dark:bg-[#070a11] shrink-0 border border-slate-200/80 dark:border-white/[0.08]">
                              <Image src={prod.image} alt={prod.name} fill sizes="32px" className="object-cover" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white text-xs truncate max-w-[210px]">
                              {prod.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {prod.category} · {prod.gender}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {prod.brandLabel}
                      </td>

                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {prod.unitsSold}
                      </td>

                      <td className="py-3 px-3 text-center font-mono tabular-nums">
                        <div className="text-slate-600 dark:text-slate-300">{prod.viewsCount || '—'}</div>
                        {convPct !== null && (
                          <div className="text-[10px] text-[#0284c7] dark:text-[#38bdf8] font-semibold">
                            {convPct}% conv.
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {formatMAD(prod.revenue)}
                        </div>
                        <div className="w-24 ml-auto h-1 rounded-full bg-slate-100 dark:bg-white/[0.07] mt-1 overflow-hidden">
                          <div className="h-full bg-[#0ea5e9] rounded-full" style={{ width: `${barPct}%` }} />
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold border ${
                            prod.stock <= 3
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                          }`}
                        >
                          {prod.stock} u.
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyAdBrief(prod)}
                            className="h-7 px-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-sky-500/15 text-slate-600 dark:text-slate-300 hover:text-[#0ea5e9] text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Copier le brief publicitaire produit"
                          >
                            {copiedSlug === prod.slug ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                            <span>{copiedSlug === prod.slug ? 'Copié' : 'Brief'}</span>
                          </button>
                          <Link
                            href={`/fr/product/${prod.slug}`}
                            target="_blank"
                            className="h-7 px-2 rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-sky-400/50 hover:text-[#0ea5e9] inline-flex items-center gap-1 text-[10.5px] font-medium transition-colors"
                          >
                            <span>Voir</span>
                            <ExternalLink size={10} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 3. OLFACTORY FAMILIES + GENDER + CROSS-SELLING DUOS ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Olfactory Families */}
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Répartition par famille olfactive
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Contribution de chaque univers olfactif au chiffre d&apos;affaires.
            </p>
          </div>

          <div className="space-y-3">
            {olfactoryFamilies.map((olf, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-800 dark:text-slate-200 font-medium flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: OLF_COLORS[idx % OLF_COLORS.length] }}
                    />
                    <span>{olf.name}</span>
                  </span>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="text-[11px] text-slate-400">{olf.units} u. ({olf.share}%)</span>
                    <span className="font-bold text-slate-900 dark:text-white">{formatMAD(olf.revenue)}</span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(3, olf.share)}%`,
                      backgroundColor: OLF_COLORS[idx % OLF_COLORS.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Gender + Cross-Sell Bundles */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-3.5">
            <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Performance par segment (Homme / Femme / Unisexe)
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {genderBreakdown.map((g, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-1 font-mono"
                >
                  <div className="text-[10px] text-slate-400 uppercase">{g.name}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatMAD(g.revenue)}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {g.units} u. · AOV {formatMAD(g.aov)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {crossSellingPairs.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-3">
              <div className="pb-2.5 border-b border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Layers size={13} className="text-[#0ea5e9]" />
                  <span>Duos achetés ensemble (idées packs)</span>
                </h3>
              </div>
              <div className="space-y-2">
                {crossSellingPairs.slice(0, 4).map((pair, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {pair.pairName}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8] shrink-0">
                      {pair.count}×
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
