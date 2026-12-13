import { NextResponse } from 'next/server';
import { getNoelEventConfig, syncNoelEventPrices } from '@/lib/noelEvent';
import { getNoelEventPhase } from '@/lib/noelEventTypes';

export const dynamic = 'force-dynamic';

/** Public, minimal: is the event on, and when. Never exposes the product list or admin data. */
export async function GET() {
  await syncNoelEventPrices();
  const c = await getNoelEventConfig();
  return NextResponse.json({
    name: c.name,
    startDate: c.startDate,
    endDate: c.endDate,
    defaultDiscountPercent: c.defaultDiscountPercent,
    // Largest planned percentage (fixed-price items are only known with the catalogue).
    headlinePct: c.items.reduce((m, i) => Math.max(m, i.discountPercent ?? 0), c.defaultDiscountPercent),
    phase: getNoelEventPhase(c),
    // texts rewritten in the admin (public, shown on the pages anyway)
    texts: c.texts,
    wheelEnabled: c.wheel?.enabled !== false,
  });
}
