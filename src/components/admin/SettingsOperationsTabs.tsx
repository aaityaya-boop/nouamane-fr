'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  Download,
  FileSpreadsheet,
  FileJson,
  Globe2,
  ExternalLink,
  Copy,
  Check,
  Package,
  AlertTriangle,
  Crown,
  ShoppingBag,
  ShieldCheck,
  MessageCircle,
  Link2,
  Keyboard,
  Trash2,
  ArrowUpRight,
  SearchCheck,
  Loader2,
  Gift,
  Power,
  Save,
} from 'lucide-react';
import {
  DEFAULT_NEW_YEAR_CAMPAIGN,
  type NewYearCampaignConfig,
} from '@/lib/campaignTypes';

export interface SettingsOperationalTelemetry {
  totalProducts: number;
  publishedProducts: number;
  draftProducts: number;
  mqTotal: number;
  mqPublished: number;
  mqDrafts: number;
  outOfStockCount: number;
  seoCoveredCount: number;
  brandsCount: number;
  pendingOrdersCount: number;
  openSavCount: number;
  publishedBlogCount: number;
}

interface OperationsToolsProps {
  telemetry: SettingsOperationalTelemetry;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const BASE_DOMAIN = 'https://nayparfum.ma';

function triggerBrowserDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function OperationsToolsTab({ telemetry: initialTelemetry, onNotify }: OperationsToolsProps) {
  const [telemetry, setTelemetry] = useState<SettingsOperationalTelemetry>(initialTelemetry);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [lastPurgeMessage, setLastPurgeMessage] = useState<string | null>(null);
  const [campaignConfig, setCampaignConfig] = useState<NewYearCampaignConfig>(DEFAULT_NEW_YEAR_CAMPAIGN);
  const [campaignLoaded, setCampaignLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/campaign', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.config) {
          setCampaignConfig(data.config);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCampaignLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveCampaign = async (nextConfig: NewYearCampaignConfig, toastMsg?: string) => {
    setBusyAction('campaign');
    try {
      const res = await fetch('/api/admin/campaign', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
      const data = await res.json();
      if (res.ok && data.success && data.config) {
        setCampaignConfig(data.config);
        onNotify(
          'success',
          toastMsg ||
            (data.config.enabled
              ? 'Édition Nouvel An activée et synchronisée (offres Duo/Trio + code NAY2027).'
              : 'Édition Nouvel An désactivée — retour au thème classique.')
        );
      } else {
        onNotify('error', data.error || 'Impossible de mettre à jour la campagne.');
      }
    } catch {
      onNotify('error', 'Erreur réseau lors de la sauvegarde de la campagne.');
    } finally {
      setBusyAction(null);
    }
  };

  const seoCoveragePct =
    telemetry.totalProducts > 0
      ? Math.min(100, Math.round((telemetry.seoCoveredCount / telemetry.totalProducts) * 100))
      : 0;

  const handleCopy = (value: string, key: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedUrl(key);
    onNotify('success', 'Lien copié dans le presse-papiers.');
    setTimeout(() => setCopiedUrl(null), 1800);
  };

  const handleRefreshTelemetry = async () => {
    setBusyAction('refresh');
    try {
      const res = await fetch('/api/admin/settings/tools', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && data.telemetry) {
        setTelemetry(data.telemetry);
        onNotify('success', 'Diagnostic opérationnel actualisé.');
      } else {
        onNotify('error', data.error || 'Impossible de rafraîchir le diagnostic.');
      }
    } catch {
      onNotify('error', 'Erreur réseau lors du diagnostic.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevalidateStorefront = async () => {
    setBusyAction('revalidate');
    try {
      const res = await fetch('/api/admin/settings/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revalidate_all' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLastPurgeMessage(data.message);
        onNotify('success', data.message);
      } else {
        onNotify('error', data.error || 'Échec de la purge du cache.');
      }
    } catch {
      onNotify('error', 'Erreur réseau lors de la purge.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportCatalogCsv = async () => {
    setBusyAction('csv');
    try {
      const res = await fetch('/api/admin/settings/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export_catalog_csv' }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.csv) {
        triggerBrowserDownload(data.filename, data.csv, 'text/csv;charset=utf-8;');
        onNotify('success', `Export CSV téléchargé (${data.count} produits).`);
      } else {
        onNotify('error', data.error || 'Impossible de générer le CSV.');
      }
    } catch {
      onNotify('error', 'Erreur réseau lors de l’export CSV.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportConfigJson = async () => {
    setBusyAction('json');
    try {
      const res = await fetch('/api/admin/settings/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export_config_json' }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.payload) {
        triggerBrowserDownload(
          data.filename,
          JSON.stringify(data.payload, null, 2),
          'application/json;charset=utf-8;'
        );
        onNotify('success', 'Sauvegarde de la configuration JSON téléchargée.');
      } else {
        onNotify('error', data.error || 'Impossible d’exporter la configuration.');
      }
    } catch {
      onNotify('error', 'Erreur réseau lors de la sauvegarde JSON.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetLocalAdminUi = () => {
    try {
      localStorage.removeItem('nay_sidebar_pins_v1');
      localStorage.removeItem('nay_admin_sidebar_collapsed');
      onNotify('success', 'Raccourcis locaux de la barre latérale réinitialisés.');
    } catch {
      onNotify('error', 'Impossible de réinitialiser le stockage local.');
    }
  };

  const seoEndpoints = [
    { key: 'sitemap', label: 'Sitemap XML (Google & Bing)', path: '/sitemap.xml' },
    { key: 'robots', label: 'Directives Robots.txt', path: '/robots.txt' },
    { key: 'llms', label: 'Manifeste GEO/AEO (llms.txt)', path: '/llms.txt' },
    { key: 'llms-full', label: 'Catalogue Complet GEO (llms-full.txt)', path: '/llms-full.txt' },
    { key: 'mq', label: 'Collection Master Qualité', path: '/fr/master-quality' },
  ];

  return (
    <div className="space-y-5">
      {/* 1-Click Seasonal Campaign Controller: New Year Edition (Minuit & Cristal) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 text-[#0ea5e9] flex items-center justify-center shrink-0">
              <Gift size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Campagne Saisonnière — Édition Nouvel An (Minuit &amp; Cristal)
                </h3>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    campaignConfig.enabled
                      ? 'bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/30'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10'
                  }`}
                >
                  {campaignConfig.enabled ? 'Active en vitrine' : 'Désactivée'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Active ou désactive en 1 clic le thème Nouvel An, le Constructeur de Duo, les paliers automatiques (Duo/Trio) et le code VIP <strong className="text-slate-700 dark:text-slate-200">NAY2027</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/fr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] hover:border-[#0ea5e9] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <span>Voir la vitrine</span>
              <ExternalLink size={12} className="text-[#0ea5e9]" />
            </a>
            <button
              type="button"
              disabled={!campaignLoaded || busyAction === 'campaign'}
              onClick={() =>
                handleSaveCampaign({
                  ...campaignConfig,
                  enabled: !campaignConfig.enabled,
                })
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                campaignConfig.enabled
                  ? 'bg-[#0ea5e9] hover:bg-[#0284c7] text-white shadow-sm shadow-sky-500/20'
                  : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-[#0ea5e9] dark:hover:bg-[#0ea5e9] dark:hover:text-white'
              }`}
            >
              {busyAction === 'campaign' ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Power size={13} />
              )}
              <span>{campaignConfig.enabled ? 'Désactiver' : 'Activer en 1 clic'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1.5 block">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
              Livraison offerte dès (MAD)
            </span>
            <input
              type="number"
              min={200}
              max={2000}
              step={50}
              value={campaignConfig.freeShippingThreshold}
              onChange={(e) =>
                setCampaignConfig((prev) => ({
                  ...prev,
                  freeShippingThreshold: Number(e.target.value) || 550,
                }))
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#0ea5e9]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
              Remise Duo — 2 flacons (%)
            </span>
            <input
              type="number"
              min={5}
              max={35}
              value={campaignConfig.duoDiscountPercent}
              onChange={(e) =>
                setCampaignConfig((prev) => ({
                  ...prev,
                  duoDiscountPercent: Number(e.target.value) || 10,
                }))
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#0ea5e9]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
              Remise Trio — 3+ flacons (%)
            </span>
            <input
              type="number"
              min={10}
              max={45}
              value={campaignConfig.trioDiscountPercent}
              onChange={(e) =>
                setCampaignConfig((prev) => ({
                  ...prev,
                  trioDiscountPercent: Number(e.target.value) || 15,
                }))
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#0ea5e9]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
              Heure limite départ jour-J (h)
            </span>
            <input
              type="number"
              min={10}
              max={21}
              value={campaignConfig.cutoffHour}
              onChange={(e) =>
                setCampaignConfig((prev) => ({
                  ...prev,
                  cutoffHour: Number(e.target.value) || 16,
                }))
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#0ea5e9]"
            />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Synchronisation automatique : met à jour le seuil panier/checkout, les offres Duo/Trio en base et le bandeau d&apos;expédition Casablanca.
          </p>
          <button
            type="button"
            disabled={!campaignLoaded || busyAction === 'campaign'}
            onClick={() =>
              handleSaveCampaign(
                campaignConfig,
                'Paramètres de la campagne Nouvel An enregistrés et synchronisés.'
              )
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8] hover:text-white text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
          >
            {busyAction === 'campaign' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            <span>Enregistrer les paliers</span>
          </button>
        </div>
      </div>

      {/* Live Operational Telemetry */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Diagnostic Temps Réel — Site &amp; Catalogue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Vue consolidée de vos stocks, publications, fiches SEO et files opérationnelles.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefreshTelemetry}
            disabled={busyAction === 'refresh'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] hover:border-[#0ea5e9] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            <RefreshCw size={13} className={busyAction === 'refresh' ? 'animate-spin text-[#0ea5e9]' : 'text-[#0ea5e9]'} />
            <span>Actualiser</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <Link
            href="/admin/products"
            className="p-4 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.08] hover:border-[#0ea5e9] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Catalogue Global</span>
              <Package size={14} className="text-[#0ea5e9]" />
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {telemetry.totalProducts}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {telemetry.publishedProducts} publiés · {telemetry.draftProducts} brouillons
            </div>
          </Link>

          <Link
            href="/admin/master-quality"
            className="p-4 rounded-xl bg-sky-500/[0.06] border border-sky-500/20 hover:border-[#0ea5e9] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8]">
              <span>Master Qualité</span>
              <Crown size={14} className="text-[#0ea5e9]" />
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {telemetry.mqTotal}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              {telemetry.mqPublished} en ligne · {telemetry.mqDrafts} prêts à publier
            </div>
          </Link>

          <Link
            href="/admin/seo"
            className="p-4 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.08] hover:border-[#0ea5e9] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Couverture SEO Fiches</span>
              <SearchCheck size={14} className="text-[#0ea5e9]" />
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {seoCoveragePct}%
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {telemetry.seoCoveredCount} / {telemetry.totalProducts} fiches optimisées
            </div>
          </Link>

          <Link
            href="/admin/inventory"
            className="p-4 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.08] hover:border-[#0ea5e9] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Ruptures de Stock</span>
              <AlertTriangle size={14} className={telemetry.outOfStockCount > 0 ? 'text-amber-500' : 'text-emerald-500'} />
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {telemetry.outOfStockCount}
            </div>
            <div className="text-[11px] text-slate-500">
              Références à réapprovisionner
            </div>
          </Link>

          <Link
            href="/admin/orders"
            className="p-4 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.08] hover:border-[#0ea5e9] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Commandes &amp; SAV</span>
              <ShoppingBag size={14} className="text-[#0ea5e9]" />
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {telemetry.pendingOrdersCount}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              en attente · {telemetry.openSavCount} ticket(s) SAV
            </div>
          </Link>

          <Link
            href="/admin/brands"
            className="p-4 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.08] hover:border-[#0ea5e9] transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Maisons &amp; Articles</span>
              <Globe2 size={14} className="text-[#0ea5e9]" />
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {telemetry.brandsCount}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              marques · {telemetry.publishedBlogCount} articles publiés
            </div>
          </Link>
        </div>
      </div>

      {/* Cache Revalidation & Backups Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Cache & Performance Control */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center border border-sky-500/20">
              <RefreshCw size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cache Vitrine &amp; Synchronisation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Actualisez immédiatement toutes les pages publiques après une modification
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Force le rafraîchissement des pages Accueil, Boutique, Master Qualité (FR/EN/AR), Testeurs, Originaux, Coffrets, Blog et <span className="font-mono text-[11px]">/sitemap.xml</span>.
          </p>

          {lastPurgeMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
              {lastPurgeMessage}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRevalidateStorefront}
              disabled={busyAction === 'revalidate'}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'revalidate' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              <span>Purger &amp; Actualiser la Vitrine</span>
            </button>

            <button
              type="button"
              onClick={handleResetLocalAdminUi}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-slate-300 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
            >
              <Trash2 size={13} />
              <span>Réinitialiser raccourcis locaux</span>
            </button>
          </div>
        </div>

        {/* Full Catalog & Config Backups */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center border border-sky-500/20">
              <Download size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sauvegardes &amp; Exports Complets
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Archivez votre catalogue complet et votre configuration en 1 clic
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleExportCatalogCsv}
              disabled={busyAction === 'csv'}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] hover:border-[#0ea5e9] transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileSpreadsheet size={18} className="text-[#0ea5e9] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Exporter tout le Catalogue (.CSV Excel)
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {telemetry.totalProducts} produits · SKU, marques, ml, tarifs MAD, stock &amp; score SEO
                  </div>
                </div>
              </div>
              {busyAction === 'csv' ? (
                <Loader2 size={14} className="animate-spin text-[#0ea5e9] shrink-0" />
              ) : (
                <Download size={14} className="text-slate-400 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={handleExportConfigJson}
              disabled={busyAction === 'json'}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] hover:border-[#0ea5e9] transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileJson size={18} className="text-[#0ea5e9] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Sauvegarder la Configuration Boutique (.JSON)
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Instantané sécurisé de SiteConfig &amp; CategorySeo (sans mots de passe)
                  </div>
                </div>
              </div>
              {busyAction === 'json' ? (
                <Loader2 size={14} className="animate-spin text-[#0ea5e9] shrink-0" />
              ) : (
                <Download size={14} className="text-slate-400 shrink-0" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* SEO / GEO / Search Console Launchpad */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center border border-sky-500/20">
              <ShieldCheck size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Points d&apos;Indexation SEO, GEO &amp; Search Consoles
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Vérifiez et soumettez rapidement vos fichiers d&apos;indexation sur Google &amp; Bing
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-[#0ea5e9] text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              <span>Google Search Console</span>
              <ExternalLink size={11} />
            </a>
            <a
              href="https://www.bing.com/webmasters"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-[#0ea5e9] text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              <span>Bing Webmaster</span>
              <ExternalLink size={11} />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {seoEndpoints.map((ep) => {
            const fullUrl = `${BASE_DOMAIN}${ep.path}`;
            return (
              <div
                key={ep.key}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.08]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {ep.label}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">{ep.path}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(fullUrl, ep.key)}
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 hover:text-[#0ea5e9] cursor-pointer"
                    title="Copier l'URL complète"
                  >
                    {copiedUrl === ep.key ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                  </button>
                  <a
                    href={ep.path}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 hover:text-[#0ea5e9]"
                    title="Ouvrir"
                  >
                    <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ProductivityToolkitProps {
  contactPhone?: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const WA_TEMPLATES = [
  {
    id: 'order',
    label: 'Commande Rapide',
    text: 'Salam Maison NAY Parfums, je souhaite commander un parfum avec livraison au Maroc.',
  },
  {
    id: 'master',
    label: 'Offre Master Qualité (350 MAD)',
    text: 'Salam NAY Parfums, je souhaite découvrir la collection Master Qualité à 350 MAD et recevoir des photos réelles.',
  },
  {
    id: 'photo',
    label: 'Demande Photo Flacon',
    text: 'Salam, pouvez-vous m’envoyer une photo réelle du flacon disponible en stock ?',
  },
  {
    id: 'track',
    label: 'Suivi de Commande',
    text: 'Salam Maison NAY, je souhaite suivre l’état d’avancement de ma commande.',
  },
];

export function ProductivityToolkitTab({ contactPhone, onNotify }: ProductivityToolkitProps) {
  const [waMessage, setWaMessage] = useState(WA_TEMPLATES[0].text);
  const [utmTarget, setUtmTarget] = useState('/fr/master-quality');
  const [utmSource, setUtmSource] = useState('instagram');
  const [utmCampaign, setUtmCampaign] = useState('master-quality-maroc');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cleanPhoneDigits = useMemo(() => {
    const raw = (contactPhone || '+212 663-380011').replace(/[^0-9]/g, '');
    if (raw.startsWith('0')) return `212${raw.slice(1)}`;
    return raw || '212663380011';
  }, [contactPhone]);

  const waUrl = useMemo(() => {
    return `https://wa.me/${cleanPhoneDigits}?text=${encodeURIComponent(waMessage)}`;
  }, [cleanPhoneDigits, waMessage]);

  const utmUrl = useMemo(() => {
    const slugCamp = utmCampaign.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || 'campagne';
    return `${BASE_DOMAIN}${utmTarget}?utm_source=${encodeURIComponent(utmSource)}&utm_medium=social&utm_campaign=${encodeURIComponent(slugCamp)}`;
  }, [utmTarget, utmSource, utmCampaign]);

  const copyText = (value: string, key: string, label: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    onNotify('success', `${label} copié.`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const quickCollections = [
    { label: 'Accueil Vitrine', fr: '/fr', en: '/en', ar: '/ar' },
    { label: 'Master Qualité (350 MAD)', fr: '/fr/master-quality', en: '/en/master-quality', ar: '/ar/master-quality' },
    { label: 'Testeurs de Luxe (299 MAD)', fr: '/fr/testeurs', en: '/en/testeurs', ar: '/ar/testeurs' },
    { label: 'Parfums Originaux', fr: '/fr/parfums-originaux', en: '/en/parfums-originaux', ar: '/ar/parfums-originaux' },
    { label: 'Coffrets Cadeaux', fr: '/fr/coffrets', en: '/en/coffrets', ar: '/ar/coffrets' },
    { label: 'Boutique Globale', fr: '/fr/shop', en: '/en/shop', ar: '/ar/shop' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* WhatsApp Concierge Link Builder */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center border border-sky-500/20">
              <MessageCircle size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Générateur de Liens WhatsApp Bio &amp; Pubs
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Créez des liens wa.me pré-remplis liés au +{cleanPhoneDigits}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {WA_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setWaMessage(tpl.text)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-white/[0.06] hover:bg-sky-500/12 hover:text-[#0284c7] dark:hover:text-[#38bdf8] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={waMessage}
            onChange={(e) => setWaMessage(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
          />

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">{waUrl}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => copyText(waUrl, 'wa', 'Lien WhatsApp')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-semibold cursor-pointer"
              >
                {copiedKey === 'wa' ? <Check size={12} /> : <Copy size={12} />}
                <span>Copier</span>
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 hover:text-[#0ea5e9]"
                title="Tester le lien"
              >
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>

        {/* UTM Campaign Builder */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center border border-sky-500/20">
              <Link2 size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Liens Trackés UTM (Ads &amp; Réseaux)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mesurez précisément vos ventes Meta, TikTok, Instagram et WhatsApp
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Page de destination
              </label>
              <select
                value={utmTarget}
                onChange={(e) => setUtmTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
              >
                <option value="/fr/master-quality">Master Qualité (/fr/master-quality)</option>
                <option value="/fr/testeurs">Testeurs (/fr/testeurs)</option>
                <option value="/fr/parfums-originaux">Originaux (/fr/parfums-originaux)</option>
                <option value="/fr/coffrets">Coffrets (/fr/coffrets)</option>
                <option value="/fr/shop">Boutique (/fr/shop)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Canal / Source
              </label>
              <select
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok Ads</option>
                <option value="facebook">Meta / Facebook Ads</option>
                <option value="whatsapp">WhatsApp Broadcast</option>
                <option value="snapchat">Snapchat</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Nom de la campagne
            </label>
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">{utmUrl}</span>
            <button
              type="button"
              onClick={() => copyText(utmUrl, 'utm', 'Lien UTM')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-semibold cursor-pointer shrink-0"
            >
              {copiedKey === 'utm' ? <Check size={12} /> : <Copy size={12} />}
              <span>Copier</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trilingual Storefront Quick Launcher + Admin Keyboard Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-3.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Accès Direct Vitrine (FR · EN · AR)
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {quickCollections.map((col) => (
              <div key={col.label} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-100">{col.label}</span>
                <div className="flex items-center gap-1.5">
                  {(['fr', 'en', 'ar'] as const).map((loc) => (
                    <a
                      key={loc}
                      href={col[loc]}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-[#0ea5e9] hover:text-white text-[10.5px] font-bold uppercase text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <span>{loc}</span>
                      <ArrowUpRight size={10} />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <Keyboard size={15} className="text-[#0ea5e9]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Raccourcis Clavier Back-Office
            </h3>
          </div>
          <div className="space-y-2.5 text-xs">
            {[
              { keys: 'Ctrl + K', desc: 'Ouvrir la palette de commandes globale' },
              { keys: 'Alt + F', desc: 'Rechercher un module dans la barre latérale' },
              { keys: 'Ctrl + S', desc: 'Enregistrer les paramètres immédiatement' },
              { keys: 'Échap', desc: 'Fermer les fenêtres, tiroirs et menus' },
            ].map((sc) => (
              <div
                key={sc.keys}
                className="flex items-center justify-between gap-2 py-2 border-b last:border-b-0 border-slate-100 dark:border-white/10"
              >
                <span className="text-slate-600 dark:text-slate-300">{sc.desc}</span>
                <kbd className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.07] border border-slate-200 dark:border-white/10 font-mono text-[10.5px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                  {sc.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
