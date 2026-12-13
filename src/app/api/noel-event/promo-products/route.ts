import { NextResponse } from 'next/server';
import { eventPromoProductIds } from '@/lib/noelEvent';

export const dynamic = 'force-dynamic';

/**
 * Public, read only: the products sold at their Fêtes price right now, so the cart can tell
 * the customer that promo codes do not combine with them. Empty outside the live event.
 */
export async function GET() {
  const ids = await eventPromoProductIds();
  return NextResponse.json({ ids }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } });
}
