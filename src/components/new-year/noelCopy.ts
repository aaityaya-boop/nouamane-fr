/*
 * Copy for "Les Fêtes NAY". fr / en / ar. Dates are written as {tokens} (see src/lib/eventDates.ts)
 * and filled from the event dates set in the admin, so changing the dates changes every text.
 */

import { eventDateTokens, withEventDates } from '@/lib/eventDates';
import { DEFAULT_NOEL_EVENT, type EventTexts } from '@/lib/noelEventTypes';

export type NoelLocale = 'fr' | 'en' | 'ar';

const fr = {
  heroA: 'L’art du parfum,',
  heroB: 'à prix de fête.',
  heroSub: (p: number) => `Jusqu’à −${p}% sur une sélection de parfums originaux et testeurs. Livraison 24/48h, paiement à la livraison.`,
  explore: 'Explorer la collection',
  ring: (p: number) => `LES FÊTES NAY  •  JUSQU’À −${p}%  •  {ring}  •  `,
  lockupSub: 'sur une sélection de parfums originaux et testeurs',
  openingOn: 'Ouverture le {start}',
  liveNow: 'En cours',
  pricesFrom: 'Prix des Fêtes dès le {start}',
  discover: 'Découvrir la sélection',
  selection: 'Sélection',
  teaserTitle: 'Les parfums de l’événement',
  services: ['100% originaux', 'Livraison 24/48h', 'Paiement à la livraison'],
  eventName: 'Les Fêtes NAY',
  dates: '{Range}',
  datesLong: '{RangeYear}',
  upTo: "Jusqu'à",
  headlineA: 'Les grands parfums,',
  headlineB: 'à prix de fête.',
  intro:
    'Pendant {days} jours, la Maison baisse les prix de ses parfums les plus demandés. Des remises réelles, affichées sur chaque produit, sans code à saisir.',
  endsIn: "Fin de l'offre dans",
  startsIn: 'Ouverture dans',
  days: 'Jours',
  hours: 'Heures',
  minutes: 'Min',
  seconds: 'Sec',
  seeAll: 'Voir toutes les offres',
  gifts: 'Idées cadeaux',
  railTitle: 'Les offres les plus demandées',
  railKicker: 'Sélection des Fêtes',
  seeAllShort: 'Tout voir',
  productsCount: (n: number) => `${n} parfum${n > 1 ? 's' : ''} en promotion`,
  band: ['Prix des Fêtes', '100% originaux', 'Livraison 24/48h', 'Paiement à la livraison', 'Inspection avant paiement', 'Jusqu’au {end}'],
  greeting: 'Joyeuses Fêtes',
  house: 'Maison de Haute Parfumerie',
  enter: 'Cliquez pour ouvrir',
  tabs: { all: 'Tout', women: 'Femme', men: 'Homme', unisex: 'Mixte', coffrets: 'Coffrets' },
  sort: { discount: 'Meilleure remise', priceAsc: 'Prix croissant', priceDesc: 'Prix décroissant' },
  emptyTab: 'Aucune offre dans cette catégorie pour le moment.',
  promises: [
    ['100% originaux', 'Chaque flacon est authentique et contrôlé avant expédition.'],
    ['Livraison 24/48h', 'Partout au Maroc, avec inspection du colis avant paiement.'],
    ['Paiement à la livraison', 'Vous payez à la réception, en toute sérénité.'],
  ] as [string, string][],
  faqTitle: 'Questions fréquentes',
  faq: [
    ['Quand se terminent les offres ?', 'Les prix des Fêtes sont valables du {startYear} à 00h00 jusqu’au {endYear} à 23h59 (GMT), dans la limite des stocks.'],
    ['Faut-il un code promo ?', 'Non. La remise est déjà appliquée sur le prix affiché du produit, au panier et à la commande.'],
    ['Les parfums sont-ils authentiques ?', 'Oui. NAY Parfum ne vend que des parfums originaux et testeurs originaux, vérifiés avant expédition.'],
    ['Ma commande passée le {end} garde-t-elle le prix des Fêtes ?', 'Oui. Le prix retenu est celui affiché au moment où vous validez votre commande.'],
  ] as [string, string][],
  closingTitle: 'Offrez un grand parfum cette année.',
  closingText: 'Les prix des Fêtes s’arrêtent le {end} à minuit.',
  soon: 'Les Fêtes NAY ouvrent le {start}. Revenez très bientôt.',
  ended: 'Les Fêtes NAY sont terminées. Merci et belle année 2027 !',
  backToShop: 'Découvrir la boutique',
  shopNow: 'Faire mes achats',
  waitKicker: 'En attendant l’ouverture',
  waitTitle: 'Faites déjà vos achats',
  waitText: 'Toute la boutique reste ouverte : parfums originaux, testeurs et coffrets, livrés en 24/48h et payés à la livraison.',
  shopCats: [
    ['Femme', '/shop/women', 'Parfums pour elle'],
    ['Homme', '/shop/men', 'Parfums pour lui'],
    ['Testeurs', '/testeurs', 'Les grands parfums, prix doux'],
    ['Parfums originaux', '/parfums-originaux', 'Flacons scellés'],
    ['Coffrets cadeaux', '/coffrets', 'Prêts à offrir'],
  ] as Array<[string, string, string]>,
  limited: 'Dans la limite des stocks',
  off: 'de remise',
  dropKicker: 'Le drop du jour',
  dropTitle: 'Les nouveautés du jour',
  dropDay: (d: number, total: number) => `Jour ${d} sur ${total}`,
  dropText: (n: number) => `Chaque jour à minuit (GMT), ${n} nouveaux parfums rejoignent les prix des Fêtes et y restent jusqu’au {end}.`,
  dropNext: 'Prochain drop dans',
  dropFirst: 'Premier drop dans',
  dropLast: 'Dernier drop de l’événement',
  dropSoon: 'Les parfums du jour seront dévoilés à minuit.',
};

