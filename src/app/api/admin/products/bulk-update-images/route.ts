import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';

export const dynamic = 'force-dynamic';

interface ProductImageUpdateItem {
  productId: number | string;
  images: string[];
  mode?: 'replace' | 'append';
}

export async function POST(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'products.update');
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const rawUpdates: ProductImageUpdateItem[] = Array.isArray(body?.updates) ? body.updates : [];
    const defaultMode: 'replace' | 'append' = body?.mode === 'append' ? 'append' : 'replace';

    if (rawUpdates.length === 0) {
      return NextResponse.json(
        { error: 'Aucune mise à jour de photo fournie.' },
        { status: 400 }
      );
    }

    if (rawUpdates.length > 250) {
      return NextResponse.json(
        { error: 'Maximum 250 produits par lot de mise à jour photo.' },
        { status: 400 }
      );
    }

    const updatedIds: number[] = [];
    const failed: Array<{ productId: number | string; error: string }> = [];
    const touchedSlugs: string[] = [];

    for (const entry of rawUpdates) {
      const id = Number(entry.productId);
      if (!Number.isInteger(id) || id <= 0) {
        failed.push({ productId: entry.productId, error: 'ID produit invalide.' });
        continue;
      }

      const incomingImages = Array.isArray(entry.images)
        ? entry.images.map((u) => String(u).trim()).filter(Boolean)
        : [];

      if (incomingImages.length === 0) {
        failed.push({ productId: id, error: 'Aucune URL image fournie.' });
        continue;
      }

      try {
        const existing = await prisma.product.findUnique({
          where: { id },
          select: { id: true, slug: true, images: true },
        });

        if (!existing) {
          failed.push({ productId: id, error: 'Produit introuvable en base de données.' });
          continue;
        }

        const effectiveMode = entry.mode || defaultMode;
        let currentImages: string[] = [];
        if (typeof existing.images === 'string' && existing.images.trim()) {
          try {
            const parsed = JSON.parse(existing.images);
            if (Array.isArray(parsed)) {
              currentImages = parsed
                .map((u) => (typeof u === 'string' ? u.trim() : ''))
                .filter(Boolean);
            }
          } catch {
            currentImages = [];
          }
        }

        const finalImages =
          effectiveMode === 'append' && currentImages.length > 0
            ? Array.from(new Set([...currentImages, ...incomingImages]))
            : Array.from(new Set(incomingImages));

        await prisma.product.update({
          where: { id },
          data: { images: JSON.stringify(finalImages) },
        });

        updatedIds.push(id);
        if (existing.slug) touchedSlugs.push(existing.slug);
      } catch (err: any) {
        failed.push({
          productId: id,
          error: err?.message || 'Erreur mise à jour base de données.',
        });
      }
    }

    const staticPaths = [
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
    ];
    for (const p of staticPaths) {
      try {
        revalidatePath(p);
      } catch {
        // Non-blocking revalidation
      }
    }
    for (const slug of touchedSlugs.slice(0, 80)) {
      try {
        revalidatePath(`/fr/product/${slug}`);
        revalidatePath(`/en/product/${slug}`);
        revalidatePath(`/ar/product/${slug}`);
      } catch {
        // Non-blocking revalidation
      }
    }

    return NextResponse.json({
      success: true,
      updatedCount: updatedIds.length,
      failedCount: failed.length,
      updatedIds,
      failed,
    });
  } catch (error: any) {
    console.error('[bulk-update-images] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Erreur serveur lors de la mise à jour des photos.' },
      { status: 500 }
    );
  }
}
