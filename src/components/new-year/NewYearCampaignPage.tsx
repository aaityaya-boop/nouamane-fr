'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Banknote, Gift, Plus, ShieldCheck, Truck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import type { Product } from '@/lib/products';
import type { CampaignPhase, NewYearCampaignConfig } from '@/lib/campaignTypes';
import { campaignCopy } from './campaignCopy';
import { CampaignMarquee, Countdown, OfferTickets, SnowToggle } from './CampaignPieces';
import WinterAmbience from './WinterAmbience';
import NoelOrnaments, { PANEL_ORNAMENTS } from './NoelOrnaments';
import { useSeasonClass } from './snowPreference';

const CartDrawer = dynamic(() => import('@/components/CartDrawer'), { ssr: false });

export type CampaignCollections = {
  all: Product[];
  women: Product[];
  men: Product[];
  coffrets: Product[];
};

type Tab = keyof CampaignCollections;

const FLACONS = [
  { src: '/images/flacon_libre_intense.png', alt: 'Yves Saint Laurent Libre Intense', w: 310, h: 645 },
  { src: '/images/flacon_baccarat_rouge.png', alt: 'Maison Francis Kurkdjian Baccarat Rouge 540', w: 431, h: 693 },
  { src: '/images/flacon_dior_sauvage.png', alt: 'Dior Sauvage', w: 312, h: 688 },
];

