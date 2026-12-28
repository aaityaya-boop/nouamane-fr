/**
 * Shared WhatsApp message builder for NAY Parfums admin order workflows.
 * Single source of truth used by:
 * - OrderDetailModal
 * - OrdersCallDeskView
 * - Orders registry table / mobile cards
 */

export type WaPresetKey =
  | 'CONFIRM'
  | 'OUT_OF_STOCK'
  | 'SHIPPED'
  | 'LOCATION'
  | 'UNREACHABLE'
  | 'ADVANCE';

export type WaLangKey = 'fr' | 'darija' | 'ar' | 'en';

export interface WaOrderItem {
  name: string;
  quantity?: number;
  price?: number;
  size?: string;
}

export interface WaOrderLike {
  orderNumber?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  shippingCity?: string | null;
  subtotal?: number | null;
  shippingCost?: number | null;
  discount?: number | null;
  total?: number | null;
  paidAmount?: number | null;
  trackingNumber?: string | null;
  items?: string | null;
}

export function normalizePhoneForWa(phone?: string | null): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  return digits.startsWith('0') ? `212${digits.slice(1)}` : digits;
}

export function parseWaOrderItems(raw?: string | null): WaOrderItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getCasablancaHour(): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value);
    return Number.isFinite(h) ? h : new Date().getHours();
  } catch {
    return new Date().getHours();
  }
}

function formatFirstName(fullName?: string | null): string {
  const clean = (fullName || '').trim();
  if (!clean) return 'Client';
  return clean.split(/\s+/)[0] || clean;
}

function formatSize(rawSize?: string | null, itemName?: string | null): string {
  const s = (rawSize || '').trim();
  if (!s) return '';
  const normalized = s.replace(/^(\d+)\s*(ml|g)$/i, '$1 $2').toLowerCase();
  const nameLower = (itemName || '').toLowerCase();
  if (nameLower.includes(s.toLowerCase()) || nameLower.includes(normalized)) {
    return '';
  }
  return ` (${s.replace(/^(\d+)\s*(ml)$/i, '$1 ml')})`;
}

function formatFullAddress(address?: string | null, city?: string | null): string {
  const a = (address || '').trim();
  const c = (city || '').trim();
  if (a && c) {
    if (a.toLowerCase().includes(c.toLowerCase())) return a;
    return `${a}, ${c}`;
  }
  return a || c || 'À préciser';
}

function formatMoney(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function formatItemBullets(
  items: WaOrderItem[],
  includePrices: boolean,
  freeLabel: string,
  fallbackLine: string
): string[] {
  if (items.length === 0) return [` * ${fallbackLine}`];
  return items.map((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const sizePart = formatSize(item.size, item.name);
    if (!includePrices) {
      return ` * ${item.name}${sizePart} × ${qty}`;
    }
    const unitPrice = Number(item.price);
    const priceText =
      Number.isFinite(unitPrice) && unitPrice > 0
        ? `${formatMoney(unitPrice * qty)} MAD`
        : Number.isFinite(unitPrice) && unitPrice === 0
        ? freeLabel
        : '';
    return ` * ${item.name}${sizePart} × ${qty}${priceText ? ` : ${priceText}` : ''}`;
  });
}

function getOrderPricingSummary(order: WaOrderLike, items: WaOrderItem[]) {
  const total = Math.max(0, Number(order.total) || 0);
  const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
  const remaining = Math.max(0, total - paid);
  const discount = Math.max(0, Number(order.discount) || 0);
  const itemsSubtotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * Math.max(1, Number(item.quantity) || 1),
    0
  );

  let shippingCost: number | null = null;
  if (
    order.shippingCost !== null &&
    order.shippingCost !== undefined &&
    Number.isFinite(Number(order.shippingCost))
  ) {
    shippingCost = Math.max(0, Number(order.shippingCost));
  } else if (itemsSubtotal > 0 && total > 0) {
    const inferred = Math.round((total - Math.max(0, itemsSubtotal - discount)) * 100) / 100;
    if (inferred >= 0 && inferred <= 150) shippingCost = inferred;
  }

  return { total, paid, remaining, discount, shippingCost };
}

