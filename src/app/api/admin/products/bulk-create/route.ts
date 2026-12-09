import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';

type SectionType = 'tester' | 'original' | 'coffrets' | 'master-copier';

interface BulkProductInput {
  name?: string;
  slug?: string;
  sku?: string;
  brand?: string;
  brandLabel?: string;
  gender?: string;
  subcategory?: string;
  subcategoryLabel?: string;
  price?: number | string;
  originalPrice?: number | string | null;
  stock?: number | string;
  size?: string;
  images?: string[];
  tagline?: string;
  description?: string;
  longDescription?: string;
  perfectSeason?: string;
  published?: boolean;
  isTester?: boolean;
  notes?: { top?: string[]; heart?: string[]; base?: string[] };
}

function slugifyBase(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildAutoCopy(
  sectionType: SectionType,
  name: string,
  brandLabel: string,
  family: string,
  sizeLabel: string
) {
  const cleanBrand = brandLabel || 'Maison NAY';
  if (sectionType === 'tester') {
    return {
      tagline: `${name} — Testeur Authentique ${sizeLabel} · Même jus, même tenue.`,
      description: `Testeur authentique ${name} (${cleanBrand}) en flacon ${sizeLabel}. Jus 100% original issu de la maison, livré partout au Maroc avec paiement à la réception.`,
      longDescription: `Découvrez ${name} (${cleanBrand}) en format testeur authentique ${sizeLabel}. Exactement la même fragrance, les mêmes notes (${family || 'Haute Parfumerie'}) et la même tenue longue durée qu'en parfumerie, proposé en boîte neutre d'atelier à tarif privilégié.`,
    };
  }
  if (sectionType === 'original') {
    return {
      tagline: `${name} — Parfum Original Scellé ${sizeLabel} · Édition Boutique Officielle.`,
      description: `Parfum original neuf ${name} (${cleanBrand}) scellé sous cellophane d'origine avec code-barres et batch code vérifiable.`,
      longDescription: `${name} (${cleanBrand}) en édition originale scellée ${sizeLabel}. Boîte officielle neuve sous cellophane d'origine, authenticité certifiée et livraison express 24/48h partout au Maroc avec paiement à la réception.`,
    };
  }
  if (sectionType === 'coffrets') {
    return {
      tagline: `${name} — Coffret Cadeau Prestige NAY Parfums.`,
      description: `Coffret cadeau raffiné ${name} (${cleanBrand}), présentation soignée prête à offrir avec livraison express partout au Maroc.`,
      longDescription: `Offrez l'élégance avec le coffret ${name} (${cleanBrand}). Présenté dans un écrin soigné prêt à offrir, ce coffret réunit raffinement et haute tenue olfactive pour toutes vos occasions spéciales.`,
    };
  }
  return {
    tagline: `${name} — Édition Master Qualité (${sizeLabel}).`,
    description: `Découvrez ${name} en édition Master Qualité par NAY Parfums. Fidélité olfactive remarquable, sillage intense et finition flacon soignée (${family || 'Haute Parfumerie'}).`,
    longDescription: `${name} (${cleanBrand}) en édition Master Qualité incarne l'équilibre parfait entre élégance, tenue longue durée et fidélité aromatique. Présenté dans un flacon ${sizeLabel} aux finitions soignées, il offre un sillage raffiné idéal au quotidien comme pour vos grandes occasions. Livraison express partout au Maroc avec paiement à la réception.`,
  };
}

export async function POST(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'products.create');
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const rawItems: BulkProductInput[] = Array.isArray(body?.items) ? body.items : [];
    const sectionType: SectionType =
      body?.sectionType === 'tester' ||
      body?.sectionType === 'original' ||
      body?.sectionType === 'coffrets' ||
      body?.sectionType === 'master-copier'
        ? body.sectionType
        : body?.subcategory === 'coffrets'
        ? 'coffrets'
        : body?.subcategory === 'master-copier'
        ? 'master-copier'
        : body?.isTester
        ? 'tester'
        : 'master-copier';

    const defaultPublished = body?.defaultPublished === true;
    const autoEnrichCopy = body?.autoEnrichCopy !== false;
    const strictBrand = body?.strictBrand === true;

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: 'Aucun produit fourni pour la création en masse.' },
        { status: 400 }
      );
    }

    if (rawItems.length > 100) {
      return NextResponse.json(
        { error: 'Maximum 100 produits par import groupé.' },
        { status: 400 }
      );
    }

    const [brands, existingProducts] = await Promise.all([
      prisma.brand.findMany({
        select: { slug: true, name: true, label: true },
      }),
      prisma.product.findMany({
        select: { slug: true, sku: true },
      }),
    ]);

    if (brands.length === 0) {
      return NextResponse.json(
        { error: 'Aucune marque trouvée en base de données. Créez d’abord une marque.' },
        { status: 400 }
      );
    }

    const brandBySlug = new Map(brands.map((b) => [b.slug.toLowerCase(), b]));
    const fallbackBrand =
      brandBySlug.get('valentino') || brandBySlug.get('dior') || brands[0];

    const usedSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()));
    const usedSkus = new Set(
      existingProducts
        .map((p) => (p.sku ? p.sku.toLowerCase() : ''))
        .filter(Boolean)
    );

    const resolveBrand = (item: BulkProductInput) => {
      if (item.brand) {
        const direct = brandBySlug.get(item.brand.trim().toLowerCase());
        if (direct) return direct;
      }
      if (strictBrand) {
        return null;
      }
      const haystack = `${item.brandLabel || ''} ${item.name || ''}`.toLowerCase();
      const sortedBrands = [...brands].sort(
        (a, b) => (b.name?.length || 0) - (a.name?.length || 0)
      );
      for (const b of sortedBrands) {
        const n = (b.name || '').toLowerCase();
        const l = (b.label || '').toLowerCase();
        if ((n.length >= 3 && haystack.includes(n)) || (l.length >= 3 && haystack.includes(l))) {
          return b;
        }
      }
      return fallbackBrand;
    };

    const slugSuffix =
      sectionType === 'tester'
        ? 'tester'
        : sectionType === 'original'
        ? 'original'
        : sectionType === 'coffrets'
        ? 'coffret'
        : 'master-quality';

    const skuPrefix =
      sectionType === 'tester'
        ? 'TST'
        : sectionType === 'original'
        ? 'ORI'
        : sectionType === 'coffrets'
        ? 'COF'
        : 'MC';

    const allocateSlug = (rawName: string, rawSlug?: string) => {
      const base =
        slugifyBase(rawSlug || '') ||
        `${slugifyBase(rawName) || 'parfum'}-${slugSuffix}`;
      let candidate = base;
      let suffix = 2;
      while (usedSlugs.has(candidate.toLowerCase())) {
        candidate = `${base}-${suffix}`;
        suffix++;
      }
      usedSlugs.add(candidate.toLowerCase());
      return candidate;
    };

    const allocateSku = (rawSku?: string) => {
      if (rawSku && rawSku.trim() && !usedSkus.has(rawSku.trim().toLowerCase())) {
        usedSkus.add(rawSku.trim().toLowerCase());
        return rawSku.trim().toUpperCase();
      }
      for (let attempt = 0; attempt < 25; attempt++) {
        const candidate = `NAY-${skuPrefix}-${Math.floor(1000 + Math.random() * 9000)}`;
        if (!usedSkus.has(candidate.toLowerCase())) {
          usedSkus.add(candidate.toLowerCase());
          return candidate;
        }
      }
      const fallback = `NAY-${skuPrefix}-${Date.now().toString().slice(-6)}`;
      usedSkus.add(fallback.toLowerCase());
      return fallback;
    };

    const defaultPriceBySection =
      sectionType === 'tester'
        ? 299
        : sectionType === 'original'
        ? 890
        : sectionType === 'coffrets'
        ? 650
        : 350;

    const defaultSubcatBySection =
      sectionType === 'coffrets'
        ? 'coffrets'
        : sectionType === 'master-copier'
        ? 'master-copier'
        : 'floral';

    const defaultSubcatLabelBySection =
      sectionType === 'coffrets'
        ? 'Coffrets Cadeaux'
        : sectionType === 'master-copier'
        ? 'Master Qualité'
        : 'Boisé Aromatique';

    const createdProducts: any[] = [];
    const failedItems: Array<{ index: number; name: string; error: string }> = [];

    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i];
      const name = (item.name || '').trim();
      if (!name) {
        failedItems.push({ index: i, name: '(Sans nom)', error: 'Nom manquant' });
        continue;
      }

      try {
        const matchedBrand = resolveBrand(item);
        if (!matchedBrand) {
          failedItems.push({
            index: i,
            name,
            error: `Marque introuvable en base de données (${item.brandLabel || item.brand || 'non définie'}). Créez la marque d'abord.`,
          });
          continue;
        }
        const priceNum = Math.max(0, Number(item.price) || defaultPriceBySection);
        const origNum =
          item.originalPrice !== undefined &&
          item.originalPrice !== null &&
          item.originalPrice !== ''
            ? Number(item.originalPrice)
            : null;
        const stockNum =
          item.stock !== undefined && item.stock !== ''
            ? Math.max(0, parseInt(String(item.stock), 10) || 0)
            : 10;
        const sizeLabel =
          (item.size || (sectionType === 'coffrets' ? 'Coffret' : '100ml')).trim() || '100ml';
        const gender =
          item.gender === 'men' || item.gender === 'women' || item.gender === 'unisex'
            ? item.gender
            : 'unisex';
        const subcategory =
          sectionType === 'coffrets' || sectionType === 'master-copier'
            ? defaultSubcatBySection
            : (item.subcategory || defaultSubcatBySection).trim();
        const subcategoryLabel = (
          item.subcategoryLabel || defaultSubcatLabelBySection
        ).trim();
        const isTester = sectionType === 'tester';
        const published =
          item.published !== undefined ? Boolean(item.published) : defaultPublished;

        const autoCopy = autoEnrichCopy
          ? buildAutoCopy(
              sectionType,
              name,
              matchedBrand.label || matchedBrand.name,
              subcategoryLabel,
              sizeLabel
            )
          : { tagline: '', description: '', longDescription: '' };

        const images = Array.isArray(item.images)
          ? item.images.filter((u) => typeof u === 'string' && u.trim().length > 0)
          : [];

        const created = await prisma.product.create({
          data: {
            slug: allocateSlug(name, item.slug),
            sku: allocateSku(item.sku),
            name,
            brandId: matchedBrand.slug,
            brandLabel: item.brandLabel?.trim() || matchedBrand.label || matchedBrand.name,
            gender,
            subcategory,
            subcategoryLabel,
            tagline: item.tagline?.trim() || autoCopy.tagline,
            description: item.description?.trim() || autoCopy.description,
            longDescription: item.longDescription?.trim() || autoCopy.longDescription,
            ingredients: '',
            bottleColor: 'transparent',
            bottleColorLabel: 'Transparent',
            bottleMaterial: 'glass',
            bottleMaterialLabel: 'Verre',
            perfectSeason: item.perfectSeason || 'all',
            images: JSON.stringify(images),
            notes: JSON.stringify(item.notes || { top: [], heart: [], base: [] }),
            sizes: JSON.stringify([{ label: sizeLabel, price: priceNum }]),
            tags: JSON.stringify([sectionType === 'master-copier' ? 'master-quality' : sectionType]),
            price: priceNum,
            originalPrice: origNum && origNum > 0 ? origNum : null,
            testerPrice: isTester ? priceNum : null,
            rating: 5.0,
            reviewCount: 0,
            releaseDate: new Date().toISOString(),
            inStock: stockNum > 0,
            stock: stockNum,
            isTester,
            published,
          },
        });

        createdProducts.push(created);
      } catch (err: any) {
        console.error(`[bulk-create] Row ${i} (${name}) failed:`, err);
        failedItems.push({
          index: i,
          name,
          error: err?.message || 'Erreur insertion base de données',
        });
      }
    }

    if (createdProducts.some((p) => p.published)) {
      for (const path of [
        '/fr',
        '/fr/shop',
        '/fr/testeurs',
        '/fr/parfums-originaux',
        '/fr/coffrets',
        '/fr/master-quality',
      ]) {
        try {
          revalidatePath(path);
        } catch {}
      }
    }

    return NextResponse.json(
      {
        success: true,
        createdCount: createdProducts.length,
        failedCount: failedItems.length,
        products: createdProducts,
        failed: failedItems,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[bulk-create] Fatal error:', error);
    return NextResponse.json(
      { error: 'Erreur serveur lors de l’import en masse.' },
      { status: 500 }
    );
  }
}
