'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { useCart, calculatePromoDiscount, promoMissingAmount } from '@/context/CartContext';
import { usePathname } from 'next/navigation';
import { formatMAD } from '@/lib/products';
import { getTrueProductCapacity, getPerfumeConcentration } from '@/lib/perfumeCapacity';
import {
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronDown,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Tag,
  CheckCircle2,
  XCircle,
  Lock,
  ChevronRight,
  PackageCheck,
  MessageCircle,
  Check,
} from 'lucide-react';
import FreeGiftSelector from '@/components/FreeGiftSelector';
import { useAuth } from '@/context/AuthContext';
import PromoAuthModal from '@/components/PromoAuthModal';


/* ============================================================
   CART PAGE — Refined Luxury Typography & Mobile-First Hierarchy
   ============================================================ */

function CartFlaconImage({ src, alt }: { src?: string; alt: string }) {
  const fallbackImg = '/images/flacon_dior_homme_intense.png';
  const initial = src && src.trim() !== '' && !src.includes('placeholder') ? src : fallbackImg;
  const [imgSrc, setImgSrc] = useState(initial);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (src && src.trim() !== '' && !src.includes('placeholder')) {
      setImgSrc(src);
      setHasError(false);
    } else {
      setImgSrc(fallbackImg);
    }
  }, [src]);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <Image
        src={hasError ? fallbackImg : imgSrc}
        alt={alt}
        fill
        sizes="(max-width: 640px) 84px, 110px"
        onError={() => {
          setHasError(true);
          setImgSrc(fallbackImg);
        }}
        className="object-contain scale-120 group-hover:scale-125 transition-transform duration-300 mix-blend-multiply"
      />
    </div>
  );
}

