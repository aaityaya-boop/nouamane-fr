'use client';

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from 'react';
import Cookies from 'js-cookie';
import { isProductInStock } from '@/lib/products';
import { getTrueProductCapacity } from '@/lib/perfumeCapacity';
import { EVENT_CODE_BLOCKED_MESSAGE } from '@/lib/noelEventTypes';
import { trackTikTokAddToCart } from '@/lib/tiktok-pixel';
import { evaluateDeals } from '@/lib/dealEngine';
import {
  DEFAULT_NEW_YEAR_CAMPAIGN,
  type NewYearCampaignConfig,
} from '@/lib/campaignTypes';

export type CartItem = {
  id: number;
  sku?: string | null;
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  size: string;
};

export type AppliedPromo = {
  code: string;
  type: string;
  value: number;
  applicableScope?: string; // 'ALL' | 'CATEGORIES' | 'SPECIFIC_PRODUCTS'
  categories?: string[];
  productIds?: number[];
  minOrderAmount?: number | null;
  minQuantity?: number | null;
  description?: string | null;
  /** Most the code can take off, in MAD (wheel % prizes, set in the admin). */
  maxDiscount?: number | null;
  /** The code keeps the free-shipping threshold (wheel codes, when the admin allows it). */
  keepsFreeShipping?: boolean;
};

/** How much (MAD) the cart still needs to reach the code's minimum; 0 when it qualifies. */
export function promoMissingAmount(cart: CartItem[], appliedPromo: AppliedPromo | null): number {
  const min = Number(appliedPromo?.minOrderAmount || 0);
  if (!min) return 0;
  const sub = (cart || []).reduce((sum, item) => sum + item.price * item.quantity, 0);
  return sub >= min ? 0 : Math.ceil(min - sub);
}

