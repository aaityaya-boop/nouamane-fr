import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';

// Revalidate sitemap hourly for rapid indexing of catalog updates & new Master Qualité listings
export const revalidate = 3600;

function parseProductImages(raw: string | null | undefined, baseUrl: string): string[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .map((u) => (u.startsWith('http://') || u.startsWith('https://') ? u : `${baseUrl}${u.startsWith('/') ? '' : '/'}${u}`))
      .slice(0, 3);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://nayparfum.ma').replace(/\/+$/, '');

  const [products, brands, blogPosts] = await Promise.all([
    prisma.product.findMany({
      where: { published: true },
      select: { slug: true, subcategory: true, images: true, updatedAt: true },
    }),
    prisma.brand.findMany({
      select: { slug: true, updatedAt: true },
    }),
    prisma.blogPost.findMany({
      where: { status: 'published' },
      select: { slug: true, title: true, updatedAt: true },
    }),
  ]);

  const now = new Date();

  const makeTrilingualAlternates = (subPath: string) => {
    const suffix = subPath === '/' ? '' : subPath;
    return {
      languages: {
        'fr-MA': `${baseUrl}/fr${suffix}`,
        'en-MA': `${baseUrl}/en${suffix}`,
        'ar-MA': `${baseUrl}/ar${suffix}`,
        'x-default': `${baseUrl}/fr${suffix}`,
      },
    };
  };

  // 1. Static Core, Collection & Master Qualité Routes (Trilingual hreflang)
  const staticDefs: Array<{ path: string; freq: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
    { path: '/', freq: 'daily', priority: 1.0 },
    { path: '/shop', freq: 'daily', priority: 0.95 },
    { path: '/master-quality', freq: 'daily', priority: 0.95 },
    { path: '/testeurs', freq: 'daily', priority: 0.95 },
    { path: '/parfums-originaux', freq: 'daily', priority: 0.9 },
    { path: '/parfums-orientaux', freq: 'daily', priority: 0.9 },
    { path: '/shop/men', freq: 'daily', priority: 0.9 },
    { path: '/shop/women', freq: 'daily', priority: 0.9 },
    { path: '/shop/unisex', freq: 'daily', priority: 0.9 },
    { path: '/testeurs/men', freq: 'daily', priority: 0.9 },
    { path: '/testeurs/women', freq: 'daily', priority: 0.9 },
    { path: '/testeurs/unisex', freq: 'daily', priority: 0.9 },
    { path: '/coffrets', freq: 'weekly', priority: 0.85 },
    { path: '/noel', freq: 'daily', priority: 0.95 },
    { path: '/roue-des-fetes', freq: 'daily', priority: 0.8 },
    { path: '/decouverte', freq: 'weekly', priority: 0.85 },
    { path: '/blog', freq: 'daily', priority: 0.9 },
    { path: '/scent-match', freq: 'weekly', priority: 0.9 },
    { path: '/perfume-finder', freq: 'weekly', priority: 0.85 },
    { path: '/faq', freq: 'weekly', priority: 0.85 },
    { path: '/ambassadeur', freq: 'monthly', priority: 0.75 },
    { path: '/contact', freq: 'monthly', priority: 0.75 },
    { path: '/suivi-commande', freq: 'monthly', priority: 0.75 },
    { path: '/legal/privacy', freq: 'yearly', priority: 0.5 },
    { path: '/legal/returns', freq: 'yearly', priority: 0.5 },
    { path: '/legal/terms', freq: 'yearly', priority: 0.5 },
  ];

  const staticRoutes: MetadataRoute.Sitemap = staticDefs.map((item) => {
    const suffix = item.path === '/' ? '' : item.path;
    return {
      url: `${baseUrl}/fr${suffix}`,
      lastModified: now,
      changeFrequency: item.freq,
      priority: item.priority,
      alternates: makeTrilingualAlternates(item.path),
    };
  });

  // 2. Dynamic Product Pages (with Google Image Sitemap entries + Trilingual hreflang)
  const productUrls: MetadataRoute.Sitemap = products.map((product) => {
    const encoded = encodeURIComponent(product.slug);
    const images = parseProductImages(product.images, baseUrl);
    return {
      url: `${baseUrl}/fr/product/${encoded}`,
      lastModified: product.updatedAt || now,
      changeFrequency: 'weekly',
      priority: product.subcategory === 'master-copier' ? 0.88 : 0.85,
      alternates: makeTrilingualAlternates(`/product/${encoded}`),
      ...(images.length > 0 ? { images } : {}),
    };
  });

  // 3. Dynamic Brand Pages (Trilingual hreflang)
  const brandUrls: MetadataRoute.Sitemap = brands.map((brand) => {
    const encoded = encodeURIComponent(brand.slug);
    return {
      url: `${baseUrl}/fr/brands/${encoded}`,
      lastModified: brand.updatedAt || now,
      changeFrequency: 'weekly',
      priority: 0.8,
      alternates: makeTrilingualAlternates(`/brands/${encoded}`),
    };
  });

  // 4. Dynamic Published Blog Post Pages
  const blogUrls: MetadataRoute.Sitemap = blogPosts.map((post) => {
    const isArabic = /[\u0600-\u06FF]/.test(post.title || '');
    const localePrefix = isArabic ? '/ar' : '/fr';
    const postUrl = `${baseUrl}${localePrefix}/blog/${encodeURIComponent(post.slug)}`;

    return {
      url: postUrl,
      lastModified: post.updatedAt || now,
      changeFrequency: 'weekly',
      priority: 0.82,
      alternates: {
        languages: isArabic
          ? { 'ar-MA': postUrl }
          : { 'fr-MA': postUrl, 'x-default': postUrl },
      },
    };
  });

  return [...staticRoutes, ...productUrls, ...brandUrls, ...blogUrls];
}
