'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  Hash,
  LayoutGrid,
  LayoutList,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import BrandStudioDrawer, { BrandRecord } from '@/components/admin/BrandStudioDrawer';
import { CrownAnimIcon } from '@/components/admin/AnimatedIcons';

type FilterTab = 'ALL' | 'ACTIVE' | 'EMPTY' | 'NO_LOGO' | 'NO_STORY';
type SortOption = 'PRODUCTS_DESC' | 'NAME_ASC' | 'VALUE_DESC' | 'NEWEST';
type ViewMode = 'grid' | 'table';

const formatMAD = (value: number) =>
  new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 0 }).format(Math.round(value));

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters, View & Sort
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('PRODUCTS_DESC');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BrandRecord | null>(null);

  // Micro interactions
  const [copiedSlugId, setCopiedSlugId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'emerald' | 'sky' | 'rose' } | null>(
    null
  );
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (text: string, tone: 'emerald' | 'sky' | 'rose' = 'emerald') => {
    setToast({ text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3800);
  };

  const fetchBrands = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/brands');
      const data = await res.json();
      setBrands(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      showToast('Impossible de charger les marques.', 'rose');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  // Keyboard shortcuts: `/` focuses search, `N` opens New Brand drawer instantaneously
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isTyping || isDrawerOpen) return;
      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setEditingBrand(null);
        setIsDrawerOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen]);

  // Executive Telemetry Metrics
  const telemetry = useMemo(() => {
    const totalBrands = brands.length;
    let activeBrands = 0;
    let emptyBrands = 0;
    let missingLogo = 0;
    let missingStory = 0;
    let completeBrands = 0;

    let totalProducts = 0;
    let totalTesters = 0;
    let totalMaster = 0;
    let totalOriginals = 0;
    let totalUnits = 0;
    let totalInventoryValue = 0;

    for (const b of brands) {
      const prodCount = b.stats?.productCount || 0;
      const hasLogo = Boolean(b.image && b.image.trim());
      const hasStory = Boolean(b.description && b.description.trim().length >= 25);

      if (prodCount > 0) activeBrands++;
      else emptyBrands++;
      if (!hasLogo) missingLogo++;
      if (!hasStory) missingStory++;
      if (hasLogo && hasStory) completeBrands++;

      totalProducts += prodCount;
      totalTesters += b.stats?.testerCount || 0;
      totalMaster += b.stats?.masterQualityCount || 0;
      totalOriginals += b.stats?.originalCount || 0;
      totalUnits += b.stats?.totalUnits || 0;
      totalInventoryValue += b.stats?.inventoryValue || 0;
    }

    const topBrands = [...brands]
      .filter((b) => (b.stats?.productCount || 0) > 0)
      .sort((a, b) => (b.stats?.productCount || 0) - (a.stats?.productCount || 0))
      .slice(0, 5);

    const completenessPct = totalBrands > 0 ? Math.round((completeBrands / totalBrands) * 100) : 100;

    return {
      totalBrands,
      activeBrands,
      emptyBrands,
      missingLogo,
      missingStory,
      completenessPct,
      totalProducts,
      totalTesters,
      totalMaster,
      totalOriginals,
      totalUnits,
      totalInventoryValue,
      topBrands,
    };
  }, [brands]);

  // Available starting letters for A-Z quick jump rail
  const availableLetters = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of brands) {
      const first = (b.name || '')
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .charAt(0)
        .toUpperCase();
      const key = /[A-Z]/.test(first) ? first : '#';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [brands]);

  const filteredBrands = useMemo(() => {
    const q = search.trim().toLowerCase();

    return brands
      .filter((b) => {
        if (q) {
          const hay = `${b.name} ${b.label || ''} ${b.slug} ${b.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        const prodCount = b.stats?.productCount || 0;
        const hasLogo = Boolean(b.image && b.image.trim());
        const hasStory = Boolean(b.description && b.description.trim().length >= 25);

        if (activeTab === 'ACTIVE' && prodCount === 0) return false;
        if (activeTab === 'EMPTY' && prodCount > 0) return false;
        if (activeTab === 'NO_LOGO' && hasLogo) return false;
        if (activeTab === 'NO_STORY' && hasStory) return false;

        if (selectedLetter !== 'ALL') {
          const first = (b.name || '')
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .charAt(0)
            .toUpperCase();
          const key = /[A-Z]/.test(first) ? first : '#';
          if (key !== selectedLetter) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'PRODUCTS_DESC') {
          const diff = (b.stats?.productCount || 0) - (a.stats?.productCount || 0);
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
        }
        if (sortBy === 'VALUE_DESC') {
          const diff = (b.stats?.inventoryValue || 0) - (a.stats?.inventoryValue || 0);
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
        }
        if (sortBy === 'NEWEST') {
          return (
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          );
        }
        return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
      });
  }, [brands, search, activeTab, selectedLetter, sortBy]);

  const openAddDrawer = () => {
    setEditingBrand(null);
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (brand: BrandRecord) => {
    setEditingBrand(brand);
    setIsDrawerOpen(true);
  };

  const handleDelete = async (brand: BrandRecord) => {
    const linked = brand.stats?.productCount || 0;
    if (linked > 0) {
      showToast(
        `Suppression bloquée : ${linked} parfum${linked > 1 ? 's' : ''} associé${linked > 1 ? 's' : ''} à ${brand.name}.`,
        'rose'
      );
      return;
    }
    if (!confirm(`Supprimer définitivement la maison « ${brand.name} » ?`)) return;

    try {
      const res = await fetch(`/api/admin/brands/${brand.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || data.error) {
        showToast(data.error || 'Erreur lors de la suppression.', 'rose');
      } else {
        showToast(`Maison « ${brand.name} » supprimée.`, 'sky');
        fetchBrands();
      }
    } catch (error) {
      console.error(error);
      showToast('Erreur réseau lors de la suppression.', 'rose');
    }
  };

  const handleCopySlug = (brand: BrandRecord) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(`https://nayparfums.ma/fr/brands/${brand.slug}`).catch(() => {});
      setCopiedSlugId(brand.id);
      showToast(`Lien vitrine copié : /fr/brands/${brand.slug}`, 'sky');
      setTimeout(() => setCopiedSlugId((prev) => (prev === brand.id ? null : prev)), 1800);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Nom',
      'Label',
      'Slug',
      'URL Vitrine',
      'Total Parfums',
      'Testeurs',
      'Master Qualité',
      'Originaux',
      'Unités Stock',
      'Valeur Stock (MAD)',
      'Logo',
    ];
    const rows = filteredBrands.map((b) =>
      [
        `"${String(b.name || '').replace(/"/g, '""')}"`,
        `"${String(b.label || '').replace(/"/g, '""')}"`,
        b.slug,
        `https://nayparfums.ma/fr/brands/${b.slug}`,
        b.stats?.productCount || 0,
        b.stats?.testerCount || 0,
        b.stats?.masterQualityCount || 0,
        b.stats?.originalCount || 0,
        b.stats?.totalUnits || 0,
        b.stats?.inventoryValue || 0,
        b.image ? 'Oui' : 'Non',
      ].join(';')
    );
    const content = '\uFEFF' + [header.join(';'), ...rows].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maisons-nay-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Export CSV généré (${filteredBrands.length} maisons).`, 'sky');
  };

  const resetFilters = () => {
    setSearch('');
    setActiveTab('ALL');
    setSelectedLetter('ALL');
  };

  const hasActiveFilters = Boolean(search.trim() || activeTab !== 'ALL' || selectedLetter !== 'ALL');
  const maxTopBrandCount = telemetry.topBrands[0]?.stats?.productCount || 1;

  return (
    <div className="max-w-[1640px] mx-auto space-y-5 pb-24 text-slate-900 dark:text-slate-100">
      {/* Portaled Live Toast (always pinned to viewport, zero scroll required) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                className="fixed top-20 right-5 z-[150] max-w-md"
              >
                <div
                  className={`px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold ${
                    toast.tone === 'emerald'
                      ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                      : toast.tone === 'rose'
                      ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                      : 'bg-[#0b1322]/95 border-sky-400/40 text-sky-200'
                  }`}
                >
                  {toast.tone === 'rose' ? (
                    <AlertCircle size={15} className="shrink-0" />
                  ) : (
                    <CheckCircle2 size={15} className="shrink-0" />
                  )}
                  <span>{toast.text}</span>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* 1. STUDIO HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 mb-1">
            <span>NAY PARFUMS · MAISONS &amp; PARTENAIRES</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10.5px] normal-case tracking-normal font-semibold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {telemetry.totalBrands} maisons référencées
            </span>
          </div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-950 dark:text-white">
            Maisons &amp; Marques
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Pilotez l&apos;identité visuelle, la couverture catalogue et la valeur stock de vos maisons de parfumerie.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#0e131f] border border-slate-200/90 dark:border-white/[0.09] text-slate-700 dark:text-slate-200 hover:border-[#0ea5e9] hover:text-[#0284c7] dark:hover:text-[#38bdf8] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download size={13.5} />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={fetchBrands}
            disabled={isLoading}
            className="h-9 w-9 rounded-xl bg-white dark:bg-[#0e131f] border border-slate-200/90 dark:border-white/[0.09] text-slate-600 dark:text-slate-300 hover:border-[#0ea5e9] hover:text-[#0284c7] dark:hover:text-[#38bdf8] flex items-center justify-center transition-colors cursor-pointer"
            title="Actualiser"
            aria-label="Actualiser"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={openAddDrawer}
            className="group h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold shadow-[0_6px_18px_-4px_rgba(14,165,233,0.45)] inline-flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Nouvelle marque</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-semibold">
              N
            </kbd>
          </button>
        </div>
      </div>

      {/* 2. 4-COLUMN SEGMENTED EXECUTIVE TELEMETRY RIBBON */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/85 dark:border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-slate-200/75 dark:divide-white/[0.06] overflow-hidden shadow-2xs">
        {/* Metric 1: Portfolio */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              Portefeuille Maisons
            </span>
            <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] text-[10.5px] font-bold tabular-nums">
              {telemetry.completenessPct}% fiches complètes
            </span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white tabular-nums">
              {telemetry.totalBrands}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {telemetry.activeBrands}
              </strong>{' '}
              actives · {telemetry.emptyBrands} sans parfum
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0ea5e9] transition-all duration-500"
              style={{
                width: `${
                  telemetry.totalBrands > 0
                    ? Math.round((telemetry.activeBrands / telemetry.totalBrands) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        {/* Metric 2: Catalog Coverage */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              Couverture Catalogue
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {telemetry.totalUnits} flacons en stock
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white tabular-nums">
              {telemetry.totalProducts}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">références liées</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] font-semibold tabular-nums">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20">
              {telemetry.totalTesters} Testeurs
            </span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
              {telemetry.totalMaster} Master
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              {telemetry.totalOriginals} Originaux
            </span>
          </div>
        </div>

        {/* Metric 3: Inventory Value + Top 5 Bars */}
        <div className="p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              Valeur Stock &amp; Top 5
            </span>
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatMAD(telemetry.totalInventoryValue)} MAD
            </span>
          </div>
          <div className="flex items-end gap-2 h-[44px] pt-1">
            {telemetry.topBrands.map((tb) => {
              const cnt = tb.stats?.productCount || 0;
              const pct = Math.max(22, Math.round((cnt / maxTopBrandCount) * 100));
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => {
                    setSearch(tb.name);
                    setActiveTab('ALL');
                    setSelectedLetter('ALL');
                  }}
                  title={`${tb.name} · ${cnt} parfums · ${formatMAD(tb.stats?.inventoryValue || 0)} MAD`}
                  className="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
                >
                  <div className="w-full h-7 flex items-end">
                    <div
                      className="w-full rounded-t-md bg-sky-500/25 dark:bg-sky-400/25 group-hover:bg-[#0ea5e9] transition-colors"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 group-hover:text-[#0ea5e9] truncate max-w-full">
                    {tb.name.slice(0, 4).toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Metric 4: Clickable Health Quality Actions */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              Qualité &amp; À Compléter
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
              >
                Réinitialiser
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab((t) => (t === 'NO_LOGO' ? 'ALL' : 'NO_LOGO'))}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                activeTab === 'NO_LOGO'
                  ? 'bg-sky-500/15 border-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8]'
                  : 'bg-slate-50/80 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] hover:border-sky-400/40'
              }`}
            >
              <div className="text-sm font-bold tabular-nums">{telemetry.missingLogo}</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Sans logo</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab((t) => (t === 'NO_STORY' ? 'ALL' : 'NO_STORY'))}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                activeTab === 'NO_STORY'
                  ? 'bg-sky-500/15 border-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8]'
                  : 'bg-slate-50/80 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] hover:border-sky-400/40'
              }`}
            >
              <div className="text-sm font-bold tabular-nums">{telemetry.missingStory}</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Sans bio</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab((t) => (t === 'EMPTY' ? 'ALL' : 'EMPTY'))}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                activeTab === 'EMPTY'
                  ? 'bg-sky-500/15 border-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8]'
                  : 'bg-slate-50/80 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] hover:border-sky-400/40'
              }`}
            >
              <div className="text-sm font-bold tabular-nums">{telemetry.emptyBrands}</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">0 parfum</div>
            </button>
          </div>
        </div>
      </div>

      {/* 3. INTEGRATED FILTER, SORT, VIEW & A-Z BAR */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/85 dark:border-white/[0.08] p-3.5 space-y-3 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search
              size={14.5}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une maison par nom, slug ou histoire... (touche /)"
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-slate-50/90 dark:bg-[#070a12] border border-slate-200/85 dark:border-white/[0.08] focus:border-[#0ea5e9] focus:outline-none text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label="Effacer la recherche"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'ALL', label: 'Toutes', count: telemetry.totalBrands },
                { id: 'ACTIVE', label: 'Actives', count: telemetry.activeBrands },
                { id: 'EMPTY', label: '0 parfum', count: telemetry.emptyBrands },
                { id: 'NO_LOGO', label: 'Sans logo', count: telemetry.missingLogo },
              ] as Array<{ id: FilterTab; label: string; count: number }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-8 px-3 rounded-xl text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#0ea5e9] text-white border-[#0ea5e9] shadow-xs'
                      : 'bg-slate-50/80 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/20'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort + View Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 px-2.5 rounded-xl bg-slate-50/90 dark:bg-[#070a12] border border-slate-200/85 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer"
            >
              <option value="PRODUCTS_DESC">Plus de parfums</option>
              <option value="NAME_ASC">Nom A → Z</option>
              <option value="VALUE_DESC">Valeur stock ↓</option>
              <option value="NEWEST">Plus récentes</option>
            </select>

            <div className="inline-flex p-0.5 rounded-xl bg-slate-100/90 dark:bg-[#070a12] border border-slate-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`h-7 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-white/12 text-slate-950 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Vue Galerie Maisons"
              >
                <LayoutGrid size={13} />
                <span className="hidden sm:inline">Galerie</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`h-7 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-white/12 text-slate-950 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Vue Tableau"
              >
                <LayoutList size={13} />
                <span className="hidden sm:inline">Tableau</span>
              </button>
            </div>
          </div>
        </div>

        {/* A–Z Quick Jump Rail */}
        {availableLetters.length > 3 && (
          <div className="flex items-center gap-1 pt-2 border-t border-slate-100 dark:border-white/[0.06] overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedLetter('ALL')}
              className={`h-6 px-2.5 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                selectedLetter === 'ALL'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              A–Z
            </button>
            {availableLetters.map(([letter, count]) => {
              const active = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setSelectedLetter(active ? 'ALL' : letter)}
                  title={`${count} maison${count > 1 ? 's' : ''} commençant par ${letter}`}
                  className={`h-6 min-w-[26px] px-1.5 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0ea5e9] text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
            <span className="ml-auto text-[11px] font-semibold text-slate-400 dark:text-slate-500 pl-3 shrink-0 tabular-nums">
              {filteredBrands.length} / {brands.length}
            </span>
          </div>
        )}
      </div>

      {/* 4. CONTENT AREA: GALLERY CARDS OR COMPACT TABLE */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/[0.07] p-5 animate-pulse space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-200/70 dark:bg-white/[0.06]" />
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200/70 dark:bg-white/[0.06]" />
                  <div className="h-2.5 w-1/3 rounded bg-slate-200/70 dark:bg-white/[0.06]" />
                </div>
              </div>
              <div className="h-10 rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
              <div className="h-8 rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
            </div>
          ))}
        </div>
      ) : filteredBrands.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/85 dark:border-white/[0.08] py-16 px-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center mx-auto">
            <CrownAnimIcon size={22} active />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Aucune maison ne correspond à ce filtre
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Essayez un autre mot-clé, réinitialisez vos filtres ou ajoutez directement cette nouvelle maison.
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-4 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                Tout afficher
              </button>
            )}
            <button
              type="button"
              onClick={openAddDrawer}
              className="h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>Nouvelle marque</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* ── GALERIE MAISONS (LUXURY ATELIER CARDS) ── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredBrands.map((b) => {
            const st = b.stats;
            const prodCount = st?.productCount || 0;
            const hasLogo = Boolean(b.image && b.image.trim());
            const hasStory = Boolean(b.description && b.description.trim().length >= 25);

            return (
              <div
                key={b.id}
                className="group rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/85 dark:border-white/[0.08] hover:border-[#0ea5e9]/50 dark:hover:border-sky-400/35 transition-all duration-200 shadow-2xs hover:shadow-[0_14px_34px_-14px_rgba(14,165,233,0.22)] flex flex-col overflow-hidden"
              >
                {/* Top Identity Row */}
                <div className="p-4 pb-3 flex items-start gap-3.5">
                  {/* Always-legible crisp emblem tile (solves black logos on dark obsidian!) */}
                  <button
                    type="button"
                    onClick={() => openEditDrawer(b)}
                    className="w-12 h-12 rounded-xl bg-white border border-slate-200/90 dark:border-white/20 shadow-xs flex items-center justify-center shrink-0 overflow-hidden relative cursor-pointer group-hover:scale-[1.03] transition-transform"
                    title={`Modifier ${b.name}`}
                  >
                    {hasLogo ? (
                      <Image
                        src={b.image!}
                        alt={b.name}
                        fill
                        unoptimized={b.image!.startsWith('http')}
                        className="object-contain p-1.5"
                      />
                    ) : (
                      <span className="text-sm font-extrabold text-slate-800 tracking-tight">
                        {b.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(b)}
                        className="text-left text-[14px] font-bold text-slate-950 dark:text-white hover:text-[#0284c7] dark:hover:text-[#38bdf8] truncate transition-colors cursor-pointer"
                      >
                        {b.name}
                      </button>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${
                          prodCount > 0
                            ? 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8]'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-400'
                        }`}
                      >
                        {prodCount} {prodCount > 1 ? 'parfums' : 'parfum'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => handleCopySlug(b)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 hover:text-[#0ea5e9] bg-slate-100/90 dark:bg-white/[0.05] px-1.5 py-0.5 rounded-md border border-slate-200/70 dark:border-white/[0.07] transition-colors cursor-pointer max-w-full truncate"
                        title="Copier le lien vitrine"
                      >
                        {copiedSlugId === b.id ? (
                          <Check size={10} className="text-emerald-500 shrink-0" />
                        ) : (
                          <Hash size={10} className="opacity-60 shrink-0" />
                        )}
                        <span className="truncate">{b.slug}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottle Preview Strip OR Editorial Snippet */}
                <div className="px-4 pb-3 flex-1 space-y-2.5">
                  {st && st.sampleImages.length > 0 ? (
                    <div className="flex items-center gap-1.5">
                      {st.sampleImages.slice(0, 4).map((imgUrl, idx) => (
                        <div
                          key={`${b.id}-sample-${idx}`}
                          className="relative w-10 h-10 rounded-lg bg-slate-50 dark:bg-[#070a12] border border-slate-200/80 dark:border-white/[0.08] overflow-hidden shrink-0"
                        >
                          <Image
                            src={imgUrl}
                            alt={`${b.name} ${idx + 1}`}
                            fill
                            unoptimized={imgUrl.startsWith('http')}
                            className="object-cover"
                          />
                        </div>
                      ))}
                      {prodCount > 4 && (
                        <span className="w-10 h-10 rounded-lg bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.07] flex items-center justify-center text-[10.5px] font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          +{prodCount - 4}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed min-h-[34px]">
                      {b.description?.trim() || 'Aucun parfum associé pour le moment.'}
                    </p>
                  )}

                  {/* Collection Breakdown & Stock Value */}
                  <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap text-[10px] font-semibold tabular-nums">
                      {(st?.testerCount || 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8]">
                          {st!.testerCount} Tst
                        </span>
                      )}
                      {(st?.masterQualityCount || 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                          {st!.masterQualityCount} MQ
                        </span>
                      )}
                      {(st?.originalCount || 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                          {st!.originalCount} Ori
                        </span>
                      )}
                      {prodCount === 0 && (
                        <span className="text-slate-400 dark:text-slate-500 font-medium">
                          Prête pour catalogue
                        </span>
                      )}
                    </div>

                    {(st?.inventoryValue || 0) > 0 && (
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatMAD(st!.inventoryValue)} MAD
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Footer: Health Indicators + Always-Visible Actions */}
                <div className="px-3.5 py-2.5 bg-slate-50/70 dark:bg-[#080c15] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[10px] font-semibold">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        hasLogo
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          hasLogo ? 'bg-emerald-500' : 'bg-slate-400/50'
                        }`}
                      />
                      Logo
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        hasStory
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          hasStory ? 'bg-emerald-500' : 'bg-slate-400/50'
                        }`}
                      />
                      Bio
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Link
                      href={`/fr/brands/${b.slug}`}
                      target="_blank"
                      className="w-7 h-7 rounded-lg bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-300 hover:text-[#0ea5e9] hover:border-[#0ea5e9]/40 flex items-center justify-center transition-colors"
                      title="Voir sur la boutique"
                    >
                      <ExternalLink size={12.5} />
                    </Link>

                    <button
                      type="button"
                      onClick={() => openEditDrawer(b)}
                      className="h-7 px-2.5 rounded-lg bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:border-[#0ea5e9]/40 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Edit2 size={11.5} />
                      <span>Modifier</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(b)}
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                        prodCount > 0
                          ? 'bg-slate-100/60 dark:bg-white/[0.02] border-slate-200/60 dark:border-white/[0.05] text-slate-300 dark:text-slate-600 hover:text-slate-500'
                          : 'bg-white dark:bg-white/[0.05] border-slate-200/80 dark:border-white/[0.08] text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/30'
                      }`}
                      title={
                        prodCount > 0
                          ? `Protégée (${prodCount} parfums liés)`
                          : 'Supprimer cette maison'
                      }
                    >
                      <Trash2 size={12.5} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── COMPACT LUXURY TABLE VIEW ── */
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/85 dark:border-white/[0.08] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50/90 dark:bg-[#080c15] border-b border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-slate-400 text-[10.5px] uppercase tracking-[0.1em] font-bold">
                <tr>
                  <th className="px-5 py-3.5">Maison</th>
                  <th className="px-4 py-3.5">Slug Vitrine</th>
                  <th className="px-4 py-3.5">Collections</th>
                  <th className="px-4 py-3.5">Stock &amp; Valeur</th>
                  <th className="px-4 py-3.5">Fiche</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {filteredBrands.map((b) => {
                  const st = b.stats;
                  const prodCount = st?.productCount || 0;
                  const hasLogo = Boolean(b.image && b.image.trim());
                  const hasStory = Boolean(b.description && b.description.trim().length >= 25);

                  return (
                    <tr
                      key={b.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/90 dark:border-white/20 flex items-center justify-center shrink-0 overflow-hidden relative shadow-2xs">
                            {hasLogo ? (
                              <Image
                                src={b.image!}
                                alt={b.name}
                                fill
                                unoptimized={b.image!.startsWith('http')}
                                className="object-contain p-1.5"
                              />
                            ) : (
                              <span className="text-xs font-extrabold text-slate-800">
                                {b.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openEditDrawer(b)}
                              className="font-semibold text-slate-950 dark:text-white hover:text-[#0284c7] dark:hover:text-[#38bdf8] transition-colors cursor-pointer text-left block truncate max-w-[240px]"
                            >
                              {b.name}
                            </button>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[260px]">
                              {b.description?.trim() || 'Aucune histoire renseignée'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleCopySlug(b)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-[11px] text-slate-600 dark:text-slate-300 hover:border-[#0ea5e9] hover:text-[#0284c7] dark:hover:text-[#38bdf8] transition-colors cursor-pointer"
                          title="Copier le lien vitrine"
                        >
                          {copiedSlugId === b.id ? (
                            <Check size={11} className="text-emerald-500" />
                          ) : (
                            <Copy size={11} className="opacity-60" />
                          )}
                          <span>{b.slug}</span>
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap tabular-nums">
                          <span className="text-xs font-bold text-slate-900 dark:text-white mr-1">
                            {prodCount}
                          </span>
                          {(st?.testerCount || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] text-[10.5px] font-semibold">
                              {st!.testerCount} Tst
                            </span>
                          )}
                          {(st?.masterQualityCount || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10.5px] font-semibold">
                              {st!.masterQualityCount} MQ
                            </span>
                          )}
                          {(st?.originalCount || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10.5px] font-semibold">
                              {st!.originalCount} Ori
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 tabular-nums">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {formatMAD(st?.inventoryValue || 0)} MAD
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {st?.totalUnits || 0} unités
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {hasLogo && hasStory ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10.5px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Complète
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.08] text-[10.5px] font-semibold">
                            {!hasLogo && !hasStory
                              ? 'Logo & Bio'
                              : !hasLogo
                              ? 'Logo manquant'
                              : 'Bio courte'}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/fr/brands/${b.slug}`}
                            target="_blank"
                            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-300 hover:text-[#0ea5e9] hover:bg-sky-500/10 flex items-center justify-center transition-colors"
                            title="Voir la page vitrine"
                          >
                            <ExternalLink size={13} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditDrawer(b)}
                            className="h-8 px-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:bg-sky-500/10 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Edit2 size={12} />
                            <span>Modifier</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(b)}
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                              prodCount > 0
                                ? 'bg-slate-50 dark:bg-white/[0.02] border-slate-200/60 dark:border-white/[0.05] text-slate-300 dark:text-slate-600'
                                : 'bg-slate-100 dark:bg-white/[0.05] border-slate-200/80 dark:border-white/[0.08] text-slate-400 hover:text-rose-500 hover:bg-rose-500/10'
                            }`}
                            title={
                              prodCount > 0
                                ? `Protégée (${prodCount} parfums liés)`
                                : 'Supprimer'
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. ZERO-SCROLL PORTALED BRAND STUDIO DRAWER */}
      <BrandStudioDrawer
        isOpen={isDrawerOpen}
        editingBrand={editingBrand}
        onClose={() => setIsDrawerOpen(false)}
        onSaved={(saved, mode, keepOpen) => {
          fetchBrands();
          if (keepOpen) {
            showToast(`Maison « ${saved.name} » créée · Prête pour la suivante !`, 'emerald');
          } else if (mode === 'created') {
            showToast(`Maison « ${saved.name} » ajoutée au catalogue.`, 'emerald');
          } else {
            showToast(`Maison « ${saved.name} » mise à jour.`, 'sky');
          }
        }}
      />
    </div>
  );
}
