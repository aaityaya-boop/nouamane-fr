'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  ExternalLink,
  FileText,
  History,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  PhoneCall,
  PhoneMissed,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useAdminTheme } from '@/context/AdminThemeContext';
import {
  buildOrderWaMessage,
  normalizePhoneForWa,
  type WaLangKey,
  type WaPresetKey,
} from '@/lib/orderWhatsApp';
import { resolveCasablancaSector } from '@/lib/ozonCasablancaSectors';
import OrderItemsEditor from '@/components/admin/OrderItemsEditor';

export type { WaLangKey, WaPresetKey };

export interface OrderModalItem {
  name: string;
  quantity: number;
  price: number;
  size?: string;
  sku?: string;
  image?: string;
  slug?: string;
  brandLabel?: string;
  categoryLabel?: string;
  currentStock?: number | null;
}

export interface OrderTimelineEntry {
  id?: string;
  status: string;
  title?: string;
  description?: string | null;
  actorName?: string | null;
  actorRole?: string | null;
  createdAt: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  metadata?: string | Record<string, unknown> | null;
}

export interface OrderDetailRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  shippingAddress?: string | null;
  shippingCity?: string | null;
  shippingPostalCode?: string | null;
  paymentMethod?: string | null;
  items: string;
  enrichedItems?: OrderModalItem[];
  subtotal?: number | null;
  shippingCost?: number | null;
  total: number;
  paidAmount?: number | null;
  paymentStatus?: string | null;
  advancePaymentMethod?: string | null;
  paymentNotes?: string | null;
  promoCode?: string | null;
  discount?: number | null;
  status: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  ozonStatus?: string | null;
  ozonStage?: string | null;
  livreurName?: string | null;
  livreurPhone?: string | null;
  createdAt: string;
  timeline?: OrderTimelineEntry[];
  customerOrdersCount?: number;
}

const STORAGE_KEY_WA_LANG = 'nay-order-modal-wa-lang';

const STATUS_STYLE_MAP: Record<
  string,
  { pill: string; dot: string; label: string }
> = {
  pending: {
    pill: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25',
    dot: 'bg-slate-400',
    label: 'En attente',
  },
  unconfirmed: {
    pill: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30',
    dot: 'bg-orange-500',
    label: 'Non confirmée',
  },
  confirmed: {
    pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/35',
    dot: 'bg-sky-500',
    label: 'Confirmée',
  },
  processing: {
    pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/35',
    dot: 'bg-sky-500',
    label: 'En préparation',
  },
  shipped: {
    pill: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    dot: 'bg-purple-500',
    label: 'En livraison',
  },
  delivered: {
    pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500',
    label: 'Livrée & Encaissée',
  },
  refused: {
    pill: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    dot: 'bg-rose-500',
    label: 'Refusée',
  },
  returned: {
    pill: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30',
    dot: 'bg-slate-400',
    label: 'Retour',
  },
};

const CARRIER_TRACKING_URLS: Record<string, (code: string) => string> = {
  Cathedis: (code) => `https://cathedis.ma/tracking?code=${encodeURIComponent(code)}`,
  Amana: (code) => `https://www.amana-colis.ma/suivi-colis?code=${encodeURIComponent(code)}`,
  'Ozon Express': (code) => `https://ozonexpress.ma/tracking/${encodeURIComponent(code)}`,
};

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(amount);

const normalizePhoneKey = (phone?: string | null) =>
  (phone || '').replace(/\D/g, '').slice(-9);

const buildTrilingualWaText = (
  lang: WaLangKey,
  preset: WaPresetKey,
  order: OrderDetailRecord,
  items: OrderModalItem[],
  trackingNumber?: string
): string => buildOrderWaMessage(lang, preset, order, items, trackingNumber);

export interface OrderDetailModalProps {
  order: OrderDetailRecord;
  allOrders: OrderDetailRecord[];
  filteredOrders: OrderDetailRecord[];
  onSelectOrder: (order: OrderDetailRecord) => void;
  onClose: () => void;
  onStatusChange: (
    orderId: string,
    newStatus: string,
    options?: {
      carrier?: string;
      trackingNumber?: string;
      customNote?: string;
      actorNameOverride?: string;
    }
  ) => Promise<void> | void;
  onSavePaymentAndLogistics: (payload: {
    paidAmount?: number;
    advancePaymentMethod: string;
    paymentNotes: string;
    carrier: string;
    trackingNumber: string;
    customerName?: string;
    city?: string;
  }) => Promise<void>;
  onAddTimelineNote: (
    note: string,
    type?: string,
    extra?: { carrier?: string; trackingNumber?: string }
  ) => Promise<void>;
  onDeleteOrder: (order: OrderDetailRecord) => void;
  onOrderItemsUpdated?: (updatedOrder: any, message: string) => void;
  getOrderDisplayItems: (order: OrderDetailRecord) => OrderModalItem[];
  getInitials: (name: string) => string;
  getCustomerTrustScore: (order: OrderDetailRecord) => {
    label: string;
    badge: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    desc: string;
  };
  waPreset: WaPresetKey;
  setWaPreset: (preset: WaPresetKey) => void;
  waMessageText: string;
  setWaMessageText: React.Dispatch<React.SetStateAction<string>>;
  advanceAmountInput: string;
  setAdvanceAmountInput: (v: string) => void;
  advanceMethodInput: string;
  setAdvanceMethodInput: (v: string) => void;
  advanceNotesInput: string;
  setAdvanceNotesInput: (v: string) => void;
  carrierInput: string;
  setCarrierInput: (v: string) => void;
  trackingInput: string;
  setTrackingInput: (v: string) => void;
  isSavingPayment: boolean;
  paymentSavedMessage: string | null;
}

