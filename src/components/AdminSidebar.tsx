'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  ChevronDown,
  X,
  PanelLeftClose,
  PanelLeft,
  Pin,
  PinOff,
  ArrowUpRight,
  SlidersHorizontal,
  Check,
} from 'lucide-react';
import {
  SIDEBAR_MOTIONS,
  SIDEBAR_NAV_STYLES,
  getSidebarMotionSpec,
  getSidebarNavStyleSpec,
} from '@/lib/sidebarPresets';
import {
  DashboardAnimIcon,
  AnalyticsAnimIcon,
  OrdersBagAnimIcon,
  HeadphonesAnimIcon,
  PerfumeFlaskAnimIcon,
  GiftBoxAnimIcon,
  OriginalBoxAnimIcon,
  MasterQualityAnimIcon,
  InventoryBoxesAnimIcon,
  SuppliersAnimIcon,
  ReceiptAnimIcon,
  CrownAnimIcon,
  FinanceTrendAnimIcon,
  WalletAnimIcon,
  UsersAnimIcon,
  ShieldAnimIcon,
  TasksAnimIcon,
  ChatBubbleAnimIcon,
  BellAnimIcon,
  HistoryAnimIcon,
  StarVipAnimIcon,
  AlertAnimIcon,
  SlidersAnimIcon,
  MegaphoneAnimIcon,
  TargetAnimIcon,
  SendAnimIcon,
  TicketAnimIcon,
  GlobeAnimIcon,
  MailAnimIcon,
  BookAnimIcon,
  InboxAnimIcon,
  StorefrontAnimIcon,
  HeartPulseAnimIcon,
  PaletteAnimIcon,
  SettingsGearAnimIcon,
  SearchAnimIcon,
  SunAnimIcon,
  MoonAnimIcon,
  LogoutAnimIcon,
} from '@/components/admin/AnimatedIcons';
import { useAdminTheme } from '@/context/AdminThemeContext';

type PillarId = 'EXEC' | 'CATALOG' | 'FINANCE' | 'GROWTH' | 'TEAM';

interface MenuItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  permission?: string;
  badgeKey?: 'orders' | 'tasks' | 'messages' | 'sav' | 'live' | 'carts';
}

interface LiveCounts {
  pendingOrdersCount: number;
  openTasksCount: number;
  unreadMessagesCount: number;
  openSavCount: number;
  activeVisitorsCount: number;
  activeCarts: number;
}

const PIN_STORAGE_KEY = 'nay_sidebar_pins_v1';

const GENERAL_ITEMS: MenuItem[] = [
  { href: '/admin', label: 'Tableau de bord', icon: <DashboardAnimIcon size={17} />, permission: 'dashboard.view' },
  { href: '/admin/analytics', label: 'Analytics & Performance', icon: <AnalyticsAnimIcon size={17} />, permission: 'dashboard.view', badgeKey: 'live' },
  { href: '/admin/orders', label: 'Commandes', icon: <OrdersBagAnimIcon size={17} />, permission: 'orders.view', badgeKey: 'orders' },
  { href: '/admin/sav', label: 'SAV & Réclamations', icon: <HeadphonesAnimIcon size={17} />, permission: 'orders.view', badgeKey: 'sav' },
];

const CATALOGUE_ITEMS: MenuItem[] = [
  { href: '/admin/products', label: 'Testeurs', icon: <PerfumeFlaskAnimIcon size={17} />, permission: 'products.view' },
  { href: '/admin/coffrets', label: 'Coffrets Cadeaux', icon: <GiftBoxAnimIcon size={17} />, permission: 'products.view' },
  { href: '/admin/parfums-originaux', label: 'Parfums Originaux', icon: <OriginalBoxAnimIcon size={17} />, permission: 'products.view' },
  { href: '/admin/master-quality', label: 'Master Qualité', icon: <MasterQualityAnimIcon size={17} />, permission: 'products.edit' },
  { href: '/admin/inventory', label: 'Inventaire & Stock', icon: <InventoryBoxesAnimIcon size={17} />, permission: 'inventory.view' },
  { href: '/admin/suppliers', label: 'Fournisseurs & Achats', icon: <SuppliersAnimIcon size={17} />, permission: 'inventory.view' },
];

const FINANCE_ITEMS: MenuItem[] = [
  { href: '/admin/bills', label: 'Factures à Payer', icon: <ReceiptAnimIcon size={17} /> },
  { href: '/admin/brands', label: 'Marques de Luxe', icon: <CrownAnimIcon size={17} />, permission: 'products.view' },
  { href: '/admin/finance', label: 'Finance & CA Net', icon: <FinanceTrendAnimIcon size={17} />, permission: 'finance.view_revenue' },
  { href: '/admin/finance?tab=EXPENSES', label: 'Charges & Dépenses', icon: <WalletAnimIcon size={17} />, permission: 'finance.view_costs' },
];

const CRM_ITEMS: MenuItem[] = [
  { href: '/admin/conseiller', label: 'Conseiller Clientèle', icon: <ChatBubbleAnimIcon size={17} />, permission: 'customers.view' },
  { href: '/admin/customers', label: 'Tous les Clients', icon: <UsersAnimIcon size={17} />, permission: 'customers.view' },
  { href: '/admin/customers/vip', label: 'Clients VIP & Fidélité', icon: <StarVipAnimIcon size={17} />, permission: 'customers.view_vip' },
  { href: '/admin/customers/segments', label: 'Segmentation Clients', icon: <AnalyticsAnimIcon size={17} />, permission: 'customers.view' },
  { href: '/admin/customers/at-risk', label: 'Clients à Risque', icon: <AlertAnimIcon size={17} />, permission: 'customers.view' },
  { href: '/admin/reviews', label: 'Avis & Témoignages', icon: <StarVipAnimIcon size={17} />, permission: 'reviews.view' },
];

const MARKETING_ITEMS: MenuItem[] = [
  { href: '/admin/scent-match', label: 'Recommandations Parfums', icon: <SlidersAnimIcon size={17} /> },
  { href: '/admin/ads', label: 'Gestionnaire Pubs (Ads)', icon: <MegaphoneAnimIcon size={17} />, permission: 'marketing.view_analytics' },
  { href: '/admin/creatives', label: 'Créatifs Pubs (UGC)', icon: <PaletteAnimIcon size={17} />, permission: 'marketing.manage_creatives' },
  { href: '/admin/marketing', label: 'Marketing & Rétention', icon: <TargetAnimIcon size={17} />, permission: 'marketing.view' },
  { href: '/admin/marketing/campaigns', label: 'Campagnes & SMS', icon: <SendAnimIcon size={17} />, permission: 'marketing.manage_campaigns' },
  { href: '/admin/marketing/live-carts', label: 'Paniers en direct', icon: <HeartPulseAnimIcon size={17} />, permission: 'marketing.view_analytics', badgeKey: 'carts' },
  { href: '/admin/landing-pages', label: 'Landing Pages', icon: <BookAnimIcon size={17} />, permission: 'marketing.manage_landing_pages' },
  { href: '/admin/promos', label: 'Codes Promo', icon: <TicketAnimIcon size={17} />, permission: 'marketing.manage_promotions' },
  { href: '/admin/affiliates', label: 'Ambassadeurs', icon: <CrownAnimIcon size={17} />, permission: 'marketing.manage_affiliates' },
  { href: '/admin/seo', label: 'Référencement SEO', icon: <GlobeAnimIcon size={17} />, permission: 'marketing.manage_seo' },
  { href: '/admin/newsletter', label: 'Newsletter', icon: <MailAnimIcon size={17} />, permission: 'marketing.manage_newsletter' },
  { href: '/admin/blog', label: 'Blog & Articles SEO', icon: <BookAnimIcon size={17} />, permission: 'marketing.manage_seo' },
];

// Événements: Les Fêtes NAY, each part on its own screen (one draft shared by all of them)
const EVENT_ITEMS: MenuItem[] = [
  { href: '/admin/fetes', label: 'Les Fêtes NAY · Réglages', icon: <GiftBoxAnimIcon size={17} />, permission: 'marketing.manage_promotions' },
  { href: '/admin/fetes/produits', label: 'Produits du jour', icon: <StorefrontAnimIcon size={17} />, permission: 'marketing.manage_promotions' },
  { href: '/admin/fetes/roue', label: 'Roue des Fêtes', icon: <TicketAnimIcon size={17} />, permission: 'marketing.manage_promotions' },
  { href: '/admin/fetes/textes', label: 'Règles & textes', icon: <BookAnimIcon size={17} />, permission: 'marketing.manage_promotions' },
  { href: '/admin/fetes/stats', label: 'Statistiques', icon: <FinanceTrendAnimIcon size={17} />, permission: 'marketing.manage_promotions' },
];

const TEAM_ITEMS: MenuItem[] = [
  { href: '/admin/team', label: 'Gestion Équipe & Salaires', icon: <UsersAnimIcon size={17} />, permission: 'team.view' },
  { href: '/admin/team/roles', label: 'Annuaire des Rôles', icon: <ShieldAnimIcon size={17} />, permission: 'team.view' },
  { href: '/admin/tasks', label: 'Missions & Tâches', icon: <TasksAnimIcon size={17} />, permission: 'tasks.view', badgeKey: 'tasks' },
  { href: '/admin/team/suggestions', label: 'Boîte à Idées', icon: <StarVipAnimIcon size={17} /> },
  { href: '/admin/team/reclamations', label: 'Réclamations RH', icon: <AlertAnimIcon size={17} /> },
  { href: '/admin/chat', label: 'NAY Chat', icon: <ChatBubbleAnimIcon size={17} /> },
  { href: '/admin/notifications', label: 'Centre Notifications', icon: <BellAnimIcon size={17} /> },
  { href: '/admin/activity', label: "Journal d'Activité", icon: <HistoryAnimIcon size={17} />, permission: 'activity.view_all' },
];

