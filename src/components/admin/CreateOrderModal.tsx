'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAdminTheme } from '@/context/AdminThemeContext';
import { CASABLANCA_SECTORS } from '@/lib/ozonCasablancaSectors';

export type OrderChannelSource =
  | 'whatsapp'
  | 'instagram'
  | 'tiktok'
  | 'phone'
  | 'boutique'
  | 'other';

interface CatalogProduct {
  id: number;
  slug: string;
  name: string;
  sku: string | null;
  brandLabel: string | null;
  categoryLabel: string | null;
  price: number;
  sizes: Array<{ label: string; price: number }>;
  image: string | null;
  stock: number;
  inStock: boolean;
  published: boolean;
}

interface DraftOrderItem {
  id?: number;
  sku?: string | null;
  slug?: string;
  name: string;
  price: number;
  quantity: number;
  size: string;
  image?: string;
  brandLabel?: string | null;
  currentStock?: number | null;
  isCustom?: boolean;
}

interface CreateOrderModalProps {
  onClose: () => void;
  onCreated: (result: { order: any; message: string }) => void;
}

function InstagramGlyph({ size = 13, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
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

const CHANNEL_OPTIONS: Array<{
  id: OrderChannelSource;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  activeCls: string;
}> = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    icon: MessageCircle,
    activeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/45',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: InstagramGlyph,
    activeCls: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/45',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    icon: Send,
    activeCls: 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/45',
  },
  {
    id: 'phone',
    label: 'Téléphone',
    icon: Phone,
    activeCls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/45',
  },
  {
    id: 'boutique',
    label: 'Boutique',
    icon: Store,
    activeCls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/45',
  },
];

const MOROCCAN_CITIES = [
  'Casablanca',
  'Rabat',
  'Marrakech',
  'Tanger',
  'Fès',
  'Agadir',
  'Meknès',
  'Oujda',
  'Kénitra',
  'Tétouan',
  'Salé',
  'Mohammedia',
  'El Jadida',
  'Beni Mellal',
  'Nador',
  'Safi',
  'Temara',
  'Laâyoune',
  'Settat',
  'Khouribga',
  'Berrechid',
  'Dakhla',
];

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(amount);

