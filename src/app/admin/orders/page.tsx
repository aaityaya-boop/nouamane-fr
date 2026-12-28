'use client';

import React, { useState, useEffect, useMemo, Suspense, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ChevronDown,
  X,
  Printer,
  PackageOpen,
  CreditCard,
  Truck,
  RefreshCw,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Phone,
  MessageCircle,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  Eye,
  Calendar,
  Filter,
  Download,
  ClipboardList,
  Headphones,
  LayoutList,
  UserCheck,
  BarChart3,
  Layers,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  TrendingUp,
  User,
  Package,
  Target,
  Calculator,
  ShieldCheck,
  ShieldAlert,
  Send,
  FileSpreadsheet,
  CheckSquare,
  Square,
  FileText,
  SlidersHorizontal,
  ChevronRight,
  QrCode,
  DollarSign,
  HelpCircle,
  Share2,
  Trash2,
  Plus
} from 'lucide-react';
import { buildOrderWaMessage, buildOrderWaUrl } from '@/lib/orderWhatsApp';
import OrderTimelineStepper from '@/components/OrderTimelineStepper';
import OrderTimelineFull from '@/components/OrderTimelineFull';
import OrderDetailModal from '@/components/admin/OrderDetailModal';
import CreateOrderModal from '@/components/admin/CreateOrderModal';
import OrdersPickListModal from '@/components/admin/OrdersWorkstationModals';
import OrdersCallDeskView from '@/components/admin/OrdersCallDeskView';

type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'refused' | 'returned' | 'unconfirmed';

interface OrderItem {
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

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  unconfirmed: 'Non confirmée',
  processing: 'En préparation',
  shipped: 'En livraison',
  delivered: 'Livrée & Encaissée',
  refused: 'Refusée',
  returned: 'Retour',
};

const STATUS_CLASSES: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  pending: {
    bg: 'bg-slate-100/90 dark:bg-white/[0.06]',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200/80 dark:border-white/[0.1]',
    dot: 'bg-slate-400',
  },
  unconfirmed: {
    bg: 'bg-orange-50/90 dark:bg-orange-500/15',
    text: 'text-orange-700 dark:text-orange-300',
    border: 'border-orange-200/80 dark:border-orange-500/30',
    dot: 'bg-orange-500',
  },
  processing: {
    bg: 'bg-sky-50/90 dark:bg-sky-500/15',
    text: 'text-[#0284c7] dark:text-[#38bdf8]',
    border: 'border-sky-200/80 dark:border-sky-500/30',
    dot: 'bg-[#0ea5e9]',
  },
  shipped: {
    bg: 'bg-purple-50/90 dark:bg-purple-500/15',
    text: 'text-purple-700 dark:text-purple-300',
    border: 'border-purple-200/80 dark:border-purple-500/30',
    dot: 'bg-purple-500',
  },
  delivered: {
    bg: 'bg-emerald-50/90 dark:bg-emerald-500/15',
    text: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-200/80 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  refused: {
    bg: 'bg-rose-50/90 dark:bg-rose-500/15',
    text: 'text-rose-800 dark:text-rose-300',
    border: 'border-rose-200/80 dark:border-rose-500/30',
    dot: 'bg-rose-500',
  },
  returned: {
    bg: 'bg-rose-50/90 dark:bg-rose-500/15',
    text: 'text-rose-800 dark:text-rose-300',
    border: 'border-rose-200/80 dark:border-rose-500/30',
    dot: 'bg-rose-600',
  },
};

const OZON_FILTER_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'new_parcel', label: 'Ozon : Nouveau Colis' },
  { id: 'picked_up', label: 'Ozon : Ramassé' },
  { id: 'in_transit', label: 'Ozon : Expédié / Transit' },
  { id: 'at_hub', label: 'Ozon : Reçu agence' },
  { id: 'out_for_delivery', label: 'Ozon : Mise en distribution' },
  { id: 'no_answer', label: 'Ozon : Pas de réponse / Injoignable' },
  { id: 'postponed', label: 'Ozon : Reporté' },
  { id: 'delivered', label: 'Ozon : Livré' },
  { id: 'refused', label: 'Ozon : Refusé' },
  { id: 'returned', label: 'Ozon : En retour / Retourné' },
  { id: 'cancelled', label: 'Ozon : Annulé' },
  { id: 'issue', label: 'Ozon : Incident / Hors zone' },
];

function getOzonStatusPillCls(statusText?: string | null): string {
  const s = (statusText || '').toLowerCase();
  if (/livr|encaiss/.test(s)) {
    return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
  }
  if (/retour|refus|annul|hors zone/.test(s)) {
    return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25';
  }
  if (/pas de r|injoignable|report|boite|programm/.test(s)) {
    return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25';
  }
  if (/distribution/.test(s)) {
    return 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25';
  }
  if (/ramass|picked/.test(s)) {
    return 'bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/25';
  }
  return 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-400/25';
}