const SYSTEM_ITEMS: MenuItem[] = [
  { href: '/admin/inbox', label: 'Boîte de Réception', icon: <InboxAnimIcon size={17} />, permission: 'messages.view', badgeKey: 'messages' },
  { href: '/admin/messages', label: 'Messages Formulaire', icon: <MailAnimIcon size={17} />, permission: 'messages.view' },
  { href: '/admin/vitrine', label: 'Vitrine Recommandée', icon: <StorefrontAnimIcon size={17} />, permission: 'products.edit' },
  { href: '/admin/system/health', label: 'Santé & Intégrations', icon: <HeartPulseAnimIcon size={17} />, permission: 'settings.view' },
];

const DEFAULT_PINNED_HREFS = ['/admin', '/admin/orders', '/admin/analytics', '/admin/master-quality'];

const SKY_ACCENT = 'var(--admin-accent, #0ea5e9)';
const SKY_ACCENT_HEX = '#0ea5e9';
const SKY_ACCENT_SOFT = 'var(--admin-accent-soft, rgba(14, 165, 233, 0.12))';

const PILLARS: Array<{
  id: PillarId;
  label: string;
  shortLabel: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'EXEC',
    label: 'Pilotage & Activité',
    shortLabel: 'Pilotage',
    subtitle: 'Commandes, audience & système',
    accent: SKY_ACCENT_HEX,
    accentSoft: SKY_ACCENT_SOFT,
    icon: <DashboardAnimIcon size={17} />,
  },
  {
    id: 'CATALOG',
    label: 'Catalogue & Stock',
    shortLabel: 'Catalogue',
    subtitle: 'Flacons, Master Qualité & stock',
    accent: SKY_ACCENT_HEX,
    accentSoft: SKY_ACCENT_SOFT,
    icon: <PerfumeFlaskAnimIcon size={17} />,
  },
  {
    id: 'FINANCE',
    label: 'Finance & Maisons',
    shortLabel: 'Finance',
    subtitle: 'Trésorerie, charges & maisons',
    accent: SKY_ACCENT_HEX,
    accentSoft: SKY_ACCENT_SOFT,
    icon: <FinanceTrendAnimIcon size={17} />,
  },
  {
    id: 'GROWTH',
    label: 'Clients & Croissance',
    shortLabel: 'Croissance',
    subtitle: 'CRM, acquisition & SEO',
    accent: SKY_ACCENT_HEX,
    accentSoft: SKY_ACCENT_SOFT,
    icon: <MegaphoneAnimIcon size={17} />,
  },
  {
    id: 'TEAM',
    label: 'Équipe & Maison',
    shortLabel: 'Équipe',
    subtitle: 'Collaborateurs, missions & chat',
    accent: SKY_ACCENT_HEX,
    accentSoft: SKY_ACCENT_SOFT,
    icon: <UsersAnimIcon size={17} />,
  },
];

const MENU_GROUPS: Array<{ key: string; pillar: PillarId; label: string; items: MenuItem[] }> = [
  { key: 'general', pillar: 'EXEC', label: 'Opérations', items: GENERAL_ITEMS },
  { key: 'system', pillar: 'EXEC', label: 'Canaux & Système', items: SYSTEM_ITEMS },
  { key: 'catalogue', pillar: 'CATALOG', label: 'Collections & Inventaire', items: CATALOGUE_ITEMS },
  { key: 'finance', pillar: 'FINANCE', label: 'Trésorerie & Maisons', items: FINANCE_ITEMS },
  { key: 'crm', pillar: 'GROWTH', label: 'Relation Client & CRM', items: CRM_ITEMS },
  { key: 'marketing', pillar: 'GROWTH', label: 'Acquisition & Contenu', items: MARKETING_ITEMS },
  { key: 'events', pillar: 'GROWTH', label: 'Événements', items: EVENT_ITEMS },
  { key: 'team', pillar: 'TEAM', label: 'Équipe & Coordination', items: TEAM_ITEMS },
];