export default function NewYearCampaignPage({
  locale,
  campaign,
  phase,
  collections,
}: {
  locale: string;
  campaign: NewYearCampaignConfig;
  phase: CampaignPhase;
  collections: CampaignCollections;
}) {
  const t = campaignCopy(locale, campaign);
  const isAr = locale === 'ar';
  const root = `/${locale}`;
  const [tab, setTab] = useState<Tab>('all');
  const open = phase === 'live' || phase === 'upcoming';
  useSeasonClass(open);

  const tabs = (Object.keys(t.tabs) as Tab[]).filter((k) => k === 'all' || collections[k].length > 0);
  const products = collections[tab];

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="bg-[#FAF9F5] text-[#1A1A1A] overflow-x-hidden">
      <Header />

      {/* =====================================================
          HERO — midnight, snow, foil headline, flacon trio
          ===================================================== */}
      <section className="relative ny27-midnight text-white overflow-hidden pt-[58px] lg:pt-[78px]">
        <div className="absolute inset-0 ny27-stars pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 ny27-grain pointer-events-none" aria-hidden="true" />
        <WinterAmbience mode="contained" density={0.9} />
        <NoelOrnaments
          items={PANEL_ORNAMENTS}
          shadow={false}
          className="hidden lg:block absolute top-[58px] lg:top-[78px] right-[6%] rtl:right-auto rtl:left-[6%] w-[30%] h-[260px] z-[3]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[14%] end-[-4%] font-display-serif ny27-outline-numerals leading-none select-none text-[180px] sm:text-[280px] lg:text-[420px]"
          dir="ltr"
        >
          2027
        </div>

        <div className="relative z-[2] max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C9B79C]/30 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-[#EADBC0]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C9B79C]" />
                <span className="hidden sm:inline">Maison NAY · </span>
                {t.eyebrow}
              </span>
              <SnowToggle t={t} />
            </div>

            <h1 className="mt-7 font-display-serif text-[44px] leading-[1.03] sm:text-[60px] lg:text-[54px] xl:text-[60px] 2xl:text-[70px] tracking-[-0.015em]">
              {t.titleA}
              <br />
              <em className="not-italic ny27-foil ny27-foil-animate">{t.titleB}</em>
            </h1>

            {open ? (
              <>
                <p className="mt-6 max-w-[34rem] text-[15px] sm:text-[16px] leading-relaxed text-white/65">{t.intro}</p>
                <div className="mt-9">
                  {phase === 'upcoming' ? (
                    <Countdown target={campaign.startDate} label={t.startsIn} t={t} />
                  ) : (
                    <Countdown target={campaign.targetEndDate} label={t.endsIn} t={t} />
                  )}
                </div>
                <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                  <a
                    href="#selection"
                    className="ny27-btn-foil inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-4 text-[11.5px] font-extrabold uppercase tracking-[0.2em] transition"
                  >
                    {t.ctaShop}
                    <ArrowRight size={16} className="rtl:rotate-180" />
                  </a>
                  <a
                    href="#offres"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-7 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-white/85 hover:bg-white/5 transition-colors"
                  >
                    {t.cta}
                  </a>
                </div>
              </>
            ) : (
              <>
                <p className="mt-6 max-w-[34rem] text-[15px] sm:text-[16px] leading-relaxed text-white/65">{phase === 'ended' ? t.ended : t.soon}</p>
                <Link
                  href={`${root}/shop`}
                  className="mt-10 ny27-btn-foil inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-4 text-[11.5px] font-extrabold uppercase tracking-[0.2em] transition"
                >
                  {t.shop}
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </Link>
              </>
            )}
          </div>

          {/* Flacon composition on a reflective plinth */}
          <div className="lg:col-span-6 relative h-[340px] sm:h-[440px] lg:h-[560px]" aria-hidden="true">
            <div className="ny27-halo absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[78%] aspect-square rounded-full bg-[radial-gradient(circle,rgba(234,219,192,0.28)_0%,rgba(120,170,215,0.10)_45%,transparent_70%)]" />
            <div className="absolute left-1/2 bottom-[9%] -translate-x-1/2 w-[86%] h-[16%] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(234,219,192,0.22)_0%,rgba(234,219,192,0.05)_50%,transparent_72%)]" />
            <div className="absolute left-1/2 bottom-[13%] -translate-x-1/2 w-[70%] h-px bg-gradient-to-r from-transparent via-[#EADBC0]/50 to-transparent" />

            <div className="absolute inset-x-0 bottom-[14%] flex items-end justify-center gap-[2%]">
              {FLACONS.map((f, i) => (
                <div
                  key={f.src}
                  className={`relative ${i === 1 ? 'w-[34%] z-[2] ny27-float' : 'w-[25%] ny27-float-delay opacity-90'}`}
                  style={{ marginBottom: i === 1 ? '2%' : 0 }}
                >
                  <Image
                    src={f.src}
                    alt={f.alt}
                    width={f.w}
                    height={f.h}
                    priority={i === 1}
                    className="w-full h-auto object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]"
                    sizes="(max-width: 1024px) 30vw, 220px"
                  />
                  {/* soft reflection */}
                  <div className="absolute left-0 right-0 top-full h-[30%] overflow-hidden opacity-25 [mask-image:linear-gradient(to_bottom,#000,transparent)]">
                    <Image
                      src={f.src}
                      alt=""
                      width={f.w}
                      height={f.h}
                      className="w-full h-auto -scale-y-100 blur-[1px]"
                      sizes="(max-width: 1024px) 30vw, 220px"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-[2] border-t border-[#C9B79C]/15 bg-black/25">
          <CampaignMarquee items={t.marquee} />
        </div>
      </section>

      {open && (
        <>
          {/* =====================================================
              OFFERS
              ===================================================== */}
          <section id="offres" className="relative ny27-midnight text-white scroll-mt-24">
            <div className="absolute inset-0 ny27-stars pointer-events-none opacity-40" aria-hidden="true" />
            <div className="relative max-w-[1100px] mx-auto px-5 sm:px-8 py-16 sm:py-20">
              <div className="text-center mb-12">
                <p className="text-[10px] font-bold uppercase tracking-[0.34em] text-[#C9B79C]">
                  {t.edition} · {t.editionName}
                </p>
                <h2 className="mt-3 font-display-serif text-[34px] sm:text-[46px] leading-tight">
                  {phase === 'upcoming' ? t.teaser : t.automatic}
                </h2>
              </div>
              <OfferTickets t={t} duo={campaign.duoDiscountPercent} trio={campaign.trioDiscountPercent} className="max-w-[860px] mx-auto" />
            </div>
          </section>

          {/* =====================================================
              HOW IT WORKS
              ===================================================== */}
          <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
            <h2 className="text-center font-display-serif text-[30px] sm:text-[40px] text-[#0B1222]">{t.stepsTitle}</h2>
            <div className="mx-auto mt-4 h-px w-16 bg-[#C9B79C]" />
            <ol className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-10">
              {t.steps.map(([title, body], i) => (
                <li key={title} className="relative rounded-[24px] border border-[#E7E1D6] bg-white px-7 py-8 shadow-[0_20px_50px_-35px_rgba(11,18,34,0.35)]">
                  <span className="font-display-serif text-[56px] leading-none ny27-foil" dir="ltr">
                    0{i + 1}
                  </span>
                  <h3 className="mt-4 text-[16px] font-extrabold tracking-tight text-[#0B1222]">{title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#5F5B53]">{body}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* =====================================================
              SELECTION
              ===================================================== */}
          <section id="selection" className="scroll-mt-24 border-t border-[#ECE7DD] bg-white">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24">
              <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.34em] text-[#A8936F]">{t.selectionEyebrow}</p>
                  <h2 className="mt-3 font-display-serif text-[32px] sm:text-[46px] leading-[1.05] text-[#0B1222]">
                    {t.selectionTitle}
                  </h2>
                </div>
                <div role="tablist" aria-label={t.selectionEyebrow} className="flex gap-2 overflow-x-auto ny27-no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
                  {tabs.map((k) => (
                    <button
                      key={k}
                      role="tab"
                      aria-selected={tab === k}
                      onClick={() => setTab(k)}
                      className={`shrink-0 rounded-full px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors border ${
                        tab === k
                          ? 'bg-[#0B1222] text-[#EADBC0] border-[#0B1222]'
                          : 'bg-white text-[#3D3A35] border-[#E2DCD0] hover:border-[#0B1222]/40'
                      }`}
                    >
                      {t.tabs[k]}
                    </button>
                  ))}
                </div>
              </div>

              {products.length > 0 ? (
                <div role="tabpanel" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-7">
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              ) : (
                <p className="py-16 text-center text-[14px] text-[#6B6B6B]">{t.empty}</p>
              )}

              <div className="mt-12 flex justify-center">
                <Link
                  href={`${root}/shop`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#0B1222]/25 px-8 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-[#0B1222] hover:bg-[#0B1222] hover:text-[#EADBC0] transition-colors"
                >
                  {t.seeAll} <ArrowRight size={15} className="rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </section>

          {/* =====================================================
              ART OF GIFTING
              ===================================================== */}
          <section className="px-3 sm:px-6 lg:px-10 py-10 sm:py-16">
            <div className="relative max-w-[1400px] mx-auto overflow-hidden rounded-[28px] sm:rounded-[34px] ny27-midnight text-white grid grid-cols-1 lg:grid-cols-2">
              <div className="absolute inset-0 ny27-stars pointer-events-none opacity-50" aria-hidden="true" />
              <div className="relative z-[1] px-7 sm:px-12 lg:px-16 py-12 sm:py-16 flex flex-col justify-center">
                <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.34em] text-[#C9B79C]">
                  <Gift size={13} /> {t.giftEyebrow}
                </p>
                <h2 className="mt-4 font-display-serif text-[34px] sm:text-[48px] leading-[1.05]">{t.giftTitle}</h2>
                <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-white/65">{t.giftBody}</p>
                <Link
                  href={`${root}/coffrets`}
                  className="mt-8 self-start ny27-btn-foil inline-flex items-center gap-2.5 rounded-full px-7 py-4 text-[11.5px] font-extrabold uppercase tracking-[0.2em] transition"
                >
                  {t.ctaGift} <ArrowRight size={16} className="rtl:rotate-180" />
                </Link>
              </div>
              <div className="relative min-h-[280px] lg:min-h-[460px]">
                <Image
                  src="/images/hero_cluster.png"
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r rtl:lg:bg-gradient-to-l from-[#070B14] via-[#070B14]/30 to-transparent" />
              </div>
            </div>
          </section>

          {/* =====================================================
              SERVICE + FAQ
              ===================================================== */}
          <section className="max-w-[1000px] mx-auto px-5 sm:px-8 pb-16 sm:pb-24">
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-14">
              {[
                [Truck, t.marquee[5]],
                [Banknote, t.marquee[4]],
                [ShieldCheck, t.automatic],
              ].map(([Icon, label]) => {
                const I = Icon as typeof Truck;
                return (
                  <li key={label as string} className="flex items-center gap-3 rounded-2xl border border-[#E7E1D6] bg-white px-5 py-4 text-[12.5px] font-semibold text-[#3D3A35]">
                    <I size={18} className="text-[#A8936F] shrink-0" />
                    {label as string}
                  </li>
                );
              })}
            </ul>

            <h2 className="text-center font-display-serif text-[30px] sm:text-[38px] text-[#0B1222]">{t.faqTitle}</h2>
            <div className="mx-auto mt-4 mb-10 h-px w-16 bg-[#C9B79C]" />
            <div className="divide-y divide-[#E7E1D6] border-y border-[#E7E1D6]">
              {t.faq.map(([q, a]) => (
                <details key={q} className="ny27-faq group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[15px] font-bold text-[#0B1222]">
                    {q}
                    <Plus size={18} className="ny27-faq-icon shrink-0 text-[#A8936F] transition-transform duration-300" />
                  </summary>
                  <p className="mt-3 pe-10 text-[14px] leading-relaxed text-[#5F5B53]">{a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* =====================================================
              CLOSING
              ===================================================== */}
          <section className="relative ny27-midnight text-white overflow-hidden">
            <div className="absolute inset-0 ny27-stars pointer-events-none" aria-hidden="true" />
            <WinterAmbience mode="contained" density={0.5} />
            <div className="relative z-[2] max-w-[900px] mx-auto px-5 py-20 sm:py-24 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.34em] text-[#C9B79C]">{t.eyebrow}</p>
              <h2 className="mt-4 font-display-serif text-[34px] sm:text-[52px] leading-[1.08]">
                <span className="ny27-foil ny27-foil-animate">{t.closing}</span>
              </h2>
              <a
                href="#selection"
                className="mt-10 ny27-btn-foil inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-[11.5px] font-extrabold uppercase tracking-[0.2em] transition"
              >
                {t.ctaShop} <ArrowRight size={16} className="rtl:rotate-180" />
              </a>
            </div>
          </section>
        </>
      )}

      <Footer />
      <CartDrawer />
    </div>
  );
}
