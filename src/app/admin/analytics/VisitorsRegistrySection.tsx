'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import {
  Users, Smartphone, Monitor, Tablet, MapPin, Eye, ShoppingCart,
  ArrowRight, Search, RefreshCw, Download, ExternalLink,
  Clock, CheckCircle2, ShoppingBag, X, ChevronLeft, ChevronRight,
  Compass, MessageCircle, Activity, Check, Copy, Globe, Layers, Send
} from 'lucide-react';
import { formatMAD } from '@/lib/products';
import { VisitorSession } from './types';

interface VisitorsRegistrySectionProps {
  visitors: VisitorSession[];
  isRefreshing: boolean;
  onRefresh: () => void;
  periodLabel: string;
  initialStatusFilter?: 'ALL' | 'ONLINE' | 'CART' | 'HOT' | 'PURCHASED' | 'MOBILE' | 'DESKTOP';
}

function computeIntentScore(v: VisitorSession): number {
  if (v.hasPurchased) return 100;
  let score = 10;
  if (v.hasCheckout) score += 45;
  if (v.hasCart || v.cartValue > 0) score += 30;
  if (v.cartValue >= 500) score += 10;
  score += Math.min(18, v.productsViewed.length * 6);
  score += Math.min(12, Math.max(0, v.pageCount - 1) * 3);
  if (v.durationSeconds >= 120) score += 8;
  if (v.customerPhone || v.rawCustomerPhone) score += 7;
  return Math.min(99, score);
}

function buildRecoveryTemplates(v: VisitorSession) {
  const firstName = v.customerName ? ` ${v.customerName.split(' ')[0]}` : '';
  const cartTotal = v.cartValue > 0 ? formatMAD(v.cartValue) : '';
  const topProduct = v.cartItems?.[0]?.name || v.productsViewed?.[0]?.name || 'votre sélection';

  return [
    {
      id: 'express',
      label: 'Livraison Express',
      text: `Bonjour${firstName}, nous avons bien conservé ${topProduct}${cartTotal ? ` (${cartTotal})` : ''} sur Maison NAY Parfums. Finalisez votre commande aujourd'hui et bénéficiez de la livraison express gratuite avec le code NAYEXPRESS : https://nayparfum.ma`,
    },
    {
      id: 'discount',
      label: 'Offre -10%',
      text: `Bonjour${firstName}, merci pour votre visite sur Maison NAY Parfums. Votre sélection (${topProduct}) est toujours disponible en stock. Profitez de -10% immédiats avec le code PARFUM10 (paiement à la livraison après vérification) : https://nayparfum.ma`,
    },
    {
      id: 'concierge',
      label: 'Conseil & COD',
      text: `Bonjour${firstName}, vous hésitez sur ${topProduct} ? Notre équipe reste disponible ici pour vous conseiller sur la tenue et les notes olfactives. Rappel : vous ouvrez et vérifiez votre colis avant de régler le livreur.`,
    },
  ];
}

function formatWaPhone(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
  if (digits.length < 8) return null;
  return `212${digits}`;
}

