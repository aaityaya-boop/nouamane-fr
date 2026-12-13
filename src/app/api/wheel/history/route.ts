import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  makeWheelCode,
  nextSpinAt,
  readSpunDays,
  spunCookieName,
  wheelCustomerId,
  wheelDay,
  wheelHistory,
  wheelWindow,
} from '@/lib/luckyWheel.server';

export const dynamic = 'force-dynamic';

/** The signed-in customer's wheel: today's state, every past spin and the totals. Read only. */
export async function GET() {
  try {
    const w = await wheelWindow();
    const window = { open: w.open, startDate: w.startDate, endDate: w.endDate };
    const id = await wheelCustomerId();
    if (!id) return NextResponse.json({ loggedIn: false, window });

    const day = wheelDay();
    const jar = await cookies();
    const spunDays = readSpunDays(jar.get(spunCookieName(id))?.value, id);
    if (jar.get('nay_wheel_seen')?.value === `${id}:${day}` && !spunDays.includes(day)) spunDays.push(day);

    const history = await wheelHistory(id, spunDays);
    const todayItem = history.find((h) => h.day === day) ?? null;
    const index = todayItem?.index ?? 0;

    return NextResponse.json({
      loggedIn: true,
      window,
      today: todayItem
        ? { spun: true, index, code: makeWheelCode(id, day, index), used: todayItem.status === 'used', nextAt: nextSpinAt() }
        : { spun: false, nextAt: nextSpinAt() },
      history,
      stats: {
        spins: history.length,
        used: history.filter((h) => h.status === 'used').length,
        active: history.filter((h) => h.status === 'active').length,
        saved: history.reduce((sum, h) => sum + (h.order?.discount ?? 0), 0),
      },
    });
  } catch (err) {
    console.error('[wheel] history failed:', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
