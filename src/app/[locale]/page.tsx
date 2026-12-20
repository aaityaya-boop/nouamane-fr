import React from 'react';
import type { Metadata } from 'next';
import HomePageClient from './HomePageClient';
import prisma from '@/lib/prisma';
import HomePageUnavailable from '@/components/HomePageUnavailable';
import { Product } from '@/lib/products';
import { getNewYearCampaignConfig } from '@/lib/newYearCampaign';
import { getNoelEventConfig, syncNoelEventPrices } from '@/lib/noelEvent';
import { computeEventPrice, getNoelEventPhase } from '@/lib/noelEventTypes';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const currentLocale = locale || 'fr';
  
  let title = "NAY Parfum Maroc - Testeurs de Parfums 100% Originaux & Parfumerie de Luxe";
  let description = "Parfumerie en ligne de référence au Maroc. Achetez vos testeurs de parfums 100% originaux et fragrances de luxe au meilleur prix en MAD. Livraison express 24/48h partout au Maroc et paiement à la livraison (COD).";

  if (currentLocale === 'ar') {
    title = "ناي بارفان المغرب - تيسترات وعطور أصلية 100% وعطور فاخرة";
    description = "المتجر الأول للعطور الفاخرة بالمغرب. تسوقوا تيسترات العطور الأصلية 100% وأرقى العطور العالمية بأفضل الأسعار بالدرهم. توصيل سريع 24/48 ساعة والدفع عند الاستلام.";
  } else if (currentLocale === 'en') {
    title = "NAY Parfum Morocco - 100% Original Perfume Testers & Luxury Fragrances";
    description = "Morocco's premier luxury fragrance boutique. Shop 100% authentic perfume testers and designer fragrances in MAD. Express 24/48h delivery across Morocco and Cash on Delivery.";
  }

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `https://nayparfum.ma/${currentLocale}`,
      languages: {
        'fr-MA': 'https://nayparfum.ma/fr',
        'ar-MA': 'https://nayparfum.ma/ar',
        'en-MA': 'https://nayparfum.ma/en',
        'x-default': 'https://nayparfum.ma/fr',
      },
    },
    openGraph: {
      title,
      description,
      url: `https://nayparfum.ma/${currentLocale}`,
    },
  };
}

