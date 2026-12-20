import { NextResponse } from 'next/server';
import { getNoelEventConfig, syncNoelEventPrices } from '@/lib/noelEvent';
import { getNoelEventPhase } from '@/lib/noelEventTypes';
import { getNoelSoldMap } from '@/lib/noelSold.server';

export const dynamic = 'force-dynamic';

/** Public, minimal: is the event on, and when. Never exposes the product list or admin data. */
export async function GET() {
  await syncNoelEventPrices();
  const c = await getNoelEventConfig();
  const phase = getNoelEventPhase(c);
  let sold: Record<number, number> = {};
  if (phase === 'live') {
    try {
      sold = await getNoelSoldMap(c);
    } catch {}
  }
  return NextResponse.json({
    name: c.name,
    startDate: c.startDate,
    endDate: c.endDate,
    defaultDiscountPercent: c.defaultDiscountPercent,
    // Largest planned percentage (fixed-price items are only known with the catalogue).
    headlinePct: c.items.reduce((m, i) => Math.max(m, i.discountPercent ?? 0), c.defaultDiscountPercent),
    phase,
    // texts rewritten in the admin (public, shown on the pages anyway)
    texts: c.texts,
    wheelEnabled: c.wheel?.enabled !== false,
    // "Vendu à X %" of the products on sale today (productId → percent)
    sold,
  });
}
