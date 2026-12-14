'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Coins,
  Headphones,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Settings,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { CalculatorNumber, PrivacyMask, PrivacyToggleButton } from './PrivacyMask';
import type { AdminHomeProps } from './AdminHomeClient';

const formatMAD = (amount: number) =>
  `${new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace('MAD', '')
    .trim()} MAD`;

function buildSmoothWavePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

const ORDER_STATUS_META: Record<string, { label: string; dot: string; text: string }> = {
  pending: { label: 'En attente', dot: 'bg-slate-400', text: 'text-slate-600 dark:text-slate-300' },
  unconfirmed: { label: 'À confirmer', dot: 'bg-[#0ea5e9]', text: 'text-[#0284c7] dark:text-[#38bdf8]' },
  processing: { label: 'En atelier', dot: 'bg-[#0ea5e9]', text: 'text-[#0284c7] dark:text-[#38bdf8]' },
  confirmed: { label: 'Confirmée', dot: 'bg-[#0ea5e9]', text: 'text-[#0284c7] dark:text-[#38bdf8]' },
  shipped: { label: 'En livraison', dot: 'bg-[#0284c7]', text: 'text-[#0369a1] dark:text-[#7dd3fc]' },
  delivered: { label: 'Livrée', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-400' },
  refused: { label: 'Refusée', dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' },
  returned: { label: 'Retour', dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' },
};

export default function AdminMobileHome(props: AdminHomeProps) {
  const {
    canViewRevenue,
    adminFirstName,
    todayFormatted,
    totalRevenue,
    last7DaysRevenue,
    last7DaysOrdersCount,
    deliveredRevenue,
    inTransitRevenue,
    averageOrderValue,
    revenueGrowthText,
    isRevenueGrowthPositive,
    totalOrders,
    confirmedCount,
    pendingOrders,
    unconfirmedCount,
    unconfirmedRevenue,
    processingCount,
    shippedCount,
    deliveredCount,
    ordersGrowthText,
    todayVisitorsCount,
    totalCustomers,
    activeVisitorsCount,
    tauxConversionVisiteurs,
    tauxConfirmation,
    tauxLivraisonExpedie,
    tauxRetourGlobal,
    productsCount,
    outOfStockCount,
    unreadMessagesCount,
    openSavCount,
    chartData,
    recentOrders,
    visitorsByCity,
    totalTopCityVisits,
  } = props;

  // Editorial Open-Canvas Balance Scope
  const [balanceScope, setBalanceScope] = useState<'GLOBAL' | '7J' | 'NET'>('GLOBAL');
  // Smooth SVG Area Wave Chart State
  const [waveMode, setWaveMode] = useState<'REVENUE' | 'VISITORS'>(
    canViewRevenue ? 'REVENUE' : 'VISITORS'
  );
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(Math.max(0, chartData.length - 1));
  // Orders Filter
  const [orderTab, setOrderTab] = useState<'ALL' | 'TODO' | 'DONE'>('ALL');

  const headlineMetric = useMemo(() => {
    if (!canViewRevenue) {
      if (balanceScope === '7J') return `${last7DaysOrdersCount} cmd`;
      if (balanceScope === 'NET') return `${deliveredCount} livrées`;
      return `${totalOrders} cmd`;
    }
    if (balanceScope === '7J') return formatMAD(last7DaysRevenue);
    if (balanceScope === 'NET') return formatMAD(deliveredRevenue);
    return formatMAD(totalRevenue);
  }, [
    canViewRevenue,
    balanceScope,
    totalRevenue,
    last7DaysRevenue,
    deliveredRevenue,
    totalOrders,
    last7DaysOrdersCount,
    deliveredCount,
  ]);

  const headlineSubtext = useMemo(() => {
    if (!canViewRevenue) {
      return `${confirmedCount} confirmées · ${unconfirmedCount} à appeler`;
    }
    if (balanceScope === '7J') return `${last7DaysOrdersCount} commandes sur 7 jours`;
    if (balanceScope === 'NET') return `COD en cours : ${formatMAD(inTransitRevenue)}`;
    return `${deliveredCount} livrées · ${pendingOrders + unconfirmedCount} en file`;
  }, [
    canViewRevenue,
    balanceScope,
    confirmedCount,
    unconfirmedCount,
    last7DaysOrdersCount,
    inTransitRevenue,
    deliveredCount,
    pendingOrders,
  ]);

  // Smooth SVG Wave Coordinates (320 x 110)
  const waveData = useMemo(() => {
    const W = 320;
    const H = 104;
    const padX = 16;
    const padTop = 14;
    const padBot = 12;
    const usableW = W - padX * 2;
    const usableH = H - padTop - padBot;

    const vals = chartData.map((d) =>
      waveMode === 'REVENUE' && canViewRevenue ? d.Revenu || 0 : d.Visiteurs || 0
    );
    const maxVal = Math.max(...vals, 1);

    const pts = chartData.map((d, i) => {
      const x = chartData.length > 1 ? padX + (i / (chartData.length - 1)) * usableW : W / 2;
      const y = padTop + usableH - (vals[i] / maxVal) * usableH;
      return {
        x,
        y,
        val: vals[i],
        name: d.name,
        short: d.name.split(' ')[0].replace('.', '').slice(0, 3),
        orders: d.Commandes || 0,
        visitors: d.Visiteurs || 0,
        views: d.Vues || 0,
      };
    });

    const linePath = buildSmoothWavePath(pts);
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${H} L ${pts[0].x.toFixed(1)} ${H} Z`
        : '';

    return { W, H, pts, linePath, areaPath };
  }, [chartData, waveMode, canViewRevenue]);

  const activePoint = waveData.pts[selectedDayIdx] || waveData.pts[waveData.pts.length - 1];

  const filteredOrders = useMemo(() => {
    return recentOrders.filter((o) => {
      if (orderTab === 'TODO') return o.status === 'unconfirmed' || o.status === 'pending';
      if (orderTab === 'DONE') return o.status === 'delivered';
      return true;
    });
  }, [recentOrders, orderTab]);

  const shortDate = todayFormatted.split(' ').slice(0, 3).join(' ');

  return (
    <div className="md:hidden space-y-5 pb-6 font-sans text-slate-900 dark:text-slate-100">
      {/* ── 1. OPEN-CANVAS SWISS EDITORIAL LEDGER (NO DARK BOX!) ─────────────── */}
      <section className="pt-1 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]" />
              <span>{shortDate}</span>
            </div>
            <h1 className="text-[22px] font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight mt-0.5">
              Bonjour, {adminFirstName}
            </h1>
          </div>
          <PrivacyToggleButton variant="greeting-pill" />
        </div>

        {/* Clean Minimal Underline Scope Tabs */}
        <div className="flex items-center gap-5 border-b border-slate-200/90 dark:border-white/[0.08]">
          {(
            [
              { id: 'GLOBAL', label: 'Global' },
              { id: '7J', label: '7 Jours' },
              { id: 'NET', label: canViewRevenue ? 'Encaissé' : 'Livrées' },
            ] as const
          ).map((tab) => {
            const active = balanceScope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBalanceScope(tab.id)}
                className={`relative pb-2.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0284c7] dark:text-[#38bdf8]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <motion.span
                    layoutId="nay-ed-scope-line"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                    className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0ea5e9]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Crisp Open-Canvas Primary Figure */}
        <AnimatePresence mode="wait">
          <motion.div
            key={balanceScope}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-1"
          >
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <div className="text-[36px] font-black tracking-[-0.035em] text-slate-950 dark:text-white tabular-nums leading-none">
                <CalculatorNumber value={headlineMetric} mask="•••••• MAD" duration={520} />
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  isRevenueGrowthPositive
                    ? 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8]'
                    : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                }`}
              >
                <TrendingUp size={11.5} />
                {revenueGrowthText}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {headlineSubtext}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Clean 2-Button Editorial Pill Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <Link
            href="/admin/orders"
            className="h-11 rounded-full bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-[0_10px_22px_-8px_rgba(14,165,233,0.65)] active:scale-[0.97] transition-all"
          >
            <ShoppingBag size={14} />
            <span>Commandes</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-mono tabular-nums">
              <PrivacyMask value={pendingOrders + unconfirmedCount} mask="••" />
            </span>
          </Link>
          <Link
            href="/admin/orders?tab=UNCONFIRMED"
            className="h-11 rounded-full bg-white dark:bg-[#0d1526] border border-slate-200/90 dark:border-white/[0.12] text-slate-900 dark:text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.97] transition-all"
          >
            <Phone size={13.5} className="text-[#0ea5e9]" />
            <span>Confirmer ({unconfirmedCount})</span>
          </Link>
        </div>
      </section>

      {/* ── 2. HORIZONTAL PEEK ARCHITECTURAL METRIC STRIP ────────────────────── */}
      <section className="flex items-stretch gap-2.5 overflow-x-auto scrollbar-none snap-x snap-mandatory -mx-3.5 px-3.5 pb-1">
        {[
          {
            href: '/admin/orders',
            label: 'Commandes',
            value: String(totalOrders),
            sub: `${ordersGrowthText} · ${confirmedCount} valid.`,
          },
          {
            href: '/admin/analytics',
            label: 'Audience / j',
            value: String(todayVisitorsCount),
            sub: `${activeVisitorsCount} direct · ${tauxConversionVisiteurs}%`,
          },
          {
            href: '/admin/finance',
            label: 'Panier Moyen',
            value: canViewRevenue ? formatMAD(averageOrderValue) : `${totalCustomers} cli.`,
            sub: `${productsCount} flacons actifs`,
          },
          {
            href: '/admin/orders?tab=DELIVERED',
            label: 'Délivrabilité',
            value: `${tauxLivraisonExpedie}%`,
            sub: `${tauxConfirmation}% conf. · ${tauxRetourGlobal}% ret.`,
          },
        ].map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="snap-start w-[156px] shrink-0 rounded-2xl p-3.5 bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] border-l-[3px] border-l-[#0ea5e9] shadow-2xs flex flex-col justify-between active:scale-95 transition-transform"
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {card.label}
            </span>
            <div className="mt-2">
              <div className="text-lg font-black font-mono text-slate-950 dark:text-white tabular-nums leading-tight">
                {card.value}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                {card.sub}
              </div>
            </div>
          </Link>
        ))}
      </section>

      {/* ── 3. MINIMALIST SWISS 7-DAY WAVE CURVE (TAPPABLE NODES) ────────────── */}
      {waveData.pts.length > 0 && (
        <section className="rounded-[24px] p-4 bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] shadow-2xs space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
                Courbe 7 Jours · {activePoint?.name}
              </div>
              <div className="text-xl font-black font-mono text-slate-950 dark:text-white tabular-nums mt-0.5">
                {waveMode === 'REVENUE' && canViewRevenue
                  ? formatMAD(activePoint?.val || 0)
                  : `${activePoint?.visitors || 0} visiteurs`}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {activePoint?.orders || 0} cmd · {activePoint?.views || 0} pages vues
              </div>
            </div>

            {canViewRevenue && (
              <div className="inline-flex p-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-[10.5px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setWaveMode('REVENUE')}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    waveMode === 'REVENUE'
                      ? 'bg-[#0ea5e9] text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  CA
                </button>
                <button
                  type="button"
                  onClick={() => setWaveMode('VISITORS')}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    waveMode === 'VISITORS'
                      ? 'bg-[#0ea5e9] text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Trafic
                </button>
              </div>
            )}
          </div>

          {/* Crisp Interactive SVG Wave */}
          <div className="w-full">
            <svg
              viewBox={`0 0 ${waveData.W} ${waveData.H}`}
              className="w-full h-[108px] overflow-visible"
              aria-label="Courbe 7 jours"
            >
              <defs>
                <linearGradient id="nayMobWaveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {waveData.areaPath && <path d={waveData.areaPath} fill="url(#nayMobWaveFill)" />}
              {waveData.linePath && (
                <path
                  d={waveData.linePath}
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {/* Active Vertical Guide Line */}
              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={activePoint.y}
                  x2={activePoint.x}
                  y2={waveData.H}
                  stroke="#0ea5e9"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity="0.5"
                />
              )}

              {/* Tappable Day Nodes */}
              {waveData.pts.map((pt, idx) => {
                const isSel = idx === selectedDayIdx;
                return (
                  <g
                    key={`node-${idx}`}
                    onClick={() => setSelectedDayIdx(idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    {isSel && (
                      <circle cx={pt.x} cy={pt.y} r="8" fill="#0ea5e9" opacity="0.18" />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSel ? '4.5' : '3'}
                      fill={isSel ? '#0ea5e9' : '#ffffff'}
                      stroke="#0ea5e9"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Day Labels Row */}
            <div className="grid grid-cols-7 text-center mt-1">
              {waveData.pts.map((pt, idx) => (
                <button
                  key={`lbl-${idx}`}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  className={`text-[10px] font-bold capitalize py-1 rounded-lg transition-colors cursor-pointer ${
                    idx === selectedDayIdx
                      ? 'text-[#0284c7] dark:text-[#38bdf8] bg-sky-500/10'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {pt.short}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 4. NATIVE iOS INSET GROUPED LIST — FILE PRIORITAIRE ──────────────── */}
      <section className="space-y-2">
        <div className="px-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
          Opérations du Jour
        </div>
        <div className="rounded-[22px] bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden shadow-2xs">
          {[
            {
              href: '/admin/orders?tab=UNCONFIRMED',
              icon: Phone,
              label: 'À confirmer par téléphone',
              meta: canViewRevenue ? formatMAD(unconfirmedRevenue) : 'Priorité haute',
              count: unconfirmedCount,
              alert: unconfirmedCount > 0,
            },
            {
              href: '/admin/orders?tab=PROCESSING',
              icon: Package,
              label: 'Préparation atelier',
              meta: 'Emballage & étiquettes',
              count: processingCount,
              alert: false,
            },
            {
              href: '/admin/orders?tab=SHIPPED',
              icon: Truck,
              label: 'Colis en livraison',
              meta: 'Suivi transporteur COD',
              count: shippedCount,
              alert: false,
            },
            {
              href: '/admin/inventory',
              icon: AlertTriangle,
              label: 'Ruptures de stock',
              meta: `${productsCount} flacons au catalogue`,
              count: outOfStockCount,
              alert: outOfStockCount > 0,
            },
            {
              href: '/admin/sav',
              icon: Headphones,
              label: 'SAV & Messages clients',
              meta: `${openSavCount} SAV · ${unreadMessagesCount} messages`,
              count: openSavCount + unreadMessagesCount,
              alert: openSavCount + unreadMessagesCount > 0,
            },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <Link
                key={row.label}
                href={row.href}
                className="flex items-center justify-between gap-3 px-4 py-3.5 active:bg-slate-50 dark:active:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-bold text-slate-900 dark:text-white truncate">
                      {row.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {row.meta}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`min-w-[26px] h-6 px-2 rounded-full text-[11px] font-mono font-bold tabular-nums flex items-center justify-center ${
                      row.alert
                        ? 'bg-[#0ea5e9] text-white'
                        : 'bg-slate-100 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {row.count}
                  </span>
                  <ChevronRight size={15} className="text-slate-300 dark:text-slate-600" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── 5. EDITORIAL RECENT ORDERS FEED (1-THUMB CALL / WHATSAPP) ────────── */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
            Flux Commandes
          </span>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] inline-flex items-center gap-0.5"
          >
            <span>Tout voir</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {/* Clean Pill Filter */}
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08]">
          {(
            [
              { id: 'ALL', label: 'Toutes' },
              { id: 'TODO', label: 'À confirmer' },
              { id: 'DONE', label: 'Livrées' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setOrderTab(t.id)}
              className={`px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                orderTab === t.id
                  ? 'bg-[#0ea5e9] text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="rounded-[22px] bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden shadow-2xs">
          {filteredOrders.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Aucune commande dans cette vue.
            </div>
          ) : (
            filteredOrders.slice(0, 5).map((order) => {
              const cleanPhone = (order.customerPhone || '').replace(/[^0-9]/g, '');
              const waPhone = cleanPhone.startsWith('0') ? `212${cleanPhone.slice(1)}` : cleanPhone;
              const waMessage = encodeURIComponent(
                `Bonjour ${order.customerName || ''}, Maison NAY Parfums concernant votre commande ${order.orderNumber || ''}.`
              );
              const meta = ORDER_STATUS_META[order.status] || {
                label: order.status,
                dot: 'bg-slate-400',
                text: 'text-slate-500',
              };

              return (
                <div key={order.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/[0.07] text-slate-800 dark:text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {(order.customerName || 'NA').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold text-slate-900 dark:text-white truncate">
                          {order.customerName || 'Client NAY'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                          <span>{order.shippingCity || 'Maroc'}</span>
                          <span>·</span>
                          <span className={`inline-flex items-center gap-1 font-semibold ${meta.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {canViewRevenue && (
                        <div className="text-[13.5px] font-black font-mono text-slate-950 dark:text-white tabular-nums">
                          <PrivacyMask value={formatMAD(order.total)} mask="••• MAD" />
                        </div>
                      )}
                      <div className="text-[10px] font-mono text-slate-400">
                        #{order.orderNumber || order.id.slice(0, 6)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.customerPhone && (
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="flex-1 h-8.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                      >
                        <Phone size={12} className="text-[#0ea5e9]" />
                        <span>Appeler</span>
                      </a>
                    )}
                    {order.customerPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${waMessage}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 h-8.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                      >
                        <MessageCircle size={12} className="text-emerald-600 dark:text-emerald-400" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    <Link
                      href={`/admin/orders?highlight=${order.id}`}
                      className="flex-1 h-8.5 rounded-full bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <span>Ouvrir</span>
                      <ChevronRight size={12} />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ── 6. CURATED 2-COLUMN MINIMAL MODULE INDEX ─────────────────────────── */}
      <section className="space-y-2">
        <div className="px-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
          Espaces Rapides
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { href: '/admin/master-quality', label: 'Master Qualité', sub: 'Collection', icon: Layers },
            { href: '/admin/inventory', label: 'Stocks Atelier', sub: `${outOfStockCount} rupt.`, icon: Package },
            { href: '/admin/customers', label: 'Clients CRM', sub: `${totalCustomers} fiches`, icon: Users },
            { href: '/admin/finance', label: 'Finance & CA', sub: 'Trésorerie', icon: Coins },
            { href: '/admin/products', label: 'Testeurs', sub: 'Catalogue', icon: ShoppingBag },
            { href: '/admin/settings', label: 'Paramètres', sub: 'Outils & SEO', icon: Settings },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] shadow-2xs active:scale-95 transition-transform"
              >
                <span className="w-9 h-9 rounded-xl bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                  <Icon size={16} />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {tile.label}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {tile.sub}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── 7. COMPACT RAYONNEMENT MAROC ─────────────────────────────────────── */}
      {visitorsByCity.length > 0 && (
        <section className="rounded-[22px] p-4 bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Top Villes Maroc
            </span>
            <MapPin size={14} className="text-[#0ea5e9]" />
          </div>
          <div className="space-y-2.5">
            {visitorsByCity.slice(0, 4).map((item) => {
              const pct = totalTopCityVisits > 0 ? Math.round((item.count / totalTopCityVisits) * 100) : 0;
              return (
                <div key={item.city} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{item.city}</span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0ea5e9]"
                      style={{ width: `${Math.max(pct, 6)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
