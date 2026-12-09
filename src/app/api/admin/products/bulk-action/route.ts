import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { requirePermission, requireAnyPermission } from '@/lib/auth/rbac/serverGuard';

function revalidateAllStorefrontCatalog() {
  const paths = [
    '/fr',
    '/en',
    '/ar',
    '/fr/shop',
    '/en/shop',
    '/ar/shop',
    '/fr/testeurs',
    '/en/testeurs',
    '/ar/testeurs',
    '/fr/parfums-originaux',
    '/en/parfums-originaux',
    '/ar/parfums-originaux',
    '/fr/coffrets',
    '/en/coffrets',
    '/ar/coffrets',
    '/fr/master-quality',
    '/en/master-quality',
    '/ar/master-quality',
    '/sitemap.xml',
  ];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {}
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body?.action || '');
    const rawIds = Array.isArray(body?.ids) ? body.ids : [];
    const ids: number[] = rawIds
      .map((x: unknown) => Number(x))
      .filter((n: number) => Number.isInteger(n) && n > 0);

    if (ids.length === 0) {
      return NextResponse.json({ error: 'Aucun produit sélectionné.' }, { status: 400 });
    }

    if (action === 'delete') {
      const { errorResponse } = await requirePermission(request, 'products.delete');
      if (errorResponse) return errorResponse;

      const products = await prisma.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, slug: true },
      });
      const slugs = products.map((p) => p.slug);
      if (slugs.length > 0) {
        await prisma.review.deleteMany({ where: { productSlug: { in: slugs } } });
      }
      const deleted = await prisma.product.deleteMany({ where: { id: { in: ids } } });
      revalidateAllStorefrontCatalog();
      return NextResponse.json({ success: true, action, updatedCount: deleted.count });
    }

    const { errorResponse } = await requireAnyPermission(request, [
      'products.edit',
      'products.edit_price',
    ]);
    if (errorResponse) return errorResponse;

    if (action === 'publish' || action === 'unpublish') {
      const published = action === 'publish';
      const updated = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { published },
      });
      revalidateAllStorefrontCatalog();
      return NextResponse.json({ success: true, action, published, updatedCount: updated.count });
    }

    if (action === 'set_stock') {
      const stock = Math.max(0, parseInt(String(body?.stock ?? 0), 10) || 0);
      const updated = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { stock, inStock: stock > 0 },
      });
      revalidateAllStorefrontCatalog();
      return NextResponse.json({ success: true, action, stock, updatedCount: updated.count });
    }

    if (action === 'adjust_stock') {
      const delta = parseInt(String(body?.delta ?? 0), 10) || 0;
      const targets = await prisma.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, stock: true },
      });
      let count = 0;
      for (const t of targets) {
        const nextStock = Math.max(0, (t.stock || 0) + delta);
        await prisma.product.update({
          where: { id: t.id },
          data: { stock: nextStock, inStock: nextStock > 0 },
        });
        count++;
      }
      revalidateAllStorefrontCatalog();
      return NextResponse.json({ success: true, action, delta, updatedCount: count });
    }

    if (action === 'set_price') {
      const price = Math.max(0, Number(body?.price) || 0);
      const originalPrice =
        body?.originalPrice !== undefined && body?.originalPrice !== '' && body?.originalPrice !== null
          ? Math.max(0, Number(body.originalPrice) || 0)
          : undefined;

      const targets = await prisma.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, sizes: true },
      });

      let count = 0;
      for (const t of targets) {
        let sizesStr = t.sizes;
        try {
          const parsed = JSON.parse(t.sizes);
          if (Array.isArray(parsed) && parsed.length === 1) {
            parsed[0].price = price;
            sizesStr = JSON.stringify(parsed);
          }
        } catch {}

        await prisma.product.update({
          where: { id: t.id },
          data: {
            price,
            ...(originalPrice !== undefined ? { originalPrice: originalPrice > 0 ? originalPrice : null } : {}),
            sizes: sizesStr,
          },
        });
        count++;
      }
      revalidateAllStorefrontCatalog();
      return NextResponse.json({ success: true, action, price, updatedCount: count });
    }

    if (action === 'apply_discount') {
      const percent = Math.min(80, Math.max(1, Number(body?.percent) || 10));
      const targets = await prisma.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, price: true, originalPrice: true, sizes: true },
      });

      let count = 0;
      for (const t of targets) {
        const basePrice = t.originalPrice && t.originalPrice > t.price ? t.originalPrice : t.price;
        const discounted = Math.max(1, Math.round(basePrice * (1 - percent / 100)));
        let sizesStr = t.sizes;
        try {
          const parsed = JSON.parse(t.sizes);
          if (Array.isArray(parsed) && parsed.length === 1) {
            parsed[0].price = discounted;
            sizesStr = JSON.stringify(parsed);
          }
        } catch {}

        await prisma.product.update({
          where: { id: t.id },
          data: {
            originalPrice: basePrice,
            price: discounted,
            sizes: sizesStr,
          },
        });
        count++;
      }
      revalidateAllStorefrontCatalog();
      return NextResponse.json({ success: true, action, percent, updatedCount: count });
    }

    return NextResponse.json({ error: 'Action groupée non reconnue.' }, { status: 400 });
  } catch (error) {
    console.error('[bulk-action] Error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour groupée.' },
      { status: 500 }
    );
  }
}
