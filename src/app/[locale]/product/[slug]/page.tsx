import React from 'react';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import ProductClient from './ProductClient';
import { Product } from '@/lib/products';
import { getProductFaq, createFaqJsonLd } from '@/lib/seoFaq';
import { Metadata } from 'next';
import { getNoelEventConfig } from '@/lib/noelEvent';
import { NOEL_EVENT_TAG } from '@/lib/noelEventTypes';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://nayparfum.ma').replace(/\/+$/, '');

function getCleanDisplayName(productName: string, brandLabel: string): string {
  const nameTrimmed = productName.trim();
  const nameLower = nameTrimmed.toLowerCase();
  const brandLower = brandLabel.trim().toLowerCase();

  if (nameLower.startsWith(brandLower) || nameLower.includes(brandLower)) {
    return nameTrimmed;
  }

  const brandNorm = brandLower.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const nameNorm = nameLower.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (nameNorm.startsWith(brandNorm) || nameNorm.includes(brandNorm)) {
    return nameTrimmed;
  }

  const stopWords = new Set(['pour', 'with', 'from', 'sans', 'dans', 'and']);
  const brandTokens = brandNorm.split(' ').filter((w) => w.length >= 4 && !stopWords.has(w));
  const firstWordName = nameNorm.split(' ')[0];
  if (brandTokens.some((token) => firstWordName === token)) {
    return nameTrimmed;
  }

  return `${brandLabel.trim()} ${nameTrimmed}`;
}

