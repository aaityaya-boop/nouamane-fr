'use client';

/**
 * CartDrawer — Premium responsive sliding cart drawer.
 * Triggered by CustomEvent('openCart').
 * Provides instant feedback, item quantity adjustments, free shipping meter,
 * express checkout link, and a continue shopping action.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, Plus, Minus, Trash2, ArrowRight, ShieldCheck, ShoppingBag, Tag, Lock, Gift, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart, calculatePromoDiscount } from '@/context/CartContext';
import Image from 'next/image';
import { formatMAD } from '@/lib/products';
import { getTrueProductCapacity, getPerfumeConcentration } from '@/lib/perfumeCapacity';
import FreeGiftSelector from '@/components/FreeGiftSelector';
import { useDictionary } from '@/context/DictionaryContext';

export default function CartDrawer() {
  const dict = useDictionary();
  const [isOpen, setIsOpen] = useState(false);
  const {
    cart,
    removeFromCart,
    updateQuantity,
    getSubtotal,
    shippingFee,
    freeShippingThreshold,
    promoCancelsFreeShipping,
    campaign,
    appliedPromo,
    appliedDeal,
    dealDiscount,
  } = useCart();
  const pathname = usePathname();
  const locale = pathname?.split('/')[1] || 'fr';
  const isRTL = locale === 'ar';
  const subtotal = getSubtotal();
  const promoDiscount = calculatePromoDiscount(cart, appliedPromo);
  const effectiveDiscount = appliedPromo ? promoDiscount : dealDiscount;
  const totalAfterDiscount = Math.max(0, subtotal - effectiveDiscount);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const handler = () => setIsOpen(true);
    window.addEventListener('openCart', handler);
    return () => window.removeEventListener('openCart', handler);
  }, []);

  // Keyboard accessibility (Escape key to close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Prevent background scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const expressCheckoutText =
    (dict.cartDrawer as Record<string, string>).expressCheckout || 'Commander maintenant';
  const continueShoppingText =
    (dict.cartDrawer as Record<string, string>).continueShopping || 'Continuer mes achats';
  const viewFullCartText =
    (dict.cartDrawer as Record<string, string>).viewFullCart || 'Voir le panier détaillé';

  const isFreeShippingUnlocked = cart.length > 0 && shippingFee === 0;
  // a code in force replaces the free-shipping threshold (see CartContext)
  const promoShipping = promoCancelsFreeShipping && !isFreeShippingUnlocked;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingPct = Math.min(Math.round((subtotal / freeShippingThreshold) * 100), 100);
  const isEn = locale === 'en';
  const nyTier = totalItemsCount >= 3 ? 3 : totalItemsCount >= 2 || isFreeShippingUnlocked ? 2 : 1;
  const nyProgressPct = totalItemsCount >= 3 ? 100 : totalItemsCount >= 2 ? 68 : Math.min(48, Math.max(22, Math.round((subtotal / freeShippingThreshold) * 52)));

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: isRTL ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isRTL ? '-100%' : '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative w-full max-w-md bg-white border-l rtl:border-l-0 rtl:border-r border-[#E5E0D6] h-full flex flex-col shadow-2xl z-10"
            role="dialog"
            aria-modal="true"
            aria-label={dict.cartDrawer.title}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#EAE6DC] bg-white shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShoppingBag size={19} className="text-[#0ea5e9] shrink-0" />
                <h2 className="heading-font text-[17px] sm:text-[18px] font-extrabold tracking-[-0.015em] text-[#111827] truncate">
                  {dict.cartDrawer.title}
                </h2>
                {totalItemsCount > 0 && (
                  <span className="text-[11px] font-bold bg-sky-50 text-[#0284c7] px-2 py-0.5 rounded-full border border-sky-200/80 tabular-nums shrink-0">
                    {totalItemsCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-[#111827] p-2 rounded-full hover:bg-slate-100 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center -mr-1.5 rtl:-ml-1.5 rtl:mr-0 cursor-pointer"
                aria-label="Fermer le panier"
              >
                <X size={19} strokeWidth={2} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
                <div className="w-16 h-16 border border-[#E5E0D6] rounded-full flex items-center justify-center mb-5 bg-[#fafaf7] text-slate-400">
                  <ShoppingBag size={26} strokeWidth={1.6} />
                </div>
                <div className="heading-font text-[19px] font-extrabold text-[#111827] tracking-[-0.02em] mb-2">
                  {dict.cartDrawer.emptyTitle}
                </div>
                <p className="text-[13px] text-slate-500 max-w-[250px] leading-relaxed">
                  {dict.cartDrawer.emptyDesc}
                </p>
                <Link
                  href={`/${locale}/shop`}
                  onClick={() => setIsOpen(false)}
                  className="mt-7 h-11 px-7 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[13px] font-bold rounded-xl inline-flex items-center justify-center gap-2 shadow-md shadow-sky-500/20 transition whitespace-nowrap"
                >
                  <span>{dict.cartDrawer.browseShop}</span>
                  <ArrowRight size={15} className="rtl:rotate-180" />
                </Link>
              </div>
            ) : (
              <>
                {/* Privilege & Free Shipping Progress Indicator */}
                {campaign.enabled ? (
                  <div className="px-5 sm:px-6 py-3.5 border-b border-[#EAE4D8] bg-[#FAF9F6] shrink-0 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-bold text-[#070B14] flex items-center gap-1.5 truncate">
                        <Gift size={13} className="text-[#0EA5E9] shrink-0" />
                        <span className="truncate">
                          {totalItemsCount >= 3
                            ? isRTL
                              ? `تم فتح امتياز الثلاثي (−${campaign.trioDiscountPercent}% + علبة فاخرة)`
                              : isEn
                              ? `Trio Privilege unlocked (−${campaign.trioDiscountPercent}% + Prestige Box)`
                              : `Privilège Trio débloqué (−${campaign.trioDiscountPercent}% + Coffret Prestige)`
                            : totalItemsCount >= 2
                            ? isRTL
                              ? `تم فتح الثنائي (−${campaign.duoDiscountPercent}% + توصيل مجاني + 5 مل)`
                              : isEn
                              ? `Duo unlocked (−${campaign.duoDiscountPercent}% + Free Shipping + 5ml)`
                              : `Duo débloqué (−${campaign.duoDiscountPercent}% + Livraison offerte + 5ml)`
                            : isRTL
                            ? `أضف عطراً واحداً لفتح −${campaign.duoDiscountPercent}% والتوصيل المجاني`
                            : isEn
                            ? `Add 1 bottle for −${campaign.duoDiscountPercent}%, Free Shipping & 5ml gift`
                            : `Ajoutez 1 flacon pour −${campaign.duoDiscountPercent}%, livraison offerte & 5ml`}
                        </span>
                      </span>
                      <span className="text-[10.5px] font-bold text-[#0284C7] tabular-nums shrink-0 whitespace-nowrap">
                        {totalItemsCount >= 3 ? '3/3' : totalItemsCount >= 2 ? '2/3' : '1/3'}
                      </span>
                    </div>

                    {/* 3-Tier Bar */}
                    <div className="w-full bg-[#E6E0D5] h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ease-out rounded-full ${
                          totalItemsCount >= 2
                            ? 'bg-gradient-to-r from-[#0EA5E9] to-[#0284C7]'
                            : 'bg-gradient-to-r from-[#C9B79C] to-[#0EA5E9]'
                        }`}
                        style={{ width: `${nyProgressPct}%` }}
                      />
                    </div>

                    {/* 3 Milestones Row */}
                    <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[10px]">
                      <div className="flex items-center gap-1 font-semibold text-[#070B14]">
                        <span className="w-3.5 h-3.5 rounded-full bg-[#070B14] text-white inline-flex items-center justify-center shrink-0">
                          <Check size={9} strokeWidth={3} />
                        </span>
                        <span className="truncate">
                          {isRTL ? 'كيس هدية' : isEn ? 'Gift Pouch' : 'Pochette'}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1 font-semibold ${
                          nyTier >= 2 ? 'text-[#0284C7]' : 'text-[#64748B]'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full inline-flex items-center justify-center shrink-0 ${
                            nyTier >= 2
                              ? 'bg-[#0EA5E9] text-white'
                              : 'border border-[#CBD5E1] bg-white text-transparent'
                          }`}
                        >
                          <Check size={9} strokeWidth={3} />
                        </span>
                        <span className="truncate">
                          {isRTL
                            ? `−${campaign.duoDiscountPercent}% + 0 د.م`
                            : isEn
                            ? `−${campaign.duoDiscountPercent}% + Free`
                            : `−${campaign.duoDiscountPercent}% + 0 DH`}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1 font-semibold ${
                          nyTier >= 3 ? 'text-[#0284C7]' : 'text-[#64748B]'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full inline-flex items-center justify-center shrink-0 ${
                            nyTier >= 3
                              ? 'bg-[#0EA5E9] text-white'
                              : 'border border-[#CBD5E1] bg-white text-transparent'
                          }`}
                        >
                          <Check size={9} strokeWidth={3} />
                        </span>
                        <span className="truncate">
                          {isRTL
                            ? `−${campaign.trioDiscountPercent}% + علبة`
                            : isEn
                            ? `−${campaign.trioDiscountPercent}% + Box`
                            : `−${campaign.trioDiscountPercent}% + Coffret`}
                        </span>
                      </div>
                    </div>

                    {totalItemsCount === 1 && (
                      <Link
                        href={`/${locale}#duo-builder`}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#070B14] text-white text-[11px] font-semibold hover:bg-[#0F172A] transition-colors"
                      >
                        <span className="truncate">
                          {isRTL
                            ? 'أكمل ثنائي رأس السنة ووفر 35 د.م توصيل'
                            : isEn
                            ? 'Complete your New Year Duo (save 35 MAD shipping)'
                            : 'Compléter un Duo Réveillon (−35 MAD livraison)'}
                        </span>
                        <ArrowRight size={13} className="text-[#38BDF8] shrink-0 rtl:rotate-180" />
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="px-5 sm:px-6 py-3.5 border-b border-[#EFECE4] bg-[#fafaf7] shrink-0">
                    <div className="flex justify-between items-center gap-2 mb-2 text-[12px]">
                      <span
                        className={`font-semibold leading-snug truncate ${
                          isFreeShippingUnlocked ? 'text-emerald-700' : 'text-[#111827]'
                        }`}
                      >
                        {promoShipping
                          ? isRTL
                            ? `رمز ترويجي مطبّق: التوصيل ${formatMAD(shippingFee)}`
                            : isEn
                            ? `Promo code applied: shipping ${formatMAD(shippingFee)}`
                            : `Code promo appliqué : livraison ${formatMAD(shippingFee)}`
                          : isFreeShippingUnlocked
                          ? dict.cartDrawer.freeShippingUnlocked
                          : dict.cartDrawer.freeShippingRemaining.replace(
                              '{amount}',
                              formatMAD(remainingForFreeShipping)
                            )}
                      </span>
                      {!promoShipping && (
                        <span className="text-[11px] text-[#0284c7] font-bold tabular-nums shrink-0 whitespace-nowrap">
                          {freeShippingPct}%
                        </span>
                      )}
                    </div>
                    <div className={`w-full bg-[#E8E5DC] h-1.5 rounded-full overflow-hidden ${promoShipping ? 'hidden' : ''}`}>
                      <div
                        className={`h-full transition-all duration-500 ease-out rounded-full ${
                          isFreeShippingUnlocked
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                            : 'bg-gradient-to-r from-[#38bdf8] to-[#0284c7]'
                        }`}
                        style={{ width: `${freeShippingPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Items List */}
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-3 divide-y divide-[#F0ECE3]">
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
                        className="flex gap-3.5 py-4 first:pt-1 last:pb-1"
                      >
                        <Link
                          href={`/${locale}/product/${item.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="w-[76px] h-[92px] bg-[#F9F8F4] rounded-xl overflow-hidden shrink-0 relative border border-[#ECE8DF] flex items-center justify-center group p-1"
                        >
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="76px"
                            className="object-contain scale-120 group-hover:scale-125 transition-transform duration-300 mix-blend-multiply"
                          />
                        </Link>

                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <Link
                                href={`/${locale}/product/${item.slug}`}
                                onClick={() => setIsOpen(false)}
                                className="heading-font text-[14px] font-bold text-[#111827] hover:text-[#0ea5e9] line-clamp-2 leading-[1.3] transition-colors"
                              >
                                {item.name}
                              </Link>
                              <span className="font-extrabold text-[#111827] text-[14px] tabular-nums whitespace-nowrap shrink-0">
                                {formatMAD(item.price * item.quantity)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1">
                              <span className="font-bold text-[#0284c7]">{trueCapacity}</span>
                              <span className="text-slate-300">·</span>
                              <span className="truncate">{concentration}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-medium mt-0.5 tabular-nums">
                              {formatMAD(item.price)} / unité
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-2.5">
                            {/* Quantity Stepper */}
                            <div className="inline-flex items-center border border-[#E2DFD7] rounded-full bg-[#F7F6F2] p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.size, item.quantity - 1)
                                }
                                className="w-7 h-7 rounded-full bg-white border border-[#E2DFD7] flex items-center justify-center text-slate-600 hover:text-[#111827] active:scale-95 transition cursor-pointer"
                                aria-label={dict.cartDrawer.decrease}
                              >
                                <Minus size={12} strokeWidth={2.4} />
                              </button>
                              <span className="w-7 text-center text-[12.5px] font-mono font-bold text-[#111827] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.size, item.quantity + 1)
                                }
                                className="w-7 h-7 rounded-full bg-white border border-[#E2DFD7] flex items-center justify-center text-slate-600 hover:text-[#111827] active:scale-95 transition cursor-pointer"
                                aria-label={dict.cartDrawer.increase}
                              >
                                <Plus size={12} strokeWidth={2.4} />
                              </button>
                            </div>

                            {/* Delete Item */}
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id, item.size)}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-full hover:bg-rose-50 active:scale-95 transition min-w-[34px] min-h-[34px] flex items-center justify-center cursor-pointer"
                              aria-label={dict.cartDrawer.remove}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer Actions */}
                <div className="border-t border-[#E5E0D6] px-5 sm:px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#fafaf7] space-y-3 shrink-0">
                  {appliedPromo && promoDiscount > 0 ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Tag size={15} className="text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-[#111827] truncate">
                            {dict.cartDrawer.promoCode} ({appliedPromo.code})
                          </div>
                          <div className="text-[10.5px] text-emerald-700 font-medium">
                            {dict.cartDrawer.discountApplied}
                          </div>
                        </div>
                      </div>
                      <div className="text-[12.5px] font-bold text-emerald-700 tabular-nums whitespace-nowrap shrink-0">
                        -{formatMAD(promoDiscount)}
                      </div>
                    </div>
                  ) : !appliedPromo && appliedDeal && dealDiscount > 0 ? (
                    <div className="bg-sky-50 border border-sky-200 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Tag size={15} className="text-[#0ea5e9] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-[#111827] truncate">
                            {appliedDeal.badgeText || appliedDeal.title}
                          </div>
                          <div className="text-[10.5px] text-slate-500">
                            {dict.cartDrawer.autoDealApplied}
                          </div>
                        </div>
                      </div>
                      <div className="text-[12.5px] font-bold text-[#0284c7] tabular-nums whitespace-nowrap shrink-0">
                        -{formatMAD(dealDiscount)}
                      </div>
                    </div>
                  ) : null}

                  {!appliedPromo && <FreeGiftSelector compact />}

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline gap-2">
                      <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-slate-500">
                        {dict.cartDrawer.subtotal}
                      </span>
                      <span
                        className={`font-extrabold tabular-nums whitespace-nowrap ${
                          effectiveDiscount > 0
                            ? 'text-[14px] line-through text-slate-400'
                            : 'text-[19px] text-[#111827]'
                        }`}
                      >
                        {formatMAD(subtotal)}
                      </span>
                    </div>

                    {effectiveDiscount > 0 && (
                      <div className="flex justify-between items-baseline gap-2">
                        <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-emerald-700">
                          {dict.cartDrawer.totalWithDiscount}
                        </span>
                        <span className="text-[20px] font-extrabold text-emerald-700 tabular-nums whitespace-nowrap">
                          {formatMAD(totalAfterDiscount)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Primary: Clean Single-Line Cerulean Express Checkout CTA */}
                  <Link
                    href={`/${locale}/checkout`}
                    onClick={() => setIsOpen(false)}
                    data-ny-snowbtn
                    className="w-full h-12 px-4 bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[13.5px] font-bold rounded-xl inline-flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 active:scale-[0.99] transition whitespace-nowrap"
                  >
                    <Lock size={14} className="shrink-0 opacity-90" />
                    <span className="truncate">{expressCheckoutText}</span>
                    <ArrowRight size={15} className="shrink-0 rtl:rotate-180" />
                  </Link>

                  {/* Secondary: Continue Shopping */}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="w-full h-11 px-4 text-[13px] font-semibold rounded-xl border border-[#111827] text-[#111827] hover:bg-[#111827] hover:text-white transition active:scale-[0.99] cursor-pointer whitespace-nowrap"
                  >
                    {continueShoppingText}
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500">
                    <Link
                      href={`/${locale}/cart`}
                      onClick={() => setIsOpen(false)}
                      className="font-semibold hover:text-[#0ea5e9] underline underline-offset-2 whitespace-nowrap"
                    >
                      {viewFullCartText}
                    </Link>
                    <div className="inline-flex items-center gap-1 text-[10.5px] text-emerald-700 font-semibold whitespace-nowrap shrink-0">
                      <ShieldCheck size={13} className="shrink-0" />
                      <span>
                        {shippingFee === 0
                          ? dict.cartDrawer.freeShippingText
                          : dict.cartDrawer.shippingNotice.replace('{fee}', String(shippingFee))}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
