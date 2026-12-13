'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Gift,
  Moon,
  ShoppingBag,
  Sun,
  Truck,
} from 'lucide-react';
import { formatMAD, type Product } from '@/lib/products';
import type { NewYearCampaignConfig } from '@/lib/campaignTypes';
import { useCart } from '@/context/CartContext';

interface NewYearShowcaseSectionsProps {
  locale: string;
  campaign: NewYearCampaignConfig;
  products: Product[];
}

export default function NewYearShowcaseSections({
  locale,
  campaign,
  products,
}: NewYearShowcaseSectionsProps) {
  const isAr = locale === 'ar';
  const isEn = locale === 'en';
  const { addToCart } = useCart();

  // Filter in-stock products with real photos for the Interactive Duo Builder
  const builderPool = useMemo(() => {
    return products
      .filter((p) => p.inStock !== false && Array.isArray(p.images) && p.images.length > 0)
      .slice(0, 36);
  }, [products]);

  const [genderTab, setGenderTab] = useState<'all' | 'men' | 'women' | 'unisex'>('all');
  const [slot1Id, setSlot1Id] = useState<number>(() => builderPool[0]?.id ?? 0);
  const [slot2Id, setSlot2Id] = useState<number>(() => builderPool[1]?.id ?? builderPool[0]?.id ?? 0);
  const [activeSlot, setActiveSlot] = useState<1 | 2>(1);
  const [duoAdded, setDuoAdded] = useState(false);

  const filteredPool = useMemo(() => {
    if (genderTab === 'all') return builderPool.slice(0, 12);
    return builderPool.filter((p) => p.gender === genderTab).slice(0, 12);
  }, [builderPool, genderTab]);

  const product1 = builderPool.find((p) => p.id === slot1Id) || builderPool[0];
  const product2 = builderPool.find((p) => p.id === slot2Id) || builderPool[1] || builderPool[0];

  const duoRawTotal = (product1?.price || 0) + (product2?.price || 0);
  const duoDiscount = Math.round(duoRawTotal * (campaign.duoDiscountPercent / 100));
  const duoFinalTotal = Math.max(0, duoRawTotal - duoDiscount);
  const totalSavingsWithShipping = duoDiscount + 35;

  const handleSelectBottle = (prod: Product) => {
    if (activeSlot === 1) {
      setSlot1Id(prod.id);
      setActiveSlot(2);
    } else {
      setSlot2Id(prod.id);
    }
  };

  const handleAddDuoToCart = () => {
    if (!product1 || !product2) return;
    addToCart(product1, 1);
    addToCart(product2, 1);
    setDuoAdded(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('openCart'));
    }
    setTimeout(() => setDuoAdded(false), 2400);
  };

  if (!campaign.enabled) return null;

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="bg-[#FAF9F6] text-[#0F172A]">
      {/* ── 1. THE 3-TIER NEW YEAR PRIVILEGE LADDER ── */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 border-b border-[#EAE5DC]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0284c7]">
              {isAr ? 'مزايا السنة الجديدة التلقائية' : isEn ? 'Automatic New Year Privileges' : 'Privilèges Nouvel An Automatiques'}
            </div>
            <h2 className="heading-font text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] mt-1">
              {isAr
                ? 'كلما زادت هديتك، زادت الامتيازات'
                : isEn
                ? 'Elevate your selection, unlock exclusive rewards'
                : 'Plus votre sélection s’enrichit, plus vos privilèges augmentent'}
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {isAr
              ? 'تُطبق تلقائياً في السلة بدون كود'
              : isEn
              ? 'Applied automatically in your bag — no code needed'
              : 'Appliqué automatiquement au panier · Sans code requis'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
          {/* Tier 1 */}
          <div className="rounded-2xl bg-white border border-[#E7E2D8] p-6 flex flex-col justify-between shadow-2xs">
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>01 · SOLO</span>
                <span>{isAr ? 'قنينة واحدة' : isEn ? '1 Bottle' : '1 Flacon'}</span>
              </div>
              <h3 className="text-lg font-extrabold text-[#0F172A] mt-2">
                {isAr ? 'إصدار الترحيب' : isEn ? 'Signature Gift Pouch' : 'Édition Découverte'}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {isAr
                  ? 'تغليف هدية أنيق مشمول مجاناً مع شحن سريع 24–48 ساعة ومعاينة قبل الدفع.'
                  : isEn
                  ? 'Complimentary New Year gift pouch included, plus 24–48h express dispatch with inspection before payment.'
                  : 'Pochette cadeau Nouvel An offerte, expédition express 24–48h et inspection du colis avant paiement.'}
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#F1EDE4] flex items-center justify-between text-xs font-bold text-slate-700">
              <span>{isAr ? 'ابتداءً من 299 درهم' : isEn ? 'From 299 MAD' : 'Dès 299 MAD'}</span>
              <span className="text-[#0284c7]">{isAr ? 'تغليف مجاني' : isEn ? 'Gift wrap free' : 'Pochette offerte'}</span>
            </div>
          </div>

          {/* Tier 2 — RECOMMENDED DUO */}
          <div className="relative rounded-2xl bg-[#070B14] text-white border border-[#C9B79C]/45 p-6 flex flex-col justify-between shadow-[0_20px_50px_-20px_rgba(7,11,20,0.55)]">
            <span className="absolute -top-3 right-5 rtl:right-auto rtl:left-5 px-3 py-0.5 rounded-full bg-[#0ea5e9] text-white text-[10px] font-extrabold uppercase tracking-[0.14em] shadow-sm">
              {isAr ? 'الأكثر اختياراً' : isEn ? 'Most Popular' : 'Recommandé'}
            </span>
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#C9B79C]">
                <span>02 · DUO RÉVEILLON</span>
                <span>{isAr ? 'عطران' : isEn ? '2 Bottles' : '2 Flacons'}</span>
              </div>
              <h3 className="text-xl font-extrabold text-white mt-2">
                {isAr
                  ? `خصم −${campaign.duoDiscountPercent}% + توصيل مجاني`
                  : isEn
                  ? `−${campaign.duoDiscountPercent}% + Free Shipping`
                  : `−${campaign.duoDiscountPercent}% + Livraison Offerte`}
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#38bdf8] shrink-0" />
                  <span>
                    {isAr
                      ? `تخفيض تلقائي ${campaign.duoDiscountPercent}% على السلة بالكامل`
                      : isEn
                      ? `Automatic ${campaign.duoDiscountPercent}% off your entire order`
                      : `Remise automatique de −${campaign.duoDiscountPercent}% sur tout le panier`}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#38bdf8] shrink-0" />
                  <span>
                    {isAr
                      ? 'توصيل سريع مجاني (توفير 35 درهم)'
                      : isEn
                      ? 'Free express courier across Morocco (−35 MAD)'
                      : 'Livraison express offerte partout au Maroc (−35 MAD)'}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#C9B79C] shrink-0" />
                  <span>
                    {isAr
                      ? 'ميني 5مل بخاخ مجاناً من اختيارك'
                      : isEn
                      ? '1 Free 5ml tester spray of your choice'
                      : '1 Miniature 5ml vaporisateur offerte au choix'}
                  </span>
                </li>
              </ul>
            </div>
            <a
              href="#duo-builder"
              className="mt-5 h-10 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>{isAr ? 'صمّم ثنائيك الآن' : isEn ? 'Compose My Duo' : 'Composer mon Duo'}</span>
              <ArrowRight size={13} className="rtl:rotate-180" />
            </a>
          </div>

          {/* Tier 3 — TRIO PRESTIGE */}
          <div className="rounded-2xl bg-white border border-[#E7E2D8] p-6 flex flex-col justify-between shadow-2xs">
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#0284c7]">
                <span>03 · TRIO PRESTIGE</span>
                <span>{isAr ? '3 عطور أو أكثر' : isEn ? '3+ Bottles' : '3+ Flacons'}</span>
              </div>
              <h3 className="text-lg font-extrabold text-[#0F172A] mt-2">
                {isAr
                  ? `خصم −${campaign.trioDiscountPercent}% + صندوق الهدايا الفاخر`
                  : isEn
                  ? `−${campaign.trioDiscountPercent}% + Prestige Gift Box`
                  : `−${campaign.trioDiscountPercent}% + Coffret Prestige`}
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#0284c7] shrink-0" />
                  <span>
                    {isAr
                      ? `تخفيض تلقائي ${campaign.trioDiscountPercent}% + توصيل مجاني`
                      : isEn
                      ? `Automatic ${campaign.trioDiscountPercent}% off + Free Express Delivery`
                      : `−${campaign.trioDiscountPercent}% automatique + Livraison offerte`}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="text-[#0284c7] shrink-0" />
                  <span>
                    {isAr
                      ? '2 ميني 5مل + علبة فاخرة وبطاقة إهداء'
                      : isEn
                      ? '2 Free 5ml sprays + Rigid New Year Box & Card'
                      : '2 Miniatures 5ml + Emballage prestige & carte'}
                  </span>
                </li>
              </ul>
            </div>
            <Link
              href={`/${locale}/shop`}
              className="mt-5 pt-4 border-t border-[#F1EDE4] flex items-center justify-between text-xs font-bold text-[#0F172A] hover:text-[#0284c7] transition-colors"
            >
              <span>{isAr ? 'تسوق 3 عطور' : isEn ? 'Shop 3 Fragrances' : 'Composer 3 flacons'}</span>
              <ArrowRight size={13} className="rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── 2. SHOP BY NEW YEAR MOMENT (CURATED OCCASION CARDS) ── */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 border-b border-[#EAE5DC]">
        <div className="mb-7">
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0284c7]">
            {isAr ? 'اختر حسب المناسبة' : isEn ? 'Curated By Moment' : 'Sélections par Moment'}
          </div>
          <h2 className="heading-font text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] mt-1">
            {isAr
              ? 'ثلاثة أجواء لبداية السنة الجديدة'
              : isEn
              ? 'Three olfactory moods for the New Year'
              : 'Trois univers pour célébrer la nouvelle année'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
          {[
            {
              href: `/${locale}/parfums-orientaux`,
              icon: Moon,
              tag: isAr ? 'سهرة رأس السنة' : isEn ? 'Midnight Soirée' : 'Nuit de Réveillon',
              title: isAr ? 'ثبات قوي وعنبر وعود' : isEn ? 'Intense Amber, Oud & Woods' : 'Sillages Intenses & Ambrés',
              desc: isAr
                ? 'عطور شتوية ساحرة تدوم طوال السهرة بعبق العود والعنبر والتوابل الدافئة.'
                : isEn
                ? 'Commanding winter fragrances crafted to linger well past midnight.'
                : 'Des accords d’oud, d’ambre et d’épices nobles conçus pour marquer les soirées d’hiver.',
              dark: true,
            },
            {
              href: `/${locale}/coffrets`,
              icon: Gift,
              tag: isAr ? 'هدية استثنائية' : isEn ? 'Effortless Gifting' : 'Cadeau d’Exception',
              title: isAr ? 'مجموعات وهدايا جاهزة' : isEn ? 'Ready-to-Gift Luxury Sets' : 'Coffrets & Valeurs Sûres',
              desc: isAr
                ? 'اختيارات مضمونة لإهداء من تحب مع تغليف فاخر وبطاقة إهداء مجانية.'
                : isEn
                ? 'Universally adored icons presented in complimentary New Year packaging.'
                : 'Les signatures les plus appréciées au Maroc, prêtes à offrir dans leur écrin Nouvel An.',
              dark: false,
            },
            {
              href: `/${locale}/testeurs`,
              icon: Sun,
              tag: isAr ? 'بصمة 2027' : isEn ? '2027 Signature' : 'Nouvelle Signature',
              title: isAr ? 'أرقى تيسترات الدار' : isEn ? 'Everyday Luxury Testers' : 'Testeurs de Haute Parfumerie',
              desc: isAr
                ? 'نفس العطر الأصلي 100% بأسعار ذكية ابتداءً من 299 درهم للاستعمال اليومي.'
                : isEn
                ? '100% authentic designer juices starting at 299 MAD for your daily signature.'
                : 'Le jus authentique des grandes maisons dès 299 MAD pour renouveler votre signature quotidienne.',
              dark: false,
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`group rounded-2xl p-6 border transition-all flex flex-col justify-between ${
                  m.dark
                    ? 'bg-[#070B14] text-white border-[#C9B79C]/35 hover:border-[#0ea5e9]'
                    : 'bg-white text-[#0F172A] border-[#E7E2D8] hover:border-[#0ea5e9] shadow-2xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                        m.dark ? 'text-[#C9B79C]' : 'text-[#0284c7]'
                      }`}
                    >
                      {m.tag}
                    </span>
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        m.dark
                          ? 'bg-white/[0.08] text-[#38bdf8]'
                          : 'bg-sky-50 text-[#0284c7] border border-sky-100'
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold tracking-tight">{m.title}</h3>
                  <p
                    className={`text-xs leading-relaxed mt-2 ${
                      m.dark ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {m.desc}
                  </p>
                </div>
                <div
                  className={`mt-5 pt-4 border-t flex items-center justify-between text-xs font-bold ${
                    m.dark
                      ? 'border-white/10 text-[#38bdf8]'
                      : 'border-[#F1EDE4] text-[#0F172A] group-hover:text-[#0284c7]'
                  }`}
                >
                  <span>{isAr ? 'استكشاف التشكيلة' : isEn ? 'Explore Edit' : 'Découvrir la sélection'}</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:rotate-180 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── 3. INTERACTIVE 2-SLOT "COMPOSEZ VOTRE DUO RÉVEILLON" BUILDER ── */}
      {builderPool.length >= 2 && product1 && product2 && (
        <section
          id="duo-builder"
          className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 scroll-mt-24"
        >
          <div className="rounded-[28px] bg-white border border-[#E5E0D6] shadow-[0_20px_60px_-28px_rgba(15,23,42,0.12)] overflow-hidden">
            {/* Builder Top Header */}
            <div className="px-5 sm:px-8 py-6 bg-[#070B14] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C9B79C]/25">
              <div>
                <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C9B79C]">
                  <span>{isAr ? 'منشئ الثنائي التفاعلي' : isEn ? 'Interactive Duo Studio' : 'Atelier Duo Nouvel An'}</span>
                </div>
                <h2 className="heading-font text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-1">
                  {isAr
                    ? `اختر عطرين واحصل على خصم ${campaign.duoDiscountPercent}% + توصيل مجاني + ميني 5مل`
                    : isEn
                    ? `Pick any 2 bottles — save ${campaign.duoDiscountPercent}% + Free Delivery + 5ml Gift`
                    : `Composez votre Duo — −${campaign.duoDiscountPercent}% + Livraison offerte + Miniature 5ml`}
                </h2>
              </div>

              {/* Category Filter Pills */}
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.08] border border-white/10 self-start lg:self-auto">
                {(
                  [
                    { id: 'all', fr: 'Tous', en: 'All', ar: 'الكل' },
                    { id: 'men', fr: 'Homme', en: 'Men', ar: 'رجالي' },
                    { id: 'women', fr: 'Femme', en: 'Women', ar: 'نسائي' },
                    { id: 'unisex', fr: 'Mixte', en: 'Unisex', ar: 'للجنسين' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGenderTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      genderTab === tab.id
                        ? 'bg-[#0ea5e9] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {isAr ? tab.ar : isEn ? tab.en : tab.fr}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left 7 Cols: Clickable Bottle Picker Grid */}
              <div className="lg:col-span-7 p-5 sm:p-7 border-b lg:border-b-0 lg:border-r border-[#EAE5DC]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold text-slate-700">
                    {isAr
                      ? `اختر القنينة رقم ${activeSlot} من القائمة :`
                      : isEn
                      ? `Selecting Bottle #${activeSlot}:`
                      : `Sélection du Flacon N°${activeSlot} :`}
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    {([1, 2] as const).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setActiveSlot(slot)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                          activeSlot === slot
                            ? 'bg-[#0ea5e9] text-white border-[#0ea5e9]'
                            : 'bg-[#FAF9F6] text-slate-600 border-[#E5E0D6]'
                        }`}
                      >
                        {isAr ? `عطر ${slot}` : isEn ? `Bottle ${slot}` : `Flacon ${slot}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[370px] overflow-y-auto pr-1">
                  {filteredPool.map((p) => {
                    const isPicked1 = p.id === product1.id;
                    const isPicked2 = p.id === product2.id;
                    const isPicked = isPicked1 || isPicked2;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectBottle(p)}
                        className={`relative text-left rtl:text-right p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isPicked
                            ? 'border-[#0ea5e9] bg-sky-50/50 ring-1 ring-[#0ea5e9]/30'
                            : 'border-[#EAE5DC] bg-[#FAF9F6]/60 hover:border-[#0ea5e9]/50 hover:bg-white'
                        }`}
                      >
                        {isPicked && (
                          <span className="absolute top-2 right-2 rtl:right-auto rtl:left-2 z-10 px-1.5 py-0.5 rounded-md bg-[#0ea5e9] text-white text-[9px] font-extrabold">
                            {isPicked1 && isPicked2 ? '×2' : isPicked1 ? 'N°1' : 'N°2'}
                          </span>
                        )}
                        <div className="relative w-full h-24 bg-white rounded-xl overflow-hidden mb-2">
                          <Image
                            src={p.images[0]}
                            alt={p.name}
                            fill
                            sizes="150px"
                            className="object-contain p-1.5 mix-blend-multiply"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 truncate">
                            {p.brandLabel || p.brand}
                          </div>
                          <div className="text-xs font-bold text-[#0F172A] line-clamp-1 mt-0.5">
                            {p.name}
                          </div>
                          <div className="text-[11.5px] font-extrabold font-mono text-[#0284c7] mt-1 tabular-nums" dir="ltr">
                            {formatMAD(p.price)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 Cols: Live Duo Summary & 1-Click Add to Bag */}
              <div className="lg:col-span-5 p-5 sm:p-7 bg-[#FAF9F6]/70 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                    {isAr ? 'ملخص ثنائي السنة الجديدة' : isEn ? 'Your Curated Duo Summary' : 'Votre Duo Sélectionné'}
                  </div>

                  {[
                    { num: 1 as const, item: product1 },
                    { num: 2 as const, item: product2 },
                  ].map(({ num, item }) => (
                    <div
                      key={num}
                      onClick={() => setActiveSlot(num)}
                      className={`p-3 rounded-2xl bg-white border flex items-center gap-3 cursor-pointer transition-all ${
                        activeSlot === num
                          ? 'border-[#0ea5e9] shadow-xs'
                          : 'border-[#E5E0D6] hover:border-slate-300'
                      }`}
                    >
                      <div className="relative w-12 h-12 rounded-xl bg-[#FAF9F6] border border-[#EAE5DC] shrink-0 overflow-hidden">
                        <Image
                          src={item.images[0]}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-contain p-1 mix-blend-multiply"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[9.5px] font-bold uppercase text-[#0284c7]">
                          {isAr ? `العطر رقم ${num}` : isEn ? `Bottle #${num}` : `Flacon N°${num}`} ·{' '}
                          {item.brandLabel || item.brand}
                        </div>
                        <div className="text-xs font-extrabold text-[#0F172A] truncate">
                          {item.name}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-700 shrink-0 tabular-nums" dir="ltr">
                        {formatMAD(item.price)}
                      </span>
                    </div>
                  ))}

                  {/* Unlocked Perks Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10.5px] font-bold">
                      <Truck size={11} />
                      <span>{isAr ? 'توصيل مجاني' : isEn ? 'Free Shipping' : 'Livraison Offerte'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-[#0284c7] border border-sky-200/80 text-[10.5px] font-bold">
                      <Gift size={11} />
                      <span>{isAr ? 'ميني 5مل هدية' : isEn ? 'Free 5ml Gift' : 'Miniature 5ml Offerte'}</span>
                    </span>
                  </div>
                </div>

                {/* Price Breakdown & CTA */}
                <div className="pt-4 border-t border-[#E5E0D6] space-y-3.5">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {isAr ? 'المجموع بعد خصم الثنائي' : isEn ? 'Duo Privilege Total' : 'Total Duo Nouvel An'}
                      </div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-2xl font-black font-mono text-[#0F172A] tabular-nums" dir="ltr">
                          {formatMAD(duoFinalTotal)}
                        </span>
                        <span className="text-xs font-mono text-slate-400 line-through tabular-nums" dir="ltr">
                          {formatMAD(duoRawTotal)}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-sky-500/12 text-[#0284c7] text-[11px] font-extrabold tabular-nums">
                      {isAr
                        ? `وفّرت ${formatMAD(totalSavingsWithShipping)}`
                        : isEn
                        ? `You save ${formatMAD(totalSavingsWithShipping)}`
                        : `−${formatMAD(totalSavingsWithShipping)} d'avantages`}
                    </span>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleAddDuoToCart}
                    className="w-full h-12 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.08em] flex items-center justify-center gap-2 shadow-[0_12px_26px_-8px_rgba(14,165,233,0.65)] transition-colors cursor-pointer"
                  >
                    {duoAdded ? (
                      <>
                        <Check size={16} strokeWidth={2.6} />
                        <span>{isAr ? 'تمت إضافة الثنائي للسلة' : isEn ? 'Duo Added to Bag' : 'Duo ajouté au panier'}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={15} />
                        <span>
                          {isAr
                            ? `أضف هذا الثنائي للسلة (−${campaign.duoDiscountPercent}%)`
                            : isEn
                            ? `Add This Duo to Bag (−${campaign.duoDiscountPercent}%)`
                            : `Ajouter ce Duo au Panier (−${campaign.duoDiscountPercent}%)`}
                        </span>
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
