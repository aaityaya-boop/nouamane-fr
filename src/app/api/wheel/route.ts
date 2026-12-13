import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  prizeOfDay,
  makeWheelCode,
  nextSpinAt,
  readSpunDays,
  recordSpin,
  storedSpinDays,
  spunCookieName,
  SPUN_COOKIE_MAX_AGE,
  wheelCodeAlreadyUsed,
  wheelCustomerId,
  wheelDay,
  wheelWindow,
  writeSpunDays,
} from '@/lib/luckyWheel.server';

export const dynamic = 'force-dynamic';

/** Remembers that today's spin was shown, so the wheel opens on the result. */
const SEEN = 'nay_wheel_seen';

/**
 * Wheel state for the visitor. Signed-out visitors are told to sign in. Today's prize is
 * only returned once it has been spun.
 */
export async function GET() {
  const id = await wheelCustomerId();
  if (!id) return NextResponse.json({ loggedIn: false });
  const day = wheelDay();
  const jar = await cookies();
  const seen =
    jar.get(SEEN)?.value === `${id}:${day}` ||
    readSpunDays(jar.get(spunCookieName(id))?.value, id).includes(day) ||
    (await storedSpinDays(id)).includes(day);
  if (!seen) return NextResponse.json({ loggedIn: true, spun: false });
  const index = await prizeOfDay(id, day);
  const code = makeWheelCode(id, day, index);
  return NextResponse.json({ loggedIn: true, spun: true, index, code, used: await wheelCodeAlreadyUsed(code), nextAt: nextSpinAt() });
}

/** Today's spin for the signed-in customer: one prize per account per day, drawn here. */
export async function POST() {
  try {
    const id = await wheelCustomerId();
    if (!id) return NextResponse.json({ error: 'login' }, { status: 401 });
    const w = await wheelWindow();
    if (!w.open) return NextResponse.json({ error: 'closed' }, { status: 403 });

    const day = wheelDay();
    const index = await prizeOfDay(id, day);
    const code = makeWheelCode(id, day, index);
    await recordSpin(id, day, index, code);
    const res = NextResponse.json({ index, code, used: await wheelCodeAlreadyUsed(code), nextAt: nextSpinAt() });
    const secure = process.env.NODE_ENV === 'production';
    res.cookies.set(SEEN, `${id}:${day}`, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: 2 * 24 * 60 * 60 });
    // add today to the customer's spin history
    const name = spunCookieName(id);
    const days = readSpunDays((await cookies()).get(name)?.value, id);
    res.cookies.set(name, writeSpunDays([...days, day], id), { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: SPUN_COOKIE_MAX_AGE });
    return res;
  } catch (err) {
    console.error('[wheel] spin failed:', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