function formatConfirmMessage(
  lang: WaLangKey,
  order: WaOrderLike,
  items: WaOrderItem[]
): string {
  const hour = getCasablancaHour();
  const isEvening = hour >= 18 || hour < 5;

  const fullName = (order.customerName || 'Client').trim();
  const firstName = formatFirstName(fullName);
  const num = order.orderNumber || '';
  const phone = (order.customerPhone || '').trim() || '—';
  const city = (order.shippingCity || 'votre ville').trim();
  const fullAddress = formatFullAddress(order.shippingAddress, order.shippingCity);
  const { total, paid, remaining, discount, shippingCost } = getOrderPricingSummary(order, items);
  const isMultiple =
    items.reduce((acc, it) => acc + Math.max(1, Number(it.quantity) || 1), 0) > 1;

  if (lang === 'en') {
    const greeting = isEvening ? `Good evening ${firstName}` : `Hello ${firstName}`;
    const closing = isEvening ? 'Have a wonderful evening! ✨' : 'Have a wonderful day! ✨';
    const itemLines = formatItemBullets(items, true, 'Complimentary (0 MAD)', 'Maison NAY Parfums selection');
    if (discount > 0) itemLines.push(` * 🏷️ Discount : -${formatMoney(discount)} MAD`);
    if (shippingCost !== null) {
      itemLines.push(
        shippingCost === 0
          ? ' * 🚚 Delivery fee : Free (0 MAD)'
          : ` * 🚚 Delivery fee : ${formatMoney(shippingCost)} MAD`
      );
    }
    if (paid > 0) itemLines.push(` * 💳 Advance paid : -${formatMoney(paid)} MAD`);
    itemLines.push(
      paid >= total && total > 0
        ? ' * 💵 Cash on delivery : 0 MAD (Already paid)'
        : ` * 💵 Total cash on delivery : ${formatMoney(remaining)} MAD`
    );

    return `${greeting} ✨,

Thank you so much for your order #${num} with Maison NAY Parfums 🛍️🤍

Before we prepare your parcel for dispatch 📦, could you please confirm that the details below are correct?

${isMultiple ? '🌸 Selected products :' : '🌸 Selected product :'}
${itemLines.join('\n')}
📍 Delivery details :
 * 👤 Full name : ${fullName}
 * 📞 Phone : ${phone}
 * 🏠 Address : ${fullAddress}

Please confirm these details and your availability to receive your order 😊

${closing}
The Maison NAY Parfums team`;
  }

  if (lang === 'ar') {
    const greeting = isEvening ? `مساء الخير ${firstName}` : `صباح الخير ${firstName}`;
    const closing = isEvening ? 'طابت أمسيتكم! ✨' : 'طاب يومكم! ✨';
    const itemLines = formatItemBullets(items, true, 'مجاني', 'طلب من دار NAY Parfums');
    if (discount > 0) itemLines.push(` * 🏷️ الخصم : -${formatMoney(discount)} MAD`);
    if (shippingCost !== null) {
      itemLines.push(
        shippingCost === 0
          ? ' * 🚚 مصاريف التوصيل : مجانية (0 MAD)'
          : ` * 🚚 مصاريف التوصيل : ${formatMoney(shippingCost)} MAD`
      );
    }
    if (paid > 0) itemLines.push(` * 💳 التسبيق المدفوع : -${formatMoney(paid)} MAD`);
    itemLines.push(
      paid >= total && total > 0
        ? ' * 💵 المبلغ المتبقي عند الاستلام : 0 MAD (تم الدفع بالكامل)'
        : ` * 💵 المبلغ عند الاستلام (نقداً) : ${formatMoney(remaining)} MAD`
    );

    return `${greeting} ✨،

شكراً جزيلاً على طلبكم #${num} من Maison NAY Parfums 🛍️🤍

قبل تحضير وشحن طلبكم 📦، هل يمكنكم تأكيد أن المعلومات التالية صحيحة؟

${isMultiple ? '🌸 المنتجات المختارة :' : '🌸 المنتج المختار :'}
${itemLines.join('\n')}
📍 معلومات التوصيل :
 * 👤 الاسم الكامل : ${fullName}
 * 📞 الهاتف : ${phone}
 * 🏠 العنوان : ${fullAddress}

المرجو تأكيد هذه التفاصيل وكذلك توفرّكم لاستلام طلبكم 😊

${closing}
فريق Maison NAY Parfums`;
  }

  if (lang === 'darija') {
    const greeting = isEvening ? `Bonsoir ${firstName}` : `Salam ${firstName}`;
    const closing = isEvening ? 'Bonne soirée à vous ! ✨' : 'Bonne journée à vous ! ✨';
    const itemLines = formatItemBullets(items, true, 'Fabour (0 MAD)', 'Commande Maison NAY Parfums');
    if (discount > 0) itemLines.push(` * 🏷️ Remise : -${formatMoney(discount)} MAD`);
    if (shippingCost !== null) {
      itemLines.push(
        shippingCost === 0
          ? ' * 🚚 Livraison : Gratuite (0 MAD)'
          : ` * 🚚 Livraison : ${formatMoney(shippingCost)} MAD`
      );
    }
    if (paid > 0) itemLines.push(` * 💳 Tassbiq déja mkhelless : -${formatMoney(paid)} MAD`);
    itemLines.push(
      paid >= total && total > 0
        ? " * 💵 Total li bqa f'yd l'livreur : 0 MAD (Khlssati kolchi)"
        : ` * 💵 Total à payer à la livraison (espèces) : ${formatMoney(remaining)} MAD`
    );

    return `${greeting} ✨,

Chokrane bzaf 3la la commande dyalk #${num} men Maison NAY Parfums 🛍️🤍

Qbel ma nwjedo l'colis dyalk 📦 l ${city}, momkin t'akdi lina wach had l'ma3loumat s7a7 ?

${isMultiple ? '🌸 Les produits sélectionnés :' : '🌸 Produit sélectionné :'}
${itemLines.join('\n')}
📍 Coordonnées de livraison :
 * 👤 Nom complet : ${fullName}
 * 📞 Téléphone : ${phone}
 * 🏠 Adresse : ${fullAddress}

Jawbina bach t'confirmé hadchi o wach tkouni disponible f l'istilam dyal l'commande 😊

${closing}
L'équipe Maison NAY Parfums`;
  }

  // Default: French
  const greeting = isEvening ? `Bonsoir ${firstName}` : `Bonjour ${firstName}`;
  const closing = isEvening ? 'Excellente soirée à vous ! ✨' : 'Excellente journée à vous ! ✨';
  const itemLines = formatItemBullets(items, true, 'Offert (0 MAD)', 'Sélection Maison NAY Parfums');
  if (discount > 0) itemLines.push(` * 🏷️ Remise : -${formatMoney(discount)} MAD`);
  if (shippingCost !== null) {
    itemLines.push(
      shippingCost === 0
        ? ' * 🚚 Frais de livraison : Offerts (0 MAD)'
        : ` * 🚚 Frais de livraison : ${formatMoney(shippingCost)} MAD`
    );
  }
  if (paid > 0) itemLines.push(` * 💳 Acompte déjà réglé : -${formatMoney(paid)} MAD`);
  itemLines.push(
    paid >= total && total > 0
      ? ' * 💵 Total à régler à la livraison : 0 MAD (Déjà réglé)'
      : ` * 💵 Total à régler à la livraison (espèces) : ${formatMoney(remaining)} MAD`
  );

  return `${greeting} ✨,

Merci beaucoup pour votre commande #${num} chez Maison NAY Parfums 🛍️🤍

Avant de préparer l'expédition de votre colis 📦, pourriez-vous nous confirmer que les informations ci-dessous sont bien exactes ?

${isMultiple ? '🌸 Produits sélectionnés :' : '🌸 Produit sélectionné :'}
${itemLines.join('\n')}
📍 Coordonnées de livraison :
 * 👤 Nom complet : ${fullName}
 * 📞 Téléphone : ${phone}
 * 🏠 Adresse : ${fullAddress}

Merci de nous confirmer ces détails ainsi que votre disponibilité pour la réception de votre commande 😊

${closing}
L'équipe Maison NAY Parfums`;
}

