'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  Gift,
  Maximize2,
  ShoppingBag,
} from 'lucide-react';
import { formatMAD, type Product } from '@/lib/products';
import type { NewYearCampaignConfig } from '@/lib/campaignTypes';
import ProductImageLightbox from '@/components/ProductImageLightbox';
import QuickBuyModal from '@/components/QuickBuyModal';

interface NewYearHeroProps {
  locale: string;
  campaign: NewYearCampaignConfig;
  bestsellers: Product[];
}

export default function NewYearHero({ locale, campaign, bestsellers }: NewYearHeroProps) {
  const isAr = locale === 'ar';
  const isEn = locale === 'en';

  const featuredProducts = useMemo(() => {
    const withPhotos = bestsellers.filter(
      (p) => Array.isArray(p.images) && p.images.length > 0 && p.inStock !== false
    );
    return (withPhotos.length >= 3 ? withPhotos : bestsellers).slice(0, 3);
  }, [bestsellers]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);

  useEffect(() => {
    if (isPaused || featuredProducts.length <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % featuredProducts.length);
    }, 5500);
    return () => clearInterval(id);
  }, [isPaused, featuredProducts.length]);

  const activeProduct = featuredProducts[activeIdx] || featuredProducts[0];
  const activeImage = activeProduct?.images?.[0] || '/placeholder.jpg';
  const duoUnitPrice = activeProduct
    ? Math.round(activeProduct.price * (1 - campaign.duoDiscountPercent / 100))
    : 269;

  return (
    <section
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative w-full overflow-hidden bg-[#070B14] text-white border-b border-[#C9B79C]/20"
    >
      {/* Subtle Architectural Midnight & Sky Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(62% 72% at 78% 36%, rgba(14, 165, 233, 0.17) 0%, rgba(14, 165, 233, 0.04) 45%, transparent 74%), radial-gradient(46% 52% at 15% 88%, rgba(201, 183, 156, 0.11) 0%, transparent 70%)',
        }}
      />

      {/* Whisper-Thin Champagne Architectural Vertical Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-[#C9B79C]/20 to-transparent"
      />

      <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* ── LEFT EDITORIAL STORYTELLING COLUMN (7 COLS) ── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6 text-left rtl:text-right"
          >
            {/* Edition Crest Stamp */}
            <div className="inline-flex items-center gap-3">
              <span className="h-px w-8 bg-[#C9B79C]" />
              <span className="text-[10.5px] font-bold uppercase tracking-[0.26em] text-[#C9B79C]">
                {isAr
                  ? 'دار NAY · إصدار السنة الجديدة 2027'
                  : isEn
                  ? 'MAISON NAY · NEW YEAR EDITION 2027'
                  : 'MAISON NAY · ÉDITION NOUVEL AN 2027'}
              </span>
            </div>

            {/* Editorial Display Headline */}
            <h1 className="heading-font text-[34px] sm:text-[46px] lg:text-[58px] font-extrabold tracking-[-0.03em] leading-[1.08] text-white">
              {isAr ? (
                <>
                  ابدأ السنة الجديدة
                  <br />
                  <span className="text-[#38bdf8]">بحضور عطري لا يُنسى.</span>
                </>
              ) : isEn ? (
                <>
                  Begin the New Year with an{' '}
                  <span className="text-[#38bdf8]">unforgettable signature.</span>
                </>
              ) : (
                <>
                  L&apos;art d&apos;offrir un{' '}
                  <span className="text-[#38bdf8]">sillage d&apos;exception.</span>
                </>
              )}
            </h1>

            {/* Concise Value Proposition */}
            <p className="text-[14.5px] sm:text-[16px] text-slate-300 leading-relaxed max-w-xl font-normal">
              {isAr
                ? `تيسترات أصلية وعطور فاخرة ابتداءً من 299 درهم. توصيل مجاني وخصم ${campaign.duoDiscountPercent}% + ميني 5مل هدية ابتداءً من عطرين — مع فتح ومعاينة القنينة قبل الدفع.`
                : isEn
                ? `Authentic luxury testers and original editions from 299 MAD. Unlock −${campaign.duoDiscountPercent}%, free express shipping, and a complimentary 5ml spray from 2 bottles — inspect before you pay.`
                : `Testeurs authentiques et éditions originales dès 299 MAD. Débloquez −${campaign.duoDiscountPercent}%, la livraison express offerte et une miniature 5ml dès 2 flacons — inspection avant paiement.`}
            </p>

            {/* Dual High-Converting CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <a
                href="#duo-builder"
                className="h-12 sm:h-[52px] px-7 rounded-full bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2.5 shadow-[0_14px_34px_-10px_rgba(14,165,233,0.7)] transition-all active:scale-[0.98]"
              >
                <span>
                  {isAr
                    ? `صمّم ثنائي السنة الجديدة (−${campaign.duoDiscountPercent}%)`
                    : isEn
                    ? `Build Your Duo (−${campaign.duoDiscountPercent}%)`
                    : `Composer mon Duo (−${campaign.duoDiscountPercent}%)`}
                </span>
                <ArrowRight size={15} className="rtl:rotate-180" />
              </a>

              <Link
                href={`/${locale}/shop?sort=bestseller`}
                className="h-12 sm:h-[52px] px-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white border border-[#C9B79C]/35 hover:border-[#C9B79C]/70 text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-all backdrop-blur-md"
              >
                <span>
                  {isAr
                    ? 'اكتشف الأكثر مبيعاً'
                    : isEn
                    ? 'Explore Bestsellers'
                    : 'Explorer la Boutique'}
                </span>
              </Link>
            </div>

            {/* 3-Pillar Zero-Risk Moroccan COD Trust Row */}
            <div className="pt-5 mt-2 border-t border-white/[0.09] grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-white/[0.06] border border-[#C9B79C]/25 text-[#38bdf8] flex items-center justify-center shrink-0">
                  <ShieldCheck size={15} />
                </span>
                <div className="leading-tight">
                  <div className="font-bold text-white">
                    {isAr ? 'معاينة قبل الدفع' : isEn ? 'Inspect Before Paying' : 'Inspection au colis'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isAr ? '0 درهم تسبيق' : isEn ? '0 MAD upfront' : "0 DH d'avance"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-white/[0.06] border border-[#C9B79C]/25 text-[#38bdf8] flex items-center justify-center shrink-0">
                  <Truck size={15} />
                </span>
                <div className="leading-tight">
                  <div className="font-bold text-white">
                    {isAr ? 'توصيل مجاني 24/48س' : isEn ? 'Free 24–48h Delivery' : 'Livraison Offerte'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isAr
                      ? `ابتداءً من ${campaign.freeShippingThreshold} درهم`
                      : isEn
                      ? `From ${campaign.freeShippingThreshold} MAD`
                      : `Dès ${campaign.freeShippingThreshold} MAD`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-white/[0.06] border border-[#C9B79C]/25 text-[#C9B79C] flex items-center justify-center shrink-0">
                  <Gift size={15} />
                </span>
                <div className="leading-tight">
                  <div className="font-bold text-white">
                    {isAr ? 'تغليف هدية مجاني' : isEn ? 'Complimentary Gift Wrap' : 'Pochette Cadeau'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isAr ? 'مشمولة في كل طلبية' : isEn ? 'Included on every order' : 'Offerte Nouvel An'}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── RIGHT GLASS REFRACTION FLACON STAGE (5 COLS) ── */}
          {activeProduct && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className="lg:col-span-5"
            >
              <div className="relative mx-auto max-w-[420px] rounded-[32px] border border-[#C9B79C]/30 bg-gradient-to-b from-white/[0.08] via-white/[0.03] to-white/[0.01] p-4 sm:p-5 backdrop-blur-xl shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)]">
                {/* Edition Tag + Expand Zoom */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#C9B79C]">
                    {`0${activeIdx + 1} / 0${featuredProducts.length}`} ·{' '}
                    {activeProduct.brandLabel || activeProduct.brand}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    aria-label={isAr ? 'تكبير الصورة' : isEn ? 'Zoom bottle photo' : 'Agrandir la photo'}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#0ea5e9] text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Maximize2 size={13} />
                  </button>
                </div>

                {/* Bright Porcelain Studio Arch Frame (Keeps Real Bottle Photos Crisp) */}
                <div className="relative aspect-[1/1] rounded-[24px] bg-[#FAF9F6] overflow-hidden border border-[#E7E2D8] group">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProduct.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => setIsLightboxOpen(true)}
                      className="relative w-full h-full cursor-zoom-in"
                    >
                      <Image
                        src={activeImage}
                        alt={activeProduct.name}
                        fill
                        sizes="(max-width: 1024px) 90vw, 400px"
                        priority
                        className="object-contain p-5 scale-105 group-hover:scale-110 transition-transform duration-500 mix-blend-multiply"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Duo Price Savings Ribbon */}
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#070B14]/90 text-white text-[10px] font-bold tracking-wider uppercase backdrop-blur-md">
                      {isAr
                        ? `في الثنائي : ${formatMAD(duoUnitPrice)}`
                        : isEn
                        ? `In Duo: ${formatMAD(duoUnitPrice)}`
                        : `En Duo : ${formatMAD(duoUnitPrice)}`}
                    </span>
                    {activeProduct.originalPrice && activeProduct.originalPrice > activeProduct.price && (
                      <span className="px-2 py-1 rounded-full bg-[#0ea5e9] text-white text-[10px] font-extrabold tabular-nums">
                        −{Math.round((1 - activeProduct.price / activeProduct.originalPrice) * 100)}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottle Metadata + Direct Quick-Buy & Carousel Controls */}
                <div className="mt-4 flex items-end justify-between gap-3">
                  <Link
                    href={`/${locale}/product/${activeProduct.slug}`}
                    className="min-w-0 flex-1 group"
                  >
                    <h2 className="text-[16px] sm:text-[17px] font-extrabold text-white group-hover:text-[#38bdf8] transition-colors truncate">
                      {activeProduct.name}
                    </h2>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-lg font-black font-mono text-[#38bdf8] tabular-nums" dir="ltr">
                        {formatMAD(activeProduct.price)}
                      </span>
                      {activeProduct.originalPrice && activeProduct.originalPrice > activeProduct.price && (
                        <span className="text-xs text-slate-400 line-through font-mono tabular-nums" dir="ltr">
                          {formatMAD(activeProduct.originalPrice)}
                        </span>
                      )}
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setIsQuickBuyOpen(true)}
                    className="h-10 px-4 rounded-xl bg-white hover:bg-[#0ea5e9] text-[#070B14] hover:text-white text-[11.5px] font-extrabold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer active:scale-95"
                  >
                    <ShoppingBag size={13.5} />
                    <span>{isAr ? 'طلب سريع' : isEn ? 'Quick Buy' : 'Commander'}</span>
                  </button>
                </div>

                {/* Minimalist Carousel Stepper */}
                {featuredProducts.length > 1 && (
                  <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {featuredProducts.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActiveIdx(idx)}
                          aria-label={`Afficher ${p.name}`}
                          className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                            idx === activeIdx
                              ? 'w-7 bg-[#0ea5e9]'
                              : 'w-2 bg-white/25 hover:bg-white/50'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveIdx((prev) => (prev - 1 + featuredProducts.length) % featuredProducts.length)
                        }
                        aria-label="Précédent"
                        className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft size={15} className="rtl:rotate-180" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveIdx((prev) => (prev + 1) % featuredProducts.length)}
                        aria-label="Suivant"
                        className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.15] text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight size={15} className="rtl:rotate-180" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Lightbox & QuickBuy Modals for Hero Flacon */}
      {activeProduct && isLightboxOpen && (
        <ProductImageLightbox
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          images={activeProduct.images?.length ? activeProduct.images : [activeImage]}
          productName={activeProduct.name}
          brandLabel={activeProduct.brandLabel || activeProduct.brand}
          priceLabel={formatMAD(activeProduct.price)}
        />
      )}
      {activeProduct && (
        <QuickBuyModal
          product={activeProduct}
          isOpen={isQuickBuyOpen}
          onClose={() => setIsQuickBuyOpen(false)}
        />
      )}
    </section>
  );
}
