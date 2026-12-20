import prisma from '@/lib/prisma';
import { getNoelEventConfig, getNoelEventState, getNoelEventStats, planProduct } from '@/lib/noelEvent';
import { getNoelEventPhase, NOEL_EVENT_TAG } from '@/lib/noelEventTypes';
import { WHEEL_PRIZES, prizeLines } from '@/lib/luckyWheelPrizes';
import { DEFAULT_WHEEL_ODDS } from '@/lib/luckyWheel.server';
import { getNoelSoldRows } from '@/lib/noelSold.server';

/** Everything the admin screen needs: config, live state, stats and the catalogue at normal (pre-event) prices. Read-only. */
export async function buildNoelAdminPayload() {
  const [config, state] = await Promise.all([getNoelEventConfig(), getNoelEventState()]);
  const stats = await getNoelEventStats(config);

  const products = await prisma.product.findMany({
    where: { published: true },
    select: {
      id: true, name: true, slug: true, brandLabel: true, gender: true, subcategory: true,
      price: true, originalPrice: true, sizes: true, tags: true, images: true, inStock: true, stock: true,
    },
    orderBy: { name: 'asc' },
  });

  // While prices are applied, the DB holds event prices: show the pre-event values as "normal".
  const before = new Map(state.entries.map((e) => [e.id, e.before]));
  const catalogue = products.map((p) => {
    const b = before.get(p.id);
    let image = '';
    try {
      const imgs = JSON.parse(p.images || '[]');
      image = Array.isArray(imgs) && typeof imgs[0] === 'string' ? imgs[0] : '';
    } catch {}
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brandLabel,
      gender: p.gender,
      subcategory: p.subcategory,
      image,
      inStock: p.inStock !== false && (p.stock == null || p.stock > 0),
      onSaleNow: p.tags?.includes(NOEL_EVENT_TAG) ?? false,
      normal: b
        ? { price: b.price, originalPrice: b.originalPrice, sizes: b.sizes, tags: b.tags }
        : { price: p.price, originalPrice: p.originalPrice, sizes: p.sizes, tags: p.tags },
    };
  });

  const preview = config.items
    .map((item) => {
      const row = catalogue.find((c) => c.id === item.productId);
      if (!row) return null;
      const plan = planProduct({ id: row.id, ...row.normal }, item, config);
      return { productId: item.productId, eventPrice: plan?.price ?? null, compareAt: plan?.originalPrice ?? null, discountPercent: plan?.discountPercent ?? 0 };
    })
    .filter(Boolean);
  // the wheel: built-in minimum and odds of every prize, and how often each was won (read only)
  const won = new Map<string, number>();
  let totalSpins = 0;
  try {
    for (const r of await prisma.wheelSpin.findMany({ select: { prizeId: true } })) {
      won.set(r.prizeId, (won.get(r.prizeId) ?? 0) + 1);
      totalSpins++;
    }
  } catch {}
  const wheel = {
    prizes: WHEEL_PRIZES.map((p) => ({
      id: p.id,
      label: prizeLines(p, 'fr').join(' '),
      kind: p.kind,
      defaultMinOrder: p.minOrder,
      defaultOdds: DEFAULT_WHEEL_ODDS[p.id] ?? 0,
      won: won.get(p.id) ?? 0,
    })),
    totalSpins,
  };

  let sold: Awaited<ReturnType<typeof getNoelSoldRows>> = [];
  try {
    sold = await getNoelSoldRows(config);
  } catch {}

  return {
    success: true,
    sold,
    wheel,
    config,
    phase: getNoelEventPhase(config),
    state: { status: state.status, appliedAt: state.appliedAt, revertedAt: state.revertedAt, applied: state.entries.length, keptManual: state.keptManual || [] },
    stats,
    catalogue: catalogue.map(({ normal, ...rest }) => ({ ...rest, price: normal.price, originalPrice: normal.originalPrice })),
    preview,
  };
}
