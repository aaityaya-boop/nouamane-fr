'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Banknote, Check, Gift, Percent, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { formatMAD, isProductInStock, type Product } from '@/lib/products';
import { useCart } from '@/context/CartContext';
import { useCountdown } from './CampaignPieces';
import { discountOf } from './NoelPieces';
import { getNoelCopy, type NoelCopy } from './noelCopy';
import WinterAmbience from './WinterAmbience';
import './newyear.css';
import { noelQs, useSeason } from './seasonalStore';
import SoldBar from './SoldBar';

const EASE = [0.22, 1, 0.36, 1] as const;

/** White countdown tiles with a fine flip-clock line; each number slides in as it changes. */
function CountdownTiles({ t, live, target }: { t: NoelCopy; live: boolean; target: string }) {
  const left = useCountdown(target);
  const cells: [number | undefined, string][] = [
    [left?.d, t.days],
    [left?.h, t.hours],
    [left?.m, t.minutes],
    [left?.s, t.seconds],
  ];
  return (
    <div>
      <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.24em] text-white/70">
        {live ? t.endsIn : t.startsIn}
      </p>
      <div className="mt-3.5 flex justify-center lg:justify-start gap-2 sm:gap-3" dir="ltr" role="timer" aria-live="off">
        {cells.map(([v, unit]) => {
          const txt = v === undefined ? '--' : String(v).padStart(2, '0');
          return (
            <div
              key={unit}
              className="relative w-[70px] sm:w-[84px] xl:w-[92px] min-[1700px]:w-[104px] rounded-[12px] bg-white pt-3 pb-2.5 text-center shadow-[0_18px_34px_-18px_rgba(30,0,8,0.7)] overflow-hidden"
            >
              <span className="absolute inset-x-0 top-[44%] h-px bg-slate-900/[0.06]" aria-hidden="true" />
              <span className="relative flex items-center justify-center h-[38px] sm:h-[46px] xl:h-[50px] min-[1700px]:h-[56px] overflow-hidden">
                <span
                  key={txt}
                  className="noel-tick block text-[32px] sm:text-[40px] xl:text-[44px] min-[1700px]:text-[50px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-[#a50f2b] font-[family-name:var(--font-sans)]"
                  suppressHydrationWarning
                >
                  {txt}
                </span>
              </span>
              <span className="mt-1.5 block text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">{unit}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type NewsItem = { icon: typeof Truck; title: string; sub: string };

/** range: the event dates as a phrase (t.dates), filled from the dates set in the admin. */
function newsItems(locale: string, pct: number, range: string): NewsItem[] {
  if (locale === 'ar') {
    return [
      { icon: Percent, title: `حتى −${pct}%`, sub: range },
      { icon: Truck, title: 'توصيل 24/48 ساعة', sub: 'إلى جميع مدن المغرب' },
      { icon: Banknote, title: 'الدفع عند الاستلام', sub: 'تدفع عند التوصل بطلبك' },
      { icon: ShieldCheck, title: 'أصلية 100%', sub: 'أصالة مضمونة' },
      { icon: Gift, title: 'عجلة الأعياد', sub: 'دورة مجانية كل يوم' },
    ];
  }
  if (locale === 'en') {
    return [
      { icon: Percent, title: `Up to −${pct}%`, sub: range },
      { icon: Truck, title: '24/48h delivery', sub: 'Everywhere in Morocco' },
      { icon: Banknote, title: 'Cash on delivery', sub: 'Pay when it arrives' },
      { icon: ShieldCheck, title: '100% authentic', sub: 'Guaranteed genuine' },
      { icon: Gift, title: 'The holiday wheel', sub: 'One free spin every day' },
    ];
  }
  return [
    { icon: Percent, title: `Jusqu'à −${pct}%`, sub: range },
    { icon: Truck, title: 'Livraison 24/48h', sub: 'Partout au Maroc' },
    { icon: Banknote, title: 'Paiement à la livraison', sub: 'Vous payez à réception' },
    { icon: ShieldCheck, title: '100% originaux', sub: 'Authenticité garantie' },
    { icon: Gift, title: 'La roue des Fêtes', sub: 'Un tour offert chaque jour' },
  ];
}

/**
 * News bar along the bottom of the hero: a red block with the live countdown, the event
 * news scrolling slowly with their icons, and a button to the offers.
 */
function NewsBar({ locale, t, pct, live, target }: { locale: string; t: NoelCopy; pct: number; live: boolean; target: string }) {
  const left = useCountdown(target);
  const items = newsItems(locale, pct, t.dates);
  const dayUnit = locale === 'ar' ? 'ي' : locale === 'en' ? 'd' : 'j';
  const two = (n?: number) => (n === undefined ? '--' : String(n).padStart(2, '0'));

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {/* three passes per copy, so one copy is always wider than the screen */}
      {[...items, ...items, ...items].map((it, i) => {
        const Icon = it.icon;
        return (
          <li key={i} className="flex items-center">
            <span className="flex items-center gap-3 px-7 sm:px-9">
              <span className="noel-news-icon w-8 h-8 rounded-full flex items-center justify-center shrink-0">
                <Icon size={15} strokeWidth={2} />
              </span>
              <span className="leading-tight whitespace-nowrap">
                <span className="block text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#111827]">{it.title}</span>
                <span className="block mt-0.5 text-[11.5px] sm:text-[12px] text-slate-500">{it.sub}</span>
              </span>
            </span>
            <span className="w-px h-7 bg-slate-200" />
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="noel-newsbar relative z-[4] flex items-stretch h-[60px] lg:h-[64px]">
      {/* live countdown */}
      <div className="noel-news-clock shrink-0 flex flex-col justify-center ps-4 sm:ps-[clamp(1.25rem,5.5vw,8rem)] pe-5 sm:pe-8 text-white">
        <span className="text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/70 whitespace-nowrap">
          {live ? t.endsIn : t.startsIn}
        </span>
        {/* separate boxes, so the day letter stays in place in Arabic too */}
        <span className="mt-0.5 flex items-baseline gap-1 text-[15px] sm:text-[17px] font-extrabold tabular-nums tracking-[-0.01em] whitespace-nowrap" dir="ltr" suppressHydrationWarning>
          <span>{left ? left.d : '--'}</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-white/70">{dayUnit}</span>
          <span className="ms-1.5">{left ? `${two(left.h)}:${two(left.m)}:${two(left.s)}` : '--:--:--'}</span>
        </span>
      </div>

      {/* scrolling news */}
      <div className="noel-news relative flex-1 min-w-0 overflow-hidden flex items-center bg-white">
        <div className="noel-marquee-track flex w-max">
          {row(false)}
          {row(true)}
        </div>
      </div>

      {/* to the offers */}
      <Link
        href={`/${locale}/noel${noelQs()}`}
        className="noel-news-cta group hidden lg:flex shrink-0 items-center gap-3 text-white ps-8 pe-[clamp(1.25rem,5.5vw,8rem)] text-[11px] font-extrabold uppercase tracking-[0.18em] whitespace-nowrap"
      >
        {t.seeAll}
        <ArrowRight size={15} className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
      </Link>
    </div>
  );
}

/** First size label, as the product cards use for a quick add. */
function defaultSize(p: Product): string | undefined {
  const sizes: unknown = p.sizes;
  if (Array.isArray(sizes) && sizes.length) return (sizes[0] as { label?: string }).label;
  if (typeof sizes === 'string') {
    try {
      const parsed = JSON.parse(sizes);
      if (Array.isArray(parsed) && parsed.length) return parsed[0].label;
    } catch {}
  }
  return undefined;
}

const TICKET: Record<string, { add: string; added: string }> = {
  fr: { add: 'Ajouter', added: 'Ajouté' },
  en: { add: 'Add', added: 'Added' },
  ar: { add: 'أضف', added: 'تمت' },
};

/**
 * One deal, printed like a New Year's Eve party ticket: the bottle on the ticket face with
 * a serial number and a round discount stamp, a perforated tear line with notched edges,
 * and the price on the stub with the add-to-cart button.
 */
function DealTile({ p, locale, index }: { p: Product; locale: string; index: number }) {
  const { addToCart } = useCart();
  const reduce = useReducedMotion();
  const [added, setAdded] = useState(false);
  const pct = discountOf(p);
  const inStock = isProductInStock(p);
  const tk = TICKET[locale] || TICKET.fr;
  const add = () => {
    if (!inStock) return;
    addToCart(p, 1, defaultSize(p));
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };
  const href = `/${locale}/product/${p.slug}`;

  return (
    <motion.article
      className="noel-ticket noel-coupon group relative transition-transform duration-500 hover:-translate-y-1.5"
      {...(reduce
        ? {}
        : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: 0.25 + index * 0.09, ease: EASE } })}
    >
      {/* snow resting on the top edge of the coupon */}
      <span className="noel-coupon-snow" aria-hidden="true" />

      {/* coupon face: a frosted window, the bottle standing in the snow */}
      <div className="noel-ticket-face relative bg-white rounded-t-[16px]">
        <Link href={href} className="block relative aspect-[1/0.8] lg:aspect-[1/0.5] xl:aspect-[1/0.54] 2xl:aspect-[1/0.6] overflow-hidden rounded-t-[16px] noel-deal-stage noel-coupon-stage">
          <span className="noel-coupon-drift" aria-hidden="true" />
          {p.images?.[0] && (
            <div className="absolute inset-0 mix-blend-multiply">
              <Image
                src={p.images[0]}
                alt={p.name}
                fill
                sizes="(max-width: 1024px) 45vw, 300px"
                className="object-contain p-[10%] pb-[13%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
              />
            </div>
          )}
        </Link>
        {/* the sale tag, hanging from the snow on a thin string */}
        {pct > 0 && (
          <span className="noel-pricetag" aria-label={`−${pct}%`}>
            <span className="noel-pricetag-paper" dir="ltr">−{pct}%</span>
          </span>
        )}
      </div>

      {/* coupon stub: torn along the perforation */}
      <div className="noel-ticket-stub relative bg-white rounded-b-[16px] px-3.5 sm:px-4 pt-3.5 pb-3.5 sm:pb-4">
        <span className="noel-coupon-perf" aria-hidden="true" />
        <Link href={href} className="block">
          <p className="text-[9px] sm:text-[9.5px] font-bold uppercase tracking-[0.24em] text-[#0284c7] truncate">{p.brandLabel}</p>
          <p className="mt-1 text-[12px] sm:text-[13.5px] font-extrabold uppercase leading-tight text-[#111827] truncate">{p.name}</p>
        </Link>
        <SoldBar productId={p.id} className="mt-2" />
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0 leading-none" dir="ltr">
            <span className="block text-[16px] sm:text-[19px] font-extrabold text-[#a50f2b] tabular-nums tracking-[-0.02em]">{formatMAD(p.price)}</span>
            {pct > 0 && p.originalPrice && (
              <span className="mt-1 block text-[10.5px] sm:text-[11.5px] text-slate-400 line-through tabular-nums">{formatMAD(p.originalPrice)}</span>
            )}
          </div>
          <button
            type="button"
            onClick={add}
            disabled={!inStock}
            data-ny-snowbtn
            data-ny-gift={added ? 'added' : ''}
            aria-label={`${tk.add} — ${p.name}`}
            className="noel-addbtn ny-gift rounded-full shrink-0 inline-flex items-center gap-2 h-10 ps-1 pe-7 sm:pe-10 lg:pe-7 xl:pe-10 text-white text-[10.5px] font-extrabold uppercase tracking-[0.14em] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className={`noel-addbtn-icon w-8 h-8 rounded-full bg-white flex items-center justify-center ${added ? 'text-emerald-600' : 'text-[#a50f2b]'}`}>
              {added ? <Check size={15} strokeWidth={2.8} /> : <Gift size={15} strokeWidth={2.2} />}
            </span>
            <span className="hidden sm:inline lg:hidden xl:inline">{added ? tk.added : tk.add}</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/** The right half: four real deals on white tiles, in the same language as the countdown. */
function DealsBoard({ products, locale, t, live }: { products: Product[]; locale: string; t: NoelCopy; live: boolean }) {
  const list = products.slice(0, 4);
  return (
    <div className="h-full flex flex-col">
      <div className="pt-6 lg:pt-8 pb-1 flex items-center justify-between gap-4">
        <p className="text-[10.5px] sm:text-[11.5px] font-bold uppercase tracking-[0.24em] text-white">
          {t.railTitle}
        </p>
        <Link
          href={`/${locale}/noel${noelQs()}`}
          className="group inline-flex items-center gap-2 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.24em] text-white hover:text-[#bae6fd] transition-colors whitespace-nowrap"
        >
          {t.seeAllShort}
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </Link>
      </div>
      <div className="flex-1 flex flex-col justify-center pt-5 pb-10 lg:pt-5 lg:pb-6">
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-5 min-[1700px]:gap-x-7 min-[1700px]:gap-y-7">
          {list.map((p, k) => (
            <DealTile key={p.slug} p={p} locale={locale} index={k} />
          ))}
        </div>
        {!live && (
          <p className="mt-6 text-center lg:text-start text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.24em] text-white/60">{t.pricesFrom}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Homepage hero during "Les Fêtes NAY", set as a two-colour poster: a red half with the
 * headline, the discount and the countdown, and a white half with one large bottle at a
 * time and its real price. Replaces the standard hero only in season.
 */
export default function NoelHero({
  locale,
  stage,
  startDate,
  endDate,
  pct,
  products,
}: {
  locale: string;
  stage: 'upcoming' | 'live';
  startDate: string;
  endDate: string;
  pct: number;
  products: Product[];
}) {
  const season = useSeason(); // re-render when the season (and preview) loads, for event links
  const t = getNoelCopy(locale, season);
  const reduce = useReducedMotion();
  const live = stage === 'live';
  const ar = locale === 'ar';
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.9, delay, ease: EASE },
        };

  return (
    <section data-ny-own className="noel-hero relative overflow-hidden text-white noel-velvet-stage pt-[58px] lg:pt-[78px]">
      <div className="absolute inset-0 pointer-events-none noel-stage-light" aria-hidden="true" />
      <div className="absolute inset-0 pointer-events-none noel-grain" aria-hidden="true" />
      <WinterAmbience mode="contained" tone="dark" density={0.3} layer="back" />

      <div className="relative z-[2] grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 lg:min-h-[calc(100svh_-_78px_-_64px)]">
      {/* ---------- the offer ---------- */}
      <div className="relative">
        <div className="h-full flex flex-col px-5 sm:px-10 lg:pe-[clamp(2.5rem,4vw,5rem)] lg:ps-[clamp(2.5rem,5.5vw,8rem)]">
          <div className="flex-1 flex flex-col justify-center pt-12 pb-10 lg:pt-8 lg:pb-8 text-center lg:text-start">
            <motion.p {...rise(0.05)} className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-[10.5px] sm:text-[11.5px] font-bold uppercase tracking-[0.24em]">
              <span className="text-white">{t.eventName}</span>
              <span className="text-white/35" aria-hidden="true">/</span>
              <span className="text-white/70">{t.dates}</span>
            </motion.p>

            <h1
              className={
                ar
                  ? 'mt-6 text-[42px] sm:text-[56px] lg:text-[42px] xl:text-[60px] font-bold leading-[1.3]'
                  : 'mt-6 sm:mt-7 font-extrabold uppercase text-[40px] min-[400px]:text-[46px] sm:text-[64px] lg:text-[38px] xl:text-[56px] 2xl:text-[64px] min-[1700px]:text-[78px] leading-[1.04] tracking-[-0.04em]'
              }
            >
              {[t.heroA, t.heroB].map((line, i) => (
                <span key={i} className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
                  <motion.span
                    className="block text-white"
                    {...(reduce
                      ? {}
                      : { initial: { y: '105%' }, animate: { y: '0%' }, transition: { duration: 1.1, delay: 0.15 + i * 0.12, ease: EASE } })}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            {/* the offer */}
            <motion.div {...rise(0.2)} className="mt-7 sm:mt-8 flex items-center justify-center lg:justify-start gap-5 sm:gap-7">
              <div className="shrink-0 text-start">
                <p className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.3em] text-white/60">{t.upTo}</p>
                <p className="mt-1 text-[58px] sm:text-[76px] xl:text-[84px] min-[1700px]:text-[100px] font-extrabold leading-[0.9] tracking-[-0.05em]" dir="ltr">
                  −{pct}%
                </p>
              </div>
              <span className="self-stretch w-px bg-white/25" />
              <p className="max-w-[260px] min-[1700px]:max-w-[300px] text-start text-[13px] sm:text-[14.5px] min-[1700px]:text-[16px] leading-relaxed text-white/80">{t.heroSub(pct)}</p>
            </motion.div>

            <motion.div {...rise(0.28)} className="mt-8 sm:mt-9">
              <CountdownTiles t={t} live={live} target={live ? endDate : startDate} />
            </motion.div>

            <motion.div {...rise(0.36)} className="mt-9 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center lg:items-start xl:items-center justify-center lg:justify-start gap-3 sm:gap-4">
              {/* primary: the red circle floods the whole button on hover */}
              <Link
                href={`/${locale}/noel${noelQs()}`}
                data-ny-snowbtn
                className="noel-cta group relative inline-flex w-full sm:w-auto items-center justify-between sm:justify-start gap-5 rounded-full bg-white text-[#9e0f28] h-[60px] ps-8 pe-2 whitespace-nowrap text-[11.5px] sm:text-[12px] font-extrabold uppercase tracking-[0.18em] shadow-[0_22px_44px_-20px_rgba(20,0,5,0.8)]"
              >
                <span className="relative z-[1] transition-colors duration-500 group-hover:text-white">{live ? t.seeAll : t.discover}</span>
                <span className="noel-cta-dot relative z-[1] w-11 h-11 rounded-full bg-[#a50f2b] text-white flex items-center justify-center transition-colors duration-500 group-hover:bg-white group-hover:text-[#a50f2b]">
                  <ArrowRight size={17} strokeWidth={2.2} className="transition-transform duration-500 group-hover:-rotate-45 rtl:rotate-180 rtl:group-hover:rotate-[225deg]" />
                </span>
              </Link>
              {/* secondary: a hairline pill that warms up on hover */}
              <Link
                href={`/${locale}/shop`}
                className="group inline-flex w-full sm:w-auto items-center justify-center gap-3 h-[60px] px-8 rounded-full border border-white/30 text-white whitespace-nowrap text-[11.5px] sm:text-[12px] font-extrabold uppercase tracking-[0.18em] transition-colors duration-300 hover:border-white hover:bg-white/[0.08]"
              >
                {t.explore}
                <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </Link>
            </motion.div>
          </div>

        </div>
      </div>

      {/* ---------- the deals ---------- */}
      <div className="relative lg:bg-[#3d0410]/[0.18] lg:border-s lg:border-white/[0.07]">
        <div className="h-full px-5 sm:px-10 lg:ps-[clamp(2.5rem,4vw,5rem)] lg:pe-[clamp(2.5rem,5.5vw,8rem)]">
          <DealsBoard products={products} locale={locale} t={t} live={live} />
        </div>
      </div>
      </div>

      <NewsBar locale={locale} t={t} pct={pct} live={live} target={live ? endDate : startDate} />

    </section>
  );
}
