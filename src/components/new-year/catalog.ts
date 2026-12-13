import 'server-only';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { existsSync } from 'node:fs';
import path from 'node:path';
import prisma from '@/lib/prisma';


export async function requirePreview() {
  if (process.env.NODE_ENV !== 'development') notFound();
  const host = (await headers()).get('host') || '';
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) notFound();
}

export type EditItem = {
  slug: string; name: string; brand: string; image: string; gender: string; family: string;
  price?: number;
  previous?: number;
  volume?: string;
  bestseller?: boolean;
  winter?: boolean;
  gift?: boolean;
  offer?: boolean;

};

function array(value: string | null | undefined): unknown[] {
  try {
    const result = JSON.parse(value || '[]');
    return Array.isArray(result) ? result : [];
  } catch { return []; }
}

const photographs = new Map<string,string>([
  ['dior-dior-homme-intense-tester', '/images/catalog/dior-dior-homme-intense_0.jpg'],
  ['YSL-libre-intense-tester', '/images/catalog/libre-intense_0.jpg'],
  ['armani-stronger-with-you-absolutely-tester', '/images/catalog/armani-stronger-with-you-absolutely_0.jpg'],
  ['my-way-EDP-tester', '/images/catalog/my-way_0.jpg'],
  ['burberry-goddess-eau-de-parfum-tester', '/images/catalog/burberry-goddess-eau-de-parfum_0.jpg'],
  ['dior-sauvage-elixir-eau-de-parfum-tester', '/images/catalog/dior-sauvage-elixir-eau-de-parfum_0.jpg'],
]);
photographs.set('stronger-with-you-intensely-tester','/images/catalog/armani-stronger-with-you-intensely_0.jpg');
const editorialSlugs = [...photographs.keys()];
const archivePhotos:Record<string,string> = {
  'Jean-Paul-Gaultier-jpg-le-male-elixir-tester':'/images/catalog/paco-rabanne-le-male-elixir_0.jpg',
  'myslf-l-Absolu-yves-saint-laurent-testeur':'/images/catalog/yves-saint-laurent-myslf-absolu_0.jpg',
};
function photography(slug: string, images: string) {
  const matched = photographs.get(slug) || archivePhotos[slug];
  if (matched) return matched;
  const stem = slug.toLowerCase().replace(/-tester$/, '');
  if (/^[a-z0-9-]+$/.test(stem)) {
    const file = '/images/catalog/' + stem + '_0.jpg';
    if (existsSync(path.join(process.cwd(), 'public', file))) return file;
  }
  return array(images).find((v): v is string => typeof v === 'string' && !!v);
}

export async function readEdit(): Promise<EditItem[]> {
  await requirePreview();

  const [rows, settings] = await Promise.all([
    prisma.product.findMany({
      where: { published: true },
      select: { slug:true, name:true, brandLabel:true, gender:true, images:true, sizes:true,
        subcategory:true, subcategoryLabel:true, tags:true, perfectSeason:true, price:true, originalPrice:true }
    }),
    prisma.siteConfig.findFirst({select:{featuredBestsellers:true}})
  ]);
  const featured = array(settings?.featuredBestsellers);
  const selection:EditItem[] = [];
  for (const p of rows) {
    const tags = array(p.tags);
    const bestseller = tags.includes('bestseller') || featured.includes(p.slug);
    const gift = ['coffrets','gift-bundles','discovery-sets'].includes(p.subcategory);
    const campaign = tags.includes('new-year-2027');
    if (!photographs.has(p.slug) && !bestseller && !gift && !campaign) continue;
    const image = photography(p.slug,p.images);
    if (!image) continue;
    const sizes = array(p.sizes);
    // Match the initial size selected by the existing product detail page.
    const selectedSize = (sizes[1] ?? sizes[0]) as {price?:number;label?:string} | undefined;
    const price = selectedSize?.price || p.price;
    const previous = price === p.price && p.originalPrice && p.originalPrice > price ? p.originalPrice : undefined;
    selection.push({
      slug:p.slug, name:p.name, brand:p.brandLabel, gender:p.gender, family:p.subcategoryLabel,
      image, price, previous, volume:selectedSize?.label, bestseller,
      winter:/hiver|winter/i.test(p.perfectSeason), gift, offer:campaign && !!previous
    });
  }
  const priority = (slug:string) => editorialSlugs.includes(slug) ? editorialSlugs.indexOf(slug) : editorialSlugs.length;
  return selection.sort((a,b)=>priority(a.slug)-priority(b.slug)||a.name.localeCompare(b.name));
}



