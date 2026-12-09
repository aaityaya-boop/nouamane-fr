'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  PanelLeft,
  Menu,
  Plus,
  X,
  ChevronRight,
  Radio,
} from 'lucide-react';
import { useAdminTheme } from '@/context/AdminThemeContext';
import {
  AnalyticsAnimIcon,
  CrownAnimIcon,
  DashboardAnimIcon,
  FinanceTrendAnimIcon,
  GiftBoxAnimIcon,
  GlobeAnimIcon,
  HeadphonesAnimIcon,
  HeartPulseAnimIcon,
  InventoryBoxesAnimIcon,
  MasterQualityAnimIcon,
  MoonAnimIcon,
  OrdersBagAnimIcon,
  OriginalBoxAnimIcon,
  PaletteAnimIcon,
  PerfumeFlaskAnimIcon,
  SearchAnimIcon,
  SettingsGearAnimIcon,
  SunAnimIcon,
  TasksAnimIcon,
  UsersAnimIcon,
} from '@/components/admin/AnimatedIcons';

interface MobileLivePulse {
  pendingOrdersCount: number;
  activeVisitorsCount: number;
  openSavCount: number;
  unreadMessagesCount: number;
}

export default function AdminMobileBottomBar() {
  const pathname = usePathname();
  const { design, theme, toggleTheme, toggleSidebar, updateDesign, isSidebarCollapsed } = useAdminTheme();
  const [mobileHubOpen, setMobileHubOpen] = useState(false);
  const [hubTab, setHubTab] = useState<'CORE' | 'CATALOG' | 'SYSTEM'>('CORE');
  const [livePulse, setLivePulse] = useState<MobileLivePulse>({
    pendingOrdersCount: 0,
    activeVisitorsCount: 0,
    openSavCount: 0,
    unreadMessagesCount: 0,
  });

  useEffect(() => {
    if (pathname === '/admin/login') return;
    let active = true;
    async function loadPulse() {
      try {
        const res = await fetch('/api/admin/stats/live', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.success) {
          setLivePulse({
            pendingOrdersCount: Number(data.pendingOrdersCount) || 0,
            activeVisitorsCount: Number(data.activeVisitorsCount) || 0,
            openSavCount: Number(data.openSavCount) || 0,
            unreadMessagesCount: Number(data.unreadMessagesCount) || 0,
          });
        }
      } catch {
        // silent fallback
      }
    }
    loadPulse();
    const timer = setInterval(loadPulse, 45000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname]);

  // Close sheet on route change
  useEffect(() => {
    setMobileHubOpen(false);
  }, [pathname]);

  if (pathname === '/admin/login') return null;

  const sidebarOffset = design.sidebarHidden
    ? '0px'
    : isSidebarCollapsed
    ? '80px'
    : 'calc(var(--admin-sidebar-w, 278px) + 12px)';
  const sbLeft = design.sidebarPosition === 'right' ? '0px' : sidebarOffset;
  const sbRight = design.sidebarPosition === 'right' ? sidebarOffset : '0px';

  const handleOpenMenu = () => {
    setMobileHubOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nay_open_admin_drawer'));
    }
  };

  const handleOpenSearch = () => {
    setMobileHubOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })
      );
    }
  };

  const handleDesktopSidebarToggle = () => {
    if (design.sidebarHidden) {
      updateDesign({ sidebarHidden: false });
    } else {
      toggleSidebar();
    }
  };

  const isDashboardActive = pathname === '/admin';
  const isOrdersActive = pathname.startsWith('/admin/orders');
  const isCatalogActive =
    pathname.startsWith('/admin/products') ||
    pathname.startsWith('/admin/inventory') ||
    pathname.startsWith('/admin/coffrets') ||
    pathname.startsWith('/admin/parfums-originaux') ||
    pathname.startsWith('/admin/master-quality') ||
    pathname.startsWith('/admin/master-copier');
  const isFinanceActive = pathname.startsWith('/admin/finance');
  const isAnalyticsActive = pathname.startsWith('/admin/analytics');
  const isCustomersActive = pathname.startsWith('/admin/customers');
  const isAppearanceActive = pathname.startsWith('/admin/appearance');

  const coreItems = [
    { href: '/admin', label: 'Accueil', active: isDashboardActive, icon: DashboardAnimIcon, desktopOnly: false, badge: 0 },
    {
      href: '/admin/orders',
      label: 'Commandes',
      active: isOrdersActive,
      icon: OrdersBagAnimIcon,
      desktopOnly: false,
      badge: livePulse.pendingOrdersCount,
    },
    { href: '/admin/master-quality', label: 'Catalogue', active: isCatalogActive, icon: PerfumeFlaskAnimIcon, desktopOnly: false, badge: 0 },
    { href: '/admin/analytics', label: 'Analytics', active: isAnalyticsActive, icon: AnalyticsAnimIcon, desktopOnly: true, badge: 0 },
    { href: '/admin/customers', label: 'Clients', active: isCustomersActive, icon: UsersAnimIcon, desktopOnly: true, badge: 0 },
    { href: '/admin/finance', label: 'Finance', active: isFinanceActive, icon: FinanceTrendAnimIcon, desktopOnly: true, badge: 0 },
    { href: '/admin/appearance', label: 'Studio', active: isAppearanceActive, icon: PaletteAnimIcon, desktopOnly: true, badge: 0 },
  ];

  const showDesktopTaskbar = design.taskbarShowOnDesktop && design.taskbarStyle !== 'none';
  const isAccentBar = design.taskbarStyle === 'accent_bar';
  const isDarkIsland =
    design.taskbarStyle === 'dynamic_island' ||
    design.taskbarStyle === 'obsidian_bar' ||
    design.taskbarStyle === 'neon_pulse';

  const compact = design.taskbarCompact;
  const showLabels = design.taskbarShowLabels !== false;
  const accentColor = design.accentColor || '#0ea5e9';

  return (
    <>
      {/* ── PHONE EXECUTIVE QUICK HUB BOTTOM SHEET (< 1024px) ── */}
      <AnimatePresence>
        {mobileHubOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
              onClick={() => setMobileHubOpen(false)}
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 35 }}
              className="relative z-10 rounded-t-[28px] bg-white/98 dark:bg-[#0b1120]/98 backdrop-blur-2xl border-t border-slate-200/80 dark:border-white/10 shadow-[0_-18px_50px_rgba(0,0,0,0.35)] px-4 pt-3 pb-6 space-y-4 max-h-[85dvh] overflow-y-auto"
              style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
            >
              {/* Native Sheet Drag Handle */}
              <div className="w-11 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" />

              <div className="flex items-center justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0284c7] dark:text-[#38bdf8]">
                    <Radio size={11} className="animate-pulse" />
                    <span>Hub Exécutif Mobile</span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                    Actions &amp; Accès Rapides
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileHubOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-200 cursor-pointer active:scale-95 transition-transform"
                  aria-label="Fermer le hub mobile"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Live Operational Pulse Strip */}
              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/admin/orders?tab=UNCONFIRMED"
                  onClick={() => setMobileHubOpen(false)}
                  className="p-2.5 rounded-2xl bg-sky-500/[0.08] border border-sky-500/20 text-left active:scale-95 transition-transform"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0284c7] dark:text-[#38bdf8]">
                    En attente
                  </div>
                  <div className="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                    {livePulse.pendingOrdersCount}
                  </div>
                </Link>
                <Link
                  href="/admin/analytics"
                  onClick={() => setMobileHubOpen(false)}
                  className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-left active:scale-95 transition-transform"
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>En ligne</span>
                  </div>
                  <div className="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                    {livePulse.activeVisitorsCount}
                  </div>
                </Link>
                <Link
                  href="/admin/sav"
                  onClick={() => setMobileHubOpen(false)}
                  className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-left active:scale-95 transition-transform"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    SAV / Msg
                  </div>
                  <div className="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                    {livePulse.openSavCount + livePulse.unreadMessagesCount}
                  </div>
                </Link>
              </div>

              {/* Search + Theme Instant Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenSearch}
                  className="group flex items-center gap-2.5 p-3 rounded-2xl bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-left active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <span
                    className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: accentColor }}
                  >
                    <SearchAnimIcon size={17} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Rechercher</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Parfum, #NF...</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="group flex items-center gap-2.5 p-3 rounded-2xl bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-left active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-xl bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/25 flex items-center justify-center shrink-0">
                    {theme === 'dark' ? <SunAnimIcon size={17} /> : <MoonAnimIcon size={17} />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {theme === 'dark' ? 'Mode Clair' : 'Mode Sombre'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Thème instantané</div>
                  </div>
                </button>
              </div>

              {/* Segmented Launcher Tabs (Essentiels | Catalogue | Système) */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/[0.08]">
                {(
                  [
                    { id: 'CORE', label: 'Essentiels' },
                    { id: 'CATALOG', label: 'Catalogue' },
                    { id: 'SYSTEM', label: 'Système' },
                  ] as const
                ).map((t) => {
                  const active = hubTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setHubTab(t.id)}
                      className={`relative h-8.5 rounded-xl text-[11.5px] font-bold transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nay-mobile-hub-tab"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-[#0ea5e9] shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tabbed Unified Sky Blue Quick App Tiles (3x2 per tab) */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={hubTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="grid grid-cols-3 gap-2"
                >
                  {(hubTab === 'CORE'
                    ? [
                        { href: '/admin/orders?tab=UNCONFIRMED', label: 'À Confirmer', icon: OrdersBagAnimIcon, badge: livePulse.pendingOrdersCount, external: false },
                        { href: '/admin/orders', label: 'Commandes', icon: OrdersBagAnimIcon, badge: 0, external: false },
                        { href: '/admin/customers', label: 'Clients CRM', icon: UsersAnimIcon, badge: 0, external: false },
                        { href: '/admin/finance', label: 'Finance', icon: FinanceTrendAnimIcon, badge: 0, external: false },
                        { href: '/admin/sav', label: 'SAV Retours', icon: HeadphonesAnimIcon, badge: livePulse.openSavCount, external: false },
                        { href: '/admin/analytics', label: 'Analytics', icon: AnalyticsAnimIcon, badge: 0, external: false },
                      ]
                    : hubTab === 'CATALOG'
                    ? [
                        { href: '/admin/master-quality', label: 'Master Qualité', icon: MasterQualityAnimIcon, badge: 0, external: false },
                        { href: '/admin/products', label: 'Testeurs', icon: PerfumeFlaskAnimIcon, badge: 0, external: false },
                        { href: '/admin/parfums-originaux', label: 'Originaux', icon: OriginalBoxAnimIcon, badge: 0, external: false },
                        { href: '/admin/coffrets', label: 'Coffrets', icon: GiftBoxAnimIcon, badge: 0, external: false },
                        { href: '/admin/inventory', label: 'Stocks', icon: InventoryBoxesAnimIcon, badge: 0, external: false },
                        { href: '/admin/brands', label: 'Marques', icon: CrownAnimIcon, badge: 0, external: false },
                      ]
                    : [
                        { href: '/admin/settings', label: 'Paramètres', icon: SettingsGearAnimIcon, badge: 0, external: false },
                        { href: '/admin/system/health', label: 'Santé APIs', icon: HeartPulseAnimIcon, badge: 0, external: false },
                        { href: '/admin/appearance', label: 'Apparence', icon: PaletteAnimIcon, badge: 0, external: false },
                        { href: '/admin/tasks', label: 'Missions', icon: TasksAnimIcon, badge: 0, external: false },
                        { href: '/admin/seo', label: 'SEO & GEO', icon: GlobeAnimIcon, badge: 0, external: false },
                        { href: '/', label: 'Vitrine', icon: GlobeAnimIcon, badge: 0, external: true },
                      ]
                  ).map((tile) => {
                    const TileIcon = tile.icon;
                    return (
                      <Link
                        key={tile.href}
                        href={tile.href}
                        target={tile.external ? '_blank' : undefined}
                        onClick={() => setMobileHubOpen(false)}
                        className="group relative flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] hover:border-sky-500/35 active:scale-95 transition-all text-center"
                      >
                        {tile.badge > 0 && (
                          <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0ea5e9] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center shadow-xs">
                            {tile.badge > 99 ? '99+' : tile.badge}
                          </span>
                        )}
                        <span className="w-10 h-10 rounded-xl bg-sky-500/10 dark:bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20 flex items-center justify-center">
                          <TileIcon size={18} />
                        </span>
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight truncate max-w-full">
                          {tile.label}
                        </span>
                      </Link>
                    );
                  })}
                </motion.div>
              </AnimatePresence>

              {/* Open Full Navigation Drawer Link */}
              <button
                type="button"
                onClick={handleOpenMenu}
                className="group w-full py-3.5 px-4 rounded-2xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold text-xs flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-sm"
              >
                <span className="flex items-center gap-2">
                  <DashboardAnimIcon size={15} />
                  <span>Explorer tous les modules Admin</span>
                </span>
                <ChevronRight size={15} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── BOTTOM DOCK (PHONE FLUSH GLASS RAIL PILL + OPTIONAL DESKTOP TASKBAR) ── */}
      <nav
        aria-label="Barre des tâches et navigation rapide"
        className={`admin-mobile-taskbar nay-bottom-taskbar ${
          showDesktopTaskbar ? 'flex' : 'flex lg:hidden'
        } fixed bottom-3 inset-x-3.5 lg:bottom-0 lg:inset-x-0 z-40 rounded-full lg:rounded-none bg-white/94 dark:bg-[#0a1020]/94 backdrop-blur-2xl border border-slate-900/[0.1] lg:border-x-0 lg:border-b-0 lg:border-t dark:border-sky-400/[0.18] shadow-[0_16px_42px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_18px_46px_-8px_rgba(0,0,0,0.82)] px-2.5 py-1.5 transition-all duration-200`}
        style={{
          marginBottom: 'env(safe-area-inset-bottom)',
          '--nay-sb-left': sbLeft,
          '--nay-sb-right': sbRight,
        } as React.CSSProperties}
      >
        <div className="nay-taskbar-inner flex items-center justify-between lg:justify-center gap-0.5 lg:gap-1 max-w-md lg:max-w-none mx-auto w-full">
          {/* Mobile: First 2 primary tabs (Accueil, Commandes) */}
          {coreItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const activeColor = isAccentBar
              ? '#ffffff'
              : isDarkIsland
              ? 'var(--admin-accent, #38bdf8)'
              : 'var(--admin-accent, #0ea5e9)';
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                style={item.active ? { color: activeColor } : undefined}
                className={`group nay-taskbar-item relative flex flex-col items-center justify-center ${
                  compact ? 'min-h-[44px] py-1 lg:px-2.5' : 'min-h-[48px] lg:min-h-[44px] py-1 lg:px-3'
                } flex-1 lg:flex-initial rounded-full lg:rounded-xl transition-all duration-150 active:scale-95 ${
                  item.active
                    ? 'font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="nay-mob-rail-beam"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                    className="lg:hidden absolute -top-1.5 w-6 h-[3px] rounded-full bg-[#0ea5e9] shadow-[0_2px_10px_rgba(14,165,233,0.85)]"
                    aria-hidden="true"
                  />
                )}
                {item.active && (
                  <span
                    className="hidden lg:block absolute bottom-0.5 w-6 h-[2.5px] rounded-full"
                    style={{ backgroundColor: activeColor }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <Icon size={compact ? 18 : 19} active={item.active} />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#0ea5e9] text-white text-[9px] font-black tabular-nums flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-[#0a1020]">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                {showLabels && (
                  <span className="relative z-10 nay-taskbar-label text-[9.5px] mt-0.5 tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Mobile Center Flush Integrated Sky Blue Orbital Trigger */}
          <button
            type="button"
            onClick={() => setMobileHubOpen((prev) => !prev)}
            className={`lg:hidden relative w-11 h-11 rounded-full flex items-center justify-center active:scale-90 transition-all shrink-0 cursor-pointer mx-1 ${
              mobileHubOpen
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-md'
                : 'bg-[#0ea5e9] text-white shadow-[0_8px_18px_-4px_rgba(14,165,233,0.65)]'
            }`}
            aria-label="Ouvrir le hub d'actions rapides mobile"
          >
            <Plus
              size={20}
              strokeWidth={2.4}
              className={`transition-transform duration-200 ${mobileHubOpen ? 'rotate-45' : ''}`}
            />
          </button>

          {/* Remaining core tabs (Catalogue on both; Analytics, Clients, Finance, Studio on desktop) */}
          {coreItems.slice(2).map((item) => {
            const Icon = item.icon;
            const activeColor = isAccentBar
              ? '#ffffff'
              : isDarkIsland
              ? 'var(--admin-accent, #38bdf8)'
              : 'var(--admin-accent, #0ea5e9)';
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                style={item.active ? { color: activeColor } : undefined}
                className={`group nay-taskbar-item relative ${
                  item.desktopOnly ? 'hidden lg:flex' : 'flex'
                } flex-col items-center justify-center ${
                  compact ? 'min-h-[44px] py-1 lg:px-2.5' : 'min-h-[48px] lg:min-h-[44px] py-1 lg:px-3'
                } flex-1 lg:flex-initial rounded-full lg:rounded-xl transition-all duration-150 active:scale-95 ${
                  item.active
                    ? 'font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="nay-mob-rail-beam"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                    className="lg:hidden absolute -top-1.5 w-6 h-[3px] rounded-full bg-[#0ea5e9] shadow-[0_2px_10px_rgba(14,165,233,0.85)]"
                    aria-hidden="true"
                  />
                )}
                {item.active && (
                  <span
                    className="hidden lg:block absolute bottom-0.5 w-6 h-[2.5px] rounded-full"
                    style={{ backgroundColor: activeColor }}
                  />
                )}
                <span className="relative z-10">
                  <Icon size={compact ? 18 : 19} active={item.active} />
                </span>
                {showLabels && (
                  <span className="relative z-10 nay-taskbar-label text-[9.5px] mt-0.5 tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Desktop utility separator + quick tools */}
          <span
            aria-hidden="true"
            className="hidden lg:block h-5 w-px bg-slate-900/12 dark:bg-white/15 mx-1"
          />

          <button
            type="button"
            onClick={handleOpenSearch}
            title="Recherche rapide (Ctrl+K)"
            className={`group nay-taskbar-item hidden lg:flex flex-col items-center justify-center ${
              compact ? 'min-h-[38px] py-1 px-2.5' : 'min-h-[44px] py-1 px-3'
            } rounded-xl transition-all duration-150 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.05] cursor-pointer active:scale-95`}
          >
            <SearchAnimIcon size={compact ? 17 : 19} />
            {showLabels && (
              <span className="nay-taskbar-label text-[10px] mt-0.5 tracking-tight whitespace-nowrap">
                Ctrl+K
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Passer au mode clair' : 'Passer au mode sombre'}
            className={`group nay-taskbar-item hidden lg:flex flex-col items-center justify-center ${
              compact ? 'min-h-[38px] py-1 px-2.5' : 'min-h-[44px] py-1 px-3'
            } rounded-xl transition-all duration-150 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.05] cursor-pointer active:scale-95`}
          >
            {theme === 'dark' ? (
              <SunAnimIcon size={compact ? 17 : 19} />
            ) : (
              <MoonAnimIcon size={compact ? 17 : 19} />
            )}
            {showLabels && (
              <span className="nay-taskbar-label text-[10px] mt-0.5 tracking-tight whitespace-nowrap">
                {theme === 'dark' ? 'Clair' : 'Sombre'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleDesktopSidebarToggle}
            title="Basculer la barre latérale"
            className={`nay-taskbar-item hidden lg:flex flex-col items-center justify-center ${
              compact ? 'min-h-[38px] py-1 px-2.5' : 'min-h-[44px] py-1 px-3'
            } rounded-xl transition-all duration-150 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.05] cursor-pointer active:scale-95`}
          >
            <PanelLeft size={compact ? 16 : 18} strokeWidth={1.8} />
            {showLabels && (
              <span className="nay-taskbar-label text-[10px] mt-0.5 tracking-tight whitespace-nowrap">
                Barre
              </span>
            )}
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={handleOpenMenu}
            className={`nay-taskbar-item flex lg:hidden flex-col items-center justify-center ${
              compact ? 'min-h-[44px] py-1' : 'min-h-[50px] py-1'
            } flex-1 rounded-2xl transition-colors duration-150 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer active:scale-95`}
            aria-label="Ouvrir le menu complet"
          >
            <Menu size={compact ? 18 : 20} strokeWidth={1.85} />
            {showLabels && (
              <span className="nay-taskbar-label text-[10px] mt-0.5 tracking-tight font-medium">
                Menu
              </span>
            )}
          </button>
        </div>
      </nav>
    </>
  );
}