function extractPrimaryMl(rawSizes: string | null | undefined): string {
  try {
    const arr = JSON.parse(rawSizes || '[]');
    if (Array.isArray(arr) && arr[0]?.label) return String(arr[0].label).trim();
  } catch {}
  return '';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale?: string; slug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const decodedSlug = decodeURIComponent(resolvedParams.slug);
  let product: any = null;
  try {
    product = await prisma.product.findFirst({
      where: { slug: decodedSlug, published: true },
      include: { seo: true },
    });
  } catch (err: any) {
    console.warn('[generateMetadata] Prisma connection warning, retrying once...', err?.message || err);
    await new Promise((r) => setTimeout(r, 600));
    try {
      product = await prisma.product.findFirst({
        where: { slug: decodedSlug, published: true },
        include: { seo: true },
      });
    } catch (retryErr) {
      console.error('[generateMetadata] Retry failed:', retryErr);
    }
  }

  if (!product) {
    return { title: 'Produit introuvable' };
  }

  const locale = ['fr', 'en', 'ar'].includes(resolvedParams.locale || '')
    ? (resolvedParams.locale as 'fr' | 'en' | 'ar')
    : 'fr';
  const images: string[] = (() => {
    try {
      const parsed = JSON.parse(product.images || '[]');
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch {
      return [];
    }
  })();

  const displayName = getCleanDisplayName(product.name, product.brandLabel);
  const mlLabel = extractPrimaryMl(product.sizes);
  const mlSuffix = mlLabel ? ` ${mlLabel}` : '';
  const isMasterQuality = product.subcategory === 'master-copier';
  const isTester = !isMasterQuality && (product.isTester ?? true);
  const isInStock = (product.inStock ?? true) && (product.stock ?? 1) > 0;
  const family = product.subcategoryLabel || 'Parfum de Luxe';

  let title = '';
  let metaDescription = '';

  if (locale === 'fr' && product.seo?.seoTitle) {
    title = product.seo.seoTitle;
  } else if (locale === 'ar') {
    const tierAr = isMasterQuality ? 'ماستر كواليتي' : isTester ? 'تستر أصلي' : 'عطر أصلي';
    title = `${displayName}${mlSuffix} — ${tierAr} بالمغرب | ${product.price} درهم - NAY Parfums`;
  } else if (locale === 'en') {
    const tierEn = isMasterQuality ? 'Master Quality' : isTester ? 'Authentic Tester' : 'Original Perfume';
    title = `${displayName}${mlSuffix} — ${tierEn} in Morocco | ${product.price} MAD - NAY Parfums`;
  } else {
    const tierFr = isMasterQuality ? 'Master Qualité' : isTester ? 'Testeur Original' : 'Parfum Original';
    title = `${displayName}${mlSuffix} — ${tierFr} au Maroc | ${product.price} MAD - NAY Parfums`;
  }

  if (locale === 'fr' && product.seo?.metaDescription) {
    metaDescription = product.seo.metaDescription;
  } else if (locale === 'ar') {
    metaDescription = isMasterQuality
      ? `اطلب عطر ${displayName}${mlSuffix} (${family}) بنسخة ماستر كواليتي بالمغرب بسعر ${product.price} درهم من NAY Parfums. ثبات 8-12 ساعة، توصيل 24-48 ساعة وفحص الطرد قبل الدفع عند الاستلام.`
      : `اطلب ${displayName}${mlSuffix} من دار ${product.brandLabel} بالمغرب بسعر ${product.price} درهم من NAY Parfums. توصيل سريع 24-48 ساعة والدفع عند الاستلام مع إمكانية المعاينة.`;
  } else if (locale === 'en') {
    metaDescription = isMasterQuality
      ? `Order ${displayName}${mlSuffix} (${family}) Master Quality in Morocco for ${product.price} MAD at NAY Parfums. Prestige bottle & box, 8–12h+ longevity, 24–48h express delivery & Cash on Delivery inspection.`
      : `Order ${displayName}${mlSuffix} by ${product.brandLabel} in Morocco for ${product.price} MAD at NAY Parfums. Fast 24–48h delivery nationwide with Cash on Delivery inspection.`;
  } else if (isMasterQuality) {
    metaDescription = isInStock
      ? `Commandez ${displayName}${mlSuffix} (${family}) Master Qualité au Maroc à ${product.price} MAD chez NAY Parfums. Flacon & coffret soigné, tenue 8h-12h+, livraison 24-48h et inspection du colis avant paiement COD.`
      : `Découvrez ${displayName}${mlSuffix} (${family}) Master Qualité chez NAY Parfums Maroc. Consultez la pyramide olfactive complète et nos alternatives disponibles en stock.`;
  } else if (isInStock) {
    metaDescription = `Commandez ${displayName}${mlSuffix} de ${product.brandLabel} au Maroc à ${product.price} MAD chez NAY Parfums. ${isTester ? 'Testeur haute tenue' : 'Parfum original scellé'}, livraison express 24-48h partout au Maroc et paiement à la livraison (COD).`;
  } else {
    metaDescription = `Découvrez ${displayName}${mlSuffix} de ${product.brandLabel} au Maroc chez NAY Parfums. Actuellement en rupture de stock — consultez la fiche pour découvrir les alternatives disponibles.`;
  }

  const encodedSlug = encodeURIComponent(product.slug);
  const canonicalUrl = `${BASE_URL}/${locale}/product/${encodedSlug}`;
  const ogImage = product.seo?.ogImage || images[0] || `${BASE_URL}/android-chrome-512x512.png`;

  const extraKeywords = product.seo?.secondaryKeywords
    ? product.seo.secondaryKeywords
        .split(',')
        .map((k: string) => k.trim())
        .filter(Boolean)
    : [];

  return {
    title: { absolute: title },
    description: metaDescription,
    keywords: [
      ...(product.seo?.focusKeyword ? [product.seo.focusKeyword] : []),
      displayName,
      product.brandLabel,
      isMasterQuality
        ? `${displayName} master qualité maroc`
        : isTester
          ? 'testeur parfum original maroc'
          : 'parfum original maroc',
      isMasterQuality ? 'parfum master qualité maroc' : 'acheter parfum maroc',
      'prix parfum maroc',
      isMasterQuality ? 'عطور ماستر كواليتي المغرب' : 'عطور أصلية المغرب',
      family,
      ...extraKeywords,
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'fr-MA': `${BASE_URL}/fr/product/${encodedSlug}`,
        'en-MA': `${BASE_URL}/en/product/${encodedSlug}`,
        'ar-MA': `${BASE_URL}/ar/product/${encodedSlug}`,
        'x-default': `${BASE_URL}/fr/product/${encodedSlug}`,
      },
    },
    openGraph: {
      type: 'website',
      locale: locale === 'ar' ? 'ar_MA' : locale === 'en' ? 'en_US' : 'fr_MA',
      title: product.seo?.ogTitle && locale === 'fr' ? product.seo.ogTitle : title,
      description: product.seo?.ogDescription && locale === 'fr' ? product.seo.ogDescription : metaDescription,
      url: canonicalUrl,
      siteName: 'NAY Parfums',
      images: [
        {
          url: ogImage,
          alt: `${displayName}${mlSuffix} — ${product.brandLabel} | NAY Parfums Maroc`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: metaDescription,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale?: string; slug: string }>;
}) {
  const resolvedParams = await params;
  const currentLocale = ['fr', 'en', 'ar'].includes(resolvedParams.locale || '')
    ? (resolvedParams.locale as 'fr' | 'en' | 'ar')
    : 'fr';
  const decodedSlug = decodeURIComponent(resolvedParams.slug);

  let dbProduct: any = null;
  try {
    dbProduct = await prisma.product.findFirst({
      where: { slug: decodedSlug, published: true },
      include: { seo: true },
    });
  } catch (err: any) {
    console.warn('[ProductPage] Prisma connection warning, retrying once...', err?.message || err);
    await new Promise((r) => setTimeout(r, 700));
    try {
      dbProduct = await prisma.product.findFirst({
        where: { slug: decodedSlug, published: true },
        include: { seo: true },
      });
    } catch (retryErr) {
      console.error('[ProductPage] Retry also failed:', retryErr);
    }
  }

  if (!dbProduct) {
    notFound();
  }

  let dbRelated: any[] = [];
  try {
    const sameFamilyInStock = await prisma.product.findMany({
      where: {
        published: true,
        inStock: true,
        stock: { gt: 0 },
        subcategory: dbProduct.subcategory,
        id: { not: dbProduct.id },
      },
      take: 4,
    });
    dbRelated = [...sameFamilyInStock];

    if (dbRelated.length < 4) {
      const sameBrandInStock = await prisma.product.findMany({
        where: {
          published: true,
          inStock: true,
          stock: { gt: 0 },
          brandId: dbProduct.brandId,
          id: { notIn: [dbProduct.id, ...dbRelated.map((p) => p.id)] },
        },
        take: 4 - dbRelated.length,
      });
      dbRelated = [...dbRelated, ...sameBrandInStock];
    }

    if (dbRelated.length < 4) {
      const comparablePriceInStock = await prisma.product.findMany({
        where: {
          published: true,
          inStock: true,
          stock: { gt: 0 },
          gender: dbProduct.gender,
          price: {
            gte: Math.max(0, dbProduct.price * 0.75),
            lte: dbProduct.price * 1.25,
          },
          id: { notIn: [dbProduct.id, ...dbRelated.map((p) => p.id)] },
        },
        take: 4 - dbRelated.length,
      });
      dbRelated = [...dbRelated, ...comparablePriceInStock];
    }

    if (dbRelated.length < 4) {
      const generalInStock = await prisma.product.findMany({
        where: {
          published: true,
          inStock: true,
          stock: { gt: 0 },
          id: { notIn: [dbProduct.id, ...dbRelated.map((p) => p.id)] },
        },
        take: 4 - dbRelated.length,
      });
      dbRelated = [...dbRelated, ...generalInStock];
    }
  } catch (relatedErr) {
    console.warn('[ProductPage] Non-critical error fetching related products:', relatedErr);
  }

  let dbReviews: any[] = [];
  try {
    dbReviews = await prisma.review.findMany({
      where: { productSlug: decodedSlug },
      orderBy: { createdAt: 'desc' },
    });
  } catch (reviewsErr) {
    console.warn('[ProductPage] Non-critical error fetching reviews:', reviewsErr);
  }

  const transformProduct = (p: any): Product => ({
    id: p.id,
    slug: p.slug,
    sku: p.sku ?? null,
    name: p.name,
    brand: p.brandId,
    brandLabel: p.brandLabel,
    gender: p.gender,
    subcategory: p.subcategory,
    subcategoryLabel: p.subcategoryLabel ?? '',
    tagline: p.tagline ?? '',
    price: p.price,
    originalPrice: p.originalPrice ?? undefined,
    description: p.description ?? '',
    longDescription: p.longDescription ?? '',
    images: JSON.parse(p.images || '[]'),
    notes: JSON.parse(p.notes || '{"top":[],"heart":[],"base":[]}'),
    ingredients: p.ingredients ?? '',
    sizes: JSON.parse(p.sizes || '[]'),
    bottleColor: p.bottleColor,
    bottleColorLabel: p.bottleColorLabel ?? '',
    bottleMaterial: p.bottleMaterial,
    bottleMaterialLabel: p.bottleMaterialLabel ?? '',
    rating: p.rating ?? 0,
    reviewCount: p.reviewCount ?? 0,
    releaseDate: p.releaseDate ?? '',
    tags: JSON.parse(p.tags || '[]'),
    inStock: p.inStock ?? true,
    perfectSeason: p.perfectSeason ?? 'Toutes Saisons',
    isTester: p.isTester ?? false,
  });

  const serializedReviews = dbReviews.map((r: any) => ({
    ...r,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
    updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : r.updatedAt,
  }));

  const transformedProduct = transformProduct(dbProduct);

  let includedProducts: Product[] = [];
  if (dbProduct.subcategory === 'coffrets') {
    const standardProducts = await prisma.product.findMany({
      where: { published: true, subcategory: { not: 'coffrets' } },
    });
    const tags = typeof dbProduct.tags === 'string' ? JSON.parse(dbProduct.tags) : dbProduct.tags;
    includedProducts = (tags || [])
      .map((slug: string) => {
        const p = standardProducts.find((sp) => sp.slug === slug);
        return p ? transformProduct(p) : null;
      })
      .filter(Boolean);
  }

  const isMasterQuality = transformedProduct.subcategory === 'master-copier';
  const primarySize = transformedProduct.sizes?.[0]?.label || '100ml';
  const productTypeDescription = isMasterQuality
    ? 'Parfum Master Qualité (flacon & coffret soigné)'
    : transformedProduct.isTester
      ? 'Testeur original haute tenue'
      : 'Parfum original scellé';

  const genderFr =
    transformedProduct.gender === 'men'
      ? 'Homme'
      : transformedProduct.gender === 'women'
        ? 'Femme'
        : 'Unisexe';

  const additionalProperty: Array<{ '@type': string; name: string; value: string }> = [
    { '@type': 'PropertyValue', name: 'Contenance', value: primarySize },
    { '@type': 'PropertyValue', name: 'Gamme', value: isMasterQuality ? 'Master Qualité' : transformedProduct.isTester ? 'Testeur de Luxe' : 'Parfum Original' },
    { '@type': 'PropertyValue', name: 'Genre', value: genderFr },
  ];
  if (transformedProduct.subcategoryLabel) {
    additionalProperty.push({ '@type': 'PropertyValue', name: 'Famille olfactive', value: transformedProduct.subcategoryLabel });
  }
  if (transformedProduct.perfectSeason) {
    additionalProperty.push({ '@type': 'PropertyValue', name: 'Saison idéale', value: String(transformedProduct.perfectSeason) });
  }
  if (transformedProduct.notes?.top?.length) {
    additionalProperty.push({ '@type': 'PropertyValue', name: 'Notes de tête', value: transformedProduct.notes.top.join(', ') });
  }
  if (transformedProduct.notes?.heart?.length) {
    additionalProperty.push({ '@type': 'PropertyValue', name: 'Notes de cœur', value: transformedProduct.notes.heart.join(', ') });
  }
  if (transformedProduct.notes?.base?.length) {
    additionalProperty.push({ '@type': 'PropertyValue', name: 'Notes de fond', value: transformedProduct.notes.base.join(', ') });
  }

  const encodedSlug = encodeURIComponent(transformedProduct.slug);
  const productUrl = `${BASE_URL}/${currentLocale}/product/${encodedSlug}`;
  // A product at its Fêtes price: the reduced price is valid until the end of the event,
  // and the regular price is given as the strikethrough price.
  const isEventDeal =
    Array.isArray(transformedProduct.tags) &&
    (transformedProduct.tags as string[]).includes(NOEL_EVENT_TAG) &&
    !!transformedProduct.originalPrice &&
    transformedProduct.originalPrice > transformedProduct.price;
  const eventEnd = isEventDeal ? (await getNoelEventConfig()).endDate.slice(0, 10) : null;
  const priceValidUntil = eventEnd || `${new Date().getFullYear() + 1}-12-31`;
  const shippingFee = transformedProduct.price >= 800 ? 0 : 35;

  const jsonLd: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: transformedProduct.name,
    sku: transformedProduct.sku || `NAY-${transformedProduct.id}`,
    mpn: transformedProduct.sku || `NAY-${transformedProduct.id}`,
    image: transformedProduct.images.length > 0 ? transformedProduct.images : [`${BASE_URL}/android-chrome-512x512.png`],
    category: transformedProduct.subcategoryLabel
      ? `${isMasterQuality ? 'Parfums Master Qualité' : 'Parfums de Luxe'} > ${transformedProduct.subcategoryLabel}`
      : isMasterQuality
        ? 'Parfums Master Qualité'
        : 'Parfums de Luxe',
    description:
      transformedProduct.longDescription ||
      `${productTypeDescription} ${transformedProduct.name} (${primarySize}) par ${transformedProduct.brandLabel}. Livraison express 24-48h partout au Maroc et paiement à la livraison (COD) avec inspection du colis.`,
    brand: {
      '@type': 'Brand',
      name: transformedProduct.brandLabel,
    },
    additionalProperty,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'MAD',
      price: transformedProduct.price,
      priceValidUntil,
      ...(isEventDeal
        ? {
            priceSpecification: [
              { '@type': 'UnitPriceSpecification', price: transformedProduct.price, priceCurrency: 'MAD' },
              {
                '@type': 'UnitPriceSpecification',
                priceType: 'https://schema.org/StrikethroughPrice',
                price: transformedProduct.originalPrice,
                priceCurrency: 'MAD',
              },
            ],
          }
        : {}),
      itemCondition: 'https://schema.org/NewCondition',
      availability: transformedProduct.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      areaServed: { '@type': 'Country', name: 'Morocco' },
      seller: {
        '@type': 'Organization',
        '@id': `${BASE_URL}/#store`,
        name: 'NAY Parfums',
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'MA',
        returnPolicyCountry: 'MA',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
        itemDefectReturnFees: 'https://schema.org/FreeReturn',
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: shippingFee,
          currency: 'MAD',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'MA',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 2,
            unitCode: 'DAY',
          },
        },
      },
    },
    ...(transformedProduct.reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: transformedProduct.rating.toFixed(1),
            reviewCount: transformedProduct.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  if (serializedReviews && serializedReviews.length > 0) {
    jsonLd.review = serializedReviews.slice(0, 5).map((r: any) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.author || 'Client NAY',
      },
      datePublished: r.createdAt ? r.createdAt.split('T')[0] : '2026-01-01',
      reviewBody: r.comment || '',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating || 5,
        bestRating: 5,
        worstRating: 1,
      },
    }));
  }

  const faqItems = getProductFaq(transformedProduct, currentLocale);
  const faqJsonLd = createFaqJsonLd(faqItems);

  const homeLabel = currentLocale === 'ar' ? 'الرئيسية' : currentLocale === 'en' ? 'Home' : 'Accueil';
  const shopLabel = currentLocale === 'ar' ? 'المتجر' : currentLocale === 'en' ? 'Shop' : 'Boutique';
  const mqLabel = currentLocale === 'ar' ? 'عطور ماستر كواليتي' : currentLocale === 'en' ? 'Master Quality' : 'Parfums Master Qualité';
  const genderCategoryLabel =
    currentLocale === 'ar'
      ? transformedProduct.gender === 'men'
        ? 'عطور رجالية'
        : transformedProduct.gender === 'women'
          ? 'عطور نسائية'
          : 'عطور للجنسين'
      : currentLocale === 'en'
        ? transformedProduct.gender === 'men'
          ? "Men's Perfumes"
          : transformedProduct.gender === 'women'
            ? "Women's Perfumes"
            : 'Unisex Perfumes'
        : `Parfums ${genderFr}`;

  const breadcrumbElements: Array<{
    '@type': string;
    position: number;
    name: string;
    item: string;
  }> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: homeLabel,
      item: `${BASE_URL}/${currentLocale}`,
    },
    ...(isMasterQuality
      ? [
          {
            '@type': 'ListItem',
            position: 2,
            name: mqLabel,
            item: `${BASE_URL}/${currentLocale}/master-quality`,
          },
        ]
      : [
          {
            '@type': 'ListItem',
            position: 2,
            name: shopLabel,
            item: `${BASE_URL}/${currentLocale}/shop`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: genderCategoryLabel,
            item: `${BASE_URL}/${currentLocale}/shop/${transformedProduct.gender}`,
          },
        ]),
  ];

  if (transformedProduct.brand) {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: breadcrumbElements.length + 1,
      name: transformedProduct.brandLabel,
      item: `${BASE_URL}/${currentLocale}/brands/${encodeURIComponent(transformedProduct.brand)}`,
    });
  }

  breadcrumbElements.push({
    '@type': 'ListItem',
    position: breadcrumbElements.length + 1,
    name: transformedProduct.name,
    item: productUrl,
  });

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbElements,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <ProductClient
        product={transformedProduct}
        locale={currentLocale}
        relatedProducts={dbRelated.map(transformProduct)}
        initialReviews={serializedReviews}
        includedProducts={includedProducts}
      />
    </>
  );
}
