'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  PhoneCall,
  PhoneOff,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';

export interface CallDeskOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  shippingCity?: string | null;
  shippingAddress?: string | null;
  total: number;
  paidAmount?: number | null;
  shippingCost?: number | null;
  status: string;
  items?: string;
  createdAt: string;
}

interface OrdersCallDeskViewProps {
  allOrders: CallDeskOrder[];
  queueOrders: CallDeskOrder[];
  nowMs: number;
  parseItems: (itemsStr?: string) => Array<{ name: string; quantity: number; price: number; size?: string }>;
  onStatusChange: (orderId: string, newStatus: string, options?: { customNote?: string }) => Promise<void> | void;
  onOpenOrderDossier: (order: CallDeskOrder) => void;
}

type DeskWaLang = 'darija' | 'fr' | 'ar';

const formatMAD = (amount: number) =>
  new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(amount);

const normalizePhoneKey = (phone?: string | null) => (phone || '').replace(/\D/g, '').slice(-9);

const formatAgeLabel = (createdAt: string, nowMs: number) => {
  const diffMs = Math.max(0, nowMs - new Date(createdAt).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} j`;
};

const buildCallDeskWaUrl = (
  lang: DeskWaLang,
  preset: 'CONFIRM' | 'UNREACHABLE' | 'ADVANCE',
  order: CallDeskOrder,
  itemsSummary: string
) => {
  const raw = (order.customerPhone || '').replace(/[^0-9]/g, '');
  const waPhone = raw.startsWith('0') ? `212${raw.slice(1)}` : raw;
  const total = Number(order.total) || 0;
  const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
  const remaining = Math.max(0, total - paid);
  const name = order.customerName || 'Client';
  const city = order.shippingCity || 'votre ville';

  let text = '';
  if (lang === 'darija') {
    if (preset === 'CONFIRM') {
      text = `Salam ${name}, m3ak Maison NAY Parfums b khossoss la commande #${order.orderNumber} (${itemsSummary}). Montant COD : ${remaining} MAD l ${city}. Wach nqadro n'confirméw l'envoi ?`;
    } else if (preset === 'ADVANCE') {
      text = `Salam ${name}, chokrane 3la la commande #${order.orderNumber}. Bach n'validéw l'envoi express l ${city}, khass ghir tassbiq 50 DH (CIH / Wafacash / CashPlus).`;
    } else {
      text = `Salam ${name}, tasselna bik 3la wad la commande NAY Parfums #${order.orderNumber} o ma lqinach jawab. Afak jawbna hna bach n'akdo lik l'envoi.`;
    }
  } else if (lang === 'ar') {
    if (preset === 'CONFIRM') {
      text = `السلام عليكم ${name}، معكم دار NAY Parfums بخصوص طلبكم رقم #${order.orderNumber} (${itemsSummary}). المبلغ عند الاستلام لمدينة ${city} هو ${remaining} درهم. هل يمكننا تأكيد الشحن؟`;
    } else if (preset === 'ADVANCE') {
      text = `السلام عليكم ${name}، لتأكيد الشحن السريع للطلب #${order.orderNumber} نحو ${city}، المرجو إرسال تسبيق رمزي بقيمة 50 درهم.`;
    } else {
      text = `السلام عليكم ${name}، حاولنا الاتصال بكم بخصوص طلب NAY Parfums #${order.orderNumber} دون رد. المرجو الرد هنا لتأكيد الطلب.`;
    }
  } else {
    if (preset === 'CONFIRM') {
      text = `Bonjour ${name}, Maison NAY Parfums au sujet de votre commande #${order.orderNumber} (${itemsSummary}). Montant à la livraison pour ${city} : ${remaining} MAD. Pouvez-vous nous confirmer votre disponibilité ?`;
    } else if (preset === 'ADVANCE') {
      text = `Bonjour ${name}, merci pour votre commande #${order.orderNumber}. Pour valider l'expédition prioritaire vers ${city}, un acompte de 50 MAD est souhaité (RIB CIH / Wafacash / CashPlus).`;
    } else {
      text = `Bonjour ${name}, nous avons tenté de vous joindre par téléphone pour votre commande NAY Parfums #${order.orderNumber}. Merci de nous répondre ici pour maintenir votre expédition.`;
    }
  }

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
};

