'use client';

import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileSpreadsheet,
  MapPin,
  Package,
  Printer,
  Truck,
  X,
} from 'lucide-react';

export interface PickListOrderItem {
  name: string;
  quantity: number;
  price: number;
  size?: string;
  sku?: string;
}

export interface PickListOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string | null;
  shippingCity?: string | null;
  shippingAddress?: string | null;
  total: number;
  paidAmount?: number | null;
  status: string;
  carrier?: string | null;
  items?: string;
  createdAt: string;
}

interface OrdersPickListModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PickListOrderRecord[];
  selectedOrderIds: string[];
  parseItems: (itemsStr?: string) => PickListOrderItem[];
  onBatchMarkShipped: (ids: string[]) => Promise<void>;
  isProcessingBatch: boolean;
}

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(amount);

export default function OrdersPickListModal({
  isOpen,
  onClose,
  orders,
  selectedOrderIds,
  parseItems,
  onBatchMarkShipped,
  isProcessingBatch,
}: OrdersPickListModalProps) {
  const [activeTab, setActiveTab] = useState<'PICKLIST' | 'MANIFEST'>('PICKLIST');
  const [scope, setScope] = useState<'PROCESSING' | 'SELECTED' | 'TO_CONFIRM'>(
    selectedOrderIds.length > 0 ? 'SELECTED' : 'PROCESSING'
  );
  const [checkedSkus, setCheckedSkus] = useState<Record<string, boolean>>({});
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);

  const scopedOrders = useMemo(() => {
    if (scope === 'SELECTED' && selectedOrderIds.length > 0) {
      return orders.filter((o) => selectedOrderIds.includes(o.id));
    }
    if (scope === 'TO_CONFIRM') {
      return orders.filter((o) => o.status === 'pending' || o.status === 'unconfirmed');
    }
    return orders.filter((o) => o.status === 'processing' || o.status === 'confirmed');
  }, [orders, scope, selectedOrderIds]);

  const aggregatedItems = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        size: string;
        sku: string;
        totalQty: number;
        orderRefs: string[];
      }
    >();

    scopedOrders.forEach((order) => {
      const parsed = parseItems(order.items);
      parsed.forEach((item) => {
        const cleanName = (item.name || 'Parfum NAY').trim();
        const cleanSize = (item.size || '').trim();
        const key = `${cleanName.toLowerCase()}__${cleanSize.toLowerCase()}`;
        const existing = map.get(key);
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (existing) {
          existing.totalQty += qty;
          if (!existing.orderRefs.includes(order.orderNumber)) {
            existing.orderRefs.push(order.orderNumber);
          }
        } else {
          map.set(key, {
            key,
            name: cleanName,
            size: cleanSize,
            sku: item.sku || '',
            totalQty: qty,
            orderRefs: [order.orderNumber],
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => b.totalQty - a.totalQty || a.name.localeCompare(b.name));
  }, [scopedOrders, parseItems]);

  const summaryStats = useMemo(() => {
    const totalBottles = aggregatedItems.reduce((sum, item) => sum + item.totalQty, 0);
    const totalCod = scopedOrders.reduce((sum, o) => {
      const total = Number(o.total) || 0;
      const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
      return sum + Math.max(0, total - paid);
    }, 0);
    const pickedCount = aggregatedItems.filter((item) => checkedSkus[item.key]).length;
    return { totalBottles, totalCod, pickedCount };
  }, [aggregatedItems, scopedOrders, checkedSkus]);

  const toggleChecked = (key: string) => {
    setCheckedSkus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyAtelierList = () => {
    if (aggregatedItems.length === 0) return;
    const today = new Date().toLocaleDateString('fr-MA', { day: '2-digit', month: 'short', year: 'numeric' });
    const lines = [
      `MAISON NAY — BORDEREAU ATELIER (${today})`,
      `${scopedOrders.length} colis | ${summaryStats.totalBottles} flacons | COD total: ${formatMAD(summaryStats.totalCod)}`,
      '----------------------------------------',
      ...aggregatedItems.map(
        (item) => `[ ] ${item.totalQty}x ${item.name}${item.size ? ` (${item.size})` : ''} — Cmd: ${item.orderRefs.map((r) => `#${r}`).join(', ')}`
      ),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 2400);
  };

  const handleExportCarrierCSV = () => {
    if (scopedOrders.length === 0) return;
    const headers = [
      'Destinataire',
      'Telephone',
      'Ville',
      'Adresse',
      'Reference',
      'Contenu Colis',
      'Montant COD (MAD)',
      'Fragile',
      'Ouvrir Colis',
    ];
    const rows = scopedOrders.map((o) => {
      const parsed = parseItems(o.items);
      const itemsStr = parsed.map((i) => `${i.quantity || 1}x ${i.name}${i.size ? ` ${i.size}` : ''}`).join(' + ');
      const total = Number(o.total) || 0;
      const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
      const cod = Math.max(0, total - paid);
      return [
        `"${(o.customerName || '').replace(/"/g, '""')}"`,
        `"${o.customerPhone || ''}"`,
        `"${(o.shippingCity || 'Casablanca').replace(/"/g, '""')}"`,
        `"${(o.shippingAddress || '').replace(/"/g, '""')}"`,
        `"${o.orderNumber}"`,
        `"${itemsStr.replace(/"/g, '""')}"`,
        cod,
        '"OUI"',
        '"NON"',
      ].join(';');
    });

    const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `Manifeste_Transporteur_NAY_${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintSheet = () => {
    if (scopedOrders.length === 0) return;
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;
    const today = new Date().toLocaleDateString('fr-MA', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const pickRows = aggregatedItems
      .map(
        (item) => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:700;">${item.totalQty}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">${item.name}${item.size ? ` <span style="color:#64748b;font-weight:400;">(${item.size})</span>` : ''}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:11px;color:#475569;">${item.orderRefs.map((r) => `#${r}`).join(', ')}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;"><span style="display:inline-block;width:14px;height:14px;border:1.5px solid #94a3b8;border-radius:3px;"></span></td>
          </tr>
        `
      )
      .join('');

    const parcelRows = scopedOrders
      .map((o) => {
        const parsed = parseItems(o.items);
        const itemsStr = parsed.map((i) => `${i.quantity || 1}x ${i.name}`).join(', ');
        const total = Number(o.total) || 0;
        const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
        const cod = Math.max(0, total - paid);
        return `
          <tr>
            <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;">#${o.orderNumber}</td>
            <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;"><strong>${o.customerName}</strong><br/><span style="color:#64748b;font-size:11px;">${o.customerPhone || ''}</span></td>
            <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;">${o.shippingCity || 'Casablanca'}</td>
            <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;">${itemsStr}</td>
            <td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;text-align:right;">${cod} MAD</td>
          </tr>
        `;
      })
      .join('');

    win.document.write(`
      <!doctype html>
      <html lang="fr">
        <head>
          <meta charset="utf-8" />
          <title>Bordereau Atelier — Maison NAY</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; margin: 28px; }
            h1 { font-size: 20px; margin: 0 0 4px 0; }
            h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; margin: 22px 0 8px 0; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th { text-align: left; padding: 8px 10px; background: #f8fafc; border-bottom: 2px solid #cbd5e1; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; }
            .meta { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
          </style>
        </head>
        <body>
          <div class="meta">
            <div>
              <h1>MAISON NAY PARFUMS — Bordereau de Préparation</h1>
              <div style="font-size:12px;color:#475569;">Édité le ${today}</div>
            </div>
            <div style="text-align:right;font-size:12px;">
              <div><strong>${scopedOrders.length}</strong> colis · <strong>${summaryStats.totalBottles}</strong> flacons</div>
              <div>Total COD à encaisser : <strong>${formatMAD(summaryStats.totalCod)}</strong></div>
            </div>
          </div>

          <h2>1. Prélèvement Flacons (Pick List)</h2>
          <table>
            <thead>
              <tr>
                <th style="width:60px;text-align:center;">Qté</th>
                <th>Parfum / Référence</th>
                <th>Commandes associées</th>
                <th style="width:55px;text-align:center;">OK</th>
              </tr>
            </thead>
            <tbody>${pickRows}</tbody>
          </table>

          <h2>2. Bordereau de Remise Transporteur</h2>
          <table>
            <thead>
              <tr>
                <th>Réf.</th>
                <th>Client &amp; Tél</th>
                <th>Ville</th>
                <th>Contenu</th>
                <th style="text-align:right;">COD</th>
              </tr>
            </thead>
            <tbody>${parcelRows}</tbody>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-4xl max-h-[88vh] flex flex-col bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/90 dark:border-white/[0.08] shadow-2xl dark:shadow-[0_28px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.05)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#070a11]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                  <ClipboardList size={18} />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                    ATELIER &amp; EXPÉDITION
                  </div>
                  <h2 className="text-base font-bold text-slate-950 dark:text-white tracking-tight">
                    Bordereau de Préparation &amp; Manifeste Transporteur
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="self-end sm:self-auto p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scope & Tabs Bar */}
            <div className="px-5 py-3 border-b border-slate-200/80 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('PICKLIST')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'PICKLIST'
                      ? 'bg-white dark:bg-[#131b2c] text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Package size={13} className="text-[#0ea5e9]" />
                  <span>Prélèvement Flacons ({aggregatedItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('MANIFEST')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'MANIFEST'
                      ? 'bg-white dark:bg-[#131b2c] text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Truck size={13} className="text-indigo-500" />
                  <span>Manifeste Colis ({scopedOrders.length})</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Périmètre :</span>
                {[
                  { id: 'PROCESSING' as const, label: 'En prépa' },
                  { id: 'TO_CONFIRM' as const, label: 'Non confirmées' },
                  ...(selectedOrderIds.length > 0
                    ? [{ id: 'SELECTED' as const, label: `Sélection (${selectedOrderIds.length})` }]
                    : []),
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold border transition-all cursor-pointer ${
                      scope === opt.id
                        ? 'bg-sky-500/12 border-[#0ea5e9]/40 text-[#0284c7] dark:text-[#38bdf8]'
                        : 'bg-white dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary Strip */}
            <div className="px-5 py-2.5 bg-slate-50/60 dark:bg-[#070a11]/80 border-b border-slate-200/70 dark:border-white/[0.06] grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Colis dans le lot
                </div>
                <div className="font-bold text-slate-950 dark:text-white text-sm mt-0.5 tabular-nums">
                  {scopedOrders.length} colis
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Flacons à préparer
                </div>
                <div className="font-bold text-[#0284c7] dark:text-[#38bdf8] text-sm mt-0.5 tabular-nums">
                  {summaryStats.totalBottles} unités{' '}
                  <span className="text-[11px] text-slate-400 font-normal">
                    ({summaryStats.pickedCount}/{aggregatedItems.length} cochés)
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Total COD à encaisser
                </div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5 tabular-nums">
                  {formatMAD(summaryStats.totalCod)}
                </div>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {scopedOrders.length === 0 ? (
                <div className="py-12 text-center space-y-1.5">
                  <Package size={24} className="mx-auto text-slate-400 dark:text-slate-600" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Aucun colis dans ce périmètre
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Confirmez d&apos;abord une commande ou changez le filtre de périmètre ci-dessus.
                  </p>
                </div>
              ) : activeTab === 'PICKLIST' ? (
                <div className="space-y-2">
                  {aggregatedItems.map((item) => {
                    const isChecked = !!checkedSkus[item.key];
                    return (
                      <div
                        key={item.key}
                        onClick={() => toggleChecked(item.key)}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-emerald-500/8 border-emerald-500/25 opacity-70'
                            : 'bg-white dark:bg-[#0e1420] border-slate-200/80 dark:border-white/[0.07] hover:border-[#0ea5e9]/40'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : 'border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-white/[0.03]'
                            }`}
                          >
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </span>
                          <span className="inline-flex items-center justify-center min-w-[34px] h-7 px-2 rounded-lg bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/25 font-mono text-xs font-extrabold tabular-nums">
                            {item.totalQty}×
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-bold truncate ${
                                isChecked
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {item.name}
                              {item.size ? (
                                <span className="ml-1.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                  · {item.size}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              Commandes : {item.orderRefs.map((ref) => `#${ref}`).join(', ')}
                            </div>
                          </div>
                        </div>

                        <span className="text-[10.5px] font-mono text-slate-400 shrink-0">
                          {item.orderRefs.length} colis
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 dark:bg-[#070a11] text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-white/[0.08]">
                      <tr>
                        <th className="py-2.5 px-3">Réf.</th>
                        <th className="py-2.5 px-3">Destinataire</th>
                        <th className="py-2.5 px-3">Ville</th>
                        <th className="py-2.5 px-3">Contenu</th>
                        <th className="py-2.5 px-3 text-right">COD Restant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                      {scopedOrders.map((o) => {
                        const parsed = parseItems(o.items);
                        const itemsText = parsed.map((i) => `${i.quantity || 1}x ${i.name}`).join(', ');
                        const total = Number(o.total) || 0;
                        const paid = Math.min(total, Math.max(0, Number(o.paidAmount) || 0));
                        const cod = Math.max(0, total - paid);
                        return (
                          <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              #{o.orderNumber}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-900 dark:text-white">{o.customerName}</div>
                              <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
                                {o.customerPhone || '—'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                                <MapPin size={11} className="text-[#0ea5e9]" />
                                {o.shippingCity || 'Casablanca'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300 max-w-[220px] truncate">
                              {itemsText}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                              {formatMAD(cod)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer Action Bar */}
            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070a11] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyAtelierList}
                  disabled={scopedOrders.length === 0}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-white dark:bg-[#111726] border border-slate-200/90 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0ea5e9]/40 transition-all cursor-pointer disabled:opacity-40"
                >
                  {copiedWhatsapp ? (
                    <>
                      <CheckCircle2 size={13} className="text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copié pour l&apos;atelier</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} className="text-slate-400" />
                      <span>Copier liste atelier</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePrintSheet}
                  disabled={scopedOrders.length === 0}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-white dark:bg-[#111726] border border-slate-200/90 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0ea5e9]/40 transition-all cursor-pointer disabled:opacity-40"
                >
                  <Printer size={13} className="text-slate-400" />
                  <span>Imprimer bordereau</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCarrierCSV}
                  disabled={scopedOrders.length === 0}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-white dark:bg-[#111726] border border-slate-200/90 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 transition-all cursor-pointer disabled:opacity-40"
                >
                  <FileSpreadsheet size={13} className="text-emerald-500" />
                  <span>CSV Transporteur</span>
                </button>
              </div>

              {scope === 'PROCESSING' && scopedOrders.length > 0 && (
                <button
                  type="button"
                  disabled={isProcessingBatch}
                  onClick={async () => {
                    await onBatchMarkShipped(scopedOrders.map((o) => o.id));
                    onClose();
                  }}
                  className="h-9 inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <Truck size={13} />
                  <span>Remettre les {scopedOrders.length} colis au transporteur</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