const ALL_MENU_ITEMS: MenuItem[] = MENU_GROUPS.flatMap((g) => g.items);

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
  effectivePermissions?: string[];
  isOwner?: boolean;
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [user, setUser] = useState<AdminUser | null>(null);
  const [pinnedHrefs, setPinnedHrefs] = useState<string[]>(DEFAULT_PINNED_HREFS);
  const [liveCounts, setLiveCounts] = useState<LiveCounts>({
    pendingOrdersCount: 0,
    openTasksCount: 0,
    unreadMessagesCount: 0,
    openSavCount: 0,
    activeVisitorsCount: 0,
    activeCarts: 0,
  });

  const [hoveredTooltip, setHoveredTooltip] = useState<{
    label: string;
    badge?: string | number;
    accent?: string;
    top: number;
  } | null>(null);

  const [flyoutPillar, setFlyoutPillar] = useState<{
    pillarId: PillarId;
    top: number;
  } | null>(null);

  const [activePillar, setActivePillar] = useState<PillarId>('EXEC');
  const [isStudioPopoverOpen, setIsStudioPopoverOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<'styles' | 'motions'>('styles');
  const [motionReplayKey, setMotionReplayKey] = useState(0);
  const asideRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const flyoutCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { toggleTheme, isDark, isSidebarCollapsed, toggleSidebar, setSidebarCollapsed, design, updateDesign } = useAdminTheme();

  const motionSpec = useMemo(() => getSidebarMotionSpec(design.sidebarMotion), [design.sidebarMotion]);
  const navStyleSpec = useMemo(() => getSidebarNavStyleSpec(design.sidebarNavStyle), [design.sidebarNavStyle]);
  const navStyle = navStyleSpec.id;

  // Zero-rerender pointer spotlight tracking via CSS variables
  const handleAsideMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = asideRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--sb-mx', `${Math.round(e.clientX - rect.left)}px`);
    el.style.setProperty('--sb-my', `${Math.round(e.clientY - rect.top)}px`);
  }, []);

  // Hydrate mount + saved pins (auto-migrate old /admin/master-copier pins)
  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem(PIN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setPinnedHrefs(
            parsed
              .filter((x): x is string => typeof x === 'string')
              .map((h) => (h === '/admin/master-copier' ? '/admin/master-quality' : h))
          );
        }
      }
    } catch {
      // keep default pins
    }
  }, []);

  // Sync active pillar & close overlays on route change
  useEffect(() => {
    setIsOpen(false);
    setHoveredTooltip(null);
    setFlyoutPillar(null);
    if (
      pathname.startsWith('/admin/products') ||
      pathname.startsWith('/admin/coffrets') ||
      pathname.startsWith('/admin/parfums-originaux') ||
      pathname.startsWith('/admin/master-quality') ||
      pathname.startsWith('/admin/master-copier') ||
      pathname.startsWith('/admin/inventory') ||
      pathname.startsWith('/admin/suppliers')
    ) {
      setActivePillar('CATALOG');
    } else if (
      pathname.startsWith('/admin/bills') ||
      pathname.startsWith('/admin/brands') ||
      pathname.startsWith('/admin/finance')
    ) {
      setActivePillar('FINANCE');
    } else if (
      pathname.startsWith('/admin/conseiller') ||
      pathname.startsWith('/admin/customers') ||
      pathname.startsWith('/admin/reviews') ||
      pathname.startsWith('/admin/scent-match') ||
      pathname.startsWith('/admin/ads') ||
      pathname.startsWith('/admin/creatives') ||
      pathname.startsWith('/admin/marketing') ||
      pathname.startsWith('/admin/landing-pages') ||
      pathname.startsWith('/admin/promos') ||
      pathname.startsWith('/admin/affiliates') ||
      pathname.startsWith('/admin/seo') ||
      pathname.startsWith('/admin/newsletter') ||
      pathname.startsWith('/admin/blog') ||
      pathname.startsWith('/admin/fetes')
    ) {
      setActivePillar('GROWTH');
    } else if (
      pathname.startsWith('/admin/team') ||
      pathname.startsWith('/admin/tasks') ||
      pathname.startsWith('/admin/chat') ||
      pathname.startsWith('/admin/notifications') ||
      pathname.startsWith('/admin/activity')
    ) {
      setActivePillar('TEAM');
    } else {
      setActivePillar('EXEC');
    }
  }, [pathname]);

  // Wire Alt+F keyboard shortcut to focus sidebar filter cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSidebarCollapsed(false);
        setTimeout(() => searchInputRef.current?.focus(), 140);
      } else if (e.key === 'Escape') {
        setFlyoutPillar(null);
        setHoveredTooltip(null);
        setIsStudioPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSidebarCollapsed]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isOpen]);

  // Listen for global drawer open/close events
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);
    window.addEventListener('nay_open_admin_drawer', handleOpen);
    window.addEventListener('nay_close_admin_drawer', handleClose);
    return () => {
      window.removeEventListener('nay_open_admin_drawer', handleOpen);
      window.removeEventListener('nay_close_admin_drawer', handleClose);
    };
  }, []);

  // Load authenticated user + live operational telemetry counts
  useEffect(() => {
    let isMounted = true;
    async function loadUser() {
      try {
        const res = await fetch('/api/admin/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.success) {
            setUser(data.user);
          }
        }
      } catch (err) {
        console.error('Failed to load user in sidebar:', err);
      }
    }

    async function loadLiveCounts() {
      try {
        const res = await fetch('/api/admin/stats/live', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.success) {
            setLiveCounts({
              pendingOrdersCount: Number(data.pendingOrdersCount) || 0,
              openTasksCount: Number(data.openTasksCount) || 0,
              unreadMessagesCount: Number(data.unreadMessagesCount) || 0,
              openSavCount: Number(data.openSavCount) || 0,
              activeVisitorsCount: Number(data.activeVisitorsCount) || 0,
              activeCarts: Number(data.activeCarts) || 0,
            });
          }
        }
      } catch {
        // silent fallback
      }
    }

    loadUser();
    loadLiveCounts();
    const timer = setInterval(loadLiveCounts, 45000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, []);

  const togglePin = useCallback((href: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPinnedHrefs((prev) => {
      const next = prev.includes(href)
        ? prev.filter((h) => h !== href)
        : [href, ...prev].slice(0, 5);
      try {
        localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleGroupCollapse = useCallback((key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const cancelFlyoutClose = useCallback(() => {
    if (flyoutCloseTimer.current) {
      clearTimeout(flyoutCloseTimer.current);
      flyoutCloseTimer.current = null;
    }
  }, []);

  const scheduleFlyoutClose = useCallback(() => {
    cancelFlyoutClose();
    flyoutCloseTimer.current = setTimeout(() => {
      setFlyoutPillar(null);
    }, 150);
  }, [cancelFlyoutClose]);

  const handleTooltipEnter = (
    e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
    label: string,
    badge?: string | number,
    accent?: string
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredTooltip({
      label,
      badge,
      accent,
      top: rect.top + rect.height / 2,
    });
  };

  const handleTooltipLeave = () => {
    setHoveredTooltip(null);
  };

  const handleExpandAndSearch = () => {
    setHoveredTooltip(null);
    setFlyoutPillar(null);
    setSidebarCollapsed(false);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 160);
  };

  const allMenuBaseHrefs = useMemo(
    () => ALL_MENU_ITEMS.map((i) => i.href.split('?')[0]),
    []
  );

  // Hide sidebar on login page
  if (pathname === '/admin/login') return null;

  const handleLogout = async () => {
    try {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nay_admin_logout'));
      }
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      document.cookie = 'admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      window.location.href = '/admin/login';
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'AY';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const isItemVisible = (item: MenuItem) => {
    if (!user) return true;
    if (user.isOwner) return true;
    if (!item.permission) return true;
    return (user.effectivePermissions || []).includes(item.permission);
  };

  const matchesSearch = (item: MenuItem) => {
    if (!searchQuery.trim()) return true;
    return item.label.toLowerCase().includes(searchQuery.toLowerCase());
  };

  const getBadgeValue = (item: MenuItem): string | number | undefined => {
    if (!item.badgeKey) return undefined;
    if (item.badgeKey === 'orders') return liveCounts.pendingOrdersCount > 0 ? liveCounts.pendingOrdersCount : undefined;
    if (item.badgeKey === 'tasks') return liveCounts.openTasksCount > 0 ? liveCounts.openTasksCount : undefined;
    if (item.badgeKey === 'messages') return liveCounts.unreadMessagesCount > 0 ? liveCounts.unreadMessagesCount : undefined;
    if (item.badgeKey === 'sav') return liveCounts.openSavCount > 0 ? liveCounts.openSavCount : undefined;
    if (item.badgeKey === 'carts') return liveCounts.activeCarts > 0 ? liveCounts.activeCarts : undefined;
    if (item.badgeKey === 'live') return liveCounts.activeVisitorsCount > 0 ? `${liveCounts.activeVisitorsCount} direct` : undefined;
    return undefined;
  };

  const getPillarBadge = (pillarId: PillarId): number | undefined => {
    if (pillarId === 'EXEC' && liveCounts.pendingOrdersCount > 0) return liveCounts.pendingOrdersCount;
    if (pillarId === 'TEAM' && liveCounts.openTasksCount > 0) return liveCounts.openTasksCount;
    if (pillarId === 'GROWTH' && liveCounts.activeCarts > 0) return liveCounts.activeCarts;
    return undefined;
  };

  const checkItemActive = (item: MenuItem) => {
    const baseHref = item.href.split('?')[0];
    const hasMoreSpecificSibling = allMenuBaseHrefs.some(
      (h) => h !== baseHref && h.startsWith(`${baseHref}/`) && (pathname === h || pathname.startsWith(`${h}/`))
    );
    const isExactOrSub =
      pathname === baseHref ||
      (baseHref !== '/admin' && pathname.startsWith(`${baseHref}/`) && !hasMoreSpecificSibling);
    return item.href.includes('?') ? false : isExactOrSub;
  };

  const pinnedItems = pinnedHrefs
    .map((href) => ALL_MENU_ITEMS.find((i) => i.href === href))
    .filter((i): i is MenuItem => Boolean(i) && isItemVisible(i as MenuItem));

  const activePillarMeta = PILLARS.find((p) => p.id === activePillar) || PILLARS[0];
  const isCollapsed = isSidebarCollapsed && !isOpen;
  const isRightSide = design.sidebarPosition === 'right';

  const searchResultCount = searchQuery.trim()
    ? ALL_MENU_ITEMS.filter(isItemVisible).filter(matchesSearch).length
    : 0;

  const renderExpandedLink = (
    item: MenuItem,
    index: number,
    showPinControl = true,
    layoutKeyPrefix = 'expanded'
  ) => {
    const isActive = checkItemActive(item);
    const badgeVal = design.sidebarShowBadges !== false ? getBadgeValue(item) : undefined;
    const isPinned = pinnedHrefs.includes(item.href);

    const isSolidDarkActive =
      isActive && (navStyle === 'solid_obsidian' || navStyle === 'monochrome_ink');
    const isIconSpotlightActive = isActive && navStyle === 'icon_spotlight';

    const activePillStyle: React.CSSProperties =
      navStyle === 'solid_obsidian'
        ? {
            backgroundColor: activePillarMeta.accent,
            borderColor: activePillarMeta.accent,
            boxShadow: `0 8px 18px -6px ${activePillarMeta.accent}70`,
          }
        : navStyle === 'monochrome_ink'
        ? {
            backgroundColor: isDark ? '#ffffff' : '#0f172a',
            borderColor: isDark ? '#ffffff' : '#0f172a',
          }
        : navStyle === 'neon_edge'
        ? {
            background: `linear-gradient(90deg, ${activePillarMeta.accent}20 0%, transparent 90%)`,
            borderColor: 'transparent',
          }
        : navStyle === 'glass_capsule'
        ? {
            backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.92)',
            borderColor: `${activePillarMeta.accent}50`,
            boxShadow: '0 4px 14px -4px rgba(15,23,42,0.12), inset 0 1px 0 rgba(255,255,255,0.4)',
          }
        : navStyle === 'underline_editorial'
        ? {
            backgroundColor: 'transparent',
            borderColor: 'transparent',
          }
        : navStyle === 'framed_tile'
        ? {
            backgroundColor: isDark ? 'rgba(15,23,42,0.92)' : '#ffffff',
            borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)',
            boxShadow: '0 4px 12px -4px rgba(15,23,42,0.14)',
          }
        : navStyle === 'floating_dot'
        ? {
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.035)',
            borderColor: 'transparent',
          }
        : navStyle === 'gradient_silk'
        ? {
            background: `linear-gradient(95deg, ${activePillarMeta.accent}28 0%, ${activePillarMeta.accent}09 65%, transparent 100%)`,
            borderColor: `${activePillarMeta.accent}35`,
          }
        : navStyle === 'icon_spotlight'
        ? {
            backgroundColor: 'transparent',
            borderColor: 'transparent',
          }
        : navStyle === 'split_ribbon'
        ? {
            backgroundColor: `${activePillarMeta.accent}18`,
            borderColor: `${activePillarMeta.accent}35`,
          }
        : navStyle === 'outlined_luxury'
        ? {
            backgroundColor: 'transparent',
            borderColor: activePillarMeta.accent,
            boxShadow: `inset 0 0 0 1px ${activePillarMeta.accent}30`,
          }
        : {
            backgroundColor: 'var(--admin-accent-soft, rgba(14, 165, 233, 0.11))',
            borderColor: 'var(--admin-accent-ring, rgba(14, 165, 233, 0.28))',
          };

    const linkTextClass = isActive
      ? isSolidDarkActive
        ? navStyle === 'monochrome_ink' && isDark
          ? 'text-slate-950 font-semibold'
          : 'text-white font-semibold'
        : 'text-slate-950 dark:text-white font-semibold'
      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/55 dark:hover:bg-white/[0.045] font-medium';

    return (
      <motion.div
        key={`${layoutKeyPrefix}-${item.href}-${item.label}-${motionReplayKey}`}
        initial={motionSpec.itemInitial}
        animate={motionSpec.itemAnimate}
        transition={{
          duration: motionSpec.itemDuration,
          delay: Math.min(index * motionSpec.staggerStep, motionSpec.maxDelay),
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <Link
          href={item.href}
          onClick={() => setIsOpen(false)}
          aria-current={isActive ? 'page' : undefined}
          className={`nay-sb-nav-link flex items-center justify-between gap-2 px-2 py-[6px] ${navStyleSpec.pillShapeClass} text-[12.5px] relative transition-colors duration-150 group ${linkTextClass}`}
        >
          {isActive && (
            <>
              <motion.span
                layoutId={`nay-sidebar-${layoutKeyPrefix}-pill`}
                transition={motionSpec.pillTransition}
                className={`absolute inset-0 ${navStyleSpec.pillShapeClass} border`}
                style={activePillStyle}
                aria-hidden="true"
              />

              {/* Style-specific Indicator Bar / Underline / Dot */}
              {(navStyle === 'atelier_pill' || navStyle === 'neon_edge' || navStyle === 'split_ribbon') && (
                <motion.span
                  layoutId={`nay-sidebar-${layoutKeyPrefix}-bar`}
                  transition={motionSpec.pillTransition}
                  className={`absolute left-0 top-1/2 -translate-y-1/2 rounded-r-full z-10 ${
                    navStyle === 'neon_edge'
                      ? 'w-[3.5px] h-5'
                      : navStyle === 'split_ribbon'
                      ? 'w-[4px] h-full rounded-none'
                      : 'w-[3px] h-4'
                  }`}
                  style={{
                    backgroundColor: activePillarMeta.accent,
                    boxShadow:
                      navStyle === 'neon_edge'
                        ? `0 0 12px ${activePillarMeta.accent}`
                        : `0 0 8px ${activePillarMeta.accent}66`,
                  }}
                  aria-hidden="true"
                />
              )}

              {navStyle === 'underline_editorial' && (
                <motion.span
                  layoutId={`nay-sidebar-${layoutKeyPrefix}-bar`}
                  transition={motionSpec.pillTransition}
                  className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full z-10"
                  style={{ backgroundColor: activePillarMeta.accent }}
                  aria-hidden="true"
                />
              )}
            </>
          )}

          <div className="flex items-center gap-2.5 min-w-0 relative z-10">
            <span
              className={`nay-sb-icon-vessel w-7 h-7 ${
                navStyle === 'glass_capsule' ? 'rounded-full' : 'rounded-[9px]'
              } flex items-center justify-center shrink-0 border ${
                isIconSpotlightActive
                  ? 'text-white border-transparent shadow-md'
                  : isSolidDarkActive
                  ? navStyle === 'monochrome_ink' && isDark
                    ? 'bg-slate-900/15 text-slate-950 border-transparent'
                    : 'bg-white/18 text-white border-white/20'
                  : isActive
                  ? 'bg-white dark:bg-[#0d1629] border-sky-500/30 shadow-2xs'
                  : 'bg-slate-100/90 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 border-transparent group-hover:bg-white dark:group-hover:bg-white/[0.08] group-hover:border-slate-200/90 dark:group-hover:border-white/[0.1] group-hover:text-[#0284c7] dark:group-hover:text-[#38bdf8] group-hover:shadow-2xs'
              }`}
              style={
                isIconSpotlightActive
                  ? {
                      backgroundColor: activePillarMeta.accent,
                      boxShadow: `0 6px 14px -4px ${activePillarMeta.accent}88`,
                    }
                  : isActive && !isSolidDarkActive
                  ? { color: activePillarMeta.accent }
                  : undefined
              }
            >
              {item.icon}
            </span>
            <span className="nay-sb-label-glide truncate">{item.label}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0 relative z-10">
            {isActive && navStyle === 'floating_dot' && (
              <span
                className="nay-sb-live-radar w-2 h-2 rounded-full mr-0.5"
                style={{ backgroundColor: activePillarMeta.accent, color: activePillarMeta.accent }}
                aria-hidden="true"
              />
            )}

            {badgeVal !== undefined && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md leading-none tabular-nums inline-flex items-center gap-1 ${
                  item.badgeKey === 'live'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
                    : isSolidDarkActive
                    ? 'bg-white/20 text-white'
                    : isActive
                    ? 'text-white shadow-2xs'
                    : 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20'
                }`}
                style={
                  isActive && !isSolidDarkActive && item.badgeKey !== 'live'
                    ? { backgroundColor: activePillarMeta.accent }
                    : undefined
                }
              >
                {item.badgeKey === 'live' && (
                  <span className="nay-sb-live-radar w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
                <span>{badgeVal}</span>
              </span>
            )}

            {showPinControl ? (
              <button
                type="button"
                onClick={(e) => togglePin(item.href, e)}
                title={isPinned ? 'Retirer des raccourcis' : 'Épingler en accès rapide'}
                aria-label={isPinned ? 'Retirer des raccourcis' : 'Épingler en accès rapide'}
                className={`w-6 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                  isSolidDarkActive
                    ? 'text-white/75 opacity-0 group-hover:opacity-100 hover:bg-white/15'
                    : isPinned
                    ? 'text-[#0284c7] dark:text-[#38bdf8] opacity-0 group-hover:opacity-100 hover:bg-sky-500/15'
                    : 'text-slate-400 opacity-0 group-hover:opacity-100 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.08]'
                }`}
              >
                {isPinned ? <PinOff size={11.5} /> : <Pin size={11.5} />}
              </button>
            ) : (
              <ChevronRight
                size={12}
                className="text-slate-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150"
              />
            )}
          </div>
        </Link>
      </motion.div>
    );
  };

  return (
    <>
      {/* ── PHONE-EXCLUSIVE LUXURY EDITORIAL NAVIGATION SHEET (< 1024px) ── */}
      <AnimatePresence>
        {isOpen && (
          <div className="lg:hidden fixed inset-0 z-[70] flex">
            {/* Soft Frosted Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-950/50 dark:bg-black/75 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
            />

            {/* Full-Width Bespoke Phone Navigation Drawer (No Desktop Spine!) */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 390, damping: 36 }}
              className="relative z-10 w-[min(360px,90vw)] h-[100dvh] bg-[#f8fafc] dark:bg-[#080d1a] border-r border-slate-200/90 dark:border-white/[0.09] rounded-r-[30px] shadow-[20px_0_60px_rgba(15,23,42,0.22)] dark:shadow-[20px_0_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden select-none"
              style={{
                paddingTop: 'env(safe-area-inset-top)',
                paddingBottom: 'env(safe-area-inset-bottom)',
              }}
              aria-label="Navigation Mobile Maison NAY"
            >
              {/* 1. Editorial Operator Identity Header */}
              <div className="px-5 pt-4 pb-3.5 bg-white dark:bg-[#0c1324] border-b border-slate-200/75 dark:border-white/[0.07] shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href="/admin/profile"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 min-w-0"
                  >
                    <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0ea5e9] to-[#0284c7] text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-[0_8px_18px_-6px_rgba(14,165,233,0.6)] overflow-hidden">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <span>{getInitials(user?.name)}</span>
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0c1324]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0284c7] dark:text-[#38bdf8]">
                        Maison NAY · Console
                      </div>
                      <div className="text-[15px] font-extrabold text-slate-900 dark:text-white truncate leading-tight">
                        {user?.name || 'Administrateur'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {user?.isOwner ? 'Direction Générale' : user?.role || 'Opérateur'}
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Fermer le menu"
                    className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
                  >
                    <X size={17} />
                  </button>
                </div>

                {/* Live Search Bar */}
                <div className="mt-3.5 relative">
                  <SearchAnimIcon
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un module..."
                    className="w-full h-10 pl-9 pr-8 rounded-2xl bg-slate-100/90 dark:bg-[#070b14] border border-slate-200/80 dark:border-white/[0.09] text-[15px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Horizontal Swipeable Domain Segment Tabs (Replaces Desktop Side Spine!) */}
                {!searchQuery.trim() && (
                  <div className="mt-3 flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 -mx-1 px-1">
                    {PILLARS.map((pillar) => {
                      const active = activePillar === pillar.id;
                      const badge = getPillarBadge(pillar.id);
                      return (
                        <button
                          key={`mob-tab-${pillar.id}`}
                          type="button"
                          onClick={() => setActivePillar(pillar.id)}
                          className={`relative px-3.5 h-8.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'text-white'
                              : 'bg-slate-100/90 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="nay-mob-drawer-seg"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-full bg-[#0ea5e9] shadow-[0_6px_14px_-4px_rgba(14,165,233,0.65)]"
                            />
                          )}
                          <span className="relative z-10">{pillar.shortLabel}</span>
                          {badge !== undefined && (
                            <span
                              className={`relative z-10 text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded-full leading-none ${
                                active
                                  ? 'bg-white/25 text-white'
                                  : 'bg-[#0ea5e9]/15 text-[#0284c7] dark:text-[#38bdf8]'
                              }`}
                            >
                              {badge > 99 ? '99+' : badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Scrollable Inset iOS-Style Module List */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {searchQuery.trim() ? (
                  <div className="rounded-2xl bg-white dark:bg-[#0c1324] border border-slate-200/80 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
                    {ALL_MENU_ITEMS.filter(isItemVisible).filter(matchesSearch).length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-400">
                        Aucun module pour « {searchQuery} »
                      </div>
                    ) : (
                      ALL_MENU_ITEMS.filter(isItemVisible)
                        .filter(matchesSearch)
                        .map((item) => {
                          const isActive = checkItemActive(item);
                          const badgeVal = getBadgeValue(item);
                          return (
                            <Link
                              key={`mob-search-${item.href}`}
                              href={item.href}
                              onClick={() => setIsOpen(false)}
                              className={`flex items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                                isActive
                                  ? 'bg-sky-500/[0.09] text-[#0284c7] dark:text-[#38bdf8]'
                                  : 'text-slate-800 dark:text-slate-200 active:bg-slate-50 dark:active:bg-white/[0.04]'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    isActive
                                      ? 'bg-[#0ea5e9] text-white'
                                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {item.icon}
                                </span>
                                <span className="text-[13.5px] font-semibold truncate">{item.label}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {badgeVal !== undefined && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#0ea5e9] text-white text-[10px] font-bold tabular-nums">
                                    {badgeVal}
                                  </span>
                                )}
                                <ChevronRight size={15} className="text-slate-300 dark:text-slate-600" />
                              </div>
                            </Link>
                          );
                        })
                    )}
                  </div>
                ) : (
                  <>
                    {/* Pinned Quick Chips */}
                    {pinnedItems.length > 0 && (
                      <div className="space-y-2">
                        <div className="px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                          Accès Épinglés
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {pinnedItems.map((pin) => {
                            const isActive = checkItemActive(pin);
                            return (
                              <Link
                                key={`mob-pin-${pin.href}`}
                                href={pin.href}
                                onClick={() => setIsOpen(false)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                                  isActive
                                    ? 'bg-[#0ea5e9] text-white border-[#0ea5e9]'
                                    : 'bg-white dark:bg-[#0c1324] text-slate-700 dark:text-slate-200 border-slate-200/85 dark:border-white/[0.08]'
                                }`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75" />
                                <span>{pin.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Active Pillar Grouped Inset Cards */}
                    {MENU_GROUPS.filter((g) => g.pillar === activePillar).map((group) => {
                      const visibleItems = group.items.filter(isItemVisible);
                      if (visibleItems.length === 0) return null;
                      return (
                        <div key={`mob-grp-${group.key}`} className="space-y-2">
                          <div className="px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                            {group.label}
                          </div>
                          <div className="rounded-2xl bg-white dark:bg-[#0c1324] border border-slate-200/85 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden shadow-2xs">
                            {visibleItems.map((item) => {
                              const isActive = checkItemActive(item);
                              const badgeVal = getBadgeValue(item);
                              return (
                                <Link
                                  key={`mob-item-${item.href}`}
                                  href={item.href}
                                  onClick={() => setIsOpen(false)}
                                  className={`flex items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                                    isActive
                                      ? 'bg-sky-500/[0.08] text-[#0284c7] dark:text-[#38bdf8]'
                                      : 'text-slate-800 dark:text-slate-200 active:bg-slate-50 dark:active:bg-white/[0.04]'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span
                                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                        isActive
                                          ? 'bg-[#0ea5e9] text-white shadow-xs'
                                          : 'bg-slate-100/90 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {item.icon}
                                    </span>
                                    <span className="text-[13.5px] font-semibold truncate">{item.label}</span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {badgeVal !== undefined && (
                                      <span className="px-2 py-0.5 rounded-full bg-[#0ea5e9]/15 text-[#0284c7] dark:text-[#38bdf8] text-[10.5px] font-bold tabular-nums">
                                        {badgeVal}
                                      </span>
                                    )}
                                    <ChevronRight size={15} className="text-slate-300 dark:text-slate-600" />
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>

              {/* 3. Clean 4-Action Footer Utility Strip */}
              <div className="px-4 py-3 bg-white dark:bg-[#0c1324] border-t border-slate-200/80 dark:border-white/[0.08] grid grid-cols-4 gap-2 shrink-0">
                <Link
                  href="/"
                  target="_blank"
                  onClick={() => setIsOpen(false)}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
                >
                  <StorefrontAnimIcon size={16} className="text-[#0ea5e9]" />
                  <span className="text-[10px] font-bold">Vitrine</span>
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer"
                >
                  {isDark ? (
                    <SunAnimIcon size={16} className="text-[#38bdf8]" />
                  ) : (
                    <MoonAnimIcon size={16} className="text-[#0ea5e9]" />
                  )}
                  <span className="text-[10px] font-bold">{isDark ? 'Clair' : 'Sombre'}</span>
                </button>
                <Link
                  href="/admin/settings"
                  onClick={() => setIsOpen(false)}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
                >
                  <SettingsGearAnimIcon size={16} className="text-[#0ea5e9]" />
                  <span className="text-[10px] font-bold">Réglages</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 active:scale-95 transition-transform cursor-pointer"
                >
                  <LogoutAnimIcon size={16} />
                  <span className="text-[10px] font-bold">Quitter</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── DESKTOP DUAL-RAIL KINETIC ATELIER SIDEBAR (>= 1024px ONLY) ── */}
      <aside
        ref={asideRef}
        onMouseMove={handleAsideMouseMove}
        onMouseLeave={() => {
          handleTooltipLeave();
          scheduleFlyoutClose();
        }}
        style={
          design.sidebarTone !== 'minimal_border'
            ? {
                backdropFilter: `blur(${design.glassBlurPx ?? 24}px) saturate(210%)`,
                WebkitBackdropFilter: `blur(${design.glassBlurPx ?? 24}px) saturate(210%)`,
              }
            : undefined
        }
        className={`admin-sidebar backdrop-blur-2xl hidden lg:flex ${
          isCollapsed ? 'lg:w-[70px]' : 'lg:w-[var(--admin-sidebar-w,288px)]'
        } lg:h-[calc(100vh-1.5rem)] lg:rounded-none fixed ${
          isRightSide ? 'lg:left-auto lg:right-3' : 'lg:left-3'
        } lg:top-3 lg:bottom-3 z-40 select-none overflow-hidden transition-[width,transform] duration-200 ease-out`}
      >
        {/* Hardware-accelerated pointer spotlight overlay */}
        <div className="nay-sb-spotlight" aria-hidden="true" />

        {isCollapsed ? (
          /* ── COLLAPSED MAGNETIC PILLAR DOCK (70px — KINETIC & FLYOUT-ENABLED) ── */
          <div className="w-full h-full flex flex-col relative z-10">
            {/* Top Orbiting Monogram & Search */}
            <div className="px-2 pt-3 pb-2.5 flex flex-col items-center gap-2 relative z-10 shrink-0">
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  handleTooltipLeave();
                  setFlyoutPillar(null);
                  toggleSidebar();
                }}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, 'Maison NAY · Ouvrir le Studio');
                }}
                onMouseLeave={handleTooltipLeave}
                className="nay-sb-emblem-orbit w-10 h-10 rounded-[13px] bg-gradient-to-br from-slate-50 to-white dark:from-[#0f172a] dark:to-[#070b14] border border-slate-200/90 dark:border-sky-400/25 shadow-xs cursor-pointer relative flex items-center justify-center p-1.5"
                aria-label="Agrandir la barre latérale"
              >
                <Image src="/images/nay/nay-emblem.png" alt="NAY" width={21} height={21} className="object-contain" priority />
                <span className="nay-sb-live-radar absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 text-emerald-500 border-2 border-white dark:border-[#0a0f1d]" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={handleExpandAndSearch}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, 'Rechercher un module (Alt+F)');
                }}
                onMouseLeave={handleTooltipLeave}
                className="group w-10 h-8 rounded-xl text-slate-400 hover:text-[#0284c7] dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Rechercher dans le menu"
              >
                <SearchAnimIcon size={16} />
              </motion.button>
            </div>

            <div className="mx-3.5 h-px bg-slate-200/75 dark:bg-white/[0.07] shrink-0" />

            {/* Middle Dock: Pinned Quick-Launch + 5 Interactive Workspace Pillars */}
            <nav
              onScroll={() => {
                handleTooltipLeave();
                setFlyoutPillar(null);
              }}
              className="flex-1 px-2 py-2.5 overflow-y-auto overflow-x-hidden shopify-nav-scrollbar min-h-0 flex flex-col items-center gap-1.5"
            >
              {/* Pinned / Core Direct Shortcuts */}
              {pinnedItems.slice(0, 4).map((item) => {
                const isActive = checkItemActive(item);
                const badgeVal = design.sidebarShowBadges !== false ? getBadgeValue(item) : undefined;
                return (
                  <Link
                    key={`dock-pin-${item.href}`}
                    href={item.href}
                    onClick={() => {
                      setIsOpen(false);
                      handleTooltipLeave();
                      setFlyoutPillar(null);
                    }}
                    onMouseEnter={(e) => {
                      setFlyoutPillar(null);
                      handleTooltipEnter(e, item.label, badgeVal);
                    }}
                    onMouseLeave={handleTooltipLeave}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={item.label}
                    className={`w-10 h-10 rounded-[13px] flex items-center justify-center relative transition-all duration-150 group ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-[#0284c7] dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {isActive && (
                      <>
                        <motion.span
                          layoutId="nay-sidebar-dock-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-[13px] shadow-[0_6px_16px_-4px_rgba(14,165,233,0.45)]"
                          style={{ backgroundColor: activePillarMeta.accent }}
                          aria-hidden="true"
                        />
                        <motion.span
                          layoutId="nay-sidebar-dock-bar"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute -left-[12px] top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                          style={{ backgroundColor: activePillarMeta.accent }}
                          aria-hidden="true"
                        />
                      </>
                    )}
                    <span className="relative z-10 transition-transform duration-200 group-hover:scale-110">
                      {item.icon}
                    </span>
                    {badgeVal !== undefined && (
                      <span
                        className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ${
                          isActive ? 'ring-[#0284c7] bg-white' : 'ring-white dark:ring-[#0a0f1d]'
                        } ${item.badgeKey === 'live' ? 'bg-emerald-500 nay-sb-live-radar text-emerald-500' : isActive ? 'bg-white' : 'bg-[#0ea5e9]'}`}
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}

              {/* Architectural Divider */}
              <div className="w-6 flex items-center justify-center py-1">
                <span className="w-full h-px bg-slate-200/80 dark:bg-white/[0.09]" />
              </div>

              {/* 5 Workspace Pillar Launchers with Color Identity + Hover Flyout Menu */}
              {PILLARS.map((pillar) => {
                const isCurrentPillar = activePillar === pillar.id;
                const isFlyoutOpen = flyoutPillar?.pillarId === pillar.id;
                const pillarBadge = design.sidebarShowBadges !== false ? getPillarBadge(pillar.id) : undefined;
                return (
                  <motion.button
                    key={`dock-pillar-${pillar.id}`}
                    type="button"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.94 }}
                    onMouseEnter={(e) => {
                      cancelFlyoutClose();
                      handleTooltipLeave();
                      const rect = e.currentTarget.getBoundingClientRect();
                      setFlyoutPillar({
                        pillarId: pillar.id,
                        top: Math.min(Math.max(84, rect.top), window.innerHeight - 360),
                      });
                    }}
                    onClick={(e) => {
                      cancelFlyoutClose();
                      setActivePillar(pillar.id);
                      const rect = e.currentTarget.getBoundingClientRect();
                      setFlyoutPillar((prev) =>
                        prev?.pillarId === pillar.id
                          ? null
                          : {
                              pillarId: pillar.id,
                              top: Math.min(Math.max(84, rect.top), window.innerHeight - 360),
                            }
                      );
                    }}
                    aria-label={`${pillar.label} — ouvrir le menu`}
                    className={`group w-10 h-10 rounded-[13px] flex items-center justify-center relative transition-all duration-150 cursor-pointer border ${
                      isFlyoutOpen
                        ? 'bg-[#0ea5e9] text-white border-[#0ea5e9] shadow-[0_6px_16px_-4px_rgba(14,165,233,0.45)]'
                        : isCurrentPillar
                        ? 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/25'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0284c7] dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="relative z-10">{pillar.icon}</span>
                    {pillarBadge !== undefined && !isFlyoutOpen && (
                      <span
                        className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-white text-[9px] font-bold flex items-center justify-center tabular-nums shadow-xs"
                        style={{ backgroundColor: SKY_ACCENT }}
                      >
                        {pillarBadge > 99 ? '99+' : pillarBadge}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </nav>

            <div className="mx-3.5 h-px bg-slate-200/75 dark:bg-white/[0.07] shrink-0" />

            {/* Bottom Utility Cluster */}
            <div className="p-2 py-2.5 flex flex-col items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleTooltipLeave();
                  setFlyoutPillar(null);
                  toggleSidebar();
                }}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, 'Déplier le Studio');
                }}
                onMouseLeave={handleTooltipLeave}
                className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.07] text-slate-400 hover:text-[#0284c7] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Déplier la navigation"
              >
                <PanelLeft size={16} strokeWidth={1.85} />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, isDark ? 'Mode Clair' : 'Mode Sombre');
                }}
                onMouseLeave={handleTooltipLeave}
                className="group w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.07] text-slate-400 hover:text-[#0284c7] dark:hover:text-[#38bdf8] flex items-center justify-center transition-colors cursor-pointer"
                aria-label={isDark ? 'Passer en Mode Clair' : 'Passer en Mode Sombre'}
              >
                {isDark ? <SunAnimIcon size={16} className="text-[#38bdf8]" /> : <MoonAnimIcon size={16} />}
              </button>

              <Link
                href="/admin/appearance"
                onClick={() => {
                  setIsOpen(false);
                  handleTooltipLeave();
                  setFlyoutPillar(null);
                }}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, 'Mon Apparence & Design');
                }}
                onMouseLeave={handleTooltipLeave}
                className={`group w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                  pathname === '/admin/appearance'
                    ? 'bg-[#0ea5e9] text-white'
                    : 'text-slate-400 hover:text-[#0284c7] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.07]'
                }`}
                aria-label="Mon Apparence"
              >
                <PaletteAnimIcon size={16} />
              </Link>

              <Link
                href="/admin/profile"
                onClick={() => {
                  setIsOpen(false);
                  handleTooltipLeave();
                  setFlyoutPillar(null);
                }}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, user?.name || 'Mon Profil');
                }}
                onMouseLeave={handleTooltipLeave}
                className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center text-[11px] font-bold hover:scale-105 transition-transform relative my-1 ring-2 ring-slate-200 dark:ring-white/15"
                aria-label="Mon Profil"
              >
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover rounded-full" />
                ) : (
                  <span>{getInitials(user?.name)}</span>
                )}
                <span className="nay-sb-live-radar absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 text-emerald-500 border-2 border-white dark:border-[#0a0f1d] rounded-full" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                onMouseEnter={(e) => {
                  setFlyoutPillar(null);
                  handleTooltipEnter(e, 'Déconnexion');
                }}
                onMouseLeave={handleTooltipLeave}
                className="group w-9 h-8 rounded-xl hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Déconnexion"
              >
                <LogoutAnimIcon size={16} />
              </button>
            </div>
          </div>
        ) : (
          /* ── EXPANDED DUAL-RAIL KINETIC STUDIO (60px Obsidian Spine + 228px Panel) ── */
          <div className="flex w-full h-full relative z-10">
            {/* LEFT SPINE (60px): Sculpted Matte Obsidian Rail with Cursor Specular Shimmer */}
            <div className="nay-sidebar-spine w-[60px] shrink-0 h-full bg-[#090d16] dark:bg-[#050811] border-r border-slate-900/90 dark:border-white/[0.06] flex flex-col items-center py-3 justify-between transition-colors duration-200 relative overflow-hidden">
              <div className="nay-sb-spine-glow" aria-hidden="true" />

              <div className="flex flex-col items-center gap-3 w-full relative z-10">
                {/* Orbiting Maison NAY Emblem */}
                <Link
                  href="/admin"
                  onClick={() => setIsOpen(false)}
                  onMouseEnter={(e) => handleTooltipEnter(e, 'Maison NAY Parfums · Accueil')}
                  onMouseLeave={handleTooltipLeave}
                  className="nay-sb-emblem-orbit w-10 h-10 rounded-[13px] bg-white/[0.07] dark:bg-[#0d1526] border border-white/[0.12] dark:border-sky-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:scale-105 transition-transform flex items-center justify-center p-1.5 relative"
                >
                  <Image src="/images/nay/nay-emblem.png" alt="NAY" width={20} height={20} className="object-contain" priority />
                  <span className="nay-sb-live-radar absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 text-emerald-500 border-2 border-[#090d16] dark:border-[#050811]" />
                </Link>

                <div className="w-6 h-px bg-white/[0.08]" />

                {/* 5 Sculptural Spine Pillars with Micro-Labels & Color Signature */}
                <div className="flex flex-col items-center gap-1.5 w-full px-1.5">
                  {PILLARS.map((spine) => {
                    const isSelected = activePillar === spine.id && !searchQuery.trim();
                    const spineBadge = design.sidebarShowBadges !== false ? getPillarBadge(spine.id) : undefined;
                    return (
                      <motion.button
                        key={spine.id}
                        type="button"
                        whileHover={{ scale: motionSpec.hoverScale }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setSearchQuery('');
                          setActivePillar(spine.id);
                        }}
                        onMouseEnter={(e) =>
                          handleTooltipEnter(e, spine.label, spineBadge, SKY_ACCENT_HEX)
                        }
                        onMouseLeave={handleTooltipLeave}
                        aria-label={spine.label}
                        className={`group w-10 h-10 rounded-xl flex items-center justify-center relative transition-colors cursor-pointer ${
                          isSelected
                            ? 'text-white'
                            : 'text-slate-400 hover:text-white hover:bg-white/[0.07]'
                        }`}
                      >
                        {isSelected && (
                          <>
                            <motion.span
                              layoutId="nay-spine-active-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-xl shadow-[0_8px_18px_-6px_rgba(14,165,233,0.55)]"
                              style={{ backgroundColor: SKY_ACCENT }}
                              aria-hidden="true"
                            />
                            <motion.span
                              layoutId="nay-spine-active-edge"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute -left-[7px] top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                              aria-hidden="true"
                            />
                          </>
                        )}
                        <span className="relative z-10">{spine.icon}</span>
                        {spineBadge !== undefined && !isSelected && (
                          <span
                            className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full text-white text-[8.5px] font-bold flex items-center justify-center tabular-nums shadow-xs"
                            style={{ backgroundColor: SKY_ACCENT }}
                          >
                            {spineBadge > 99 ? '99' : spineBadge}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Spine Controls */}
              <div className="flex flex-col items-center gap-1 w-full px-1.5 relative z-10">
                <div className="w-6 h-px bg-white/[0.08] mb-1" />

                <Link
                  href="/"
                  target="_blank"
                  onMouseEnter={(e) => handleTooltipEnter(e, 'Ouvrir la boutique')}
                  onMouseLeave={handleTooltipLeave}
                  className="group w-9 h-9 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors"
                  aria-label="Vitrine Boutique"
                >
                  <StorefrontAnimIcon size={16} />
                </Link>

                <button
                  type="button"
                  onClick={toggleTheme}
                  onMouseEnter={(e) => handleTooltipEnter(e, isDark ? 'Passer en Mode Clair' : 'Passer en Mode Sombre')}
                  onMouseLeave={handleTooltipLeave}
                  className="group w-9 h-9 rounded-xl text-slate-400 hover:text-[#38bdf8] hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={isDark ? 'Passer en Mode Clair' : 'Passer en Mode Sombre'}
                >
                  {isDark ? <SunAnimIcon size={16} className="text-[#38bdf8]" /> : <MoonAnimIcon size={16} />}
                </button>

                <Link
                  href="/admin/appearance"
                  onClick={() => setIsOpen(false)}
                  onMouseEnter={(e) => handleTooltipEnter(e, 'Mon Apparence & Design')}
                  onMouseLeave={handleTooltipLeave}
                  className={`group w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                    pathname === '/admin/appearance'
                      ? 'bg-[#0ea5e9] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.08]'
                  }`}
                  aria-label="Mon Apparence"
                >
                  <PaletteAnimIcon size={16} />
                </Link>

                <Link
                  href="/admin/settings"
                  onClick={() => setIsOpen(false)}
                  onMouseEnter={(e) => handleTooltipEnter(e, 'Paramètres Boutique')}
                  onMouseLeave={handleTooltipLeave}
                  className={`group w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                    pathname === '/admin/settings'
                      ? 'bg-[#0ea5e9] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.08]'
                  }`}
                  aria-label="Paramètres"
                >
                  <SettingsGearAnimIcon size={16} />
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  onMouseEnter={(e) => handleTooltipEnter(e, 'Déconnexion')}
                  onMouseLeave={handleTooltipLeave}
                  className="group w-9 h-9 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Déconnexion"
                >
                  <LogoutAnimIcon size={16} />
                </button>
              </div>
            </div>

            {/* RIGHT CURATED ATELIER PANEL (228px) */}
            <div className="flex-1 min-w-0 h-full flex flex-col">
              {/* Animated Pillar Masthead */}
              <div className="px-3.5 pt-3.5 pb-3 space-y-2.5 shrink-0">
                <div className="flex items-start justify-between gap-2">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={searchQuery.trim() ? 'search-header' : activePillarMeta.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#0ea5e9]" />
                        <span>MAISON NAY</span>
                      </div>
                      <h2 className="text-[14px] font-bold tracking-tight text-slate-950 dark:text-white truncate mt-0.5">
                        {searchQuery.trim() ? 'Recherche globale' : activePillarMeta.label}
                      </h2>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5 tabular-nums">
                        {searchQuery.trim()
                          ? `${searchResultCount} résultat${searchResultCount > 1 ? 's' : ''} sur 5 pôles`
                          : activePillarMeta.subtitle}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center gap-1 shrink-0">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={toggleSidebar}
                      className="hidden lg:flex w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.07] text-slate-400 hover:text-slate-900 dark:hover:text-white items-center justify-center transition-colors cursor-pointer"
                      title="Passer en dock icônes"
                      aria-label="Réduire la barre latérale"
                    >
                      <PanelLeftClose size={14.5} strokeWidth={1.9} />
                    </motion.button>

                    {isOpen && (
                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="lg:hidden w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                        aria-label="Fermer le menu"
                      >
                        <X size={15} strokeWidth={1.85} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Operational Quick-Jump Strip */}
                {!searchQuery.trim() &&
                  (liveCounts.activeVisitorsCount > 0 ||
                    liveCounts.pendingOrdersCount > 0 ||
                    liveCounts.openSavCount > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {liveCounts.activeVisitorsCount > 0 && (
                        <Link
                          href="/admin/analytics"
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 transition-colors tabular-nums"
                        >
                          <span className="nay-sb-live-radar w-1.5 h-1.5 rounded-full bg-emerald-500 text-emerald-500" />
                          <span>{liveCounts.activeVisitorsCount} en ligne</span>
                        </Link>
                      )}
                      {liveCounts.pendingOrdersCount > 0 && (
                        <Link
                          href="/admin/orders"
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/20 text-[10px] font-semibold text-[#0284c7] dark:text-[#38bdf8] transition-colors tabular-nums"
                        >
                          <span>{liveCounts.pendingOrdersCount} cmd</span>
                        </Link>
                      )}
                      {liveCounts.openSavCount > 0 && (
                        <Link
                          href="/admin/sav"
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 text-[10px] font-semibold text-amber-700 dark:text-amber-400 transition-colors tabular-nums"
                        >
                          <span>{liveCounts.openSavCount} SAV</span>
                        </Link>
                      )}
                    </div>
                  )}

                {/* Sculpted Search Filter with Animated Focus Halo */}
                {design.sidebarShowSearch !== false && (
                  <div
                    className={`group relative flex items-center rounded-xl transition-all duration-200 ${
                      isSearchFocused
                        ? 'ring-2 ring-sky-500/25 shadow-[0_4px_14px_-4px_rgba(14,165,233,0.22)]'
                        : ''
                    }`}
                  >
                    <SearchAnimIcon
                      size={13.5}
                      className={`absolute left-2.5 pointer-events-none transition-colors ${
                        isSearchFocused ? 'text-[#0ea5e9]' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onFocus={() => setIsSearchFocused(true)}
                      onBlur={() => setIsSearchFocused(false)}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un module..."
                      className="w-full h-8 pl-8 pr-10 rounded-xl bg-slate-100/80 dark:bg-[#060911] border border-slate-200/80 dark:border-white/[0.08] focus:border-[#0ea5e9] dark:focus:border-[#38bdf8] focus:bg-white dark:focus:bg-[#0a101d] focus:outline-none text-[12px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                        aria-label="Effacer la recherche"
                      >
                        <X size={12} />
                      </button>
                    ) : (
                      <kbd className="absolute right-2 text-[9px] font-semibold px-1 py-0.5 rounded bg-white/80 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-400 dark:text-slate-500 pointer-events-none">
                        Alt+F
                      </kbd>
                    )}
                  </div>
                )}
              </div>

              <div className="mx-3.5 h-px bg-slate-200/70 dark:bg-white/[0.06] shrink-0" />

              {/* Navigation Content with Animated Pillar Cascade */}
              <nav
                onScroll={handleTooltipLeave}
                className="flex-1 px-2.5 py-2.5 overflow-y-auto overflow-x-hidden shopify-nav-scrollbar min-h-0 space-y-4"
              >
                {/* Personal Pinned Favorites Strip */}
                {!searchQuery.trim() && pinnedItems.length > 0 && activePillar !== 'EXEC' && (
                  <div>
                    <div className="flex items-center justify-between px-2 pb-1.5">
                      <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                        <Pin size={9.5} style={{ color: activePillarMeta.accent }} />
                        <span>Épinglés</span>
                      </span>
                      <span className="text-[9.5px] text-slate-400 dark:text-slate-600 tabular-nums">
                        {pinnedItems.length}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      {pinnedItems.map((item, idx) => renderExpandedLink(item, idx, true, 'pinned'))}
                    </div>
                  </div>
                )}

                {/* Curated Collapsible Groups for Active Pillar (or Cross-Pillar Search Results) */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${searchQuery.trim() ? `search-${searchQuery.trim()}` : activePillar}-${motionReplayKey}`}
                    initial={motionSpec.panelInitial}
                    animate={motionSpec.panelAnimate}
                    exit={motionSpec.panelExit}
                    transition={motionSpec.panelTransition}
                    className="space-y-4"
                  >
                    {MENU_GROUPS.map((group) => {
                      const visibleItems = group.items.filter(isItemVisible).filter(matchesSearch);
                      if (visibleItems.length === 0) return null;
                      if (!searchQuery.trim() && group.pillar !== activePillar) {
                        return null;
                      }
                      const isGroupCollapsed = !searchQuery.trim() && Boolean(collapsedGroups[group.key]);

                      return (
                        <div key={group.key}>
                          <button
                            type="button"
                            onClick={() => toggleGroupCollapse(group.key)}
                            className="w-full flex items-center gap-2 px-2 pb-1.5 group/hdr cursor-pointer"
                          >
                            <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500 group-hover/hdr:text-slate-700 dark:group-hover/hdr:text-slate-300 transition-colors shrink-0">
                              {group.label}
                            </span>
                            <div className="h-px flex-1 bg-gradient-to-r from-slate-200/80 dark:from-white/[0.07] to-transparent" />
                            <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-600 tabular-nums">
                              {visibleItems.length}
                            </span>
                            <ChevronDown
                              size={11}
                              className={`text-slate-400 transition-transform duration-200 ${
                                isGroupCollapsed ? '-rotate-90' : 'rotate-0'
                              }`}
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {!isGroupCollapsed && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-0.5 pt-0.5">
                                  {visibleItems.map((item, idx) =>
                                    renderExpandedLink(item, idx, true, 'expanded')
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>

                {searchQuery.trim() &&
                  MENU_GROUPS.every((g) => g.items.filter(isItemVisible).filter(matchesSearch).length === 0) && (
                    <div className="px-3 py-8 text-center space-y-1">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Aucun module trouvé</p>
                      <p className="text-[11px] text-slate-400">Essayez un autre mot-clé.</p>
                    </div>
                  )}
              </nav>

              {/* Sculpted Operator Profile Footer */}
              {design.sidebarShowFooter !== false && (
                <>
                  <div className="mx-3.5 h-px bg-slate-200/70 dark:bg-white/[0.06] shrink-0" />
                  <div className="p-2.5 shrink-0">
                    <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50/90 dark:bg-[#070a12] border border-slate-200/80 dark:border-white/[0.07] hover:border-sky-500/30 transition-colors">
                      <Link
                        href="/admin/profile"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 group"
                      >
                        <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center text-[11px] font-bold shrink-0 relative ring-2 ring-slate-200 dark:ring-white/15 group-hover:scale-105 transition-transform">
                          {user?.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover rounded-full" />
                          ) : (
                            <span>{getInitials(user?.name)}</span>
                          )}
                          <span className="nay-sb-live-radar absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 text-emerald-500 border-2 border-white dark:border-[#070a12] rounded-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-bold text-slate-900 dark:text-white truncate group-hover:text-[#0284c7] dark:group-hover:text-[#38bdf8] transition-colors">
                            {user?.name || 'AYOUB AIT YAHYA'}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-none mt-0.5 truncate">
                            {user?.isOwner ? 'Propriétaire · En ligne' : user?.role || 'Administrateur'}
                          </p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setIsStudioPopoverOpen((prev) => !prev)}
                        title="12 Styles & 12 Animations Sidebar"
                        aria-label="Ouvrir le studio styles et animations de la barre latérale"
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          isStudioPopoverOpen
                            ? 'bg-slate-900 dark:bg-[#0ea5e9] text-white'
                            : 'text-slate-400 hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:bg-slate-200/70 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        <SlidersHorizontal size={14} />
                      </button>

                      <Link
                        href="/admin/appearance"
                        onClick={() => setIsOpen(false)}
                        title="Personnaliser tout le design"
                        className="group w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors shrink-0"
                      >
                        <PaletteAnimIcon size={14.5} />
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Portaled Collapsed-Mode Floating Glass Pillar Flyout Menu */}
      {mounted &&
        isCollapsed &&
        createPortal(
          <AnimatePresence>
            {flyoutPillar && (() => {
              const pMeta = PILLARS.find((p) => p.id === flyoutPillar.pillarId);
              const groups = MENU_GROUPS.filter((g) => g.pillar === flyoutPillar.pillarId);
              if (!pMeta) return null;
              return (
                <motion.div
                  key={`flyout-${flyoutPillar.pillarId}`}
                  initial={{ opacity: 0, x: isRightSide ? 10 : -10, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: isRightSide ? 6 : -6, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  onMouseEnter={cancelFlyoutClose}
                  onMouseLeave={scheduleFlyoutClose}
                  style={{ top: flyoutPillar.top }}
                  className={`hidden lg:flex flex-col fixed ${
                    isRightSide ? 'right-[90px]' : 'left-[90px]'
                  } z-[95] w-[268px] max-h-[72vh] rounded-2xl bg-white/95 dark:bg-[#0b0f18]/96 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.1] shadow-[0_24px_60px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden`}
                >
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#070a11] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]" />
                        <span>MAISON NAY</span>
                      </div>
                      <div className="text-[13px] font-bold text-slate-950 dark:text-white mt-0.5">
                        {pMeta.label}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePillar(pMeta.id);
                        setFlyoutPillar(null);
                        setSidebarCollapsed(false);
                      }}
                      title="Ouvrir ce pôle dans le studio"
                      className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowUpRight size={14} />
                    </button>
                  </div>

                  <div className="p-2 overflow-y-auto shopify-nav-scrollbar space-y-3">
                    {groups.map((grp) => {
                      const items = grp.items.filter(isItemVisible);
                      if (items.length === 0) return null;
                      return (
                        <div key={`fly-${grp.key}`}>
                          <div className="px-2 pb-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                            {grp.label}
                          </div>
                          <div className="space-y-0.5">
                            {items.map((item, idx) => {
                              const isActive = checkItemActive(item);
                              const badgeVal = design.sidebarShowBadges !== false ? getBadgeValue(item) : undefined;
                              return (
                                <motion.div
                                  key={`fly-item-${item.href}`}
                                  initial={{ opacity: 0, x: -5 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ duration: 0.14, delay: Math.min(idx * 0.02, 0.14) }}
                                >
                                  <Link
                                    href={item.href}
                                    onClick={() => setFlyoutPillar(null)}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[12.5px] transition-colors group ${
                                      isActive
                                        ? 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] font-semibold'
                                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-white/[0.05] hover:text-slate-950 dark:hover:text-white font-medium'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="nay-sb-icon-vessel w-6 h-6 rounded-lg bg-slate-100/80 dark:bg-white/[0.05] flex items-center justify-center shrink-0">
                                        {item.icon}
                                      </span>
                                      <span className="nay-sb-label-glide truncate">{item.label}</span>
                                    </div>
                                    {badgeVal !== undefined ? (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] tabular-nums shrink-0">
                                        {badgeVal}
                                      </span>
                                    ) : (
                                      <ChevronRight
                                        size={12}
                                        className="text-slate-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0"
                                      />
                                    )}
                                  </Link>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}

      {/* Portaled Live 12-Style & 12-Animation Sidebar Studio Popover */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {isStudioPopoverOpen && (
              <>
                <div
                  className="fixed inset-0 z-[94]"
                  onClick={() => setIsStudioPopoverOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className={`fixed bottom-4 ${
                    isRightSide ? 'right-[306px]' : 'left-[306px]'
                  } z-[96] w-[356px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white/98 dark:bg-[#0b0f18]/98 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.12] shadow-[0_28px_70px_-14px_rgba(15,23,42,0.35)] overflow-hidden`}
                >
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#070a11] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
                        STUDIO BARRE LATÉRALE
                      </div>
                      <div className="text-[13px] font-bold text-slate-950 dark:text-white">
                        12 Styles &amp; 12 Animations en direct
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsStudioPopoverOpen(false)}
                      className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {/* Mode Switch Tabs */}
                  <div className="px-3 pt-3 pb-2">
                    <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => setStudioTab('styles')}
                        className={`py-1.5 rounded-lg text-[11.5px] font-semibold transition-all cursor-pointer ${
                          studioTab === 'styles'
                            ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-2xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        12 Styles ({navStyleSpec.code})
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudioTab('motions')}
                        className={`py-1.5 rounded-lg text-[11.5px] font-semibold transition-all cursor-pointer ${
                          studioTab === 'motions'
                            ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-2xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        12 Animations ({motionSpec.code})
                      </button>
                    </div>
                  </div>

                  <div className="px-3 pb-3 max-h-[340px] overflow-y-auto shopify-nav-scrollbar">
                    {studioTab === 'styles' ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        {SIDEBAR_NAV_STYLES.map((st) => {
                          const active = navStyle === st.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => updateDesign({ sidebarNavStyle: st.id })}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                                active
                                  ? 'border-[#0ea5e9] bg-sky-500/[0.08] ring-1 ring-sky-500/25'
                                  : 'border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 bg-slate-50/50 dark:bg-white/[0.02]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9.5px] font-mono font-bold text-[#0284c7] dark:text-[#38bdf8]">
                                  {st.code}
                                </span>
                                {active && <Check size={12} className="text-[#0ea5e9]" />}
                              </div>
                              <div className="text-[11.5px] font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                                {st.label}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {st.spec}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        {SIDEBAR_MOTIONS.map((mo) => {
                          const active = motionSpec.id === mo.id;
                          return (
                            <button
                              key={mo.id}
                              type="button"
                              onClick={() => {
                                updateDesign({ sidebarMotion: mo.id, animationsEnabled: true });
                                setMotionReplayKey((k) => k + 1);
                              }}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                                active
                                  ? 'border-[#0ea5e9] bg-sky-500/[0.08] ring-1 ring-sky-500/25'
                                  : 'border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 bg-slate-50/50 dark:bg-white/[0.02]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9.5px] font-mono font-bold text-[#0284c7] dark:text-[#38bdf8]">
                                  {mo.code}
                                </span>
                                {active && <Check size={12} className="text-[#0ea5e9]" />}
                              </div>
                              <div className="text-[11.5px] font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                                {mo.label}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {mo.spec}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-t border-slate-100 dark:border-white/[0.07] bg-slate-50/60 dark:bg-[#070a11] flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">
                      + 24 matières &amp; 10 formes
                    </span>
                    <Link
                      href="/admin/appearance"
                      onClick={() => setIsStudioPopoverOpen(false)}
                      className="font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Atelier complet</span>
                      <ArrowUpRight size={12} />
                    </Link>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Portaled Floating Tooltip (Zero Clipping) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {hoveredTooltip && !flyoutPillar && (
              <motion.div
                key={hoveredTooltip.label}
                role="tooltip"
                initial={{ opacity: 0, x: isRightSide ? 6 : -6, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: isRightSide ? 4 : -4, scale: 0.96 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={{ top: hoveredTooltip.top }}
                className={`hidden lg:flex fixed ${
                  isRightSide
                    ? isCollapsed
                      ? 'right-[90px]'
                      : 'right-[80px]'
                    : isCollapsed
                    ? 'left-[90px]'
                    : 'left-[80px]'
                } -translate-y-1/2 z-[95] pointer-events-none items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/95 dark:bg-white/95 text-white dark:text-slate-950 backdrop-blur-md text-xs font-semibold shadow-[0_8px_24px_rgba(15,23,42,0.25)] border border-white/10 dark:border-slate-200/80 whitespace-nowrap`}
              >
                {hoveredTooltip.accent && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: hoveredTooltip.accent }}
                  />
                )}
                <span>{hoveredTooltip.label}</span>
                {hoveredTooltip.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none bg-sky-500/25 text-sky-200 dark:bg-sky-100 dark:text-sky-700 tabular-nums">
                    {hoveredTooltip.badge}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
