import prisma from '@/lib/prisma';
import { itemDay, type NoelEventConfig } from '@/lib/noelEventTypes';

/*
 * "Vendu à X %" of the Fêtes products. Read only.
 * Each product: the percent set in the admin, or else the real figure from the event's orders:
 * units sold since the opening / (units sold + units in stock).
 */

const CANCELLED = ['cancelled', 'canceled', 'annulee', 'annulée', 'returned'];

export type SoldRow = { productId: number; auto: number; units: number; stock: number; manual: number | null; shown: number };

const parseItems = (raw: string): { id?: number; sku?: string; price?: number; quantity?: number }[] => {
  try {
    const v = JSON.parse(raw || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

let cache: { key: string; at: number; rows: SoldRow[] } | null = null;
const TTL = 120_000;

/** Every event product with its real and shown sold percent (cached 2 minutes). */
export async function getNoelSoldRows(config: NoelEventConfig): Promise<SoldRow[]> {
  const ids = config.items.map((i) => i.productId);
  if (!ids.length) return [];
  const key = JSON.stringify([config.startDate, config.items.map((i) => [i.productId, i.soldPercent ?? null])]);
  if (cache && cache.key === key && Date.now() - cache.at < TTL) return cache.rows;

  const units = new Map<number, number>();
  const from = new Date(config.startDate);
  if (Date.now() > from.getTime()) {
    const wanted = new Set(ids);
    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: from }, status: { notIn: CANCELLED } },
      select: { items: true },
    });
    for (const o of orders) {
      for (const it of parseItems(o.items)) {
        const id = Number(it.id);
        if (!wanted.has(id) || it.sku === 'GIFT-5ML' || !(Number(it.price) > 0)) continue;
        units.set(id, (units.get(id) ?? 0) + Math.max(1, Number(it.quantity) || 1));
      }
    }
  }
  const stocks = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, stock: true, inStock: true } });
  const stockOf = new Map(stocks.map((s) => [s.id, s.inStock === false ? 0 : Math.max(0, s.stock ?? 0)]));

  const rows = config.items.map((item) => {
    const sold = units.get(item.productId) ?? 0;
    const stock = stockOf.get(item.productId) ?? 0;
    const auto = sold + stock > 0 ? Math.round((sold / (sold + stock)) * 100) : sold > 0 ? 100 : 0;
    const manual = typeof item.soldPercent === 'number' ? item.soldPercent : null;
    return { productId: item.productId, auto, units: sold, stock, manual, shown: manual ?? auto };
  });
  cache = { key, at: Date.now(), rows };
  return rows;
}

/** Public map productId → shown percent, for the products already on sale today. */
export async function getNoelSoldMap(config: NoelEventConfig): Promise<Record<number, number>> {
  const today = new Date().toISOString().slice(0, 10);
  const onSale = new Set(config.items.filter((i) => itemDay(i, config) <= today).map((i) => i.productId));
  const out: Record<number, number> = {};
  for (const r of await getNoelSoldRows(config)) if (onSale.has(r.productId)) out[r.productId] = r.shown;
  return out;
}

