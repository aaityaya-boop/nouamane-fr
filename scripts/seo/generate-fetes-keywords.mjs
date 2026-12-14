// Keyword map for "Les Fêtes NAY" (Noël & Nouvel An 2027) in fr / ar / en, Darija included.
// Builds the keyword universe from seed lists (intent × occasion × city × audience × brand ×
// question) and maps each keyword to the page that should rank for it.
// No search volumes here: they are generated variants to track in Search Console / Keyword
// Planner, never a list to paste into a page.
// Usage: node scripts/seo/generate-fetes-keywords.mjs
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'docs', 'seo', 'fetes-2026');
const PAGE = { fr: '/fr/noel', en: '/en/noel', ar: '/ar/noel' };
const WHEEL = { fr: '/fr/roue-des-fetes', en: '/en/roue-des-fetes', ar: '/ar/roue-des-fetes' };

// ---------------------------------------------------------------- seeds
const BRANDS = [
  'Giorgio Armani', 'Armani', 'Yves Saint Laurent', 'YSL', 'Dior', 'Tom Ford', 'Chanel', 'Guerlain', 'Dolce & Gabbana', 'Dolce Gabbana',
  'Parfums de Marly', 'Gucci', 'Givenchy', 'Amouage', 'Versace', 'Jean Paul Gaultier', 'Louis Vuitton', 'Kayali', 'Narciso Rodriguez',
  'Hugo Boss', 'Creed', 'Burberry', 'Xerjoff', 'Valentino', 'Calvin Klein', 'Paco Rabanne', 'Rabanne', 'Carolina Herrera', 'Lancôme', 'Prada',
  'Hermès', 'Tiziana Terenzi', 'Maison Francis Kurkdjian', 'Elie Saab', 'Montale', "Victoria's Secret",
];
const PRODUCTS = [
  'Burberry Her', 'Parfums de Marly Layton', 'Chanel Chance', 'Kayali Vanille 28', 'Armani Si', 'Armani Si Fiori', 'YSL Myslf', 'Xerjoff Erba Pura',
  'Dior Homme Intense', 'Kayali Elixir 11', 'Paco Rabanne 1 Million', 'Tiziana Terenzi Gumin', 'Burberry Goddess', 'Acqua di Gio',
  'Acqua di Gio Parfum', 'Gucci Flora', 'Oriana Parfums de Marly', 'Kayali Vanilla Candy Rock Sugar', 'Armani Si Passione', 'Stronger With You',
  'Stronger With You Intensely', 'Narciso Rodriguez For Her', 'Coco Mademoiselle', 'Good Girl', 'Good Girl Gold', 'Lost Cherry', 'Rose Prick',
  "L'Interdit", 'My Way', 'The One Dolce Gabbana', 'Libre YSL', 'Libre Intense', 'Gentleman Givenchy', 'Bombshell', 'Dolce Gabbana King',
  'Mon Guerlain', 'Miss Dior', 'Narciso Rouge', 'Trésor Midnight Rose', 'Black Opium', 'Cinéma YSL', 'Amouage Epic', 'Gucci Guilty',
  'Amouage Honour', 'Boss Bottled', 'Born in Roma', 'Mon Paris', "Terre d'Hermès", 'Xerjoff Accento', 'Sauvage', 'Bleu de Chanel',
  'Aventus', 'Baccarat Rouge 540', 'Eros Versace', 'Le Male', 'La Vie est Belle', 'Delina', 'Pegasus', 'Oud Wood', 'Tobacco Vanille',
];
const CITIES = {
  fr: ['maroc', 'casablanca', 'casa', 'rabat', 'marrakech', 'tanger', 'fès', 'agadir', 'meknès', 'oujda', 'kénitra', 'tétouan', 'salé', 'témara',
    'mohammedia', 'el jadida', 'béni mellal', 'nador', 'safi', 'settat', 'khouribga', 'laâyoune', 'dakhla', 'essaouira', 'ifrane', 'taza',
    'berrechid', 'khémisset', 'larache', 'guelmim', 'errachidia', 'ouarzazate', 'al hoceima', 'bouskoura', 'dar bouazza'],
  en: ['morocco', 'casablanca', 'rabat', 'marrakech', 'tangier', 'fes', 'agadir', 'meknes', 'oujda', 'kenitra', 'tetouan', 'sale', 'mohammedia',
    'el jadida', 'essaouira', 'nador', 'dakhla', 'ifrane'],
  ar: ['المغرب', 'الدار البيضاء', 'كازا', 'الرباط', 'مراكش', 'طنجة', 'فاس', 'أكادير', 'مكناس', 'وجدة', 'القنيطرة', 'تطوان', 'سلا', 'تمارة',
    'المحمدية', 'الجديدة', 'بني ملال', 'الناظور', 'آسفي', 'سطات', 'خريبكة', 'العيون', 'الداخلة', 'الصويرة', 'إفران', 'تازة', 'برشيد', 'العرائش'],
};
const OCCASIONS = {
  fr: ['noël', 'noël 2026', 'nouvel an', 'nouvel an 2027', 'réveillon', 'réveillon du nouvel an', 'fêtes de fin d’année', 'fin d’année', '2027',
    'bonne année 2027', 'saint-sylvestre', 'les fêtes', 'fêtes 2026', 'décembre', 'bonane'],
  en: ['christmas', 'christmas 2026', 'new year', 'new year 2027', 'new year’s eve', 'holiday', 'holidays', 'festive season', '2027', 'december', 'xmas'],
  ar: ['رأس السنة', 'رأس السنة 2027', 'السنة الجديدة', 'السنة الجديدة 2027', 'عيد الميلاد', 'الكريسماس', 'نويل', 'أعياد نهاية السنة',
    'نهاية السنة', 'ليلة رأس السنة', 'بوناني', 'بونانة', '2027', 'دجنبر'],
};
const HEADS = {
  fr: [
    ['promo parfum', 'promotions', 'transactionnelle'], ['promotion parfum', 'promotions', 'transactionnelle'], ['parfum en promo', 'promotions', 'transactionnelle'],
    ['réduction parfum', 'promotions', 'transactionnelle'], ['soldes parfum', 'promotions', 'transactionnelle'], ['offre parfum', 'promotions', 'transactionnelle'],
    ['bon plan parfum', 'promotions', 'transactionnelle'], ['remise parfum', 'promotions', 'transactionnelle'], ['vente flash parfum', 'promotions', 'transactionnelle'],
    ['parfum pas cher', 'prix', 'transactionnelle'], ['parfum original pas cher', 'prix', 'transactionnelle'], ['parfum de marque pas cher', 'prix', 'transactionnelle'],
    ['parfum de luxe pas cher', 'prix', 'transactionnelle'], ['parfum moins cher', 'prix', 'transactionnelle'], ['prix parfum', 'prix', 'commerciale'],
    ['parfum original', 'authenticité', 'commerciale'], ['parfum authentique', 'authenticité', 'commerciale'], ['vrai parfum', 'authenticité', 'commerciale'],
    ['testeur parfum', 'testeurs', 'transactionnelle'], ['parfum testeur', 'testeurs', 'transactionnelle'], ['testeur parfum original', 'testeurs', 'transactionnelle'],
    ['cadeau parfum', 'cadeaux', 'commerciale'], ['idée cadeau parfum', 'cadeaux', 'commerciale'], ['parfum cadeau', 'cadeaux', 'commerciale'],
    ['coffret parfum', 'coffrets', 'transactionnelle'], ['coffret cadeau parfum', 'coffrets', 'transactionnelle'], ['parfum femme promo', 'femme', 'transactionnelle'],
    ['parfum homme promo', 'homme', 'transactionnelle'], ['parfum femme', 'femme', 'commerciale'], ['parfum homme', 'homme', 'commerciale'],
    ['acheter parfum', 'achat', 'transactionnelle'], ['acheter parfum en ligne', 'achat', 'transactionnelle'], ['parfumerie en ligne', 'achat', 'navigationnelle'],
    ['parfum livraison gratuite', 'livraison', 'transactionnelle'], ['parfum paiement à la livraison', 'livraison', 'transactionnelle'], ['code promo parfum', 'codes', 'transactionnelle'],
    ['parfum rkhis', 'darija', 'transactionnelle'], ['parfum original f lmaghrib', 'darija', 'transactionnelle'], ['taman parfum', 'darija', 'commerciale'],
  ],
  en: [
    ['perfume deals', 'promotions', 'transactional'], ['perfume sale', 'promotions', 'transactional'], ['fragrance deals', 'promotions', 'transactional'],
    ['perfume discount', 'promotions', 'transactional'], ['perfume offers', 'promotions', 'transactional'], ['cheap perfume', 'price', 'transactional'],
    ['affordable designer perfume', 'price', 'transactional'], ['original perfume', 'authenticity', 'commercial'], ['authentic perfume', 'authenticity', 'commercial'],
    ['perfume tester', 'testers', 'transactional'], ['perfume gift', 'gifts', 'commercial'], ['perfume gift set', 'gift sets', 'transactional'],
    ['perfume for women', 'women', 'commercial'], ['perfume for men', 'men', 'commercial'], ['buy perfume online', 'buying', 'transactional'],
    ['perfume promo code', 'codes', 'transactional'], ['luxury perfume', 'luxury', 'commercial'], ['perfume cash on delivery', 'delivery', 'transactional'],
  ],
  ar: [
    ['تخفيضات العطور', 'promotions', 'transactionnelle'], ['عروض العطور', 'promotions', 'transactionnelle'], ['عطور بتخفيض', 'promotions', 'transactionnelle'],
    ['تخفيض عطور', 'promotions', 'transactionnelle'], ['عطور رخيصة', 'prix', 'transactionnelle'], ['عطور بثمن مناسب', 'prix', 'transactionnelle'],
    ['أثمنة العطور', 'prix', 'commerciale'], ['عطور أصلية', 'authenticité', 'commerciale'], ['عطر أصلي', 'authenticité', 'commerciale'],
    ['عطور تستر', 'testeurs', 'transactionnelle'], ['تستر عطور أصلي', 'testeurs', 'transactionnelle'], ['هدية عطر', 'cadeaux', 'commerciale'],
    ['هدايا عطور', 'cadeaux', 'commerciale'], ['علبة عطر هدية', 'coffrets', 'transactionnelle'], ['عطور نسائية', 'femme', 'commerciale'],
    ['عطور رجالية', 'homme', 'commerciale'], ['شراء عطور أونلاين', 'achat', 'transactionnelle'], ['كود تخفيض عطور', 'codes', 'transactionnelle'],
    ['بارفان', 'darija', 'commerciale'], ['بارفان أصلي', 'darija', 'commerciale'], ['بارفان رخيص', 'darija', 'transactionnelle'],
    ['برفان', 'darija', 'commerciale'], ['عطور فاخرة', 'luxe', 'commerciale'], ['عطور الدفع عند الاستلام', 'livraison', 'transactionnelle'],
  ],
};
const AUDIENCES = {
  fr: ['pour femme', 'pour homme', 'pour elle', 'pour lui', 'pour maman', 'pour papa', 'pour ma femme', 'pour mon mari', 'pour ma copine',
    'pour mon copain', 'pour couple', 'unisexe', 'pour ado', 'pour collègue'],
  en: ['for her', 'for him', 'for women', 'for men', 'for mom', 'for dad', 'for wife', 'for husband', 'for girlfriend', 'for boyfriend', 'unisex'],
  ar: ['للنساء', 'للرجال', 'لها', 'له', 'للأم', 'للأب', 'للزوجة', 'للزوج', 'للخطيبة', 'للخطيب'],
};
const BRAND_MODS = {
  fr: ['promo', 'prix maroc', 'pas cher', 'promo noël', 'promo nouvel an', 'nouvel an 2027', 'testeur', 'original prix', 'cadeau', 'coffret', 'soldes', 'réduction'],
  en: ['deal', 'price morocco', 'sale', 'christmas deal', 'new year sale', 'tester', 'gift set'],
  ar: ['تخفيض', 'ثمن في المغرب', 'أصلي', 'عرض رأس السنة', 'تستر', 'هدية'],
};
const QUESTIONS = {
  fr: [
    'où acheter {h} au maroc', 'quel {h} offrir pour {o}', 'meilleure {h} pour {o}', 'comment trouver {h} au maroc', 'quand commencent les {h} de {o}',
    '{h} pour {o} : lequel choisir', 'est-ce que {h} est original', 'combien coûte {h} au maroc',
  ],
  en: ['where to buy {h} in morocco', 'best {h} for {o}', 'what {h} to give for {o}', 'how to find {h} in morocco', 'when do {o} {h} start'],
  ar: ['أين أشتري {h} في المغرب', 'أفضل {h} ل{o}', 'ما هو أفضل {h} هدية {o}', 'كيف أجد {h} في المغرب', 'متى تبدأ {h} {o}'],
};
const WHEEL_TERMS = {
  fr: ['roue de la chance', 'roue des fêtes', 'jeu concours', 'jeu de noël', 'gagner un code promo', 'roue cadeau', 'tirage au sort', 'jeu concours parfum'],
  en: ['spin the wheel', 'lucky wheel', 'holiday giveaway', 'win a discount code', 'christmas giveaway', 'perfume giveaway'],
  ar: ['عجلة الحظ', 'عجلة الأعياد', 'مسابقة', 'اربح كود تخفيض', 'هدية مجانية', 'مسابقة عطور'],
};

