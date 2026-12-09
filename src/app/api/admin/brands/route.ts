import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requirePermission, requireAnyPermission } from '@/lib/auth/rbac/serverGuard';

function sanitizeBrandSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFirstImage(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && typeof parsed[0] === 'string' && parsed[0].trim()) {
      return parsed[0].trim();
    }
  } catch {
    if (raw.startsWith('/') || raw.startsWith('http')) return raw;
  }
  return null;
}

export async function GET(req: Request) {
  try {
    const { errorResponse } = await requirePermission(req, 'products.view');
    if (errorResponse) return errorResponse;

    const [brands, products] = await Promise.all([
      prisma.brand.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        select: {
          id: true,
          brandId: true,
          price: true,
          stock: true,
          inStock: true,
          published: true,
          isTester: true,
          subcategory: true,
          images: true,
        },
      }),
    ]);

    const statsBySlug = new Map<
      string,
      {
        productCount: number;
        publishedCount: number;
        draftCount: number;
        testerCount: number;
        originalCount: number;
        masterQualityCount: number;
        coffretCount: number;
        inStockCount: number;
        outOfStockCount: number;
        totalUnits: number;
        inventoryValue: number;
        priceSum: number;
        sampleImages: string[];
      }
    >();

    for (const p of products) {
      const key = p.brandId;
      let entry = statsBySlug.get(key);
      if (!entry) {
        entry = {
          productCount: 0,
          publishedCount: 0,
          draftCount: 0,
          testerCount: 0,
          originalCount: 0,
          masterQualityCount: 0,
          coffretCount: 0,
          inStockCount: 0,
          outOfStockCount: 0,
          totalUnits: 0,
          inventoryValue: 0,
          priceSum: 0,
          sampleImages: [],
        };
        statsBySlug.set(key, entry);
      }

      entry.productCount += 1;
      if (p.published === false) entry.draftCount += 1;
      else entry.publishedCount += 1;

      if (p.subcategory === 'master-copier') entry.masterQualityCount += 1;
      else if (p.subcategory === 'coffrets') entry.coffretCount += 1;
      else if (p.isTester) entry.testerCount += 1;
      else entry.originalCount += 1;

      const stockUnits = p.stock ?? (p.inStock ? 10 : 0);
      const priceVal = Number(p.price) || 0;
      if (p.inStock && stockUnits > 0) entry.inStockCount += 1;
      else entry.outOfStockCount += 1;

      entry.totalUnits += stockUnits;
      entry.inventoryValue += stockUnits * priceVal;
      entry.priceSum += priceVal;

      if (entry.sampleImages.length < 4) {
        const firstImg = parseFirstImage(p.images);
        if (firstImg && !entry.sampleImages.includes(firstImg)) {
          entry.sampleImages.push(firstImg);
        }
      }
    }

    const enriched = brands.map((b) => {
      const s = statsBySlug.get(b.slug);
      return {
        ...b,
        stats: s
          ? {
              productCount: s.productCount,
              publishedCount: s.publishedCount,
              draftCount: s.draftCount,
              testerCount: s.testerCount,
              originalCount: s.originalCount,
              masterQualityCount: s.masterQualityCount,
              coffretCount: s.coffretCount,
              inStockCount: s.inStockCount,
              outOfStockCount: s.outOfStockCount,
              totalUnits: s.totalUnits,
              inventoryValue: Math.round(s.inventoryValue),
              avgPrice: s.productCount > 0 ? Math.round(s.priceSum / s.productCount) : 0,
              sampleImages: s.sampleImages,
            }
          : {
              productCount: 0,
              publishedCount: 0,
              draftCount: 0,
              testerCount: 0,
              originalCount: 0,
              masterQualityCount: 0,
              coffretCount: 0,
              inStockCount: 0,
              outOfStockCount: 0,
              totalUnits: 0,
              inventoryValue: 0,
              avgPrice: 0,
              sampleImages: [],
            },
      };
    });

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { errorResponse } = await requireAnyPermission(req, ['products.create', 'products.edit']);
    if (errorResponse) return errorResponse;

    const data = await req.json();
    const cleanName = String(data.name || '').trim();
    const cleanSlug = sanitizeBrandSlug(String(data.slug || cleanName));
    const cleanLabel = String(data.label || cleanName).trim();
    const cleanDescription =
      String(data.description || '').trim() ||
      `Maison ${cleanName} disponible chez NAY Parfums Maroc.`;
    const cleanImage = data.image ? String(data.image).trim() : null;

    if (!cleanName || !cleanSlug) {
      return NextResponse.json(
        { error: 'Veuillez renseigner au moins le nom et le slug de la marque.' },
        { status: 400 }
      );
    }

    const existing = await prisma.brand.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json(
        { error: `Une marque avec le slug "${cleanSlug}" existe déjà (${existing.name}).` },
        { status: 409 }
      );
    }

    const newBrand = await prisma.brand.create({
      data: {
        slug: cleanSlug,
        name: cleanName,
        label: cleanLabel || cleanName,
        description: cleanDescription,
        image: cleanImage,
      },
    });
    return NextResponse.json(newBrand);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
