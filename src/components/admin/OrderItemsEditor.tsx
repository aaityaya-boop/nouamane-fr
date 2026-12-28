'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Loader2,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { OrderModalItem } from '@/components/admin/OrderDetailModal';

interface CatalogSearchProduct {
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

interface EditableItem {
  id: number;
  sku: string | null;
  slug: string;
  name: string;
  price: number;
  quantity: number;
  size: string;
  image: string;
  brandLabel: string | null;
  currentStock: number | null;
}

interface OrderItemsEditorProps {
  orderId: string;
  orderNumber: string;
  initialItems: OrderModalItem[];
  initialShippingCost: number;
  initialDiscount: number;
  originalTotal: number;
  paidAmount: number;
  hasOzonTracking: boolean;
  ozonTrackingNumber?: string | null;
  isDark: boolean;
  onCancel: () => void;
  onSaved: (result: {
    updatedOrder: any;
    message: string;
    ozonAlreadyDispatched: boolean;
    codChanged: boolean;
  }) => void;
}

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(amount);

export default function OrderItemsEditor({
  orderId,
  orderNumber,
  initialItems,
  initialShippingCost,
  initialDiscount,
  originalTotal,
  paidAmount,
  hasOzonTracking,
  ozonTrackingNumber,
  isDark,
  onCancel,
  onSaved,
}: OrderItemsEditorProps) {
  const [items, setItems] = useState<EditableItem[]>(() =>
    initialItems.map((it) => ({
      id: Number((it as any).id || 0),
      sku: it.sku || null,
      slug: it.slug || '',
      name: it.name || 'Parfum',
      price: Math.max(0, Number(it.price) || 0),
      quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
      size: it.size || '100ml',
      image: it.image || '',
      brandLabel: it.brandLabel || null,
      currentStock: typeof it.currentStock === 'number' ? it.currentStock : null,
    }))
  );
  const [shippingCost, setShippingCost] = useState<number>(Math.max(0, initialShippingCost || 0));
  const [discount, setDiscount] = useState<number>(Math.max(0, initialDiscount || 0));
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Catalog search state
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CatalogSearchProduct[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!showAddPicker) return;
    let active = true;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/admin/orders/${orderId}/items?q=${encodeURIComponent(searchQuery.trim())}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.products)) {
          setSearchResults(data.products);
        }
      } catch {
        // Ignore transient search failures
      } finally {
        if (active) setIsSearching(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [showAddPicker, searchQuery, orderId]);

  const subtotal = useMemo(
    () => Math.round(items.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100) / 100,
    [items]
  );
  const effectiveDiscount = Math.min(subtotal, Math.max(0, discount));
  const newTotal = Math.max(0, Math.round((subtotal - effectiveDiscount + shippingCost) * 100) / 100);
  const diff = Math.round((newTotal - originalTotal) * 100) / 100;
  const remaining = Math.max(0, newTotal - paidAmount);

  const updateLine = (idx: number, patch: Partial<EditableItem>) => {
    setError(null);
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeLine = (idx: number) => {
    if (items.length <= 1) {
      setError('Une commande doit contenir au moins 1 article. Annulez ou supprimez-la plutôt.');
      return;
    }
    setError(null);
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddProduct = (prod: CatalogSearchProduct, sizeOpt?: { label: string; price: number }) => {
    setError(null);
    const chosenSize = sizeOpt?.label || prod.sizes?.[0]?.label || '100ml';
    const chosenPrice = sizeOpt?.price ?? prod.price;

    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (it) =>
          (it.slug && it.slug === prod.slug && it.size === chosenSize) ||
          (it.id > 0 && it.id === prod.id && it.size === chosenSize)
      );
      if (existingIdx >= 0) {
        return prev.map((it, i) =>
          i === existingIdx ? { ...it, quantity: Math.min(50, it.quantity + 1) } : it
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
    setShowAddPicker(false);
    setSearchQuery('');
  };

  const handleSave = async () => {
    if (items.length === 0) {
      setError('Ajoutez au moins 1 produit avant d’enregistrer.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/items`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((it) => ({
            id: it.id,
            sku: it.sku,
            slug: it.slug,
            name: it.name,
            price: it.price,
            quantity: it.quantity,
            size: it.size,
            image: it.image,
          })),
          shippingCost,
          discount: effectiveDiscount,
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Échec de la mise à jour des articles.');
        return;
      }
      onSaved({
        updatedOrder: data.order,
        message: data.message || `Commande #${orderNumber} modifiée.`,
        ozonAlreadyDispatched: Boolean(data.ozonAlreadyDispatched),
        codChanged: Boolean(data.codChanged),
      });
    } catch {
      setError('Erreur réseau lors de la sauvegarde des articles.');
    } finally {
      setIsSaving(false);
    }
  };

  const inputCls = isDark
    ? 'bg-[#060a13] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400/25 transition-colors'
    : 'bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20 transition-colors';

  const noSpinnerCls =
    '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

  const subtleBorder = isDark ? 'border-white/[0.08]' : 'border-slate-200/80';

  return (
    <div className="p-4 space-y-3.5">
      {/* Ozon Express already-dispatched warning */}
      {hasOzonTracking && diff !== 0 && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] flex items-start gap-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-500" />
          <div>
            <strong className="font-bold">Attention Ozon Express :</strong> le colis{' '}
            <span className="font-mono font-bold">{ozonTrackingNumber}</span> existe déjà. Pensez à
            mettre à jour ou recréer le colis si le montant COD change ({formatMAD(originalTotal)} →{' '}
            {formatMAD(newTotal)}).
          </div>
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-[11px] font-medium">
          {error}
        </div>
      )}

      {/* Editable item rows */}
      <div className={`rounded-xl border divide-y overflow-hidden ${subtleBorder} ${isDark ? 'divide-white/[0.06] bg-[#070c17]' : 'divide-slate-200/70 bg-slate-50/50'}`}>
        {items.map((item, idx) => (
          <div key={`${item.slug || item.name}-${idx}`} className="p-3 space-y-2.5">
            <div className="flex items-start gap-3">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden p-1 ${
                  isDark ? 'bg-[#0f172a] border-white/[0.08]' : 'bg-white border-slate-200'
                }`}
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <Package size={15} className="text-[#0ea5e9]" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {item.brandLabel && (
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        {item.brandLabel}
                      </div>
                    )}
                    <p className="text-xs font-bold truncate">{item.name}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    disabled={items.length <= 1}
                    title={items.length <= 1 ? 'Minimum 1 produit requis' : 'Supprimer cet article'}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {/* Controls row: Size · Qty · Unit Price · Line Total */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={item.size}
                    onChange={(e) => updateLine(idx, { size: e.target.value })}
                    placeholder="Taille"
                    className={`w-20 px-2 py-1 rounded-lg text-[11px] font-semibold ${inputCls}`}
                  />

                  <div
                    className={`inline-flex items-center rounded-lg border ${
                      isDark ? 'bg-[#060a13] border-white/[0.1]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateLine(idx, { quantity: Math.max(1, item.quantity - 1) })
                      }
                      className="px-2 py-1 hover:text-sky-500 cursor-pointer"
                      aria-label="Diminuer"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="w-7 text-center text-[11px] font-mono font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLine(idx, { quantity: Math.min(50, item.quantity + 1) })
                      }
                      className="px-2 py-1 hover:text-sky-500 cursor-pointer"
                      aria-label="Augmenter"
                    >
                      <Plus size={11} />
                    </button>
                  </div>

                  <div className="relative inline-flex items-center">
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={item.price}
                      onChange={(e) =>
                        updateLine(idx, { price: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className={`w-24 pl-2.5 pr-9 py-1 rounded-lg text-[11px] font-mono font-bold tabular-nums text-right ${inputCls} ${noSpinnerCls}`}
                    />
                    <span className="absolute right-2 text-[9.5px] font-bold text-slate-400 pointer-events-none">
                      DH
                    </span>
                  </div>

                  <span className="ml-auto text-xs font-mono font-extrabold tabular-nums text-sky-600 dark:text-[#38bdf8]">
                    {formatMAD(item.price * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add product button / searchable catalog drawer */}
      {!showAddPicker ? (
        <button
          type="button"
          onClick={() => setShowAddPicker(true)}
          className="w-full py-2 px-3 rounded-xl border border-dashed border-sky-500/40 bg-sky-500/[0.06] hover:bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus size={14} />
          <span>Ajouter un parfum du catalogue</span>
        </button>
      ) : (
        <div
          className={`rounded-xl border p-3 space-y-2.5 ${subtleBorder} ${
            isDark ? 'bg-[#060a13]' : 'bg-white'
          }`}
        >
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Chercher un parfum, une marque ou SKU…"
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs ${inputCls}`}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddPicker(false);
                setSearchQuery('');
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              aria-label="Fermer recherche"
            >
              <X size={14} />
            </button>
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-200/60 dark:divide-white/[0.06]">
            {isSearching ? (
              <div className="py-5 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 size={13} className="animate-spin text-sky-500" />
                <span>Recherche…</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                Aucun parfum trouvé.
              </div>
            ) : (
              searchResults.map((prod) => (
                <div
                  key={prod.id}
                  className="py-2 flex items-center justify-between gap-2.5 hover:bg-sky-500/[0.05] px-1 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden p-0.5 ${
                        isDark ? 'bg-[#0f172a] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {prod.image ? (
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-full h-full object-contain rounded"
                        />
                      ) : (
                        <Package size={13} className="text-sky-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold truncate">{prod.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                        {prod.brandLabel && <span>{prod.brandLabel}</span>}
                        <span>·</span>
                        <span
                          className={
                            prod.stock > 0
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'text-rose-500 font-semibold'
                          }
                        >
                          Stock {prod.stock}
                        </span>
                      </div>
                    </div>
                  </div>

                  {prod.sizes.length > 1 ? (
                    <div className="flex flex-wrap justify-end gap-1 shrink-0">
                      {prod.sizes.slice(0, 3).map((sz) => (
                        <button
                          key={sz.label}
                          type="button"
                          onClick={() => handleAddProduct(prod, sz)}
                          className="px-2 py-1 rounded-md bg-sky-500/12 hover:bg-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8] hover:text-white text-[10px] font-bold border border-sky-500/25 transition-colors cursor-pointer"
                        >
                          {sz.label} · {sz.price}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAddProduct(prod)}
                      className="px-2.5 py-1 rounded-lg bg-sky-500/12 hover:bg-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8] hover:text-white text-[10.5px] font-bold border border-sky-500/25 transition-colors cursor-pointer shrink-0 tabular-nums"
                    >
                      + {prod.price} DH
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Shipping & Discount controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div
          className={`p-3 rounded-xl border space-y-2 ${subtleBorder} ${
            isDark ? 'bg-[#070c17]' : 'bg-slate-50/70'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Livraison</span>
            <div className="flex items-center gap-1">
              {[0, 35].map((fee) => (
                <button
                  key={fee}
                  type="button"
                  onClick={() => setShippingCost(fee)}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-colors cursor-pointer ${
                    shippingCost === fee
                      ? 'bg-[#0ea5e9] text-white'
                      : isDark
                      ? 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
                      : 'bg-slate-200/80 text-slate-600 hover:bg-slate-300/70'
                  }`}
                >
                  {fee === 0 ? 'Offerte' : `${fee} DH`}
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <input
              type="number"
              min={0}
              value={shippingCost}
              onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
              className={`w-full pl-3 pr-11 py-1.5 rounded-lg text-xs font-mono font-bold tabular-nums ${inputCls} ${noSpinnerCls}`}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">
              MAD
            </span>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl border space-y-2 ${subtleBorder} ${
            isDark ? 'bg-[#070c17]' : 'bg-slate-50/70'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Remise commerciale
          </span>
          <div className="relative">
            <input
              type="number"
              min={0}
              max={subtotal}
              value={discount}
              onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
              className={`w-full pl-3 pr-11 py-1.5 rounded-lg text-xs font-mono font-bold tabular-nums ${inputCls} ${noSpinnerCls}`}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">
              MAD
            </span>
          </div>
        </div>
      </div>

      {/* Reason note */}
      <input
        type="text"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Motif de modification (optionnel — ex : échange demandé par le client sur WhatsApp)…"
        className={`w-full px-3 py-2 rounded-xl text-[11.5px] ${inputCls}`}
      />

      {/* Live Before → After Summary */}
      <div
        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
          isDark
            ? 'bg-sky-500/[0.08] border-sky-400/25'
            : 'bg-sky-50 border-sky-200/80'
        }`}
      >
        <div className="space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Nouveau total commande
          </div>
          <div className="flex items-baseline gap-2">
            {diff !== 0 && (
              <span className="text-xs line-through text-slate-400 font-mono tabular-nums">
                {formatMAD(originalTotal)}
              </span>
            )}
            <span className="text-base font-extrabold font-mono text-sky-700 dark:text-[#38bdf8] tabular-nums">
              {formatMAD(newTotal)}
            </span>
            {diff !== 0 ? (
              <span
                className={`text-[10.5px] font-mono font-bold ${
                  diff > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                ({diff > 0 ? '+' : ''}
                {diff} MAD)
              </span>
            ) : (
              <span className="text-[10px] font-medium text-slate-400">Inchangé</span>
            )}
          </div>
        </div>
        <div className="text-right text-[10.5px] text-slate-500 dark:text-slate-400 font-mono">
          COD restant : <strong className="text-current">{formatMAD(remaining)}</strong>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors border ${
            isDark
              ? 'border-white/[0.1] text-slate-300 hover:bg-white/[0.06]'
              : 'border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="px-4 py-2 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm shadow-sky-500/20 cursor-pointer disabled:opacity-60 transition-colors"
        >
          {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
          <span>Enregistrer les modifications</span>
        </button>
      </div>
    </div>
  );
}
