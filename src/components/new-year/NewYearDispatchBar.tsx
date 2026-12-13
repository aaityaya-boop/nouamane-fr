'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, ArrowRight } from 'lucide-react';
import type { NewYearCampaignConfig } from '@/lib/campaignTypes';

interface NewYearDispatchBarProps {
  locale: string;
  campaign: NewYearCampaignConfig;
}

export default function NewYearDispatchBar({ locale, campaign }: NewYearDispatchBarProps) {
  const isAr = locale === 'ar';
  const isEn = locale === 'en';
  const [remainingText, setRemainingText] = useState<string>('');

  useEffect(() => {
    const computeRemaining = () => {
      const now = new Date();
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const maNow = new Date(utcMs + 3600 * 1000); // Africa/Casablanca GMT+1
      const cutoff = new Date(maNow);
      cutoff.setHours(campaign.cutoffHour || 16, 0, 0, 0);
      if (maNow >= cutoff) {
        cutoff.setDate(cutoff.getDate() + 1);
      }
      const diffMs = Math.max(0, cutoff.getTime() - maNow.getTime());
      const hrs = Math.floor(diffMs / 3600000);
      const mins = Math.floor((diffMs % 3600000) / 60000);
      setRemainingText(`${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`);
    };

    computeRemaining();
    const id = setInterval(computeRemaining, 30000);
    return () => clearInterval(id);
  }, [campaign.cutoffHour]);

  if (!campaign.enabled) return null;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="w-full bg-[#070B14] text-white border-b border-[#C9B79C]/25 print:hidden"
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 min-h-[38px] py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px]">
        <Link
          href="#duo-builder"
          className="inline-flex items-center gap-2 text-slate-100 hover:text-[#38bdf8] transition-colors font-medium min-w-0"
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C9B79C] shrink-0" />
          <span className="uppercase tracking-[0.16em] text-[10px] font-bold text-[#C9B79C] shrink-0">
            {isAr ? 'إصدار السنة الجديدة' : isEn ? 'New Year Edition' : 'Édition Nouvel An'}
          </span>
          <span className="text-white/25 hidden sm:inline">|</span>
          <span className="truncate">
            {isAr
              ? `خصم ${campaign.duoDiscountPercent}% + توصيل مجاني + ميني 5مل ابتداءً من عطرين`
              : isEn
              ? `−${campaign.duoDiscountPercent}% + Free Shipping + Free 5ml Gift from 2 bottles`
              : `−${campaign.duoDiscountPercent}% + Livraison offerte + Miniature 5ml dès 2 flacons`}
          </span>
          <ArrowRight size={12} className="text-[#38bdf8] shrink-0 hidden sm:inline rtl:rotate-180" />
        </Link>

        <div className="hidden md:inline-flex items-center gap-1.5 text-[10.5px] text-slate-300 shrink-0">
          <Clock size={12} className="text-[#C9B79C]" />
          <span>
            {isAr
              ? `شحن سريع اليوم قبل ${campaign.cutoffHour}:00 :`
              : isEn
              ? `Same-day dispatch before ${campaign.cutoffHour}:00:`
              : `Expédition jour même avant ${campaign.cutoffHour}h00 :`}
          </span>
          <span className="font-mono font-bold text-white tabular-nums">
            {remainingText || '03h 00m'}
          </span>
        </div>
      </div>
    </div>
  );
}
