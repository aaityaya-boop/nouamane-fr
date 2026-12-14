import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { eventPromoProductIds, getNoelEventConfig } from '@/lib/noelEvent';
import prisma from '@/lib/prisma';
import type { WheelPick } from '@/components/new-year/WheelPage';
import { SEASONAL_DESIGN_ENABLED } from '@/lib/seasonalTheme';
import WheelPage from '@/components/new-year/WheelPage';
import { eventDateTokens, fillDates } from '@/lib/eventDates';
import { wheelPublic } from '@/lib/luckyWheel.server';
import { eventAlternates, noelIndexable, OG_LOCALE, seoLang, SITE, WHEEL_META } from '@/lib/noelSeo.server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = seoLang(locale);
  const [config, wheel] = await Promise.all([getNoelEventConfig(), wheelPublic()]);
  const title = WHEEL_META[l].title;
  const description = fillDates(WHEEL_META[l].description, eventDateTokens(config.startDate, config.endDate, l));
  return {
    title,
    description,
    // The public part (prizes, how it works) is indexed during the event period. Spins and codes
    // are loaded in the browser after sign-in, never in the page itself.
    ...(wheel.enabled && noelIndexable(config) ? {} : { robots: { index: false, follow: true } }),
    alternates: eventAlternates('/roue-des-fetes', l),
    openGraph: {
      type: 'website',
      siteName: 'NAY Parfums',
      locale: OG_LOCALE[l],
      title: `${title} | NAY Parfums`,
      description,
      url: `${SITE}/${l}/roue-des-fetes`,
      images: [{ url: `${SITE}/android-chrome-512x512.png`, width: 512, height: 512, alt: 'NAY Parfums' }],
    },
  };
}

/** Popular perfumes a wheel code works on (not sold at a Fêtes price). Read only. */
async function wheelPicks(): Promise<WheelPick[]> {
  try {
    const blocked = await eventPromoProductIds();
    const rows = await prisma.product.findMany({
      where: { published: true, inStock: true, price: { gt: 0 }, ...(blocked.length ? { id: { notIn: blocked } } : {}) },
      orderBy: [{ reviewCount: 'desc' }, { rating: 'desc' }, { updatedAt: 'desc' }],
      take: 8,
      select: { id: true, slug: true, sku: true, name: true, brandLabel: true, price: true, images: true, sizes: true, isTester: true },
    });
    return rows.map((p) => {
      let image = '';
      let size: string | undefined;
      try {
        const imgs = JSON.parse(p.images || '[]');
        if (Array.isArray(imgs) && typeof imgs[0] === 'string') image = imgs[0];
      } catch {}
      try {
        const sizes = JSON.parse(p.sizes || '[]');
        if (Array.isArray(sizes) && sizes[0]?.label) size = String(sizes[0].label);
      } catch {}
      return { id: p.id, slug: p.slug, sku: p.sku, name: p.name, brand: p.brandLabel, price: p.price, image, size, tester: p.isTester };
    });
  } catch {
    return [];
  }
}

export default async function RoueDesFetesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!SEASONAL_DESIGN_ENABLED) redirect(`/${locale}/shop`);
  const [config, wheel, picks] = await Promise.all([getNoelEventConfig(), wheelPublic(), wheelPicks()]);
  return (
    <WheelPage
      locale={locale}
      startDate={config.startDate}
      endDate={config.endDate}
      minOrders={wheel.minOrders}
      codeRules={{ validDays: wheel.rules.validDays, afterClose: wheel.rules.afterClose }}
      wheelEnabled={wheel.enabled}
      texts={config.texts}
      picks={picks}
    />
  );
}