function formatOutOfStockMessage(
  lang: WaLangKey,
  order: WaOrderLike,
  items: WaOrderItem[]
): string {
  const hour = getCasablancaHour();
  const isEvening = hour >= 18 || hour < 5;
  const firstName = formatFirstName(order.customerName);
  const num = order.orderNumber || '';
  const isMultiple =
    items.reduce((acc, it) => acc + Math.max(1, Number(it.quantity) || 1), 0) > 1;

  if (lang === 'en') {
    const greeting = isEvening ? `Good evening ${firstName}` : `Hello ${firstName}`;
    const closing = isEvening ? 'Have a wonderful evening! ✨' : 'Have a wonderful day! ✨';
    const itemLines = formatItemBullets(items, false, '', 'Maison NAY Parfums fragrance');

    return `${greeting} ✨,

Thank you for your order #${num} with Maison NAY Parfums 🤍

We are sorry to inform you that the following item${isMultiple ? 's are' : ' is'} currently out of stock 📦 :
${itemLines.join('\n')}

Please let us know what you would prefer :
 * 1️⃣ Wait for restock (we will prioritize your order as soon as it arrives)
 * 2️⃣ Replace it with another similar fragrance (we'll gladly recommend our closest matches)
 * 3️⃣ Cancel your order with no obligation

Thank you for your understanding 😊

${closing}
The Maison NAY Parfums team`;
  }

  if (lang === 'ar') {
    const greeting = isEvening ? `مساء الخير ${firstName}` : `صباح الخير ${firstName}`;
    const closing = isEvening ? 'طابت أمسيتكم! ✨' : 'طاب يومكم! ✨';
    const itemLines = formatItemBullets(items, false, '', 'عطر من دار NAY Parfums');

    return `${greeting} ✨،

شكراً على طلبكم #${num} من Maison NAY Parfums 🤍

نعتذر منكم، ${isMultiple ? 'المنتجات التالية غير متوفرة حالياً في المخزون' : 'المنتج التالي غير متوفر حالياً في المخزون'} 📦 :
${itemLines.join('\n')}

المرجو إخبارنا بالخيار الذي يناسبكم :
 * 1️⃣ انتظار عودة التوفر (سنمنح طلبكم الأولوية فور وصوله)
 * 2️⃣ استبداله بعطر آخر مشابه (يسعدنا اقتراح أفضل البدائل)
 * 3️⃣ إلغاء الطلب بكل حرية

شكراً لتفهمكم وثقتكم بنا 😊

${closing}
فريق Maison NAY Parfums`;
  }

  if (lang === 'darija') {
    const greeting = isEvening ? `Bonsoir ${firstName}` : `Salam ${firstName}`;
    const closing = isEvening ? 'Bonne soirée à vous ! ✨' : 'Bonne journée à vous ! ✨';
    const itemLines = formatItemBullets(items, false, '', 'Parfum Maison NAY Parfums');

    return `${greeting} ✨,

Chokrane bzaf 3la la commande dyalk #${num} men Maison NAY Parfums 🤍

Smah lina bzaf, had ${isMultiple ? 'les produits rahoum' : 'le produit rah'} actuellement en rupture de stock 📦 :
${itemLines.join('\n')}

Gol lina chno li ynasbek afak :
 * 1️⃣ Tssna 7ta yrja3 l'stock (ghadi tkoun 3andek l'awlawiya)
 * 2️⃣ T'bedlo b parfum akhor qrîb lih (n'proposéw 3lik des choix)
 * 3️⃣ N'annuléw la commande bla mochkil

Chokrane 3la tafahom dyalk 😊

${closing}
L'équipe Maison NAY Parfums`;
  }

  // Default: French
  const greeting = isEvening ? `Bonsoir ${firstName}` : `Bonjour ${firstName}`;
  const closing = isEvening ? 'Excellente soirée à vous ! ✨' : 'Excellente journée à vous ! ✨';
  const itemLines = formatItemBullets(items, false, '', 'Parfum Maison NAY Parfums');

  return `${greeting} ✨,

Merci beaucoup pour votre commande #${num} chez Maison NAY Parfums 🤍

Nous sommes sincèrement désolés, ${isMultiple ? 'les produits suivants sont' : 'le produit suivant est'} actuellement en rupture de stock 📦 :
${itemLines.join('\n')}

Pourriez-vous nous indiquer l'option qui vous convient le mieux ?
 * 1️⃣ Attendre le réassort (votre commande sera prioritaire dès l'arrivée)
 * 2️⃣ Choisir un autre parfum similaire (nous vous conseillons avec plaisir)
 * 3️⃣ Annuler votre commande sans engagement

Merci beaucoup pour votre compréhension 😊

${closing}
L'équipe Maison NAY Parfums`;
}

