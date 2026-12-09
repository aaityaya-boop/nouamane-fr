import { MetadataRoute } from 'next';

const DISALLOW_PRIVATE = [
  '/admin',
  '/api',
  '/*/checkout',
  '/*/cart',
  '/*/account',
  '/*/login',
  '/*/wishlist',
  '/*/invoice',
  '/*/order-confirmation',
  '/*/blog/preview',
  '/*/prototype-concept-a',
  '/*/prototype-concept-b',
  '/*/prototype-concept-c',
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://nayparfum.ma').replace(/\/+$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOW_PRIVATE,
      },
      // Major Search Engines & Image Discovery (Google, Bing, Apple)
      {
        userAgent: ['Googlebot', 'Googlebot-Image', 'Bingbot', 'Applebot'],
        allow: '/',
        disallow: DISALLOW_PRIVATE,
      },
      // Live Answer & Generative Search Retrieval Crawlers (GEO / AEO citations)
      {
        userAgent: [
          'OAI-SearchBot',
          'ChatGPT-User',
          'PerplexityBot',
          'Perplexity-User',
          'Claude-SearchBot',
          'Claude-User',
        ],
        allow: ['/', '/llms.txt', '/llms-full.txt'],
        disallow: DISALLOW_PRIVATE,
      },
      // Foundation Model Bulk Pre-Training Scrapers (Disallowed from raw scraping)
      {
        userAgent: ['GPTBot', 'CCBot', 'Google-Extended'],
        disallow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
