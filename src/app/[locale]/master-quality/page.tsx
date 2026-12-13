import React, { Suspense } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import ShopCatalog from '@/components/ShopCatalog';
import prisma from '@/lib/prisma';
import { Product } from '@/lib/products';
import { getMasterQualityCollectionFaq, createFaqJsonLd } from '@/lib/seoFaq';
import { ShieldCheck, Truck, Clock, ChevronDown } from 'lucide-react';
import type { Metadata } from 'next';

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://nayparfum.ma').replace(/\/+$/, '');

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const currentLocale = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  const isEn = currentLocale === 'en';
  const isAr = currentLocale === 'ar';

  const title = isAr
    ? 'عطور ماستر كواليتي بالمغرب — أكثر من 210 عطراً فاخراً | 350 درهم'
    : isEn
      ? 'Master Quality Perfumes in Morocco — 210+ Luxury Scents | 350 MAD'
      : 'Parfums Master Qualité au Maroc — 210+ Fragrances de Luxe | 350 MAD';

  const description = isAr
    ? 'اكتشف مجموعة عطور ماستر كواليتي لدى NAY Parfums بالمغرب (350 درهم): ديور، شانيل، توم فورد، نيشاني، زيرجوف، إيف سان لوران. توصيل سريع 24-48 ساعة مع فتح ومعاينة الطرد قبل الدفع عند الاستلام.'
    : isEn
      ? 'Shop 210+ Master Quality perfumes in Morocco at 350 MAD (Dior, Chanel, Tom Ford, Xerjoff, Nishane, YSL, Parfums de Marly). Express 24–48h delivery with Cash on Delivery parcel inspection.'
      : 'Commandez parmi 210+ parfums Master Qualité au Maroc à 350 MAD (Dior, Chanel, Tom Ford, Xerjoff, Nishane, YSL, Parfums de Marly, Chloé). Flacon & coffret soigné, tenue 8h-12h+, livraison 24-48h et vérification du colis avant paiement COD.';

  const canonicalUrl = `${BASE_URL}/${currentLocale}/master-quality`;

  return {
    title,
    description,
    keywords: [
      'parfum master qualité maroc',
      'master quality parfum maroc',
      'acheter parfum master qualité casablanca',
      'parfum master quality prix maroc 350 mad',
      'parfum haute tenue maroc',
      'parfums luxe pas cher maroc',
      'عطور ماستر كواليتي المغرب',
      'عطور ماستر كواليتي الدار البيضاء',
      'NAY Parfums Master Qualité',
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'fr-MA': `${BASE_URL}/fr/master-quality`,
        'en-MA': `${BASE_URL}/en/master-quality`,
        'ar-MA': `${BASE_URL}/ar/master-quality`,
        'x-default': `${BASE_URL}/fr/master-quality`,
      },
    },
    openGraph: {
      type: 'website',
      locale: isAr ? 'ar_MA' : isEn ? 'en_US' : 'fr_MA',
      title: `${title} | NAY Parfums`,
      description,
      url: canonicalUrl,
      siteName: 'NAY Parfums',
      images: [
        {
          url: `${BASE_URL}/android-chrome-512x512.png`,
          width: 512,
          height: 512,
          alt: 'Collection Parfums Master Qualité — NAY Parfums Maroc',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | NAY Parfums`,
      description,
      images: [`${BASE_URL}/android-chrome-512x512.png`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  };
}

export const revalidate = 3600;

export default async function MasterQualityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentLocale = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  const isEn = currentLocale === 'en';
  const isAr = currentLocale === 'ar';

  const [dbProducts, dbBrands, config] = await Promise.all([
    prisma.product.findMany({
      where: { published: true, subcategory: 'master-copier' },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.brand.findMany(),
    prisma.siteConfig.findFirst(),
  ]);

  let recommendedSlugs: string[] = [];
  try {
    recommendedSlugs = JSON.parse(config?.recommendedMaster || '[]');
  } catch {}

  const products: Product[] = dbProducts.map((p) => ({
    ...p,
    brand: p.brandId as any,
    gender: p.gender as any,
    subcategory: p.subcategory as any,
    images: JSON.parse(p.images || '[]'),
    notes: JSON.parse(p.notes || '{"top":[],"heart":[],"base":[]}'),
    sizes: JSON.parse(p.sizes || '[]'),
    tags: JSON.parse(p.tags || '[]'),
    bottleColor: p.bottleColor as any,
    bottleMaterial: p.bottleMaterial as any,
    perfectSeason: p.perfectSeason as any,
    originalPrice: p.originalPrice ?? undefined,
  }));

  const faqItems = getMasterQualityCollectionFaq(currentLocale);
  const faqJsonLd = createFaqJsonLd(faqItems);

  const pageUrl = `${BASE_URL}/${currentLocale}/master-quality`;
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#collection`,
    name: isAr
      ? 'مجموعة عطور ماستر كواليتي — NAY Parfums المغرب'
      : isEn
        ? 'Master Quality Perfumes Collection — NAY Parfums Morocco'
        : 'Collection Parfums Master Qualité — NAY Parfums Maroc',
    url: pageUrl,
    inLanguage: isAr ? 'ar-MA' : isEn ? 'en-MA' : 'fr-MA',
    isPartOf: { '@id': `${BASE_URL}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.slice(0, 30).map((prod, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${BASE_URL}/${currentLocale}/product/${encodeURIComponent(prod.slug)}`,
        item: {
          '@type': 'Product',
          name: prod.name,
          image: prod.images[0] || `${BASE_URL}/android-chrome-512x512.png`,
          brand: { '@type': 'Brand', name: prod.brandLabel },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'MAD',
            price: prod.price,
            availability: prod.inStock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            url: `${BASE_URL}/${currentLocale}/product/${encodeURIComponent(prod.slug)}`,
          },
        },
      })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isAr ? 'الرئيسية' : isEn ? 'Home' : 'Accueil',
        item: `${BASE_URL}/${currentLocale}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isAr ? 'عطور ماستر كواليتي' : isEn ? 'Master Quality Perfumes' : 'Parfums Master Qualité',
        item: pageUrl,
      },
    ],
  };

  return (
    <div className="bg-[#fafaf7] text-[#1A1A1A] min-h-screen relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Background Aura */}
      <div className="absolute top-0 left-1/2 w-[800px] h-[800px] bg-[#0ea5e9]/5 rounded-full blur-[150px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />

      {/* CSS for Liquid Glass Effect */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes liquid-glace {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        .liquid-glace-text {
          background: linear-gradient(
            110deg,
            #111111 10%,
            #0ea5e9 30%,
            #ffffff 45%,
            #e0f2fe 50%,
            #0ea5e9 55%,
            #111111 75%
          );
          background-size: 200% auto;
          color: transparent;
          -webkit-background-clip: text;
          background-clip: text;
          animation: liquid-glace 8s linear infinite;
        }
      `,
        }}
      />

      <Header />

      <section data-ny-pagehero className="relative pt-32 pb-12 lg:pt-48 lg:pb-16">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 text-center relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-bold tracking-[0.4em] uppercase text-[#0ea5e9] mb-4">
            {isAr ? 'مجموعة حصرية بالمغرب' : isEn ? 'Exclusive Morocco Collection' : 'Collection Exclusive Maroc'}
          </span>
          <h1 className="heading-font text-5xl sm:text-6xl lg:text-[90px] leading-none tracking-tight mb-6">
            <span className="liquid-glace-text">
              {isAr ? 'عطور' : isEn ? 'PERFUMES' : 'PARFUMS'}
            </span>
            <br />
            <span className="font-serif italic font-light text-[#0ea5e9] text-4xl sm:text-5xl lg:text-[80px] liquid-glace-text">
              {isAr ? 'ماستر كواليتي' : isEn ? 'Master Quality' : 'Master Qualité'}
            </span>
          </h1>
          <p className="mt-2 text-[13px] md:text-[15px] text-[#555] font-light max-w-2xl leading-[1.9] tracking-wide mb-10">
            {isAr
              ? 'اكتشف تشكيلتنا المختارة من عطور ماستر كواليتي: زجاجات وعلب فاخرة متقنة التشطيب وثبات يدوم طويلاً، مع توصيل سريع وفحص الطرد قبل الدفع في جميع مدن المغرب.'
              : isEn
                ? 'Explore our curated Master Quality collection: high-precision bottles and presentation boxes with long-lasting 8–12h+ performance, express 24–48h Morocco delivery, and Cash on Delivery inspection.'
                : "Découvrez notre sélection de parfums Master Qualité au Maroc : flacons et écrins de présentation soignés, haute tenue 8h–12h+ et vérification du colis avant paiement à la livraison."}
          </p>

          {/* Trust Signals */}
          <div className="flex flex-wrap justify-center gap-6 lg:gap-12 mt-2">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-[#0ea5e9]" />
              <span className="text-[11px] font-semibold tracking-widest uppercase text-[#111]">
                {isAr ? 'فحص قبل الدفع' : isEn ? 'Inspect Before Paying' : 'Vérification avant paiement'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Truck size={18} className="text-[#0ea5e9]" />
              <span className="text-[11px] font-semibold tracking-widest uppercase text-[#111]">
                {isAr ? 'الدفع عند الاستلام' : isEn ? 'Cash on Delivery' : 'Paiement à la livraison'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-[#0ea5e9]" />
              <span className="text-[11px] font-semibold tracking-widest uppercase text-[#111]">
                {isAr ? 'توصيل 24-48 ساعة' : isEn ? '24–48h Express Delivery' : 'Livraison 24–48h Maroc'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CATALOG */}
      <section className="relative z-10 max-w-[1600px] mx-auto px-6 lg:px-12 py-10">
        <Suspense fallback={<div className="text-[#9A9A9A] text-sm">Chargement du catalogue…</div>}>
          <ShopCatalog
            products={products}
            brands={dbBrands}
            lockedSubcategory="master-copier"
            recommendedSlugs={recommendedSlugs}
          />
        </Suspense>
      </section>

      {/* EDITORIAL AEO / GEO FAQ SECTION */}
      <section
        aria-label={isAr ? 'الأسئلة الشائعة حول ماستر كواليتي' : isEn ? 'Master Quality FAQ' : 'Questions Fréquentes Master Qualité'}
        className="relative z-10 max-w-[1000px] mx-auto px-6 lg:px-10 pt-10 pb-24"
      >
        <div className="border-t border-[#1A1A1A]/10 pt-14">
          <div className="text-center mb-10">
            <span className="text-[10px] font-bold tracking-[0.35em] uppercase text-[#0ea5e9]">
              {isAr ? 'دليل الشراء بالمغرب' : isEn ? 'Morocco Buying Guide' : 'Guide & Transparence Maroc'}
            </span>
            <h2 className="heading-font text-2xl sm:text-3xl font-semibold text-[#111] mt-2">
              {isAr
                ? 'أسئلة شائعة حول عطور ماستر كواليتي'
                : isEn
                  ? 'Frequently Asked Questions — Master Quality'
                  : 'Questions Fréquentes — Parfums Master Qualité'}
            </h2>
          </div>

          <div className="space-y-3">
            {faqItems.map((item, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="group bg-white border border-black/10 rounded-2xl px-6 py-4 transition-colors open:border-[#0ea5e9]/40"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-sm sm:text-[15px] font-semibold text-[#111]">
                  <span>{item.question}</span>
                  <ChevronDown
                    size={16}
                    className="text-[#0ea5e9] shrink-0 transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-[#555] leading-relaxed">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <CartDrawer />
    </div>
  );
}