export type NoelCopy = typeof fr;

const en: NoelCopy = {
  ...fr,
  heroA: 'The art of perfume,',
  heroB: 'at holiday prices.',
  heroSub: (p: number) => `Up to −${p}% on a selection of original fragrances and testers. 24/48h delivery, cash on delivery.`,
  explore: 'Explore the collection',
  ring: (p: number) => `LES FÊTES NAY  •  UP TO −${p}%  •  {ring}  •  `,
  lockupSub: 'on a selection of original fragrances and testers',
  openingOn: 'Opens {start}',
  liveNow: 'Live now',
  pricesFrom: 'Holiday price from {start}',
  discover: 'Discover the selection',
  selection: 'Selection',
  teaserTitle: 'The event’s fragrances',
  services: ['100% authentic', '24/48h delivery', 'Cash on delivery'],
  eventName: 'NAY Holidays',
  dates: '{Range}',
  datesLong: '{RangeYear}',
  upTo: 'Up to',
  headlineA: 'Great fragrances,',
  headlineB: 'holiday prices.',
  intro:
    'For {days} days the Maison lowers the price of its most-wanted fragrances. Real discounts, shown on every product, no code needed.',
  endsIn: 'Offer ends in',
  startsIn: 'Opens in',
  days: 'Days',
  hours: 'Hours',
  minutes: 'Min',
  seconds: 'Sec',
  seeAll: 'See all offers',
  gifts: 'Gift ideas',
  railTitle: 'Most-wanted offers',
  railKicker: 'Holiday selection',
  seeAllShort: 'See all',
  productsCount: (n: number) => `${n} fragrance${n > 1 ? 's' : ''} on offer`,
  band: ['Holiday prices', '100% authentic', '24/48h delivery', 'Cash on delivery', 'Inspect before you pay', 'Until {end}'],
  greeting: 'Happy Holidays',
  house: 'House of Fine Fragrance',
  enter: 'Click to open',
  tabs: { all: 'All', women: 'Women', men: 'Men', unisex: 'Unisex', coffrets: 'Gift sets' },
  sort: { discount: 'Best discount', priceAsc: 'Price: low to high', priceDesc: 'Price: high to low' },
  emptyTab: 'No offers in this category right now.',
  promises: [
    ['100% authentic', 'Every bottle is genuine and checked before shipping.'],
    ['24/48h delivery', 'Anywhere in Morocco, inspect your parcel before paying.'],
    ['Cash on delivery', 'Pay when it arrives, worry-free.'],
  ],
  faqTitle: 'FAQ',
  faq: [
    ['When do the offers end?', 'Holiday prices run from {startYear} at 00:00 to {endYear} at 23:59 (GMT), while stocks last.'],
    ['Do I need a promo code?', 'No. The discount is already applied to the product price, in the cart and at checkout.'],
    ['Are the fragrances authentic?', 'Yes. NAY Parfum only sells original fragrances and original testers, checked before shipping.'],
    ['If I order on {end}, do I keep the holiday price?', 'Yes. You pay the price shown when you confirm your order.'],
  ],
  closingTitle: 'Give a great fragrance this year.',
  closingText: 'Holiday prices end on {end} at midnight.',
  soon: 'NAY Holidays open on {start}. See you very soon.',
  ended: 'NAY Holidays are over. Thank you, and happy 2027!',
  backToShop: 'Explore the shop',
  shopNow: 'Start shopping',
  waitKicker: 'Before the opening',
  waitTitle: 'Shop right now',
  waitText: 'The whole shop stays open: original fragrances, testers and gift sets, delivered in 24/48h and paid on delivery.',
  shopCats: [
    ['Women', '/shop/women', 'Fragrances for her'],
    ['Men', '/shop/men', 'Fragrances for him'],
    ['Testers', '/testeurs', 'Great fragrances, gentle prices'],
    ['Original fragrances', '/parfums-originaux', 'Sealed bottles'],
    ['Gift sets', '/coffrets', 'Ready to give'],
  ],
  limited: 'While stocks last',
  off: 'off',
  dropKicker: 'Today’s drop',
  dropTitle: 'New in today',
  dropDay: (d: number, total: number) => `Day ${d} of ${total}`,
  dropText: (n: number) => `Every day at midnight (GMT), ${n} new fragrances join the holiday prices and stay there until {end}.`,
  dropNext: 'Next drop in',
  dropFirst: 'First drop in',
  dropLast: 'Last drop of the event',
  dropSoon: 'Today’s fragrances are revealed at midnight.',
};

