/*
 * Search (SEO), answer engines (AEO) and AI search (GEO) for "Les Fêtes NAY":
 * the indexing rule, the headline discount, and the titles/descriptions/keywords per language.
 * The full keyword map lives in docs/seo/fetes-2026 (scripts/seo/generate-fetes-keywords.mjs).
 */
import { cache } from 'react';
import prisma from '@/lib/prisma';
import { computeEventPrice, getNoelEventPhase, NOEL_EVENT_TAG, type NoelEventConfig } from '@/lib/noelEventTypes';

export const SITE = 'https://nayparfum.ma';
export type SeoLang = 'fr' | 'en' | 'ar';
export const seoLang = (locale: string): SeoLang => (locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr');
export const OG_LOCALE: Record<SeoLang, string> = { fr: 'fr_MA', en: 'en_MA', ar: 'ar_MA' };
export const IN_LANGUAGE: Record<SeoLang, string> = { fr: 'fr-MA', en: 'en-MA', ar: 'ar-MA' };

/** hreflang for an event page, the same scheme as the sitemap (fr-MA / en-MA / ar-MA, French by default). */
export function eventAlternates(path: string, lang: SeoLang) {
  return {
    canonical: `${SITE}/${lang}${path}`,
    languages: {
      'fr-MA': `${SITE}/fr${path}`,
      'en-MA': `${SITE}/en${path}`,
      'ar-MA': `${SITE}/ar${path}`,
      'x-default': `${SITE}/fr${path}`,
    },
  };
}

/**
 * Event pages are indexed from now until the end of the event, even while the event is still
 * switched off in the admin, so search engines have them before the opening. Not after the end.
 */
export function noelIndexable(config: NoelEventConfig, now: Date = new Date()): boolean {
  const end = Date.parse(config.endDate);
  return !(Number.isFinite(end) && now.getTime() > end);
}

/** The "up to −X%" figure: the best real discount while live, otherwise the planned one. Read only. */
export const noelHeadlinePct = cache(async (config: NoelEventConfig): Promise<number> => {
  try {
    if (getNoelEventPhase(config) === 'live') {
      const rows = await prisma.product.findMany({
        where: { published: true, tags: { contains: NOEL_EVENT_TAG }, originalPrice: { not: null } },
        select: { price: true, originalPrice: true },
      });
      const best = rows.reduce(
        (m, r) => (r.originalPrice && r.originalPrice > r.price ? Math.max(m, Math.round((1 - r.price / r.originalPrice) * 100)) : m),
        0
      );
      if (best > 0) return Math.max(best, config.defaultDiscountPercent);
    }
    const ids = config.items.map((it) => it.productId);
    const rows = ids.length ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, price: true } }) : [];
    const planned = config.items.reduce((m, it) => {
      const row = rows.find((r) => r.id === it.productId);
      const ev = row ? computeEventPrice(row.price, it, config) : null;
      return ev && row ? Math.max(m, Math.round((1 - ev / row.price) * 100)) : m;
    }, 0);
    return Math.max(planned, config.defaultDiscountPercent);
  } catch {
    return config.defaultDiscountPercent;
  }
});

/** Titles and descriptions: the searched words first, the brand last (the layout adds "| NAY Parfums"). */
export const NOEL_META: Record<SeoLang, { title: string; description: string; home: string }> = {
  fr: {
    title: 'Promo Parfum Noël & Nouvel An 2027 au Maroc · jusqu’à −{pct}%',
    description:
      'Les Fêtes NAY, {rangeYear} : jusqu’à −{pct}% sur des parfums originaux et testeurs Dior, Chanel, YSL, Armani, Tom Ford… Livraison 24/48h partout au Maroc, paiement à la livraison.',
    home: 'Accueil',
  },
  en: {
    title: 'Christmas & New Year 2027 Perfume Deals in Morocco · up to −{pct}%',
    description:
      'NAY Holidays, {rangeYear}: up to −{pct}% on original fragrances and testers from Dior, Chanel, YSL, Armani, Tom Ford… 24/48h delivery across Morocco, cash on delivery.',
    home: 'Home',
  },
  ar: {
    title: 'تخفيضات العطور رأس السنة 2027 في المغرب · حتى −{pct}%',
    description:
      'أعياد ناي {rangeYear}: تخفيضات حتى −{pct}% على العطور الأصلية والتسترات ديور، شانيل، إيف سان لوران، أرماني، توم فورد… توصيل 24/48 ساعة لكل المغرب والدفع عند الاستلام.',
    home: 'الرئيسية',
  },
};

export const WHEEL_META: Record<SeoLang, { title: string; description: string }> = {
  fr: {
    title: 'Roue de la chance des Fêtes · Gagnez un code promo parfum',
    description:
      '{Range} : tournez chaque jour la roue des Fêtes NAY et gagnez un code de réduction sur vos parfums originaux et testeurs. Livraison partout au Maroc, paiement à la livraison.',
  },
  en: {
    title: 'Holiday Lucky Wheel · Win a Perfume Discount Code',
    description:
      '{Range}: spin the NAY holiday wheel every day and win a discount code on original fragrances and testers. Delivery across Morocco, cash on delivery.',
  },
  ar: {
    title: 'عجلة الحظ للأعياد · اربح كود تخفيض على العطور',
    description:
      '{Range}: أدر عجلة أعياد ناي كل يوم واربح كود تخفيض على العطور الأصلية والتسترات. توصيل لكل المغرب والدفع عند الاستلام.',
  },
};

/** The main searches of the event per language (the meta keywords tag, read by Bing and some AI crawlers). */
export const NOEL_KEYWORDS: Record<SeoLang, string[]> = {
  fr: [
    'promo parfum noël', 'promo parfum nouvel an 2027', 'parfum pas cher maroc', 'promotion parfum maroc', 'soldes parfum maroc',
    'parfum original maroc', 'testeur parfum maroc', 'cadeau parfum noël', 'idée cadeau parfum nouvel an', 'coffret parfum maroc',
    'parfum femme promo', 'parfum homme promo', 'réduction parfum casablanca', 'parfum rabat', 'parfum marrakech', 'parfum tanger',
    'parfum paiement à la livraison', 'fêtes de fin d’année parfum', 'réveillon cadeau parfum',
    'Dior promo maroc', 'Chanel prix maroc', 'YSL promo', 'Armani parfum promo', 'NAY Parfum',
  ],
  en: [
    'christmas perfume deals morocco', 'new year 2027 perfume sale', 'perfume discount morocco', 'cheap perfume morocco',
    'original perfume morocco', 'perfume tester morocco', 'perfume gift christmas', 'perfume gift set morocco', 'perfume for her deal',
    'perfume for him deal', 'perfume casablanca', 'perfume cash on delivery morocco', 'Dior perfume price morocco', 'NAY Parfum',
  ],
  ar: [
    'تخفيضات العطور', 'عروض العطور رأس السنة', 'عطور رأس السنة 2027', 'عطور أصلية في المغرب', 'عطور رخيصة في المغرب', 'عطور تستر',
    'هدية عطر رأس السنة', 'علبة عطر هدية', 'عطور نسائية بتخفيض', 'عطور رجالية بتخفيض', 'عطور الدار البيضاء', 'عطور الدفع عند الاستلام',
    'بارفان أصلي', 'بارفان رخيص', 'ناي بارفان',
  ],
};