// ---------------------------------------------------------------- build
const rows = new Map();
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const add = (kw, lang, cluster, intent, page, priority, kind) => {
  const k = norm(kw);
  const key = `${lang}|${k.toLowerCase()}`;
  if (!rows.has(key)) rows.set(key, { kw: k, lang, cluster, intent, page, priority, kind });
};

for (const lang of ['fr', 'en', 'ar']) {
  const heads = HEADS[lang];
  const occ = OCCASIONS[lang];
  const cities = CITIES[lang];
  const aud = AUDIENCES[lang];
  const sep = lang === 'ar' ? ' ' : ' ';
  const inCity = (c) => (lang === 'fr' ? (c === 'maroc' ? 'au maroc' : c) : lang === 'en' ? (c === 'morocco' ? 'in morocco' : c) : c === 'المغرب' ? 'في المغرب' : c);

  for (const [h, cl, it] of heads) {
    add(h, lang, cl, it, PAGE[lang], 'P1', 'tête');
    for (const o of occ) {
      add(`${h}${sep}${o}`, lang, `${cl} · ${o}`, it, PAGE[lang], 'P1', 'moyenne traîne');
      for (const c of cities) add(`${h}${sep}${o}${sep}${inCity(c)}`, lang, `${cl} · ville`, it, PAGE[lang], c === cities[0] ? 'P1' : 'P2', 'longue traîne');
      for (const a of aud) add(`${h}${sep}${a}${sep}${o}`, lang, `${cl} · audience`, it, PAGE[lang], 'P2', 'longue traîne');
    }
    for (const c of cities) add(`${h}${sep}${inCity(c)}`, lang, `${cl} · ville`, it, PAGE[lang], 'P2', 'moyenne traîne');
  }
  for (const b of [...BRANDS, ...PRODUCTS]) {
    for (const m of BRAND_MODS[lang]) {
      add(`${b}${sep}${m}`, lang, 'marques', 'transactionnelle', PAGE[lang], 'P2', 'moyenne traîne');
      for (const c of cities.slice(0, 8)) add(`${b}${sep}${m}${sep}${inCity(c)}`, lang, 'marques · ville', 'transactionnelle', PAGE[lang], 'P3', 'longue traîne');
    }
    for (const o of occ.slice(0, 6)) add(`${b}${sep}${o}`, lang, 'marques · occasion', 'commerciale', PAGE[lang], 'P2', 'moyenne traîne');
  }
  for (const q of QUESTIONS[lang]) {
    for (const [h] of heads.slice(0, 14)) {
      for (const o of occ.slice(0, 8)) add(q.replace('{h}', h).replace('{o}', o), lang, 'questions (AEO)', 'informationnelle', PAGE[lang], 'P2', 'question');
    }
  }
  for (const w of WHEEL_TERMS[lang]) {
    add(w, lang, 'roue des fêtes', 'navigationnelle', WHEEL[lang], 'P2', 'moyenne traîne');
    for (const o of occ) add(`${w}${sep}${o}`, lang, 'roue des fêtes', 'navigationnelle', WHEEL[lang], 'P2', 'longue traîne');
    for (const c of cities.slice(0, 10)) add(`${w}${sep}${inCity(c)}`, lang, 'roue des fêtes', 'navigationnelle', WHEEL[lang], 'P3', 'longue traîne');
  }
  // brand name searches with the shop
  for (const nav of lang === 'ar' ? ['ناي بارفان', 'ناي للعطور', 'nay parfum'] : ['nay parfum', 'nay parfums', 'nayparfum', 'nayparfum.ma']) {
    for (const o of occ) add(`${nav}${sep}${o}`, lang, 'marque NAY', 'navigationnelle', PAGE[lang], 'P1', 'moyenne traîne');
  }
}

