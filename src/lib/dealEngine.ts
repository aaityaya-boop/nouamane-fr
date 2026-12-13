/**
 * NAY Parfum — Shared Automatic Deal Engine
 * -----------------------------------------------------------------------------
 * Single source of truth used by BOTH the browser (CartContext) and the server
 * (/api/orders). Pure function, no I/O: the cart is re-evaluated from scratch on
 * every change, so a benefit is never "remembered" once the cart stops
 * qualifying (e.g. add 3 bottles → unlock free shipping → remove 2 → benefit
 * is revoked immediately).
 *
 * Rule: a deal grants NOTHING (no discount, no free shipping, no gift) unless
 * the cart currently meets its minimum quantity on eligible units.
 */

export type DealCartItem = {
  id: number | string;
  price: number;
  quantity: number;
};

export type DealDefinition = {
  id: string;
  title: string;
  badgeText?: string | null;
  dealType: string;
  buyQuantity: number;
  getQuantity: number;
  discountPercent: number;
  bundlePrice?: number | null;
  applicableScope: string;
  productIds?: number[];
  isAutomatic: boolean;
  freeShipping: boolean;
  freeGiftName?: string | null;
};

export type DealEvaluation<T extends DealDefinition = DealDefinition> = {
  bestDeal: T | null;
  dealDiscount: number;
  freeShippingUnlocked: boolean;
  freeGift: string | null;
};

const EMPTY_EVALUATION = {
  bestDeal: null,
  dealDiscount: 0,
  freeShippingUnlocked: false,
  freeGift: null,
};

function isUnitEligible(deal: DealDefinition, itemId: number): boolean {
  if (deal.applicableScope === 'ALL') return true;
  if (deal.applicableScope === 'SPECIFIC_PRODUCTS' || deal.applicableScope === 'CATEGORIES') {
    return Array.isArray(deal.productIds) && deal.productIds.includes(itemId);
  }
  return false;
}

export function evaluateDeals<T extends DealDefinition>(
  cart: DealCartItem[],
  deals: T[]
): DealEvaluation<T> {
  if (!Array.isArray(cart) || cart.length === 0 || !Array.isArray(deals) || deals.length === 0) {
    return { ...EMPTY_EVALUATION };
  }

  let chosenDeal: T | null = null;
  let highestDiscount = 0;

  for (const deal of deals) {
    if (!deal || !deal.isAutomatic) continue;

    // Flatten eligible units (sanitised: positive integer quantities, finite prices)
    const units: number[] = [];
    for (const item of cart) {
      const itemId = Number(item.id);
      const price = Number(item.price);
      const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (!Number.isFinite(price) || price < 0 || qty === 0) continue;
      if (!isUnitEligible(deal, itemId)) continue;
      for (let i = 0; i < qty; i++) units.push(price);
    }
    if (units.length === 0) continue;

    units.sort((a, b) => a - b); // cheapest first

    // Minimum number of eligible units required before ANY benefit is granted
    const minUnits = Math.max(
      1,
      deal.dealType === 'BUY_X_GET_Y_FREE'
        ? Number(deal.buyQuantity || 0) + Number(deal.getQuantity || 0)
        : deal.dealType === 'SECOND_AT_DISCOUNT'
        ? 2
        : Number(deal.buyQuantity || 0)
    );
    if (units.length < minUnits) continue;

    let discount = 0;
    const pct = Math.min(100, Math.max(0, Number(deal.discountPercent) || 0)) / 100;

    if (deal.dealType === 'BUY_X_GET_Y_FREE') {
      const groupSize = deal.buyQuantity + deal.getQuantity;
      if (deal.getQuantity > 0 && groupSize > 0) {
        const freeCount = Math.floor(units.length / groupSize) * deal.getQuantity;
        discount = units.slice(0, freeCount).reduce((s, p) => s + p * pct, 0);
      }
    } else if (deal.dealType === 'SECOND_AT_DISCOUNT') {
      const pairs = Math.floor(units.length / 2);
      discount = units.slice(0, pairs).reduce((s, p) => s + p * pct, 0);
    } else if (deal.dealType === 'BUNDLE_FIXED_PRICE' && deal.bundlePrice && deal.buyQuantity > 0) {
      const bundles = Math.floor(units.length / deal.buyQuantity);
      const bundleUnits = units.slice(units.length - bundles * deal.buyQuantity);
      const original = bundleUnits.reduce((s, p) => s + p, 0);
      const target = deal.bundlePrice * bundles;
      if (original > target) discount = original - target;
    } else if (deal.dealType === 'PERCENTAGE_DISCOUNT' || deal.dealType === 'TIERED_QUANTITY') {
      discount = units.reduce((s, p) => s + p, 0) * pct;
    }

    const grantsSomething = discount > 0 || Boolean(deal.freeShipping) || Boolean(deal.freeGiftName);
    if (!grantsSomething) continue;

    // Highest discount wins; ties go to the higher-priority deal (deals arrive priority-sorted)
    if (!chosenDeal || discount > highestDiscount) {
      chosenDeal = deal;
      highestDiscount = discount;
    }
  }

  if (!chosenDeal) return { ...EMPTY_EVALUATION };

  return {
    bestDeal: chosenDeal,
    dealDiscount: Math.round(highestDiscount * 100) / 100,
    freeShippingUnlocked: Boolean(chosenDeal.freeShipping),
    freeGift: chosenDeal.freeGiftName || null,
  };
}
