import { NextResponse } from 'next/server';
import { getNoelEventConfig, refreshStorefront, syncNoelEventPrices } from '@/lib/noelEvent';
import { getNoelEventPhase } from '@/lib/noelEventTypes';

export const dynamic = 'force-dynamic';

/**
 * Vercel Cron (see vercel.json): every day at 00:00 GMT (UTC+0), the event's opening/closing time.
 * Switches Fêtes NAY prices on at the opening (20/12 00:00, dates set in the admin), adds each
 * day's products at midnight, and puts prices back at the close (after 31/12 23:59), then refreshes the cached shop pages so every listing shows
 * the right price. Vercel sends `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const state = await syncNoelEventPrices({ force: true });
  // Always refresh: a visitor may already have triggered the switch during a page render,
  // where cached pages can't be revalidated.
  refreshStorefront();
  const phase = getNoelEventPhase(await getNoelEventConfig());
  return NextResponse.json({
    ok: state !== null,
    phase,
    prices: state?.status === 'applied' ? 'holiday' : 'normal',
    products: state?.entries.length ?? 0,
    at: new Date().toISOString(),
  });
}