export default function VisitorsRegistrySection({
  visitors,
  isRefreshing,
  onRefresh,
  periodLabel,
  initialStatusFilter,
}: VisitorsRegistrySectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ONLINE' | 'CART' | 'HOT' | 'PURCHASED' | 'MOBILE' | 'DESKTOP'>('ALL');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'recent' | 'intent' | 'pages' | 'duration' | 'cartValue'>('recent');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  const [selectedVisitor, setSelectedVisitor] = useState<VisitorSession | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [recoveryTemplateId, setRecoveryTemplateId] = useState<string>('express');
  const [customRecoveryMessage, setCustomRecoveryMessage] = useState<string>('');
  const [mounted, setMounted] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setMounted(true);
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
      setCurrentPage(1);
    }
  }, [initialStatusFilter]);

  useEffect(() => {
    if (!selectedVisitor) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const templates = buildRecoveryTemplates(selectedVisitor);
    setRecoveryTemplateId('express');
    setCustomRecoveryMessage(templates[0].text);
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedVisitor]);

  const enrichedVisitors = useMemo(() => {
    return visitors.map((v) => ({
      ...v,
      intentScore: computeIntentScore(v),
    }));
  }, [visitors]);

  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    visitors.forEach((v) => {
      if (v.city && v.city !== 'Autre / Inconnu') set.add(v.city);
    });
    return Array.from(set).sort();
  }, [visitors]);

  const uniqueSources = useMemo(() => {
    const set = new Set<string>();
    visitors.forEach((v) => {
      if (v.referrer) set.add(v.referrer);
    });
    return Array.from(set).sort();
  }, [visitors]);

  const stats = useMemo(() => {
    const online = enrichedVisitors.filter((v) => v.isOnline).length;
    const withCart = enrichedVisitors.filter((v) => (v.hasCart || v.cartValue > 0) && !v.hasPurchased).length;
    const hotLeads = enrichedVisitors.filter((v) => !v.hasPurchased && v.intentScore >= 55).length;
    const purchased = enrichedVisitors.filter((v) => v.hasPurchased).length;
    const mobile = enrichedVisitors.filter((v) => v.device === 'Mobile').length;
    const desktop = enrichedVisitors.filter((v) => v.device === 'Desktop').length;
    const recoverableCarts = enrichedVisitors
      .filter((v) => (v.hasCart || v.cartValue > 0) && !v.hasPurchased)
      .sort((a, b) => b.cartValue - a.cartValue || b.intentScore - a.intentScore);

    return { online, withCart, hotLeads, purchased, mobile, desktop, recoverableCarts };
  }, [enrichedVisitors]);

  const filteredVisitors = useMemo(() => {
    let list = [...enrichedVisitors];

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter((v) =>
        v.city.toLowerCase().includes(q) ||
        v.referrer.toLowerCase().includes(q) ||
        v.landingPage.pathname.toLowerCase().includes(q) ||
        v.currentPage.pathname.toLowerCase().includes(q) ||
        v.landingPage.title.toLowerCase().includes(q) ||
        v.currentPage.title.toLowerCase().includes(q) ||
        v.ipHashShort.toLowerCase().includes(q) ||
        (v.customerName && v.customerName.toLowerCase().includes(q))
      );
    }

    if (statusFilter === 'ONLINE') list = list.filter((v) => v.isOnline);
    else if (statusFilter === 'CART') list = list.filter((v) => (v.hasCart || v.cartValue > 0) && !v.hasPurchased);
    else if (statusFilter === 'HOT') list = list.filter((v) => !v.hasPurchased && v.intentScore >= 55);
    else if (statusFilter === 'PURCHASED') list = list.filter((v) => v.hasPurchased);
    else if (statusFilter === 'MOBILE') list = list.filter((v) => v.device === 'Mobile');
    else if (statusFilter === 'DESKTOP') list = list.filter((v) => v.device === 'Desktop');

    if (cityFilter !== 'ALL') {
      list = list.filter((v) => v.city.toLowerCase() === cityFilter.toLowerCase());
    }
    if (sourceFilter !== 'ALL') {
      list = list.filter((v) => v.referrer.toLowerCase() === sourceFilter.toLowerCase());
    }

    if (sortBy === 'intent') list.sort((a, b) => b.intentScore - a.intentScore);
    else if (sortBy === 'pages') list.sort((a, b) => b.pageCount - a.pageCount);
    else if (sortBy === 'duration') list.sort((a, b) => b.durationSeconds - a.durationSeconds);
    else if (sortBy === 'cartValue') list.sort((a, b) => b.cartValue - a.cartValue);
    else list.sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime());

    return list;
  }, [enrichedVisitors, search, statusFilter, cityFilter, sourceFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredVisitors.length / pageSize));
  const paginatedVisitors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredVisitors.slice(start, start + pageSize);
  }, [filteredVisitors, currentPage, pageSize]);

  const formatTimeAgo = (isoString: string) => {
    if (!nowMs) {
      return new Date(isoString).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    }
    const diff = Math.floor((nowMs - new Date(isoString).getTime()) / 1000);
    if (diff < 60) return `Il y a ${Math.max(5, diff)}s`;
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
    const hours = Math.floor(diff / 3600);
    if (hours < 24) return `Il y a ${hours}h`;
    return new Date(isoString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleExportVisitorsCSV = () => {
    if (!filteredVisitors.length) return;
    let csv = '\uFEFF';
    csv += `REGISTRE DES SESSIONS - MAISON NAY PARFUMS (${periodLabel})\r\n\r\n`;
    csv += 'ID Client;Ville;Pays;Appareil;Canal;Score Intention;Pages Vues;Duree;Page Entree;Derniere Page;Panier (MAD);Statut\r\n';
    filteredVisitors.forEach((v) => {
      csv += `"${v.customerName || v.ipHashShort}";"${v.city}";"${v.country}";"${v.device}";"${v.referrer}";${v.intentScore};${v.pageCount};"${v.durationFormatted}";"${v.landingPage.pathname}";"${v.currentPage.pathname}";${v.cartValue};"${v.status}"\r\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NAY_Sessions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedWaPhone = selectedVisitor
    ? formatWaPhone(selectedVisitor.rawCustomerPhone || selectedVisitor.customerPhone)
    : null;

  return (
    <div className="space-y-5">
      {/* ── 1. ACTIONABLE CART RECOVERY DESK (Only when active carts exist) ── */}
      {stats.recoverableCarts.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                <ShoppingCart size={15} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    File de relance prioritaire
                  </h3>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/25">
                    {stats.recoverableCarts.length} panier{stats.recoverableCarts.length > 1 ? 's' : ''} non finalisé{stats.recoverableCarts.length > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Triés par montant et intention d&apos;achat — ouvrez une fiche pour personnaliser et envoyer la relance WhatsApp.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setStatusFilter(statusFilter === 'CART' ? 'ALL' : 'CART');
                setSortBy('cartValue');
                setCurrentPage(1);
              }}
              className="h-8 px-3 rounded-xl bg-slate-100 dark:bg-[#121826] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/[0.09] text-[11px] font-semibold cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              {statusFilter === 'CART' ? 'Voir toutes les sessions' : `Filtrer les ${stats.recoverableCarts.length} paniers`}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {stats.recoverableCarts.slice(0, 3).map((cart) => {
              const waPhone = formatWaPhone(cart.rawCustomerPhone || cart.customerPhone);
              const firstTpl = buildRecoveryTemplates(cart)[0];
              return (
                <div
                  key={`rec-${cart.id}`}
                  onClick={() => setSelectedVisitor(cart)}
                  className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] hover:border-sky-400/40 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {cart.customerName || `Session #${cart.ipHashShort}`}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                        {cart.city} · {cart.referrer} · {formatTimeAgo(cart.lastSeen)}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] shrink-0 tabular-nums">
                      {formatMAD(cart.cartValue)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-white/[0.05]">
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {cart.cartItems?.[0]?.name || cart.productsViewed?.[0]?.name || `${cart.pageCount} pages consultées`}
                    </span>
                    {waPhone ? (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(firstTpl.text)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold shrink-0 transition-colors"
                      >
                        <MessageCircle size={10} />
                        <span>Relancer</span>
                      </a>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        Score {cart.intentScore}/100
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 2. MAIN SESSIONS & BEHAVIOR REGISTRY ────────────────────────────── */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] shadow-2xs overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/[0.06] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sessions &amp; parcours clients
              </h3>
              <span className="font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] tabular-nums">
                {filteredVisitors.length} affichée{filteredVisitors.length > 1 ? 's' : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Source d&apos;acquisition, ville, pages consultées, score d&apos;intention et valeur panier en temps réel.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full lg:w-auto">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="h-8.5 px-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0e131f] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#151c2c] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-[#0ea5e9]' : 'text-slate-400'} />
              <span>Actualiser</span>
            </button>

            <button
              type="button"
              onClick={handleExportVisitorsCSV}
              className="h-8.5 px-3.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} />
              <span>Exporter CSV</span>
            </button>
          </div>
        </div>

        {/* Search & Multi-Facet Filters */}
        <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#080c14] flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search size={13.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher ville, source, parfum consulté, nom ou ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9 pl-9 pr-8 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#070a11] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#070a11] text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
            >
              <option value="ALL">Tous les canaux ({uniqueSources.length})</option>
              {uniqueSources.map((src) => (
                <option key={src} value={src}>{src}</option>
              ))}
            </select>

            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#070a11] text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
            >
              <option value="ALL">Toutes les villes ({uniqueCities.length})</option>
              {uniqueCities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#070a11] text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
            >
              <option value="recent">Plus récents</option>
              <option value="intent">Intention d&apos;achat</option>
              <option value="cartValue">Panier le plus élevé</option>
              <option value="pages">Plus de pages vues</option>
              <option value="duration">Durée la plus longue</option>
            </select>
          </div>
        </div>

        {/* Segment Pills */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-white/[0.06] flex items-center gap-1.5 overflow-x-auto text-xs" style={{ scrollbarWidth: 'none' }}>
          {[
            { id: 'ALL', label: `Toutes (${visitors.length})` },
            { id: 'ONLINE', label: `En ligne (${stats.online})` },
            { id: 'CART', label: `Paniers à relancer (${stats.withCart})` },
            { id: 'HOT', label: `Forte intention (${stats.hotLeads})` },
            { id: 'PURCHASED', label: `Convertis (${stats.purchased})` },
            { id: 'MOBILE', label: `Mobile (${stats.mobile})` },
            { id: 'DESKTOP', label: `Desktop (${stats.desktop})` },
          ].map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.id as any);
                  setCurrentPage(1);
                }}
                className={`h-7.5 px-3 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer border ${
                  active
                    ? pill.id === 'CART'
                      ? 'bg-[#0ea5e9] text-white border-[#0ea5e9]'
                      : pill.id === 'PURCHASED'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-slate-900 dark:border-white'
                    : 'bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/[0.08] hover:border-sky-400/40'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Session / Client</th>
                <th className="py-3 px-3">Ville</th>
                <th className="py-3 px-3">Canal</th>
                <th className="py-3 px-3">Parcours (Entrée → Actuelle)</th>
                <th className="py-3 px-3 text-center">Engagement</th>
                <th className="py-3 px-3 text-center">Intention &amp; Panier</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] text-slate-700 dark:text-slate-300">
              {paginatedVisitors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    <Users size={22} className="mx-auto mb-2 opacity-35" />
                    <p className="font-semibold text-xs text-slate-600 dark:text-slate-300">Aucune session ne correspond à ces filtres</p>
                    <p className="text-[11px] mt-1 text-slate-500">Modifiez votre période ou réinitialisez les filtres actifs.</p>
                  </td>
                </tr>
              ) : (
                paginatedVisitors.map((v) => {
                  const waPhone = formatWaPhone(v.rawCustomerPhone || v.customerPhone);
                  return (
                    <tr
                      key={v.id}
                      onClick={() => setSelectedVisitor(v)}
                      className="hover:bg-sky-500/[0.03] dark:hover:bg-white/[0.025] transition-colors cursor-pointer group"
                    >
                      {/* Session */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#111827] border border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                            {v.device === 'Mobile' ? <Smartphone size={13} /> : v.device === 'Tablet' ? <Tablet size={13} /> : <Monitor size={13} />}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white group-hover:text-[#0ea5e9] transition-colors">
                                {v.customerName ? v.customerName : `#${v.ipHashShort}`}
                              </span>
                              {v.customerPhone && (
                                <span className="text-[10px] text-slate-400 font-mono">({v.customerPhone})</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono text-slate-400">
                              {v.isOnline ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Actif
                                </span>
                              ) : (
                                <span>{formatTimeAgo(v.lastSeen)}</span>
                              )}
                              <span>·</span>
                              <span>{v.device}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* City */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white text-xs">{v.city}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{v.country}</div>
                      </td>

                      {/* Channel */}
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200">
                          {v.referrer}
                        </span>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-[130px]">
                          {v.sourceCategory}
                        </div>
                      </td>

                      {/* Journey */}
                      <td className="py-3 px-3 max-w-[250px]">
                        <div className="space-y-0.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            <span className="text-[9.5px] font-mono uppercase text-slate-400 mr-1">Entrée</span>
                            {v.landingPage.title}
                          </div>
                          <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            <span className="text-[9.5px] font-mono uppercase text-[#0ea5e9] mr-1">Actuelle</span>
                            {v.currentPage.title}
                          </div>
                        </div>
                      </td>

                      {/* Engagement */}
                      <td className="py-3 px-3 text-center">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white text-xs tabular-nums">
                          {v.pageCount} {v.pageCount > 1 ? 'pages' : 'page'}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 tabular-nums">
                          {v.durationFormatted}
                        </div>
                      </td>

                      {/* Intent & Cart */}
                      <td className="py-3 px-3 text-center">
                        {v.hasPurchased ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                            <CheckCircle2 size={11} />
                            <span>Commande validée</span>
                          </span>
                        ) : v.hasCart || v.cartValue > 0 ? (
                          <div className="flex flex-col items-center gap-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/25 tabular-nums">
                              <ShoppingCart size={10.5} />
                              <span>{formatMAD(v.cartValue)}</span>
                            </span>
                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(buildRecoveryTemplates(v)[0].text)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[9.5px] font-semibold transition-colors"
                              >
                                <MessageCircle size={9.5} />
                                <span>Relancer WA</span>
                              </a>
                            )}
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1.5 text-[10.5px] font-mono">
                              <span className={`font-semibold tabular-nums ${v.intentScore >= 55 ? 'text-[#0284c7] dark:text-[#38bdf8]' : 'text-slate-500 dark:text-slate-400'}`}>
                                {v.intentScore}/100
                              </span>
                              {v.productsViewed.length > 0 && (
                                <span className="text-slate-400">· {v.productsViewed.length} fiche{v.productsViewed.length > 1 ? 's' : ''}</span>
                              )}
                            </div>
                            <div className="w-16 h-1 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${v.intentScore >= 55 ? 'bg-[#0ea5e9]' : 'bg-slate-400 dark:bg-slate-500'}`}
                                style={{ width: `${v.intentScore}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVisitor(v);
                          }}
                          className="inline-flex items-center gap-1 h-7.5 px-2.5 rounded-lg border border-slate-200 dark:border-white/[0.09] bg-white dark:bg-[#111726] text-slate-700 dark:text-slate-200 hover:border-sky-400/50 hover:text-[#0ea5e9] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <span>Parcours</span>
                          <ArrowRight size={11} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredVisitors.length > pageSize && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 dark:border-white/[0.06] text-xs font-mono">
            <div className="text-slate-500 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-white">{(currentPage - 1) * pageSize + 1}</strong>–
              <strong className="text-slate-900 dark:text-white">{Math.min(currentPage * pageSize, filteredVisitors.length)}</strong> sur{' '}
              <strong className="text-slate-900 dark:text-white">{filteredVisitors.length}</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="h-7.5 px-2.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0e131f] text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer hover:border-sky-400/40"
              >
                <ChevronLeft size={13} />
              </button>
              <span className="px-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="h-7.5 px-2.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0e131f] text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer hover:border-sky-400/40"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 3. SESSION JOURNEY & WHATSAPP RECOVERY DRAWER (Portaled z-[140]) ── */}
      {mounted && selectedVisitor && createPortal(
        <div
          className="fixed inset-0 z-[140] h-screen max-h-screen overflow-hidden bg-slate-950/65 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedVisitor(null)}
        >
          <div
            className="w-full sm:w-[600px] lg:w-[640px] h-screen max-h-screen bg-[#f8fafc] dark:bg-[#070a11] border-l border-slate-200/90 dark:border-white/[0.08] shadow-2xl flex flex-col min-h-0 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0b0f18] flex items-center justify-between shrink-0 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                  {selectedVisitor.device === 'Mobile' ? <Smartphone size={18} /> : <Monitor size={18} />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-mono truncate">
                      {selectedVisitor.customerName || `Session #${selectedVisitor.ipHashShort}`}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/25">
                      Score {computeIntentScore(selectedVisitor)}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={10} />
                      {selectedVisitor.city}, {selectedVisitor.country}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                      <Globe size={10} className="text-[#0ea5e9]" />
                      {selectedVisitor.referrer}
                    </span>
                    <span>·</span>
                    <span>{selectedVisitor.device}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedVisitor(null)}
                className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto min-h-0 space-y-5 flex-1 text-xs">
              {/* 4-Column Session Summary Strip */}
              <div className="rounded-xl bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/[0.06]">
                <div className="p-3.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Pages vues</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {selectedVisitor.pageCount}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Durée</div>
                  <div className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {selectedVisitor.durationFormatted}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Panier</div>
                  <div className={`text-base font-mono font-bold mt-1 tabular-nums ${selectedVisitor.cartValue > 0 ? 'text-[#0284c7] dark:text-[#38bdf8]' : 'text-slate-900 dark:text-white'}`}>
                    {selectedVisitor.cartValue > 0 ? formatMAD(selectedVisitor.cartValue) : '0 MAD'}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Statut</div>
                  <div className="mt-1.5">
                    {selectedVisitor.hasPurchased ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 size={11} />
                        Converti
                      </span>
                    ) : selectedVisitor.hasCart || selectedVisitor.cartValue > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8]">
                        <ShoppingBag size={11} />
                        Panier actif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300">
                        <Activity size={11} />
                        Exploration
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Cart Items */}
              {selectedVisitor.cartItems && selectedVisitor.cartItems.length > 0 && (
                <div className="p-4 rounded-xl bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                      <ShoppingCart size={14} className="text-[#0ea5e9]" />
                      Articles dans le panier ({selectedVisitor.cartItems.length})
                    </span>
                    <span className="font-mono font-bold text-[#0284c7] dark:text-[#38bdf8] text-sm tabular-nums">
                      {formatMAD(selectedVisitor.cartValue)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {selectedVisitor.cartItems.map((it: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between bg-slate-50 dark:bg-[#070a11] p-2.5 rounded-lg border border-slate-200/70 dark:border-white/[0.06]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {it.image ? (
                            <div className="w-9 h-9 relative rounded-lg overflow-hidden bg-slate-100 dark:bg-[#111827] shrink-0 border border-slate-200 dark:border-white/[0.08]">
                              <Image src={it.image} alt={it.name || 'Parfum'} fill className="object-cover" />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#111827] text-slate-400 flex items-center justify-center shrink-0">
                              <ShoppingBag size={15} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white text-xs truncate max-w-[260px]">
                              {it.name || 'Parfum'}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              Qté {it.quantity || 1} · {it.size || '100ml'}
                            </div>
                          </div>
                        </div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white text-xs tabular-nums">
                          {formatMAD(it.price || 0)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive WhatsApp Recovery Composer */}
              {!selectedVisitor.hasPurchased && (
                <div className="p-4 rounded-xl bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <MessageCircle size={14} className="text-emerald-500" />
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                        Message de relance WhatsApp
                      </h4>
                    </div>
                    <div className="flex items-center gap-1">
                      {buildRecoveryTemplates(selectedVisitor).map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setRecoveryTemplateId(tpl.id);
                            setCustomRecoveryMessage(tpl.text);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-colors ${
                            recoveryTemplateId === tpl.id
                              ? 'bg-[#0ea5e9] text-white'
                              : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={customRecoveryMessage}
                    onChange={(e) => setCustomRecoveryMessage(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:border-[#0ea5e9] resize-none"
                  />

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(customRecoveryMessage);
                        setCopiedMessage(true);
                        setTimeout(() => setCopiedMessage(false), 2000);
                      }}
                      className="h-8 px-3 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedMessage ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      <span>{copiedMessage ? 'Message copié' : 'Copier le message'}</span>
                    </button>

                    {selectedWaPhone ? (
                      <a
                        href={`https://wa.me/${selectedWaPhone}?text=${encodeURIComponent(customRecoveryMessage)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Send size={12} />
                        <span>Envoyer sur WhatsApp</span>
                      </a>
                    ) : (
                      <span className="text-[10.5px] text-slate-400">
                        Numéro non renseigné — copiez le modèle pour votre CRM.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Chronological Navigation Path */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80 dark:border-white/[0.07]">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                    <Compass size={13} className="text-[#0ea5e9]" />
                    <span>Parcours de navigation ({selectedVisitor.journey.length} étapes)</span>
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">
                    Entrée → Dernière page
                  </span>
                </div>

                <div className="relative pl-6 space-y-2.5">
                  <div className="absolute left-[11px] top-3 bottom-3 w-px bg-slate-200 dark:bg-white/[0.12]" />
                  {selectedVisitor.journey.map((step, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === selectedVisitor.journey.length - 1;
                    return (
                      <div key={idx} className="relative">
                        <div
                          className={`absolute -left-6 top-2.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-bold z-10 ${
                            isLast
                              ? 'bg-[#0ea5e9] text-white'
                              : isFirst
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                              : 'bg-white dark:bg-[#0b0f18] border border-slate-300 dark:border-white/20 text-slate-500 dark:text-slate-300'
                          }`}
                        >
                          {step.step}
                        </div>
                        <div className="p-3 rounded-xl bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/[0.07] space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white text-xs truncate">
                              {step.title}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-mono shrink-0">
                              <Clock size={9} />
                              {new Date(step.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-mono text-slate-400 truncate max-w-[320px]">{step.pathname}</span>
                            <Link
                              href={step.pathname}
                              target="_blank"
                              className="text-[#0284c7] dark:text-[#38bdf8] hover:underline font-mono inline-flex items-center gap-1 shrink-0"
                            >
                              <span>Ouvrir</span>
                              <ExternalLink size={10} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Products Viewed Tags */}
              {selectedVisitor.productsViewed.length > 0 && (
                <div className="p-4 rounded-xl bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
                  <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers size={11} className="text-[#0ea5e9]" />
                    <span>Parfums consultés ({selectedVisitor.productsViewed.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedVisitor.productsViewed.map((pv) => (
                      <Link
                        key={pv.slug}
                        href={`/fr/product/${pv.slug}`}
                        target="_blank"
                        className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] hover:border-sky-400/50 text-[11px] font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <span>{pv.name}</span>
                        <span className="text-[10px] text-slate-400">({pv.brand})</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0b0f18] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(selectedVisitor.id);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 font-mono text-[10.5px] border border-slate-200/70 dark:border-white/[0.08] cursor-pointer"
              >
                <span>ID : {selectedVisitor.id.slice(0, 14)}</span>
                {copiedId ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
              </button>

              <button
                type="button"
                onClick={() => setSelectedVisitor(null)}
                className="h-8.5 px-4 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