const ar: NoelCopy = {
  ...fr,
  heroA: 'فن العطور،',
  heroB: 'بأسعار الأعياد.',
  heroSub: (p: number) => `حتى −${p}% على مختارات من العطور الأصلية والتسترات. توصيل 24/48 ساعة والدفع عند الاستلام.`,
  explore: 'استكشف المجموعة',
  ring: (p: number) => `LES FÊTES NAY  •  −${p}%  •  {d1} — {d2} DÉC.  •  `,
  lockupSub: 'على مختارات من العطور الأصلية والتسترات',
  openingOn: 'الافتتاح يوم {start}',
  liveNow: 'جارٍ الآن',
  pricesFrom: 'سعر الأعياد ابتداءً من {start}',
  discover: 'اكتشف المختارات',
  selection: 'مختارات',
  teaserTitle: 'عطور المناسبة',
  services: ['أصلية 100%', 'توصيل 24/48 ساعة', 'الدفع عند الاستلام'],
  eventName: 'أعياد ناي',
  dates: '{Range}',
  datesLong: '{RangeYear}',
  upTo: 'حتى',
  headlineA: 'أرقى العطور،',
  headlineB: 'بأسعار الأعياد.',
  intro: 'طوال {days} يوماً، تخفض الدار أسعار عطورها الأكثر طلباً. تخفيضات حقيقية معروضة على كل منتج، دون الحاجة إلى رمز.',
  endsIn: 'ينتهي العرض بعد',
  startsIn: 'يبدأ بعد',
  days: 'أيام',
  hours: 'ساعات',
  minutes: 'دقائق',
  seconds: 'ثوان',
  seeAll: 'شاهد جميع العروض',
  gifts: 'أفكار هدايا',
  railTitle: 'العروض الأكثر طلباً',
  railKicker: 'مختارات الأعياد',
  seeAllShort: 'عرض الكل',
  productsCount: (n: number) => `${n} عطر بتخفيض`,
  band: ['أسعار الأعياد', 'أصلية 100%', 'توصيل 24/48 ساعة', 'الدفع عند الاستلام', 'المعاينة قبل الدفع', 'حتى {end}'],
  greeting: 'أعياد سعيدة',
  house: 'دار العطور الراقية',
  enter: 'انقر للفتح',
  tabs: { all: 'الكل', women: 'نساء', men: 'رجال', unisex: 'للجنسين', coffrets: 'علب الهدايا' },
  sort: { discount: 'أفضل تخفيض', priceAsc: 'السعر تصاعدياً', priceDesc: 'السعر تنازلياً' },
  emptyTab: 'لا توجد عروض في هذه الفئة حالياً.',
  promises: [
    ['أصلية 100%', 'كل قارورة أصلية ويتم فحصها قبل الشحن.'],
    ['توصيل 24/48 ساعة', 'في جميع أنحاء المغرب، مع معاينة الطرد قبل الدفع.'],
    ['الدفع عند الاستلام', 'ادفع عند وصول طلبك بكل راحة.'],
  ],
  faqTitle: 'أسئلة شائعة',
  faq: [
    ['متى تنتهي العروض؟', 'أسعار الأعياد سارية من {startYear} على الساعة 00:00 إلى {endYear} على الساعة 23:59 (بتوقيت غرينتش)، في حدود المخزون.'],
    ['هل أحتاج إلى رمز تخفيض؟', 'لا. التخفيض مطبق مسبقاً على سعر المنتج، في السلة وعند الطلب.'],
    ['هل العطور أصلية؟', 'نعم. ناي بارفان تبيع فقط العطور الأصلية والتسترات الأصلية، ويتم فحصها قبل الشحن.'],
    ['إذا طلبت يوم {end}، هل أحتفظ بسعر الأعياد؟', 'نعم. السعر المعتمد هو المعروض عند تأكيد طلبك.'],
  ],
  closingTitle: 'أهدِ عطراً راقياً هذا العام.',
  closingText: 'تنتهي أسعار الأعياد يوم {end} عند منتصف الليل.',
  soon: 'تنطلق أعياد ناي يوم {start}. نراكم قريباً.',
  ended: 'انتهت أعياد ناي. شكراً لكم وسنة 2027 سعيدة!',
  backToShop: 'اكتشف المتجر',
  shopNow: 'ابدأ التسوق',
  waitKicker: 'في انتظار الافتتاح',
  waitTitle: 'تسوّق من الآن',
  waitText: 'المتجر كله مفتوح: عطور أصلية، عطور تستر وعلب هدايا، توصيل خلال 24/48 ساعة والدفع عند الاستلام.',
  shopCats: [
    ['للنساء', '/shop/women', 'عطور لها'],
    ['للرجال', '/shop/men', 'عطور له'],
    ['عطور تستر', '/testeurs', 'عطور كبرى بأسعار لطيفة'],
    ['عطور أصلية', '/parfums-originaux', 'قنينات مختومة'],
    ['علب الهدايا', '/coffrets', 'جاهزة للإهداء'],
  ],
  limited: 'في حدود المخزون',
  off: 'تخفيض',
  dropKicker: 'إصدار اليوم',
  dropTitle: 'جديد اليوم',
  dropDay: (d: number, total: number) => `اليوم ${d} من ${total}`,
  dropText: (n: number) => `كل يوم عند منتصف الليل (بتوقيت غرينتش)، تنضم ${n} عطور جديدة إلى أسعار الأعياد وتبقى بها حتى {end}.`,
  dropNext: 'الإصدار القادم بعد',
  dropFirst: 'الإصدار الأول بعد',
  dropLast: 'آخر إصدار في الحدث',
  dropSoon: 'يُكشف عن عطور اليوم عند منتصف الليل.',
};

