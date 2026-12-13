import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { eventPromoProductIds, getNoelEventConfig } from '@/lib/noelEvent';
import prisma from '@/lib/prisma';
import type { WheelPick } from '@/components/new-year/WheelPage';
import { SEASONAL_DESIGN_ENABLED } from '@/lib/seasonalTheme';
import WheelPage from '@/components/new-year/WheelPage';
import { eventDateTokens, fillDates } from '@/lib/eventDates';
import { wheelPublic } from '@/lib/luckyWheel.server';

export const dynamic = 'force-dynamic';

const META = {
  fr: { title: 'La roue des Fêtes · Un tour offert chaque jour', description: '{Range}, tournez la roue des Fêtes NAY une fois par jour et gagnez une réduction sur votre commande.' },
  en: { title: 'The holiday wheel · One free spin a day', description: '{Range}: spin the NAY holiday wheel once a day and win a discount on your order.' },
  ar: { title: 'عجلة الأعياد · دورة مجانية كل يوم', description: '{Range}، أدر عجلة أعياد ناي مرة كل يوم واربح تخفيضاً على طلبك.' },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const config = await getNoelEventConfig();
  return {
    title: META[l].title,
    description: fillDates(META[l].description, eventDateTokens(config.startDate, config.endDate, l)),
    // a personal page (spins, codes): not for search engines
    robots: { index: false, follow: true },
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
      wheelEnabled={wheel.enabled}
      texts={config.texts}
      picks={picks}
    />
  );
}
