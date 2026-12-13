'use client';

import { useId } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Gift } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import type { Product } from '@/lib/products';
import WinterAmbience from './WinterAmbience';
import { SaleCountdown, SaleTicker, discountOf } from './NoelPieces';
import { getNoelCopy } from './noelCopy';
import './newyear.css';
import { noelQs, useSeason } from './seasonalStore';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Homepage block for "Les Fêtes NAY" in a bold big-sale style: a full-width solid red
 * block with a giant discount, a giant countdown and strong white buttons, a white
 * ticker underneath, then the real offers.
 */
export default function NoelDealsSection({
  locale,
  products,
  stage,
  startDate,
  endDate,
  plannedPct,
  showBanner = true,
}: {
  locale: string;
  products: Product[];
  stage: 'upcoming' | 'live';
  startDate: string;
  endDate: string;
  plannedPct: number;
  /** false when the event hero already shows the offer and the countdown. */
  showBanner?: boolean;
}) {
  const season = useSeason(); // re-render when the season (and preview) loads, for event links
  const t = getNoelCopy(locale, season);
  const titleId = useId();
  const reduce = useReducedMotion();
  const live = stage === 'live';
  const pct = live ? products.reduce((m, p) => Math.max(m, discountOf(p)), 0) || plannedPct : plannedPct;
  const rail = products.slice(0, 8);

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-60px' },
          transition: { duration: 0.8, delay, ease: EASE },
        };

  return (
    <section aria-labelledby={titleId} data-noel-deals className="relative">
      {/* ================= The red block ================= */}
      {showBanner && (<>
      <div className="relative overflow-hidden bg-[#b5122f] text-white">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(60% 80% at 0% 0%, rgba(255,255,255,0.14) 0%, transparent 60%), radial-gradient(50% 70% at 100% 100%, rgba(80,0,15,0.45) 0%, transparent 65%)',
          }}
          aria-hidden="true"
        />
        <WinterAmbience mode="contained" tone="dark" density={0.3} />

        <div className="relative z-[2] max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 sm:pt-14 lg:pt-16 pb-10 sm:pb-14 lg:pb-16">
          {/* top row */}
          <motion.div {...rise(0)} className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="bg-white text-[#b5122f] rounded-full px-3.5 py-1.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.16em]">
                {t.eventName}
              </span>
              <span className="text-[11px] sm:text-[13px] font-extrabold uppercase tracking-[0.16em] text-white/85">{t.dates}</span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-2 border-2 border-white/80 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em]">
              {live ? t.liveNow : t.openingOn}
            </span>
          </motion.div>

          <div className="mt-8 sm:mt-10 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-14 items-end">
            {/* the offer */}
            <div>
              <motion.p {...rise(0.08)} className="text-[16px] sm:text-[22px] font-extrabold uppercase tracking-[0.12em] text-white/90">
                {t.upTo}
              </motion.p>
              <motion.p
                {...rise(0.14)}
                className="mt-1 text-[112px] min-[400px]:text-[128px] sm:text-[190px] lg:text-[220px] font-extrabold leading-[0.82] tracking-[-0.065em]"
                dir="ltr"
                style={{ textAlign: locale === 'ar' ? 'right' : 'left' }}
              >
                −{pct}%
              </motion.p>
              <motion.h2
                {...rise(0.22)}
                id={titleId}
                className="mt-5 sm:mt-6 text-[24px] sm:text-[34px] lg:text-[38px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
              >
                {t.headlineA}
                <br />
                <span className="text-[#bae6fd]">{t.headlineB}</span>
              </motion.h2>
              <motion.p {...rise(0.28)} className="mt-3 text-[13px] sm:text-[15px] font-semibold text-white/80">
                {t.lockupSub}
              </motion.p>
            </div>

            {/* the clock and the buttons */}
            <div className="lg:pb-2">
              <motion.div {...rise(0.3)}>
                <SaleCountdown target={live ? endDate : startDate} label={live ? t.endsIn : t.startsIn} t={t} />
              </motion.div>
              <motion.div {...rise(0.38)} className="mt-8 sm:mt-10 grid sm:flex gap-3">
                <Link
                  href={`/${locale}/noel${noelQs()}`}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white text-[#b5122f] px-8 py-4 sm:py-[18px] text-[13px] sm:text-[14px] font-extrabold uppercase tracking-[0.08em] shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5"
                >
                  {live ? t.seeAll : t.discover}
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </Link>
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
        </div>
      </div>

      <SaleTicker items={[`${t.upTo} −${pct}%`, ...t.services, t.band[4] ?? '', t.dates].filter(Boolean)} />
      </>)}

      {/* ================= The offers ================= */}
      {rail.length > 0 && (
        <div data-ny-stage="bleed" className="max-w-[1320px] mx-auto px-3.5 sm:px-6 py-12 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#b5122f]">{t.railKicker}</p>
              <h3 className="mt-1.5 text-[26px] sm:text-[38px] font-extrabold uppercase leading-none tracking-[-0.025em] text-[#111827]">
                {live ? t.railTitle : t.teaserTitle}
              </h3>
              <p className="mt-2 text-[13px] font-semibold text-slate-500">{t.productsCount(products.length)}</p>
            </div>
            <Link
              href={`/${locale}/noel${noelQs()}`}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#b5122f] text-white px-4 sm:px-5 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.06em] hover:bg-[#9e0f28] transition-colors"
            >
              {t.seeAllShort}
              <ArrowRight size={14} className="rtl:rotate-180" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 pt-3">
            {rail.map((p, i) => (
              <div key={p.slug} className={i >= 4 ? 'hidden lg:block' : ''}>
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