export function calculatePromoDiscount(cart: CartItem[], appliedPromo: AppliedPromo | null): number {
  if (!appliedPromo || !cart || cart.length === 0) return 0;

  // Check minimum required item count (e.g. more than 2 perfumes = min 3)
  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  if (appliedPromo.minQuantity && appliedPromo.minQuantity > 0 && totalQuantity < appliedPromo.minQuantity) {
    return 0;
  }
  // Minimum cart amount (e.g. a wheel prize valid from 300 MAD): no discount below it.
  if (promoMissingAmount(cart, appliedPromo) > 0) return 0;

  let eligibleSubtotal = 0;
  if (
    (appliedPromo.applicableScope === 'SPECIFIC_PRODUCTS' || appliedPromo.applicableScope === 'CATEGORIES') &&
    Array.isArray(appliedPromo.productIds) &&
    appliedPromo.productIds.length > 0
  ) {
    const targetIds = new Set(appliedPromo.productIds.map(Number));
    eligibleSubtotal = cart
      .filter((item) => targetIds.has(Number(item.id)))
      .reduce((sum, item) => sum + item.price * item.quantity, 0);
  } else {
    eligibleSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  if (eligibleSubtotal <= 0) return 0;

  let discount = 0;
  if (appliedPromo.type === 'percentage') {
    discount = eligibleSubtotal * (appliedPromo.value / 100);
  } else if (appliedPromo.type === 'fixed') {
    discount = Math.min(appliedPromo.value, eligibleSubtotal);
  }

  if (appliedPromo.maxDiscount && appliedPromo.maxDiscount > 0) discount = Math.min(discount, appliedPromo.maxDiscount);
  return Math.min(Math.round(discount * 100) / 100, eligibleSubtotal);
}

export type FreeGiftSelection = {
  id: number;
  name: string;
  brandLabel?: string;
  image?: string;
  slug?: string;
};

export type ActiveDeal = {
  id: string;
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  dealType: string;
  buyQuantity: number;
  getQuantity: number;
  discountPercent: number;
  bundlePrice?: number | null;
  applicableScope: string;
  categories?: string[];
  productIds?: number[];
  isAutomatic: boolean;
  promoCode?: string | null;
  freeShipping: boolean;
  freeGiftName?: string | null;
  freeGiftType?: string | null;
  freeGiftProductIds?: number[];
  availableGifts?: Array<{
    id: number;
    name: string;
    slug: string;
    brandLabel?: string;
    images?: any;
    price: number;
    stock: number;
  }>;
};

export function evaluateActiveDeals(
  cart: CartItem[],
  deals: ActiveDeal[]
): { bestDeal: ActiveDeal | null; dealDiscount: number; freeShippingUnlocked: boolean; freeGift?: string | null } {
  // Delegates to the shared engine (same rules as the server in /api/orders):
  // no discount, free shipping or gift unless the CURRENT cart meets the deal minimum.
  return evaluateDeals(cart, deals);
}

type AddInput = {
  id: number;
  sku?: string | null;
  slug: string;
  name: string;
  price: number | string;
  image?: string;
  images?: string[];
  size?: string;
  sizes?: any;
  inStock?: boolean;
  stock?: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: AddInput, quantity?: number, size?: string) => void;
  removeFromCart: (id: number, size?: string) => void;
  updateQuantity: (id: number, size: string, quantity: number) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getItemCount: () => number;
  shippingFee: number;
  freeShippingThreshold: number;
  /** A code is in force: the free-shipping threshold no longer applies (the code replaces it). */
  promoCancelsFreeShipping: boolean;
  campaign: NewYearCampaignConfig;
  /** The code in force. Null while a product at its Fêtes price is in the cart (codes do not combine). */
  appliedPromo: AppliedPromo | null;
  /** A code the customer applied that is on hold because of a Fêtes-price product in the cart. */
  heldPromo: AppliedPromo | null;
  /** Why the code is on hold (empty when none). */
  heldPromoReason: string;
  /** Is this product sold at its Fêtes price right now? */
  isEventPromoProduct: (id: number) => boolean;
  /** At least one product at its Fêtes price is in the cart. */
  cartHasEventPromo: boolean;
  applyPromo: (promo: AppliedPromo) => void;
  removePromo: () => void;
  activeDeals: ActiveDeal[];
  appliedDeal: ActiveDeal | null;
  dealDiscount: number;
  selectedFreeGift: FreeGiftSelection | null;
  setSelectedFreeGift: (gift: FreeGiftSelection | null) => void;
  availableTesterGifts: Array<{
    id: number;
    name: string;
    slug: string;
    brandLabel?: string;
    images?: any;
    price: number;
    stock: number;
  }>;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [shippingFee, setShippingFee] = useState(35);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [eventPromoIds, setEventPromoIds] = useState<number[]>([]);
  const [activeDeals, setActiveDeals] = useState<ActiveDeal[]>([]);
  const [selectedFreeGift, setSelectedFreeGift] = useState<FreeGiftSelection | null>(null);
  const [campaign, setCampaign] = useState<NewYearCampaignConfig>(DEFAULT_NEW_YEAR_CAMPAIGN);

  useEffect(() => {
    // Migration: Read from localStorage first, then fallback to Cookies.
    let saved = localStorage.getItem('nouamaneCart');
    if (!saved) {
      saved = Cookies.get('nouamaneCart') || null;
    }
    
        if (saved) {
      try {
        const raw = JSON.parse(saved);
        if (Array.isArray(raw)) {
          // Heal any 50ml placeholders to their authentic maison capacity
          const healed = raw.map((item) => ({
            ...item,
            size: getTrueProductCapacity(item.name, item.slug, item.size)
          }));
          setCart(healed);
        } else {
          setCart([]);
        }
      } catch {
        setCart([]);
      }
    }
    
    // 🔒 Do not automatically apply promo codes across sessions from persistent cookies.
    // Purge any stale persistent promo cookies from previous sessions.
    Cookies.remove('nouamanePromo', { path: '/' });
    Cookies.remove('nouamanePromo');
    try {
      document.cookie = 'nouamanePromo=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = 'nouamanePromo=; expires=Thu, 01 Jan 1970 00:00:00 UTC;';
    } catch {}
    localStorage.removeItem('nouamanePromo');

    // Only restore promo if explicitly entered in the current tab session
    try {
      const sessionPromo = sessionStorage.getItem('nouamaneSessionPromo');
      if (sessionPromo) {
        setAppliedPromo(JSON.parse(sessionPromo));
      } else {
        setAppliedPromo(null);
      }
    } catch {
      setAppliedPromo(null);
    }

    const savedGift = Cookies.get('nouamaneFreeGift');
    if (savedGift) {
      try {
        setSelectedFreeGift(JSON.parse(savedGift));
      } catch {}
    }
    
    setIsLoaded(true);

    // Products at their Fêtes price (they do not combine with promo codes). Empty outside the event.
    fetch('/api/noel-event/promo-products')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.ids)) setEventPromoIds(data.ids.map(Number));
      })
      .catch(() => {});

    // Fetch shipping fee
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data && data.shippingFee !== undefined) {
          setShippingFee(data.shippingFee);
        }
      })
      .catch(console.error);

    // Refresh saved cart prices from the server (prices can change, e.g. Fêtes NAY 20 → 31 Dec),
    // so the cart always shows what the order will actually charge. Landing-page offers keep their price.
    try {
      const stored = JSON.parse(saved || '[]');
      const refreshable = Array.isArray(stored) ? stored.filter((i: CartItem) => !String(i?.sku || '').startsWith('LP-')) : [];
      if (refreshable.length) {
        fetch('/api/cart/prices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: refreshable.map((i: CartItem) => ({ id: i.id, size: getTrueProductCapacity(i.name, i.slug, i.size) })) }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            const list: Array<{ id: number; size: string; price: number }> = data?.prices || [];
            if (!list.length) return;
            const key = (id: number, size: string) => `${id}::${size}`;
            const fresh = new Map(list.map((p) => [key(p.id, p.size), p.price]));
            setCart((prev) => {
              let changed = false;
              const next = prev.map((item) => {
                if (String(item.sku || '').startsWith('LP-')) return item;
                const price = fresh.get(key(item.id, item.size));
                if (typeof price === 'number' && price > 0 && price !== item.price) {
                  changed = true;
                  return { ...item, price };
                }
                return item;
              });
              return changed ? next : prev;
            });
          })
          .catch(() => {});
      }
    } catch {}

    // Fetch campaign config
    fetch('/api/campaign')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.enabled === 'boolean') {
          setCampaign({ ...DEFAULT_NEW_YEAR_CAMPAIGN, ...data });
        }
      })
      .catch(() => {});

    // Fetch active deals
    fetch('/api/deals/active')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setActiveDeals(data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const cartStr = JSON.stringify(cart);
      Cookies.set('nouamaneCart', cartStr, { expires: 30, path: '/' });
      localStorage.removeItem('nouamaneCart');
      
      if (appliedPromo) {
        try {
          sessionStorage.setItem('nouamaneSessionPromo', JSON.stringify(appliedPromo));
        } catch {}
      } else {
        try {
          sessionStorage.removeItem('nouamaneSessionPromo');
        } catch {}
      }
      Cookies.remove('nouamanePromo', { path: '/' });
      localStorage.removeItem('nouamanePromo');

      if (selectedFreeGift && !appliedPromo) {
        Cookies.set('nouamaneFreeGift', JSON.stringify(selectedFreeGift), { expires: 30, path: '/' });
      } else {
        Cookies.remove('nouamaneFreeGift', { path: '/' });
      }

      // Live Carts Analytics - Sync cart to DB
      let sessionId = Cookies.get('nouamaneSession');
      if (!sessionId) {
        sessionId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        Cookies.set('nouamaneSession', sessionId, { expires: 365, path: '/' });
      }

      fetch('/api/cart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          items: cart,
          totalValue: cart.reduce((acc, item) => acc + item.price * item.quantity, 0)
        })
      }).catch(() => {}); // silent fail if network error
    }
  }, [cart, appliedPromo, isLoaded]);

  const addToCart = (product: AddInput, quantity = 1, size?: string) => {
    // Rupture de stock protection
    if (!isProductInStock(product)) {
      console.warn(`[Cart] Ajout bloqué : le produit "${product.name}" est en rupture de stock.`);
      return;
    }

    const priceNum =
      typeof product.price === 'string'
        ? parseFloat(product.price)
        : product.price;
    const image = product.image || product.images?.[0] || '';
    
    // Resolve authentic maison capacity (never default to 50ml)
    let candidateSize = size || product.size;
    if (!candidateSize && product.sizes) {
      if (Array.isArray(product.sizes) && product.sizes.length > 0) {
        candidateSize = product.sizes[0]?.label || (product.sizes[0]?.ml ? `${product.sizes[0].ml}ml` : undefined);
      } else if (typeof product.sizes === 'string') {
        try {
          const parsed = JSON.parse(product.sizes);
          if (Array.isArray(parsed) && parsed.length > 0) {
            candidateSize = parsed[0]?.label || (parsed[0]?.ml ? `${parsed[0].ml}ml` : undefined);
          }
        } catch {}
      }
    }
    const finalSize = getTrueProductCapacity(product.name, product.slug, candidateSize);

    const prevSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const nextSubtotal = prevSubtotal + priceNum * quantity;

    setCart((prev) => {
      const existing = prev.find(
        (i) => i.id === product.id && i.size === finalSize
      );
      if (existing) {
        return prev.map((i) =>
          i.id === product.id && i.size === finalSize
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          sku: product.sku || undefined,
          slug: product.slug,
          name: product.name,
          price: priceNum,
          image,
          quantity,
          size: finalSize,
        },
      ];
    });

    trackTikTokAddToCart({
      id: product.sku || product.id.toString(),
      name: product.name,
      price: priceNum,
      quantity,
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('nay:flyToCart', {
          detail: {
            id: product.id,
            name: product.name,
            image,
            price: priceNum,
            quantity,
            size: finalSize,
            previousSubtotal: prevSubtotal,
            newSubtotal: nextSubtotal,
          },
        })
      );
    }
  };

  const removeFromCart = (id: number, size?: string) => {
    setCart((prev) =>
      prev.filter((i) => (size ? !(i.id === id && i.size === size) : i.id !== id))
    );
  };

  const updateQuantity = (id: number, size: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(id, size);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.id === id && i.size === size ? { ...i, quantity } : i
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedPromo(null);
    setSelectedFreeGift(null);
    try {
      sessionStorage.removeItem('nouamaneSessionPromo');
    } catch {}
    Cookies.remove('nouamanePromo', { path: '/' });
    Cookies.remove('nouamanePromo');
    Cookies.remove('nouamaneFreeGift', { path: '/' });
    Cookies.remove('nouamaneFreeGift');
    localStorage.removeItem('nouamanePromo');
  };

  const getSubtotal = () =>
    cart.reduce((total, item) => total + item.price * item.quantity, 0);

  const getItemCount = () =>
    cart.reduce((total, item) => total + item.quantity, 0);

  const applyPromo = (promo: AppliedPromo) => {
    setAppliedPromo(promo);
    try {
      sessionStorage.setItem('nouamaneSessionPromo', JSON.stringify(promo));
    } catch {}
    Cookies.remove('nouamanePromo', { path: '/' });
    Cookies.remove('nouamanePromo');
    localStorage.removeItem('nouamanePromo');
    setSelectedFreeGift(null);
    Cookies.remove('nouamaneFreeGift', { path: '/' });
  };

  const removePromo = () => {
    setAppliedPromo(null);
    try {
      sessionStorage.removeItem('nouamaneSessionPromo');
    } catch {}
    Cookies.remove('nouamanePromo', { path: '/' });
    Cookies.remove('nouamanePromo');
    localStorage.removeItem('nouamanePromo');
  };

  // Evaluate automatic deals for the current cart
  // 🔒 When a promo code is active, DO NOT cumulate deals or free offers: give ONLY the promo code bonus!
  // 🔒 Rule of the Maison: a product at its Fêtes price does not combine with any code (wheel codes
  // included). The code stays saved but is put on hold while such a product is in the cart.
  const isEventPromoProduct = (id: number) => eventPromoIds.includes(Number(id));
  const cartHasEventPromo = cart.some((item) => eventPromoIds.includes(Number(item.id)));
  const activePromo = cartHasEventPromo ? null : appliedPromo;
  const heldPromo = cartHasEventPromo ? appliedPromo : null;

  const hasPromo = Boolean(activePromo);
  const { bestDeal, dealDiscount, freeShippingUnlocked, freeGift } = hasPromo
    ? { bestDeal: null, dealDiscount: 0, freeShippingUnlocked: false, freeGift: null }
    : evaluateActiveDeals(cart, activeDeals);

  // Available tester gifts from active deal
  const availableTesterGifts = hasPromo ? [] : (bestDeal?.availableGifts || []);

  const freeShippingThreshold = campaign.enabled ? campaign.freeShippingThreshold : 800;
  const currentSubtotal = getSubtotal();
  // A "livraison offerte" code (e.g. won on La roue des Fêtes) removes the shipping fee.
  // A code in force replaces the free-shipping threshold: with a code the customer pays the
  // shipping fee, unless the code itself is a "livraison offerte" one (same rule as /api/orders).
  const promoQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const promoInForce =
    Boolean(activePromo) &&
    promoMissingAmount(cart, activePromo) === 0 &&
    !(activePromo?.minQuantity && activePromo.minQuantity > 0 && promoQty < activePromo.minQuantity);
  const promoFreeShipping = promoInForce && activePromo?.type === 'free_shipping';
  const promoCancelsFreeShipping = promoInForce && !promoFreeShipping && !activePromo?.keepsFreeShipping;
  const effectiveShippingFee =
    cart.length > 0 &&
    (freeShippingUnlocked || promoFreeShipping || (!promoCancelsFreeShipping && currentSubtotal >= freeShippingThreshold))
      ? 0
      : shippingFee;

  // 🔒 Anti-abuse: when the cart no longer qualifies for a gift (e.g. items removed),
  // drop the stored gift selection immediately so it can never reach checkout.
  const giftStillQualifies = !hasPromo && Boolean(freeGift);
  useEffect(() => {
    if (!isLoaded) return;
    if (!giftStillQualifies && selectedFreeGift) {
      setSelectedFreeGift(null);
      Cookies.remove('nouamaneFreeGift', { path: '/' });
      Cookies.remove('nouamaneFreeGift');
    }
  }, [giftStillQualifies, selectedFreeGift, isLoaded]);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getSubtotal,
        getItemCount,
        shippingFee: effectiveShippingFee,
        freeShippingThreshold,
        promoCancelsFreeShipping,
        campaign,
        appliedPromo: activePromo,
        heldPromo,
        heldPromoReason: heldPromo ? EVENT_CODE_BLOCKED_MESSAGE : '',
        isEventPromoProduct,
        cartHasEventPromo,
        applyPromo,
        removePromo,
        activeDeals,
        appliedDeal: bestDeal,
        dealDiscount,
        selectedFreeGift: (hasPromo || !freeGift) ? null : selectedFreeGift,
        setSelectedFreeGift,
        availableTesterGifts,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
