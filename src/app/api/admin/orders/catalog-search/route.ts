import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAnyPermission } from '@/lib/auth/rbac/serverGuard';

export const dynamic = 'force-dynamic';

const getPrimaryImage = (rawImages: string | null | undefined): string | null => {
  if (!rawImages) return null;
  try {
    const parsed = JSON.parse(rawImages);
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
      return parsed[0];
    }
  } catch {
    if (typeof rawImages === 'string' && rawImages.trim().startsWith('/')) {
      return rawImages.trim();
    }
  }
  return null;
};

const parseSizes = (rawSizes: unknown): Array<{ label: string; price: number }> => {
  try {
    const parsed = typeof rawSizes === 'string' ? JSON.parse(rawSizes) : rawSizes;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s) => s && typeof s.label === 'string' && Number.isFinite(Number(s.price)))
      .map((s) => ({ label: String(s.label).trim(), price: Math.max(0, Number(s.price)) }));
  } catch {
    return [];
  }
};

/**
 * GET /api/admin/orders/catalog-search?q=sauvage
 * Lightweight perfume search for manual order creation (WhatsApp / Instagram / Phone / Boutique).
 */
export async function GET(request: Request) {
  const { errorResponse } = await requireAnyPermission(request, [
    'orders.create',
    'orders.edit',
    'orders.confirm',
    'orders.prepare',
    'orders.view',
  ]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();

    const products = await prisma.product.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { brandLabel: { contains: q, mode: 'insensitive' } },
              { sku: { contains: q, mode: 'insensitive' } },
              { slug: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      select: {
        id: true,
        slug: true,
        name: true,
        sku: true,
        brandLabel: true,
        subcategoryLabel: true,
        price: true,
        sizes: true,
        images: true,
        stock: true,
        inStock: true,
        published: true,
      },
      orderBy: [{ inStock: 'desc' }, { stock: 'desc' }, { name: 'asc' }],
      take: 25,
    });

    return NextResponse.json({
      success: true,
      products: products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        sku: p.sku || null,
        brandLabel: p.brandLabel || null,
        categoryLabel: p.subcategoryLabel || null,
        price: Math.max(0, Number(p.price) || 0),
        sizes: parseSizes(p.sizes),
        image: getPrimaryImage(p.images),
        stock: p.stock,
        inStock: p.inStock,
        published: p.published,
      })),
    });
  } catch (error) {
    console.error('[Catalog Search API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Impossible de rechercher les produits.' },
      { status: 500 }
    );
  }
}
