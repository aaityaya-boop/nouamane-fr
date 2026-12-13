import type { Metadata } from 'next';
import prisma from '@/lib/prisma';
import type { Product } from '@/lib/products';
import { getNoelEventConfig, syncNoelEventPrices } from '@/lib/noelEvent';
import { redirect } from 'next/navigation';
import { computeEventPrice, dayKey, eventDays, getNoelEventPhase, itemDay, NOEL_EVENT_TAG } from '@/lib/noelEventTypes';
import { SEASONAL_DESIGN_ENABLED } from '@/lib/seasonalTheme';
import NoelEventPage from '@/components/new-year/NoelEventPage';
import { getNoelCopy } from '@/components/new-year/noelCopy';
import { eventDateTokens, fillDates } from '@/lib/eventDates';

export const dynamic = 'force-dynamic';

const SITE = 'https://nayparfum.ma';

const META = {
  fr: {
    title: 'Les Fêtes NAY · Promotions Parfums {range}',
    description:
      'Les Fêtes NAY : remises réelles sur les parfums originaux et testeurs les plus demandés, {rangeYear}. Livraison 24/48h partout au Maroc, paiement à la livraison.',
  },
  en: {
    title: 'NAY Holidays · Fragrance Deals, {range}',
    description:
      'NAY Holidays: real discounts on the most-wanted original fragrances and testers, {rangeYear}. 24/48h delivery across Morocco, cash on delivery.',
  },
  ar: {
    title: 'أعياد ناي · تخفيضات العطور {range}',
    description:
      'أعياد ناي: تخفيضات حقيقية على العطور الأصلية والتسترات الأكثر طلباً {rangeYear}. توصيل 24/48 ساعة في كل المغرب والدفع عند الاستلام.',
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const url = `${SITE}/${l}/noel`;
  const config = await getNoelEventConfig();
  const phase = getNoelEventPhase(config);
  const tokens = eventDateTokens(config.startDate, config.endDate, l);
  const meta = { title: fillDates(META[l].title, tokens), description: fillDates(META[l].description, tokens) };
  return {
    // Indexed only while the event is scheduled or running.
    ...(phase === 'off' || phase === 'ended' ? { robots: { index: false, follow: true } } : {}),
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: url,
      languages: { fr: `${SITE}/fr/noel`, en: `${SITE}/en/noel`, ar: `${SITE}/ar/noel` },
    },
    openGraph: { title: `${meta.title} | NAY Parfum`, description: meta.description, url },
  };
}

/** Today, 'YYYY-MM-DD' in GMT (the event calendar). */
function todayGmt(): string {
  return dayKey(new Date());
}

function parseArray<T = unknown>(raw: string | null | undefined): T[] {
  try {
    const v = JSON.parse(raw || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default async function NoelPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ny?: string }>;
}) {
  const { locale } = await params;
  // Event design switched off: the page leads back to the standard shop.
  if (!SEASONAL_DESIGN_ENABLED) redirect(`/${locale}/shop`);
  const preview = (await searchParams).ny === 'preview';
  await syncNoelEventPrices();
  const config = await getNoelEventConfig();
  const realPhase = getNoelEventPhase(config);
  // Preview follows the real calendar: before the opening it shows the countdown to it.
  const phase = preview
    ? (getNoelEventPhase({ ...config, enabled: true }) === 'upcoming' ? 'upcoming' : 'live')
    : realPhase;
  let plannedPct = config.defaultDiscountPercent;

  let deals: Product[] = [];
  // the drop of the day: the products joining the sale today (day 1 in preview before the opening)
  const days = eventDays(config);
  const todayKey = todayGmt();
  const dropDay = days.includes(todayKey) ? todayKey : preview && todayKey < (days[0] ?? '') ? days[0] : null;
  const dropIds = new Set(dropDay ? config.items.filter((it) => itemDay(it, config) === dropDay).map((it) => it.productId) : []);
  let todayDrop: Product[] = [];
  if (phase === 'live' || phase === 'upcoming') {
    try {
      const rows = await prisma.product.findMany({
        where: { published: true },
        select: {
          id: true, sku: true, name: true, slug: true, brandId: true, brandLabel: true, gender: true,
          subcategory: true, subcategoryLabel: true, price: true, originalPrice: true, images: true,
          sizes: true, tags: true, rating: true, reviewCount: true, inStock: true, stock: true,
          perfectSeason: true, releaseDate: true, isTester: true,
        },
      });
      plannedPct = config.items.reduce((m, it) => {
        const row = rows.find((r) => r.id === it.productId);
        const ev = row ? computeEventPrice(row.price, it, config) : null;
        return ev && row ? Math.max(m, Math.round((1 - ev / row.price) * 100)) : m;
      }, 0) || config.defaultDiscountPercent;
      const mapped = rows
        .map((p) => {
          const tags = parseArray<string>(p.tags);
          const images = parseArray<string>(p.images).filter((v) => typeof v === 'string' && v);
          return {
            tagged: tags.includes(NOEL_EVENT_TAG),
            discounted: !!(p.originalPrice && p.originalPrice > p.price),
            hasImage: images.length > 0,
            product: {
              id: p.id, sku: p.sku, slug: p.slug, name: p.name,
              brand: p.brandId as Product['brand'], brandLabel: p.brandLabel,
              gender: p.gender as Product['gender'], subcategory: p.subcategory as Product['subcategory'],
              subcategoryLabel: p.subcategoryLabel, price: p.price, originalPrice: p.originalPrice ?? undefined,
              images: images.slice(0, 2), sizes: parseArray(p.sizes), tags,
              rating: p.rating, reviewCount: p.reviewCount, inStock: p.inStock, stock: p.stock,
              perfectSeason: p.perfectSeason, releaseDate: p.releaseDate, isTester: p.isTester ?? false,
              description: '', notes: { top: [], heart: [], base: [] },
            } as unknown as Product,
          };
        })
        .filter((x) => x.hasImage);
      // Only the products really at their Fêtes price (published day by day). Nothing before the
      // opening: the products of the coming days stay secret, and no other promotion stands in.
      deals = phase === 'live' ? mapped.filter((x) => x.tagged && x.discounted).map((x) => x.product) : [];
      todayDrop = mapped.filter((x) => dropIds.has(x.product.id)).map((x) => x.product);
    } catch (err) {
      console.warn('[noel] deals unavailable:', err);
    }
  }

  const t = getNoelCopy(locale, config);
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };

  return (
    <>
      {realPhase === 'live' && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      )}
      <NoelEventPage
        locale={locale}
        phase={phase}
        preview={preview}
        startDate={config.startDate}
        endDate={config.endDate}
        deals={deals}
        plannedPct={plannedPct}
        texts={config.texts}
        drop={dropDay ? { products: todayDrop, day: days.indexOf(dropDay) + 1, total: days.length, perDay: config.dailyCount, nextAt: todayKey < dropDay ? new Date(Date.parse(dropDay)).toISOString() : dropDay !== days[days.length - 1] ? new Date(Date.parse(dropDay) + 86_400_000).toISOString() : null } : null}
      />
    </>
  );
}
