/**
 * The prizes printed on "La roue des Fêtes", in the order they sit around the wheel
 * (clockwise from the top). Safe for the browser: it holds no odds. The odds live only
 * on the server, in luckyWheel.server.ts.
 */
export type WheelPrizeKind = 'percentage' | 'fixed' | 'free_shipping';

export type WheelPrize = {
  id: string;
  kind: WheelPrizeKind;
  value: number;
  /** Minimum cart amount (MAD, products only) needed to use the code. 0 = no minimum. */
  minOrder: number;
};

export const WHEEL_PRIZES: WheelPrize[] = [
  { id: 'ship', kind: 'free_shipping', value: 0, minOrder: 250 },
  { id: 'mad200', kind: 'fixed', value: 200, minOrder: 1000 },
  { id: 'pct5', kind: 'percentage', value: 5, minOrder: 300 },
  { id: 'pct40', kind: 'percentage', value: 40, minOrder: 600 },
  { id: 'pct10', kind: 'percentage', value: 10, minOrder: 350 },
  { id: 'mad100', kind: 'fixed', value: 100, minOrder: 500 },
  { id: 'mad20', kind: 'fixed', value: 20, minOrder: 0 },
  { id: 'pct20', kind: 'percentage', value: 20, minOrder: 400 },
  { id: 'pct15', kind: 'percentage', value: 15, minOrder: 375 },
  { id: 'mad60', kind: 'fixed', value: 60, minOrder: 400 },
  { id: 'mad30', kind: 'fixed', value: 30, minOrder: 250 },
];

export const WHEEL_CODE_PREFIX = 'ROUE-';

export function isWheelCode(code: unknown): boolean {
  return typeof code === 'string' && code.trim().toUpperCase().startsWith(WHEEL_CODE_PREFIX);
}

/** Short label for a wheel segment, one or two lines. */
export function prizeLines(p: WheelPrize, locale: string): string[] {
  if (p.kind === 'free_shipping') {
    if (locale === 'ar') return ['توصيل', 'مجاني'];
    if (locale === 'en') return ['FREE', 'SHIPPING'];
    return ['LIVRAISON', 'OFFERTE'];
  }
  if (p.kind === 'percentage') return [`−${p.value}%`];
  return [`−${p.value}`, locale === 'ar' ? 'درهم' : 'MAD'];
}

/** Full sentence for the result screen. */
export function prizeSentence(p: WheelPrize, locale: string): string {
  if (p.kind === 'free_shipping') {
    if (locale === 'ar') return 'التوصيل مجاني لطلبك';
    if (locale === 'en') return 'Free shipping on your order';
    return 'La livraison offerte sur votre commande';
  }
  const amount = p.kind === 'percentage' ? `−${p.value}%` : `−${p.value} ${locale === 'ar' ? 'درهم' : 'MAD'}`;
  if (locale === 'ar') return `${amount} على طلبك`;
  if (locale === 'en') return `${amount} on your order`;
  return `${amount} sur votre commande`;
}

/** "Dès 300 MAD d'achat", or "Sans minimum" when the prize has none. */
export function minOrderLabel(p: WheelPrize, locale: string): string {
  if (!p.minOrder) return locale === 'ar' ? 'بدون حد أدنى' : locale === 'en' ? 'No minimum' : 'Sans minimum';
  if (locale === 'ar') return `ابتداءً من ${p.minOrder} درهم`;
  if (locale === 'en') return `From a ${p.minOrder} MAD order`;
  return `Dès ${p.minOrder} MAD d’achat`;
}
