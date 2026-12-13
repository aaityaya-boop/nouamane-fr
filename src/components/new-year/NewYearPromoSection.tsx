'use client';

import { useId } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Gift } from 'lucide-react';
import type { NewYearCampaignConfig } from '@/lib/campaignTypes';
import { campaignCopy } from './campaignCopy';
import { CampaignMarquee, Countdown, OfferTickets, SnowToggle } from './CampaignPieces';
import WinterAmbience from './WinterAmbience';

/**
 * Homepage New Year 2027 block, placed right under the existing hero.
 * One midnight "invitation" panel: campaign marquee, headline, countdown and the two offer tickets.
 */
export default function NewYearPromoSection({
  locale,
  campaign,
}: {
  locale: string;
  campaign: NewYearCampaignConfig;
}) {
  const t = campaignCopy(locale, campaign);
  const isAr = locale === 'ar';
  const root = `/${locale}`;
  const titleId = useId();
  const reduce = useReducedMotion();
  const ease = [0.77, 0, 0.18, 1] as const;
  // Cinematic entrance: the panel opens from a letterboxed frame, then its content rises in.
  const frame = reduce
    ? {}
    : {
        initial: { clipPath: 'inset(9% 6% 9% 6% round 48px)', scale: 0.985 },
        whileInView: { clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1 },
        viewport: { once: true, amount: 0.25 },
        transition: { duration: 1.25, ease },
      };
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 26, filter: 'blur(6px)' },
          whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
          viewport: { once: true, amount: 0.3 },
          transition: { duration: 0.9, delay, ease: [0.2, 0.7, 0.2, 1] as const },
        };

  return (
    <section
      dir={isAr ? 'rtl' : 'ltr'}
      aria-labelledby={titleId}
      className="relative bg-[#FAF9F5] px-3 sm:px-6 lg:px-10 py-6 sm:py-10 lg:py-14"
    >
      <motion.div
        {...frame}
        className="relative max-w-[1400px] mx-auto overflow-hidden rounded-[26px] sm:rounded-[34px] ny27-midnight text-white shadow-[0_40px_90px_-40px_rgba(7,11,20,0.65)]"
      >
        <div className="absolute inset-0 ny27-stars pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 ny27-grain pointer-events-none" aria-hidden="true" />
        <WinterAmbience mode="contained" density={0.55} />

        {/* Oversized outline numerals, quiet watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 lg:-bottom-16 end-[-2%] font-display-serif ny27-outline-numerals leading-none select-none text-[150px] sm:text-[230px] lg:text-[340px]"
          dir="ltr"
        >
          2027
        </div>

        {/* Marquee band */}
        <div className="relative z-[2] border-b border-[#C9B79C]/15 bg-black/20">
          <CampaignMarquee items={t.marquee} />
        </div>

        <div className="relative z-[2] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 px-5 sm:px-10 lg:px-14 pt-9 pb-10 sm:pt-12 sm:pb-14 lg:py-16">
          {/* Story column */}
          <motion.div {...rise(0.35)} className="lg:col-span-6 xl:col-span-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C9B79C]/30 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-[#EADBC0]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C9B79C]" />
                {t.eyebrow}
              </span>
              <SnowToggle t={t} />
            </div>

            <h2
              id={titleId}
              className="mt-6 font-display-serif text-[34px] leading-[1.05] sm:text-[50px] xl:text-[56px] tracking-[-0.01em]"
            >
              {t.titleA}
              <br />
              <em className="not-italic ny27-foil ny27-foil-animate">{t.titleB}</em>
            </h2>

            <p className="mt-5 max-w-[30rem] text-[14px] sm:text-[15px] leading-relaxed text-white/65">{t.intro}</p>

            <div className="mt-8">
              <Countdown target={campaign.targetEndDate} label={t.endsIn} t={t} />
            </div>

            <div className="mt-9 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <Link
                href={`${root}/nouvel-an-2027`}
                className="ny27-btn-foil inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[11.5px] font-extrabold uppercase tracking-[0.2em] transition"
              >
                {t.cta}
                <ArrowRight size={16} className="rtl:rotate-180" />
              </Link>
              <Link
                href={`${root}/coffrets`}
                className="inline-flex items-center justify-center gap-2 px-2 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white/75 hover:text-white transition-colors"
              >
                <Gift size={15} className="text-[#C9B79C]" />
                <span className="border-b border-white/25 pb-0.5">{t.ctaGift}</span>
              </Link>
            </div>
          </motion.div>

          {/* Offers column */}
          <motion.div {...rise(0.6)} className="lg:col-span-6 xl:col-span-7 flex flex-col justify-center">
            <OfferTickets t={t} duo={campaign.duoDiscountPercent} trio={campaign.trioDiscountPercent} className="lg:ps-6" />
            <p className="mt-6 text-center lg:ps-6 text-[10.5px] font-semibold uppercase tracking-[0.28em] text-white/40">
              {t.automatic}
              <span className="hidden sm:inline"> · {t.edition} {t.editionName}</span>
            </p>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
