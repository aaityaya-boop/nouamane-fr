'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, Banknote, Gift, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import DropDesktop from './DropDesktop';
import type { Product } from '@/lib/products';
import type { NoelEventPhase } from '@/lib/noelEventTypes';
import WinterAmbience from './WinterAmbience';
import { SaleCountdown, SaleTicker, discountOf } from './NoelPieces';
import { getNoelCopy, noelFaq } from './noelCopy';
import { useCountdown } from './CampaignPieces';
import type { EventTexts } from '@/lib/noelEventTypes';
import { useSeasonClass } from './snowPreference';
import { SEASONAL_DESIGN_ENABLED } from '@/lib/seasonalTheme';
import './newyear.css';

const CartDrawer = dynamic(() => import('@/components/CartDrawer'), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;

type Tab = 'all' | 'women' | 'men' | 'unisex' | 'coffrets';
type Sort = 'discount' | 'priceAsc' | 'priceDesc';

export default function NoelEventPage({
  locale,
  phase,
  preview,
  startDate,
  endDate,
  deals,
  plannedPct,
  headlineFloor = 0,
  texts,
  drop,
  wheelEnabled = false,
}: {
  locale: string;
  phase: NoelEventPhase;
  preview: boolean;
  startDate: string;
  endDate: string;
  deals: Product[];
  plannedPct: number;
  /** The headline never shows less than this (the default discount set in the admin). */
  headlineFloor?: number;
  texts?: EventTexts;
  /** The products joining the sale today (null outside the event days). */
  drop?: { products: Product[]; day: number; total: number; perDay: number; nextAt: string | null } | null;
  /** Adds the wheel question to the FAQ. */
  wheelEnabled?: boolean;
}) {
  const t = getNoelCopy(locale, { startDate, endDate, texts });
  const dropLeft = useCountdown(drop?.nextAt ?? '');
  const two = (n: number) => String(n).padStart(2, '0');
  const dayUnit = locale === 'ar' ? 'ي' : locale === 'en' ? 'd' : 'j';
  const nextDrop = dropLeft
    ? `${dropLeft.d ? `${dropLeft.d}${dayUnit} ` : ''}${two(dropLeft.h)}:${two(dropLeft.m)}:${two(dropLeft.s)}`
    : '';
  const reduce = useReducedMotion();
  const live = phase === 'live';
  useSeasonClass(SEASONAL_DESIGN_ENABLED && (live || phase === 'upcoming'), preview);

  const open = live || phase === 'upcoming';
  const maxPct = deals.reduce((m, p) => Math.max(m, discountOf(p)), 0);
  const headlinePct = Math.max(headlineFloor, live ? maxPct || plannedPct : plannedPct);
  const withPct = (text: string) => text.replaceAll('{pct}', String(headlinePct));
  const faq = noelFaq(t, headlinePct, wheelEnabled);

  const [tab, setTab] = useState<Tab>('all');
  const [sort, setSort] = useState<Sort>('discount');
  const inTab = (p: Product, k: Tab) =>
    k === 'all'
      ? true
      : k === 'coffrets'
      ? p.subcategory === 'coffrets'
      : p.subcategory !== 'coffrets' && p.gender === k;
  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: 0, women: 0, men: 0, unisex: 0, coffrets: 0 };
    for (const p of deals) (Object.keys(c) as Tab[]).forEach((k) => inTab(p, k) && c[k]++);
    return c;
  }, [deals]);
  const shown = useMemo(() => {
    const list = deals.filter((p) => inTab(p, tab));
    return list.sort((a, b) =>
      sort === 'priceAsc' ? a.price - b.price : sort === 'priceDesc' ? b.price - a.price : discountOf(b) - discountOf(a)
    );
  }, [deals, tab, sort]);

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: EASE },
        };
  const reveal = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 30 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-80px' },
        transition: { duration: 0.9, ease: EASE },
      };

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <Header />

      {/* ===================== HERO: the big sale ===================== */}
      <section data-ny-giftbox className="relative overflow-hidden bg-[#b5122f] text-white">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(60% 80% at 0% 0%, rgba(255,255,255,0.14) 0%, transparent 60%), radial-gradient(50% 70% at 100% 100%, rgba(80,0,15,0.45) 0%, transparent 65%)',
          }}
          aria-hidden="true"
        />
        <WinterAmbience mode="contained" tone="dark" density={0.45} />

        <div className="relative z-[2] max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 xl:ps-[104px] pt-[104px] sm:pt-[124px] lg:pt-[140px] pb-12 sm:pb-16 lg:pb-20">
          {/* gift ribbon running down the left side of the box */}
          <span className="gift-v-ribbon" aria-hidden="true" />
          <motion.div {...rise(0.1)} className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="bg-white text-[#b5122f] rounded-full px-3.5 py-1.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.16em]">
                {t.eventName}
              </span>
              {/* letter-spacing on the spans: the global h1 rule would override it on the h1 */}
              <h1 className="text-[11px] sm:text-[13px] font-extrabold uppercase text-white/85">
                <span className="tracking-[0.16em]">{t.seoH1}</span>
                <span className="tracking-[0.16em] text-white/60"> · {t.dates}</span>
              </h1>
            </div>
            {open && (
              <span className="hidden sm:inline-flex items-center gap-2 border-2 border-white/80 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em]">
                {live ? t.liveNow : t.openingOn}
              </span>
            )}
          </motion.div>

          <div className="gift-h-ribbon" aria-hidden="true">
            <span className="gift-h-ribbon-band" />
          </div>

          {open ? (
            <div className="mt-7 sm:mt-10 grid xl:grid-cols-[1.05fr_0.95fr] gap-10 xl:gap-14 items-end">
              <div>
                <motion.p {...rise(0.18)} className="text-[16px] sm:text-[22px] font-extrabold uppercase tracking-[0.12em] text-white/90">
                  {t.upTo}
                </motion.p>
                <motion.p
                  {...rise(0.24)}
                  className="mt-1 text-[112px] min-[400px]:text-[128px] sm:text-[200px] xl:text-[180px] min-[1440px]:text-[200px] font-extrabold leading-[0.82] tracking-[-0.065em]"
                  dir="ltr"
                  style={{ textAlign: locale === 'ar' ? 'right' : 'left' }}
                >
                  −{headlinePct}%
                </motion.p>
                <motion.h2
                  {...rise(0.32)}
                  className="mt-5 sm:mt-7 text-[28px] sm:text-[40px] lg:text-[46px] xl:text-[40px] min-[1440px]:text-[46px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
                >
                  {t.headlineA}
                  <br />
                  <span className="text-[#bae6fd]">{t.headlineB}</span>
                </motion.h2>
                <motion.p {...rise(0.38)} className="mt-4 max-w-[560px] text-[14px] sm:text-[16px] font-medium leading-relaxed text-white/85">
                  {t.intro}
                </motion.p>
              </div>

              <div className="xl:pb-3">
                <motion.div {...rise(0.42)}>
                  <SaleCountdown target={live ? endDate : startDate} label={live ? t.endsIn : t.startsIn} t={t} />
                </motion.div>
                <motion.div {...rise(0.5)} className="mt-8 sm:mt-10 grid sm:flex gap-3">
                  {deals.length === 0 && (
                    <Link
                      href={`/${locale}/shop`}
                      className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white text-[#b5122f] px-8 py-4 sm:py-[18px] text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em] shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5"
                    >
                      <ShoppingBag size={18} />
                      {t.shopNow}
                      <ArrowRight size={18} className="rtl:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </Link>
                  )}
                  {deals.length > 0 && (
                    <a
                      href="#offres"
                      className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white text-[#b5122f] px-8 py-4 sm:py-[18px] text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em] shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5"
                    >
                      {live ? t.seeAll : t.discover}
                      <ArrowDown size={18} className="transition-transform group-hover:translate-y-0.5" />
                    </a>
                  )}
                  <Link
                    href={`/${locale}/coffrets`}
                    className="inline-flex items-center justify-center gap-2.5 rounded-full border-2 border-white text-white px-7 py-[14px] sm:py-4 text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em] transition-colors hover:bg-white hover:text-[#b5122f]"
                  >
                    <Gift size={17} />
                    {t.gifts}
                  </Link>
                </motion.div>
              </div>
            </div>
          ) : (
            <div className="mt-10 sm:mt-14 max-w-[760px]">
              <motion.h2 {...rise(0.2)} className="text-[34px] sm:text-[56px] lg:text-[64px] font-extrabold uppercase leading-[0.98] tracking-[-0.03em]">
                {t.headlineA}
                <br />
                <span className="text-[#bae6fd]">{t.headlineB}</span>
              </motion.h2>
              <motion.p {...rise(0.3)} className="mt-5 text-[15px] sm:text-[18px] font-medium leading-relaxed text-white/85">
                {phase === 'ended' ? t.ended : t.soon}
              </motion.p>
              <motion.div {...rise(0.4)} className="mt-8">
                <Link
                  href={`/${locale}/shop`}
                  className="inline-flex items-center gap-2.5 rounded-full bg-white text-[#b5122f] px-8 py-4 text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em]"
                >
                  {t.backToShop}
                  <ArrowRight size={18} className="rtl:rotate-180" />
                </Link>
              </motion.div>
            </div>
          )}
        </div>
      </section>

      <SaleTicker items={[open ? `${t.upTo} −${headlinePct}%` : t.eventName, ...t.services, t.band[4] ?? '', t.dates].filter(Boolean)} />

      {/* ===================== PROMISES ===================== */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 pt-12 sm:pt-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
          {t.promises.map(([title, text], i) => {
            const Icon = [ShieldCheck, Truck, Banknote][i];
            return (
              <motion.div
                key={title}
                {...reveal}
                transition={reduce ? undefined : { duration: 0.8, delay: i * 0.08, ease: EASE }}
                className="flex items-start gap-4 rounded-2xl bg-white border border-[#EFE7E1] px-5 py-5 shadow-[0_10px_30px_-22px_rgba(181,18,47,0.5)]"
              >
                <span className="shrink-0 w-11 h-11 rounded-xl bg-[#b5122f] text-white flex items-center justify-center">
                  <Icon size={20} />
                </span>
                <div>
                  <p className="text-[13.5px] font-extrabold uppercase tracking-[0.04em] text-[#111827]">{title}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{text}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ===================== SHOP WHILE WAITING ===================== */}
      {deals.length === 0 && (
        <section id="boutique" className="scroll-mt-20 max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 mt-14 sm:mt-20">
          <motion.div {...reveal} className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#b5122f]">{phase === 'ended' ? t.eventName : t.waitKicker}</p>
              <h2 className="mt-1.5 text-[28px] sm:text-[44px] font-extrabold uppercase leading-none tracking-[-0.025em] text-[#111827]">{t.waitTitle}</h2>
              <p className="mt-2.5 max-w-[620px] text-[13.5px] sm:text-[14.5px] leading-relaxed text-slate-500">{t.waitText}</p>
            </div>
            <Link
              href={`/${locale}/shop`}
              className="shrink-0 self-start lg:self-auto inline-flex items-center gap-2.5 rounded-full bg-[#b5122f] text-white px-7 py-4 text-[12.5px] font-extrabold uppercase tracking-[0.08em] shadow-[0_14px_30px_-14px_rgba(181,18,47,0.8)] transition-transform hover:-translate-y-0.5"
            >
              {t.backToShop}
              <ArrowRight size={17} className="rtl:rotate-180" />
            </Link>
          </motion.div>
          <div className="mt-7 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {t.shopCats.map(([label, path, sub], i) => (
              <Link
                key={path}
                href={`/${locale}${path}`}
                className={`noel-shopcat group relative overflow-hidden rounded-[22px] p-5 sm:p-6 min-h-[150px] sm:min-h-[180px] flex flex-col justify-between ${i === 0 ? 'col-span-2 md:col-span-1' : ''}`}
              >
                <span className="text-[11px] font-semibold text-white/75">{sub}</span>
                <span className="flex items-end justify-between gap-3">
                  <span className="text-[20px] sm:text-[24px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em] text-white">{label}</span>
                  <span className="shrink-0 w-10 h-10 rounded-full bg-white text-[#b5122f] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                    <ArrowRight size={17} className="rtl:rotate-180" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ===================== THE DROP OF THE DAY ===================== */}
      {open && drop && (
        <section id="drop-du-jour" className="scroll-mt-20 max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 mt-14 sm:mt-20">
          <motion.div {...reveal} className="rounded-[28px] bg-white border border-[#EFE7E1] p-5 sm:p-8 shadow-[0_24px_60px_-40px_rgba(181,18,47,0.55)]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#b5122f]">
                  {t.dropKicker} · {t.dropDay(drop.day, drop.total)}
                </p>
                <h2 className="mt-1.5 text-[28px] sm:text-[44px] font-extrabold uppercase leading-none tracking-[-0.025em] text-[#111827]">{t.dropTitle}</h2>
                <p className="mt-2.5 max-w-[620px] text-[13.5px] sm:text-[14.5px] leading-relaxed text-slate-500">{t.dropText(drop.perDay)}</p>
              </div>
              <div className="shrink-0 rounded-2xl bg-[#b5122f] text-white px-5 py-4 min-w-[220px]">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-white/75">{!drop.nextAt ? t.dropLast : live ? t.dropNext : t.dropFirst}</p>
                {drop.nextAt && (
                  <p className="mt-1 text-[28px] font-extrabold tabular-nums tracking-[-0.02em]" dir="ltr" role="timer" aria-live="off">
                    {nextDrop || '--:--:--'}
                  </p>
                )}
              </div>
            </div>
            {/* the days of the event, today highlighted */}
            <div className="mt-6 flex gap-1.5" aria-hidden="true">
              {Array.from({ length: drop.total }, (_, k) => (
                <span key={k} className="flex-1 min-w-0">
                  <span
                    className={`block h-1.5 rounded-full ${k + 1 < drop.day ? 'bg-[#b5122f]/35' : k + 1 === drop.day ? 'bg-[#b5122f]' : 'bg-[#f1ebe5]'}`}
                  />
                  {/* computers: the date under each day */}
                  <span
                    className={`mt-2 hidden lg:block text-center text-[10.5px] tabular-nums ${k + 1 === drop.day ? 'font-extrabold text-[#b5122f]' : 'font-semibold text-slate-400'}`}
                  >
                    {new Date(Date.parse(startDate) + k * 86_400_000).getUTCDate()}
                  </span>
                </span>
              ))}
            </div>
            {drop.products.length > 0 ? (
              <>
                {/* phones and tablets: the product cards */}
                <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:hidden">
                  {drop.products.map((p) => (
                    <ProductCard key={p.slug} product={p} />
                  ))}
                </div>
                {/* computers: the best deal as a feature, the others as rows */}
                <div className="mt-7 hidden lg:block">
                  <DropDesktop products={drop.products} locale={locale} />
                </div>
              </>
            ) : (
              <p className="mt-6 rounded-2xl bg-[#faf7f4] px-5 py-8 text-center text-[14px] text-slate-500">{t.dropSoon}</p>
            )}
          </motion.div>
        </section>
      )}

      {/* ===================== THE OFFERS ===================== */}
      {open && deals.length > 0 && (
        <section id="offres" data-ny-stage="bleed" className="scroll-mt-20 max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 mt-14 sm:mt-20 py-14 sm:py-16">
          <motion.div {...reveal} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#b5122f]">{t.railKicker}</p>
              <h2 className="mt-1.5 text-[28px] sm:text-[44px] font-extrabold uppercase leading-none tracking-[-0.025em] text-[#111827]">{live ? t.railTitle : t.teaserTitle}</h2>
              <p className="mt-2 text-[13px] font-semibold text-slate-500">
                {t.productsCount(deals.length)} · {t.limited}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-slate-600">
              <span className="sr-only sm:not-sr-only">↕</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="rounded-full border-2 border-[#111827] bg-white px-4 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]/40"
              >
                <option value="discount">{t.sort.discount}</option>
                <option value="priceAsc">{t.sort.priceAsc}</option>
                <option value="priceDesc">{t.sort.priceDesc}</option>
              </select>
            </label>
          </motion.div>

          {/* sticky filter tabs */}
          <div className="sticky top-[64px] sm:top-[72px] z-20 -mx-4 sm:mx-0 mt-6 px-4 sm:px-0 py-3 bg-[#e9f0f6]/90 backdrop-blur-md">
            <div className="flex gap-2 overflow-x-auto no-scrollbar" role="tablist">
              {(Object.keys(t.tabs) as Tab[])
                .filter((k) => k === 'all' || counts[k] > 0)
                .map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={tab === k}
                    onClick={() => setTab(k)}
                    className={`shrink-0 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.04em] transition-colors cursor-pointer ${
                      tab === k ? 'bg-[#b5122f] text-white shadow-[0_8px_20px_-10px_rgba(181,18,47,0.8)]' : 'bg-white text-slate-700 border border-[#E5DFD3] hover:border-[#b5122f]/40'
                    }`}
                  >
                    {t.tabs[k]}
                    <span className={`text-[10.5px] tabular-nums ${tab === k ? 'text-white/75' : 'text-slate-400'}`}>{counts[k]}</span>
                  </button>
                ))}
            </div>
          </div>

          {shown.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {shown.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          ) : (
            <p className="mt-10 text-center text-[14px] text-slate-500">{t.emptyTab}</p>
          )}
        </section>
      )}

      {/* ===================== GIFT GUIDE ===================== */}
      {phase !== 'ended' && (
        <section id="guide-cadeaux" className="scroll-mt-20 max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 pt-20 sm:pt-24">
          <motion.div {...reveal} className="max-w-[860px]">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#b5122f]">{t.guideKicker}</p>
            <h2 className="mt-1.5 text-[28px] sm:text-[44px] font-extrabold uppercase leading-none tracking-[-0.025em] text-[#111827]">{t.guideTitle}</h2>
            <p className="mt-5 text-[15px] sm:text-[16px] leading-relaxed text-slate-600">{withPct(t.guideIntro)}</p>
          </motion.div>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {t.guideIdeas.map(([title, text, href], i) => (
              <motion.div key={href} {...reveal} transition={reduce ? undefined : { duration: 0.8, delay: i * 0.06, ease: EASE }}>
                <Link
                  href={`/${locale}${href}`}
                  className="group flex h-full flex-col rounded-2xl bg-white border border-[#EFE7E1] px-5 py-5 transition-colors hover:border-[#b5122f]"
                >
                  <span className="flex items-center justify-between gap-3 text-[15px] font-extrabold uppercase tracking-[0.04em] text-[#111827]">
                    {title}
                    <ArrowRight size={17} className="shrink-0 text-[#b5122f] transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                  </span>
                  <span className="mt-2 text-[13px] leading-relaxed text-slate-500">{text}</span>
                </Link>
              </motion.div>
            ))}
          </div>
          <motion.div {...reveal} className="mt-4 flex items-start gap-4 rounded-2xl bg-[#b5122f]/[0.04] border border-[#b5122f]/15 px-5 py-5">
            <span className="shrink-0 w-11 h-11 rounded-xl bg-[#b5122f] text-white flex items-center justify-center">
              <Truck size={20} />
            </span>
            <div className="text-[13.5px] leading-relaxed text-slate-600">
              <p>{t.guideDelivery}</p>
              <p className="mt-1 font-bold text-[#111827]">{t.guideTip}</p>
            </div>
          </motion.div>
        </section>
      )}

      {/* ===================== FAQ ===================== */}
      <section className="max-w-[860px] mx-auto px-4 sm:px-8 pt-20 sm:pt-24">
        <motion.h2 {...reveal} className="text-center text-[26px] sm:text-[36px] font-extrabold uppercase tracking-[-0.02em] text-[#111827]">
          {t.faqTitle}
        </motion.h2>
        <div className="mt-8 divide-y divide-[#EBE4DA] border-y border-[#EBE4DA]">
          {faq.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-bold text-[#111827]">
                {q}
                <Plus size={18} className="shrink-0 text-[#b5122f] transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="mt-3 text-[14px] leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ===================== CLOSING ===================== */}
      <section className="pt-20 sm:pt-24">
        <div className="relative overflow-hidden bg-[#b5122f] text-white">
          <WinterAmbience mode="contained" tone="dark" density={0.35} />
          <motion.div {...reveal} className="relative z-[2] max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 grid lg:grid-cols-[1fr_auto] gap-8 lg:gap-14 items-center">
            <div>
              <h2 className="text-[32px] sm:text-[52px] font-extrabold uppercase leading-[0.98] tracking-[-0.03em]">{t.closingTitle}</h2>
              <p className="mt-3 text-[14px] sm:text-[16px] font-medium text-white/85">{live ? t.closingText : phase === 'ended' ? t.ended : t.soon}</p>
            </div>
            <div className="flex flex-col gap-6">
              {open && <SaleCountdown target={live ? endDate : startDate} label={live ? t.endsIn : t.startsIn} t={t} />}
              {open && deals.length > 0 ? (
                <a
                  href="#offres"
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-white text-[#b5122f] px-8 py-4 text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em] self-start"
                >
                  {live ? t.seeAll : t.discover}
                  <ArrowRight size={18} className="-rotate-90" />
                </a>
              ) : (
                <Link
                  href={`/${locale}/shop`}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-white text-[#b5122f] px-8 py-4 text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em] self-start"
                >
                  {t.backToShop}
                  <ArrowRight size={18} className="rtl:rotate-180" />
                </Link>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
      <CartDrawer />
    </div>
  );
}