const SOURCE_BADGE_MAP: Record<string, { label: string; cls: string }> = {
  whatsapp: {
    label: 'WhatsApp',
    cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  instagram: {
    label: 'Instagram',
    cls: 'bg-pink-500/12 text-pink-700 dark:text-pink-300 border-pink-500/25',
  },
  tiktok: {
    label: 'TikTok',
    cls: 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/25',
  },
  phone: {
    label: 'Tél.',
    cls: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  },
  boutique: {
    label: 'Boutique',
    cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
  other: {
    label: 'Manuel',
    cls: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-400/25',
  },
};

function InstagramGlyph({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function OrderSourceBadge({ source }: { source?: string | null }) {
  const key = (source || 'website').toLowerCase();
  if (key === 'website') return null;
  const cfg = SOURCE_BADGE_MAP[key];
  if (!cfg) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wider shrink-0 ${cfg.cls}`}
    >
      {key === 'instagram' && <InstagramGlyph size={9} />}
      {key === 'whatsapp' && <MessageCircle size={9} />}
      {key === 'phone' && <Phone size={9} />}
      <span>{cfg.label}</span>
    </span>
  );
}

const normalizePhoneKey = (phone?: string | null) => (phone || '').replace(/\D/g, '').slice(-9);

const formatRelativeAge = (dateStr: string, nowMs: number) => {
  const diffMs = Math.max(0, nowMs - new Date(dateStr).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}j`;
};

const TOP_MOROCCAN_CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Salé', 'Meknès'];

const formatMAD = (amount: number) => {
  return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 }).format(amount);
};

const parseOrderItemsSafe = (itemsString?: string): OrderItem[] => {
  try {
    return JSON.parse(itemsString || '[]');
  } catch {
    return [];
  }
};

const buildWhatsAppPresetText = (
  presetType: 'CONFIRM' | 'OUT_OF_STOCK' | 'ADVANCE' | 'SHIPPED' | 'LOCATION' | 'UNREACHABLE',
  order: any
) => {
  if (!order) return '';
  return buildOrderWaMessage('fr', presetType, order, parseOrderItemsSafe(order.items));
};

function OrdersPageContent() {
  const searchParams = useSearchParams();
  const highlightParam = searchParams.get('highlight');
  const orderIdParam = searchParams.get('orderId');
  const orderNumberParam = searchParams.get('orderNumber');
  const tabParam = searchParams.get('tab');
  const searchParam = searchParams.get('search');

  const [orders, setOrders] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [workspaceMode, setWorkspaceMode] = useState<'REGISTRY' | 'CALL_DESK'>('REGISTRY');
  const [showPickListModal, setShowPickListModal] = useState<boolean>(false);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showCityInsights, setShowCityInsights] = useState<boolean>(false);
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'OVERDUE' | 'REPEAT' | 'AT_RISK' | 'SECURED'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [ozonStageFilter, setOzonStageFilter] = useState<string>('ALL');

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState(searchParam || '');
  const [activeTab, setActiveTab] = useState<string>(tabParam || 'ALL');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'UNPAID' | 'PARTIAL' | 'PAID'>('ALL');
  const [sortBy, setSortBy] = useState<'DATE_DESC' | 'TOTAL_DESC' | 'TOTAL_ASC' | 'PRIORITY'>('DATE_DESC');
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // View switch: 'OPERATIONAL' vs 'FINANCIAL' (Executive ribbon)
  const [executiveView, setExecutiveView] = useState<'OPERATIONAL' | 'FINANCIAL'>('OPERATIONAL');

  // Delivery Fee configuration (Default: 35 MAD per order)
  const [shippingFeePerOrder, setShippingFeePerOrder] = useState<number>(35);
  const [estimationMode, setEstimationMode] = useState<'NET' | 'BRUT'>('NET');

  // Multi-Selection State for Bulk Actions
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState<boolean>(false);

  // Deletion State
  const [orderToDelete, setOrderToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState<string | null>(null);

  // Portal-Anchored Dropdown States (Zero Table Clipping!)
  const [waMenuAnchor, setWaMenuAnchor] = useState<{
    order: any;
    itemsSummary: string;
    total: number;
    paid: number;
    top: number;
    right: number;
    openUp: boolean;
  } | null>(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState<{
    order: any;
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);

  // Advance Payment State in Drawer
  const [advanceAmountInput, setAdvanceAmountInput] = useState<string>('');
  const [advanceMethodInput, setAdvanceMethodInput] = useState<string>('VIREMENT');
  const [advanceNotesInput, setAdvanceNotesInput] = useState<string>('');
  const [carrierInput, setCarrierInput] = useState<string>('Ozon Express');
  const [trackingInput, setTrackingInput] = useState<string>('');
  const [isSavingPayment, setIsSavingPayment] = useState<boolean>(false);
  const [paymentSavedMessage, setPaymentSavedMessage] = useState<string | null>(null);

  // Dedicated WhatsApp Studio & Order Modal State
  const [waPreset, setWaPreset] = useState<'CONFIRM' | 'OUT_OF_STOCK' | 'SHIPPED' | 'LOCATION' | 'UNREACHABLE' | 'ADVANCE'>('CONFIRM');
  const [waMessageText, setWaMessageText] = useState<string>('');

  // Target Highlight state (Spotlight)
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [highlightCountdown, setHighlightCountdown] = useState<number>(0);
  const [highlightedOrder, setHighlightedOrder] = useState<any | null>(null);

  useEffect(() => {
    if (editingOrder) {
      setAdvanceAmountInput(String(editingOrder.paidAmount || 0));
      setAdvanceMethodInput(editingOrder.advancePaymentMethod || 'VIREMENT');
      setAdvanceNotesInput(editingOrder.paymentNotes || '');
      setCarrierInput(editingOrder.carrier || 'Ozon Express');
      setTrackingInput(editingOrder.trackingNumber || '');
      setPaymentSavedMessage(null);
      setWaPreset('CONFIRM');
      setWaMessageText(buildWhatsAppPresetText('CONFIRM', editingOrder));
    }
  }, [editingOrder?.id, editingOrder?.paidAmount, editingOrder?.advancePaymentMethod, editingOrder?.paymentNotes, editingOrder?.carrier, editingOrder?.trackingNumber]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch('/api/admin/auth/me');
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
      }
    } catch (e) {
      console.error('Failed to fetch current user:', e);
    }
  };

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        if (editingOrder) {
          const updatedCurrent = data.find((o: any) => o.id === editingOrder.id);
          if (updatedCurrent) setEditingOrder(updatedCurrent);
        }
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchCurrentUser();

    // Silent background auto-sync of all active Ozon Express parcel statuses
    // Runs shortly after opening /admin/orders and every 5 min while tab is visible.
    const runSilentOzonSync = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const lastKey = 'nay_ozon_last_autosync_ms';
        const lastRun = Number(sessionStorage.getItem(lastKey) || 0);
        if (Date.now() - lastRun < 2 * 60 * 1000) return;
        sessionStorage.setItem(lastKey, String(Date.now()));
        const res = await fetch('/api/admin/orders/ozon-sync-all', { method: 'POST' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.success && data.updated > 0) {
          setDeleteSuccessMessage(
            `Sync auto Ozon Express : ${data.updated} statut${data.updated > 1 ? 's' : ''} mis à jour automatiquement.`
          );
          await fetchOrders();
        }
      } catch {
        // Silent background fail — never disrupt admin work
      }
    };

    const initialTimer = setTimeout(runSilentOzonSync, 3500);
    const interval = setInterval(runSilentOzonSync, 5 * 60 * 1000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);

  // Close Portal Dropdowns on outside mousedown, Escape or resize
  useEffect(() => {
    const handleOutsideMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (!target.closest('.whatsapp-dropdown-container') && !target.closest('.whatsapp-portal-menu')) {
        setWaMenuAnchor(null);
      }
      if (!target.closest('.status-dropdown-container') && !target.closest('.status-portal-menu')) {
        setStatusMenuAnchor(null);
      }
    };
    const handleKeyOrResize = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return;
      setWaMenuAnchor(null);
      setStatusMenuAnchor(null);
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    document.addEventListener('keydown', handleKeyOrResize);
    window.addEventListener('resize', handleKeyOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown);
      document.removeEventListener('keydown', handleKeyOrResize);
      window.removeEventListener('resize', handleKeyOrResize);
    };
  }, []);

  // Detect and Highlight Target Order for 12 seconds with Spotlight
  useEffect(() => {
    const targetKey = highlightParam || orderIdParam || orderNumberParam;
    if (!targetKey || orders.length === 0) return;

    const targetLower = targetKey.toLowerCase().trim();
    const matched = orders.find(
      (o) =>
        o.id === targetKey ||
        (o.orderNumber && o.orderNumber.toLowerCase() === targetLower) ||
        (o.orderNumber && o.orderNumber.toLowerCase().includes(targetLower))
    );

    if (matched) {
      setActiveTab('ALL');
      setCityFilter('ALL');
      setHighlightedOrderId(matched.id);
      setHighlightedOrder(matched);
      setHighlightCountdown(12);

      const scrollTimer = setTimeout(() => {
        const rowElement = document.getElementById(`order-row-${matched.id}`);
        if (rowElement) {
          rowElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 200);

      let remaining = 12;
      const interval = setInterval(() => {
        remaining -= 1;
        setHighlightCountdown(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
          setHighlightedOrderId(null);
          setHighlightedOrder(null);
        }
      }, 1000);

      return () => {
        clearTimeout(scrollTimer);
        clearInterval(interval);
      };
    }
  }, [orders, highlightParam, orderIdParam, orderNumberParam]);

  const handleStatusChange = async (
    orderId: string,
    newStatus: string,
    options?: { carrier?: string; trackingNumber?: string; customNote?: string; actorNameOverride?: string }
  ) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );

    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: orderId,
          status: newStatus,
          carrier: options?.carrier,
          trackingNumber: options?.trackingNumber,
          customNote: options?.customNote,
          actorNameOverride: options?.actorNameOverride || currentUser?.name,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  ...updated,
                  enrichedItems: updated.enrichedItems || o.enrichedItems,
                  customerOrdersCount: updated.customerOrdersCount ?? o.customerOrdersCount,
                }
              : o
          )
        );
        if (editingOrder && editingOrder.id === orderId) {
          setEditingOrder((prev: any) =>
            prev
              ? {
                  ...prev,
                  ...updated,
                  enrichedItems: updated.enrichedItems || prev.enrichedItems,
                  customerOrdersCount: updated.customerOrdersCount ?? prev.customerOrdersCount,
                }
              : updated
          );
          if (updated.ozonAutoPush?.trackingNumber) {
            setCarrierInput('Ozon Express');
            setTrackingInput(updated.ozonAutoPush.trackingNumber);
          }
        }
        if (updated.ozonAutoPush?.success && updated.ozonAutoPush.trackingNumber) {
          setDeleteSuccessMessage(
            `Commande confirmée & envoyée à Ozon Express (${updated.ozonAutoPush.trackingNumber} · ${updated.ozonAutoPush.cityMatched || ''}).`
          );
        } else if (updated.ozonAutoPush && !updated.ozonAutoPush.success) {
          setDeleteSuccessMessage(
            `Commande confirmée, mais envoi auto Ozon Express échoué : ${updated.ozonAutoPush.error}`
          );
        }
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  };

  const handleSavePayment = async (
    customPaid?: number,
    overrides?: {
      advancePaymentMethod?: string;
      paymentNotes?: string;
      carrier?: string;
      trackingNumber?: string;
      customerName?: string;
      city?: string;
    }
  ) => {
    if (!editingOrder) return;
    setIsSavingPayment(true);
    setPaymentSavedMessage(null);

    const amountToSave = customPaid !== undefined 
      ? customPaid 
      : Math.max(0, Number(advanceAmountInput) || 0);

    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingOrder.id,
          paidAmount: amountToSave,
          advancePaymentMethod: overrides?.advancePaymentMethod ?? advanceMethodInput,
          paymentNotes: overrides?.paymentNotes ?? advanceNotesInput,
          carrier: overrides?.carrier ?? carrierInput,
          trackingNumber: overrides?.trackingNumber ?? trackingInput,
          ...(overrides?.customerName ? { customerName: overrides.customerName } : {}),
          ...(overrides?.city ? { city: overrides.city } : {}),
          actorNameOverride: currentUser?.name || 'Admin NAY',
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setOrders((prev) =>
          prev.map((o) =>
            o.id === editingOrder.id
              ? {
                  ...o,
                  ...updated,
                  enrichedItems: updated.enrichedItems || o.enrichedItems,
                  customerOrdersCount: updated.customerOrdersCount ?? o.customerOrdersCount,
                }
              : o
          )
        );
        setEditingOrder((prev: any) =>
          prev
            ? {
                ...prev,
                ...updated,
                enrichedItems: updated.enrichedItems || prev.enrichedItems,
                customerOrdersCount: updated.customerOrdersCount ?? prev.customerOrdersCount,
              }
            : updated
        );
        setAdvanceAmountInput(String(updated.paidAmount || 0));
        setPaymentSavedMessage('Modifications enregistrées avec succès !');
        setTimeout(() => setPaymentSavedMessage(null), 3500);
      }
    } catch (err) {
      console.error('Failed to save payment advance:', err);
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleQuickAmount = async (amount: number) => {
    if (!editingOrder) return;
    const total = Number(editingOrder.total) || 0;
    const computed = Math.max(0, Math.min(total, amount));
    setAdvanceAmountInput(String(computed));
    await handleSavePayment(computed);
  };

  const handleAddTimelineNote = async (
    note: string,
    type: string = 'NOTE',
    extra?: { carrier?: string; trackingNumber?: string }
  ) => {
    if (!editingOrder) return;
    try {
      const res = await fetch(`/api/admin/orders/${editingOrder.id}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: type,
          title: type === 'CALL_ATTEMPT' ? 'Tentative d\'appel client' : 'Note interne',
          description: note,
          carrier: extra?.carrier,
          trackingNumber: extra?.trackingNumber,
          actorNameOverride: currentUser?.name || 'Admin NAY',
        }),
      });

      if (res.ok) {
        const resData = await res.json();
        if (resData?.event) {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === editingOrder.id
                ? {
                    ...o,
                    timeline: [...(o.timeline || []), resData.event],
                    ...(extra?.carrier ? { carrier: extra.carrier } : {}),
                    ...(extra?.trackingNumber ? { trackingNumber: extra.trackingNumber } : {}),
                  }
                : o
            )
          );
          setEditingOrder((prev: any) =>
            prev && prev.id === editingOrder.id
              ? {
                  ...prev,
                  timeline: [...(prev.timeline || []), resData.event],
                  ...(extra?.carrier ? { carrier: extra.carrier } : {}),
                  ...(extra?.trackingNumber ? { trackingNumber: extra.trackingNumber } : {}),
                }
              : prev
          );
        } else {
          await fetchOrders();
        }
      }
    } catch (e) {
      console.error('Failed to add timeline note:', e);
    }
  };

  const handleAddAttachment = async (data: { attachmentUrl: string; attachmentName: string; attachmentType: string; description?: string }) => {
    if (!editingOrder) return;
    try {
      const res = await fetch(`/api/admin/orders/${editingOrder.id}/attachment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attachmentUrl: data.attachmentUrl,
          attachmentName: data.attachmentName,
          attachmentType: data.attachmentType,
          description: data.description,
          actorNameOverride: currentUser?.name || 'Admin NAY',
        }),
      });

      if (res.ok) {
        const resData = await res.json();
        if (resData?.event) {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === editingOrder.id
                ? { ...o, timeline: [...(o.timeline || []), resData.event] }
                : o
            )
          );
          setEditingOrder((prev: any) =>
            prev && prev.id === editingOrder.id
              ? { ...prev, timeline: [...(prev.timeline || []), resData.event] }
              : prev
          );
        } else {
          await fetchOrders();
        }
      }
    } catch (e) {
      console.error('Failed to add attachment:', e);
    }
  };

  const getParsedItems = (itemsString?: string): OrderItem[] => {
    try {
      return JSON.parse(itemsString || '[]');
    } catch {
      return [];
    }
  };

  const getOrderDisplayItems = (order: any): OrderItem[] => {
    if (Array.isArray(order?.enrichedItems) && order.enrichedItems.length > 0) {
      return order.enrichedItems;
    }
    return getParsedItems(order?.items || '[]');
  };

  const handleCopyRef = (ref: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    setTimeout(() => setCopiedRef(null), 2000);
  };

  // Multi-job profile determination (defaults to ADMIN_FULL so all status transitions are unlocked)
  const jobProfile: 'CONFIRMATION' | 'PREPARATION' | 'LOGISTICS' | 'SUPPORT' | 'ADMIN_FULL' = useMemo(() => {
    if (!currentUser) return 'ADMIN_FULL';
    const role = (currentUser.role || '').toUpperCase();
    if (
      currentUser.isOwner ||
      role === 'OWNER' ||
      role === 'CO_OWNER' ||
      role === 'SUPER_ADMIN' ||
      role === 'ADMIN' ||
      role === 'GENERAL_MANAGER' ||
      role === 'FINANCE_DIRECTOR' ||
      role === 'ACCOUNTANT' ||
      role === 'AUDITOR_CONSULTANT'
    ) {
      return 'ADMIN_FULL';
    }
    if (role.includes('CONFIRMATION')) return 'CONFIRMATION';
    if (role.includes('PREPARATION') || role.includes('STOCK') || role.includes('INVENTORY')) return 'PREPARATION';
    if (role.includes('SHIPPING') || role.includes('LOGISTICS') || role.includes('OPERATIONS')) return 'LOGISTICS';
    if (role.includes('SUPPORT') || role.includes('CRM') || role.includes('CUSTOMER')) return 'SUPPORT';
    return 'ADMIN_FULL';
  }, [currentUser]);

  // Extract unique cities
  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => {
      if (o.shippingCity && o.shippingCity.trim()) {
        set.add(o.shippingCity.trim());
      }
    });
    return Array.from(set).sort();
  }, [orders]);

  // Repeat Buyer & Past Return Intelligence by Normalized Phone
  const phoneStatsMap = useMemo(() => {
    const map = new Map<string, { count: number; delivered: number; returned: number }>();
    orders.forEach((o) => {
      const key = normalizePhoneKey(o.customerPhone);
      if (!key || key.length < 7) return;
      const cur = map.get(key) || { count: 0, delivered: 0, returned: 0 };
      cur.count += 1;
      if (o.status === 'delivered') cur.delivered += 1;
      if (o.status === 'returned' || o.status === 'refused') cur.returned += 1;
      map.set(key, cur);
    });
    return map;
  }, [orders]);

  // Moroccan City Volume & RTS (Return-to-Sender) Intelligence
  const cityInsights = useMemo(() => {
    const map = new Map<
      string,
      { city: string; count: number; revenue: number; delivered: number; returned: number; dispatched: number }
    >();
    orders.forEach((o) => {
      const city = (o.shippingCity || 'Casablanca').trim();
      const cur = map.get(city) || { city, count: 0, revenue: 0, delivered: 0, returned: 0, dispatched: 0 };
      cur.count += 1;
      cur.revenue += Number(o.total) || 0;
      if (o.status === 'delivered') {
        cur.delivered += 1;
        cur.dispatched += 1;
      } else if (o.status === 'returned' || o.status === 'refused') {
        cur.returned += 1;
        cur.dispatched += 1;
      } else if (o.status === 'shipped') {
        cur.dispatched += 1;
      }
      map.set(city, cur);
    });
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        returnRate: item.dispatched > 0 ? Math.round((item.returned / item.dispatched) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [orders]);

  // SLA Overdue Queue (>12h unconfirmed or pending)
  const slaOverdueCount = useMemo(() => {
    return orders.filter((o) => {
      if (o.status !== 'pending' && o.status !== 'unconfirmed') return false;
      const ageHrs = (nowMs - new Date(o.createdAt).getTime()) / (1000 * 60 * 60);
      return ageHrs >= 12;
    }).length;
  }, [orders, nowMs]);

  const callDeskQueue = useMemo(() => {
    return orders.filter((o) => o.status === 'pending' || o.status === 'unconfirmed');
  }, [orders]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      ALL: orders.length,
      PENDING: orders.filter((o) => o.status === 'pending').length,
      UNCONFIRMED: orders.filter((o) => o.status === 'unconfirmed').length,
      PROCESSING: orders.filter((o) => o.status === 'processing' || o.status === 'confirmed').length,
      SHIPPED: orders.filter((o) => o.status === 'shipped').length,
      DELIVERED: orders.filter((o) => o.status === 'delivered').length,
      ISSUES: orders.filter((o) => o.status === 'refused' || o.status === 'returned').length,
      TO_CONFIRM_COMBINED: orders.filter((o) => o.status === 'pending' || o.status === 'unconfirmed').length,
    };
  }, [orders]);

  // Filtered & sorted orders
  const filteredOrders = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = orders.filter((o: any) => {
      const matchesSearch =
        !q ||
        (o.orderNumber && o.orderNumber.toLowerCase().includes(q)) ||
        (o.customerName && o.customerName.toLowerCase().includes(q)) ||
        (o.shippingCity && o.shippingCity.toLowerCase().includes(q)) ||
        (o.customerPhone && o.customerPhone.includes(q)) ||
        (o.items && String(o.items).toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (cityFilter !== 'ALL' && o.shippingCity !== cityFilter) {
        return false;
      }

      if (sourceFilter !== 'ALL') {
        const orderSrc = (o.orderSource || 'website').toLowerCase();
        if (orderSrc !== sourceFilter) return false;
      }

      if (ozonStageFilter !== 'ALL') {
        if ((o.ozonStage || '').toLowerCase() !== ozonStageFilter) return false;
      }

      if (paymentFilter === 'UNPAID') {
        const paid = Number(o.paidAmount) || 0;
        if (paid > 0) return false;
      } else if (paymentFilter === 'PARTIAL') {
        const paid = Number(o.paidAmount) || 0;
        const total = Number(o.total) || 0;
        if (paid <= 0 || paid >= total) return false;
      } else if (paymentFilter === 'PAID') {
        const paid = Number(o.paidAmount) || 0;
        const total = Number(o.total) || 0;
        if (paid < total || total <= 0) return false;
      }

      if (riskFilter !== 'ALL') {
        const paid = Number(o.paidAmount) || 0;
        const phoneKey = normalizePhoneKey(o.customerPhone);
        const phoneStat = phoneKey ? phoneStatsMap.get(phoneKey) : undefined;
        const phoneDigits = (o.customerPhone || '').replace(/[^0-9]/g, '');
        const ageHrs = (nowMs - new Date(o.createdAt).getTime()) / (1000 * 60 * 60);

        if (riskFilter === 'OVERDUE') {
          if (!((o.status === 'pending' || o.status === 'unconfirmed') && ageHrs >= 12)) return false;
        } else if (riskFilter === 'REPEAT') {
          if (!phoneStat || phoneStat.count < 2) return false;
        } else if (riskFilter === 'AT_RISK') {
          const hasPastReturn = (phoneStat?.returned || 0) > 0;
          const badPhone = phoneDigits.length < 9;
          const isUnconfirmed = o.status === 'unconfirmed';
          if (!(hasPastReturn || badPhone || isUnconfirmed)) return false;
        } else if (riskFilter === 'SECURED') {
          if (paid <= 0) return false;
        }
      }

      if (activeTab === 'ALL') return true;
      if (activeTab === 'TO_CONFIRM') return o.status === 'pending' || o.status === 'unconfirmed';
      if (activeTab === 'PENDING') return o.status === 'pending';
      if (activeTab === 'UNCONFIRMED') return o.status === 'unconfirmed';
      if (activeTab === 'PROCESSING') return o.status === 'processing' || o.status === 'confirmed';
      if (activeTab === 'SHIPPED') return o.status === 'shipped';
      if (activeTab === 'DELIVERED') return o.status === 'delivered';
      if (activeTab === 'ISSUES') return o.status === 'refused' || o.status === 'returned';

      return true;
    });

    if (sortBy === 'TOTAL_DESC') {
      return [...list].sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0));
    }
    if (sortBy === 'TOTAL_ASC') {
      return [...list].sort((a, b) => (Number(a.total) || 0) - (Number(b.total) || 0));
    }
    if (sortBy === 'PRIORITY') {
      const rank: Record<string, number> = {
        pending: 0,
        unconfirmed: 1,
        processing: 2,
        confirmed: 2,
        shipped: 3,
        delivered: 4,
        refused: 5,
        returned: 6,
      };
      return [...list].sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9));
    }
    return list;
  }, [orders, search, activeTab, cityFilter, sourceFilter, ozonStageFilter, paymentFilter, riskFilter, sortBy, phoneStatsMap, nowMs]);

  // Key Metrics & Rates
  const totalOrdersCount = orders.length;
  const confirmedCount = useMemo(() => orders.filter(o => o.status === 'processing' || o.status === 'confirmed' || o.status === 'shipped' || o.status === 'delivered').length, [orders]);
  const unconfirmedCount = tabCounts.UNCONFIRMED;
  const deliveredCount = tabCounts.DELIVERED;
  const returnedCount = tabCounts.ISSUES;

  const tauxConfirmation = totalOrdersCount > 0 ? ((confirmedCount / totalOrdersCount) * 100).toFixed(1) : '0';
  const dispatchedCount = orders.filter(o => o.status === 'shipped' || o.status === 'delivered' || o.status === 'refused' || o.status === 'returned').length;
  const tauxLivraisonExpedie = dispatchedCount > 0 ? ((deliveredCount / dispatchedCount) * 100).toFixed(1) : '0';
  const tauxLivraison = totalOrdersCount > 0 ? ((deliveredCount / totalOrdersCount) * 100).toFixed(1) : '0';
  const tauxRetour = totalOrdersCount > 0 ? ((returnedCount / totalOrdersCount) * 100).toFixed(1) : '0';
  const tauxRetourExpedie = dispatchedCount > 0 ? ((returnedCount / dispatchedCount) * 100).toFixed(1) : '0';

  const totalRevenue = useMemo(() => orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0), [orders]);
  const deliveredRevenue = useMemo(() => orders.filter(o => o.status === 'delivered').reduce((acc, o) => acc + (Number(o.total) || 0), 0), [orders]);
  const averageOrderValue = totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;

  // Revenue breakdown per Pipeline Stage (matching Executive Dashboard)
  const pipelineTotals = useMemo(() => {
    const sumBy = (pred: (o: any) => boolean) =>
      orders.filter(pred).reduce((acc, o) => acc + (Number(o.total) || 0), 0);
    return {
      pendingRevenue: sumBy((o) => o.status === 'pending'),
      unconfirmedRevenue: sumBy((o) => o.status === 'unconfirmed'),
      processingRevenue: sumBy((o) => o.status === 'processing' || o.status === 'confirmed'),
      shippedRevenue: sumBy((o) => o.status === 'shipped'),
      deliveredRevenue: sumBy((o) => o.status === 'delivered'),
      issuesRevenue: sumBy((o) => o.status === 'refused' || o.status === 'returned'),
      filteredRevenue: filteredOrders.reduce((acc, o) => acc + (Number(o.total) || 0), 0),
    };
  }, [orders, filteredOrders]);

  // Financial Estimations factoring 35 MAD delivery fee
  const financialEstimations = useMemo(() => {
    let totalCashCollectedGross = 0;
    let advancesOnActiveOrders = 0;
    let remainingToCollectShippedGross = 0;
    let remainingToCollectProcessingGross = 0;
    let countWithAdvance = 0;
    let countPaid100 = 0;
    let deliveredOrdersCount = 0;
    let shippedOrdersCount = 0;
    let processingOrdersCount = 0;

    orders.forEach((o) => {
      const total = Number(o.total) || 0;
      const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
      const remaining = Math.max(0, total - paid);

      if (paid >= total && total > 0) {
        countPaid100 += 1;
      } else if (paid > 0) {
        countWithAdvance += 1;
      }

      if (o.status === 'delivered') {
        deliveredOrdersCount += 1;
        totalCashCollectedGross += total;
      } else if (o.status !== 'refused' && o.status !== 'returned' && o.status !== 'annule') {
        totalCashCollectedGross += paid;
        if (paid > 0) {
          advancesOnActiveOrders += paid;
        }

        if (o.status === 'shipped') {
          shippedOrdersCount += 1;
          remainingToCollectShippedGross += remaining;
        } else if (o.status === 'processing' || o.status === 'confirmed') {
          processingOrdersCount += 1;
          remainingToCollectProcessingGross += remaining;
        }
      }
    });

    const deliveredShippingFees = deliveredOrdersCount * shippingFeePerOrder;
    const totalCashCollectedNet = Math.max(0, totalCashCollectedGross - deliveredShippingFees);

    const shippedShippingFees = shippedOrdersCount * shippingFeePerOrder;
    const remainingToCollectShippedNet = Math.max(0, remainingToCollectShippedGross - shippedShippingFees);

    const processingShippingFees = processingOrdersCount * shippingFeePerOrder;
    const remainingToCollectProcessingNet = Math.max(0, remainingToCollectProcessingGross - processingShippingFees);

    const historicalDeliveryRate = totalOrdersCount > 0 && deliveredCount + returnedCount > 0
      ? deliveredCount / (deliveredCount + returnedCount)
      : 0.82;

    let expectedFromShippedGross = 0;
    let expectedFromShippedNet = 0;
    let expectedShippedShippingFees = 0;

    orders.filter((o) => o.status === 'shipped').forEach((o) => {
      const total = Number(o.total) || 0;
      const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
      const remaining = Math.max(0, total - paid);
      const prob = paid > 0 ? 0.98 : historicalDeliveryRate;

      expectedFromShippedGross += remaining * prob;
      expectedShippedShippingFees += shippingFeePerOrder * prob;
      expectedFromShippedNet += Math.max(0, remaining - shippingFeePerOrder) * prob;
    });

    const perfectEstimationGross = Math.round(totalCashCollectedGross + expectedFromShippedGross);
    const perfectEstimationNet = Math.round(totalCashCollectedNet + expectedFromShippedNet);
    const totalShippingFeesIncurredAndExpected = Math.round(deliveredShippingFees + expectedShippedShippingFees);

    return {
      totalCashCollectedGross,
      remainingToCollectShippedGross,
      remainingToCollectProcessingGross,
      perfectEstimationGross,
      totalCashCollectedNet,
      remainingToCollectShippedNet,
      remainingToCollectProcessingNet,
      perfectEstimationNet,
      advancesOnActiveOrders,
      countWithAdvance,
      countPaid100,
      deliveredOrdersCount,
      shippedOrdersCount,
      processingOrdersCount,
      deliveredShippingFees,
      shippedShippingFees,
      totalShippingFeesIncurredAndExpected,
      shippingFeePerOrder,
      displayedCashCollected: estimationMode === 'NET' ? totalCashCollectedNet : totalCashCollectedGross,
      displayedShipped: estimationMode === 'NET' ? remainingToCollectShippedNet : remainingToCollectShippedGross,
      displayedProcessing: estimationMode === 'NET' ? remainingToCollectProcessingNet : remainingToCollectProcessingGross,
      displayedEstimation: estimationMode === 'NET' ? perfectEstimationNet : perfectEstimationGross,
      totalRemainingPipeline: remainingToCollectShippedGross + remainingToCollectProcessingGross,
    };
  }, [orders, totalOrdersCount, deliveredCount, returnedCount, shippingFeePerOrder, estimationMode]);

  // Anti-RTS / Customer Trust Scoring
  const getCustomerTrustScore = (order: any) => {
    const paid = Number(order.paidAmount) || 0;
    const total = Number(order.total) || 0;
    const phone = (order.customerPhone || '').replace(/[^0-9]/g, '');
    const phoneStat = phoneStatsMap.get(normalizePhoneKey(order.customerPhone));

    if (paid >= total && total > 0) {
      return { label: 'Client VIP', badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25', icon: ShieldCheck, desc: '100% Réglé · Risque 0%' };
    }
    if (paid > 0) {
      return { label: 'Acompte Sécurisé', badge: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25', icon: ShieldCheck, desc: 'Acompte versé · Fiabilité 98%' };
    }
    if (phoneStat && phoneStat.delivered > 0) {
      return { label: `Fidèle (${phoneStat.delivered} livr.)`, badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25', icon: UserCheck, desc: 'Historique de livraison vérifié' };
    }
    if (phoneStat && phoneStat.returned > 0) {
      return { label: 'Risque Retour', badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25', icon: ShieldAlert, desc: `${phoneStat.returned} retour(s) passé(s) — demander acompte` };
    }
    if (order.status === 'processing' || order.status === 'confirmed') {
      return { label: 'Confirmé', badge: 'bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/25', icon: CheckCircle2, desc: 'Appel validé' };
    }
    if (phone.length < 9) {
      return { label: 'N° Incomplet', badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25', icon: ShieldAlert, desc: 'Téléphone à vérifier' };
    }
    if (order.status === 'unconfirmed') {
      return { label: 'À relancer', badge: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25', icon: AlertTriangle, desc: 'Tentative infructueuse' };
    }
    return { label: 'Nouveau Prospect', badge: 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.1]', icon: User, desc: 'À confirmer' };
  };

  // Bulk Selection Handlers
  const handleToggleSelectAll = () => {
    if (selectedOrderIds.length === filteredOrders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(filteredOrders.map((o) => o.id));
    }
  };

  const handleToggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Bulk Status Update (1-Click confirmation or shipping)
  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedOrderIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      await Promise.all(
        selectedOrderIds.map((id) =>
          handleStatusChange(id, newStatus, { customNote: `Mise à jour groupée en lot (${newStatus})` })
        )
      );
      setSelectedOrderIds([]);
    } catch (e) {
      console.error('Bulk update error:', e);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const [isSyncingOzon, setIsSyncingOzon] = useState(false);

  // Sync ALL active Ozon Express parcels in 1 click (uses official bulk tracking API)
  const handleSyncAllOzon = async () => {
    setIsSyncingOzon(true);
    try {
      const res = await fetch('/api/admin/orders/ozon-sync-all', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setDeleteSuccessMessage(`Sync Ozon Express : ${data.message}`);
        if (data.updated > 0) await fetchOrders();
      } else {
        setDeleteSuccessMessage(`Sync Ozon Express : ${data.error || 'Échec de synchronisation.'}`);
      }
    } catch {
      setDeleteSuccessMessage('Sync Ozon Express : erreur réseau.');
    } finally {
      setIsSyncingOzon(false);
    }
  };

  // Bulk 1-Click Dispatch to Ozon Express API
  const handleBulkOzonDispatch = async () => {
    if (selectedOrderIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const res = await fetch('/api/admin/orders/ozon-bulk-ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: selectedOrderIds }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDeleteSuccessMessage(`Ozon Express : ${data.message}`);
        await fetchOrders();
        setSelectedOrderIds([]);
      } else {
        setDeleteSuccessMessage(`Ozon Express : ${data.error || 'Échec de l’envoi groupé.'}`);
      }
    } catch {
      setDeleteSuccessMessage('Ozon Express : erreur réseau lors de l’envoi groupé.');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Delete single order
  const handleConfirmDeleteSingle = async () => {
    if (!orderToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderToDelete.id }),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderToDelete.id));
        setSelectedOrderIds((prev) => prev.filter((id) => id !== orderToDelete.id));
        if (editingOrder?.id === orderToDelete.id) {
          setEditingOrder(null);
        }
        setDeleteSuccessMessage(`La commande #${orderToDelete.orderNumber} a été supprimée définitivement.`);
        setTimeout(() => setDeleteSuccessMessage(null), 4000);
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Erreur lors de la suppression de la commande');
      }
    } catch (err) {
      console.error(err);
      alert('Erreur réseau lors de la suppression');
    } finally {
      setIsDeleting(false);
      setOrderToDelete(null);
    }
  };

  // Bulk delete selected orders
  const handleConfirmBulkDelete = async () => {
    if (selectedOrderIds.length === 0) return;
    setIsDeleting(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedOrderIds }),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => !selectedOrderIds.includes(o.id)));
        if (editingOrder && selectedOrderIds.includes(editingOrder.id)) {
          setEditingOrder(null);
        }
        setDeleteSuccessMessage(`${selectedOrderIds.length} commande(s) supprimée(s) définitivement.`);
        setSelectedOrderIds([]);
        setTimeout(() => setDeleteSuccessMessage(null), 4000);
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Erreur lors de la suppression groupée');
      }
    } catch (err) {
      console.error(err);
      alert('Erreur réseau lors de la suppression');
    } finally {
      setIsDeleting(false);
      setShowBulkDeleteModal(false);
    }
  };

  // Export Orders CSV (Excel / Logistics standard format)
  const handleExportOrdersCSV = () => {
    const ordersToExport = selectedOrderIds.length > 0
      ? orders.filter((o) => selectedOrderIds.includes(o.id))
      : filteredOrders;

    if (ordersToExport.length === 0) return;

    const headers = [
      'Ref Commande',
      'Date',
      'Nom Client',
      'Telephone',
      'Ville',
      'Adresse Complete',
      'Articles Details',
      'Montant Total (MAD)',
      'Acompte Recu (MAD)',
      'MONTANT A ENCAISSER COD (MAD)',
      'Transporteur Prevu',
      'Statut Commande',
      'Fragile'
    ];

    const rows = ordersToExport.map((o) => {
      const parsed = getParsedItems(o.items);
      const itemsStr = parsed.map((i) => `${i.quantity}x ${i.name} ${i.size || ''}`).join(' + ');
      const total = Number(o.total) || 0;
      const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
      const remaining = Math.max(0, total - paid);

      return [
        `"${o.orderNumber}"`,
        `"${new Date(o.createdAt).toLocaleDateString('fr-MA')}"`,
        `"${(o.customerName || '').replace(/"/g, '""')}"`,
        `"${o.customerPhone || ''}"`,
        `"${(o.shippingCity || 'Casablanca').replace(/"/g, '""')}"`,
        `"${(o.shippingAddress || '').replace(/"/g, '""')}"`,
        `"${itemsStr.replace(/"/g, '""')}"`,
        total,
        paid,
        remaining,
        `"${o.carrier || 'Ozon Express'}"`,
        `"${STATUS_LABELS[o.status] || o.status}"`,
        '"OUI (Flacons Parfum)"'
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const today = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `Export_Commandes_Maison_NAY_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Complete Order Lifecycle Status Options (All 7 Options Always Accessible)
  const ALL_ORDER_STATUS_OPTIONS = [
    { value: 'pending', label: 'En attente', desc: 'Arrivée boutique', dot: 'bg-slate-400', group: 'Traitement & Confirmation' },
    { value: 'unconfirmed', label: 'Non confirmée', desc: 'Appel / WhatsApp requis', dot: 'bg-orange-500', group: 'Traitement & Confirmation' },
    { value: 'processing', label: 'En préparation', desc: 'Confirmée & flaconnage', dot: 'bg-[#0ea5e9]', group: 'Traitement & Confirmation' },
    { value: 'shipped', label: 'En livraison', desc: 'Remis au transporteur', dot: 'bg-purple-500', group: 'Expédition & Clôture' },
    { value: 'delivered', label: 'Livrée & Encaissée', desc: 'Clôturée avec succès', dot: 'bg-emerald-500', group: 'Expédition & Clôture' },
    { value: 'refused', label: 'Refusée', desc: 'Refus client / annulée', dot: 'bg-rose-500', group: 'Incidents & Retours' },
    { value: 'returned', label: 'Retour colis', desc: 'Incident logistique', dot: 'bg-rose-600', group: 'Incidents & Retours' },
  ];

  const getStatusOptions = (_profile?: string) => ALL_ORDER_STATUS_OPTIONS;

  const getInitials = (name: string) => {
    if (!name) return 'CL';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  function ProfessionalStatusBadge({ status }: { status: string }) {
    const configs: Record<string, { label: string; bg: string; dot: string }> = {
      pending: {
        label: 'En attente',
        bg: 'bg-slate-100/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.09]',
        dot: 'bg-slate-400',
      },
      unconfirmed: {
        label: 'Non confirmée',
        bg: 'bg-orange-50/90 dark:bg-orange-500/12 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-500/25',
        dot: 'bg-orange-500',
      },
      processing: {
        label: 'En prépa',
        bg: 'bg-sky-50/90 dark:bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-200/70 dark:border-sky-500/25',
        dot: 'bg-[#0ea5e9]',
      },
      confirmed: {
        label: 'Confirmée',
        bg: 'bg-sky-50/90 dark:bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-200/70 dark:border-sky-500/25',
        dot: 'bg-[#0ea5e9]',
      },
      shipped: {
        label: 'En livraison',
        bg: 'bg-purple-50/90 dark:bg-purple-500/12 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-500/25',
        dot: 'bg-purple-500',
      },
      delivered: {
        label: 'Livrée & Encaissée',
        bg: 'bg-emerald-50/90 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25',
        dot: 'bg-emerald-500',
      },
      refused: {
        label: 'Refusée',
        bg: 'bg-rose-50/90 dark:bg-rose-500/12 text-rose-700 dark:text-rose-400 border border-rose-200/70 dark:border-rose-500/25',
        dot: 'bg-rose-500',
      },
      returned: {
        label: 'Retour colis',
        bg: 'bg-rose-50/90 dark:bg-rose-500/12 text-rose-700 dark:text-rose-400 border border-rose-200/70 dark:border-rose-500/25',
        dot: 'bg-rose-600',
      },
    };

    const config = configs[status] || {
      label: STATUS_LABELS[status] || status,
      bg: 'bg-slate-100/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.09]',
      dot: 'bg-slate-400',
    };

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap transition-colors ${config.bg}`}>
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} />
        <span>{config.label}</span>
      </span>
    );
  }

  const getDisplayStatusBadgeLabel = (status: string, profile: string) => {
    if (profile === 'CONFIRMATION') {
      if (status === 'processing' || status === 'confirmed') return 'Confirmée';
      if (status === 'unconfirmed') return 'Non confirmée';
      if (status === 'pending') return 'En attente';
      return STATUS_LABELS[status] || status;
    }
    if (profile === 'PREPARATION') {
      if (status === 'processing' || status === 'confirmed') return 'À préparer / Emballage';
      if (status === 'shipped') return 'Colis prêt / Expédié';
      if (status === 'pending') return 'En attente';
      return STATUS_LABELS[status] || status;
    }
    if (profile === 'LOGISTICS') {
      if (status === 'processing' || status === 'confirmed') return 'À expédier';
      if (status === 'shipped') return 'En cours de livraison';
      if (status === 'delivered') return 'Livrée & Encaissée';
      if (status === 'refused') return 'Refusée';
      if (status === 'returned') return 'Retour colis';
      return STATUS_LABELS[status] || status;
    }
    return STATUS_LABELS[status] || status;
  };

  const deliveryPctNum = Math.min(100, Math.max(0, Number(tauxLivraisonExpedie) || 0));
  const confirmPctNum = Math.min(100, Math.max(0, Number(tauxConfirmation) || 0));
  const outerCirc = 2 * Math.PI * 24;
  const innerCirc = 2 * Math.PI * 17;
  const topFiveCities = cityInsights.slice(0, 5);
  const maxCityCount = Math.max(1, ...topFiveCities.map((c) => c.count));
  const securedOrdersCount = financialEstimations.countWithAdvance + financialEstimations.countPaid100;
  const hasActiveFilters =
    Boolean(search) ||
    cityFilter !== 'ALL' ||
    sourceFilter !== 'ALL' ||
    ozonStageFilter !== 'ALL' ||
    paymentFilter !== 'ALL' ||
    riskFilter !== 'ALL' ||
    activeTab !== 'ALL' ||
    sortBy !== 'DATE_DESC';

  const handleBatchMarkShippedFromModal = async (ids: string[]) => {
    if (ids.length === 0) return;
    setIsBulkProcessing(true);
    try {
      await Promise.all(
        ids.map((id) =>
          handleStatusChange(id, 'shipped', {
            customNote: 'Remis au transporteur depuis le Bordereau Atelier',
          })
        )
      );
      setSelectedOrderIds([]);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  return (
    <div className="max-w-[1680px] mx-auto space-y-5 pb-16 text-slate-900 dark:text-slate-100">

      {/* ── 1. ARCHITECTURAL EDITORIAL HEADER & COMMAND CLUSTER ─────── */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-white/[0.07]">
        <div>
          <div className="flex items-center gap-x-2.5 gap-y-1 mb-1 flex-wrap text-[10.5px] font-bold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400">
            <span>NAY PARFUMS · COMMANDES &amp; LOGISTIQUE</span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
            <span className="inline-flex items-center gap-1.5 normal-case tracking-normal font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              {orders.length} commandes
            </span>
            {slaOverdueCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('REGISTRY');
                  setRiskFilter('OVERDUE');
                  setActiveTab('TO_CONFIRM');
                }}
                className="inline-flex items-center gap-1.5 normal-case tracking-normal px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 font-semibold hover:bg-rose-500/15 transition-colors cursor-pointer"
              >
                <Clock size={11} />
                <span>{slaOverdueCount} en attente &gt;12h</span>
              </button>
            )}
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-950 dark:text-white leading-tight">
            Commandes &amp; Expéditions
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Confirmation COD, préparation flacons en atelier, suivi transporteurs et encaissements.
          </p>
        </div>

        {/* Action Cluster */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher: Registre vs Poste d'Appel */}
          <div className="h-9 inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] text-xs">
            <button
              type="button"
              onClick={() => setWorkspaceMode('REGISTRY')}
              className={`h-7 px-3 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                workspaceMode === 'REGISTRY'
                  ? 'bg-white dark:bg-[#141c2e] text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutList size={13} className={workspaceMode === 'REGISTRY' ? 'text-[#0ea5e9]' : ''} />
              <span>Registre</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('CALL_DESK')}
              className={`h-7 px-3 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                workspaceMode === 'CALL_DESK'
                  ? 'bg-white dark:bg-[#141c2e] text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Headphones size={13} className={workspaceMode === 'CALL_DESK' ? 'text-[#0ea5e9]' : ''} />
              <span>Poste d&apos;Appel</span>
              {callDeskQueue.length > 0 && (
                <span className="tabular-nums text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  {callDeskQueue.length}
                </span>
              )}
            </button>
          </div>

          {/* Primary Create Manual Order CTA (WhatsApp / Instagram / Phone / Boutique) */}
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#38bdf8] hover:to-[#0ea5e9] text-white text-xs font-bold shadow-md shadow-sky-500/20 transition-all cursor-pointer active:scale-[0.98]"
            title="Ajouter une commande WhatsApp, Instagram, Téléphone ou Boutique"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Nouvelle commande</span>
          </button>

          {/* Atelier Pick List & Carrier Manifest */}
          <button
            type="button"
            onClick={() => setShowPickListModal(true)}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-[#0ea5e9] dark:hover:bg-[#0284c7] text-white text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-[0.98]"
            title="Feuille de prélèvement flacons & Manifeste transporteur"
          >
            <ClipboardList size={13} />
            <span>Préparation Atelier</span>
            {tabCounts.PROCESSING > 0 && (
              <span className="tabular-nums text-[10px] px-1.5 py-0.2 rounded-md bg-white/15">
                {tabCounts.PROCESSING}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleSyncAllOzon}
            disabled={isSyncingOzon}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl bg-sky-500/10 hover:bg-[#0ea5e9] border border-sky-500/25 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] hover:text-white transition-all cursor-pointer disabled:opacity-50"
            title="Synchroniser tous les statuts Ozon Express en 1 clic"
          >
            <RefreshCw size={12} className={isSyncingOzon ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">{isSyncingOzon ? 'Sync…' : 'Sync Ozon'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportOrdersCSV}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-[#0b0f18] dark:hover:bg-[#121826] border border-slate-200/90 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
            title="Exporter en CSV Excel"
          >
            <FileSpreadsheet size={13} className="text-[#0ea5e9]" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={fetchOrders}
            disabled={isLoading}
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-white hover:bg-slate-50 dark:bg-[#0b0f18] dark:hover:bg-[#121826] border border-slate-200/90 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            title="Actualiser les commandes"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin text-[#0ea5e9]' : ''} />
          </button>

          {/* Opérations vs Trésorerie Toggle */}
          <div className="h-9 inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] text-xs">
            <button
              type="button"
              onClick={() => setExecutiveView('OPERATIONAL')}
              className={`relative h-7 px-3 rounded-lg transition-colors cursor-pointer font-bold flex items-center ${
                executiveView === 'OPERATIONAL'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {executiveView === 'OPERATIONAL' && (
                <motion.span
                  layoutId="orders-exec-view-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-lg shadow-xs"
                  style={{ backgroundColor: 'var(--admin-accent, #0ea5e9)' }}
                />
              )}
              <span className="relative z-10">Opérations</span>
            </button>
            <button
              type="button"
              onClick={() => setExecutiveView('FINANCIAL')}
              className={`relative h-7 px-3 rounded-lg transition-colors cursor-pointer font-bold flex items-center ${
                executiveView === 'FINANCIAL'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {executiveView === 'FINANCIAL' && (
                <motion.span
                  layoutId="orders-exec-view-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-lg shadow-xs"
                  style={{ backgroundColor: 'var(--admin-accent, #0ea5e9)' }}
                />
              )}
              <span className="relative z-10">Trésorerie</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. UNIFIED 4-COLUMN EXECUTIVE LEDGER (OPERATIONAL / TREASURY) ── */}
      {executiveView === 'OPERATIONAL' ? (
        <div className="bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] shadow-xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 dark:divide-white/[0.07]">
            {/* Col 1: Volume & CA Brut (Cerulean Lead Accent) */}
            <div
              onClick={() => {
                setWorkspaceMode('REGISTRY');
                setActiveTab('ALL');
              }}
              className="p-5 border-t-[3px] border-t-[#0ea5e9] flex flex-col justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  FLUX GLOBAL &amp; CA BRUT
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20 tabular-nums">
                  Moy. {formatMAD(averageOrderValue)}
                </span>
              </div>

              <div>
                <div className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-950 dark:text-white tabular-nums leading-none">
                  {formatMAD(totalRevenue)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-2">
                  <strong className="text-slate-800 dark:text-slate-200 font-semibold tabular-nums">{orders.length} colis</strong>
                  <span>·</span>
                  <span>Encaissé : <strong className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">{formatMAD(deliveredRevenue)}</strong></span>
                </div>
              </div>

              {/* Clean 5-Segment Proportional Bar */}
              <div className="space-y-1">
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden flex gap-0.5">
                  {totalOrdersCount > 0 && (
                    <>
                      {tabCounts.DELIVERED > 0 && (
                        <div className="h-full bg-emerald-500" style={{ width: `${(tabCounts.DELIVERED / totalOrdersCount) * 100}%` }} />
                      )}
                      {tabCounts.SHIPPED > 0 && (
                        <div className="h-full bg-purple-500" style={{ width: `${(tabCounts.SHIPPED / totalOrdersCount) * 100}%` }} />
                      )}
                      {tabCounts.PROCESSING > 0 && (
                        <div className="h-full bg-[#0ea5e9]" style={{ width: `${(tabCounts.PROCESSING / totalOrdersCount) * 100}%` }} />
                      )}
                      {tabCounts.UNCONFIRMED > 0 && (
                        <div className="h-full bg-orange-500" style={{ width: `${(tabCounts.UNCONFIRMED / totalOrdersCount) * 100}%` }} />
                      )}
                      {tabCounts.PENDING > 0 && (
                        <div className="h-full bg-slate-400 dark:bg-slate-500" style={{ width: `${(tabCounts.PENDING / totalOrdersCount) * 100}%` }} />
                      )}
                      {tabCounts.ISSUES > 0 && (
                        <div className="h-full bg-rose-500" style={{ width: `${(tabCounts.ISSUES / totalOrdersCount) * 100}%` }} />
                      )}
                    </>
                  )}
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-slate-400 dark:text-slate-500">
                  <span>{tabCounts.DELIVERED} livrées</span>
                  <span>{tabCounts.SHIPPED} en transit</span>
                </div>
              </div>
            </div>

            {/* Col 2: File Prioritaire + Top 5 Villes Mini Sparkline */}
            <div className="p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  FILE PRIORITAIRE &amp; VILLES
                </span>
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('CALL_DESK')}
                  className="text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Appeler</span>
                  <ArrowRight size={11} />
                </button>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-950 dark:text-white tabular-nums leading-none">
                    {tabCounts.TO_CONFIRM_COMBINED + tabCounts.PROCESSING}
                    <span className="text-xs font-medium text-slate-400 ml-1.5">actifs</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                    <strong className="text-orange-600 dark:text-orange-400 font-semibold">{tabCounts.UNCONFIRMED}</strong> non confirmées ·{' '}
                    <strong className="text-[#0284c7] dark:text-[#38bdf8] font-semibold">{tabCounts.PROCESSING}</strong> en prépa
                  </div>
                </div>

                {/* Top 5 Moroccan Cities Mini Vertical Bar Sparkline */}
                <div className="flex items-end gap-1.5 h-10 shrink-0" title="Top 5 villes par volume">
                  {topFiveCities.map((c) => {
                    const heightPct = Math.max(22, Math.round((c.count / maxCityCount) * 100));
                    return (
                      <button
                        key={c.city}
                        type="button"
                        onClick={() => {
                          setWorkspaceMode('REGISTRY');
                          setCityFilter(cityFilter === c.city ? 'ALL' : c.city);
                        }}
                        title={`${c.city} : ${c.count} colis (${c.returnRate}% retour)`}
                        className="group/bar flex flex-col items-center gap-0.5 cursor-pointer"
                      >
                        <span
                          className={`w-2.5 rounded-t-xs transition-all ${
                            cityFilter === c.city
                              ? 'bg-[#0ea5e9]'
                              : 'bg-sky-500/35 dark:bg-sky-400/35 group-hover/bar:bg-[#0ea5e9]'
                          }`}
                          style={{ height: `${Math.round((heightPct / 100) * 32)}px` }}
                        />
                        <span className="text-[8.5px] tabular-nums uppercase text-slate-400 dark:text-slate-500 leading-none">
                          {c.city.slice(0, 3)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/[0.05]">
                <span>{uniqueCities.length} villes marocaines</span>
                <button
                  type="button"
                  onClick={() => setShowCityInsights((v) => !v)}
                  className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:text-[#0ea5e9] transition-colors cursor-pointer"
                >
                  {showCityInsights ? 'Masquer villes' : 'Analyse villes →'}
                </button>
              </div>
            </div>

            {/* Col 3: Performance COD (Dual-Arc SVG Cockpit Ring) */}
            <div className="p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  PERFORMANCE COD
                </span>
                <span className="text-[10.5px] tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {deliveredCount}/{dispatchedCount || totalOrdersCount} envois
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative w-14 h-14 shrink-0">
                  <svg viewBox="0 0 60 60" className="w-14 h-14 -rotate-90">
                    <circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" strokeWidth="4.5" className="text-slate-100 dark:text-white/[0.07]" />
                    <circle
                      cx="30"
                      cy="30"
                      r="24"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={outerCirc}
                      strokeDashoffset={outerCirc - (outerCirc * deliveryPctNum) / 100}
                    />
                    <circle cx="30" cy="30" r="17" fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-100 dark:text-white/[0.07]" />
                    <circle
                      cx="30"
                      cy="30"
                      r="17"
                      fill="none"
                      stroke="#0ea5e9"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={innerCirc}
                      strokeDashoffset={innerCirc - (innerCirc * confirmPctNum) / 100}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                    {Math.round(deliveryPctNum)}%
                  </div>
                </div>

                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Livraison
                    </span>
                    <span className="font-bold text-slate-950 dark:text-white tabular-nums">
                      {tauxLivraisonExpedie}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <span className="w-2 h-2 rounded-full bg-[#0ea5e9]" />
                      Confirmation
                    </span>
                    <span className="font-bold text-slate-950 dark:text-white tabular-nums">
                      {tauxConfirmation}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/[0.05]">
                <span className="tabular-nums">{confirmedCount} validées sur {totalOrdersCount}</span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold tabular-nums">
                  {tabCounts.SHIPPED} en transit
                </span>
              </div>
            </div>

            {/* Col 4: Santé RTS (Retours) & Sécurisation Acomptes */}
            <div className="p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  RETOURS (RTS) &amp; ACOMPTES
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceMode('REGISTRY');
                    setActiveTab('ISSUES');
                  }}
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 cursor-pointer hover:bg-rose-500/15 tabular-nums"
                >
                  {tauxRetour}% RTS
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => {
                    setWorkspaceMode('REGISTRY');
                    setActiveTab('ISSUES');
                  }}
                  className="cursor-pointer group/rts"
                >
                  <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums leading-none">
                    {returnedCount}
                    <span className="text-xs font-medium text-slate-400 ml-1">retours</span>
                  </div>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {formatMAD(pipelineTotals.issuesRevenue)}
                  </div>
                </div>

                <div
                  onClick={() => {
                    setWorkspaceMode('REGISTRY');
                    setRiskFilter(riskFilter === 'SECURED' ? 'ALL' : 'SECURED');
                  }}
                  className="cursor-pointer border-l border-slate-200/70 dark:border-white/[0.06] pl-3"
                >
                  <div className="text-2xl font-extrabold text-[#0284c7] dark:text-[#38bdf8] tabular-nums leading-none">
                    {securedOrdersCount}
                    <span className="text-xs font-medium text-slate-400 ml-1">sécur.</span>
                  </div>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {formatMAD(financialEstimations.advancesOnActiveOrders)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/[0.05]">
                <span className="tabular-nums">{tauxRetourExpedie}% des colis expédiés</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  Créances : {formatMAD(financialEstimations.remainingToCollectShippedGross)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Treasury Controls Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-medium">
              <span>Coût transporteur / colis :</span>
              <input
                type="number"
                min={0}
                max={200}
                value={shippingFeePerOrder}
                onChange={(e) => setShippingFeePerOrder(Math.max(0, Number(e.target.value) || 0))}
                className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.1] tabular-nums font-bold text-slate-900 dark:text-white text-center focus:outline-none focus:border-[#0ea5e9]"
              />
              <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-300">MAD</span>
            </div>

            <div className="flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] text-xs">
              <button
                type="button"
                onClick={() => setEstimationMode('NET')}
                className={`relative px-3 py-1 rounded-lg transition-colors cursor-pointer font-bold ${
                  estimationMode === 'NET'
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {estimationMode === 'NET' && (
                  <motion.span
                    layoutId="orders-estimation-mode-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#141c2e] shadow-xs"
                  />
                )}
                <span className="relative z-10">Vue Nette (-{shippingFeePerOrder} DH)</span>
              </button>
              <button
                type="button"
                onClick={() => setEstimationMode('BRUT')}
                className={`relative px-3 py-1 rounded-lg transition-colors cursor-pointer font-bold ${
                  estimationMode === 'BRUT'
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {estimationMode === 'BRUT' && (
                  <motion.span
                    layoutId="orders-estimation-mode-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#141c2e] shadow-xs"
                  />
                )}
                <span className="relative z-10">Vue Brute</span>
              </button>
            </div>
          </div>

          {/* Unified 4-Column Financial Ledger */}
          <div className="bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] shadow-xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 dark:divide-white/[0.07]">
              <div className="p-5 border-t-[3px] border-t-emerald-500 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {estimationMode === 'NET' ? 'CASH NET ENCAISSÉ' : 'CASH BRUT ENCAISSÉ'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    Encaissé
                  </span>
                </div>
                <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatMAD(financialEstimations.displayedCashCollected)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.05]">
                  <span>Acomptes actifs :</span>
                  <strong className="tabular-nums text-slate-800 dark:text-slate-200">
                    {formatMAD(financialEstimations.advancesOnActiveOrders)}
                  </strong>
                </div>
              </div>

              <div className="p-5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {estimationMode === 'NET' ? 'CRÉANCES NETTES COD' : 'CRÉANCES BRUTES COD'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    Transporteur
                  </span>
                </div>
                <div className="text-2xl font-bold tabular-nums text-slate-950 dark:text-white tabular-nums">
                  {formatMAD(financialEstimations.displayedShipped)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.05]">
                  <span>{financialEstimations.shippedOrdersCount} colis en transit</span>
                  <span className="tabular-nums">{formatMAD(financialEstimations.shippedShippingFees)} livr.</span>
                </div>
              </div>

              <div className="p-5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {estimationMode === 'NET' ? 'SOLDE NET PRÉPARATION' : 'SOLDE BRUT PRÉPARATION'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20">
                    Atelier
                  </span>
                </div>
                <div className="text-2xl font-bold tabular-nums text-slate-950 dark:text-white tabular-nums">
                  {formatMAD(financialEstimations.displayedProcessing)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.05]">
                  <span>{financialEstimations.processingOrdersCount} colis prêts</span>
                  <span className="text-[#0284c7] dark:text-[#38bdf8] font-semibold">Stock validé</span>
                </div>
              </div>

              <div className="p-5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {estimationMode === 'NET' ? 'PROJECTION NETTE COD' : 'PROJECTION BRUTE COD'}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.1]">
                    Pondérée
                  </span>
                </div>
                <div className="text-2xl font-bold tabular-nums text-slate-950 dark:text-white tabular-nums">
                  {formatMAD(financialEstimations.displayedEstimation)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.05]">
                  <span>
                    {estimationMode === 'NET'
                      ? `Frais déduits (${formatMAD(financialEstimations.totalShippingFeesIncurredAndExpected)})`
                      : 'Total facturé estimé'}
                  </span>
                  <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                    {tauxLivraisonExpedie}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 2B. EXPANDABLE CITY PERFORMANCE & RTS INTELLIGENCE STRIP ── */}
      {showCityInsights && cityInsights.length > 0 && (
        <div className="bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] p-4 shadow-xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 size={14} className="text-[#0ea5e9]" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Performance &amp; Taux de Retour par Ville (Maroc)
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                — Cliquez sur une ville pour filtrer les commandes
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCityInsights(false)}
              className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {cityInsights.slice(0, 6).map((c) => {
              const isSelectedCity = cityFilter === c.city;
              const highRts = c.returnRate >= 20;
              return (
                <button
                  key={c.city}
                  type="button"
                  onClick={() => {
                    setWorkspaceMode('REGISTRY');
                    setCityFilter(isSelectedCity ? 'ALL' : c.city);
                  }}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelectedCity
                      ? 'bg-sky-500/10 border-[#0ea5e9] ring-1 ring-[#0ea5e9]/30'
                      : 'bg-slate-50/70 dark:bg-[#070a11] border-slate-200/80 dark:border-white/[0.07] hover:border-[#0ea5e9]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{c.city}</span>
                    <span
                      className={`text-[9.5px] tabular-nums font-bold px-1.5 py-0.2 rounded ${
                        highRts
                          ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {c.returnRate}% RTS
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between text-[11px] tabular-nums">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{c.count} colis</span>
                    <span className="text-slate-500 dark:text-slate-400">{formatMAD(c.revenue)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 3. CONNECTED HORIZONTAL LOGISTICS RUNWAY (DASHBOARD DNA) ─── */}
      {workspaceMode === 'REGISTRY' && (
        <div className="bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] shadow-2xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-700 dark:text-slate-200">
                Cycle Logistique &amp; COD
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {totalOrdersCount} colis suivis
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                Délivrabilité :{' '}
                <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                  {totalOrdersCount > 0 ? Math.round((deliveredCount / totalOrdersCount) * 100) : 0}%
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('ALL')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  activeTab === 'ALL'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.1]'
                }`}
              >
                Toutes ({tabCounts.ALL})
              </button>
            </div>
          </div>

          {/* Continuous 3px Proportional Rail */}
          <div className="h-[3px] w-full bg-slate-100 dark:bg-white/[0.05] flex overflow-hidden">
            {totalOrdersCount > 0 && (
              <>
                {tabCounts.PENDING > 0 && <div className="h-full bg-slate-400" style={{ width: `${(tabCounts.PENDING / totalOrdersCount) * 100}%` }} />}
                {tabCounts.UNCONFIRMED > 0 && <div className="h-full bg-orange-500" style={{ width: `${(tabCounts.UNCONFIRMED / totalOrdersCount) * 100}%` }} />}
                {tabCounts.PROCESSING > 0 && <div className="h-full bg-[#0ea5e9]" style={{ width: `${(tabCounts.PROCESSING / totalOrdersCount) * 100}%` }} />}
                {tabCounts.SHIPPED > 0 && <div className="h-full bg-purple-500" style={{ width: `${(tabCounts.SHIPPED / totalOrdersCount) * 100}%` }} />}
                {tabCounts.DELIVERED > 0 && <div className="h-full bg-emerald-500" style={{ width: `${(tabCounts.DELIVERED / totalOrdersCount) * 100}%` }} />}
                {tabCounts.ISSUES > 0 && <div className="h-full bg-rose-500" style={{ width: `${(tabCounts.ISSUES / totalOrdersCount) * 100}%` }} />}
              </>
            )}
          </div>

          {/* 6 Numbered Architectural Runway Columns */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/[0.06]">
            {[
              { id: 'PENDING', code: '01', label: 'En attente', sub: 'Arrivée boutique', count: tabCounts.PENDING, revenue: pipelineTotals.pendingRevenue, dot: 'bg-slate-400', numCls: 'text-slate-900 dark:text-white' },
              { id: 'UNCONFIRMED', code: '02', label: 'Non confirmées', sub: 'Appel / WhatsApp COD', count: tabCounts.UNCONFIRMED, revenue: pipelineTotals.unconfirmedRevenue, dot: 'bg-orange-500', numCls: 'text-orange-600 dark:text-orange-400' },
              { id: 'PROCESSING', code: '03', label: 'En prépa', sub: 'Atelier NAY', count: tabCounts.PROCESSING, revenue: pipelineTotals.processingRevenue, dot: 'bg-[#0ea5e9]', numCls: 'text-[#0284c7] dark:text-[#38bdf8]' },
              { id: 'SHIPPED', code: '04', label: 'En livraison', sub: 'Transit transporteur', count: tabCounts.SHIPPED, revenue: pipelineTotals.shippedRevenue, dot: 'bg-purple-500', numCls: 'text-purple-600 dark:text-purple-400' },
              { id: 'DELIVERED', code: '05', label: 'Livrées', sub: 'Encaissées COD', count: tabCounts.DELIVERED, revenue: pipelineTotals.deliveredRevenue, dot: 'bg-emerald-500', numCls: 'text-emerald-600 dark:text-emerald-400' },
              { id: 'ISSUES', code: '06', label: 'Retours & Refus', sub: 'Incidents logistiques', count: tabCounts.ISSUES, revenue: pipelineTotals.issuesRevenue, dot: 'bg-rose-500', numCls: 'text-rose-600 dark:text-rose-400' },
            ].map((stage) => {
              const isActive =
                activeTab === stage.id ||
                (activeTab === 'TO_CONFIRM' && (stage.id === 'PENDING' || stage.id === 'UNCONFIRMED'));
              const sharePct = totalOrdersCount > 0 ? Math.round((stage.count / totalOrdersCount) * 100) : 0;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveTab(activeTab === stage.id ? 'ALL' : stage.id)}
                  className={`relative text-left px-4 py-3.5 transition-colors cursor-pointer flex flex-col justify-between ${
                    isActive
                      ? 'bg-sky-500/[0.06] dark:bg-sky-500/[0.1]'
                      : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.025]'
                  }`}
                >
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#0ea5e9]" />
                  )}
                  <div className="flex items-center justify-between text-[10.5px] text-slate-400 dark:text-slate-500 mb-2 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <span className={`w-1.5 h-1.5 rounded-full ${stage.dot}`} />
                      <span>{stage.code}</span>
                    </span>
                    <span>{sharePct}%</span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-xl font-extrabold tabular-nums leading-none ${stage.numCls}`}>
                      {stage.count}
                    </span>
                    <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatMAD(stage.revenue)}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1.5 truncate">
                    {stage.label}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                    {stage.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SUCCESS NOTIFICATION BANNER ────────────────────────────── */}
      {deleteSuccessMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 flex items-center justify-between text-xs shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={16} className="text-emerald-500" />
            <span className="font-bold">{deleteSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeleteSuccessMessage(null)}
            className="p-1 text-emerald-600 dark:text-emerald-400 hover:opacity-75 transition-opacity cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── 5. PORTALED TOP-RIGHT SCULPTED FOCUS COMMANDE BUBBLE ──── */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {highlightedOrderId && highlightedOrder && (() => {
              const focusItems = getParsedItems(highlightedOrder.items);
              const focusSummary =
                focusItems.map((i) => `${i.quantity || 1}× ${i.name}`).join(', ') || 'Parfum NAY';
              const cleanTel = (highlightedOrder.customerPhone || '').replace(/[^0-9]/g, '');
              const waTel = cleanTel.startsWith('0') ? `212${cleanTel.slice(1)}` : cleanTel;
              return (
                <motion.div
                  key={`focus-bubble-${highlightedOrder.id}`}
                  initial={{ opacity: 0, x: 28, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="fixed top-[76px] right-4 sm:right-6 z-[130] w-[348px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 dark:bg-[#0b0f18]/96 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.1] shadow-[0_24px_60px_-14px_rgba(15,23,42,0.22)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden"
                >
                  {/* Top Cerulean Accent Hairline */}
                  <div className="h-[3px] w-full bg-gradient-to-r from-[#0ea5e9] via-[#38bdf8] to-teal-400" />

                  <div className="p-4 space-y-3">
                    {/* Eyebrow + Status + Close */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#0ea5e9] shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8] truncate">
                          Commande ciblée
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <ProfessionalStatusBadge status={highlightedOrder.status} />
                        <button
                          type="button"
                          onClick={() => {
                            setHighlightedOrderId(null);
                            setHighlightedOrder(null);
                          }}
                          className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
                          aria-label="Fermer la bulle"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Identity & Amount */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-slate-950 dark:text-white truncate tabular-nums">
                          #{highlightedOrder.orderNumber}
                        </div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate mt-0.5">
                          {highlightedOrder.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
                          <MapPin size={11} className="text-[#0ea5e9] shrink-0" />
                          <span>{highlightedOrder.shippingCity || 'Casablanca'}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold text-slate-950 dark:text-white tabular-nums">
                          {formatMAD(Number(highlightedOrder.total) || 0)}
                        </div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5">
                          {focusItems.reduce((a, b) => a + (b.quantity || 1), 0)} flacon(s)
                        </div>
                      </div>
                    </div>

                    {/* Perfume Summary Pill */}
                    <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/70 dark:border-white/[0.06] text-[11.5px] text-slate-600 dark:text-slate-300 truncate">
                      {focusSummary}
                    </div>

                    {/* Quick Action Cluster */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOrder(highlightedOrder);
                          setHighlightedOrderId(null);
                          setHighlightedOrder(null);
                        }}
                        className="flex-1 h-9 px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-[#0ea5e9] dark:hover:bg-[#0284c7] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>Ouvrir dossier</span>
                        <ArrowRight size={13} />
                      </button>

                      {highlightedOrder.customerPhone && (
                        <>
                          <a
                            href={`tel:${highlightedOrder.customerPhone}`}
                            className="w-9 h-9 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20 flex items-center justify-center transition-colors shrink-0"
                            title="Appeler le client"
                          >
                            <Phone size={14} />
                          </a>
                          <a
                            href={`https://wa.me/${waTel}?text=${encodeURIComponent(
                              buildWhatsAppPresetText('CONFIRM', highlightedOrder)
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="w-9 h-9 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center transition-colors shrink-0"
                            title="Contacter sur WhatsApp"
                          >
                            <MessageCircle size={14} />
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}

      {/* ── 6. MAIN WORKSTATION VIEW: CALL DESK OR REGISTRY TABLE ───── */}
      {workspaceMode === 'CALL_DESK' ? (
        <OrdersCallDeskView
          allOrders={orders}
          queueOrders={callDeskQueue}
          nowMs={nowMs}
          parseItems={getParsedItems}
          onStatusChange={handleStatusChange}
          onOpenOrderDossier={(ord) => setEditingOrder(ord)}
        />
      ) : (
        <div className="bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] shadow-2xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-hidden">
          {/* Integrated Registry Filter & Search Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/[0.07] flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Rechercher n° #NF, client, téléphone, ville, parfum..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-9 pr-8 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]/20 focus:border-[#0ea5e9] transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="h-9 appearance-none text-xs bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-3 pr-8 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
                >
                  <option value="ALL">Toutes les villes ({uniqueCities.length})</option>
                  {uniqueCities.map((city) => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="h-9 appearance-none text-xs bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-3 pr-8 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
                >
                  <option value="ALL">Tous canaux</option>
                  <option value="website">Site Web</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="phone">Téléphone</option>
                  <option value="boutique">Boutique</option>
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={ozonStageFilter}
                  onChange={(e) => setOzonStageFilter(e.target.value)}
                  className="h-9 appearance-none text-xs bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-3 pr-8 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
                >
                  <option value="ALL">Tous statuts Ozon</option>
                  {OZON_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value as any)}
                  className="h-9 appearance-none text-xs bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-3 pr-8 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
                >
                  <option value="ALL">Tous règlements</option>
                  <option value="PARTIAL">Avec acompte</option>
                  <option value="PAID">100% Réglé</option>
                  <option value="UNPAID">COD intégral</option>
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value as any)}
                  className="h-9 appearance-none text-xs bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-3 pr-8 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
                >
                  <option value="ALL">Profil COD : Tous</option>
                  <option value="OVERDUE">Retard SLA (&gt;12h sans appel)</option>
                  <option value="REPEAT">Clients fidèles (2+ cmd)</option>
                  <option value="AT_RISK">À surveiller / Anti-RTS</option>
                  <option value="SECURED">Sécurisées (Acompte/Payé)</option>
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="h-9 appearance-none text-xs bg-slate-50/90 dark:bg-[#070a11] border border-slate-200/85 dark:border-white/[0.08] rounded-xl pl-3 pr-8 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0ea5e9] cursor-pointer font-medium"
                >
                  <option value="DATE_DESC">Plus récentes</option>
                  <option value="PRIORITY">Priorité logistique</option>
                  <option value="TOTAL_DESC">Montant décroissant</option>
                  <option value="TOTAL_ASC">Montant croissant</option>
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <div className="h-9 inline-flex items-center px-3 rounded-xl bg-slate-100/90 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 text-xs font-semibold whitespace-nowrap tabular-nums">
                {filteredOrders.length} colis · {formatMAD(pipelineTotals.filteredRevenue)}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCityFilter('ALL');
                    setSourceFilter('ALL');
                    setOzonStageFilter('ALL');
                    setPaymentFilter('ALL');
                    setRiskFilter('ALL');
                    setActiveTab('ALL');
                    setSortBy('DATE_DESC');
                  }}
                  className="h-9 px-2.5 text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 cursor-pointer font-semibold rounded-xl hover:bg-rose-500/10 transition-colors"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          {/* Mobile Selection Bar */}
          {!isLoading && filteredOrders.length > 0 && (
            <div className="md:hidden px-4 py-2.5 bg-slate-50/90 dark:bg-[#070a11] border-b border-slate-200/70 dark:border-white/[0.07] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {selectedOrderIds.length === filteredOrders.length ? (
                  <CheckSquare size={15} className="text-[#0ea5e9]" />
                ) : (
                  <Square size={15} className="text-slate-400" />
                )}
                <span>Tout sélectionner ({filteredOrders.length})</span>
              </button>
              <span className="tabular-nums font-bold text-[11px] text-slate-500 dark:text-slate-400">
                {formatMAD(pipelineTotals.filteredRevenue)}
              </span>
            </div>
          )}

          {/* Phone Native Card List (< 768px) */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
            {isLoading ? (
              <div className="text-center py-14 text-slate-400">
                <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-[#0ea5e9]" />
                <span className="font-semibold text-xs text-slate-500 dark:text-slate-400">
                  Chargement des commandes...
                </span>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-14 px-4 text-slate-400 space-y-1">
                <p className="font-semibold text-slate-600 dark:text-slate-300 text-xs">
                  Aucune commande trouvée
                </p>
                <p className="text-[11px] text-slate-400">
                  Modifiez vos critères de recherche ou réinitialisez les filtres.
                </p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const parsedItems = getParsedItems(order.items);
                const itemsCount = parsedItems.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
                const itemsSummary = parsedItems.map((i) => `${i.quantity || 1}x ${i.name}`).join(', ') || 'Parfum NAY';
                const formattedDate = new Date(order.createdAt).toLocaleDateString('fr-MA', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const total = Number(order.total) || 0;
                const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
                const remaining = Math.max(0, total - paid);
                const isSelected = selectedOrderIds.includes(order.id);
                const cleanPhone = (order.customerPhone || '').replace(/[^0-9]/g, '');
                const waPhone = cleanPhone.startsWith('0') ? `212${cleanPhone.slice(1)}` : cleanPhone;
                const initials = getInitials(order.customerName);

                return (
                  <div
                    key={`mob-${order.id}`}
                    onClick={() => setEditingOrder(order)}
                    className={`p-3.5 space-y-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-sky-500/10 dark:bg-sky-500/15' : 'active:bg-slate-50 dark:active:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => handleToggleSelectOne(order.id, e)}
                          className="p-1 -ml-1 text-slate-400 cursor-pointer"
                          aria-label="Sélectionner la commande"
                        >
                          {isSelected ? (
                            <CheckSquare size={16} className="text-[#0ea5e9]" />
                          ) : (
                            <Square size={16} />
                          )}
                        </button>
                        <span className="tabular-nums text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          #{order.orderNumber}
                        </span>
                        <OrderSourceBadge source={order.orderSource} />
                        <span className="text-[10px] tabular-nums text-slate-400 shrink-0">
                          {formattedDate}
                        </span>
                      </div>

                      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUp = window.innerHeight - rect.bottom < 320;
                            setStatusMenuAnchor({
                              order,
                              top: openUp ? rect.top - 6 : rect.bottom + 6,
                              left: Math.max(12, Math.min(rect.left, window.innerWidth - 268)),
                              openUp,
                            });
                          }}
                          className="cursor-pointer"
                        >
                          <ProfessionalStatusBadge status={order.status} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#131b2c] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {order.customerName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                            {order.shippingCity || 'Casablanca'} · {order.customerPhone}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold tabular-nums text-slate-950 dark:text-white tabular-nums">
                          {formatMAD(total)}
                        </div>
                        <div className="text-[10px] tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                          {paid >= total && total > 0
                            ? 'Payée 100%'
                            : paid > 0
                            ? `COD ${formatMAD(remaining)}`
                            : 'COD intégral'}
                        </div>
                      </div>
                    </div>

                    <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/60 dark:border-white/[0.06] text-[11px] text-slate-700 dark:text-slate-300 line-clamp-1 font-medium">
                      <span className="font-bold text-[#0284c7] dark:text-[#38bdf8] mr-1.5">
                        {itemsCount} art.
                      </span>
                      {itemsSummary}
                    </div>

                    {(order.ozonStatus || order.livreurPhone) && (
                      <div
                        className="flex items-center justify-between gap-2 flex-wrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {order.ozonStatus && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${getOzonStatusPillCls(order.ozonStatus)}`}
                          >
                            <Truck size={10} />
                            <span>{order.ozonStatus}</span>
                          </span>
                        )}
                        {order.livreurPhone && (
                          <a
                            href={`tel:${order.livreurPhone}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20 text-[10px] font-mono font-bold"
                          >
                            <Phone size={9} />
                            <span>Livreur : {order.livreurPhone}</span>
                          </a>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-4 gap-2 pt-0.5" onClick={(e) => e.stopPropagation()}>
                      {order.customerPhone ? (
                        <a
                          href={`tel:${order.customerPhone}`}
                          className="h-9 rounded-xl bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20 text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <Phone size={13} />
                          <span>Appel</span>
                        </a>
                      ) : (
                        <span className="h-9 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400 text-[11px] flex items-center justify-center">
                          -
                        </span>
                      )}

                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                          buildWhatsAppPresetText('CONFIRM', order)
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <MessageCircle size={13} />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setOrderToDelete(order)}
                        className="h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Suppr.</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingOrder(order)}
                        className="h-9 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Dossier</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Executive Table (Dashboard Typography & Luxury Hierarchy) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50/75 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400 font-semibold text-[11px] uppercase tracking-[0.08em] border-b border-slate-100 dark:border-white/[0.07]">
                <tr>
                  <th className="py-3.5 pl-4 pr-2 w-9 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-0.5 cursor-pointer"
                    >
                      {filteredOrders.length > 0 && selectedOrderIds.length === filteredOrders.length ? (
                        <CheckSquare size={15} className="text-[#0ea5e9]" />
                      ) : (
                        <Square size={15} />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Commande</th>
                  <th className="py-3.5 px-3">Client</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Ville &amp; Contact</th>
                  <th className="py-3.5 px-3">Parfums commandés</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Montant &amp; Règlement</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Statut</th>
                  <th className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-slate-400">
                      <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-[#0ea5e9]" />
                      <span className="font-medium text-xs text-slate-500 dark:text-slate-400">Chargement des commandes...</span>
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-slate-400">
                      <div className="max-w-xs mx-auto space-y-1">
                        <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">Aucune commande trouvée</p>
                        <p className="text-xs text-slate-400">Modifiez vos critères de recherche ou réinitialisez les filtres.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const parsedItems = getParsedItems(order.items);
                    const itemsCount = parsedItems.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
                    const itemsSummary = parsedItems.map((i) => `${i.quantity}× ${i.name}`).join(', ') || 'Parfum NAY';
                    const formattedDate = new Date(order.createdAt).toLocaleDateString('fr-MA', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    const total = Number(order.total) || 0;
                    const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
                    const remaining = Math.max(0, total - paid);
                    const isPaidFull = paid >= total && total > 0;
                    const isSelected = selectedOrderIds.includes(order.id);
                    const initials = getInitials(order.customerName);
                    const needsConfirm = order.status === 'pending' || order.status === 'unconfirmed';
                    const ageHrs = (nowMs - new Date(order.createdAt).getTime()) / (1000 * 60 * 60);
                    const isSlaOverdue = needsConfirm && ageHrs >= 12;
                    const phoneStat = phoneStatsMap.get(normalizePhoneKey(order.customerPhone));

                    return (
                      <tr
                        key={order.id}
                        onClick={() => setEditingOrder(order)}
                        className={`group transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-500/[0.06] dark:bg-sky-500/[0.11]'
                            : 'hover:bg-slate-50/85 dark:hover:bg-white/[0.025]'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3.5 pl-4 pr-2 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => handleToggleSelectOne(order.id, e)}
                            className="text-slate-400 hover:text-[#0ea5e9] transition-colors p-0.5 cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare size={15} className="text-[#0ea5e9]" />
                            ) : (
                              <Square size={15} />
                            )}
                          </button>
                        </td>

                        {/* Commande & Date */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-[13px] font-semibold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5 tabular-nums">
                            <span>#{order.orderNumber}</span>
                            <OrderSourceBadge source={order.orderSource} />
                            <button
                              type="button"
                              onClick={(e) => handleCopyRef(order.orderNumber, e)}
                              className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-opacity opacity-0 group-hover:opacity-100 cursor-pointer"
                              title="Copier référence"
                            >
                              {copiedRef === order.orderNumber ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                            </button>
                          </div>
                          <div className="text-[11.5px] text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1.5 tabular-nums">
                            <span>{formattedDate}</span>
                            {isSlaOverdue && (
                              <span
                                className="text-rose-600 dark:text-rose-400 font-semibold"
                                title="En attente de confirmation depuis plus de 12h"
                              >
                                · {formatRelativeAge(order.createdAt, nowMs)}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Client */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 font-bold text-[11px] flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[13px] font-semibold text-slate-900 dark:text-white truncate max-w-[140px]">
                                  {order.customerName || 'Client NAY'}
                                </span>
                                {phoneStat && phoneStat.count >= 2 && (
                                  <span
                                    className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums"
                                    title={`Client fidèle : ${phoneStat.count} commandes (${phoneStat.delivered} livrées)`}
                                  >
                                    ×{phoneStat.count}
                                  </span>
                                )}
                                {phoneStat && phoneStat.returned > 0 && (
                                  <span
                                    className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0"
                                    title={`${phoneStat.returned} retour(s) enregistré(s) sur ce numéro`}
                                  >
                                    RTS
                                  </span>
                                )}
                              </div>
                              <div className="text-[11.5px] text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-[155px]">
                                {order.customerEmail || 'Client Boutique'}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Ville & Contact */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-[13px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <MapPin size={12} className="text-[#0ea5e9] shrink-0" />
                            <span className="truncate max-w-[110px]">{order.shippingCity || 'Casablanca'}</span>
                          </div>
                          <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {order.customerPhone ? (
                              <a
                                href={`tel:${order.customerPhone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="hover:underline hover:text-slate-900 dark:hover:text-white"
                              >
                                {order.customerPhone}
                              </a>
                            ) : (
                              <span className="text-rose-500">Sans numéro</span>
                            )}
                          </div>
                        </td>

                        {/* Parfums commandés (Clean Perfume-First Hierarchy) */}
                        <td className="py-3.5 px-3">
                          <div className="text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate max-w-[235px]" title={itemsSummary}>
                            {itemsSummary}
                          </div>
                          <div className="text-[11.5px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                            {itemsCount} flacon{itemsCount > 1 ? 's' : ''}
                            {parsedItems.length > 1 ? ` · ${parsedItems.length} références` : ''}
                          </div>
                        </td>

                        {/* Montant & Règlement (Clean Executive Pair) */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-[13px] font-bold text-slate-950 dark:text-white tabular-nums">
                            {formatMAD(order.total)}
                          </div>
                          <div className="text-[11.5px] mt-0.5 tabular-nums">
                            {isPaidFull ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                Payée 100%
                              </span>
                            ) : paid > 0 ? (
                              <span className="text-teal-600 dark:text-teal-400 font-medium">
                                Acompte {paid} DH · Reste {remaining} DH
                              </span>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-400">
                                COD · {order.shippingCost === 0 ? 'Livr. offerte' : `${order.shippingCost || 35} DH livr.`}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Statut (Portal-Anchored Pill) */}
                        <td className="py-3.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="relative inline-block status-dropdown-container">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setWaMenuAnchor(null);
                                if (statusMenuAnchor?.order?.id === order.id) {
                                  setStatusMenuAnchor(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                const openUp = window.innerHeight - rect.bottom < 400;
                                setStatusMenuAnchor({
                                  order,
                                  top: openUp ? rect.top - 6 : rect.bottom + 6,
                                  left: Math.min(rect.left, window.innerWidth - 260),
                                  openUp,
                                });
                              }}
                              className="inline-flex items-center gap-1 cursor-pointer hover:opacity-90 transition-opacity rounded-full pr-1.5 hover:bg-slate-100/80 dark:hover:bg-white/[0.05]"
                              title="Modifier le statut"
                            >
                              <ProfessionalStatusBadge status={order.status} />
                              <ChevronDown size={11} className="text-slate-400" />
                            </button>
                          </div>
                          {(order.ozonStatus || order.livreurPhone) && (
                            <div className="mt-1 flex flex-col gap-0.5">
                              {order.ozonStatus && (
                                <span
                                  className={`inline-flex w-fit items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold max-w-[160px] truncate ${getOzonStatusPillCls(order.ozonStatus)}`}
                                  title={`Statut Ozon Express : ${order.ozonStatus}`}
                                >
                                  <Truck size={9} className="shrink-0" />
                                  <span className="truncate">{order.ozonStatus}</span>
                                </span>
                              )}
                              {order.livreurPhone && (
                                <a
                                  href={`tel:${order.livreurPhone}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex w-fit items-center gap-1 text-[10px] font-mono font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline"
                                  title={order.livreurName ? `Livreur : ${order.livreurName}` : 'Appeler le livreur Ozon'}
                                >
                                  <Phone size={9} />
                                  <span>{order.livreurPhone}</span>
                                </a>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Actions (Calm, Hover-Polished Cluster) */}
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center justify-end gap-1">
                            {needsConfirm && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(order.id, 'processing', {
                                    customNote: 'Confirmation rapide depuis le registre commandes',
                                  })
                                }
                                title="Confirmer en 1 clic → Préparation"
                                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-emerald-600 hover:bg-emerald-500/12 dark:text-emerald-400 transition-colors cursor-pointer"
                              >
                                <CheckCircle2 size={15} />
                              </button>
                            )}

                            <div className="relative whatsapp-dropdown-container">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStatusMenuAnchor(null);
                                  if (waMenuAnchor?.order?.id === order.id) {
                                    setWaMenuAnchor(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const openUp = window.innerHeight - rect.bottom < 250;
                                  setWaMenuAnchor({
                                    order,
                                    itemsSummary,
                                    total,
                                    paid,
                                    top: openUp ? rect.top - 6 : rect.bottom + 6,
                                    right: Math.max(16, window.innerWidth - rect.right),
                                    openUp,
                                  });
                                }}
                                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400 transition-colors cursor-pointer"
                                title="WhatsApp Rapide"
                              >
                                <MessageCircle size={15} />
                              </button>
                            </div>

                            {order.customerPhone && (
                              <a
                                href={`tel:${order.customerPhone}`}
                                title="Appeler"
                                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#0284c7] dark:text-[#38bdf8] hover:bg-sky-500/10 transition-colors cursor-pointer"
                              >
                                <Phone size={15} />
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOrderToDelete(order);
                              }}
                              title="Supprimer la commande"
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 opacity-35 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 transition-all cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditingOrder(order)}
                              title="Ouvrir le dossier complet"
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                            >
                              <ChevronRight size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Summary Footer */}
          <div className="px-4 py-3 bg-slate-50/80 dark:bg-[#070a11] border-t border-slate-200/80 dark:border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Affichage de <strong className="text-slate-900 dark:text-white">{filteredOrders.length}</strong> commande{filteredOrders.length > 1 ? 's' : ''} sur <strong className="text-slate-900 dark:text-white">{orders.length}</strong>
            </div>
            <div className="flex items-center gap-3 tabular-nums text-[11px]">
              <span>
                Total filtré : <strong className="text-slate-900 dark:text-white">{formatMAD(pipelineTotals.filteredRevenue)}</strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. PORTAL DROPDOWNS (ZERO CLIPPING, Z-140) ─────────────── */}
      {mounted && createPortal(
        <AnimatePresence>
          {statusMenuAnchor && (
            <div
              key={`status-menu-${statusMenuAnchor.order.id}`}
              style={{
                top: statusMenuAnchor.top,
                left: statusMenuAnchor.left,
                transform: statusMenuAnchor.openUp ? 'translateY(-100%)' : 'none',
              }}
              className="status-portal-menu fixed z-[140] w-64"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: statusMenuAnchor.openUp ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: statusMenuAnchor.openUp ? 4 : -4 }}
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className="bg-white dark:bg-[#0b0f18] rounded-2xl shadow-[0_20px_50px_-10px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.05)] border border-slate-200/90 dark:border-white/[0.1] py-2 text-left"
              >
                <div className="px-3.5 py-1.5 border-b border-slate-100 dark:border-white/[0.06] mb-1 flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500">
                    Statut · #{statusMenuAnchor.order.orderNumber}
                  </span>
                  <span className="text-[10px] font-semibold text-[#0284c7] dark:text-[#38bdf8]">7 étapes</span>
                </div>

                {['Traitement & Confirmation', 'Expédition & Clôture', 'Incidents & Retours'].map((groupName) => (
                  <div key={groupName} className="mb-1 last:mb-0">
                    <div className="px-3.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {groupName}
                    </div>
                    {ALL_ORDER_STATUS_OPTIONS.filter((o) => o.group === groupName).map((opt) => {
                      const isCurrent = statusMenuAnchor.order.status === opt.value || (opt.value === 'processing' && statusMenuAnchor.order.status === 'confirmed');
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            handleStatusChange(statusMenuAnchor.order.id, opt.value);
                            setStatusMenuAnchor(null);
                          }}
                          className={`w-full text-left px-3.5 py-1.5 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] font-bold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dot}`} />
                            <div className="min-w-0">
                              <div className="leading-tight truncate">{opt.label}</div>
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal leading-tight">{opt.desc}</div>
                            </div>
                          </div>
                          {isCurrent && <Check size={13} className="text-[#0ea5e9] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {mounted && createPortal(
        <AnimatePresence>
          {waMenuAnchor && (
            <div
              key={`wa-menu-${waMenuAnchor.order.id}`}
              style={{
                top: waMenuAnchor.top,
                right: waMenuAnchor.right,
                transform: waMenuAnchor.openUp ? 'translateY(-100%)' : 'none',
              }}
              className="whatsapp-portal-menu fixed z-[140] w-60"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: waMenuAnchor.openUp ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: waMenuAnchor.openUp ? 4 : -4 }}
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className="bg-white dark:bg-[#0b0f18] rounded-2xl shadow-[0_20px_50px_-10px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.05)] border border-slate-200/90 dark:border-white/[0.1] py-2 text-left text-xs"
              >
                <div className="px-3.5 py-1.5 text-[10px] uppercase tracking-wider font-bold text-emerald-600 dark:text-emerald-400 border-b border-slate-100 dark:border-white/[0.06] mb-1 flex items-center justify-between">
                  <span>WhatsApp · #{waMenuAnchor.order.orderNumber}</span>
                  <MessageCircle size={12} />
                </div>
                {[
                  { preset: 'CONFIRM' as const, label: 'Confirmation commande', icon: <CheckCircle2 size={13} className="text-emerald-500" /> },
                  { preset: 'OUT_OF_STOCK' as const, label: 'Produit en rupture de stock', icon: <AlertTriangle size={13} className="text-amber-500" /> },
                  { preset: 'ADVANCE' as const, label: 'Demande acompte (RIB)', icon: <CreditCard size={13} className="text-[#0ea5e9]" /> },
                  { preset: 'SHIPPED' as const, label: 'Avis d’expédition', icon: <Truck size={13} className="text-indigo-500" /> },
                  { preset: 'LOCATION' as const, label: 'Demande localisation GPS', icon: <MapPin size={13} className="text-slate-400" /> },
                  { preset: 'UNREACHABLE' as const, label: 'Client injoignable', icon: <Phone size={13} className="text-rose-500" /> },
                ].map((item) => (
                  <a
                    key={item.preset}
                    href={buildOrderWaUrl(
                      'fr',
                      item.preset,
                      waMenuAnchor.order,
                      parseOrderItemsSafe(waMenuAnchor.order.items)
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setWaMenuAnchor(null)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-emerald-500/10 transition-colors"
                  >
                    {item.icon}
                    <span className="font-medium">{item.label}</span>
                  </a>
                ))}
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── 8. PORTALED FLOATING BULK ACTIONS DOCK (ABOVE TASKBAR) ──── */}
      {mounted && createPortal(
        <AnimatePresence>
          {selectedOrderIds.length > 0 && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[115] max-w-[95vw]">
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="bg-slate-950/95 dark:bg-[#0b0f18]/95 backdrop-blur-xl text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-slate-800 dark:border-white/[0.12] flex items-center gap-3 flex-wrap"
              >
                <div className="flex items-center gap-2 pr-3 border-r border-white/15 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#0ea5e9]" />
                  <span>{selectedOrderIds.length} sélectionnée{selectedOrderIds.length > 1 ? 's' : ''}</span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  <button
                    type="button"
                    onClick={() => handleBulkStatusUpdate('processing')}
                    disabled={isBulkProcessing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 size={13} />
                    <span>Valider en prépa</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkOzonDispatch}
                    disabled={isBulkProcessing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold transition-all cursor-pointer disabled:opacity-50"
                    title="Créer les colis directement sur Ozon Express"
                  >
                    <Send size={13} />
                    <span>Ozon API</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBulkStatusUpdate('shipped')}
                    disabled={isBulkProcessing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Truck size={13} />
                    <span>Expédier</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPickListModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-white font-bold transition-all cursor-pointer"
                  >
                    <ClipboardList size={13} />
                    <span>Pick List</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportOrdersCSV}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all cursor-pointer"
                  >
                    <FileSpreadsheet size={13} />
                    <span>CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteModal(true)}
                    disabled={isBulkProcessing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                    <span>Supprimer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedOrderIds([])}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Désélectionner"
                  >
                    <X size={15} />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── 9. ATELIER PICK LIST & CARRIER DISPATCH MODAL ──────────── */}
      {mounted && (
        <OrdersPickListModal
          isOpen={showPickListModal}
          onClose={() => setShowPickListModal(false)}
          orders={orders}
          selectedOrderIds={selectedOrderIds}
          parseItems={getParsedItems}
          onBatchMarkShipped={handleBatchMarkShippedFromModal}
          isProcessingBatch={isBulkProcessing}
        />
      )}

      {/* ── 10. ARCHITECTURAL ORDER DETAIL MODAL ───────────────────── */}
      {mounted && createPortal(
        <AnimatePresence>
          {editingOrder && (
            <OrderDetailModal
              order={editingOrder}
              allOrders={orders}
              filteredOrders={filteredOrders}
              onSelectOrder={(next) => setEditingOrder(next)}
              onClose={() => setEditingOrder(null)}
              onStatusChange={handleStatusChange}
              onSavePaymentAndLogistics={async (payload) => {
                await handleSavePayment(payload.paidAmount, {
                  advancePaymentMethod: payload.advancePaymentMethod,
                  paymentNotes: payload.paymentNotes,
                  carrier: payload.carrier,
                  trackingNumber: payload.trackingNumber,
                  customerName: payload.customerName,
                  city: payload.city,
                });
              }}
              onAddTimelineNote={handleAddTimelineNote}
              onDeleteOrder={(ord) => setOrderToDelete(ord)}
              onOrderItemsUpdated={(updatedOrder, message) => {
                setOrders((prev) =>
                  prev.map((o) =>
                    o.id === updatedOrder.id
                      ? {
                          ...o,
                          ...updatedOrder,
                          enrichedItems: updatedOrder.enrichedItems || o.enrichedItems,
                          customerOrdersCount: updatedOrder.customerOrdersCount ?? o.customerOrdersCount,
                        }
                      : o
                  )
                );
                setDeleteSuccessMessage(message);
              }}
              getOrderDisplayItems={getOrderDisplayItems}
              getInitials={getInitials}
              getCustomerTrustScore={getCustomerTrustScore}
              waPreset={waPreset}
              setWaPreset={setWaPreset}
              waMessageText={waMessageText}
              setWaMessageText={setWaMessageText}
              advanceAmountInput={advanceAmountInput}
              setAdvanceAmountInput={setAdvanceAmountInput}
              advanceMethodInput={advanceMethodInput}
              setAdvanceMethodInput={setAdvanceMethodInput}
              advanceNotesInput={advanceNotesInput}
              setAdvanceNotesInput={setAdvanceNotesInput}
              carrierInput={carrierInput}
              setCarrierInput={setCarrierInput}
              trackingInput={trackingInput}
              setTrackingInput={setTrackingInput}
              isSavingPayment={isSavingPayment}
              paymentSavedMessage={paymentSavedMessage}
            />
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── MODAL 0: CREATE MANUAL ORDER (WHATSAPP / INSTAGRAM) ───── */}
      {mounted && showCreateModal && createPortal(
        <AnimatePresence>
          <CreateOrderModal
            onClose={() => setShowCreateModal(false)}
            onCreated={async ({ order: newOrder, message }) => {
              setShowCreateModal(false);
              setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
              setDeleteSuccessMessage(message);
              setTimeout(() => setDeleteSuccessMessage(null), 6000);
              await fetchOrders();
            }}
          />
        </AnimatePresence>,
        document.body
      )}

      {/* ── MODAL 1: CONFIRM DELETE SINGLE ORDER ──────────────────── */}
      {mounted && orderToDelete && createPortal(
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            onClick={() => !isDeleting && setOrderToDelete(null)}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-[#0b0f18] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-white/[0.1] z-10 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/25">
              <Trash2 size={22} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Supprimer la commande #{orderToDelete.orderNumber} ?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cette action supprimera définitivement cette commande et son historique.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200/70 dark:border-white/[0.06] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Client :</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{orderToDelete.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Téléphone :</span>
                <span className="tabular-nums text-slate-700 dark:text-slate-300">{orderToDelete.customerPhone || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Montant Total :</span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-white">{formatMAD(orderToDelete.total)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOrderToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSingle}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Suppression...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Supprimer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── MODAL 2: CONFIRM BULK DELETE SELECTED ORDERS ──────────── */}
      {mounted && showBulkDeleteModal && createPortal(
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            onClick={() => !isDeleting && setShowBulkDeleteModal(false)}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-[#0b0f18] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-white/[0.1] z-10 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/25">
              <Trash2 size={22} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Supprimer {selectedOrderIds.length} commande(s) ?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Vous avez sélectionné {selectedOrderIds.length} commande(s). Cette suppression est irréversible.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Suppression...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Confirmer la suppression</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-400">
          <RefreshCw size={22} className="animate-spin text-[#0ea5e9]" />
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Chargement de la gestion des commandes...</span>
        </div>
      }
    >
      <OrdersPageContent />
    </Suspense>
  );
}