export default function OrdersCallDeskView({
  allOrders,
  queueOrders,
  nowMs,
  parseItems,
  onStatusChange,
  onOpenOrderDossier,
}: OrdersCallDeskViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [waLang, setWaLang] = useState<DeskWaLang>('darija');
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Oldest unconfirmed / pending orders first so SLA breaches are handled immediately
  const sortedQueue = useMemo(() => {
    return [...queueOrders].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [queueOrders]);

  const activeOrder = useMemo(() => {
    if (sortedQueue.length === 0) return null;
    const found = selectedId ? sortedQueue.find((o) => o.id === selectedId) : null;
    return found || sortedQueue[0];
  }, [sortedQueue, selectedId]);

  const customerHistory = useMemo(() => {
    if (!activeOrder) return { totalCount: 0, deliveredCount: 0, returnedCount: 0 };
    const key = normalizePhoneKey(activeOrder.customerPhone);
    if (!key || key.length < 7) return { totalCount: 1, deliveredCount: 0, returnedCount: 0 };
    const matches = allOrders.filter((o) => normalizePhoneKey(o.customerPhone) === key);
    return {
      totalCount: matches.length,
      deliveredCount: matches.filter((o) => o.status === 'delivered').length,
      returnedCount: matches.filter((o) => o.status === 'returned' || o.status === 'refused').length,
    };
  }, [activeOrder, allOrders]);

  const handleDisposition = async (newStatus: string, note: string) => {
    if (!activeOrder) return;
    setBusyAction(newStatus);
    try {
      const idx = sortedQueue.findIndex((o) => o.id === activeOrder.id);
      const nextOrder = sortedQueue[idx + 1] || sortedQueue[idx - 1] || null;
      await onStatusChange(activeOrder.id, newStatus, { customNote: note });
      if (nextOrder) {
        setSelectedId(nextOrder.id);
      }
    } finally {
      setBusyAction(null);
    }
  };

  if (sortedQueue.length === 0) {
    return (
      <div className="bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] p-12 text-center shadow-xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)]">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 size={22} />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          File de confirmation entièrement traitée
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          Toutes les commandes en attente et non confirmées ont été qualifiées. Passez en mode Registre pour suivre les expéditions.
        </p>
      </div>
    );
  }

  const parsedItems = activeOrder ? parseItems(activeOrder.items) : [];
  const itemsSummary = parsedItems.map((i) => `${i.quantity || 1}x ${i.name}`).join(', ') || 'Parfum NAY';
  const total = Number(activeOrder?.total) || 0;
  const paid = Math.min(total, Math.max(0, Number(activeOrder?.paidAmount) || 0));
  const remaining = Math.max(0, total - paid);
  const ageHours = activeOrder
    ? (nowMs - new Date(activeOrder.createdAt).getTime()) / (1000 * 60 * 60)
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: SLA Priority Queue */}
      <div className="lg:col-span-4 bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] shadow-xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-hidden flex flex-col max-h-[640px]">
        <div className="px-4 py-3 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070a11] flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              FILE D&apos;APPELS PRIORITAIRE
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
              {sortedQueue.length} commande{sortedQueue.length > 1 ? 's' : ''} à qualifier
            </div>
          </div>
          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/20">
            Plus anciennes d&apos;abord
          </span>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.05]">
          {sortedQueue.map((ord) => {
            const isSelected = activeOrder?.id === ord.id;
            const hrs = (nowMs - new Date(ord.createdAt).getTime()) / (1000 * 60 * 60);
            const isOverdue = hrs >= 12;
            return (
              <button
                key={ord.id}
                type="button"
                onClick={() => setSelectedId(ord.id)}
                className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-sky-500/10 dark:bg-sky-500/12 border-l-[3px] border-l-[#0ea5e9]'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.03] border-l-[3px] border-l-transparent'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11.5px] font-bold text-slate-900 dark:text-white tabular-nums">
                      #{ord.orderNumber}
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-md ${
                        ord.status === 'unconfirmed'
                          ? 'bg-orange-500/12 text-orange-600 dark:text-orange-400'
                          : 'bg-slate-200/70 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {ord.status === 'unconfirmed' ? 'Non confirmée' : 'En attente'}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                    {ord.customerName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {ord.shippingCity || 'Casablanca'} · {formatMAD(Number(ord.total) || 0)}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                      isOverdue
                        ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Clock size={10} />
                    {formatAgeLabel(ord.createdAt, nowMs)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Focused Active Call Console */}
      {activeOrder && (
        <div className="lg:col-span-8 bg-white dark:bg-[#0b0f18] rounded-2xl border border-slate-200/85 dark:border-white/[0.08] shadow-xs dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 sm:p-6 flex flex-col justify-between gap-5">
          {/* Top identity & telephone bar */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                  #{activeOrder.orderNumber}
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold ${
                    ageHours >= 12 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Clock size={12} />
                  Reçue il y a {formatAgeLabel(activeOrder.createdAt, nowMs)}
                </span>
                {customerHistory.totalCount > 1 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    <UserCheck size={11} />
                    Client fidèle ({customerHistory.totalCount} cmd · {customerHistory.deliveredCount} livrées)
                  </span>
                )}
                {customerHistory.returnedCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                    {customerHistory.returnedCount} retour(s) passé(s) — Demander acompte
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-950 dark:text-white tracking-tight mt-1.5">
                {activeOrder.customerName}
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-1">
                <MapPin size={13} className="text-[#0ea5e9] shrink-0" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {activeOrder.shippingCity || 'Casablanca'}
                </span>
                {activeOrder.shippingAddress && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="truncate max-w-md">{activeOrder.shippingAddress}</span>
                  </>
                )}
              </div>
            </div>

            {/* Direct Call Pill */}
            <div className="flex items-center gap-2 shrink-0">
              {activeOrder.customerPhone && (
                <>
                  <a
                    href={`tel:${activeOrder.customerPhone}`}
                    className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold tabular-nums hover:opacity-90 transition-opacity"
                  >
                    <PhoneCall size={14} />
                    <span>{activeOrder.customerPhone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(activeOrder.customerPhone || '');
                      setCopiedPhone(true);
                      setTimeout(() => setCopiedPhone(false), 1800);
                    }}
                    className="h-10 w-10 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#111726] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    title="Copier le numéro"
                  >
                    {copiedPhone ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Middle Grid: Order Contents + COD Breakdown + Trilingual WhatsApp */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cart Items & COD */}
            <div className="rounded-xl p-4 bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Package size={12} className="text-[#0ea5e9]" />
                  Contenu à confirmer
                </span>
                <span className="font-mono text-xs font-extrabold text-slate-950 dark:text-white tabular-nums">
                  COD : {formatMAD(remaining)}
                </span>
              </div>

              <div className="space-y-1.5">
                {parsedItems.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#0e1420] border border-slate-200/60 dark:border-white/[0.06]"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-2">
                      <span className="font-mono text-[#0284c7] dark:text-[#38bdf8] mr-1.5">{item.quantity || 1}×</span>
                      {item.name}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                      {formatMAD((Number(item.price) || 0) * (Number(item.quantity) || 1))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Total : <strong className="text-slate-900 dark:text-white font-mono">{formatMAD(total)}</strong>
                </span>
                {paid > 0 ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <ShieldCheck size={12} />
                    Acompte {formatMAD(paid)} reçu
                  </span>
                ) : (
                  <span>Paiement intégral à la livraison</span>
                )}
              </div>
            </div>

            {/* Trilingual WhatsApp Quick Scripts */}
            <div className="rounded-xl p-4 bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <MessageCircle size={12} className="text-emerald-500" />
                  Relance WhatsApp Rapide
                </span>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white dark:bg-[#0e1420] border border-slate-200/80 dark:border-white/[0.08] text-[10px] font-bold">
                  {([
                    { id: 'darija', label: 'Darija' },
                    { id: 'fr', label: 'FR' },
                    { id: 'ar', label: 'AR' },
                  ] as const).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setWaLang(l.id)}
                      className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                        waLang === l.id
                          ? 'bg-[#0ea5e9] text-white'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <a
                  href={buildCallDeskWaUrl(waLang, 'CONFIRM', activeOrder, itemsSummary)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/18 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between transition-colors"
                >
                  <span>Envoyer confirmation WhatsApp</span>
                  <MessageCircle size={13} />
                </a>
                <a
                  href={buildCallDeskWaUrl(waLang, 'UNREACHABLE', activeOrder, itemsSummary)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-[#0e1420] hover:border-indigo-500/40 border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-between transition-colors"
                >
                  <span>Message client injoignable</span>
                  <Phone size={13} className="text-indigo-500" />
                </a>
                <a
                  href={buildCallDeskWaUrl(waLang, 'ADVANCE', activeOrder, itemsSummary)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-[#0e1420] hover:border-[#0ea5e9]/40 border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-between transition-colors"
                >
                  <span>Demander acompte 50 DH (anti-retour)</span>
                  <ShieldCheck size={13} className="text-[#0ea5e9]" />
                </a>
              </div>
            </div>
          </div>

          {/* Bottom 1-Click Call Disposition Controls */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  handleDisposition('processing', 'Confirmée par téléphone depuis le Poste d’Appel')
                }
                className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 size={14} />
                <span>Confirmer → Préparation</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  handleDisposition('unconfirmed', 'Tentative d’appel sans réponse — à relancer')
                }
                className="h-10 inline-flex items-center gap-2 px-3.5 rounded-xl bg-orange-500/12 hover:bg-orange-500/20 border border-orange-500/30 text-orange-700 dark:text-orange-300 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <PhoneOff size={14} />
                <span>Injoignable (Relancer)</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  handleDisposition('refused', 'Annulée par le client lors de l’appel de confirmation')
                }
                className="h-10 inline-flex items-center gap-2 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/18 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <XCircle size={14} />
                <span>Annuler / Refusée</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenOrderDossier(activeOrder)}
              className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#111726] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0ea5e9]/40 transition-colors cursor-pointer"
            >
              <span>Ouvrir dossier complet</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
