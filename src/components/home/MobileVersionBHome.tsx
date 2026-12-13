'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRight, 
  ChevronRight, 
  Flame,
  Sun,
  ShieldCheck,
  Truck, 
  Banknote,
  Check,
  Heart,
  ShoppingBag,
  Headphones,
  Award
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import RecentlyViewed from '@/components/RecentlyViewed';
import { formatMAD, type Product } from '@/lib/products';

interface MobileVersionBHomeProps {
  products: Product[];
  bestsellers: Product[];
  newArrivals?: Product[];
  seasonalTrends?: Product[];
  seasonalTitle?: string;
  seasonalSubtitle?: string;
  seasonQueryParam?: string;
  latestReviews?: any[];
  locale: string;
  dict?: any;
  /** Optional seasonal block rendered right under the hero (e.g. New Year campaign). */
  afterHero?: React.ReactNode;
  /** Replaces the hero (e.g. the Les Fêtes NAY event hero). */
  heroOverride?: React.ReactNode;
}

interface FlagshipFlacon {
  id: string;
  brand: string;
  name: string;
  shortName: string;
  shortNameAr: string;
  concentration: string;
  price: number;
  originalPrice: number;
  image: string;
  slug: string;
  badge: string;
  badgeEn: string;
  badgeAr: string;
}

// 100% AUTHENTIC CATALOG FLACONS FROM DATABASE
const FLAGSHIP_FLACONS: FlagshipFlacon[] = [
  {
    id: 'dior-homme',
    brand: 'CHRISTIAN DIOR',
    name: 'Dior Homme Intense',
    shortName: 'Dior Homme',
    shortNameAr: 'ديور هوم',
    concentration: 'Eau de Parfum · 100ml',
    price: 299,
    originalPrice: 499,
    image: 'https://l3qgcdajft9wdkxz.public.blob.vercel-storage.com/raw-1783986823993-Dior_Homme_Intense.jpg',
    slug: 'dior-dior-homme-intense-tester',
    badge: 'LE CHARISME ABSOLU · SÉLECTION HOMME',
    badgeEn: 'PURE CHARISMA · MEN SELECTION',
    badgeAr: 'كاريزما وأصالة · اختيار رجالي فاخر',
  },
  {
    id: 'baccarat-rouge',
    brand: 'MAISON FRANCIS KURKDJIAN',
    name: 'Baccarat Rouge 540',
    shortName: 'Baccarat 540',
    shortNameAr: 'باكارات 540',
    concentration: 'Extrait de Parfum · 70ml',
    price: 299,
    originalPrice: 449,
    image: 'https://l3qgcdajft9wdkxz.public.blob.vercel-storage.com/1784027743660-838331011-baccarat_rouge.jpg',
    slug: 'baccarat-rouge-540-tester',
    badge: 'HAUTE PARFUMERIE · BESTSELLER N°01',
    badgeEn: 'HAUTE PARFUMERIE · BESTSELLER N°01',
    badgeAr: 'عطر فاخر · الأكثر طلباً N°01',
  },
  {
    id: 'ysl-libre',
    brand: 'YVES SAINT LAURENT',
    name: 'Libre Intense',
    shortName: 'Libre Intense',
    shortNameAr: 'ليبر إنتنس',
    concentration: 'Eau de Parfum · 90ml',
    price: 299,
    originalPrice: 499,
    image: 'https://l3qgcdajft9wdkxz.public.blob.vercel-storage.com/1784029058352-526765774-Libre_Intense.jpg',
    slug: 'YSL-libre-intense-tester',
    badge: 'COUP DE CŒUR · ÉDITION LUXE FEMME',
    badgeEn: 'TOP PICK · WOMEN LUXURY EDITION',
    badgeAr: 'المفضل لدى النساء · إصدار فاخر',
  },
];