export default function OrderDetailModal({
  order,
  allOrders,
  filteredOrders,
  onSelectOrder,
  onClose,
  onStatusChange,
  onSavePaymentAndLogistics,
  onAddTimelineNote,
  onDeleteOrder,
  onOrderItemsUpdated,
  getOrderDisplayItems,
  getInitials,
  getCustomerTrustScore,
  waPreset,
  setWaPreset,
  waMessageText,
  setWaMessageText,
  advanceAmountInput,
  setAdvanceAmountInput,
  advanceMethodInput,
  setAdvanceMethodInput,
  advanceNotesInput,
  setAdvanceNotesInput,
  carrierInput,
  setCarrierInput,
  trackingInput,
  setTrackingInput,
  isSavingPayment,
  paymentSavedMessage,
}: OrderDetailModalProps) {
  const { theme } = useAdminTheme();
  const isDark = theme === 'dark';

  const [waLang, setWaLang] = useState<WaLangKey>('fr');
  const [orderNumCopied, setOrderNumCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);
  const [slipCopied, setSlipCopied] = useState(false);
  const [waCopied, setWaCopied] = useState(false);
  const [showAdvanceEditor, setShowAdvanceEditor] = useState(false);
  const [showAllTimeline, setShowAllTimeline] = useState(false);
  const [showCustomerHistory, setShowCustomerHistory] = useState(false);
  const [showEditClient, setShowEditClient] = useState(false);
  const [showItemsEditor, setShowItemsEditor] = useState(false);
  const [editClientName, setEditClientName] = useState(order.customerName || '');
  const [editClientCity, setEditClientCity] = useState(order.shippingCity || '');
  const [newInternalNote, setNewInternalNote] = useState('');
  const [isLoggingQuickEvent, setIsLoggingQuickEvent] = useState(false);
  const [ozonBusy, setOzonBusy] = useState<'ship' | 'track' | 'bl' | null>(null);
  const [ozonBlRefOverride, setOzonBlRefOverride] = useState<string | null>(null);
  const [ozonFeedback, setOzonFeedback] = useState<{
    tone: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);
  const [ozonTrackingDetails, setOzonTrackingDetails] = useState<{
    statusText: string | null;
    ozonStage?: string | null;
    ozonShortLabel?: string | null;
    ozonTone?: string | null;
    comment: string | null;
    latestComment: string | null;
    livreurName: string | null;
    livreurPhone: string | null;
    updatedAt: string | null;
    mappedStatus: string | null;
    history: Array<{
      status: string;
      comment?: string;
      date?: string;
      livreurName?: string;
      livreurPhone?: string;
    }>;
  } | null>(null);
  const [showLivreurEditor, setShowLivreurEditor] = useState(false);
  const [livreurNameInput, setLivreurNameInput] = useState(order.livreurName || '');
  const [livreurPhoneInput, setLivreurPhoneInput] = useState(order.livreurPhone || '');
  const [isSavingLivreur, setIsSavingLivreur] = useState(false);
  const [ozonCities, setOzonCities] = useState<
    Array<{ id: string; name: string; deliveredPrice: number; refusedPrice: number; delay: string }>
  >([]);
  const [ozonCityId, setOzonCityId] = useState<string>('');

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_KEY_WA_LANG) as WaLangKey | null;
      if (
        savedLang === 'fr' ||
        savedLang === 'darija' ||
        savedLang === 'ar' ||
        savedLang === 'en'
      ) {
        setWaLang(savedLang);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    setEditClientName(order.customerName || '');
    setEditClientCity(order.shippingCity || '');
    setShowEditClient(false);
    setShowItemsEditor(false);
    setShowCustomerHistory(false);
    setShowAdvanceEditor(false);
    setOzonFeedback(null);
    setOzonTrackingDetails(null);
    setShowLivreurEditor(false);
    setLivreurNameInput(order.livreurName || '');
    setLivreurPhoneInput(order.livreurPhone || '');
    setOzonCityId('');
    setOzonBlRefOverride(null);
  }, [order.id, order.customerName, order.shippingCity, order.livreurName, order.livreurPhone]);

  // Silently fetch live Ozon Express comments & tracking history when opening a tracked Ozon order
  useEffect(() => {
    const activeTracking = (order.trackingNumber || '').trim();
    const isOzon = (order.carrier || '').toLowerCase().includes('ozon');
    if (!activeTracking || !isOzon) return;
    let cancelled = false;
    fetch(
      `/api/admin/orders/${order.id}/ozon-tracking?tracking=${encodeURIComponent(activeTracking)}`,
      { cache: 'no-store' }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.success || !data.found) return;
        setOzonTrackingDetails({
          statusText: data.latestStatus || data.parsed?.statusText || null,
          ozonStage: data.ozonStage || null,
          ozonShortLabel: data.ozonShortLabel || null,
          ozonTone: data.ozonTone || null,
          comment: data.parsed?.comment || null,
          latestComment: data.latestComment || data.parsed?.latestComment || data.parsed?.comment || null,
          livreurName: data.livreurName || data.parsed?.livreurName || null,
          livreurPhone: data.livreurPhone || data.parsed?.livreurPhone || null,
          updatedAt: data.updatedAt || data.parsed?.updatedAt || null,
          mappedStatus: data.mappedStatus || null,
          history: Array.isArray(data.history || data.parsed?.history)
            ? data.history || data.parsed?.history
            : [],
        });
        if (data.livreurName) setLivreurNameInput(data.livreurName);
        if (data.livreurPhone) setLivreurPhoneInput(data.livreurPhone);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [order.id, order.carrier, order.trackingNumber]);

  // Load real Ozon Express city list (817 Moroccan cities & Casa districts) when Ozon is selected
  useEffect(() => {
    if (carrierInput !== 'Ozon Express' || ozonCities.length > 0) return;
    let active = true;
    fetch('/api/admin/carriers/ozon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cities' }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.cities)) {
          setOzonCities(data.cities);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [carrierInput, ozonCities.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const items = useMemo(() => getOrderDisplayItems(order), [order, getOrderDisplayItems]);

  useEffect(() => {
    setWaMessageText(
      buildTrilingualWaText(waLang, waPreset, order, items, trackingInput || order.trackingNumber || '')
    );
  }, [order.id, order.total, order.items, order.shippingCost, order.discount, waLang]);

  const handleSelectWaLang = (lang: WaLangKey) => {
    setWaLang(lang);
    try {
      localStorage.setItem(STORAGE_KEY_WA_LANG, lang);
    } catch {
      // Ignore
    }
    setWaMessageText(buildTrilingualWaText(lang, waPreset, order, items, trackingInput));
  };

  const handleSelectWaPreset = (preset: WaPresetKey) => {
    setWaPreset(preset);
    setWaMessageText(buildTrilingualWaText(waLang, preset, order, items, trackingInput));
  };

  // Financial figures
  const computedSubtotal =
    Number(order.subtotal) ||
    items.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
  const shippingCost = Number(order.shippingCost) || 0;
  const discountAmt = Number(order.discount) || 0;
  const total = Number(order.total) || 0;
  const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
  const remaining = Math.max(0, total - paid);
  const isPaidFull = paid >= total && total > 0;
  const paidPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

  // Customer repeat order stats
  const customerHistory = useMemo(() => {
    const targetPhone = normalizePhoneKey(order.customerPhone);
    const targetEmail = (order.customerEmail || '').trim().toLowerCase();
    const matched = allOrders.filter((candidate) => {
      const ph = normalizePhoneKey(candidate.customerPhone);
      const em = (candidate.customerEmail || '').trim().toLowerCase();
      return (targetPhone && ph === targetPhone) || (targetEmail && em === targetEmail);
    });
    const deliveredCount = matched.filter((o) => o.status === 'delivered').length;
    const totalSpent = matched
      .filter((o) => o.status !== 'refused' && o.status !== 'returned')
      .reduce((acc, o) => acc + (Number(o.total) || 0), 0);
    return {
      orders: matched,
      count: Math.max(matched.length, order.customerOrdersCount || 1),
      deliveredCount,
      totalSpent,
    };
  }, [allOrders, order]);

  // Pipeline navigation
  const navList = filteredOrders.length > 0 ? filteredOrders : allOrders;
  const currentNavIdx = navList.findIndex((o) => o.id === order.id);
  const prevOrder = currentNavIdx > 0 ? navList[currentNavIdx - 1] : null;
  const nextOrder =
    currentNavIdx >= 0 && currentNavIdx < navList.length - 1 ? navList[currentNavIdx + 1] : null;

  const waPhone = normalizePhoneForWa(order.customerPhone);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${order.shippingAddress || ''} ${order.shippingCity || ''} Maroc`
  )}`;
  const carrierTrackFn = trackingInput.trim() ? CARRIER_TRACKING_URLS[carrierInput] : undefined;
  const trackingLookupUrl = carrierTrackFn ? carrierTrackFn(trackingInput.trim()) : null;

  // Timeline (newest first)
  const timelineList = useMemo(() => {
    const raw = Array.isArray(order.timeline) ? [...order.timeline] : [];
    return raw.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [order.timeline]);
  const displayedTimeline = showAllTimeline ? timelineList : timelineList.slice(0, 4);

  const trustScore = getCustomerTrustScore(order);
  const TrustIcon = trustScore.icon;
  const statusStyle = STATUS_STYLE_MAP[order.status] || {
    pill: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-400/25',
    dot: 'bg-slate-400',
    label: order.status,
  };

  // Maison NAY Parfums Brand Surfaces (Cerulean Sky #0ea5e9 + Midnight Sapphire / Luminous Pearl)
  // Carefully avoids bare `bg-white` classes that trigger dark-mode overrides in admin-dark.css
  const ui = isDark
    ? {
        shell:
          'bg-[#070c18]/[0.98] text-slate-100 border border-sky-400/20 backdrop-blur-2xl shadow-[0_40px_120px_rgba(0,0,0,0.9),0_0_60px_-20px_rgba(14,165,233,0.22)]',
        header: 'bg-[#091021]/95 border-b border-sky-400/15',
        rail: 'bg-[#060a14] border-b border-white/[0.07]',
        sideColumn: 'bg-[#080d1a]',
        card:
          'bg-[#0d1527]/90 border border-sky-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
        well: 'bg-[#070b15] border border-white/[0.08]',
        kpiTile:
          'bg-gradient-to-br from-[#0e1930] to-[#091122] border border-sky-400/18',
        divider: 'border-white/[0.07]',
        muted: 'text-slate-400',
        faint: 'text-slate-500',
        input:
          'bg-[#060a13] border border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus:border-[#0ea5e9] focus:outline-none',
        ghostBtn:
          'bg-white/[0.04] hover:bg-sky-500/15 border border-white/[0.09] hover:border-sky-400/35 text-slate-200',
        codPlate:
          'bg-gradient-to-br from-[#09203a] via-[#0c1b33] to-[#081529] border border-sky-400/35 shadow-[0_8px_28px_-12px_rgba(14,165,233,0.35)]',
        primaryBtn:
          'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#38bdf8] hover:to-[#0ea5e9] text-white shadow-md shadow-sky-500/25',
      }
    : {
        shell:
          'bg-[#f2f6fc] text-slate-900 border border-sky-200/90 backdrop-blur-2xl shadow-[0_32px_96px_rgba(15,23,42,0.22),0_0_0_1px_rgba(14,165,233,0.08)]',
        header: 'bg-white/95 border-b border-slate-200/90',
        rail: 'bg-[#eaf0f8] border-b border-slate-200/80',
        sideColumn: 'bg-[#eaf0f8]/70',
        card:
          'bg-white/95 border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_10px_24px_-16px_rgba(14,165,233,0.18)]',
        well: 'bg-[#f4f7fc] border border-slate-200/85',
        kpiTile:
          'bg-gradient-to-br from-white/95 to-sky-50/75 border border-sky-200/80',
        divider: 'border-slate-200/80',
        muted: 'text-slate-500',
        faint: 'text-slate-400',
        input:
          'bg-white/95 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#0ea5e9] focus:outline-none',
        ghostBtn:
          'bg-white/90 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-slate-700',
        codPlate:
          'bg-gradient-to-br from-sky-50 via-white/95 to-cyan-50/90 border border-sky-300/80 shadow-[0_8px_24px_-12px_rgba(14,165,233,0.28)]',
        primaryBtn:
          'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#38bdf8] hover:to-[#0ea5e9] text-white shadow-md shadow-sky-500/20',
      };

  const handleCopyFullDispatchSlip = () => {
    const itemsSummary = items
      .map((i) => `• ${i.quantity || 1}x ${i.name} (${i.size || '100ml'})`)
      .join('\n');
    const slip = [
      `BORDEREAU EXPÉDITION — MAISON NAY PARFUMS`,
      `Commande : #${order.orderNumber}`,
      `Client : ${order.customerName}`,
      `Tél : ${order.customerPhone}`,
      `Ville : ${order.shippingCity || 'Maroc'}`,
      `Adresse : ${order.shippingAddress || '-'}`,
      `Transporteur : ${carrierInput || 'Cathedis'}${trackingInput.trim() ? ` (${trackingInput.trim()})` : ''}`,
      `Articles :\n${itemsSummary}`,
      `NET À ENCAISSER (COD) : ${formatMAD(remaining)}`,
    ].join('\n');
    navigator.clipboard?.writeText(slip);
    setSlipCopied(true);
    setTimeout(() => setSlipCopied(false), 2200);
  };

  const handleQuickTimelineLog = async (titleNote: string, type: 'CALL_ATTEMPT' | 'NOTE') => {
    setIsLoggingQuickEvent(true);
    try {
      await onAddTimelineNote(titleNote, type);
    } finally {
      setIsLoggingQuickEvent(false);
    }
  };

  const handleQuickAmount = async (amt: number) => {
    const clamped = Math.max(0, Math.min(total, amt));
    setAdvanceAmountInput(String(clamped));
    await onSavePaymentAndLogistics({
      paidAmount: clamped,
      advancePaymentMethod: advanceMethodInput,
      paymentNotes: advanceNotesInput,
      carrier: carrierInput,
      trackingNumber: trackingInput,
    });
  };

  const casaSectorMatch = useMemo(() => {
    const cityNorm = (order.shippingCity || '').toLowerCase();
    if (!cityNorm.includes('casa')) return null;
    return resolveCasablancaSector(`${order.shippingCity || ''} ${order.shippingAddress || ''}`);
  }, [order.shippingCity, order.shippingAddress]);

  const ozonBlockedByUnknownSector =
    Boolean(casaSectorMatch && casaSectorMatch.confidence === 'default') &&
    !ozonCityId &&
    !trackingInput.trim();

  const ozonBlRef = useMemo(() => {
    if (ozonBlRefOverride) return ozonBlRefOverride;
    const tl = Array.isArray(order.timeline) ? order.timeline : [];
    for (let i = tl.length - 1; i >= 0; i--) {
      const metaRaw = tl[i]?.metadata;
      if (!metaRaw) continue;
      try {
        const meta = typeof metaRaw === 'string' ? JSON.parse(metaRaw) : metaRaw;
        if (meta?.blRef) return String(meta.blRef);
      } catch {
        // Ignore malformed metadata
      }
    }
    return null;
  }, [order.timeline, ozonBlRefOverride]);

  const handleOzonCreateBl = async () => {
    if (!trackingInput.trim()) return;
    setOzonBusy('bl');
    setOzonFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/ozon-bl`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber: trackingInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.blRef) {
        setOzonBlRefOverride(data.blRef);
        setOzonFeedback({
          tone: 'success',
          message: data.message || `Bon de ramassage créé (${data.blRef}).`,
        });
      } else {
        setOzonFeedback({
          tone: data.maintenance ? 'warning' : 'error',
          message: data.error || 'Impossible de créer le Bon de ramassage.',
        });
      }
    } catch {
      setOzonFeedback({
        tone: 'error',
        message: 'Erreur réseau lors de la création du Bon de ramassage.',
      });
    } finally {
      setOzonBusy(null);
    }
  };

  const handleOzonDispatch = async () => {
    setOzonBusy('ship');
    setOzonFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/ozon-ship`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markAsShipped: true,
          ...(ozonCityId ? { cityId: ozonCityId } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.trackingNumber) {
        setCarrierInput('Ozon Express');
        setTrackingInput(data.trackingNumber);
        if (data.blRef) setOzonBlRefOverride(data.blRef);
        setOzonFeedback({
          tone: 'success',
          message:
            data.message ||
            `Colis créé (${data.trackingNumber}) · Ville : ${data.cityMatched || order.shippingCity}.`,
        });
        const nextOrder = {
          ...order,
          status: data.newStatus || 'shipped',
          carrier: 'Ozon Express',
          trackingNumber: data.trackingNumber,
        };
        onSelectOrder(nextOrder);
        if (onOrderItemsUpdated) {
          onOrderItemsUpdated(
            nextOrder,
            `Colis Ozon Express créé (${data.trackingNumber} · ${data.cityMatched || order.shippingCity}).`
          );
        }
      } else if (data.alreadyDispatched && data.trackingNumber) {
        setCarrierInput('Ozon Express');
        setTrackingInput(data.trackingNumber);
        setOzonFeedback({
          tone: 'warning',
          message: data.error || `Colis déjà créé (${data.trackingNumber}).`,
        });
      } else {
        setOzonFeedback({
          tone: data.maintenance ? 'warning' : 'error',
          message: data.error || 'Échec de création du colis Ozon Express.',
        });
      }
    } catch {
      setOzonFeedback({
        tone: 'error',
        message: 'Erreur réseau lors de l’appel à Ozon Express.',
      });
    } finally {
      setOzonBusy(null);
    }
  };

  const handleOzonLiveTracking = async () => {
    if (!trackingInput.trim()) return;
    setOzonBusy('track');
    setOzonFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/orders/${order.id}/ozon-tracking?sync=1&tracking=${encodeURIComponent(trackingInput.trim())}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        if (!data.found && data.errorMessage) {
          setOzonFeedback({
            tone: 'warning',
            message: data.errorMessage,
          });
        } else {
          const latestStatus =
            data.latestStatus || 'Colis trouvé sur Ozon Express.';
          const latestComment =
            data.latestComment || data.parsed?.latestComment || data.parsed?.comment || null;
          setOzonTrackingDetails({
            statusText: data.latestStatus || data.parsed?.statusText || null,
            ozonStage: data.ozonStage || null,
            ozonShortLabel: data.ozonShortLabel || null,
            ozonTone: data.ozonTone || null,
            comment: data.parsed?.comment || null,
            latestComment,
            livreurName: data.livreurName || data.parsed?.livreurName || null,
            livreurPhone: data.livreurPhone || data.parsed?.livreurPhone || null,
            updatedAt: data.updatedAt || data.parsed?.updatedAt || null,
            mappedStatus: data.mappedStatus || null,
            history: Array.isArray(data.history || data.parsed?.history)
              ? data.history || data.parsed?.history
              : [],
          });
          if (data.livreurName) setLivreurNameInput(data.livreurName);
          if (data.livreurPhone) setLivreurPhoneInput(data.livreurPhone);
          const commentSuffix = latestComment ? ` — « ${latestComment} »` : '';
          const syncSuffix = data.syncedToStatus
            ? ` · Statut mis à jour → ${data.syncedToStatus}`
            : '';
          setOzonFeedback({
            tone:
              data.mappedStatus === 'returned' || data.mappedStatus === 'refused'
                ? 'warning'
                : 'success',
            message: `Statut Ozon Express : ${String(latestStatus)}${commentSuffix}${syncSuffix}`,
          });
        }
      } else {
        setOzonFeedback({
          tone: data.maintenance ? 'warning' : 'error',
          message: data.error || 'Suivi Ozon Express indisponible pour le moment.',
        });
      }
    } catch {
      setOzonFeedback({
        tone: 'error',
        message: 'Erreur réseau lors du suivi Ozon Express.',
      });
    } finally {
      setOzonBusy(null);
    }
  };

  const activeLivreurName =
    ozonTrackingDetails?.livreurName || order.livreurName || null;
  const activeLivreurPhone =
    ozonTrackingDetails?.livreurPhone || order.livreurPhone || null;
  const activeOzonStatusLabel =
    ozonTrackingDetails?.statusText || order.ozonStatus || null;

  const handleSaveLivreurInfo = async () => {
    if (!livreurPhoneInput.trim() && !livreurNameInput.trim()) return;
    setIsSavingLivreur(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/ozon-tracking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          livreurName: livreurNameInput.trim(),
          livreurPhone: livreurPhoneInput.trim(),
          trackingNumber: trackingInput.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOzonTrackingDetails((prev) => ({
          statusText: prev?.statusText || order.ozonStatus || null,
          ozonStage: prev?.ozonStage || order.ozonStage || null,
          ozonShortLabel: prev?.ozonShortLabel || null,
          ozonTone: prev?.ozonTone || null,
          comment: prev?.comment || null,
          latestComment: prev?.latestComment || null,
          livreurName: data.livreurName,
          livreurPhone: data.livreurPhone,
          updatedAt: prev?.updatedAt || null,
          mappedStatus: prev?.mappedStatus || null,
          history: prev?.history || [],
        }));
        const nextOrder = {
          ...order,
          livreurName: data.livreurName,
          livreurPhone: data.livreurPhone,
        };
        onSelectOrder(nextOrder);
        if (onOrderItemsUpdated) {
          onOrderItemsUpdated(nextOrder, 'Coordonnées du livreur enregistrées.');
        }
        setShowLivreurEditor(false);
        setOzonFeedback({
          tone: 'success',
          message: `Livreur enregistré : ${[data.livreurName, data.livreurPhone].filter(Boolean).join(' · ')}`,
        });
      } else {
        setOzonFeedback({
          tone: 'error',
          message: data.error || 'Impossible d’enregistrer le livreur.',
        });
      }
    } catch {
      setOzonFeedback({
        tone: 'error',
        message: 'Erreur réseau lors de la sauvegarde du livreur.',
      });
    } finally {
      setIsSavingLivreur(false);
    }
  };

  const handleSaveShippingAndTracking = async () => {
    await onSavePaymentAndLogistics({
      advancePaymentMethod: advanceMethodInput,
      paymentNotes: advanceNotesInput,
      carrier: carrierInput,
      trackingNumber: trackingInput,
    });
    if (trackingInput.trim()) {
      await onAddTimelineNote(
        `Bordereau transporteur mis à jour : ${carrierInput} • Suivi ${trackingInput.trim()}`,
        'NOTE',
        { carrier: carrierInput, trackingNumber: trackingInput.trim() }
      );
    }
  };

  const handleSaveClientEdits = async () => {
    if (!editClientName.trim()) return;
    await onSavePaymentAndLogistics({
      advancePaymentMethod: advanceMethodInput,
      paymentNotes: advanceNotesInput,
      carrier: carrierInput,
      trackingNumber: trackingInput,
      customerName: editClientName.trim(),
      city: editClientCity.trim(),
    });
    setShowEditClient(false);
  };

  const pipelineSteps = [
    {
      key: 'created',
      targetStatus: 'pending',
      label: 'Reçue',
      activeWhen: ['pending', 'unconfirmed', 'processing', 'confirmed', 'shipped', 'delivered'],
    },
    {
      key: 'confirmed',
      targetStatus: 'confirmed',
      label: 'Confirmée',
      activeWhen: ['processing', 'confirmed', 'shipped', 'delivered'],
    },
    {
      key: 'processing',
      targetStatus: 'processing',
      label: 'Préparation',
      activeWhen: ['processing', 'shipped', 'delivered'],
    },
    {
      key: 'shipped',
      targetStatus: 'shipped',
      label: 'Expédiée',
      activeWhen: ['shipped', 'delivered'],
    },
    {
      key: 'delivered',
      targetStatus: 'delivered',
      label: 'Livrée (COD)',
      activeWhen: ['delivered'],
    },
  ];

  const totalUnits = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  return (
    <div
      key={`order-modal-${order.id}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6 overflow-y-auto"
    >
      {/* Midnight Glass Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 bg-[#030712]/80 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Signature NAY Cerulean Spatial Dossier Sheet */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        role="dialog"
        aria-modal="true"
        aria-label={`Dossier commande ${order.orderNumber}`}
        className={`relative w-full max-w-[78rem] max-h-[95dvh] sm:max-h-[92vh] rounded-t-[28px] sm:rounded-3xl flex flex-col overflow-hidden z-10 ${ui.shell}`}
      >
        {/* Subtle NAY Cerulean Atmospheric Skylight Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/3 w-96 h-56 rounded-full blur-3xl opacity-20 bg-[#0ea5e9]"
        />

        {/* Mobile drag handle */}
        <div className="sm:hidden pt-2 pb-1 flex justify-center shrink-0 relative z-10">
          <span className="w-10 h-1 rounded-full bg-sky-400/40" />
        </div>

        {/* Top Luminous NAY Cerulean Hairline Prism */}
        <div className="h-[2.5px] w-full bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent shrink-0 relative z-10" />

        {/* 1. ARCHITECTURAL MASTHEAD */}
        <header
          className={`px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0 relative z-10 ${ui.header}`}
        >
          {/* Left Identity */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-lg shadow-sky-500/25"
              style={{
                background: 'linear-gradient(135deg, #38bdf8 0%, var(--admin-accent, #0ea5e9) 55%, #0369a1 100%)',
              }}
            >
              <Package size={19} strokeWidth={2} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="hidden xl:inline text-[9.5px] uppercase tracking-[0.2em] font-bold text-sky-600 dark:text-sky-400">
                  Maison NAY · Commande
                </span>
                <h2 className="text-base sm:text-[17px] font-extrabold font-mono tracking-tight truncate">
                  #{order.orderNumber}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(order.orderNumber);
                    setOrderNumCopied(true);
                    setTimeout(() => setOrderNumCopied(false), 1800);
                  }}
                  className={`p-1 rounded-md transition-colors cursor-pointer ${ui.muted} hover:text-sky-500`}
                  title="Copier le numéro"
                >
                  {orderNumCopied ? (
                    <Check size={13} className="text-emerald-500" />
                  ) : (
                    <Copy size={13} />
                  )}
                </button>

                {/* Single Crisp Status Selector Pill (No Duplicate Label) */}
                <div className="relative inline-flex items-center">
                  <span
                    className={`w-1.5 h-1.5 rounded-full absolute left-2.5 pointer-events-none ${statusStyle.dot}`}
                  />
                  <select
                    aria-label="Changer le statut de la commande"
                    value={order.status}
                    onChange={(e) => onStatusChange(order.id, e.target.value)}
                    className={`appearance-none pl-5 pr-6 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none ${statusStyle.pill}`}
                  >
                    <option value="pending" className="bg-slate-900 text-white">En attente</option>
                    <option value="unconfirmed" className="bg-slate-900 text-white">Non confirmée</option>
                    <option value="confirmed" className="bg-slate-900 text-white">Confirmée</option>
                    <option value="processing" className="bg-slate-900 text-white">En préparation</option>
                    <option value="shipped" className="bg-slate-900 text-white">En livraison</option>
                    <option value="delivered" className="bg-slate-900 text-white">Livrée &amp; Encaissée</option>
                    <option value="refused" className="bg-slate-900 text-white">Refusée</option>
                    <option value="returned" className="bg-slate-900 text-white">Retour</option>
                  </select>
                  <ChevronDown
                    size={11}
                    className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-75"
                  />
                </div>
              </div>

              <div className={`text-[11px] flex items-center gap-1.5 mt-1 flex-wrap ${ui.muted}`}>
                <Clock size={11} className="text-sky-500 shrink-0" />
                <span>
                  {new Date(order.createdAt).toLocaleDateString('fr-MA', {
                    timeZone: 'Africa/Casablanca',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span>·</span>
                <span className="font-semibold text-current">{order.shippingCity || 'Maroc'}</span>
                <span>·</span>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                  {formatMAD(total)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {navList.length > 1 && (
              <div
                className={`hidden md:flex items-center rounded-xl p-0.5 border ${
                  isDark ? 'bg-white/[0.03] border-white/[0.09]' : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  disabled={!prevOrder}
                  onClick={() => prevOrder && onSelectOrder(prevOrder)}
                  className="p-1.5 rounded-lg hover:bg-sky-500/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  title="Commande précédente"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="text-[11px] font-mono font-bold px-2 tabular-nums">
                  {currentNavIdx >= 0 ? currentNavIdx + 1 : 1}
                  <span className={ui.faint}>/{navList.length}</span>
                </span>
                <button
                  type="button"
                  disabled={!nextOrder}
                  onClick={() => nextOrder && onSelectOrder(nextOrder)}
                  className="p-1.5 rounded-lg hover:bg-sky-500/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  title="Commande suivante"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}

            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold transition-colors ${ui.ghostBtn}`}
                title="Appeler le client"
              >
                <Phone size={13} className="text-sky-500" />
                <span className="hidden xl:inline">Appeler</span>
              </a>
            )}

            {order.customerPhone && (
              <a
                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMessageText)}`}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 transition-colors"
                title="Ouvrir WhatsApp"
              >
                <MessageCircle size={13} />
                <span className="hidden xl:inline">WhatsApp</span>
              </a>
            )}

            <a
              href={`/invoice/${order.orderNumber}`}
              target="_blank"
              rel="noreferrer"
              className={`p-2 rounded-xl transition-colors ${ui.ghostBtn}`}
              title="Imprimer facture A4"
            >
              <Printer size={14} />
            </a>

            <Link
              href={`/admin/sav?newClaim=true&orderId=${order.id}`}
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${ui.ghostBtn}`}
              title="Ouvrir réclamation SAV"
            >
              <RotateCcw size={12} className="text-indigo-500" />
              <span>SAV</span>
            </Link>

            <span
              className={`hidden sm:block h-5 w-px mx-0.5 ${
                isDark ? 'bg-white/10' : 'bg-slate-200'
              }`}
            />

            <button
              type="button"
              onClick={() => onDeleteOrder(order)}
              className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/12 border border-transparent hover:border-rose-500/30 transition-colors cursor-pointer"
              title="Supprimer la commande"
            >
              <Trash2 size={14} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${ui.ghostBtn}`}
              title="Fermer (Échap)"
            >
              <X size={15} />
            </button>
          </div>
        </header>

        {/* 2. FULFILLMENT JOURNEY RAIL + FAST-FORWARD CTA */}
        <div
          className={`px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 relative z-10 ${ui.rail}`}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            {pipelineSteps.map((step, idx, arr) => {
              const isDone = step.activeWhen.includes(order.status);
              const isCurrent =
                (step.key === 'created' &&
                  (order.status === 'pending' || order.status === 'unconfirmed')) ||
                (step.key === 'confirmed' && order.status === 'confirmed') ||
                (step.key === 'processing' && order.status === 'processing') ||
                (step.key === 'shipped' && order.status === 'shipped') ||
                (step.key === 'delivered' && order.status === 'delivered');

              return (
                <React.Fragment key={step.key}>
                  <button
                    type="button"
                    onClick={() => onStatusChange(order.id, step.targetStatus)}
                    className="flex items-center gap-1.5 shrink-0 cursor-pointer group py-0.5 px-1.5 rounded-lg hover:bg-sky-500/10 transition-colors"
                    title={`Passer au statut : ${step.label}`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        isCurrent
                          ? 'bg-[#0ea5e9] text-white ring-4 ring-sky-400/25 shadow-sm shadow-sky-500/40'
                          : isDone
                          ? 'bg-emerald-500 text-white'
                          : isDark
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isDone && !isCurrent ? <Check size={10} strokeWidth={3} /> : idx + 1}
                    </span>
                    <span
                      className={`text-[11.5px] tracking-tight ${
                        isCurrent
                          ? 'font-bold text-sky-600 dark:text-sky-300'
                          : isDone
                          ? 'font-semibold text-current'
                          : `${ui.faint} font-medium`
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>
                  {idx < arr.length - 1 && (
                    <span
                      className={`w-4 sm:w-6 h-[1.5px] rounded-full shrink-0 ${
                        isDone
                          ? 'bg-gradient-to-r from-emerald-500 to-sky-400'
                          : isDark
                          ? 'bg-slate-800'
                          : 'bg-slate-300'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}

            {(order.status === 'refused' || order.status === 'returned') && (
              <span className="ml-2 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 text-[10.5px] font-bold shrink-0">
                Incident : {order.status === 'refused' ? 'Refusée' : 'Retournée'}
              </span>
            )}
          </div>

          {/* Primary Stage Action */}
          <div className="flex items-center gap-2 shrink-0">
            {(order.status === 'pending' || order.status === 'unconfirmed') && (
              <button
                type="button"
                onClick={() =>
                  onStatusChange(order.id, 'processing', {
                    customNote: 'Commande confirmée et envoyée en préparation',
                  })
                }
                className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${ui.primaryBtn}`}
              >
                <Check size={13} strokeWidth={2.5} />
                <span>Confirmer la commande</span>
              </button>
            )}
            {(order.status === 'processing' || order.status === 'confirmed') && (
              <button
                type="button"
                disabled={ozonBusy !== null || (carrierInput === 'Ozon Express' && ozonBlockedByUnknownSector)}
                onClick={() => {
                  if (carrierInput === 'Ozon Express' && !trackingInput.trim()) {
                    void handleOzonDispatch();
                  } else {
                    onStatusChange(order.id, 'shipped', {
                      carrier: carrierInput || 'Ozon Express',
                      trackingNumber: trackingInput,
                      customNote: 'Colis remis au transporteur',
                    });
                  }
                }}
                className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${ui.primaryBtn}`}
              >
                <Truck size={13} />
                <span>
                  {ozonBusy === 'ship'
                    ? 'Création colis Ozon…'
                    : carrierInput === 'Ozon Express' && !trackingInput.trim()
                    ? ozonBlockedByUnknownSector
                      ? 'Secteur Casablanca requis'
                      : 'Expédier via Ozon Express'
                    : `Expédier via ${carrierInput || 'Ozon Express'}`}
                </span>
              </button>
            )}
            {order.status === 'shipped' && (
              <button
                type="button"
                onClick={() =>
                  onStatusChange(order.id, 'delivered', {
                    customNote: 'Colis livré et encaissé',
                  })
                }
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <Check size={13} strokeWidth={2.5} />
                <span>Marquer Livrée &amp; Encaissée</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. SPATIAL SPLIT WORKSPACE */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 relative z-10">
          {/* LEFT WORKSPACE (7 COLS): KPI BENTO + FRAGRANCE MANIFEST + COD & DISPATCH */}
          <div className={`lg:col-span-7 p-4 sm:p-6 space-y-4 lg:border-r ${ui.divider}`}>
            {/* Creative 3-Tile Executive Snapshot Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className={`p-3 rounded-2xl ${ui.kpiTile}`}>
                <span className={`text-[9.5px] uppercase tracking-[0.12em] font-bold block ${ui.muted}`}>
                  {isPaidFull ? 'Soldée' : 'Net COD'}
                </span>
                <span className="text-base sm:text-lg font-extrabold font-mono text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatMAD(remaining)}
                </span>
              </div>

              <div className={`p-3 rounded-2xl ${ui.kpiTile}`}>
                <span className={`text-[9.5px] uppercase tracking-[0.12em] font-bold block ${ui.muted}`}>
                  Flacons
                </span>
                <span className="text-base sm:text-lg font-extrabold font-mono tabular-nums">
                  {totalUnits}{' '}
                  <span className={`text-[11px] font-sans font-semibold ${ui.muted}`}>
                    ({items.length} réf.)
                  </span>
                </span>
              </div>

              <div className={`p-3 rounded-2xl ${ui.kpiTile}`}>
                <span className={`text-[9.5px] uppercase tracking-[0.12em] font-bold block ${ui.muted}`}>
                  Destination
                </span>
                <span className="text-sm sm:text-base font-bold truncate block mt-0.5">
                  {order.shippingCity || 'Maroc'}
                </span>
              </div>
            </div>

            {/* A. FRAGRANCE MANIFEST (View & Inline Edit Mode) */}
            <section className={`rounded-2xl overflow-hidden ${ui.card}`}>
              <div
                className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${ui.divider}`}
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag size={14} className="text-sky-500" />
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                    Parfums Commandés
                  </h3>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-[10.5px] font-mono font-bold text-sky-600 dark:text-sky-400">
                    {formatMAD(computedSubtotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowItemsEditor((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                      showItemsEditor
                        ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-400/45'
                        : ui.ghostBtn
                    }`}
                  >
                    <Edit3 size={11} className="text-sky-500" />
                    <span>{showItemsEditor ? 'Fermer' : 'Modifier'}</span>
                  </button>
                </div>
              </div>

              {showItemsEditor ? (
                <OrderItemsEditor
                  orderId={order.id}
                  orderNumber={order.orderNumber}
                  initialItems={items}
                  initialShippingCost={shippingCost}
                  initialDiscount={discountAmt}
                  originalTotal={total}
                  paidAmount={paid}
                  hasOzonTracking={Boolean(
                    (carrierInput === 'Ozon Express' || order.carrier === 'Ozon Express') &&
                      (trackingInput.trim() || order.trackingNumber)
                  )}
                  ozonTrackingNumber={trackingInput.trim() || order.trackingNumber || null}
                  isDark={isDark}
                  onCancel={() => setShowItemsEditor(false)}
                  onSaved={({ updatedOrder, message }) => {
                    setShowItemsEditor(false);
                    onSelectOrder({
                      ...order,
                      ...updatedOrder,
                      customerOrdersCount: order.customerOrdersCount,
                    });
                    if (onOrderItemsUpdated) {
                      onOrderItemsUpdated(updatedOrder, message);
                    }
                  }}
                />
              ) : (
                <div
                  className={`divide-y ${
                    isDark ? 'divide-white/[0.06]' : 'divide-slate-200/75'
                  } max-h-[300px] overflow-y-auto`}
                >
                {items.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className={`px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      isDark ? 'hover:bg-sky-500/[0.04]' : 'hover:bg-sky-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden p-1 ${
                          isDark
                            ? 'bg-gradient-to-b from-[#131d36] to-[#080e1c] border-sky-400/20'
                            : 'bg-gradient-to-b from-sky-50/70 to-slate-50 border-slate-200/80'
                        }`}
                      >
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain rounded-lg"
                          />
                        ) : (
                          <Package size={16} className="text-[#0ea5e9]" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        {(item.brandLabel || item.sku) && (
                          <div className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.12em] font-bold">
                            {item.brandLabel && (
                              <span className="text-sky-600 dark:text-sky-400">{item.brandLabel}</span>
                            )}
                            {item.brandLabel && item.sku && <span className={ui.faint}>·</span>}
                            {item.sku && <span className={`font-mono ${ui.faint}`}>{item.sku}</span>}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[13px] truncate">{item.name}</p>
                          {item.slug && (
                            <Link
                              href={`/products/${item.slug}`}
                              target="_blank"
                              className="text-sky-500 hover:text-sky-400 shrink-0"
                              title="Voir la fiche produit"
                            >
                              <ArrowUpRight size={13} />
                            </Link>
                          )}
                        </div>

                        <div className={`flex items-center gap-2 flex-wrap text-[11px] ${ui.muted}`}>
                          <span>{item.size || '100ml'}</span>
                          <span>·</span>
                          <span className="font-semibold text-current">Qté {item.quantity || 1}</span>
                          {typeof item.currentStock === 'number' && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    item.currentStock > 3
                                      ? 'bg-emerald-500'
                                      : item.currentStock > 0
                                      ? 'bg-indigo-500'
                                      : 'bg-rose-500'
                                  }`}
                                />
                                <span
                                  className={
                                    item.currentStock > 3
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : item.currentStock > 0
                                      ? 'text-indigo-600 dark:text-indigo-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }
                                >
                                  {item.currentStock > 0
                                    ? `Stock ${item.currentStock}`
                                    : 'Rupture'}
                                </span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {item.price ? (
                        <span className={`text-[10px] font-mono block ${ui.faint}`}>
                          {item.quantity || 1} × {formatMAD(item.price)}
                        </span>
                      ) : null}
                      <span className="font-mono font-extrabold text-[13.5px] tabular-nums">
                        {formatMAD((item.price || 0) * (item.quantity || 1))}
                      </span>
                    </div>
                  </div>
                ))}
                </div>
              )}
            </section>

            {/* B. COD LEDGER & DISPATCH BENTO PAIR */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {/* B1. COD FINANCIAL LEDGER */}
              <section className={`p-4 rounded-2xl flex flex-col justify-between gap-3 ${ui.card}`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard size={14} className="text-sky-500" />
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                        Règlement COD
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAdvanceEditor((prev) => !prev)}
                      className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {showAdvanceEditor ? 'Masquer' : 'Ajuster acompte'}
                    </button>
                  </div>

                  {paymentSavedMessage && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={12} />
                      <span>{paymentSavedMessage}</span>
                    </div>
                  )}

                  {showAdvanceEditor && (
                    <div className={`p-3 rounded-xl space-y-2.5 ${ui.well}`}>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`block text-[9.5px] font-bold uppercase tracking-wider mb-1 ${ui.muted}`}>
                            Acompte (MAD)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={total}
                            value={advanceAmountInput}
                            onChange={(e) => setAdvanceAmountInput(e.target.value)}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold ${ui.input}`}
                            placeholder="0"
                          />
                        </div>

                        <div>
                          <label className={`block text-[9.5px] font-bold uppercase tracking-wider mb-1 ${ui.muted}`}>
                            Moyen
                          </label>
                          <select
                            value={advanceMethodInput}
                            onChange={(e) => setAdvanceMethodInput(e.target.value)}
                            className={`w-full px-2 py-1.5 rounded-lg text-xs font-semibold ${ui.input}`}
                          >
                            <option value="VIREMENT">Virement (CIH / Attijari)</option>
                            <option value="WAFACASH">Wafacash / CashPlus</option>
                            <option value="BARID">Barid Bank</option>
                            <option value="ESPECES">Espèces Boutique</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-[9.5px] font-bold uppercase tracking-wider mb-1 ${ui.muted}`}>
                          Note / Référence reçu
                        </label>
                        <input
                          type="text"
                          value={advanceNotesInput}
                          onChange={(e) => setAdvanceNotesInput(e.target.value)}
                          placeholder="Ex: Reçu CIH #9841"
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs ${ui.input}`}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex flex-wrap items-center gap-1 text-[10px]">
                          {[0, 50, 100, Math.round(total / 2), total].map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => handleQuickAmount(amt)}
                              className={`px-2 py-1 rounded-md font-mono font-bold transition-colors cursor-pointer ${ui.ghostBtn}`}
                            >
                              {amt === total ? 'Solder' : `${amt}`}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onSavePaymentAndLogistics({
                              advancePaymentMethod: advanceMethodInput,
                              paymentNotes: advanceNotesInput,
                              carrier: carrierInput,
                              trackingNumber: trackingInput,
                            })
                          }
                          disabled={isSavingPayment}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                        >
                          {isSavingPayment ? '...' : 'Enregistrer'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Financial Lines */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className={ui.muted}>Sous-total parfums</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatMAD(computedSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={ui.muted}>Livraison transporteur</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {shippingCost > 0 ? formatMAD(shippingCost) : 'Offerte'}
                      </span>
                    </div>
                    {discountAmt > 0 && (
                      <div className="flex justify-between text-sky-600 dark:text-sky-400 font-semibold">
                        <span>Remise {order.promoCode ? `(${order.promoCode})` : ''}</span>
                        <span className="font-mono tabular-nums">-{formatMAD(discountAmt)}</span>
                      </div>
                    )}
                    {paid > 0 && (
                      <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span>
                          Acompte {order.advancePaymentMethod ? `(${order.advancePaymentMethod})` : ''}
                        </span>
                        <span className="font-mono tabular-nums">-{formatMAD(paid)}</span>
                      </div>
                    )}
                  </div>

                  {total > 0 && (
                    <div className="space-y-1">
                      <div className={`flex items-center justify-between text-[10px] font-semibold ${ui.muted}`}>
                        <span>Taux d&apos;encaissement préalable</span>
                        <span className="font-mono tabular-nums">{paidPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0ea5e9] to-emerald-400 transition-all duration-300"
                          style={{ width: `${paidPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* NAY Cerulean Net COD Hero Plate */}
                <div className="space-y-2">
                  <div className={`p-3.5 rounded-xl flex items-center justify-between gap-2 ${ui.codPlate}`}>
                    <div>
                      <span className="text-[9.5px] uppercase tracking-[0.14em] font-bold text-sky-600 dark:text-sky-300/90 block">
                        {isPaidFull ? 'Commande soldée' : 'Net à encaisser (COD)'}
                      </span>
                      <span
                        className={`text-2xl font-black font-mono tracking-tight tabular-nums ${
                          isPaidFull
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-sky-700 dark:text-[#38bdf8]'
                        }`}
                      >
                        {formatMAD(remaining)}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                        isPaidFull
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/35'
                      }`}
                    >
                      {isPaidFull ? 'Payée 100%' : 'Espèces livraison'}
                    </span>
                  </div>

                  {order.paymentNotes && !showAdvanceEditor && (
                    <p className={`text-[10.5px] italic ${ui.muted}`}>
                      Note règlement : {order.paymentNotes}
                    </p>
                  )}
                </div>
              </section>

              {/* B2. DISPATCH & TRACKING */}
              <section className={`p-4 rounded-2xl flex flex-col justify-between gap-3 ${ui.card}`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Truck size={14} className="text-sky-500" />
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                        Expédition &amp; Suivi
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleCopyFullDispatchSlip}
                        className={`text-[10.5px] font-semibold px-2 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors ${ui.ghostBtn}`}
                        title="Copier tout le bordereau livreur"
                      >
                        <ClipboardCheck size={11} className="text-sky-500" />
                        <span>{slipCopied ? 'Copié' : 'Bordereau'}</span>
                      </button>

                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`text-[10.5px] font-semibold px-2 py-1 rounded-lg inline-flex items-center gap-1 transition-colors ${ui.ghostBtn}`}
                        title="Ouvrir dans Google Maps"
                      >
                        <MapPin size={11} className="text-sky-500" />
                        <span>Maps</span>
                      </a>
                    </div>
                  </div>

                  {/* Destination Address Well */}
                  <div className={`p-3 rounded-xl space-y-1 ${ui.well}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs flex items-center gap-1.5">
                        <MapPin size={12} className="text-sky-500" />
                        <span>{order.shippingCity || 'Casablanca'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            `${order.customerName} | ${order.customerPhone} | ${order.shippingAddress || ''}, ${order.shippingCity || ''}`
                          );
                          setAddressCopied(true);
                          setTimeout(() => setAddressCopied(false), 1800);
                        }}
                        className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        {addressCopied ? 'Copiée' : 'Copier adresse'}
                      </button>
                    </div>
                    <p className={`text-[11.5px] leading-relaxed ${ui.muted}`}>
                      {order.shippingAddress || 'Adresse complète de livraison non renseignée'}
                    </p>
                  </div>
                </div>

                {/* Carrier & Ozon Express Executive Workstation */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <select
                      value={carrierInput}
                      onChange={(e) => setCarrierInput(e.target.value)}
                      className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold ${ui.input}`}
                    >
                      <option value="Ozon Express">Ozon Express (API directe)</option>
                      <option value="Cathedis">Cathedis Express</option>
                      <option value="Amana">Amana National</option>
                      <option value="Colis Privé">Colis Privé Maroc</option>
                      <option value="Voie Express">Voie Express</option>
                      <option value="Livreur Interne">Livreur Interne NAY</option>
                    </select>

                    {carrierInput === 'Ozon Express' && (
                      <span
                        className={`px-2 py-1 rounded-lg text-[9.5px] font-bold uppercase tracking-wider border shrink-0 ${
                          trackingInput.trim()
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                            : ozonBlockedByUnknownSector
                            ? 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/30'
                            : 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-400/30'
                        }`}
                      >
                        {trackingInput.trim()
                          ? 'Lié'
                          : ozonBlockedByUnknownSector
                          ? 'Secteur requis'
                          : 'API Prête'}
                      </span>
                    )}
                  </div>

                  {/* Ozon Express 1-Click API Block */}
                  {carrierInput === 'Ozon Express' && (
                    <div className="space-y-2">
                      {!trackingInput.trim() && casaSectorMatch && (
                        <div
                          className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] font-medium flex items-center justify-between gap-2 ${
                            casaSectorMatch.confidence === 'default'
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                              : 'bg-sky-500/10 border-sky-500/25 text-[#0284c7] dark:text-[#38bdf8]'
                          }`}
                        >
                          <span className="truncate">
                            {casaSectorMatch.confidence === 'default' ? (
                              <>Quartier non reconnu — choisissez le secteur exact</>
                            ) : (
                              <>
                                Secteur {casaSectorMatch.sectorNumber} :{' '}
                                <strong>{casaSectorMatch.sectorNameFr}</strong>
                                {casaSectorMatch.confidence === 'quartier'
                                  ? ` (${casaSectorMatch.matchedQuartier})`
                                  : ''}
                              </>
                            )}
                          </span>
                          <span className="font-mono font-bold shrink-0">
                            {casaSectorMatch.deliveredPrice} DH
                          </span>
                        </div>
                      )}

                      {!trackingInput.trim() && ozonCities.length > 0 && (
                        <select
                          value={ozonCityId}
                          onChange={(e) => setOzonCityId(e.target.value)}
                          className={`w-full px-2.5 py-2 rounded-xl text-[11px] font-medium ${ui.input} ${
                            ozonBlockedByUnknownSector ? 'border-amber-400 ring-1 ring-amber-400/40' : ''
                          }`}
                        >
                          <option value="">
                            {casaSectorMatch
                              ? casaSectorMatch.confidence === 'default'
                                ? 'Sélectionner obligatoirement le secteur Casablanca…'
                                : `Auto : Casablanca – ${casaSectorMatch.sectorNameFr} (${casaSectorMatch.deliveredPrice} DH)`
                              : `Ville Ozon : ${order.shippingCity || 'Maroc'} (auto-détectée)`}
                          </option>
                          {ozonCities.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} · {c.deliveredPrice} DH{c.delay ? ` · ${c.delay}` : ''}
                            </option>
                          ))}
                        </select>
                      )}

                      {!trackingInput.trim() ? (
                        <>
                          <div className={`grid grid-cols-3 gap-1.5 p-2 rounded-xl text-[10px] ${ui.well}`}>
                            <div className="min-w-0">
                              <span className={`block uppercase tracking-wider text-[8.5px] font-bold ${ui.faint}`}>
                                Téléphone
                              </span>
                              <span className="font-mono font-bold truncate block">
                                {order.customerPhone || '—'}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className={`block uppercase tracking-wider text-[8.5px] font-bold ${ui.faint}`}>
                                COD
                              </span>
                              <span className="font-mono font-bold text-sky-600 dark:text-[#38bdf8] block">
                                {Math.max(0, Math.round(remaining))} DH
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className={`block uppercase tracking-wider text-[8.5px] font-bold ${ui.faint}`}>
                                Colis
                              </span>
                              <span className="font-semibold truncate block">
                                Parfum · Fragile
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleOzonDispatch}
                            disabled={ozonBusy !== null || ozonBlockedByUnknownSector}
                            className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${ui.primaryBtn}`}
                          >
                            <Send size={13} />
                            <span>
                              {ozonBusy === 'ship'
                                ? 'Envoi vers Ozon Express…'
                                : ozonBlockedByUnknownSector
                                ? 'Sélectionner le secteur d’abord'
                                : 'Créer colis Ozon Express'}
                            </span>
                          </button>
                        </>
                      ) : (
                        <div className="space-y-2">
                          <div className={`p-2.5 rounded-xl flex items-center justify-between gap-2 ${ui.well}`}>
                            <div className="min-w-0">
                              <span className={`block text-[9px] font-bold uppercase tracking-wider ${ui.faint}`}>
                                Suivi Ozon Express
                              </span>
                              {trackingLookupUrl ? (
                                <a
                                  href={trackingLookupUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11.5px] font-mono font-bold text-sky-600 dark:text-[#38bdf8] hover:underline inline-flex items-center gap-1 truncate"
                                >
                                  <span className="truncate">{trackingInput.trim()}</span>
                                  <ExternalLink size={10} className="shrink-0" />
                                </a>
                              ) : (
                                <span className="text-[11.5px] font-mono font-bold truncate block">
                                  {trackingInput.trim()}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={handleOzonLiveTracking}
                              disabled={ozonBusy !== null}
                              className={`py-1.5 px-3 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 ${ui.ghostBtn}`}
                            >
                              <RotateCcw
                                size={11}
                                className={ozonBusy === 'track' ? 'animate-spin text-[#0ea5e9]' : 'text-[#0ea5e9]'}
                              />
                              <span>{ozonBusy === 'track' ? 'Sync…' : 'Suivi API'}</span>
                            </button>
                          </div>

                          {/* Official Bon de livraison (BL) + Printable Labels */}
                          {ozonBlRef ? (
                            <div className={`p-2.5 rounded-xl space-y-2 ${ui.well}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-[9px] font-bold uppercase tracking-wider ${ui.faint}`}>
                                  Bon de ramassage (BL)
                                </span>
                                <span className="text-[10.5px] font-mono font-bold text-emerald-600 dark:text-emerald-400 truncate">
                                  {ozonBlRef}
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-1.5">
                                <a
                                  href={`https://client.ozoneexpress.ma/pdf-delivery-note?dn-ref=${encodeURIComponent(ozonBlRef)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`py-1.5 px-2 rounded-lg text-[10px] font-bold text-center inline-flex items-center justify-center gap-1 ${ui.ghostBtn}`}
                                >
                                  <Printer size={10} className="text-sky-500" />
                                  <span>PDF BL</span>
                                </a>
                                <a
                                  href={`https://client.ozoneexpress.ma/pdf-delivery-note-tickets?dn-ref=${encodeURIComponent(ozonBlRef)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`py-1.5 px-2 rounded-lg text-[10px] font-bold text-center inline-flex items-center justify-center gap-1 ${ui.ghostBtn}`}
                                >
                                  <FileText size={10} className="text-sky-500" />
                                  <span>A4</span>
                                </a>
                                <a
                                  href={`https://client.ozoneexpress.ma/pdf-delivery-note-tickets-4-4?dn-ref=${encodeURIComponent(ozonBlRef)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`py-1.5 px-2 rounded-lg text-[10px] font-bold text-center inline-flex items-center justify-center gap-1 ${ui.ghostBtn}`}
                                >
                                  <Printer size={10} className="text-sky-500" />
                                  <span>10×10</span>
                                </a>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={handleOzonCreateBl}
                              disabled={ozonBusy !== null}
                              className="w-full py-2 px-3 rounded-xl bg-sky-500/12 hover:bg-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8] hover:text-white border border-sky-500/30 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Printer size={12} />
                              <span>
                                {ozonBusy === 'bl'
                                  ? 'Création du BL…'
                                  : 'Créer Bon de ramassage (BL)'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}

                      {ozonFeedback && (
                        <div
                          className={`px-3 py-2 rounded-xl text-[11px] font-medium border ${
                            ozonFeedback.tone === 'success'
                              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                              : ozonFeedback.tone === 'warning'
                              ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {ozonFeedback.message}
                        </div>
                      )}

                      {/* Live Ozon Express Status Pill + Assigned Livreur Phone Card */}
                      {trackingInput.trim() && (
                        <div className={`p-2.5 rounded-xl space-y-2 ${ui.well}`}>
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className={`text-[9.5px] font-bold uppercase tracking-wider ${ui.faint}`}>
                              Statut Ozon &amp; Livreur
                            </span>
                            {activeOzonStatusLabel && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  /livr|encaisse/i.test(activeOzonStatusLabel)
                                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                    : /retour|refus|annul|hors zone/i.test(activeOzonStatusLabel)
                                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
                                    : /pas de r|injoignable|report|boite/i.test(activeOzonStatusLabel)
                                    ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                    : /distribution/i.test(activeOzonStatusLabel)
                                    ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30'
                                    : 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/30'
                                }`}
                              >
                                {activeOzonStatusLabel}
                              </span>
                            )}
                          </div>

                          {activeLivreurPhone || activeLivreurName ? (
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold truncate">
                                  {activeLivreurName || 'Livreur Ozon Express'}
                                </div>
                                {activeLivreurPhone && (
                                  <a
                                    href={`tel:${activeLivreurPhone}`}
                                    className="text-[11.5px] font-mono font-bold text-sky-600 dark:text-[#38bdf8] hover:underline"
                                  >
                                    {activeLivreurPhone}
                                  </a>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {activeLivreurPhone && (
                                  <>
                                    <a
                                      href={`tel:${activeLivreurPhone}`}
                                      className="px-2 py-1 rounded-lg bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/25 text-[10px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Phone size={10} />
                                      <span>Appeler</span>
                                    </a>
                                    <a
                                      href={`https://wa.me/${normalizePhoneForWa(activeLivreurPhone)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2 py-1 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold inline-flex items-center gap-1"
                                    >
                                      <MessageCircle size={10} />
                                      <span>WA</span>
                                    </a>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setShowLivreurEditor((v) => !v)}
                                  className={`p-1 rounded-lg cursor-pointer ${ui.ghostBtn}`}
                                  title="Modifier livreur"
                                >
                                  <Edit3 size={10} />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[10.5px] ${ui.muted}`}>
                                N° du livreur non transmis par Ozon pour ce colis.
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowLivreurEditor((v) => !v)}
                                className="text-[10px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer shrink-0"
                              >
                                {showLivreurEditor ? 'Fermer' : '+ Ajouter'}
                              </button>
                            </div>
                          )}

                          {showLivreurEditor && (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 pt-1">
                              <input
                                type="text"
                                value={livreurNameInput}
                                onChange={(e) => setLivreurNameInput(e.target.value)}
                                placeholder="Nom livreur"
                                className={`sm:col-span-5 px-2 py-1.5 rounded-lg text-[11px] ${ui.input}`}
                              />
                              <input
                                type="tel"
                                value={livreurPhoneInput}
                                onChange={(e) => setLivreurPhoneInput(e.target.value)}
                                placeholder="06XXXXXXXX"
                                className={`sm:col-span-5 px-2 py-1.5 rounded-lg text-[11px] font-mono ${ui.input}`}
                              />
                              <button
                                type="button"
                                onClick={handleSaveLivreurInfo}
                                disabled={isSavingLivreur}
                                className={`sm:col-span-2 px-2 py-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                              >
                                {isSavingLivreur ? '...' : 'OK'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Live Ozon Express Courier Comments & Tracking History */}
                      {ozonTrackingDetails &&
                        (ozonTrackingDetails.latestComment ||
                          ozonTrackingDetails.history.length > 0) && (
                          <div className={`p-2.5 rounded-xl space-y-2 ${ui.well}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[9.5px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${ui.faint}`}
                              >
                                <MessageCircle size={10} className="text-sky-500" />
                                <span>Commentaires &amp; Historique Ozon</span>
                              </span>
                              {ozonTrackingDetails.updatedAt && (
                                <span className={`text-[9.5px] font-mono ${ui.faint}`}>
                                  {ozonTrackingDetails.updatedAt}
                                </span>
                              )}
                            </div>

                            {ozonTrackingDetails.latestComment && (
                              <div
                                className={`p-2.5 rounded-lg border text-[11px] leading-snug flex items-start gap-2 ${
                                  order.status === 'returned' ||
                                  order.status === 'refused' ||
                                  ozonTrackingDetails.mappedStatus === 'returned' ||
                                  ozonTrackingDetails.mappedStatus === 'refused'
                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-200'
                                    : 'bg-sky-500/10 border-sky-500/25 text-sky-800 dark:text-sky-200'
                                }`}
                              >
                                {order.status === 'returned' ||
                                order.status === 'refused' ||
                                ozonTrackingDetails.mappedStatus === 'returned' ||
                                ozonTrackingDetails.mappedStatus === 'refused' ? (
                                  <AlertTriangle size={13} className="shrink-0 mt-0.5 text-rose-500" />
                                ) : (
                                  <MessageCircle size={13} className="shrink-0 mt-0.5 text-sky-500" />
                                )}
                                <div className="min-w-0">
                                  <span className="block text-[9px] font-bold uppercase tracking-wider opacity-80">
                                    {order.status === 'returned' ||
                                    order.status === 'refused' ||
                                    ozonTrackingDetails.mappedStatus === 'returned' ||
                                    ozonTrackingDetails.mappedStatus === 'refused'
                                      ? 'Motif retour / refus (Ozon)'
                                      : 'Dernier commentaire livreur'}
                                  </span>
                                  <span className="font-semibold break-words">
                                    {ozonTrackingDetails.latestComment}
                                  </span>
                                </div>
                              </div>
                            )}

                            {ozonTrackingDetails.history.length > 0 && (
                              <div className="max-h-36 overflow-y-auto pr-1 space-y-1.5">
                                {ozonTrackingDetails.history.map((step, i) => (
                                  <div
                                    key={`${step.date || ''}-${step.status}-${i}`}
                                    className={`pl-2.5 border-l-2 space-y-0.5 text-[10.5px] ${
                                      /retour|refus|annul/i.test(step.status)
                                        ? 'border-rose-500/60'
                                        : /livr|encaisse/i.test(step.status)
                                        ? 'border-emerald-500/60'
                                        : 'border-sky-500/40'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold truncate">{step.status || 'Mise à jour'}</span>
                                      {step.date && (
                                        <span className={`text-[9.5px] font-mono shrink-0 ${ui.faint}`}>
                                          {step.date}
                                        </span>
                                      )}
                                    </div>
                                    {step.comment && (
                                      <p className={`text-[10px] leading-snug break-words ${ui.muted}`}>
                                        « {step.comment} »
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                  )}

                  {/* Minimal Manual Tracking Row */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={trackingInput}
                      onChange={(e) => setTrackingInput(e.target.value)}
                      placeholder="N° de suivi manuel…"
                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-[11px] font-mono ${ui.input}`}
                    />
                    <button
                      type="button"
                      onClick={handleSaveShippingAndTracking}
                      disabled={isSavingPayment}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50 shrink-0 ${ui.ghostBtn}`}
                    >
                      {isSavingPayment ? '...' : 'Sauver'}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* RIGHT ACTION RAIL (5 COLS): CLIENT VIP + WHATSAPP CONCIERGE + TIMELINE */}
          <aside className={`lg:col-span-5 p-4 sm:p-6 space-y-4 ${ui.sideColumn}`}>
            {/* C. CLIENT IDENTITY & TRUST */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-2xl text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-md shadow-sky-500/20"
                    style={{
                      background:
                        'linear-gradient(135deg, #38bdf8 0%, var(--admin-accent, #0ea5e9) 100%)',
                    }}
                  >
                    {getInitials(order.customerName)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-extrabold text-sm truncate">{order.customerName}</h3>
                      <button
                        type="button"
                        onClick={() => setShowEditClient((prev) => !prev)}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${ui.muted} hover:text-sky-500`}
                        title="Modifier nom ou ville"
                      >
                        <Edit3 size={12} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        {order.customerPhone || 'Sans téléphone'}
                      </a>
                      {order.customerPhone && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(order.customerPhone);
                            setPhoneCopied(true);
                            setTimeout(() => setPhoneCopied(false), 1800);
                          }}
                          className={`text-[10px] hover:text-sky-500 cursor-pointer font-semibold ${ui.muted}`}
                        >
                          {phoneCopied ? 'Copié' : 'Copier'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  {customerHistory.count > 1 ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomerHistory((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 cursor-pointer hover:bg-emerald-500/20 transition-colors"
                    >
                      <ShieldCheck size={11} />
                      <span>Fidèle · {customerHistory.count} cmd</span>
                    </button>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${trustScore.badge}`}
                    >
                      <TrustIcon size={11} />
                      <span>{trustScore.label}</span>
                    </span>
                  )}
                  <span className={`text-[10px] ${ui.faint}`}>{trustScore.desc}</span>
                </div>
              </div>

              {showEditClient && (
                <div className={`p-3 rounded-xl space-y-2 ${ui.well}`}>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editClientName}
                      onChange={(e) => setEditClientName(e.target.value)}
                      placeholder="Nom complet"
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${ui.input}`}
                    />
                    <input
                      type="text"
                      value={editClientCity}
                      onChange={(e) => setEditClientCity(e.target.value)}
                      placeholder="Ville"
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${ui.input}`}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEditClient(false)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${ui.muted}`}
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveClientEdits}
                      disabled={isSavingPayment || !editClientName.trim()}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                    >
                      Mettre à jour
                    </button>
                  </div>
                </div>
              )}

              {showCustomerHistory && customerHistory.orders.length > 0 && (
                <div className={`p-2.5 rounded-xl space-y-1.5 ${ui.well}`}>
                  <div className={`flex items-center justify-between text-[10.5px] font-bold ${ui.muted}`}>
                    <span>
                      {customerHistory.deliveredCount}/{customerHistory.orders.length} livrées
                    </span>
                    <span className="font-mono text-sky-600 dark:text-sky-400">
                      {formatMAD(customerHistory.totalSpent)} cumulés
                    </span>
                  </div>
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    {customerHistory.orders.map((hist) => (
                      <button
                        key={hist.id}
                        type="button"
                        onClick={() => onSelectOrder(hist)}
                        className={`w-full flex items-center justify-between px-2 py-1 rounded-lg text-[10.5px] transition-colors cursor-pointer ${
                          hist.id === order.id
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 font-bold'
                            : 'hover:bg-sky-500/10'
                        }`}
                      >
                        <span className="font-mono">#{hist.orderNumber}</span>
                        <span className={ui.muted}>{hist.status}</span>
                        <span className="font-mono font-bold">
                          {formatMAD(Number(hist.total) || 0)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div
                className={`text-[11px] flex items-center justify-between pt-2.5 border-t gap-2 ${ui.divider} ${ui.muted}`}
              >
                <span className="truncate">
                  {order.customerEmail || `Ville : ${order.shippingCity || 'Maroc'}`}
                </span>
                <Link
                  href="/admin/customers"
                  className="font-bold text-sky-600 dark:text-sky-400 hover:underline shrink-0 inline-flex items-center gap-0.5"
                >
                  <span>Voir CRM</span>
                  <ArrowUpRight size={11} />
                </Link>
              </div>
            </section>

            {/* D. CONCIERGERIE WHATSAPP (Brand-Harmonized Midnight/Pearl Frame + Emerald CTA) */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-500 flex items-center justify-center">
                    <MessageCircle size={14} />
                  </span>
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                      Conciergerie WhatsApp
                    </h3>
                    <p className={`text-[10px] ${ui.faint}`}>FR · Darija · العربية · EN</p>
                  </div>
                </div>

                {/* Language Switcher (Brand Cerulean Active) */}
                <div
                  className={`flex items-center p-0.5 rounded-xl border ${
                    isDark ? 'bg-[#060a13] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  {(
                    [
                      { id: 'fr', label: 'FR' },
                      { id: 'darija', label: 'Darija' },
                      { id: 'ar', label: 'العربية' },
                      { id: 'en', label: 'EN' },
                    ] as const
                  ).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => handleSelectWaLang(l.id)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                        waLang === l.id
                          ? 'bg-[#0ea5e9] text-white shadow-xs'
                          : `${ui.muted} hover:text-current`
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quiet Scenario Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'CONFIRM', label: 'Confirmer' },
                    { id: 'OUT_OF_STOCK', label: 'Rupture' },
                    { id: 'SHIPPED', label: 'Expédition' },
                    { id: 'LOCATION', label: 'GPS' },
                    { id: 'UNREACHABLE', label: 'Injoignable' },
                    { id: 'ADVANCE', label: 'Acompte' },
                  ] as const
                ).map((tab) => {
                  const isActive = waPreset === tab.id;
                  const isStockTab = tab.id === 'OUT_OF_STOCK';
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectWaPreset(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                        isActive
                          ? isStockTab
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/45'
                            : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/45'
                          : `${ui.ghostBtn} opacity-80 hover:opacity-100`
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Clean Editable Composer */}
              <div className={`rounded-xl p-3 space-y-2 ${ui.well}`}>
                <textarea
                  rows={8}
                  dir={waLang === 'ar' ? 'rtl' : 'ltr'}
                  value={waMessageText}
                  onChange={(e) => setWaMessageText(e.target.value)}
                  className="w-full min-h-[150px] max-h-[280px] text-[11.5px] leading-relaxed bg-transparent border-0 focus:outline-none focus:ring-0 resize-y font-sans"
                  placeholder="Rédigez le message WhatsApp..."
                />

                <div className={`flex items-center justify-between gap-2 pt-2 border-t ${ui.divider}`}>
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setWaMessageText((prev) => `${prev}\nCOD : ${formatMAD(remaining)}`)
                      }
                      className={`text-[10px] px-2 py-0.5 rounded-md font-mono font-semibold cursor-pointer ${ui.ghostBtn}`}
                    >
                      + COD ({formatMAD(remaining)})
                    </button>
                    {trackingInput.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          setWaMessageText(
                            (prev) => `${prev}\nSuivi ${carrierInput} : ${trackingInput.trim()}`
                          )
                        }
                        className={`text-[10px] px-2 py-0.5 rounded-md font-mono font-semibold cursor-pointer ${ui.ghostBtn}`}
                      >
                        + Suivi
                      </button>
                    )}
                  </div>
                  <span className={`text-[10px] font-mono ${ui.faint}`}>
                    {waMessageText.length} car.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMessageText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <MessageCircle size={14} />
                  <span>Discuter sur WhatsApp</span>
                  <ArrowUpRight size={13} />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    if (!waMessageText) return;
                    navigator.clipboard?.writeText(waMessageText);
                    setWaCopied(true);
                    setTimeout(() => setWaCopied(false), 1800);
                  }}
                  className={`p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${ui.ghostBtn}`}
                  title="Copier le message"
                >
                  {waCopied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              </div>
            </section>

            {/* E. AUDIT & TIMELINE RAIL */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History size={14} className="text-sky-500" />
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                    Journal d&apos;Audit &amp; Notes
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10.5px] font-mono font-semibold ${ui.faint}`}>
                    {timelineList.length} entrée(s)
                  </span>
                  {timelineList.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAllTimeline((prev) => !prev)}
                      className="text-[10.5px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {showAllTimeline ? 'Réduire' : 'Tout voir'}
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Operator Call Outcome Chips */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={isLoggingQuickEvent}
                  onClick={() =>
                    handleQuickTimelineLog(
                      'Client injoignable lors de la tentative d’appel',
                      'CALL_ATTEMPT'
                    )
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors ${ui.ghostBtn}`}
                >
                  <PhoneMissed size={11} className="text-indigo-500" />
                  <span>Injoignable</span>
                </button>
                <button
                  type="button"
                  disabled={isLoggingQuickEvent}
                  onClick={() =>
                    handleQuickTimelineLog(
                      'Appel confirmé avec le client • adresse vérifiée',
                      'CALL_ATTEMPT'
                    )
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors ${ui.ghostBtn}`}
                >
                  <PhoneCall size={11} className="text-emerald-500" />
                  <span>Confirmée tél</span>
                </button>
                <button
                  type="button"
                  disabled={isLoggingQuickEvent}
                  onClick={() =>
                    handleQuickTimelineLog('Client a demandé un rappel ultérieur', 'CALL_ATTEMPT')
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors ${ui.ghostBtn}`}
                >
                  <Clock size={11} className="text-sky-500" />
                  <span>À rappeler</span>
                </button>
              </div>

              {/* Clean Timeline Rail */}
              <div className="max-h-40 overflow-y-auto pr-1 space-y-2.5 pl-1">
                {displayedTimeline.map((entry, idx) => (
                  <div
                    key={entry.id || idx}
                    className={`relative pl-4 border-l ${ui.divider} space-y-0.5`}
                  >
                    <span
                      className={`absolute -left-[4.5px] top-1.5 w-2 h-2 rounded-full ${
                        entry.status === 'delivered'
                          ? 'bg-emerald-500'
                          : entry.status === 'CALL_ATTEMPT'
                          ? 'bg-indigo-500'
                          : entry.status === 'refused' || entry.status === 'returned'
                          ? 'bg-rose-500'
                          : 'bg-[#0ea5e9]'
                      }`}
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold truncate">{entry.title || entry.status}</span>
                      <span className={`text-[10px] font-mono shrink-0 ${ui.faint}`}>
                        {new Date(entry.createdAt).toLocaleDateString('fr-MA', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    {entry.description && (
                      <p className={`text-[10.5px] leading-snug ${ui.muted}`}>
                        {entry.description}
                      </p>
                    )}
                    {entry.actorName && (
                      <p className="text-[9.5px] font-semibold text-sky-600 dark:text-sky-400">
                        Par {entry.actorName}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Confidential Note Composer */}
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={newInternalNote}
                  onChange={(e) => setNewInternalNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newInternalNote.trim()) {
                        onAddTimelineNote(newInternalNote.trim(), 'NOTE');
                        setNewInternalNote('');
                      }
                    }
                  }}
                  placeholder="Ajouter une note interne..."
                  className={`flex-1 px-3 py-2 rounded-xl text-xs ${ui.input}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newInternalNote.trim()) {
                      onAddTimelineNote(newInternalNote.trim(), 'NOTE');
                      setNewInternalNote('');
                    }
                  }}
                  disabled={!newInternalNote.trim()}
                  className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-35 ${ui.primaryBtn}`}
                  title="Enregistrer la note"
                >
                  <Send size={13} />
                </button>
              </div>
            </section>
          </aside>
        </div>

        {/* 4. MOBILE COMPACT THUMB-ZONE BAR */}
        <div
          className={`sm:hidden px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 relative z-10 ${ui.header}`}
          style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}
        >
          {order.customerPhone && (
            <a
              href={`tel:${order.customerPhone}`}
              className={`h-10 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 ${ui.ghostBtn}`}
            >
              <Phone size={14} className="text-sky-500" />
              <span>Appeler</span>
            </a>
          )}
          {order.customerPhone && (
            <a
              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMessageText)}`}
              target="_blank"
              rel="noreferrer"
              className="h-10 px-3 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
            </a>
          )}
          <a
            href={`/invoice/${order.orderNumber}`}
            target="_blank"
            rel="noreferrer"
            className={`h-10 px-3 rounded-xl font-bold text-xs flex items-center justify-center ${ui.ghostBtn}`}
            title="Facture PDF / Impression"
          >
            <FileText size={14} />
          </a>
          {(order.status === 'pending' || order.status === 'unconfirmed') && (
            <button
              type="button"
              onClick={() =>
                onStatusChange(order.id, 'processing', {
                  customNote: 'Commande confirmée et envoyée en préparation',
                })
              }
              className={`flex-1 h-10 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${ui.primaryBtn}`}
            >
              <Check size={14} />
              <span>Confirmer</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
