import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';

function revalidatePublicCatalog() {
  const paths = [
    '/fr',
    '/en',
    '/ar',
    '/fr/shop',
    '/en/shop',
    '/ar/shop',
    '/fr/master-quality',
    '/en/master-quality',
    '/ar/master-quality',
    '/sitemap.xml',
  ];
  for (const path of paths) {
    try {
      revalidatePath(path);
    } catch {
      // Ignore revalidation errors in non-standard runtimes
    }
  }
}

export async function POST(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'products.edit');
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const published = Boolean(body?.published);
    const rawIds = Array.isArray(body?.ids) ? body.ids : null;
    const subcategory = typeof body?.subcategory === 'string' && body.subcategory.trim()
      ? body.subcategory.trim()
      : null;

    let resultCount = 0;

    if (rawIds && rawIds.length > 0) {
      const parsedIds = rawIds
        .map((id: unknown) => Number(id))
        .filter((n: number) => Number.isInteger(n) && n > 0);

      if (parsedIds.length === 0) {
        return NextResponse.json(
          { error: 'Aucun identifiant de produit valide fourni.' },
          { status: 400 }
        );
      }

      const updated = await prisma.product.updateMany({
        where: { id: { in: parsedIds } },
        data: { published },
      });
      resultCount = updated.count;
    } else if (subcategory) {
      const updated = await prisma.product.updateMany({
        where: {
          subcategory,
          published: !published,
        },
        data: { published },
      });
      resultCount = updated.count;
    } else {
      return NextResponse.json(
        { error: 'Veuillez fournir une liste de produits (ids) ou une catégorie (subcategory).' },
        { status: 400 }
      );
    }

    revalidatePublicCatalog();

    return NextResponse.json({
      success: true,
      published,
      updatedCount: resultCount,
    });
  } catch (error) {
    console.error('[bulk-publish] Failed to update publication status:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du statut de publication.' },
      { status: 500 }
    );
  }
}