export default function MobileVersionBHome({
  products = [],
  bestsellers = [],
  newArrivals = [],
  seasonalTrends = [],
  seasonalTitle,
  seasonalSubtitle,
  seasonQueryParam = 'Été,Automne',
  locale,
  afterHero = null,
  heroOverride = null,
}: MobileVersionBHomeProps) {
  const isAr = locale === 'ar';
  const isEn = locale === 'en';
  const t = (fr: string, en: string, ar: string) => (isAr ? ar : isEn ? en : fr);

  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  // Dynamic Hero Flacons: Randomly picked from actual Bestsellers on every refresh!
  const [heroFlacons, setHeroFlacons] = useState<FlagshipFlacon[]>(FLAGSHIP_FLACONS);
  const [activeFlaconIdx, setActiveFlaconIdx] = useState(0);
  const [addedIds, setAddedIds] = useState<Record<string | number, boolean>>({});
  const touchStartXRef = useRef<number | null>(null);

  // 1. BESTSELLERS LIST: Synchronized with admin panel (featuredBestsellers)
  const bestsellersList = (() => {
    if (bestsellers && bestsellers.length >= 1) {
      return bestsellers;
    }
    const tagged = products.filter(p => {
      try {
        const tg = typeof p.tags === 'string' ? JSON.parse(p.tags) : p.tags;
        return Array.isArray(tg) && tg.includes('bestseller');
      } catch {
        return false;
      }
    });
    return tagged.length >= 1 ? tagged : products;
  })();

  const pickedBestsellersRef = useRef(false);

  // Random pick of bestsellers once on initial data load
  useEffect(() => {
    if (pickedBestsellersRef.current) return;
    if (bestsellersList && bestsellersList.length >= 3) {
      pickedBestsellersRef.current = true;
      const shuffled = [...bestsellersList].sort(() => Math.random() - 0.5);
      const badges = [
        'BESTSELLER N°01 · COUP DE CŒUR',
        'LE CHARISME ABSOLU · SÉLECTION VIP',
        'SÉLECTION EXCLUSIVE · HAUTE NICHE',
      ];
      const badgesEn = [
        'BESTSELLER N°01 · TOP PICK',
        'PURE CHARISMA · VIP SELECTION',
        'EXCLUSIVE SELECTION · HAUTE NICHE',
      ];
      const badgesAr = [
        'الأكثر طلباً بالمغرب N°01',
        'كاريزما وأصالة · اختيار VIP',
        'اختيار حصري · عطور نيش فاخرة',
      ];

      const dynamicFlacons: FlagshipFlacon[] = shuffled.slice(0, 3).map((p, idx) => {
        const brandName = p.brandLabel || (typeof p.brand === 'string' ? p.brand.toUpperCase() : 'HAUTE PARFUMERIE');
        const rawSegments = (p.name || '')
          .split(/[·\-–]/)
          .map((s: string) => s.trim())
          .filter(Boolean);
        const primarySegment = rawSegments[0] || p.name || brandName;
        const trimmedBrand = primarySegment
          .replace(/^(Yves Saint Laurent|Jean Paul Gaultier|Giorgio Armani|Parfums de Marly|Christian Dior|Dolce\s*&\s*Gabbana|Maison Francis Kurkdjian|Tom Ford|Xerjoff|Kayali)\s+/i, '')
          .trim();
        const shortName = trimmedBrand || primarySegment || brandName;
        const discount = p.originalPrice && p.originalPrice > p.price ? p.originalPrice : Math.round(p.price * 1.45);

        return {
          id: String(p.id),
          brand: brandName,
          name: p.name,
          shortName,
          shortNameAr: shortName,
          concentration: p.subcategoryLabel ? `${p.subcategoryLabel} · 100ml` : 'Eau de Parfum · 100ml',
          price: p.price,
          originalPrice: discount,
          image: p.images?.[0] || 'https://l3qgcdajft9wdkxz.public.blob.vercel-storage.com/raw-1783986823993-Dior_Homme_Intense.jpg',
          slug: p.slug,
          badge: badges[idx % badges.length],
          badgeEn: badgesEn[idx % badgesEn.length],
          badgeAr: badgesAr[idx % badgesAr.length],
        };
      });

      setHeroFlacons(dynamicFlacons);
      setActiveFlaconIdx(0);
    }
  }, [bestsellersList]);

  const handleNext = useCallback(() => {
    setActiveFlaconIdx((prev) => (prev + 1) % heroFlacons.length);
  }, [heroFlacons.length]);

  const handlePrev = useCallback(() => {
    setActiveFlaconIdx((prev) => (prev - 1 + heroFlacons.length) % heroFlacons.length);
  }, [heroFlacons.length]);

  // Smooth auto-advance every 8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      handleNext();
    }, 8000);
    return () => clearInterval(timer);
  }, [handleNext]);

  // Touch Swipe Handlers for Mobile Phone Browsers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartXRef.current - touchEndX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        if (isAr) handlePrev();
        else handleNext();
      } else {
        if (isAr) handleNext();
        else handlePrev();
      }
    }
    touchStartXRef.current = null;
  };

  const activeFlacon = heroFlacons[activeFlaconIdx] || heroFlacons[0] || FLAGSHIP_FLACONS[0];

  // 2. NEW ARRIVALS LIST: Synchronized with admin panel (featuredLatest)
  const newArrivalsList = (() => {
    if (newArrivals && newArrivals.length >= 1) {
      return newArrivals;
    }
    const sorted = [...products].sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
    return sorted.length >= 1 ? sorted : products;
  })();

  // 3. SEASONAL TRENDS LIST: Synchronized with admin panel (featuredSeasonal)
  const seasonalTrendsList = (() => {
    if (seasonalTrends && seasonalTrends.length >= 1) {
      return seasonalTrends;
    }
    const seasonalTagged = products.filter(p => {
      try {
        const tg = typeof p.tags === 'string' ? JSON.parse(p.tags) : p.tags;
        return Array.isArray(tg) && (tg.includes('seasonal-fall') || tg.includes('seasonal-spring'));
      } catch {
        return false;
      }
    });
    return seasonalTagged.length >= 1 ? seasonalTagged : products;
  })();

  const handleAddToCart = (p: Product) => {
    addToCart(p, 1);
    setAddedIds((prev) => ({ ...prev, [p.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [p.id]: false }));
    }, 2000);
  };

  // Reusable Horizontal Swipe Card
  const renderHorizontalCard = (p: Product, options?: { badge?: string; badgeColor?: string; rank?: number }) => {
    const isFav = isInWishlist(p.slug);
    const isAdded = addedIds[p.id];
    const pImage = p.images?.[0] || 'https://l3qgcdajft9wdkxz.public.blob.vercel-storage.com/raw-1783986823993-Dior_Homme_Intense.jpg';
    const discountPct = p.originalPrice && p.originalPrice > p.price 
      ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) 
      : null;

    return (
      <div
        key={p.id}
        className="w-[156px] sm:w-[172px] shrink-0 snap-start bg-white rounded-[20px] border border-[#ECEAE4] p-2.5 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-md transition-all duration-300 relative group"
      >
        <Link
          href={`/${locale}/product/${p.slug}`}
          className="relative w-full h-[166px] overflow-hidden rounded-2xl bg-white flex items-center justify-center my-0.5"
        >
          <Image
            src={pImage}
            alt={p.name}
            fill
            sizes="200px"
            unoptimized
            className="object-contain p-2 scale-105 group-hover:scale-110 transition-transform duration-300 mix-blend-multiply"
          />
        </Link>

        <div className="pt-2 border-t border-[#F3F0EA] flex flex-col justify-between flex-1">
          <div>
            <div className="flex items-center justify-between gap-1 mb-1 min-w-0">
              <div className="flex items-center gap-1 min-w-0 truncate">
                {options?.rank !== undefined && (
                  <span className="font-body-modern bg-[#111827] text-white text-[7px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                    N° {options.rank < 10 ? `0${options.rank}` : options.rank}
                  </span>
                )}
                {options?.badge && (
                  <span className={`font-body-modern ${options.badgeColor || 'bg-[#0284c7] text-white'} text-[7px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0`}>
                    {options.badge}
                  </span>
                )}
                <span className="font-body-modern text-[8.5px] font-semibold uppercase tracking-[0.14em] text-[#8C827A] truncate">
                  {p.brandLabel || 'HAUTE PARFUMERIE'}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleWishlist(p.slug);
                }}
                aria-label={
                  isFav
                    ? t('Retirer des favoris', 'Remove from favorites', 'إزالة من المفضلة')
                    : t('Ajouter aux favoris', 'Add to favorites', 'إضافة للمفضلة')
                }
                className="w-6 h-6 rounded-full flex items-center justify-center text-[#111827] hover:text-rose-500 active:scale-85 transition shrink-0 cursor-pointer"
              >
                <Heart 
                  size={13} 
                  className={isFav ? "fill-rose-500 text-rose-500" : "text-[#9CA3AF]"} 
                />
              </button>
            </div>

            <Link href={`/${locale}/product/${p.slug}`}>
              <h3 className="font-body-modern text-[11.5px] font-bold text-[#111827] line-clamp-2 min-h-[30px] leading-tight hover:text-[#0284c7] transition">
                {p.name}
              </h3>
            </Link>
          </div>

          <div className="mt-1.5">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="font-body-modern text-[13px] font-extrabold text-[#111827]" dir="ltr">
                  {formatMAD(p.price)}
                </span>
                {p.originalPrice && p.originalPrice > p.price && (
                  <span className="font-body-modern text-[9.5px] font-normal text-slate-400 line-through truncate" dir="ltr">
                    {formatMAD(p.originalPrice)}
                  </span>
                )}
              </div>
              {discountPct !== null && (
                <span className="font-body-modern text-[8px] font-bold text-rose-600 bg-rose-50 border border-rose-200/50 px-1.5 py-0.5 rounded leading-none shrink-0" dir="ltr">
                  -{discountPct}%
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleAddToCart(p)}
              // during Les Fêtes NAY the button is wrapped like a present (newyear.css .ny-gift)
              data-ny-snowbtn
              data-ny-keep
              data-ny-gift={isAdded ? 'added' : ''}
              className={`ny-gift font-body-modern w-full mt-2 h-8.5 rounded-xl text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-[0.96] cursor-pointer shadow-2xs ${
                isAdded
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-[#111827] hover:bg-black text-white'
              }`}
            >
              {isAdded ? (
                <>
                  <Check size={12} strokeWidth={2.5} />
                  <span>{t('Ajouté', 'Added', 'تمت الإضافة')}</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={12} strokeWidth={2.2} />
                  <span>{t('Ajouter', 'Add', 'أضف للسلة')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`bg-[#FAF9F5] text-[#111827] w-full overflow-x-hidden font-body-modern selection:bg-[#0284c7]/20 selection:text-[#111827] pb-24 lg:pb-0 ${isAr ? 'font-arabic' : ''}`}>
      
      {/* ========================================================
          HERO: MODERN LUXURY ART DIRECTION & EFFORTLESS UX
          ======================================================== */}
      {heroOverride ?? (
      <section 
        className="relative pt-[62px] pb-5 overflow-hidden bg-gradient-to-b from-[#F8F6F0] via-[#FAF9F6] to-[#F5F2EB]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="w-full">
          
          {/* Symmetrical Balanced Eyebrow */}
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <span className="h-px w-8 bg-[#E0DDD4]" />
            <span className="font-body-modern text-[8.5px] font-semibold tracking-[0.24em] uppercase text-[#6B7280]">
              {t('MAISON DE HAUTE PARFUMERIE · MAROC', 'HAUTE PARFUMERIE HOUSE · MOROCCO', 'دار العطور الراقية · المغرب')}
            </span>
            <span className="h-px w-8 bg-[#E0DDD4]" />
          </div>

          {/* Editorial Headline & Value Proposition */}
          <div className="text-center px-4 mb-4">
            <h1 className="font-display-modern text-[22px] sm:text-[25px] font-bold text-[#111827] tracking-tight leading-[1.2]">
              {isAr ? (
                <>
                  فن العطور الفاخرة، <br />
                  <span className="text-[#0284c7] font-extrabold">جوهر الذكريات الخالدة.</span>
                </>
              ) : isEn ? (
                <>
                  The Art of Fine Perfume, <br />
                  <span className="text-[#0284c7] font-extrabold">the Essence of Unforgettable.</span>
                </>
              ) : (
                <>
                  L&apos;Art du Parfum d&apos;Exception, <br />
                  <span className="text-[#0284c7] font-extrabold">l&apos;Essence de l&apos;Inoubliable.</span>
                </>
              )}
            </h1>

            <p className="font-body-modern text-[11px] font-normal text-[#6B7280] mt-1.5 max-w-xs mx-auto leading-relaxed">
              {t(
                'Parfums d’exception & testeurs authentiques au Maroc. Livraison 24/48h avec inspection du colis avant paiement.',
                'Luxury fragrances & authentic testers in Morocco. 24/48h delivery with parcel inspection before payment.',
                'عطور راقية وتسترات أصلية مستوردة، توصيل سريع 24/48h مع إمكانية معاينة الطرد قبل الدفع.'
              )}
            </p>
          </div>

          {/* Grand Hero Stage Card */}
          <div data-ny-snow className="mx-3.5 rounded-[28px] bg-white border border-[#E5DFD3]/90 shadow-[0_10px_30px_rgba(17,24,39,0.06)] p-4 flex flex-col items-center relative">
            
            {/* Curation Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F5] border border-[#E5DFD3] text-[8.5px] sm:text-[9px] font-bold tracking-[0.16em] uppercase text-[#111827] shadow-2xs mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]" />
              <span>{isAr ? activeFlacon.badgeAr : isEn ? activeFlacon.badgeEn : activeFlacon.badge}</span>
            </div>

            {/* Grand Flacon Showcase */}
            <Link
              href={`/${locale}/product/${activeFlacon.slug}`}
              aria-label={t(`Voir ${activeFlacon.name}`, `View ${activeFlacon.name}`, `عرض ${activeFlacon.name}`)}
              className="relative w-full h-[185px] sm:h-[200px] flex items-center justify-center my-1 group cursor-pointer overflow-hidden"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFlacon.id}
                  initial={{ opacity: 0, scale: 0.95, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -6 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="relative w-full h-full flex items-center justify-center"
                >
                  <Image
                    src={activeFlacon.image}
                    alt={activeFlacon.name}
                    fill
                    priority
                    unoptimized
                    sizes="240px"
                    className="object-contain scale-125 group-hover:scale-130 transition-transform duration-300 mix-blend-multiply"
                  />
                </motion.div>
              </AnimatePresence>
              {/* Noël: the flacon stands in a soft snowbank (shown only in season) */}
              <div aria-hidden="true" className="ny27-snowbank ny27-snowbank-auto pointer-events-none absolute inset-x-0 bottom-0 h-[34px] z-[2]" />
            </Link>

            {/* Fragrance Details & Price */}
            <div className="relative z-10 w-full text-center mt-1">
              <span className="text-[9px] font-bold text-[#0284c7] uppercase tracking-[0.2em] block">
                {activeFlacon.brand}
              </span>
              <h2 className="font-display-modern text-[16px] sm:text-[17px] font-bold text-[#111827] tracking-tight mt-0.5">
                {activeFlacon.name}
              </h2>
              <span className="text-[10px] text-[#6B7280] block mt-0.5">
                {activeFlacon.concentration}
              </span>

              <div className="flex items-center justify-center gap-2 mt-2">
                <span className="font-body-modern text-[17px] sm:text-[18px] font-extrabold text-[#111827] tracking-tight" dir="ltr">
                  {formatMAD(activeFlacon.price)}
                </span>
                {activeFlacon.originalPrice && (
                  <span className="text-[11px] text-[#9CA3AF] line-through font-normal" dir="ltr">
                    {formatMAD(activeFlacon.originalPrice)}
                  </span>
                )}
                <span className="text-[8.5px] font-bold text-rose-600 bg-rose-50 border border-rose-200/70 px-1.5 py-0.5 rounded leading-none" dir="ltr">
                  -{Math.round(((activeFlacon.originalPrice - activeFlacon.price) / activeFlacon.originalPrice) * 100)}%
                </span>
              </div>
            </div>

            {/* 3 Direct-Select Fragrance Chips */}
            <div className="relative z-10 w-full mt-3 pt-2.5 border-t border-[#E5DFD3]/80 grid grid-cols-3 gap-1.5">
              {heroFlacons.map((flacon, idx) => {
                const isActive = activeFlaconIdx === idx;
                return (
                  <button
                    key={flacon.id}
                    type="button"
                    onClick={() => setActiveFlaconIdx(idx)}
                    aria-label={t(`Afficher ${flacon.name}`, `Show ${flacon.name}`, `عرض ${flacon.name}`)}
                    className={`py-2 px-1 rounded-xl text-center transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                      isActive
                        ? 'bg-[#111827] text-white shadow-sm ring-1 ring-[#111827]'
                        : 'bg-white hover:bg-slate-50 text-[#4B5563] border border-[#E0DDD4]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                        isActive ? 'bg-[#0ea5e9]' : 'bg-[#D1D5DB]'
                      }`}
                    />
                    <span
                      className={`text-[9.5px] tracking-tight leading-none truncate ${
                        isActive ? 'font-bold text-white' : 'font-medium text-[#4B5563]'
                      } ${isAr ? 'font-arabic' : 'font-body-modern'}`}
                    >
                      {isAr ? flacon.shortNameAr : flacon.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary High-Impact CTA Button & Trust Guarantees */}
          <div className="px-3.5 mt-3.5 flex flex-col gap-2.5">
            <Link
              href={`/${locale}/shop`}
              className="font-body-modern w-full bg-[#111827] hover:bg-black text-white py-3.5 px-6 rounded-2xl text-[11.5px] font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-2.5 shadow-[0_6px_20px_rgba(17,24,39,0.18)] active:scale-[0.98] transition-all"
            >
              <span>
                {t('DÉCOUVRIR TOUTE LA BOUTIQUE', 'EXPLORE THE FULL BOUTIQUE', 'اكتشف جميع العطور في المتجر')}
              </span>
              <ArrowRight size={15} className="rtl:rotate-180" />
            </Link>

            {/* Reassurance Micro-Pills */}
            <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-center">
              <div className="bg-white/85 rounded-xl border border-[#E5DFD3]/80 py-2 px-1 flex flex-col items-center shadow-2xs">
                <ShieldCheck size={14} className="text-[#0284c7] mb-0.5" />
                <span className="text-[9.5px] font-bold text-[#111827] leading-tight">
                  {t('100% Authentique', '100% Authentic', 'أصلية 100%')}
                </span>
                <span className="text-[8px] text-[#6B7280]">
                  {t('Testeurs certifiés', 'Certified testers', 'مستوردة ومضمونة')}
                </span>
              </div>
              <div className="bg-white/85 rounded-xl border border-[#E5DFD3]/80 py-2 px-1 flex flex-col items-center shadow-2xs">
                <Truck size={14} className="text-[#0284c7] mb-0.5" />
                <span className="text-[9.5px] font-bold text-[#111827] leading-tight">
                  {t('Livraison 24–48h', 'Delivery 24–48h', 'توصيل 24/48h')}
                </span>
                <span className="text-[8px] text-[#6B7280]">
                  {t('Partout au Maroc', 'Across Morocco', 'سريع بالمغرب')}
                </span>
              </div>
              <div className="bg-white/85 rounded-xl border border-[#E5DFD3]/80 py-2 px-1 flex flex-col items-center shadow-2xs">
                <Banknote size={14} className="text-[#0284c7] mb-0.5" />
                <span className="text-[9.5px] font-bold text-[#111827] leading-tight">
                  {t('Paiement à la livraison', 'Cash on Delivery', 'معاينة قبل الدفع')}
                </span>
                <span className="text-[8px] text-[#6B7280]">
                  {t('Inspectez le colis', 'Inspect first', '0 درهم مسبق')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {afterHero}

      {/* ========================================================
          CATEGORY DISCOVERY: FRAGRANCE UNIVERSES
          ======================================================== */}
      <section className="px-4 py-6 bg-gradient-to-b from-white via-[#FAF8F5] to-white border-y border-[#ECE7DC]">
        <div className="w-full">
          <div className="flex items-center justify-between mb-3.5 px-0.5">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7]" />
                <span className="text-[8.5px] font-bold text-[#0284c7] uppercase tracking-[0.2em] block">
                  {t('PARCOURIR PAR UNIVERS', 'BROWSE BY UNIVERSE', 'تصفح حسب الفئة')}
                </span>
              </div>
              <h3 className="font-display-modern text-[16px] font-bold text-[#111827] tracking-tight">
                {t('Les Univers Olfactifs', 'Fragrance Universes', 'العوالم العطرية الفاخرة')}
              </h3>
            </div>
            <Link 
              href={`/${locale}/shop`} 
              className="text-[11px] font-bold text-[#0284c7] bg-[#0284c7]/5 hover:bg-[#0284c7]/10 px-2.5 py-1 rounded-full flex items-center gap-1 transition-colors border border-[#0284c7]/15"
            >
              <span>{t('Voir tout', 'View all', 'عرض الكل')}</span>
              <ChevronRight size={13} className="rtl:rotate-180" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* MEN */}
            <Link
              href={`/${locale}/shop/men`}
              className="group relative rounded-2xl border border-slate-200/90 hover:border-sky-400/60 bg-gradient-to-b from-[#FAFBFD] via-[#F3F7FA] to-[#E9F0F6] p-3 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md active:scale-[0.98] transition-all duration-300 h-[216px]"
            >
              <span className="absolute ltr:-right-1 rtl:-left-1 -top-1.5 text-[44px] font-black tracking-tighter text-slate-900/[0.04] select-none pointer-events-none font-serif leading-none">
                I
              </span>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-sky-400/15 blur-xl pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="font-display-modern text-[13.5px] font-black tracking-[0.06em] uppercase text-[#111827] group-hover:text-sky-600 transition-colors">
                    {t('HOMME', 'MEN', 'رجال')}
                  </span>
                  <span className="text-[7.5px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50/95 border border-sky-300/50 px-1.5 py-0.5 rounded-full shadow-2xs shrink-0 flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-sky-500" />
                    <span>{t('Best-Seller', 'Best-Seller', 'الأكثر طلباً')}</span>
                  </span>
                </div>
                <p className="text-[9.5px] font-medium text-slate-500 leading-tight line-clamp-1">
                  {t('Sillage & Puissance', 'Sillage & Power', 'جاذبية وقوة السيلّاج')}
                </p>
              </div>

              <div className="relative w-full h-[116px] mt-1 mb-0.5 flex items-center justify-center z-10">
                <Image
                  src="/images/flacon_dior_sauvage.png"
                  alt={t('Parfums Homme', "Men's Perfumes", 'عطور رجالية')}
                  fill
                  sizes="160px"
                  unoptimized
                  className="object-contain scale-105 group-hover:scale-115 group-hover:-translate-y-1 transition-all duration-300 ease-out"
                />
              </div>

              <div className="relative z-10 flex items-center justify-between pt-1.5 border-t border-slate-900/5">
                <span className="text-[10px] font-bold text-slate-800 group-hover:text-sky-600 transition-colors">
                  {t('Explorer', 'Explore', 'استكشف المجموعة')}
                </span>
                <div className="w-5 h-5 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center text-slate-700 group-hover:bg-sky-500 group-hover:border-sky-500 group-hover:text-white transition-all duration-200">
                  <ChevronRight size={11} className="rtl:rotate-180" />
                </div>
              </div>
            </Link>

            {/* WOMEN */}
            <Link
              href={`/${locale}/shop/women`}
              className="group relative rounded-2xl border border-rose-200/80 hover:border-rose-400/60 bg-gradient-to-b from-[#FFFDFD] via-[#FDF5F2] to-[#FBECE6] p-3 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md active:scale-[0.98] transition-all duration-300 h-[216px]"
            >
              <span className="absolute ltr:-right-1 rtl:-left-1 -top-1.5 text-[44px] font-black tracking-tighter text-rose-950/[0.04] select-none pointer-events-none font-serif leading-none">
                II
              </span>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-rose-400/15 blur-xl pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="font-display-modern text-[13.5px] font-black tracking-[0.06em] uppercase text-[#111827] group-hover:text-rose-600 transition-colors">
                    {t('FEMME', 'WOMEN', 'نساء')}
                  </span>
                  <span className="text-[7.5px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50/95 border border-rose-300/50 px-1.5 py-0.5 rounded-full shadow-2xs shrink-0 flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-rose-500" />
                    <span>{t('Coup de Cœur', 'Top Pick', 'أنوثة راقية')}</span>
                  </span>
                </div>
                <p className="text-[9.5px] font-medium text-slate-500 leading-tight line-clamp-1">
                  {t('Élégance & Douceur', 'Elegance & Grace', 'أناقة وسحر أنثوي')}
                </p>
              </div>

              <div className="relative w-full h-[116px] mt-1 mb-0.5 flex items-center justify-center z-10">
                <Image
                  src="/images/flacon_libre_intense.png"
                  alt={t('Parfums Femme', "Women's Perfumes", 'عطور نسائية')}
                  fill
                  sizes="160px"
                  unoptimized
                  className="object-contain scale-105 group-hover:scale-115 group-hover:-translate-y-1 transition-all duration-300 ease-out"
                />
              </div>

              <div className="relative z-10 flex items-center justify-between pt-1.5 border-t border-rose-900/5">
                <span className="text-[10px] font-bold text-slate-800 group-hover:text-rose-600 transition-colors">
                  {t('Explorer', 'Explore', 'استكشف المجموعة')}
                </span>
                <div className="w-5 h-5 rounded-full bg-white border border-rose-200/80 shadow-2xs flex items-center justify-center text-slate-700 group-hover:bg-rose-500 group-hover:border-rose-500 group-hover:text-white transition-all duration-200">
                  <ChevronRight size={11} className="rtl:rotate-180" />
                </div>
              </div>
            </Link>

            {/* UNISEX */}
            <Link
              href={`/${locale}/shop/unisex`}
              className="group relative col-span-2 rounded-2xl border border-amber-200/90 hover:border-amber-400/70 bg-gradient-to-r from-[#FCFAF6] via-[#FAF4EA] to-[#F5ECE0] p-3.5 flex items-center justify-between overflow-hidden shadow-2xs hover:shadow-md active:scale-[0.99] transition-all duration-300 min-h-[134px]"
            >
              <span className="absolute ltr:-left-1 rtl:-right-1 -bottom-2 text-[52px] font-black tracking-tighter text-amber-950/[0.04] select-none pointer-events-none font-serif leading-none">
                III
              </span>
              <div className="absolute right-8 top-1/2 -translate-y-1/2 rtl:right-auto rtl:left-8 w-32 h-32 rounded-full bg-amber-400/20 blur-xl pointer-events-none" />
              
              <div className="relative z-10 flex flex-col justify-between h-full pr-3 rtl:pr-0 rtl:pl-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-display-modern text-[14px] font-black tracking-[0.06em] uppercase text-[#111827] group-hover:text-amber-700 transition-colors">
                      {t('UNISEXE', 'UNISEX', 'للجنسين')}
                    </span>
                    <span className="text-[7.5px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/90 border border-amber-300/60 px-2 py-0.5 rounded-full shadow-2xs flex items-center gap-1">
                      <Award size={9} className="text-amber-700" />
                      <span>{t('Haute Niche', 'Haute Niche', 'عطور نيش')}</span>
                    </span>
                  </div>
                  <p className="text-[10px] font-medium text-slate-600 leading-tight line-clamp-1">
                    {t('Collections Privées & Sillages Rares', 'Private Collections & Rare Scents', 'عطور النيش الخاصة وإبداعات نادرة')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 pt-2 text-[#111827] group-hover:text-amber-700 transition-colors">
                  <span className="text-[10.5px] font-bold">
                    {t('Explorer les collections', 'Explore collections', 'استكشف عطور النيش')}
                  </span>
                  <div className="w-5 h-5 rounded-full bg-white border border-amber-200/80 shadow-2xs flex items-center justify-center text-slate-700 group-hover:bg-amber-600 group-hover:border-amber-600 group-hover:text-white transition-all duration-200">
                    <ChevronRight size={11} className="rtl:rotate-180" />
                  </div>
                </div>
              </div>

              <div className="relative w-[114px] h-[108px] shrink-0 flex items-center justify-center z-10">
                <Image
                  src="/images/flacon_baccarat_rouge.png"
                  alt={t('Parfums Unisexe & Niche', 'Unisex & Niche Perfumes', 'عطور للجنسين ونيش')}
                  fill
                  sizes="130px"
                  unoptimized
                  className="object-contain scale-110 group-hover:scale-120 group-hover:-translate-y-1 transition-all duration-300 ease-out"
                />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================
          1. BESTSELLERS
          ======================================================== */}
      <section className="py-7 bg-[#FAF9F6] border-b border-[#ECE7DC]">
        <div className="w-full">
          <div className="px-4 flex items-end justify-between mb-4">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7]" />
                <span className="font-body-modern text-[9.5px] font-semibold tracking-[0.24em] uppercase text-[#0284c7]">
                  {t('COUP DE CŒUR CLIENTS —', 'CUSTOMER FAVORITES —', 'الأكثر طلباً بالمغرب —')}
                </span>
              </div>
              <h2 className="font-display-modern text-[21px] sm:text-[23px] font-bold text-[#111827] tracking-tight">
                {t('Les Bestsellers Absolus', 'All-Time Bestsellers', 'أكثر العطور طلباً')}
              </h2>
            </div>
            
            <Link 
              href={`/${locale}/shop?sort=bestseller`} 
              className="font-body-modern text-[11px] font-bold uppercase tracking-wider text-[#111827] hover:text-[#0284c7] transition flex items-center gap-1"
            >
              <span>{t('Voir tout', 'View all', 'عرض الكل')}</span>
              <ArrowRight size={12} className="rtl:rotate-180" />
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3 px-4 scrollbar-none snap-x snap-mandatory after:w-10 after:shrink-0">
            {bestsellersList.map((p, idx) => renderHorizontalCard(p, { rank: idx + 1 }))}
          </div>
        </div>
      </section>

      {/* ========================================================
          2. NEW ARRIVALS
          ======================================================== */}
      <section className="py-7 bg-white border-b border-[#ECE7DC]">
        <div className="w-full">
          <div className="px-4 flex items-end justify-between mb-4">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <Flame size={12} className="text-[#0284c7]" />
                <span className="font-body-modern text-[9.5px] font-semibold tracking-[0.24em] uppercase text-[#0284c7]">
                  {t('ARRIVAGES RÉCENTS —', 'NEW ARRIVALS —', 'وصل حديثاً —')}
                </span>
              </div>
              <h2 className="font-display-modern text-[21px] sm:text-[23px] font-bold text-[#111827] tracking-tight">
                {t('Les Dernières Sorties', 'Latest Releases', 'أحدث الإصدارات')}
              </h2>
            </div>
            
            <Link 
              href={`/${locale}/shop?sort=newest`} 
              className="font-body-modern text-[11px] font-bold uppercase tracking-wider text-[#111827] hover:text-[#0284c7] transition flex items-center gap-1"
            >
              <span>{t('Voir tout', 'View all', 'عرض الكل')}</span>
              <ArrowRight size={12} className="rtl:rotate-180" />
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3 px-4 scrollbar-none snap-x snap-mandatory after:w-10 after:shrink-0">
            {newArrivalsList.map((p) =>
              renderHorizontalCard(p, {
                badge: t('NOUVEAU', 'NEW', 'جديد'),
                badgeColor: 'bg-[#0284c7] text-white',
              })
            )}
          </div>
        </div>
      </section>

      {/* ========================================================
          3. SEASONAL TRENDS
          ======================================================== */}
      <section className="py-7 bg-[#FAF9F6] border-b border-[#ECE7DC]">
        <div className="w-full">
          <div className="px-4 flex items-end justify-between mb-1.5">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <Sun size={12} className="text-[#b45309]" />
                <span className="font-body-modern text-[9.5px] font-semibold tracking-[0.24em] uppercase text-[#b45309]">
                  {t('ÉDITION SAISONNIÈRE —', 'SEASONAL EDITION —', 'إصدار موسمي خاص —')}
                </span>
              </div>
              <h2 className="font-display-modern text-[21px] sm:text-[23px] font-bold text-[#111827] tracking-tight">
                {seasonalTitle || t('Tendances Été-Automne', 'Seasonal Highlights', 'اتجاهات الصيف والخريف')}
              </h2>
            </div>
            
            <Link 
              href={`/${locale}/shop?season=${seasonQueryParam}`} 
              className="font-body-modern text-[11px] font-bold uppercase tracking-wider text-[#111827] hover:text-[#b45309] transition flex items-center gap-1 shrink-0"
            >
              <span>{t('Voir tout', 'View all', 'عرض الكل')}</span>
              <ArrowRight size={12} className="rtl:rotate-180" />
            </Link>
          </div>

          <p className="px-4 font-body-modern text-[11px] font-normal text-[#6B7280] mb-4 leading-relaxed">
            {seasonalSubtitle ||
              t(
                'Des parfums iconiques pour prolonger l’été et accueillir l’automne avec élégance.',
                'Iconic fragrances with warm woody and solar notes tailored for the season.',
                'عطور أيقونية بنفحات شمسية وخشبية دافئة لمرافقة الانتقال الموسمي بكل أناقة.'
              )}
          </p>

          <div className="flex gap-3 overflow-x-auto pb-3 px-4 scrollbar-none snap-x snap-mandatory after:w-10 after:shrink-0">
            {seasonalTrendsList.map((p) =>
              renderHorizontalCard(p, {
                badge: t('ÉTÉ-AUTOMNE', 'SEASONAL', 'صيف-خريف'),
                badgeColor: 'bg-[#b45309] text-white',
              })
            )}
          </div>
        </div>
      </section>

      {/* ========================================================
          4. EXPLORE BY COLLECTION: TESTERS · ORIGINALS · MASTER QUALITY
          ======================================================== */}
      <section className="px-4 py-7 bg-white border-b border-[#ECE7DC]">
        <div className="w-full">
          <div className="flex items-center justify-between mb-3.5 px-0.5">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <Award size={12} className="text-[#0284c7]" />
                <span className="text-[8.5px] font-bold text-[#0284c7] uppercase tracking-[0.2em] block">
                  {t('EXPLOREZ PAR GAMME —', 'EXPLORE BY COLLECTION —', 'تصفح حسب الفئة —')}
                </span>
              </div>
              <h2 className="font-display-modern text-[19px] sm:text-[21px] font-bold text-[#111827] tracking-tight">
                {t('Testeurs, Originaux & Master Qualité', 'Testers, Originals & Master Quality', 'تسترات، عطور أصلية وماستر كواليتي')}
              </h2>
              <p className="text-[10.5px] font-normal text-[#6B7280] mt-0.5 leading-relaxed">
                {t(
                  'Choisissez votre univers : testeurs authentiques importés, flacons retail scellés ou éditions Master Qualité.',
                  'Choose your collection: imported authentic testers, sealed retail bottles, or Master Quality editions.',
                  'اختر الفئة المناسبة: تسترات أصلية مستوردة، عطور أصلية مختومة، أو تشكيلة ماستر كواليتي.'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-3">
            {/* 1. TESTERS */}
            <Link
              href={`/${locale}/testeurs`}
              className="group relative col-span-2 rounded-2xl border border-[#CDE3F7] bg-gradient-to-r from-[#F6FAFE] via-[#EDF5FD] to-[#E3F0FA] p-3.5 flex items-center justify-between overflow-hidden shadow-2xs hover:shadow-md hover:border-[#0284c7]/50 active:scale-[0.99] transition-all duration-300 min-h-[135px]"
            >
              <div className="absolute -right-4 -bottom-4 w-36 h-36 rounded-full bg-sky-400/15 blur-xl pointer-events-none" />

              <div className="relative z-10 flex flex-col justify-between h-full pr-3 rtl:pr-0 rtl:pl-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-display-modern text-[14.5px] font-black tracking-[0.06em] uppercase text-[#111827] group-hover:text-[#0284c7] transition-colors">
                      {t('TESTEURS AUTHENTIQUES', 'AUTHENTIC TESTERS', 'تسترات أصلية')}
                    </span>
                    <span className="text-[7.5px] font-bold uppercase tracking-wider text-[#0284c7] bg-white/95 border border-[#0284c7]/25 px-1.5 py-0.5 rounded-full shadow-2xs">
                      {t('Authentique 100%', '100% Authentic', 'الأكثر طلباً')}
                    </span>
                  </div>
                  <p className="text-[10px] font-medium text-[#6B7280] leading-snug max-w-[210px]">
                    {t(
                      'Même jus que le flacon scellé, emballage neutre officiel et rapport qualité/prix imbattable.',
                      'Identical fragrance juice in official tester box at unbeatable privilege savings.',
                      'تسترات أصلية مستوردة بنفس التركيز الأصلي، أسعار استثنائية وتوفير حتى 60%.'
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 pt-2 text-[#111827] group-hover:text-[#0284c7] transition-colors">
                  <span className="text-[10.5px] font-bold">
                    {t('Explorer les Testeurs', 'Explore Testers', 'اكتشف التسترات الأصلية')}
                  </span>
                  <div className="w-5 h-5 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111827] group-hover:bg-[#0284c7] group-hover:text-white transition-all duration-200">
                    <ChevronRight size={11} className="rtl:rotate-180" />
                  </div>
                </div>
              </div>

              <div className="relative w-[110px] h-[115px] shrink-0 flex items-center justify-center z-10">
                <Image
                  src="/images/flacon_dior_homme_intense.png"
                  alt={t('Testeurs de Parfums Authentiques', 'Authentic Perfume Testers', 'تسترات أصلية')}
                  fill
                  sizes="140px"
                  unoptimized
                  className="object-contain scale-105 group-hover:scale-115 group-hover:-translate-y-1 transition-all duration-300 ease-out"
                />
              </div>
            </Link>

            {/* 2. ORIGINALS */}
            <Link
              href={`/${locale}/parfums-originaux`}
              className="group relative rounded-2xl border border-[#E5D7F4] bg-gradient-to-b from-[#FAF7FD] to-[#EFE4FA] p-3 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md hover:border-[#9333ea]/50 active:scale-[0.98] transition-all duration-300 h-[206px]"
            >
              <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-purple-500/10 blur-xl pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="font-display-modern text-[13.5px] font-black tracking-[0.06em] uppercase text-[#111827] group-hover:text-[#9333ea] transition-colors">
                    {t('ORIGINAUX', 'ORIGINALS', 'عطور أصلية')}
                  </span>
                  <span className="text-[7.5px] font-bold uppercase tracking-wider text-[#9333ea] bg-white/95 border border-[#9333ea]/20 px-1.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    {t('100% Scellés', '100% Sealed', 'مختومة 100%')}
                  </span>
                </div>
                <p className="text-[9.5px] font-medium text-[#6B7280] leading-tight line-clamp-1">
                  {t('Blister d’origine & garantie', 'Factory sealed & verified', 'علب مختومة مع السلوفان')}
                </p>
              </div>

              <div className="relative w-full h-[115px] my-1 flex items-center justify-center z-10">
                <Image
                  src="/images/flacon_amouage_interlude.png"
                  alt={t('Parfums Originaux Scellés', 'Sealed Original Perfumes', 'عطور أصلية مختومة')}
                  fill
                  sizes="160px"
                  unoptimized
                  className="object-contain scale-105 group-hover:scale-115 group-hover:-translate-y-1 transition-all duration-300 ease-out"
                />
              </div>

              <div className="relative z-10 flex items-center justify-between pt-1 border-t border-black/5">
                <span className="text-[10px] font-bold text-[#111827] group-hover:text-[#9333ea] transition-colors">
                  {t('Explorer', 'Explore', 'تصفح الأصلية')}
                </span>
                <div className="w-5 h-5 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111827] group-hover:bg-[#9333ea] group-hover:text-white transition-all duration-200">
                  <ChevronRight size={11} className="rtl:rotate-180" />
                </div>
              </div>
            </Link>

            {/* 3. MASTER QUALITY */}
            <Link
              href={`/${locale}/master-quality`}
              className="group relative rounded-2xl border border-[#EDDBC6] bg-gradient-to-b from-[#FCFAF7] to-[#F7EDE1] p-3 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md hover:border-[#b45309]/50 active:scale-[0.98] transition-all duration-300 h-[206px]"
            >
              <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-amber-500/10 blur-xl pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="font-display-modern text-[13.5px] font-black tracking-[0.06em] uppercase text-[#111827] group-hover:text-[#b45309] transition-colors">
                    {t('MASTER QUALITÉ', 'MASTER QUALITY', 'ماستر كواليتي')}
                  </span>
                  <span className="text-[7.5px] font-bold uppercase tracking-wider text-[#b45309] bg-white/95 border border-amber-300/40 px-1.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    {t('Prix Doux', 'Great Value', 'سعر خاص')}
                  </span>
                </div>
                <p className="text-[9.5px] font-medium text-[#6B7280] leading-tight line-clamp-1">
                  {t('Inspiration 1:1 fidèle', '1:1 faithful scent profile', 'جودة عالية مطابقة')}
                </p>
              </div>

              <div className="relative w-full h-[115px] my-1 flex items-center justify-center z-10">
                <Image
                  src="/images/flacon_le_male_elixir.png"
                  alt={t('Parfums Master Qualité', 'Master Quality Perfumes', 'ماستر كواليتي')}
                  fill
                  sizes="160px"
                  unoptimized
                  className="object-contain scale-105 group-hover:scale-115 group-hover:-translate-y-1 transition-all duration-300 ease-out"
                />
              </div>

              <div className="relative z-10 flex items-center justify-between pt-1 border-t border-black/5">
                <span className="text-[10px] font-bold text-[#111827] group-hover:text-[#b45309] transition-colors">
                  {t('Explorer', 'Explore', 'تصفح ماستر كواليتي')}
                </span>
                <div className="w-5 h-5 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111827] group-hover:bg-[#b45309] group-hover:text-white transition-all duration-200">
                  <ChevronRight size={11} className="rtl:rotate-180" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================
          TRUST PILLARS: 4 REFINED COLUMNS
          ======================================================== */}
      <section className="px-4 py-6 bg-white border-y border-[#ECE7DC]">
        <div className="w-full">
          <div className="grid grid-cols-2 gap-y-5 gap-x-4">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-sky-50 text-[#0284c7] flex items-center justify-center shrink-0 mt-0.5">
                <Award size={14} />
              </div>
              <div>
                <span className="font-body-modern text-[11.5px] font-bold text-[#111827] block">
                  {t('Haute Qualité', 'Premium Quality', 'جودة أصلية')}
                </span>
                <span className="font-body-modern text-[10px] font-normal text-[#6B7280] block mt-0.5">
                  {t('100% Authentique garanti', '100% Authentic guaranteed', '100% عطور وتسترات أصلية')}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-sky-50 text-[#0284c7] flex items-center justify-center shrink-0 mt-0.5">
                <Truck size={14} />
              </div>
              <div>
                <span className="font-body-modern text-[11.5px] font-bold text-[#111827] block">
                  {t('Livraison Express', 'Express Delivery', 'توصيل سريع')}
                </span>
                <span className="font-body-modern text-[10px] font-normal text-[#6B7280] block mt-0.5">
                  {t('24–48h partout au Maroc', '24–48h across Morocco', '24–48 ساعة لكافة المدن')}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-sky-50 text-[#0284c7] flex items-center justify-center shrink-0 mt-0.5">
                <Banknote size={14} />
              </div>
              <div>
                <span className="font-body-modern text-[11.5px] font-bold text-[#111827] block">
                  {t('Paiement à la Réception', 'Cash on Delivery', 'دفع عند الاستلام')}
                </span>
                <span className="font-body-modern text-[10px] font-normal text-[#6B7280] block mt-0.5">
                  {t('Zéro avance exigée', 'Zero upfront payment', 'عاين قبل أداء درهم واحد')}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-sky-50 text-[#0284c7] flex items-center justify-center shrink-0 mt-0.5">
                <Headphones size={14} />
              </div>
              <div>
                <span className="font-body-modern text-[11.5px] font-bold text-[#111827] block">
                  {t("Conseil d'Experts", 'Expert Advice', 'استشارة الخبراء')}
                </span>
                <span className="font-body-modern text-[10px] font-normal text-[#6B7280] block mt-0.5">
                  {t('Assistance personnalisée', 'Personalized support', 'خدمة الزبناء رهن إشارتكم')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          RECENTLY VIEWED
          ======================================================== */}
      <div className="px-4 py-4">
        <RecentlyViewed />
      </div>
    </div>
  );
}
