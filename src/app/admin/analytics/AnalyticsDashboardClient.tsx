'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import {
  Users, Smartphone, Monitor, MapPin, Package, RefreshCw,
  Download, Calendar, Eye, Search, ExternalLink, Target,
  Share2, BarChart3, ShoppingCart, Tablet, Calculator,
  ArrowUpRight, ArrowDownRight, Clock, Coins, Activity
} from 'lucide-react';
import Link from 'next/link';
import { formatMAD } from '@/lib/products';
import VisitorsRegistrySection from './VisitorsRegistrySection';
import MarketingIntelligenceSection from './MarketingIntelligenceSection';
import ConversionFunnelSection from './ConversionFunnelSection';
import PerfumesIntelligenceSection from './PerfumesIntelligenceSection';
import { PeriodType, TabType, AnalyticsData } from './types';

// Disciplined luxury-commerce chart palette (Zero yellow/amber/pink rainbow)
const SOURCE_COLORS = [
  '#0ea5e9', '#6366f1', '#10b981', '#38bdf8', '#64748b',
  '#0284c7', '#14b8a6', '#818cf8', '#f43f5e', '#475569'
];

function DeltaBadge({ value }: { value?: number }) {
  if (value === undefined || value === null || Number.isNaN(value)) return null;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums ${
        positive
          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
          : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
      }`}
    >
      {positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
      <span>{positive ? `+${value}%` : `${value}%`}</span>
    </span>
  );
}

export default function AnalyticsDashboardClient() {
  const [period, setPeriod] = useState<PeriodType>('30d');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('visitors');
  const [visitorFilterRequest, setVisitorFilterRequest] = useState<'ALL' | 'CART' | undefined>(undefined);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Filters inside Geography & Channels tab
  const [sourceCategoryFilter, setSourceCategoryFilter] = useState<string>('ALL');
  const [citySearch, setCitySearch] = useState('');
  const [pageSearch, setPageSearch] = useState('');
  const [geoSubTab, setGeoSubTab] = useState<'cities' | 'sources' | 'devices' | 'pages' | 'stream'>('cities');

  const cacheRef = React.useRef<Map<string, { data: AnalyticsData; time: number }>>(new Map());

  const fetchAnalytics = useCallback(async (showSpinner = true, forceFresh = false) => {
    const cacheKey = `${period}:${customStartDate || ''}:${customEndDate || ''}`;

    if (!forceFresh) {
      const cached = cacheRef.current.get(cacheKey);
      if (cached) {
        setData(cached.data);
        setIsLoading(false);
        if (Date.now() - cached.time < 20000) return;
      }
    }

    if (showSpinner && !cacheRef.current.has(cacheKey)) setIsLoading(true);
    setIsRefreshing(true);
    try {
      const params = new URLSearchParams({ period });
      if (period === 'custom' && customStartDate && customEndDate) {
        params.set('startDate', customStartDate);
        params.set('endDate', customEndDate);
      }
      if (forceFresh) params.set('nocache', 'true');
      const res = await fetch(`/api/admin/analytics?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        cacheRef.current.set(cacheKey, { data: json, time: Date.now() });
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [period, customStartDate, customEndDate]);

  useEffect(() => {
    fetchAnalytics(true);
  }, [fetchAnalytics]);

  useEffect(() => {
    if (activeTab !== 'livestream' && activeTab !== 'visitors') return;
    const interval = setInterval(() => {
      fetchAnalytics(false, false);
    }, 30000);
    return () => clearInterval(interval);
  }, [activeTab, fetchAnalytics]);

  const filteredSources = useMemo(() => {
    if (!data?.trafficAnalytics?.sources) return [];
    if (sourceCategoryFilter === 'ALL') return data.trafficAnalytics.sources;
    return data.trafficAnalytics.sources.filter((s) =>
      s.category.toLowerCase().includes(sourceCategoryFilter.toLowerCase())
    );
  }, [data, sourceCategoryFilter]);

  const filteredCities = useMemo(() => {
    if (!data?.trafficAnalytics?.cities) return [];
    if (!citySearch.trim()) return data.trafficAnalytics.cities;
    const q = citySearch.toLowerCase().trim();
    return data.trafficAnalytics.cities.filter((c) => c.city.toLowerCase().includes(q));
  }, [data, citySearch]);

  const filteredPages = useMemo(() => {
    if (!data?.trafficAnalytics?.topPages) return [];
    if (!pageSearch.trim()) return data.trafficAnalytics.topPages;
    const q = pageSearch.toLowerCase().trim();
    return data.trafficAnalytics.topPages.filter(
      (p) => p.title.toLowerCase().includes(q) || p.pathname.toLowerCase().includes(q)
    );
  }, [data, pageSearch]);

  // Derived Executive Metrics
  const activeCartStats = useMemo(() => {
    const sessions = data?.trafficAnalytics?.visitorSessions || [];
    const openCarts = sessions.filter((s) => (s.hasCart || s.cartValue > 0) && !s.hasPurchased);
    const totalValue = openCarts.reduce((sum, s) => sum + (s.cartValue || 0), 0);
    const identifiedCount = openCarts.filter((s) => Boolean(s.rawCustomerPhone || s.customerPhone)).length;
    return { count: openCarts.length, totalValue, identifiedCount };
  }, [data]);

  const peakHoursSummary = useMemo(() => {
    const hm = data?.trafficAnalytics?.hourlyHeatmap || [];
    if (!hm.length) return [];
    return [...hm].sort((a, b) => (b.estViews || 0) - (a.estViews || 0)).slice(0, 3);
  }, [data]);

  // 12-bar compressed sparkline for Ledger Col 2 (2-hour blocks across 24h)
  const sparklineBars = useMemo(() => {
    const hm = data?.trafficAnalytics?.hourlyHeatmap || [];
    if (!hm.length) return Array.from({ length: 12 }, (_, i) => ({ label: `${i * 2}h`, value: 0 }));
    const buckets: Array<{ label: string; value: number }> = [];
    for (let i = 0; i < 24; i += 2) {
      const a = hm[i]?.estViews || 0;
      const b = hm[i + 1]?.estViews || 0;
      buckets.push({ label: `${i}h–${i + 2}h`, value: a + b });
    }
    return buckets;
  }, [data]);

  const formatRelativeTime = (isoString: string) => {
    if (!nowMs) {
      return new Date(isoString).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    }
    const diff = Math.floor((nowMs - new Date(isoString).getTime()) / 1000);
    if (diff < 60) return `Il y a ${Math.max(5, diff)}s`;
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
    const hours = Math.floor(diff / 3600);
    if (hours < 24) return `Il y a ${hours}h`;
    return new Date(isoString).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const handleExportCSV = () => {
    if (!data) return;
    let csv = '\uFEFF';
    csv += `RAPPORT ACQUISITION & CONVERSION - MAISON NAY PARFUMS (${data.period.label})\r\n\r\n`;
    csv += '--- INDICATEURS CLES ---\r\n';
    csv += `Chiffre d'Affaires Brut;${data.kpi.grossRevenue} MAD\r\n`;
    csv += `CA Encaisse (Livre);${data.kpi.deliveredRevenue} MAD\r\n`;
    csv += `Commandes;${data.kpi.totalOrders}\r\n`;
    csv += `Panier Moyen (AOV);${data.kpi.aov} MAD\r\n`;
    csv += `Visiteurs Uniques;${data.kpi.visitorsCount}\r\n`;
    csv += `Pages Vues;${data.kpi.pageViewsCount}\r\n`;
    csv += `Taux de Conversion;${data.kpi.conversionRate}%\r\n`;
    csv += `Taux de Livraison COD;${data.kpi.deliveryRate}%\r\n`;
    csv += `Taux de Rebond;${data.kpi.bounceRate}%\r\n\r\n`;

    csv += '--- CANAUX D ACQUISITION ---\r\n';
    csv += 'Source;Categorie;Pages Vues;Visiteurs;Part (%);Commandes;CA (MAD);Conversion (%)\r\n';
    data.trafficAnalytics.sources.forEach((s) => {
      csv += `"${s.name}";"${s.category}";${s.views};${s.visitors};${s.share}%;${s.orders};${s.revenue};${s.conversionRate}%\r\n`;
    });

    csv += '\r\n--- VILLES DU MAROC ---\r\n';
    csv += 'Ville;Pays;Visiteurs;Part (%);Commandes;CA (MAD)\r\n';
    data.trafficAnalytics.cities.forEach((c) => {
      csv += `"${c.city}";"${c.country}";${c.visitors};${c.share}%;${c.orders};${c.revenue}\r\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NAY_Analytics_${period}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportVisitorsCSV = () => {
    const list = data?.trafficAnalytics?.visitorSessions;
    if (!list || !list.length) return;
    let csv = '\uFEFF';
    csv += `SESSIONS CLIENTS - MAISON NAY PARFUMS (${data.period.label})\r\n\r\n`;
    csv += 'ID Client;Ville;Pays;Appareil;Source;Premiere Visite;Derniere Activite;En Ligne;Pages;Duree;Entree;Actuelle;Panier (MAD);Statut\r\n';
    list.forEach((v) => {
      csv += `"${v.customerName || v.ipHashShort}";"${v.city}";"${v.country}";"${v.device}";"${v.referrer}";"${v.firstSeen}";"${v.lastSeen}";${v.isOnline ? 'OUI' : 'NON'};${v.pageCount};"${v.durationFormatted}";"${v.landingPage.pathname}";"${v.currentPage.pathname}";${v.cartValue};"${v.status}"\r\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NAY_Sessions_${period}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const grossRev = data?.kpi?.grossRevenue || 0;
  const deliveredRev = data?.kpi?.deliveredRevenue || 0;
  const transitRev = data?.kpi?.inTransitRevenue || 0;
  const deliveredPctBar = grossRev > 0 ? Math.min(100, Math.round((deliveredRev / grossRev) * 100)) : 0;
  const transitPctBar = grossRev > 0 ? Math.min(100 - deliveredPctBar, Math.round((transitRev / grossRev) * 100)) : 0;
  const convRingPct = Math.min(100, Math.round(((data?.kpi?.conversionRate || 0) / 5) * 100));
  const deliveryRingPct = Math.min(100, Math.round(data?.kpi?.deliveryRate || 0));

  return (
    <div className="space-y-5 max-w-[1640px] mx-auto pb-28 font-sans text-slate-900 dark:text-slate-100">
      {/* ── 1. EDITORIAL HEADER ─────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <BarChart3 size={20} strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400">
              <span>MAISON NAY · ANALYSE &amp; CROISSANCE</span>
              <span className="opacity-40">/</span>
              <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {data?.kpi?.activeVisitorsCount ?? 0} actif{(data?.kpi?.activeVisitorsCount ?? 0) > 1 ? 's' : ''} sur nayparfum.ma
              </span>
            </div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              Acquisition &amp; Conversion
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
              Performance commerciale, parcours visiteurs, relance paniers WhatsApp et rentabilité média.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fetchAnalytics(false, true)}
            disabled={isRefreshing}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#0e131f] hover:bg-slate-50 dark:hover:bg-[#151c2c] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-[#0ea5e9]' : 'text-slate-400'} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={handleExportVisitorsCSV}
            disabled={!data?.trafficAnalytics?.visitorSessions?.length}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#0e131f] hover:bg-slate-50 dark:hover:bg-[#151c2c] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Users size={13} className="text-slate-400" />
            <span>Sessions CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={!data}
            className="h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Download size={13} />
            <span>Rapport global</span>
          </button>
        </div>
      </div>

      {/* ── 2. PERIOD SELECTOR BAR ──────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-x-auto max-w-full"
          style={{ scrollbarWidth: 'none' }}
        >
          {[
            { id: 'today', label: "Aujourd'hui" },
            { id: 'yesterday', label: 'Hier' },
            { id: '7d', label: '7 jours' },
            { id: '30d', label: '30 jours' },
            { id: 'this_month', label: 'Ce mois' },
            { id: '90d', label: '90 jours' },
            { id: 'year', label: 'Année' },
            { id: 'all', label: 'Tout' },
          ].map((p) => {
            const selected = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPeriod(p.id as PeriodType);
                  setShowDatePicker(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-[#0ea5e9] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowDatePicker((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              period === 'custom'
                ? 'bg-[#0ea5e9] text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
            }`}
          >
            <Calendar size={12.5} />
            <span>Dates</span>
          </button>
        </div>

        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Fenêtre : <strong className="text-slate-800 dark:text-slate-200">{data?.period?.label || '30 derniers jours'}</strong>
          {isLoading ? ' · Chargement...' : ''}
        </div>
      </div>

      {/* Custom Date Range Picker */}
      {showDatePicker && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-mono text-slate-500">Du</label>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a11] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-mono text-slate-500">Au</label>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a11] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>
          <button
            type="button"
            disabled={!customStartDate || !customEndDate}
            onClick={() => {
              if (customStartDate && customEndDate) {
                setPeriod('custom');
                setShowDatePicker(false);
              }
            }}
            className="h-8.5 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            Appliquer
          </button>
        </div>
      )}

      {/* ── 3. UNIFIED 4-COLUMN EXECUTIVE GROWTH LEDGER ─────────────────────── */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] shadow-2xs overflow-hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/[0.06]">
        {/* Col 1: Revenue & COD Cash Collection */}
        <div className="p-5 sm:p-6 flex flex-col justify-between border-t-[3px] border-t-[#0ea5e9]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <Coins size={13} className="text-[#0ea5e9]" />
              <span>Chiffre d&apos;affaires</span>
            </span>
            <DeltaBadge value={data?.kpi?.deltas?.revenue} />
          </div>

          <div className="my-3.5 space-y-2.5">
            <div className="text-2xl sm:text-[26px] font-extrabold font-mono tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
              {data ? formatMAD(data.kpi.grossRevenue) : '—'}
            </div>
            {/* COD Stacked Collection Bar (Encaissé / En transit / Reste) */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden flex">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${deliveredPctBar}%` }}
                title={`Encaissé : ${formatMAD(deliveredRev)}`}
              />
              <div
                className="h-full bg-[#0ea5e9] transition-all duration-500"
                style={{ width: `${transitPctBar}%` }}
                title={`En transit : ${formatMAD(transitRev)}`}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Encaissé COD</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {data ? formatMAD(data.kpi.deliveredRevenue) : '—'} ({data?.kpi?.deliveryRate ?? 0}%)
            </span>
          </div>
        </div>

        {/* Col 2: Audience & 24h Traffic Micro-Sparkline */}
        <div
          onClick={() => {
            setActiveTab('geography');
            setGeoSubTab('stream');
          }}
          className="p-5 sm:p-6 flex flex-col justify-between cursor-pointer hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <Users size={13} className="text-slate-500 dark:text-slate-300" />
              <span>Audience &amp; Trafic</span>
            </span>
            <DeltaBadge value={data?.kpi?.deltas?.visitors} />
          </div>

          <div className="my-3.5 flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-[26px] font-extrabold font-mono tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                  {data?.kpi?.visitorsCount?.toLocaleString() ?? '—'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
                {data?.kpi?.pageViewsCount?.toLocaleString() ?? 0} vues · {data?.kpi?.pagesPerVisitor ?? 0} p./visite
              </div>
            </div>

            {/* 24h Traffic Micro-Sparkline */}
            <div className="flex items-end gap-1 h-11 w-28 shrink-0 px-1.5 py-1 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07]">
              {sparklineBars.map((bar, idx) => {
                const maxVal = Math.max(...sparklineBars.map((x) => x.value), 1);
                const pct = bar.value > 0 ? Math.max(20, Math.round((bar.value / maxVal) * 100)) : 12;
                return (
                  <div
                    key={idx}
                    title={`${bar.label} : ${bar.value} actions`}
                    className="flex-1 h-full flex items-end"
                  >
                    <div
                      className="w-full rounded-xs bg-[#0ea5e9]"
                      style={{ height: `${pct}%`, opacity: bar.value === maxVal ? 1 : 0.45 }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Durée moy. / Rebond</span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {data?.kpi?.avgDuration ?? '—'} · {data?.kpi?.bounceRate ?? 0}%
            </span>
          </div>
        </div>

        {/* Col 3: Conversion & Orders — Dual-Arc SVG Cockpit */}
        <div
          onClick={() => setActiveTab('funnel')}
          className="p-5 sm:p-6 flex flex-col justify-between cursor-pointer hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <Target size={13} className="text-emerald-500" />
              <span>Conversion &amp; Ventes</span>
            </span>
            <DeltaBadge value={data?.kpi?.deltas?.orders} />
          </div>

          <div className="my-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-[26px] font-extrabold font-mono tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                  {data?.kpi?.conversionRate ?? 0}%
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
                <strong className="text-slate-900 dark:text-white">{data?.kpi?.totalOrders ?? 0}</strong> commandes · {data?.kpi?.totalBottlesSold ?? 0} flacons
              </div>
            </div>

            {/* Dual-Arc SVG Ring: Outer = Delivery Rate, Inner = Conversion vs 5% benchmark */}
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-14 h-14 -rotate-90">
                <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" strokeWidth="4.5" className="text-slate-200 dark:text-white/[0.08]" />
                <circle
                  cx="32" cy="32" r="26" fill="none" stroke="#10b981" strokeWidth="4.5" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={2 * Math.PI * 26 * (1 - deliveryRingPct / 100)}
                />
                <circle cx="32" cy="32" r="18.5" fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-200 dark:text-white/[0.08]" />
                <circle
                  cx="32" cy="32" r="18.5" fill="none" stroke="#0ea5e9" strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 18.5}
                  strokeDashoffset={2 * Math.PI * 18.5 * (1 - convRingPct / 100)}
                />
              </svg>
              <span className="absolute text-[9px] font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                {deliveryRingPct}%
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Panier moyen (AOV)</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {data ? formatMAD(data.kpi.aov) : '—'}
            </span>
          </div>
        </div>

        {/* Col 4: Recoverable Cart Revenue (Actionable Trigger) */}
        <div
          onClick={() => {
            setActiveTab('visitors');
            setVisitorFilterRequest('CART');
          }}
          className="p-5 sm:p-6 flex flex-col justify-between cursor-pointer hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <ShoppingCart size={13} className="text-[#0ea5e9]" />
              <span>Revenu récupérable</span>
            </span>
            <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
              {activeCartStats.count} panier{activeCartStats.count > 1 ? 's' : ''}
            </span>
          </div>

          <div className="my-3.5">
            <div className="text-2xl sm:text-[26px] font-extrabold font-mono tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
              {formatMAD(activeCartStats.totalValue)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              {activeCartStats.identifiedCount > 0
                ? `${activeCartStats.identifiedCount} joignable(s) sur WhatsApp`
                : 'Paniers ouverts sur la période'}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Relance WhatsApp</span>
            <span className="font-semibold text-[#0284c7] dark:text-[#38bdf8]">Ouvrir la file →</span>
          </div>
        </div>
      </div>

      {/* ── 4. WORKSTATION NAVIGATION TABS (Zero AI clichés) ────────────────── */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-x-auto max-w-full text-xs"
        style={{ scrollbarWidth: 'none' }}
      >
        {[
          {
            id: 'visitors',
            label: 'Sessions & Relances',
            icon: Users,
            count: data?.trafficAnalytics?.visitorSessions?.length,
          },
          {
            id: 'funnel',
            label: 'Entonnoir & Uplift',
            icon: Target,
            badge: data?.kpi ? `${data.kpi.conversionRate}%` : undefined,
          },
          {
            id: 'perfumes',
            label: 'Parfums & Stocks',
            icon: Package,
            count: data?.perfumeAnalytics?.bestSellers?.length,
          },
          {
            id: 'geography',
            label: 'Villes & Canaux',
            icon: MapPin,
            count: data?.trafficAnalytics?.cities?.length,
          },
          {
            id: 'marketing_ai',
            label: 'ROAS, COD & UTM',
            icon: Calculator,
          },
        ].map((tab) => {
          const isActive =
            activeTab === tab.id ||
            (tab.id === 'geography' &&
              (activeTab === 'sources' || activeTab === 'devices' || activeTab === 'pages' || activeTab === 'livestream'));
          const IconComponent = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as TabType);
                if (tab.id !== 'visitors') setVisitorFilterRequest(undefined);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#0ea5e9] text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              <IconComponent size={13.5} />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {tab.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: SESSIONS & CART RECOVERY ─────────────────────────────────── */}
      {activeTab === 'visitors' && (
        <VisitorsRegistrySection
          visitors={data?.trafficAnalytics?.visitorSessions || []}
          isRefreshing={isRefreshing}
          onRefresh={() => fetchAnalytics(false, true)}
          periodLabel={data?.period?.label || '30 derniers jours'}
          initialStatusFilter={visitorFilterRequest}
        />
      )}

      {/* ── TAB 2: CONVERSION FUNNEL & UPLIFT ───────────────────────────────── */}
      {activeTab === 'funnel' && (
        <ConversionFunnelSection
          funnel={data?.funnel}
          grossRevenue={data?.kpi?.grossRevenue || 0}
          aov={data?.kpi?.aov || 430}
          visitorsCount={data?.kpi?.visitorsCount || 0}
          conversionRate={data?.kpi?.conversionRate || 0}
        />
      )}

      {/* ── TAB 3: PERFUMES MERCHANDISING ───────────────────────────────────── */}
      {activeTab === 'perfumes' && (
        <PerfumesIntelligenceSection perfumes={data?.perfumeAnalytics} />
      )}

      {/* ── TAB 5: COD ROAS SIMULATOR & UTM BUILDER ─────────────────────────── */}
      {activeTab === 'marketing_ai' && (
        <MarketingIntelligenceSection
          insights={data?.marketingInsights || []}
          aov={data?.kpi?.aov || 0}
          conversionRate={data?.kpi?.conversionRate || 0}
          deliveryRate={data?.kpi?.deliveryRate || 82}
          activeCartsValue={activeCartStats.totalValue}
          marketingFinancials={data?.marketingFinancials}
        />
      )}

      {/* ── TAB 4: GEOGRAPHY, CHANNELS, PAGES, DEVICES & SCHEDULE ───────────── */}
      {(activeTab === 'geography' || activeTab === 'sources' || activeTab === 'devices' || activeTab === 'pages' || activeTab === 'livestream') && (
        <div className="space-y-5">
          {/* Sub-navigation */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] overflow-x-auto max-w-full"
            style={{ scrollbarWidth: 'none' }}
          >
            {[
              { id: 'cities', label: 'Villes du Maroc', icon: MapPin },
              { id: 'sources', label: 'Canaux d’acquisition', icon: Share2 },
              { id: 'pages', label: 'Pages & fiches', icon: Eye },
              { id: 'devices', label: 'Appareils', icon: Smartphone },
              { id: 'stream', label: 'Activité & Horaires', icon: Clock },
            ].map((sub) => {
              const SubIcon = sub.icon;
              const isSelected =
                (geoSubTab === sub.id && activeTab === 'geography') ||
                (sub.id === 'sources' && activeTab === 'sources') ||
                (sub.id === 'devices' && activeTab === 'devices') ||
                (sub.id === 'pages' && activeTab === 'pages') ||
                (sub.id === 'stream' && activeTab === 'livestream');
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setGeoSubTab(sub.id as any);
                    setActiveTab('geography');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <SubIcon size={12.5} />
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>

          {/* SUBVIEW A: VILLES DU MAROC (With RPV & Geo-Targeting Value) */}
          {geoSubTab === 'cities' && activeTab === 'geography' && (
            <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Performance par ville (Ciblage géographique Maroc)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Identifiez les villes les plus rentables (CA/visiteur) pour concentrer vos budgets publicitaires.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filtrer une ville..."
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    className="w-full h-8.5 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a11] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredCities.map((c, idx) => {
                  const rpv = c.visitors > 0 ? Math.round(c.revenue / c.visitors) : 0;
                  const cityConv = c.visitors > 0 ? Number(((c.orders / c.visitors) * 100).toFixed(1)) : 0;
                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#070a11] hover:border-sky-400/40 transition-colors space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {c.city}
                        </span>
                        <span className="font-mono font-bold text-xs text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                          {c.share}%
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[10.5px] font-mono">
                        <div>
                          <div className="text-slate-400">Visiteurs</div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{c.visitors.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Commandes</div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{c.orders} ({cityConv}%)</div>
                        </div>
                        <div className="text-right">
                          <div className="text-slate-400">CA / RPV</div>
                          <div className="font-semibold text-emerald-600 dark:text-emerald-400">{formatMAD(c.revenue)}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 bg-slate-200/80 dark:bg-white/[0.07] h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0ea5e9] rounded-full"
                            style={{ width: `${Math.min(100, Math.max(4, c.share * 2.5))}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {rpv} MAD/vis.
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUBVIEW B: SOURCES D'ACQUISITION */}
          {((geoSubTab === 'sources' && activeTab === 'geography') || activeTab === 'sources') && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] p-5 space-y-4">
                  <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      Répartition par canal
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Part des pages vues par source d&apos;entrée
                    </p>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data?.trafficAnalytics?.sources || []}
                          dataKey="views"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={86}
                          paddingAngle={2}
                        >
                          {data?.trafficAnalytics?.sources?.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={SOURCE_COLORS[index % SOURCE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: '#0b0f18', color: '#fff', fontSize: '11px' }}
                          formatter={(val: any, name: any) => [`${val} vues`, name]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06] text-[11px] font-mono">
                    {data?.trafficAnalytics?.sources?.slice(0, 6).map((s, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }} />
                        <span className="text-slate-700 dark:text-slate-300 truncate">{s.name}</span>
                        <span className="text-slate-400 ml-auto">{s.share}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] p-5 space-y-4">
                  <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      Volume &amp; chiffre d&apos;affaires par source
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Comparaison trafic vs revenus générés
                    </p>
                  </div>
                  <div className="space-y-3">
                    {data?.trafficAnalytics?.sources?.slice(0, 7).map((s, idx) => {
                      const maxViews = data?.trafficAnalytics?.sources[0]?.views || 1;
                      const pct = Math.max(4, Math.round((s.views / maxViews) * 100));
                      return (
                        <div key={idx} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }} />
                              {s.name}
                            </span>
                            <div className="flex items-center gap-4 font-mono tabular-nums">
                              <span className="text-[11px] text-slate-400">{s.views.toLocaleString()} vues ({s.share}%)</span>
                              <span className="font-bold text-slate-900 dark:text-white">{formatMAD(s.revenue)}</span>
                            </div>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Attribution Matrix */}
              <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/[0.06] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Attribution par canal
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Qualité du trafic, revenu par visiteur (RPV) et taux de conversion par origine.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#070a11] p-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-xs">
                    {[
                      { id: 'ALL', label: 'Toutes' },
                      { id: 'Moteur', label: 'Moteurs' },
                      { id: 'Meta', label: 'Meta' },
                      { id: 'Direct', label: 'Direct' },
                      { id: 'Messagerie', label: 'WhatsApp' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSourceCategoryFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          sourceCategoryFilter === f.id
                            ? 'bg-[#0ea5e9] text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-3">Catégorie</th>
                        <th className="py-3 px-3 text-center">Vues</th>
                        <th className="py-3 px-3 text-center">Visiteurs</th>
                        <th className="py-3 px-3 text-center">Commandes</th>
                        <th className="py-3 px-3 text-right">CA généré</th>
                        <th className="py-3 px-3 text-right">RPV</th>
                        <th className="py-3 px-4 text-center">Conversion</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] text-slate-700 dark:text-slate-300 font-mono">
                      {filteredSources.map((s, index) => {
                        const rpv = s.visitors > 0 ? Math.round(s.revenue / s.visitors) : 0;
                        return (
                          <tr key={index} className="hover:bg-sky-500/[0.03] dark:hover:bg-white/[0.025] transition-colors">
                            <td className="py-3 px-4 font-sans font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: SOURCE_COLORS[index % SOURCE_COLORS.length] }} />
                              <span>{s.name}</span>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-sans bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300">
                                {s.category}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center font-semibold text-slate-900 dark:text-white tabular-nums">{s.views.toLocaleString()}</td>
                            <td className="py-3 px-3 text-center text-slate-400 tabular-nums">{s.visitors.toLocaleString()}</td>
                            <td className="py-3 px-3 text-center font-semibold text-slate-900 dark:text-white tabular-nums">{s.orders}</td>
                            <td className="py-3 px-3 text-right font-semibold text-slate-900 dark:text-white tabular-nums">{formatMAD(s.revenue)}</td>
                            <td className="py-3 px-3 text-right text-slate-500 dark:text-slate-400 tabular-nums">{rpv} MAD</td>
                            <td className="py-3 px-4 text-center">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                {s.conversionRate}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBVIEW C: APPAREILS */}
          {((geoSubTab === 'devices' && activeTab === 'geography') || activeTab === 'devices') && (
            <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] p-5 sm:p-6 space-y-4">
              <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Répartition par type d&apos;appareil
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Parts de navigation Mobile, Desktop et Tablette enregistrées sur la période.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data?.trafficAnalytics?.devices?.map((dev, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                        {dev.name.toLowerCase().includes('mob') ? (
                          <Smartphone size={15} className="text-[#0ea5e9]" />
                        ) : dev.name.toLowerCase().includes('desk') ? (
                          <Monitor size={15} className="text-[#0ea5e9]" />
                        ) : (
                          <Tablet size={15} className="text-[#0ea5e9]" />
                        )}
                        {dev.name}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                        {dev.share}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200/70 dark:bg-white/[0.07] h-1.5 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0ea5e9] rounded-full" style={{ width: `${Math.max(4, dev.share)}%` }} />
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {dev.views.toLocaleString()} pages vues
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUBVIEW D: PAGES & FICHES */}
          {((geoSubTab === 'pages' && activeTab === 'geography') || activeTab === 'pages') && (
            <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/[0.06] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pages &amp; fiches parfums les plus consultées
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Volume de vues par URL sur nayparfum.ma
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Rechercher une page..."
                    value={pageSearch}
                    onChange={(e) => setPageSearch(e.target.value)}
                    className="w-full h-8.5 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a11] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-3">Page</th>
                      <th className="py-3 px-3">URL</th>
                      <th className="py-3 px-3">Catégorie</th>
                      <th className="py-3 px-3 text-center">Vues</th>
                      <th className="py-3 px-3 text-center">Part</th>
                      <th className="py-3 px-4 text-right">Lien</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] text-slate-700 dark:text-slate-300 font-mono">
                    {filteredPages.map((p, index) => (
                      <tr key={index} className="hover:bg-sky-500/[0.03] dark:hover:bg-white/[0.025] transition-colors">
                        <td className="py-2.5 px-4 text-slate-400">{String(index + 1).padStart(2, '0')}</td>
                        <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 dark:text-white max-w-[260px] truncate">{p.title}</td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-400 max-w-[210px] truncate" title={p.pathname}>{p.pathname}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-sans bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300">{p.category}</span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-slate-900 dark:text-white tabular-nums">{p.views.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-center tabular-nums">{p.share}%</td>
                        <td className="py-2.5 px-4 text-right">
                          <Link href={p.pathname} target="_blank" className="inline-flex items-center gap-1 text-[11px] text-[#0284c7] dark:text-[#38bdf8] hover:underline">
                            <span>Ouvrir</span>
                            <ExternalLink size={10} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBVIEW E: ACTIVITÉ & CRÉNEAUX DE DIFFUSION */}
          {((geoSubTab === 'stream' && activeTab === 'geography') || activeTab === 'livestream') && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Recent Activity Stream */}
              <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] p-5 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      Journal récent des visites
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      40 dernières pages consultées sur la boutique
                    </p>
                  </div>
                  <span className="text-[10.5px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                    <Activity size={12} />
                    Synchronisé
                  </span>
                </div>

                <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
                  {data?.trafficAnalytics?.liveStream?.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#070a11] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-white/[0.08] text-slate-500 flex items-center justify-center shrink-0">
                          {ev.device === 'Mobile' ? <Smartphone size={13} /> : <Monitor size={13} />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{ev.title}</div>
                          <div className="text-[10.5px] text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5 font-mono">
                            <span>{ev.city}</span>
                            <span>·</span>
                            <span>{ev.referrer}</span>
                            <span>·</span>
                            <span className="truncate max-w-[180px]">{ev.pathname}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono text-[10.5px] text-slate-400">
                        {formatRelativeTime(ev.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Peak Traffic Hours & Ad Scheduling Guide */}
              <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] p-5 space-y-4">
                <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    Affluence par heure (0h–23h)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Meilleurs créneaux pour programmer vos boosts et messages WhatsApp
                  </p>
                </div>

                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.trafficAnalytics?.hourlyHeatmap || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.12)" />
                      <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }} />
                      <Tooltip
                        contentStyle={{ borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: '#0b0f18', color: '#fff', fontSize: '11px' }}
                        formatter={(val: any) => [`${val} actions`, 'Affluence']}
                      />
                      <Bar dataKey="estViews" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                  <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
                    Top 3 créneaux d&apos;audience réels
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {peakHoursSummary.length > 0 ? (
                      peakHoursSummary.map((h) => (
                        <span
                          key={h.hour}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/25 font-mono text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8]"
                        >
                          {h.hour} ({h.estViews} act.)
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">Données horaires en cours de collecte.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