export type NoelCopyOptions = {
  startDate?: string;
  endDate?: string;
  /** Texts rewritten in the admin, per language. */
  texts?: EventTexts;
};

const cache = new Map<string, NoelCopy>();

/** The event copy for a language, with the event dates filled in and the admin's texts applied. */
export function getNoelCopy(locale: string, opts: NoelCopyOptions = {}): NoelCopy {
  const lang = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const start = opts.startDate || DEFAULT_NOEL_EVENT.startDate;
  const end = opts.endDate || DEFAULT_NOEL_EVENT.endDate;
  const own = opts.texts?.[lang] ?? {};
  const key = [lang, start, end, JSON.stringify(own)].join('|');
  const hit = cache.get(key);
  if (hit) return hit;
  const base = lang === 'ar' ? ar : lang === 'en' ? en : fr;
  const tokens = eventDateTokens(start, end, lang);
  const merged: NoelCopy = {
    ...base,
    ...(own.heroA ? { heroA: own.heroA } : {}),
    ...(own.heroB ? { heroB: own.heroB } : {}),
    ...(own.headlineA ? { headlineA: own.headlineA } : {}),
    ...(own.headlineB ? { headlineB: own.headlineB } : {}),
    ...(own.intro ? { intro: own.intro } : {}),
    ...(own.closingTitle ? { closingTitle: own.closingTitle } : {}),
    ...(own.closingText ? { closingText: own.closingText } : {}),
  };
  const out = withEventDates(merged, tokens);
  cache.set(key, out);
  return out;
}