export default function CreateOrderModal({ onClose, onCreated }: CreateOrderModalProps) {
  const { theme } = useAdminTheme();
  const isDark = theme === 'dark';

  const [source, setSource] = useState<OrderChannelSource>('whatsapp');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingCity, setShippingCity] = useState('Casablanca');
  const [customCity, setCustomCity] = useState('');
  const [useCustomCity, setUseCustomCity] = useState(false);
  const [casablancaSectorId, setCasablancaSectorId] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');

  // Items
  const [items, setItems] = useState<DraftOrderItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CatalogProduct[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showPicker, setShowPicker] = useState(true);

  // Custom item quick-add
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemSize, setCustomItemSize] = useState('100ml');
  const [customItemPrice, setCustomItemPrice] = useState('');

  // Financials & status
  const [shippingCost, setShippingCost] = useState<string>('35');
  const [discount, setDiscount] = useState<string>('0');
  const [paidAmount, setPaidAmount] = useState<string>('0');
  const [advanceMethod, setAdvanceMethod] = useState('VIREMENT');
  const [initialStatus, setInitialStatus] = useState<'pending' | 'processing'>('processing');
  const [pushToOzon, setPushToOzon] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSubmitting]);

  // Live catalog search
  useEffect(() => {
    if (!showPicker) return;
    let active = true;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/admin/orders/catalog-search?q=${encodeURIComponent(searchQuery.trim())}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.products)) {
          setSearchResults(data.products);
        }
      } catch {
        // Ignore transient search error
      } finally {
        if (active) setIsSearching(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, showPicker]);

  const effectiveCity = useCustomCity ? customCity.trim() : shippingCity.trim();
  const isCasablanca = effectiveCity.toLowerCase().includes('casa');
  const selectedSector = useMemo(
    () => CASABLANCA_SECTORS.find((s) => s.ozonCityId === casablancaSectorId) || null,
    [casablancaSectorId]
  );

  const subtotal = useMemo(
    () => Math.round(items.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100) / 100,
    [items]
  );
  const cleanShipping = Math.max(0, Number(shippingCost) || 0);
  const cleanDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const total = Math.max(0, Math.round((subtotal - cleanDiscount + cleanShipping) * 100) / 100);
  const cleanPaid = Math.min(total, Math.max(0, Number(paidAmount) || 0));
  const remaining = Math.max(0, total - cleanPaid);

  const handleAddCatalogProduct = (
    prod: CatalogProduct,
    sizeOpt?: { label: string; price: number }
  ) => {
    setError(null);
    const chosenSize = sizeOpt?.label || prod.sizes?.[0]?.label || '100ml';
    const chosenPrice = sizeOpt?.price ?? prod.price;

    setItems((prev) => {
      const idx = prev.findIndex(
        (it) => it.slug && it.slug === prod.slug && it.size === chosenSize
      );
      if (idx >= 0) {
        return prev.map((it, i) =>
          i === idx ? { ...it, quantity: Math.min(50, it.quantity + 1) } : it
        );
      }
      return [
        ...prev,
        {
          id: prod.id,
          sku: prod.sku,
          slug: prod.slug,
          name: prod.name,
          price: chosenPrice,
          quantity: 1,
          size: chosenSize,
          image: prod.image || '',
          brandLabel: prod.brandLabel,
          currentStock: prod.stock,
        },
      ];
    });
  };

  const handleAddCustomItem = () => {
    const name = customItemName.trim();
    const price = Math.max(0, Number(customItemPrice) || 0);
    if (!name) {
      setError('Indiquez le nom du parfum personnalisé.');
      return;
    }
    setError(null);
    setItems((prev) => [
      ...prev,
      {
        name,
        size: customItemSize.trim() || '100ml',
        price,
        quantity: 1,
        isCustom: true,
      },
    ]);
    setCustomItemName('');
    setCustomItemPrice('');
    setShowCustomForm(false);
  };

  const updateItem = (idx: number, patch: Partial<DraftOrderItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError('Saisissez le nom complet du client.');
      return;
    }
    if (!customerPhone.trim()) {
      setError('Saisissez le numéro de téléphone du client.');
      return;
    }
    if (!effectiveCity) {
      setError('Sélectionnez la ville de livraison.');
      return;
    }
    if (isCasablanca && pushToOzon && initialStatus === 'processing' && !casablancaSectorId) {
      setError('Sélectionnez le secteur Casablanca pour envoyer directement le colis à Ozon Express.');
      return;
    }
    if (shippingAddress.trim().length < 4) {
      setError('Saisissez l’adresse complète du client.');
      return;
    }
    if (items.length === 0) {
      setError('Ajoutez au moins un parfum à la commande.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          shippingCity: effectiveCity,
          shippingAddress: shippingAddress.trim(),
          casablancaSectorId: isCasablanca ? casablancaSectorId || undefined : undefined,
          casablancaSectorLabel: isCasablanca ? selectedSector?.nameFr || undefined : undefined,
          items: items.map((it) => ({
            id: it.id,
            sku: it.sku,
            slug: it.slug,
            name: it.name,
            price: it.price,
            quantity: it.quantity,
            size: it.size,
            image: it.image,
            brandLabel: it.brandLabel,
          })),
          shippingCost: cleanShipping,
          discount: cleanDiscount,
          paidAmount: cleanPaid,
          advancePaymentMethod: cleanPaid > 0 ? advanceMethod : undefined,
          paymentMethod: cleanPaid >= total && total > 0 ? 'transfer' : 'cod',
          notes: notes.trim(),
          initialStatus,
          pushToOzon: initialStatus === 'processing' && pushToOzon,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Impossible de créer la commande.');
        return;
      }

      const sourceLabel =
        CHANNEL_OPTIONS.find((c) => c.id === source)?.label || 'Manuel';
      let msg = `Commande ${sourceLabel} #${data.order.orderNumber} créée (${formatMAD(data.order.total)}).`;
      if (data.ozonAutoPush?.success && data.ozonAutoPush.trackingNumber) {
        msg += ` Colis Ozon créé (${data.ozonAutoPush.trackingNumber}${data.ozonAutoPush.blRef ? ` · ${data.ozonAutoPush.blRef}` : ''}).`;
      } else if (data.ozonAutoPush && !data.ozonAutoPush.success) {
        msg += ` (Envoi auto Ozon bloqué : ${data.ozonAutoPush.error})`;
      }
      onCreated({ order: data.order, message: msg });
    } catch {
      setError('Erreur réseau lors de la création de la commande.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const ui = isDark
    ? {
        shell:
          'bg-[#070c18]/[0.98] text-slate-100 border border-sky-400/20 backdrop-blur-2xl shadow-[0_40px_120px_rgba(0,0,0,0.9)]',
        header: 'bg-[#091021]/95 border-b border-sky-400/15',
        card: 'bg-[#0d1527]/90 border border-sky-400/15',
        well: 'bg-[#060a13] border border-white/[0.08]',
        divider: 'border-white/[0.07]',
        muted: 'text-slate-400',
        faint: 'text-slate-500',
        input:
          'bg-[#060a13] border border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus:border-[#0ea5e9] focus:outline-none',
        ghostBtn:
          'bg-white/[0.04] hover:bg-sky-500/15 border border-white/[0.09] text-slate-200',
        primaryBtn:
          'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#38bdf8] hover:to-[#0ea5e9] text-white shadow-md shadow-sky-500/25',
      }
    : {
        shell:
          'bg-[#f2f6fc] text-slate-900 border border-sky-200/90 backdrop-blur-2xl shadow-[0_32px_96px_rgba(15,23,42,0.22)]',
        header: 'bg-white/95 border-b border-slate-200/90',
        card: 'bg-white/95 border border-slate-200/90 shadow-2xs',
        well: 'bg-[#f4f7fc] border border-slate-200/85',
        divider: 'border-slate-200/80',
        muted: 'text-slate-500',
        faint: 'text-slate-400',
        input:
          'bg-white/95 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#0ea5e9] focus:outline-none',
        ghostBtn:
          'bg-white/90 hover:bg-sky-50 border border-slate-200 text-slate-700',
        primaryBtn:
          'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#38bdf8] hover:to-[#0ea5e9] text-white shadow-md shadow-sky-500/20',
      };

  const noSpinnerCls =
    '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-[#030712]/80 backdrop-blur-md"
        onClick={() => !isSubmitting && onClose()}
      />

      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        role="dialog"
        aria-modal="true"
        aria-label="Nouvelle commande manuelle"
        className={`relative w-full max-w-[74rem] max-h-[95dvh] sm:max-h-[92vh] rounded-t-[28px] sm:rounded-3xl flex flex-col overflow-hidden z-10 ${ui.shell}`}
      >
        <div className="h-[2.5px] w-full bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent shrink-0" />

        {/* Header */}
        <header className={`px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0 ${ui.header}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md shadow-sky-500/25 shrink-0"
              style={{
                background: 'linear-gradient(135deg, #38bdf8 0%, #0ea5e9 55%, #0369a1 100%)',
              }}
            >
              <Plus size={19} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Nouvelle commande manuelle
              </h2>
              <p className={`text-[11px] truncate ${ui.muted}`}>
                WhatsApp, Instagram, TikTok, Téléphone ou Boutique — enregistrée dans le registre &amp; Ozon Express.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className={`p-2 rounded-xl cursor-pointer transition-colors ${ui.ghostBtn}`}
            title="Fermer (Échap)"
          >
            <X size={16} />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT (7 cols): Source + Client + Address + Catalog Picker */}
          <div className={`lg:col-span-7 p-4 sm:p-6 space-y-4 lg:border-r ${ui.divider}`}>
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Channel Source Selector */}
            <section className={`p-4 rounded-2xl space-y-2.5 ${ui.card}`}>
              <span className={`block text-[10px] font-bold uppercase tracking-[0.12em] ${ui.muted}`}>
                Canal d&apos;origine de la commande
              </span>
              <div className="flex flex-wrap gap-2">
                {CHANNEL_OPTIONS.map((ch) => {
                  const Icon = ch.icon;
                  const active = source === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSource(ch.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        active ? ch.activeCls : `${ui.ghostBtn} opacity-80 hover:opacity-100`
                      }`}
                    >
                      <Icon size={13} />
                      <span>{ch.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Client & Shipping Details */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-center gap-2">
                <User size={14} className="text-sky-500" />
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                  Client &amp; Livraison
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex : Nada Jabrane"
                    className={`w-full px-3 py-2 rounded-xl text-xs font-semibold ${ui.input}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Ex : 06XXXXXXXX"
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono font-semibold ${ui.input}`}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                      Ville *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setUseCustomCity((v) => !v);
                        setCasablancaSectorId('');
                      }}
                      className="text-[10px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {useCustomCity ? 'Liste villes' : 'Autre ville ?'}
                    </button>
                  </div>
                  {useCustomCity ? (
                    <input
                      type="text"
                      required
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      placeholder="Saisir la ville…"
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold ${ui.input}`}
                    />
                  ) : (
                    <select
                      value={shippingCity}
                      onChange={(e) => {
                        setShippingCity(e.target.value);
                        if (!e.target.value.toLowerCase().includes('casa')) {
                          setCasablancaSectorId('');
                        }
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-semibold ${ui.input}`}
                    >
                      {MOROCCAN_CITIES.map((city) => (
                        <option key={city} value={city} className={isDark ? 'bg-slate-900 text-white' : ''}>
                          {city}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-1">
                  <label className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                    Email (optionnel)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@email.com"
                    className={`w-full px-3 py-2 rounded-xl text-xs ${ui.input}`}
                  />
                </div>
              </div>

              {isCasablanca && (
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    <MapPin size={11} />
                    <span>Secteur Casablanca (Ozon Express)</span>
                  </label>
                  <select
                    value={casablancaSectorId}
                    onChange={(e) => setCasablancaSectorId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-semibold ${ui.input}`}
                  >
                    <option value="" className={isDark ? 'bg-slate-900 text-white' : ''}>
                      Sélectionner le secteur exact (Maârif, Bernoussi, Oulfa…)
                    </option>
                    {CASABLANCA_SECTORS.map((s) => (
                      <option
                        key={s.ozonCityId}
                        value={s.ozonCityId}
                        className={isDark ? 'bg-slate-900 text-white' : ''}
                      >
                        Secteur {s.sectorNumber} — {s.nameFr} ({s.deliveredPrice} DH)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                  Adresse complète *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Ex : Bd Attadamone, Imm 8, Appt 14, Sidi Bernoussi"
                  className={`w-full px-3 py-2 rounded-xl text-xs ${ui.input}`}
                />
              </div>
            </section>

            {/* Perfume Catalog Search Picker */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShoppingBag size={14} className="text-sky-500" />
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                    Ajouter des parfums
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomForm((v) => !v)}
                    className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    {showCustomForm ? 'Fermer perso' : '+ Article perso'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPicker((v) => !v)}
                    className={`text-[11px] font-semibold cursor-pointer ${ui.muted}`}
                  >
                    {showPicker ? 'Masquer' : 'Catalogue'}
                  </button>
                </div>
              </div>

              {showCustomForm && (
                <div className={`p-3 rounded-xl space-y-2 ${ui.well}`}>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={customItemName}
                      onChange={(e) => setCustomItemName(e.target.value)}
                      placeholder="Nom du parfum / coffret"
                      className={`sm:col-span-6 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${ui.input}`}
                    />
                    <input
                      type="text"
                      value={customItemSize}
                      onChange={(e) => setCustomItemSize(e.target.value)}
                      placeholder="Taille"
                      className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg text-xs ${ui.input}`}
                    />
                    <input
                      type="number"
                      min="0"
                      value={customItemPrice}
                      onChange={(e) => setCustomItemPrice(e.target.value)}
                      placeholder="Prix DH"
                      className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold ${ui.input} ${noSpinnerCls}`}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomItem}
                      className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${ui.primaryBtn}`}
                    >
                      Ajouter
                    </button>
                  </div>
                </div>
              )}

              {showPicker && (
                <>
                  <div className="relative">
                    <Search size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${ui.muted}`} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un parfum (nom, marque, SKU)…"
                      className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs ${ui.input}`}
                    />
                    {isSearching && (
                      <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-sky-500" />
                    )}
                  </div>

                  <div className={`max-h-56 overflow-y-auto rounded-xl divide-y ${ui.well} ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200/70'}`}>
                    {searchResults.length === 0 ? (
                      <div className={`py-6 text-center text-xs ${ui.muted}`}>
                        {isSearching ? 'Recherche en cours…' : 'Aucun parfum trouvé.'}
                      </div>
                    ) : (
                      searchResults.map((prod) => (
                        <div
                          key={prod.id}
                          className={`p-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                            isDark ? 'hover:bg-sky-500/[0.06]' : 'hover:bg-sky-50/70'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden p-0.5 ${
                                isDark ? 'bg-[#0f172a] border-white/[0.08]' : 'bg-white border-slate-200'
                              }`}
                            >
                              {prod.image ? (
                                <img src={prod.image} alt={prod.name} className="w-full h-full object-contain" />
                              ) : (
                                <Package size={14} className="text-sky-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{prod.name}</div>
                              <div className={`text-[10px] flex items-center gap-1.5 ${ui.muted}`}>
                                {prod.brandLabel && <span>{prod.brandLabel}</span>}
                                <span
                                  className={
                                    prod.stock > 0
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : 'text-rose-500 font-semibold'
                                  }
                                >
                                  {prod.stock > 0 ? `Stock ${prod.stock}` : 'Rupture'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                            {prod.sizes && prod.sizes.length > 0 ? (
                              prod.sizes.slice(0, 3).map((sz) => (
                                <button
                                  key={sz.label}
                                  type="button"
                                  onClick={() => handleAddCatalogProduct(prod, sz)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${ui.ghostBtn} hover:border-sky-400`}
                                >
                                  + {sz.label} · {sz.price}
                                </button>
                              ))
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAddCatalogProduct(prod)}
                                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${ui.ghostBtn} hover:border-sky-400`}
                              >
                                + {formatMAD(prod.price)}
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </section>
          </div>

          {/* RIGHT (5 cols): Cart Summary + Financials + Status & Ozon */}
          <aside className="lg:col-span-5 p-4 sm:p-6 space-y-4">
            {/* Selected Items */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                  Panier ({items.reduce((s, i) => s + i.quantity, 0)} art.)
                </h3>
                <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                  {formatMAD(subtotal)}
                </span>
              </div>

              {items.length === 0 ? (
                <div className={`p-6 rounded-xl text-center text-xs ${ui.well} ${ui.muted}`}>
                  Sélectionnez un ou plusieurs parfums à gauche.
                </div>
              ) : (
                <div className={`divide-y rounded-xl border overflow-hidden ${ui.well} ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200/70'}`}>
                  {items.map((it, idx) => (
                    <div key={`${it.slug || it.name}-${it.size}-${idx}`} className="p-2.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{it.name}</div>
                          <div className={`text-[10px] ${ui.muted}`}>
                            {it.size} {it.isCustom ? '· Article perso' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="p-1 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Retirer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`inline-flex items-center rounded-lg border ${
                            isDark ? 'bg-[#091021] border-white/[0.1]' : 'bg-white border-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(idx, { quantity: Math.max(1, it.quantity - 1) })
                            }
                            className="px-2 py-1 hover:text-sky-500 cursor-pointer"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="w-7 text-center text-[11px] font-mono font-bold tabular-nums">
                            {it.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(idx, { quantity: Math.min(50, it.quantity + 1) })
                            }
                            className="px-2 py-1 hover:text-sky-500 cursor-pointer"
                          >
                            <Plus size={11} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            value={it.price}
                            onChange={(e) =>
                              updateItem(idx, { price: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={`w-20 px-2 py-1 rounded-lg text-[11px] font-mono font-bold text-right ${ui.input} ${noSpinnerCls}`}
                          />
                          <span className={`text-[10px] font-bold ${ui.muted}`}>DH</span>
                        </div>

                        <span className="text-xs font-mono font-extrabold tabular-nums">
                          {formatMAD(it.price * it.quantity)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Financials & Advance */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="flex items-center gap-2">
                <CreditCard size={14} className="text-sky-500" />
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]">
                  Totaux &amp; Acompte
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>Livraison</label>
                    <button
                      type="button"
                      onClick={() => setShippingCost(cleanShipping === 0 ? '35' : '0')}
                      className="text-[9.5px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {cleanShipping === 0 ? '35 DH' : 'Offerte'}
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={shippingCost}
                    onChange={(e) => setShippingCost(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold ${ui.input} ${noSpinnerCls}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>Remise (DH)</label>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold ${ui.input} ${noSpinnerCls}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>Acompte reçu</label>
                  <input
                    type="number"
                    min="0"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold ${ui.input} ${noSpinnerCls}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase ${ui.muted}`}>Moyen acompte</label>
                  <select
                    value={advanceMethod}
                    onChange={(e) => setAdvanceMethod(e.target.value)}
                    disabled={cleanPaid <= 0}
                    className={`w-full px-2 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 ${ui.input}`}
                  >
                    <option value="VIREMENT" className={isDark ? 'bg-slate-900 text-white' : ''}>Virement</option>
                    <option value="WAFACASH" className={isDark ? 'bg-slate-900 text-white' : ''}>Wafacash</option>
                    <option value="BARID" className={isDark ? 'bg-slate-900 text-white' : ''}>Barid Bank</option>
                    <option value="ESPECES" className={isDark ? 'bg-slate-900 text-white' : ''}>Espèces</option>
                  </select>
                </div>
              </div>

              <div className={`p-3 rounded-xl flex items-center justify-between ${ui.well}`}>
                <div>
                  <span className={`block text-[9.5px] font-bold uppercase tracking-wider ${ui.muted}`}>
                    Total : {formatMAD(total)}
                  </span>
                  <span className="text-lg font-black font-mono text-sky-600 dark:text-[#38bdf8] tabular-nums">
                    {formatMAD(remaining)}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                  {cleanPaid >= total && total > 0 ? 'Payée 100%' : 'Net COD'}
                </span>
              </div>
            </section>

            {/* Status, Ozon Auto-Push & Notes */}
            <section className={`p-4 rounded-2xl space-y-3 ${ui.card}`}>
              <div className="space-y-1.5">
                <span className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                  Statut initial
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInitialStatus('processing');
                    }}
                    className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      initialStatus === 'processing'
                        ? 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border-sky-400/50'
                        : ui.ghostBtn
                    }`}
                  >
                    Confirmée / En prépa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInitialStatus('pending');
                      setPushToOzon(false);
                    }}
                    className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      initialStatus === 'pending'
                        ? 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border-sky-400/50'
                        : ui.ghostBtn
                    }`}
                  >
                    En attente
                  </button>
                </div>
              </div>

              {initialStatus === 'processing' && (
                <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer ${ui.well}`}>
                  <input
                    type="checkbox"
                    checked={pushToOzon}
                    onChange={(e) => setPushToOzon(e.target.checked)}
                    className="mt-0.5 accent-[#0ea5e9]"
                  />
                  <span className="text-[11px] leading-snug">
                    <strong className="inline-flex items-center gap-1 font-bold">
                      <Truck size={12} className="text-sky-500" />
                      Envoyer directement à Ozon Express + BL
                    </strong>
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Crée le colis et le Bon de ramassage immédiatement.
                    </span>
                  </span>
                </label>
              )}

              <div className="space-y-1">
                <label className={`block text-[10px] font-bold uppercase tracking-wider ${ui.muted}`}>
                  Note / Instruction livraison (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex : Appeler avant passage, emballage cadeau…"
                  className={`w-full px-3 py-2 rounded-xl text-xs resize-none ${ui.input}`}
                />
              </div>
            </section>
          </aside>
        </div>

        {/* Sticky Footer */}
        <footer className={`px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0 ${ui.header}`}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${ui.ghostBtn}`}
          >
            Annuler
          </button>

          <button
            type="submit"
            disabled={isSubmitting || items.length === 0}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Création…</span>
              </>
            ) : (
              <>
                <Check size={14} strokeWidth={2.5} />
                <span>Créer la commande ({formatMAD(total)})</span>
              </>
            )}
          </button>
        </footer>
      </motion.form>
    </div>
  );
}