// ---------------------------------------------------------------- write
const list = [...rows.values()];
const order = { P1: 0, P2: 1, P3: 2 };
list.sort((a, b) => a.lang.localeCompare(b.lang) || order[a.priority] - order[b.priority] || a.cluster.localeCompare(b.cluster) || a.kw.localeCompare(b.kw));
fs.mkdirSync(OUT_DIR, { recursive: true });
const esc = (v) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const csv = ['mot_cle;langue;groupe;intention;page_cible;priorite;type', ...list.map((r) => [r.kw, r.lang, r.cluster, r.intent, r.page, r.priority, r.kind].map(esc).join(';'))];
fs.writeFileSync(path.join(OUT_DIR, 'mots-cles-fetes-nay-2026.csv'), `﻿${csv.join('\r\n')}`);

const count = (f) => list.filter(f).length;
const summary = {
  total: list.length,
  parLangue: { fr: count((r) => r.lang === 'fr'), ar: count((r) => r.lang === 'ar'), en: count((r) => r.lang === 'en') },
  parPriorite: { P1: count((r) => r.priority === 'P1'), P2: count((r) => r.priority === 'P2'), P3: count((r) => r.priority === 'P3') },
  parPage: Object.fromEntries([...new Set(list.map((r) => r.page))].map((p) => [p, count((r) => r.page === p)])),
};
fs.writeFileSync(path.join(OUT_DIR, 'resume.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary));
