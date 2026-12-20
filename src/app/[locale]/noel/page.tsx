import type { Metadata } from 'next';
import prisma from '@/lib/prisma';
import type { Product } from '@/lib/products';
import { getNoelEventConfig, syncNoelEventPrices } from '@/lib/noelEvent';
import { redirect } from 'next/navigation';
import { computeEventPrice, dayKey, eventDays, getNoelEventPhase, itemDay, NOEL_EVENT_TAG } from '@/lib/noelEventTypes';
import { SEASONAL_DESIGN_ENABLED } from '@/lib/seasonalTheme';
import NoelEventPage from '@/components/new-year/NoelEventPage';
import { eventDateTokens, fillDates } from '@/lib/eventDates';
import { getNoelCopy as copyFor, noelFaq } from '@/components/new-year/noelCopy';
import {
  eventAlternates, IN_LANGUAGE, NOEL_KEYWORDS, NOEL_META, noelHeadlinePct, noelIndexable, OG_LOCALE, seoLang, SITE,
} from '@/lib/noelSeo.server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = seoLang(locale);
  const url = `${SITE}/${l}/noel`;
  const config = await getNoelEventConfig();
  const pct = await noelHeadlinePct(config);
  const fill = (text: string) => fillDates(text, eventDateTokens(config.startDate, config.endDate, l)).replaceAll('{pct}', String(pct));
  const title = fill(NOEL_META[l].title);
  const description = fill(NOEL_META[l].description);
  return {
    // Indexed from now until the end of the event (also before it is switched on in the admin).
    ...(noelIndexable(config) ? {} : { robots: { index: false, follow: true } }),
    title,
    description,
    keywords: NOEL_KEYWORDS[l],
    alternates: eventAlternates('/noel', l),
    openGraph: {
      type: 'website',
      siteName: 'NAY Parfums',
      locale: OG_LOCALE[l],
      alternateLocale: Object.values(OG_LOCALE).filter((v) => v !== OG_LOCALE[l]),
      title: `${title} | NAY Parfums`,
      description,
      url,
      images: [{ url: `${SITE}/android-chrome-512x512.png`, width: 512, height: 512, alt: 'NAY Parfums' }],
    },
    twitter: { card: 'summary', title: `${title} | NAY Parfums`, description },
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

  // the same figure and FAQ the page shows (see NoelEventPage)
  const l = seoLang(locale);
  const t = copyFor(l, config);
  const bestDeal = deals.reduce((m, p) => (p.originalPrice && p.originalPrice > p.price ? Math.max(m, Math.round((1 - p.price / p.originalPrice) * 100)) : m), 0);
  // never below the default discount set in the admin
  const headlinePct = Math.max(config.defaultDiscountPercent, phase === 'live' ? bestDeal || plannedPct : plannedPct);
  const faq = noelFaq(t, headlinePct, config.wheel.enabled);
  const url = `${SITE}/${l}/noel`;
  const meta = NOEL_META[l];
  const fill = (text: string) => fillDates(text, eventDateTokens(config.startDate, config.endDate, l)).replaceAll('{pct}', String(headlinePct));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: fill(meta.title),
        description: fill(meta.description),
        inLanguage: IN_LANGUAGE[l],
        isPartOf: { '@id': `${SITE}/#website` },
        publisher: { '@id': `${SITE}/#store` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        ...(config.updatedAt ? { dateModified: config.updatedAt } : {}),
        about: [
          { '@type': 'Thing', name: l === 'ar' ? 'العطور' : l === 'en' ? 'Perfume' : 'Parfum' },
          { '@type': 'Thing', name: l === 'ar' ? 'رأس السنة 2027' : l === 'en' ? 'New Year 2027' : 'Nouvel An 2027' },
          { '@type': 'Thing', name: l === 'ar' ? 'عيد الميلاد' : l === 'en' ? 'Christmas' : 'Noël' },
        ],
        spatialCoverage: { '@type': 'Country', name: 'Morocco' },
        ...(deals.length
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: deals.length,
                itemListElement: deals.slice(0, 40).map((p, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  url: `${SITE}/${l}/product/${encodeURIComponent(p.slug)}`,
                  name: p.name,
                })),
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: meta.home, item: `${SITE}/${l}` },
          { '@type': 'ListItem', position: 2, name: t.eventName, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: IN_LANGUAGE[l],
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };

  return (
    <>
      {noelIndexable(config) && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      )}
      <NoelEventPage
        locale={locale}
        phase={phase}
        preview={preview}
        startDate={config.startDate}
        endDate={config.endDate}
        deals={deals}
        plannedPct={plannedPct}
        headlineFloor={config.defaultDiscountPercent}
        texts={config.texts}
        wheelEnabled={config.wheel.enabled}
        drop={dropDay ? { products: todayDrop, day: days.indexOf(dropDay) + 1, total: days.length, perDay: config.dailyCount, nextAt: todayKey < dropDay ? new Date(Date.parse(dropDay)).toISOString() : dropDay !== days[days.length - 1] ? new Date(Date.parse(dropDay) + 86_400_000).toISOString() : null } : null}
      />
    </>
  );
}