export function buildOrderWaMessage(
  lang: WaLangKey,
  preset: WaPresetKey,
  order: WaOrderLike,
  itemsOverride?: WaOrderItem[],
  trackingNumber?: string
): string {
  const items =
    itemsOverride && itemsOverride.length > 0 ? itemsOverride : parseWaOrderItems(order.items);

  if (preset === 'CONFIRM') {
    return formatConfirmMessage(lang, order, items);
  }
  if (preset === 'OUT_OF_STOCK') {
    return formatOutOfStockMessage(lang, order, items);
  }

  const name = (order.customerName || 'Client').trim();
  const num = order.orderNumber || '';
  const city = (order.shippingCity || 'votre ville').trim();
  const itemsText = items.map((i) => `${i.quantity || 1}x ${i.name}`).join(', ') || 'Parfums NAY';
  const total = Number(order.total) || 0;
  const paid = Math.min(total, Math.max(0, Number(order.paidAmount) || 0));
  const remaining = Math.max(0, total - paid);
  const track = (trackingNumber || order.trackingNumber || '').trim();
  const trackingLine = track ? `\nCode suivi : ${track}` : '';

  if (lang === 'en') {
    const enTracking = track ? `\nTracking code : ${track}` : '';
    switch (preset) {
      case 'SHIPPED':
        return `Hello ${name} 🚚 Your Maison NAY Parfums order #${num} is on its way to ${city}!${enTracking}\n\nExact cash amount to prepare on delivery : *${formatMoney(remaining)} MAD*${paid > 0 ? ` (${formatMoney(paid)} MAD advance already deducted)` : ''}.\n\nPlease keep your phone reachable!`;
      case 'LOCATION':
        return `Hello ${name} 📍 Our courier is delivering in ${city} today. Could you please share your WhatsApp GPS location so we can deliver straight to your door? Thank you!`;
      case 'UNREACHABLE':
        return `Hello ${name} 📞 We tried reaching you by phone regarding your Maison NAY Parfums order #${num}, without success.\n\nPlease reply here or call us back soon to keep your order active before automatic cancellation.`;
      case 'ADVANCE':
        return `Hello ${name} ✨ Thank you for your Maison NAY Parfums order #${num}. To validate priority dispatch to ${city}, a 50 DH (or 100 DH) security deposit is requested.\n\nRIB CIH : 230 780 4567890123 45 (NAY PARFUMS)\nOr via Wafacash / CashPlus.\n\nPlease send us the transfer receipt here on WhatsApp.`;
    }
  }

  if (lang === 'darija') {
    switch (preset) {
      case 'SHIPPED':
        return `Salam ${name} 🚚 La commande dyalk #${num} kherjat m3a l'livreur l ${city} !${trackingLine}\n\nMontant li ghadi tkhless f'yd l'livreur : *${formatMoney(remaining)} MAD*${paid > 0 ? ` (Tassbiq ${formatMoney(paid)} MAD mnaqqass)` : ''}.\nKhalli télépone dyalk meftouh afak !`;
      case 'LOCATION':
        return `Salam ${name} 📍 L'livreur dyalna kayn lyoum f ${city}. Momkin tsift lina localisation GPS hna f WhatsApp bach ywassel lik l'colis tal l'bab ? Baraka Allahou fik !`;
      case 'UNREACHABLE':
        return `Salam ${name} 📞 Tasselna bik 3la wad la commande NAY Parfums #${num} (${itemsText}) o ma lqinach jawab.\nAfak jawbna hna awla 3ayt lina bach n'akdo lik l'envoi qbel ma t'annula. Chokrane !`;
      case 'ADVANCE':
        return `Salam ${name} ✨ Chokrane 3la la commande #${num}. Bach n'confirméw l'envoi dyal ${itemsText} l ${city}, khass ghir tassbiq dyal 50 DH.\n\nRIB CIH : 230 780 4567890123 45 (NAY PARFUMS)\nAwla Wafacash / CashPlus.\nSift lina l'reçu hna f WhatsApp.`;
    }
  }

  if (lang === 'ar') {
    switch (preset) {
      case 'SHIPPED':
        return `السلام عليكم ${name} 🚚 تم شحن طلبكم من NAY Parfums رقم #${num} وهو في طريقه إليكم نحو ${city}.${trackingLine}\n\nالمبلغ المطلوب عند التسليم: *${formatMoney(remaining)} درهم*${paid > 0 ? ` (بعد خصم التسبيق ${formatMoney(paid)} درهم)` : ''}.\nالمرجو إبقاء هاتفكم متاحاً لاستقبال الموزع.`;
      case 'LOCATION':
        return `السلام عليكم ${name} 📍 موزع التوصيل متواجد اليوم في ${city}. المرجو مشاركة موقعكم عبر GPS هنا في واتساب لتسليمكم الطلب مباشرة إلى باب منزلكم. شكراً جزيلاً!`;
      case 'UNREACHABLE':
        return `السلام عليكم ${name} 📞 حاولنا الاتصال بكم بخصوص طلب NAY Parfums رقم #${num} دون رد.\nالمرجو التواصل معنا أو الرد هنا لتأكيد الطلب والحفاظ على أولوية الشحن.`;
      case 'ADVANCE':
        return `السلام عليكم ${name} ✨ شكراً لطلبكم #${num}. لتأكيد الشحن السريع إلى ${city}، المرجو إرسال تسبيق رمزي بقيمة 50 درهم.\n\nRIB CIH : 230 780 4567890123 45 (NAY PARFUMS)\nأو عبر وفاكاش / كاش بلوس.\nيرجى إرسال وصل التحويل هنا.`;
    }
  }

  switch (preset) {
    case 'ADVANCE':
      return `Salam ${name} ✨ Merci pour votre commande NAY Parfums #${num}. Afin de valider l'expédition prioritaire de votre flacon de parfum, un acompte de sécurité de 50 DH (ou 100 DH) est souhaité.\n\nRIB CIH : 230 780 4567890123 45 (NAY PARFUMS)\nOu par Wafacash / CashPlus.\n\nMerci de nous transmettre le reçu de versement ici.`;
    case 'SHIPPED':
      return `Salam ${name} 🚚 Votre commande Maison NAY Parfums #${num} est en route avec notre livreur pour ${city} !${trackingLine}\n\nMontant exact à préparer en espèces à la livraison : *${formatMoney(remaining)} MAD*${paid > 0 ? ` (Acompte de ${formatMoney(paid)} MAD déjà déduit)` : ''}.\n\nMerci de garder votre téléphone joignable !`;
    case 'LOCATION':
      return `Salam ${name} 📍 Notre livreur est en tournée aujourd'hui à ${city}. Pourriez-vous svp nous partager votre localisation GPS WhatsApp pour vous livrer directement à votre porte ? Merci beaucoup !`;
    case 'UNREACHABLE':
      return `Salam ${name} 📞 Nous avons essayé de vous joindre par téléphone au sujet de votre commande NAY Parfums #${num}, sans succès.\n\nMerci de nous répondre ou de nous rappeler au plus vite afin de maintenir votre commande active avant son annulation automatique.`;
  }
}

export function buildOrderWaUrl(
  lang: WaLangKey,
  preset: WaPresetKey,
  order: WaOrderLike,
  itemsOverride?: WaOrderItem[],
  trackingNumber?: string
): string {
  const phone = normalizePhoneForWa(order.customerPhone);
  const text = buildOrderWaMessage(lang, preset, order, itemsOverride, trackingNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
