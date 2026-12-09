import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { errorResponse } = await requirePermission(req, 'products.edit');
    if (errorResponse) return errorResponse;

    const { id } = await params;
    const body = await req.json();
    const cleanName = String(body.name || '').trim();
    const cleanLabel = String(body.label || cleanName).trim();
    const cleanDescription = String(body.description || '').trim();
    const cleanImage = body.image ? String(body.image).trim() : null;

    if (!cleanName) {
      return NextResponse.json({ error: 'Le nom de la marque est requis.' }, { status: 400 });
    }

    const updated = await prisma.brand.update({
      where: { id },
      data: {
        name: cleanName,
        label: cleanLabel || cleanName,
        description: cleanDescription,
        image: cleanImage,
      },
    });

    // Keep linked products' brandLabel synchronized cleanly
    if (cleanLabel) {
      await prisma.product.updateMany({
        where: { brandId: updated.slug },
        data: { brandLabel: cleanLabel },
      });
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { errorResponse } = await requirePermission(req, 'products.delete');
    if (errorResponse) return errorResponse;

    const { id } = await params;

    const linkedProducts = await prisma.product.count({
      where: { brand: { id } },
    });

    if (linkedProducts > 0) {
      return NextResponse.json(
        {
          error: `Impossible de supprimer cette marque : ${linkedProducts} parfum${linkedProducts > 1 ? 's' : ''} y ${linkedProducts > 1 ? 'sont associés' : 'est associé'}.`,
        },
        { status: 400 }
      );
    }

    await prisma.brand.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