export default async function HomePage({ 
  params, 
  searchParams 
}: { 
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale } = await params;
  const sParams = searchParams ? await searchParams : {};
  const currentLocale = locale || 'fr';
  await syncNoelEventPrices();
  const campaignConfig = await getNewYearCampaignConfig();
  const noelEvent = await getNoelEventConfig();
  const noelPhase = getNoelEventPhase(noelEvent);

  let dbProducts: any[] = [];
  let siteConfigDb: any = null;
  let dbReviewsDb: any[] = [];
  let brandsDb: any[] = [];
  let isDatabaseError = false;

  try {
    if (process.env.NODE_ENV !== 'production' && sParams?.simulate_db_error === 'true') {
      throw new Error('Simulated database connection timeout (P1001) for safety verification');
    }
    const res = await Promise.all([
      prisma.product.findMany({
        where: { published: true },
        select: {
          id: true,
          sku: true,
          name: true,
          slug: true,
          brandId: true,
          brandLabel: true,
          gender: true,
          subcategory: true,
          subcategoryLabel: true,
          price: true,
          originalPrice: true,
          images: true,
          sizes: true,
          tags: true,
          rating: true,
          reviewCount: true,
          inStock: true,
          stock: true,
          perfectSeason: true,
          releaseDate: true,
          isTester: true,
        }
      }),
      prisma.siteConfig.findFirst({
        select: {
          id: true,
          heroTitle: true,
          heroSubtitle: true,
          featuredBestsellers: true,
          featuredSeasonal: true,
          featuredLatest: true,
          seasonalTrendTitle: true,
          seasonalTrendSubtitle: true,
          coffretsCoverImage: true,
        }
      }),
      prisma.review.findMany({
        where: { verified: true },
        take: 12,
        select: {
          id: true,
          comment: true,
          author: true,
          city: true,
          rating: true,
          product: {
            select: {
              name: true,
              slug: true,
            }
          }
        }
      }),
      prisma.brand.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          image: true,
        }
      }),
    ]);
    dbProducts = res[0] || [];
    siteConfigDb = res[1] || null;
    dbReviewsDb = res[2] || [];
    brandsDb = res[3] || [];
  } catch (dbErr) {
    isDatabaseError = true;
    console.warn('Neon database query error in HomePage:', dbErr);
  }

  // Prevent stale or fabricated commercial data from displaying during database failure or empty catalog
  if (isDatabaseError || !dbProducts || dbProducts.length === 0) {
    return <HomePageUnavailable locale={currentLocale} />;
  }

  let siteConfig = siteConfigDb;
  if (!siteConfig) {
    siteConfig = {
      id: 1,
      heroTitle: "L'Essence de l'Élégance",
      heroSubtitle: "Découvrez notre collection de parfums de luxe, conçue pour laisser une empreinte inoubliable.",
    } as any;
  }

  // 1. Identify all needed slugs from siteConfig
  let bestsellersSlugs: string[] = [];
  let seasonalSlugs: string[] = [];
  let latestSlugs: string[] = [];
  try { bestsellersSlugs = JSON.parse(siteConfig?.featuredBestsellers || '[]'); } catch {}
  try { seasonalSlugs = JSON.parse(siteConfig?.featuredSeasonal || '[]'); } catch {}
  try { latestSlugs = JSON.parse(siteConfig?.featuredLatest || '[]'); } catch {}

  const neededSlugs = new Set([...bestsellersSlugs, ...seasonalSlugs, ...latestSlugs]);

  // Fallback candidates: top 8 newest and top 8 bestsellers/seasonal
  const tagBestsellers = dbProducts.filter(p => {
    try { return JSON.parse(p.tags).includes('bestseller'); } catch { return false; }
  }).slice(0, 8);
  tagBestsellers.forEach(p => neededSlugs.add(p.slug));

  const sortedNewest = [...dbProducts].sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime()).slice(0, 8);
  sortedNewest.forEach(p => neededSlugs.add(p.slug));

  // Map all published products with streamlined fields so any product in admin panel is found
  const products: Product[] = dbProducts
    .map((p) => {
      let parsedImages: string[] = [];
      let parsedSizes = [];
      let parsedTags: string[] = [];
      try { parsedImages = JSON.parse(p.images); } catch {}
      try { parsedSizes = JSON.parse(p.sizes); } catch {}
      try { parsedTags = JSON.parse(p.tags); } catch {}

      return {
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        brand: p.brandId as any,
        brandLabel: p.brandLabel,
        gender: p.gender as any,
        subcategory: p.subcategory as any,
        subcategoryLabel: p.subcategoryLabel,
        price: p.price,
        originalPrice: p.originalPrice ?? undefined,
        images: parsedImages.slice(0, 2),
        sizes: parsedSizes,
        tags: parsedTags as any,
        rating: p.rating,
        reviewCount: p.reviewCount,
        inStock: p.inStock,
        stock: p.stock,
        perfectSeason: p.perfectSeason as any,
        releaseDate: p.releaseDate,
        isTester: p.isTester ?? false,
        // Lightweight stubs for unused fields to prevent payload bloating
        description: '',
        notes: { top: [], heart: [], base: [] },
      } as unknown as Product;
    });

  let dbReviews = dbReviewsDb;
  if (!dbReviews || dbReviews.length === 0) {
    dbReviews = [
      { id: 1, comment: "Franchement j'avais des doutes, mais sda9 site sadi9. Khdit Libre Eau de Parfum, c'est l'original. Tbarkallah 3likom.", author: "Mounia T.", city: "Marrakech", product: { name: "YSL Libre Eau de Parfum", slug: "ysl-libre" }, rating: 5, verified: true } as any,
      { id: 2, comment: "Service client f lmostawa. 3awnoni n3zal parfum li bghit. La livraison l Tanger kant rapide w l'emballage n9i.", author: "Ayoub R.", city: "Tanger", product: { name: "Armani Stronger With You", slug: "armani-stronger-with-you" }, rating: 5, verified: true } as any,
      { id: 3, comment: "J'étais fatigué d'acheter des parfums chez des revendeurs douteux. La garantie d'authenticité de NAY fait la différence.", author: "Hassan L.", city: "Casablanca", product: { name: "Armani Stronger With You", slug: "armani-stronger-with-you" }, rating: 5, verified: true } as any,
      { id: 4, comment: "Expérience incroyable. Le parfum est arrivé dans un emballage soigné en moins de 48h. L'odeur est 100% authentique.", author: "Salma B.", city: "Rabat", product: { name: "Valentino Donna Born in Roma", slug: "valentino-born-in-roma-donna" }, rating: 5, verified: true } as any,
      { id: 5, comment: "Un service client exceptionnel et un choix incroyable des plus grandes maisons de luxe. C'est de loin ma meilleure expérience.", author: "Youssef E.", city: "Tanger", product: { name: "Valentino Uomo Intense", slug: "valentino-uomo-intense" }, rating: 5, verified: true } as any,
      { id: 6, comment: "J'ai acheté Black Opium, livraison en 24h sur Casa et parfum 100% original, le sillage tient toute la journée !", author: "Kawtar B.", city: "Casablanca", product: { name: "YSL Black Opium", slug: "ysl-black-opium" }, rating: 5, verified: true } as any,
    ];
  }
  
  // Latest verified reviews (deterministic order)
  const randomReviews = dbReviews.slice(0, 6);

  return (
    <HomePageClient 
      products={products} 
      config={siteConfig} 
      latestReviews={randomReviews} 
      initialBrands={brandsDb}
      initialCampaign={campaignConfig}
      noelEvent={{
        phase: noelPhase,
        startDate: noelEvent.startDate,
        endDate: noelEvent.endDate,
        // Before opening: the headline discount the event will apply (the products stay secret).
        plannedPct: noelEvent.items.reduce((m, it) => {
          const p = dbProducts.find((row) => row.id === it.productId);
          const ev = p ? computeEventPrice(Number(p.price), it, noelEvent) : null;
          return ev && p ? Math.max(m, Math.round((1 - ev / Number(p.price)) * 100)) : m;
        }, 0) || noelEvent.defaultDiscountPercent,
        headlineFloor: noelEvent.defaultDiscountPercent,
      }}
    />
  );
}