export default function CartPage() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    getSubtotal,
    shippingFee,
    freeShippingThreshold,
    promoCancelsFreeShipping,
    appliedPromo,
    heldPromo,
    heldPromoReason,
    isEventPromoProduct,
    applyPromo,
    removePromo,
    appliedDeal,
    dealDiscount,
  } = useCart();
  const { customer } = useAuth();
  const pathname = usePathname();
  const locale = pathname?.split('/')[1] || 'fr';
  const subtotal = getSubtotal();
  const shipping = shippingFee || 0;
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Promo Code State
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingPromoCode, setPendingPromoCode] = useState('');

  // Calculate discount
  const promoDiscount = calculatePromoDiscount(cart, appliedPromo);
  const totalDiscount = appliedPromo ? promoDiscount : dealDiscount;
  const total = Math.max(0, subtotal - totalDiscount) + shipping;

  // Free shipping progress calculations (threshold comes from the live campaign config)
  const FREE_SHIPPING_THRESHOLD = freeShippingThreshold;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const isFreeShippingUnlocked = cart.length > 0 && shipping === 0;

  const handleApplyPromo = async (codeToOverride?: string) => {
    const code = (typeof codeToOverride === 'string' ? codeToOverride : promoInput)
      .trim()
      .toUpperCase();
    if (!code) return;

    if (!customer) {
      setPendingPromoCode(code);
      setShowAuthModal(true);
      return;
    }

    setIsApplyingPromo(true);
    setPromoError('');
    setPromoSuccess('');

    try {
      const res = await fetch('/api/checkout/validate-promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          items: cart,
          subtotal,
        }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        applyPromo({
          code: data.code,
          type: data.type,
          value: data.value,
          applicableScope: data.applicableScope,
          categories: data.categories,
          productIds: data.productIds,
          minOrderAmount: data.minOrderAmount,
          minQuantity: data.minQuantity || 0,
          description: data.description,
          maxDiscount: data.maxDiscount ?? null,
          keepsFreeShipping: Boolean(data.keepsFreeShipping),
        });
        const scopeNotice =
          data.applicableScope === 'SPECIFIC_PRODUCTS'
            ? ' (sur parfums sélectionnés)'
            : data.applicableScope === 'CATEGORIES'
            ? ' (sur catégories ciblées)'
            : '';
        setPromoSuccess(`Code ${data.code} appliqué avec succès${scopeNotice} !`);
        setPromoInput('');
        setPendingPromoCode('');
      } else if (data.requiresAccount) {
        setPendingPromoCode(code);
        setShowAuthModal(true);
      } else {
        setPromoError(data.error || 'Code promo invalide');
        removePromo();
      }
    } catch {
      setPromoError('Erreur de validation du code promo');
      removePromo();
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    removePromo();
    setPromoSuccess('');
    setPromoError('');
  };

  return (
    <div className="bg-[#fafaf7] text-[#111827] min-h-screen overflow-x-hidden selection:bg-[#0ea5e9] selection:text-white">
      <Header />

      <main className="pt-20 sm:pt-28 lg:pt-32 pb-32 lg:pb-24">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* HEADER & CHECKOUT TUNNEL */}
          <div className="mb-5 sm:mb-8 lg:mb-10">
            <div className="mb-3 sm:mb-4">
              <Link
                href={`/${locale}/shop`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#111827] text-[#111827] hover:text-white border border-[#E5E0D6] hover:border-[#111827] text-[12px] font-semibold shadow-2xs transition-all active:scale-95"
              >
                <ChevronLeft size={14} strokeWidth={2.2} className="rtl:rotate-180 shrink-0" />
                <span>
                  {locale === 'ar'
                    ? 'العودة إلى المتجر'
                    : locale === 'en'
                    ? 'Back to Shop'
                    : 'Retour à la boutique'}
                </span>
              </Link>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-6 border-b border-[#E5E0D6] pb-4 sm:pb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200/80 text-[#0284c7] text-[10.5px] font-bold uppercase tracking-[0.08em] mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]" />
                  <span>Atelier NAY · Panier Officiel</span>
                </div>
                <h1 className="heading-font text-[26px] sm:text-[36px] lg:text-[44px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[#111827]">
                  {cart.length === 0
                    ? 'Votre sélection est vide'
                    : `Mon Panier (${totalItemsCount})`}
                </h1>
              </div>

              {/* Clean Single-Row 3-Step Stepper */}
              <nav
                aria-label="Étapes de commande"
                className="flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-[12px] font-semibold overflow-x-auto no-scrollbar py-0.5"
              >
                <div className="inline-flex items-center gap-1.5 text-[#0284c7] shrink-0 whitespace-nowrap">
                  <span className="w-5 h-5 rounded-full bg-[#0ea5e9] text-white flex items-center justify-center text-[10px] font-bold">
                    1
                  </span>
                  <span className="font-bold">Panier</span>
                </div>
                <ChevronRight size={13} className="text-slate-300 shrink-0 rtl:rotate-180" />
                <div className="inline-flex items-center gap-1.5 text-slate-400 shrink-0 whitespace-nowrap">
                  <span className="w-5 h-5 rounded-full bg-[#EAE6DC] text-slate-500 flex items-center justify-center text-[10px] font-bold">
                    2
                  </span>
                  <span>Livraison</span>
                </div>
                <ChevronRight size={13} className="text-slate-300 shrink-0 rtl:rotate-180" />
                <div className="inline-flex items-center gap-1.5 text-slate-400 shrink-0 whitespace-nowrap">
                  <span className="w-5 h-5 rounded-full bg-[#EAE6DC] text-slate-500 flex items-center justify-center text-[10px] font-bold">
                    3
                  </span>
                  <span>Paiement COD</span>
                </div>
              </nav>
            </div>

            {/* FREE SHIPPING PROGRESS BAR */}
            {cart.length > 0 && (
              <div className="mt-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#E5E0D6] shadow-2xs">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 min-w-0 text-[12.5px] sm:text-[13px] leading-snug">
                    {promoCancelsFreeShipping && !isFreeShippingUnlocked ? (
                      <>
                        <Truck size={15} className="text-slate-500 shrink-0" />
                        <span className="text-slate-700 font-medium">
                          Code promo appliqué : la livraison offerte dès {FREE_SHIPPING_THRESHOLD} MAD ne s’ajoute pas à votre code.
                        </span>
                      </>
                    ) : isFreeShippingUnlocked ? (
                      <>
                        <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                          <Check size={12} strokeWidth={3} />
                        </span>
                        <span className="text-emerald-700 font-semibold truncate">
                          <span className="sm:hidden">Livraison gratuite débloquée</span>
                          <span className="hidden sm:inline">
                            Livraison gratuite offerte partout au Maroc
                          </span>
                        </span>
                      </>
                    ) : (
                      <>
                        <Truck size={15} className="text-[#0ea5e9] shrink-0" />
                        <span className="text-slate-700 font-medium">
                          Ajoutez{' '}
                          <strong className="text-[#0284c7] font-bold tabular-nums">
                            {formatMAD(remainingForFreeShipping)}
                          </strong>{' '}
                          pour la livraison offerte
                        </span>
                      </>
                    )}
                  </div>

                  {promoCancelsFreeShipping && !isFreeShippingUnlocked ? (
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0 tabular-nums whitespace-nowrap">
                      +{formatMAD(shipping)}
                    </span>
                  ) : isFreeShippingUnlocked ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold uppercase tracking-wider shrink-0 whitespace-nowrap">
                      Offerte
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0 tabular-nums whitespace-nowrap">
                      {Math.round(subtotal)} / {FREE_SHIPPING_THRESHOLD} MAD
                    </span>
                  )}
                </div>

                <div className={`w-full h-1.5 bg-[#EFECE4] rounded-full overflow-hidden ${promoCancelsFreeShipping && !isFreeShippingUnlocked ? 'hidden' : ''}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      isFreeShippingUnlocked
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        : 'bg-gradient-to-r from-[#38bdf8] to-[#0284c7]'
                    }`}
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {cart.length === 0 ? (
            /* ===== EMPTY CART STATE ===== */
            <div className="max-w-md mx-auto text-center py-14 sm:py-20 bg-white border border-[#E5E0D6] rounded-3xl px-6 sm:px-8 shadow-2xs">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#fafaf7] border border-[#E5E0D6] flex items-center justify-center mb-5 text-slate-400">
                <ShoppingBag size={28} strokeWidth={1.6} />
              </div>
              <h2 className="heading-font text-[22px] font-extrabold text-[#111827] tracking-[-0.02em] mb-2">
                Votre panier est actuellement vide
              </h2>
              <p className="text-[13.5px] text-slate-500 mb-7 leading-relaxed">
                Découvrez nos testeurs authentiques de grandes maisons et nos parfums de niche scellés à prix d&apos;exception.
              </p>
              <Link
                href={`/${locale}/shop`}
                className="inline-flex items-center justify-center gap-2 px-7 h-12 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[13.5px] font-bold rounded-xl shadow-lg shadow-sky-500/20 transition active:scale-95 whitespace-nowrap"
              >
                <span>Explorer la boutique</span>
                <ArrowRight size={15} className="rtl:rotate-180" />
              </Link>
            </div>
          ) : (
            /* ===== MAIN CART GRID ===== */
            <div className="grid lg:grid-cols-[1fr_410px] gap-5 lg:gap-10 items-start">
              {/* LEFT COLUMN: PRODUCT SELECTION + COMPACT MOBILE EXPRESS CARD */}
              <div className="space-y-4 min-w-0">
                <div className="bg-white border border-[#E5E0D6] rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xs divide-y divide-[#F0ECE3]">
                  {cart.map((item) => {
                    const trueCapacity = getTrueProductCapacity(
                      item.name,
                      item.slug,
                      item.size
                    ).toUpperCase();
                    const concentration = getPerfumeConcentration(item.name);

                    return (
                      <div
                        key={`${item.id}-${item.size}`}
                        className="py-4 sm:py-5 first:pt-0 last:pb-0 flex items-start gap-3.5 sm:gap-5 group/item"
                      >
                        {/* Flacon Thumbnail */}
                        <Link
                          href={`/${locale}/product/${item.slug}`}
                          className="w-[82px] h-[98px] sm:w-[100px] sm:h-[116px] rounded-xl sm:rounded-2xl bg-[#F9F8F4] border border-[#ECE8DF] relative overflow-hidden shrink-0 group flex items-center justify-center p-1.5 hover:border-[#0ea5e9]/50 transition-colors"
                        >
                          <CartFlaconImage src={item.image} alt={item.name} />
                        </Link>

                        {/* Item Details */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          {/* Row 1: Title & Remove */}
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/${locale}/product/${item.slug}`}
                              className="heading-font text-[14.5px] sm:text-[16.5px] font-bold text-[#111827] hover:text-[#0ea5e9] transition-colors line-clamp-2 leading-[1.3] tracking-[-0.015em]"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id, item.size)}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0 -mr-1.5 -mt-1"
                              title="Supprimer cet article"
                              aria-label="Supprimer cet article"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          {/* Row 2: Capacity & Concentration */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10.5px] font-bold tracking-[0.06em] uppercase text-[#0284c7] bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200/80 whitespace-nowrap">
                              {trueCapacity}
                            </span>
                            <span className="text-[12px] text-slate-500 font-medium whitespace-nowrap">
                              {concentration}
                            </span>
                            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold ml-1 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>En stock à l&apos;Atelier</span>
                            </span>
                          </div>

                          {/* Row 3: Quantity Stepper & Line Total */}
                          <div className="pt-1 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center bg-[#F7F6F2] border border-[#E2DFD7] rounded-full p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.size, item.quantity - 1)
                                }
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-[#E2DFD7] hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-[#111827] transition active:scale-95 cursor-pointer"
                                aria-label="Diminuer la quantité"
                              >
                                <Minus size={12} strokeWidth={2.4} />
                              </button>
                              <span className="w-8 sm:w-9 text-center font-mono font-bold text-[13px] text-[#111827] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.size, item.quantity + 1)
                                }
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-[#E2DFD7] hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-[#111827] transition active:scale-95 cursor-pointer"
                                aria-label="Augmenter la quantité"
                              >
                                <Plus size={12} strokeWidth={2.4} />
                              </button>
                            </div>

                            <div className="text-right tabular-nums shrink-0">
                              <div className="heading-font text-[16px] sm:text-[18.5px] font-extrabold text-[#111827] tracking-[-0.02em] leading-tight whitespace-nowrap">
                                {formatMAD(item.price * item.quantity)}
                              </div>
                              <div className="text-[11px] text-slate-400 font-medium whitespace-nowrap">
                                {formatMAD(item.price)} / unité
                              </div>
                            </div>
                          </div>

                          {isEventPromoProduct(item.id) && (
                            <p className="text-[11px] font-semibold text-[#a50f2b]">Prix des Fêtes · non cumulable avec les codes promo</p>
                          )}
                          {/* Row 4: Clean Authenticity & Stock Footer (Zero awkward ellipsis) */}
                          <div className="pt-2 mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 border-t border-[#F3EFE6]">
                            <div className="inline-flex items-center gap-1.5 font-medium min-w-0">
                              <ShieldCheck size={13} className="text-[#0ea5e9] shrink-0" />
                              <span className="truncate">
                                <span className="sm:hidden">Original vérifié</span>
                                <span className="hidden sm:inline">
                                  Flacon &amp; bouchon d&apos;origine vérifiés
                                </span>
                              </span>
                            </div>
                            <span className="sm:hidden inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 shrink-0 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>En stock</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* MOBILE EXPRESS CONFIRMATION CARD — Balanced, Zero Wrapping */}
                <div className="lg:hidden bg-white border border-[#E5E0D6] rounded-2xl p-4 shadow-2xs space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-slate-500 block leading-none">
                        Total à la livraison
                      </span>
                      <div className="heading-font text-[24px] font-extrabold text-[#111827] tracking-[-0.025em] tabular-nums leading-none whitespace-nowrap">
                        {formatMAD(total)}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-[11.5px] font-semibold leading-none whitespace-nowrap ${
                          shipping === 0 ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        <Truck size={12} className="shrink-0" />
                        <span>
                          {shipping === 0
                            ? 'Livraison gratuite incluse'
                            : `+${formatMAD(shipping)} de livraison`}
                        </span>
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/90 text-emerald-700 text-[10.5px] font-bold shrink-0 whitespace-nowrap">
                      <Check size={11} strokeWidth={3} />
                      <span>0 MAD d&apos;avance</span>
                    </span>
                  </div>

                  {/* Single-Line Luxury Primary Button */}
                  <Link
                    href={`/${locale}/checkout`}
                    className="w-full h-12 px-4 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[14px] font-bold rounded-xl shadow-lg shadow-sky-500/20 active:scale-[0.99] flex items-center justify-center gap-2 transition whitespace-nowrap"
                  >
                    <Lock size={14} className="shrink-0 opacity-90" />
                    <span>Confirmer ma commande</span>
                    <ArrowRight size={15} className="shrink-0 rtl:rotate-180" />
                  </Link>

                  <div className="flex items-center justify-between gap-3 pt-0.5 text-[11.5px]">
                    <a
                      href="#cart-extras"
                      className="font-semibold text-[#0284c7] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Tag size={12} className="shrink-0" />
                      <span>Code promo &amp; avantages</span>
                      <ChevronDown size={12} className="shrink-0" />
                    </a>
                    <Link
                      href={`/${locale}/shop`}
                      className="font-semibold text-slate-500 hover:text-[#111827] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <ArrowLeft size={12} className="shrink-0 rtl:rotate-180" />
                      <span>Boutique</span>
                    </Link>
                  </div>
                </div>

                {/* Continue Shopping Link (Desktop) */}
                <div className="hidden lg:block pt-1">
                  <Link
                    href={`/${locale}/shop`}
                    className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-slate-500 hover:text-[#0ea5e9] transition group cursor-pointer"
                  >
                    <ArrowLeft
                      size={14}
                      className="group-hover:-translate-x-1 transition-transform rtl:rotate-180"
                    />
                    <span>Continuer mes achats</span>
                  </Link>
                </div>
              </div>

              {/* RIGHT COLUMN: ORDER SUMMARY */}
              <aside id="cart-extras" className="self-stretch min-w-0 scroll-mt-24">
                <div className="lg:sticky lg:top-28 bg-white border border-[#E5E0D6] rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xs space-y-5">
                  {/* Summary Header */}
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F0ECE3]">
                    <div className="min-w-0">
                      <h2 className="heading-font text-[19px] sm:text-[21px] font-extrabold text-[#111827] tracking-[-0.02em] leading-tight">
                        Récapitulatif
                      </h2>
                      <span className="text-[12px] text-slate-500 block mt-0.5 font-medium">
                        {totalItemsCount} article{totalItemsCount > 1 ? 's' : ''} sélectionné
                        {totalItemsCount > 1 ? 's' : ''}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold uppercase tracking-[0.06em] border border-emerald-200/90 shrink-0 whitespace-nowrap">
                      <ShieldCheck size={12} />
                      <span>100% Sécurisé</span>
                    </span>
                  </div>

                  {/* Free Gift Selector */}
                  {!appliedPromo && (
                    <div>
                      <FreeGiftSelector />
                    </div>
                  )}

                  {/* Promo Code Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                        Code promotionnel
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAuthModal(true)}
                        className="text-[11px] text-slate-600 hover:text-[#111827] font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline whitespace-nowrap"
                      >
                        <Lock size={10} />
                        <span>Réservé membres</span>
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="EX : NAY10"
                        className="flex-1 min-w-0 h-11 border border-[#E0DDD4] rounded-xl px-3.5 text-[13px] bg-white uppercase placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9] font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyPromo()}
                        disabled={isApplyingPromo || !promoInput.trim()}
                        className="h-11 bg-[#111827] hover:bg-black text-white px-4 rounded-xl text-[11.5px] font-bold uppercase tracking-wider transition disabled:opacity-45 shrink-0 cursor-pointer active:scale-95 whitespace-nowrap"
                      >
                        {isApplyingPromo ? '…' : 'Appliquer'}
                      </button>
                    </div>

                    {promoError && (
                      <div className="text-rose-600 text-[11.5px] font-medium flex items-center gap-1.5">
                        <XCircle size={13} className="shrink-0" />
                        <span>{promoError}</span>
                      </div>
                    )}
                    {promoSuccess && !appliedPromo && (
                      <div className="text-[#0284c7] text-[11.5px] font-medium flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="shrink-0" />
                        <span>{promoSuccess}</span>
                      </div>
                    )}
                    {appliedPromo && (
                      <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-xl">
                        <div className="flex items-center gap-1.5 text-emerald-700 text-[12px] font-bold min-w-0 truncate">
                          <Tag size={13} className="shrink-0" />
                          <span className="truncate">Code {appliedPromo.code} appliqué</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          className="text-[11.5px] text-emerald-700 underline hover:text-emerald-900 font-semibold cursor-pointer shrink-0"
                        >
                          Retirer
                        </button>
                      </div>
                    )}
                    {appliedPromo && promoMissingAmount(cart, appliedPromo) > 0 && (
                      <p className="mt-1.5 text-[11.5px] font-semibold text-[#b4152b]">
                        Ce code est valable dès {appliedPromo.minOrderAmount} MAD d’achat : ajoutez encore {promoMissingAmount(cart, appliedPromo)} MAD pour l’activer.
                      </p>
                    )}
                    {heldPromo && (
                      <div className="mt-2 rounded-xl border border-[#a50f2b]/20 bg-[#fff1f3] px-3.5 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[12px] font-bold text-[#a50f2b] min-w-0">
                            <Tag size={13} className="shrink-0" />
                            <span className="truncate">Code {heldPromo.code} en pause</span>
                          </span>
                          <button type="button" onClick={handleRemovePromo} className="text-[11.5px] font-semibold text-[#a50f2b] underline cursor-pointer shrink-0">
                            Retirer
                          </button>
                        </div>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600">{heldPromoReason}</p>
                      </div>
                    )}
                  </div>

                  {/* Financial Breakdown */}
                  <div className="pt-4 border-t border-[#F0ECE3] space-y-2.5 text-[13px]">
                    <div className="flex items-center justify-between gap-2 text-slate-600">
                      <span>Sous-total articles</span>
                      <span className="text-[#111827] font-semibold tabular-nums whitespace-nowrap">
                        {formatMAD(subtotal)}
                      </span>
                    </div>

                    {!appliedPromo && dealDiscount > 0 && appliedDeal && (
                      <div className="flex items-center justify-between gap-2 bg-[#F8FAFC] px-3 py-2 rounded-xl border border-sky-100 text-[12px] font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-[#0284c7] min-w-0 truncate">
                          <Tag size={13} className="text-[#0ea5e9] shrink-0" />
                          <span className="truncate">
                            {appliedDeal.badgeText || appliedDeal.title}
                          </span>
                        </span>
                        <span className="text-[#0284c7] tabular-nums whitespace-nowrap shrink-0">
                          -{formatMAD(dealDiscount)}
                        </span>
                      </div>
                    )}

                    {promoDiscount > 0 && (
                      <div className="flex items-center justify-between gap-2 text-emerald-700 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <Tag size={13} className="shrink-0" />
                          <span>Remise code promo</span>
                        </span>
                        <span className="tabular-nums whitespace-nowrap">
                          -{formatMAD(promoDiscount)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Truck size={14} className="text-[#0ea5e9] shrink-0" />
                        <span>Livraison Maroc</span>
                      </span>
                      <span
                        className={`tabular-nums whitespace-nowrap ${
                          shipping === 0
                            ? 'text-emerald-700 font-bold'
                            : 'text-[#111827] font-semibold'
                        }`}
                      >
                        {shipping === 0 ? 'Offerte (0 MAD)' : formatMAD(shipping)}
                      </span>
                    </div>
                  </div>

                  {/* Grand Total */}
                  <div className="pt-4 border-t border-[#E5E0D6] flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 block leading-none whitespace-nowrap">
                        Total à régler
                      </span>
                      <span className="text-[11px] sm:text-[12px] text-[#0284c7] font-semibold inline-flex items-center gap-1 mt-1.5 whitespace-nowrap">
                        <Check size={11} strokeWidth={3} className="shrink-0" />
                        <span>Espèces à la réception</span>
                      </span>
                    </div>
                    <span className="heading-font text-[22px] sm:text-[28px] font-extrabold text-[#111827] tracking-[-0.025em] tabular-nums leading-none whitespace-nowrap shrink-0">
                      {formatMAD(total)}
                    </span>
                  </div>

                  {/* Primary Checkout CTA (Guaranteed Single Line) */}
                  <Link
                    href={`/${locale}/checkout`}
                    className="w-full h-13 px-5 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[14.5px] font-bold rounded-2xl shadow-lg shadow-sky-500/25 active:scale-[0.99] flex items-center justify-center gap-2 transition border border-sky-400/25 cursor-pointer whitespace-nowrap"
                  >
                    <Lock size={15} className="shrink-0 opacity-90" />
                    <span>Passer ma commande</span>
                    <ArrowRight size={16} className="shrink-0 rtl:rotate-180" />
                  </Link>

                  {/* Guarantee Callout */}
                  <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-100 flex items-start gap-2.5 text-[12px] text-slate-700 leading-relaxed">
                    <ShieldCheck size={16} className="text-[#0ea5e9] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#111827]">0 MAD d&apos;avance</strong> · Inspectez et testez votre flacon devant le livreur avant de régler.
                    </span>
                  </div>

                  {/* Trust Reassurance List */}
                  <div className="pt-3.5 border-t border-[#F0ECE3] space-y-2.5 text-[12px] text-slate-600">
                    <div className="flex items-center gap-2.5">
                      <Truck size={15} className="text-[#0ea5e9] shrink-0" />
                      <span>Livraison express 24h / 48h partout au Maroc</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <PackageCheck size={15} className="text-[#0ea5e9] shrink-0" />
                      <span>Contrôle du flacon en main propre à la réception</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck size={15} className="text-[#0ea5e9] shrink-0" />
                      <span>Parfums &amp; testeurs certifiés authentiques</span>
                    </div>
                  </div>

                  {/* Direct WhatsApp Assistance */}
                  <div className="pt-3.5 border-t border-[#F0ECE3] text-center">
                    <a
                      href="https://wa.me/212663380011?text=Bonjour,%20j%27ai%20une%20question%20sur%20mon%20panier%20sur%20NAY%20Parfum"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-[12px] font-semibold text-slate-700 hover:text-[#0ea5e9] transition"
                    >
                      <MessageCircle size={15} className="text-[#0ea5e9] shrink-0" />
                      <span>
                        Besoin d&apos;aide ? WhatsApp :{' '}
                        <strong className="text-[#111827] tabular-nums">+212 663-380011</strong>
                      </span>
                    </a>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>

      <Footer />
      <CartDrawer />

      {/* STICKY MOBILE BOTTOM CHECKOUT BAR — Precision Zero-Wrap Hierarchy */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/96 backdrop-blur-xl border-t border-[#E5E0D6] shadow-[0_-8px_28px_rgba(15,23,42,0.08)] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] print:hidden">
          <div className="max-w-md mx-auto flex items-center justify-between gap-3">
            {/* Clean 3-Tier Stack — Never Wraps or Collides on 360px Screens */}
            <div className="min-w-0 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.07em] leading-none whitespace-nowrap">
                <span className="text-slate-500">Total</span>
                {shipping === 0 && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="text-emerald-700">Livraison offerte</span>
                  </>
                )}
              </div>

              <div className="heading-font text-[20px] font-extrabold text-[#111827] tracking-[-0.025em] tabular-nums leading-[1.2] mt-0.5 whitespace-nowrap">
                {formatMAD(total)}
              </div>

              <span className="text-[10.5px] font-medium text-slate-500 leading-none mt-0.5 whitespace-nowrap truncate">
                Paiement à la réception
              </span>
            </div>

            <Link
              href={`/${locale}/checkout`}
              className="h-12 px-5 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[13.5px] font-bold rounded-xl shadow-lg shadow-sky-500/25 active:scale-[0.98] inline-flex items-center justify-center gap-1.5 shrink-0 transition whitespace-nowrap"
            >
              <span>Commander</span>
              <ArrowRight size={15} className="shrink-0 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      )}

      {/* Obligatory Account Modal to Unlock Promo Code */}
      <PromoAuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        promoCode={pendingPromoCode || promoInput}
        onSuccess={() => {
          const target = pendingPromoCode || promoInput;
          if (target) {
            setTimeout(() => {
              handleApplyPromo(target);
            }, 100);
          }
        }}
      />
    </div>
  );
}
