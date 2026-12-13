import prisma from '@/lib/prisma';
import { evaluateDeals, type DealCartItem, type DealDefinition } from '@/lib/dealEngine';
import { withoutOutOfWindowCampaignDeals } from '@/lib/newYearCampaign';

/**
 * Server-side authoritative evaluation of automatic deals.
 * Loads active deals from PostgreSQL, resolves their eligible product IDs exactly
 * like /api/deals/active, then runs the shared deal engine on the VERIFIED cart
 * (DB prices & quantities). Client-sent discounts / free-shipping flags are never trusted.
 */

function parseJsonArray<T>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function loadActiveDealDefinitions(): Promise<DealDefinition[]> {
  const deals = await withoutOutOfWindowCampaignDeals(
    await prisma.specialDeal.findMany({
      where: { isActive: true },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    })
  );
  if (deals.length === 0) return [];

  const needsCategoryResolution = deals.some(
    (d) => d.applicableScope === 'CATEGORIES' && parseJsonArray<string>(d.categories).length > 0
  );
  const products = needsCategoryResolution
    ? await prisma.product.findMany({
        select: { id: true, gender: true, subcategory: true, brandLabel: true },
      })
    : [];

  return deals.map((d) => {
    const categories = parseJsonArray<string>(d.categories);
    let productIds = parseJsonArray<number>(d.productIds).map(Number);

    if (d.applicableScope === 'CATEGORIES' && categories.length > 0) {
      productIds = products
        .filter((p) => {
          const gender = (p.gender || '').toLowerCase();
          const sub = (p.subcategory || '').toLowerCase();
          const brand = (p.brandLabel || '').toLowerCase();
          return categories.some((cat) => {
            const c = String(cat).toLowerCase();
            if (c === 'men') return gender === 'men' || gender === 'homme';
            if (c === 'women') return gender === 'women' || gender === 'femme';
            if (c === 'unisex') return gender === 'unisex' || gender === 'unisexe';
            if (c === 'oriental') return sub === 'arabic';
            if (c === 'testers' || c === 'testeurs' || c === 'originaux') return sub !== 'arabic';
            if (c === 'coffrets') return sub === 'coffrets';
            return brand === c;
          });
        })
        .map((p) => p.id);
    }

    return {
      id: d.id,
      title: d.title,
      badgeText: d.badgeText,
      dealType: d.dealType,
      buyQuantity: Number(d.buyQuantity) || 0,
      getQuantity: Number(d.getQuantity) || 0,
      discountPercent: Number(d.discountPercent) || 0,
      bundlePrice: d.bundlePrice,
      applicableScope: d.applicableScope,
      productIds,
      isAutomatic: Boolean(d.isAutomatic),
      freeShipping: Boolean(d.freeShipping),
      freeGiftName: d.freeGiftName,
    };
  });
}

export async function evaluateDealsServerSide(items: DealCartItem[]) {
  const definitions = await loadActiveDealDefinitions();
  return evaluateDeals(items, definitions);
}
