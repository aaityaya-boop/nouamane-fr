import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { syncNoelEventPrices } from '@/lib/noelEvent';

export const dynamic = 'force-dynamic';

/**
 * Current unit prices for the items in a saved cart, priced exactly like POST /api/orders
 * (product price, or the matching size's price). Lets the cart show what will really be
 * charged after a price change (e.g. Fêtes NAY: new products every day from 20/12, closing on 31/12).
 */
export async function POST(request: Request) {
  await syncNoelEventPrices();
  try {
    const body = await request.json().catch(() => ({}));
    const items: Array<{ id?: unknown; size?: unknown }> = Array.isArray(body?.items) ? body.items.slice(0, 60) : [];
    const ids = Array.from(new Set(items.map((i) => Number(i?.id)).filter((n) => Number.isInteger(n) && n > 0)));
    if (!ids.length) return NextResponse.json({ prices: [] });

    const rows = await prisma.product.findMany({
      where: { id: { in: ids }, published: true },
      select: { id: true, price: true, sizes: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));

    const prices = items
      .map((it) => {
        const row = byId.get(Number(it?.id));
        if (!row) return null;
        let price = Number(row.price);
        try {
          const sizes = JSON.parse(row.sizes || '[]');
          if (Array.isArray(sizes) && it?.size) {
            const m = sizes.find((s: { label?: string; price?: number }) => s?.label === it.size);
            if (m && typeof m.price === 'number' && m.price > 0) price = Number(m.price);
          }
        } catch {}
        return { id: row.id, size: String(it?.size ?? ''), price };
      })
      .filter(Boolean);

    return NextResponse.json({ prices });
  } catch (error) {
    console.error('[cart/prices] failed:', error);
    return NextResponse.json({ prices: [] }, { status: 500 });
  }
}
