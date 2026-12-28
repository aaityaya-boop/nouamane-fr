import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import { recordTimelineEvent } from '@/lib/orders/timeline';

export const dynamic = 'force-dynamic';

interface SubmittedOrderItem {
  id?: number | string | null;
  sku?: string | null;
  slug?: string | null;
  name: string;
  price: number;
  quantity: number;
  size?: string;
  image?: string | null;
  brandLabel?: string | null;
  categoryLabel?: string | null;
}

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

const extractLatestLogistics = (
  timeline: Array<{ carrier?: string | null; trackingNumber?: string | null }> | undefined
) => {
  if (!Array.isArray(timeline) || timeline.length === 0) {
    return { carrier: null as string | null, trackingNumber: null as string | null };
  }
  let carrier: string | null = null;
  let trackingNumber: string | null = null;
  for (let i = timeline.length - 1; i >= 0; i--) {
    if (!carrier && timeline[i]?.carrier) carrier = timeline[i].carrier || null;
    if (!trackingNumber && timeline[i]?.trackingNumber) {
      trackingNumber = timeline[i].trackingNumber || null;
    }
    if (carrier && trackingNumber) break;
  }
  return { carrier, trackingNumber };
};

/**
 * GET /api/admin/orders/[id]/items?q=sauvage
 * Lightweight catalog search for adding perfumes inside OrderDetailModal.
 * Uses orders permissions so confirmation agents can edit orders even without products.view.
 */
export async function GET(request: Request) {
  const { errorResponse } = await requireAnyPermission(request, [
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
        price: Number(p.price) || 0,
        sizes: parseSizes(p.sizes),
        image: getPrimaryImage(p.images),
        stock: typeof p.stock === 'number' ? p.stock : 0,
        inStock: Boolean(p.inStock),
        published: Boolean(p.published),
      })),
    });
  } catch (error) {
    console.error('[Order Items Search] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Impossible de rechercher les produits.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/orders/[id]/items
 * Modifies, adds, or removes items inside an existing order, recalculates
 * subtotal/discount/shipping/total/paymentStatus server-side, adjusts stock
 * delta if the order was already delivered, and records a full audit diff.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, errorResponse } = await requireAnyPermission(request, [
    'orders.edit',
    'orders.confirm',
    'orders.prepare',
  ]);
  if (errorResponse || !admin) return errorResponse!;

  try {
    const { id } = await params;
    const body = await request.json();
    const rawItems: SubmittedOrderItem[] = Array.isArray(body?.items) ? body.items : [];
    const reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 240) : '';

    if (rawItems.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Impossible de laisser une commande vide (0 article). Annulez ou supprimez la commande plutôt.',
        },
        { status: 400 }
      );
    }
    if (rawItems.length > 40) {
      return NextResponse.json(
        { success: false, error: 'Maximum 40 lignes de produits par commande.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { timeline: { orderBy: { createdAt: 'asc' } } },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Commande introuvable.' },
        { status: 404 }
      );
    }

    let previousItems: SubmittedOrderItem[] = [];
    try {
      previousItems = JSON.parse(order.items || '[]');
    } catch {
      previousItems = [];
    }

    // Lookup matching catalog products for authoritative metadata enrichment
    const idsToLoad = rawItems
      .map((it) => Number(it?.id))
      .filter((n) => Number.isInteger(n) && n > 0);
    const slugsToLoad = rawItems
      .map((it) => (typeof it?.slug === 'string' ? it.slug.trim() : ''))
      .filter(Boolean);

    const catalogProducts =
      idsToLoad.length > 0 || slugsToLoad.length > 0
        ? await prisma.product.findMany({
            where: {
              OR: [
                ...(idsToLoad.length > 0 ? [{ id: { in: idsToLoad } }] : []),
                ...(slugsToLoad.length > 0 ? [{ slug: { in: slugsToLoad } }] : []),
              ],
            },
            select: {
              id: true,
              slug: true,
              name: true,
              sku: true,
              brandLabel: true,
              subcategoryLabel: true,
              price: true,
              images: true,
              stock: true,
            },
          })
        : [];

    const byId = new Map(catalogProducts.map((p) => [p.id, p]));
    const bySlug = new Map(catalogProducts.map((p) => [p.slug.toLowerCase(), p]));

    // Validate & normalize new items
    const sanitizedItems: Array<{
      id: number;
      sku: string | null;
      slug: string;
      name: string;
      price: number;
      quantity: number;
      size: string;
      image: string;
    }> = [];

    for (const raw of rawItems) {
      const name = String(raw?.name || '').trim();
      if (!name) {
        return NextResponse.json(
          { success: false, error: 'Chaque ligne produit doit avoir un nom valide.' },
          { status: 400 }
        );
      }
      const qty = Math.floor(Number(raw?.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
        return NextResponse.json(
          { success: false, error: `Quantité invalide pour "${name}" (1 à 50).` },
          { status: 400 }
        );
      }
      const price = Math.round(Math.max(0, Number(raw?.price)) * 100) / 100;
      if (!Number.isFinite(price)) {
        return NextResponse.json(
          { success: false, error: `Prix invalide pour "${name}".` },
          { status: 400 }
        );
      }

      const numId = Number(raw?.id);
      const matched =
        (Number.isInteger(numId) && numId > 0 ? byId.get(numId) : undefined) ||
        (raw?.slug ? bySlug.get(String(raw.slug).toLowerCase()) : undefined);

      sanitizedItems.push({
        id: matched?.id ?? (Number.isInteger(numId) && numId > 0 ? numId : 0),
        sku: (raw?.sku ?? matched?.sku ?? null) || null,
        slug: String(raw?.slug || matched?.slug || '').trim(),
        name,
        price,
        quantity: qty,
        size: String(raw?.size || '100ml').trim(),
        image: String(raw?.image || getPrimaryImage(matched?.images) || '').trim(),
      });
    }

    // Authoritative server-side recalculation
    const newSubtotal =
      Math.round(
        sanitizedItems.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100
      ) / 100;

    const requestedShipping =
      body?.shippingCost !== undefined && body?.shippingCost !== null
        ? Math.max(0, Math.round(Number(body.shippingCost) * 100) / 100)
        : Math.max(0, Number(order.shippingCost) || 0);
    const newShippingCost = Number.isFinite(requestedShipping) ? requestedShipping : 0;

    const requestedDiscount =
      body?.discount !== undefined && body?.discount !== null
        ? Math.max(0, Math.round(Number(body.discount) * 100) / 100)
        : Math.max(0, Number(order.discount) || 0);
    const newDiscount = Number.isFinite(requestedDiscount)
      ? Math.min(newSubtotal, requestedDiscount)
      : 0;

    const newTotal = Math.max(
      0,
      Math.round((newSubtotal - newDiscount + newShippingCost) * 100) / 100
    );

    const paid = Math.max(0, Number(order.paidAmount) || 0);
    const newPaymentStatus =
      paid >= newTotal && newTotal > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';

    // Build clear human-readable audit diff
    const itemKey = (it: { slug?: string | null; name: string; size?: string }) =>
      `${(it.slug || it.name).toLowerCase()}__${(it.size || '').toLowerCase()}`;

    const prevMap = new Map<string, SubmittedOrderItem>();
    for (const p of previousItems) {
      prevMap.set(itemKey(p), p);
    }
    const nextMap = new Map<string, typeof sanitizedItems[number]>();
    for (const n of sanitizedItems) {
      nextMap.set(itemKey(n), n);
    }

    const diffLines: string[] = [];
    for (const [k, n] of nextMap.entries()) {
      const p = prevMap.get(k);
      if (!p) {
        diffLines.push(`+ Ajouté : ${n.quantity}× ${n.name} (${n.size}) · ${n.price} MAD`);
      } else {
        const changes: string[] = [];
        if (Number(p.quantity) !== n.quantity) {
          changes.push(`qté ${p.quantity} → ${n.quantity}`);
        }
        if (Number(p.price) !== n.price) {
          changes.push(`prix ${p.price} → ${n.price} MAD`);
        }
        if (changes.length > 0) {
          diffLines.push(`~ Modifié : ${n.name} (${changes.join(', ')})`);
        }
      }
    }
    for (const [k, p] of prevMap.entries()) {
      if (!nextMap.has(k)) {
        diffLines.push(`− Retiré : ${p.quantity || 1}× ${p.name}${p.size ? ` (${p.size})` : ''}`);
      }
    }
    if (Number(order.shippingCost) !== newShippingCost) {
      diffLines.push(`~ Livraison : ${order.shippingCost} → ${newShippingCost} MAD`);
    }
    if ((Number(order.discount) || 0) !== newDiscount) {
      diffLines.push(`~ Remise : ${Number(order.discount) || 0} → ${newDiscount} MAD`);
    }
    diffLines.push(`Total : ${order.total} MAD → ${newTotal} MAD`);
    if (reason) diffLines.push(`Motif : ${reason}`);

    // Adjust inventory only if the order was already marked 'delivered' (stock already deducted)
    if (order.status === 'delivered') {
      const qtyDeltaBySlug = new Map<string, number>();
      for (const p of previousItems) {
        const slug = typeof p?.slug === 'string' ? p.slug : '';
        if (slug) qtyDeltaBySlug.set(slug, (qtyDeltaBySlug.get(slug) || 0) - (Number(p.quantity) || 1));
      }
      for (const n of sanitizedItems) {
        if (n.slug) qtyDeltaBySlug.set(n.slug, (qtyDeltaBySlug.get(n.slug) || 0) + n.quantity);
      }
      for (const [slug, delta] of qtyDeltaBySlug.entries()) {
        if (delta === 0) continue;
        const prod = await prisma.product.findUnique({ where: { slug }, select: { id: true, stock: true } });
        if (prod) {
          const nextStock = Math.max(0, prod.stock - delta);
          await prisma.product.update({
            where: { id: prod.id },
            data: { stock: nextStock, inStock: nextStock > 0 },
          });
        }
      }
    }

    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        items: JSON.stringify(sanitizedItems),
        subtotal: newSubtotal,
        shippingCost: newShippingCost,
        discount: newDiscount > 0 ? newDiscount : null,
        total: newTotal,
        paymentStatus: newPaymentStatus,
      },
      include: { timeline: { orderBy: { createdAt: 'asc' } } },
    });

    await recordTimelineEvent({
      orderId: order.id,
      status: 'NOTE',
      title: 'Articles de la commande modifiés',
      description: diffLines.join(' · '),
      actorId: admin.id || null,
      actorName: admin.name || 'Équipe NAY',
      actorRole: admin.jobTitle || admin.role || 'STAFF',
      actorAvatar: admin.avatar || null,
      metadata: {
        action: 'ORDER_ITEMS_UPDATED',
        previousTotal: order.total,
        newTotal,
        itemCount: sanitizedItems.length,
        reason: reason || null,
      },
    });

    const refreshed = await prisma.order.findUnique({
      where: { id: order.id },
      include: { timeline: { orderBy: { createdAt: 'asc' } } },
    });

    const enrichedItems = sanitizedItems.map((it) => {
      const matched =
        (it.id ? byId.get(it.id) : undefined) ||
        (it.slug ? bySlug.get(it.slug.toLowerCase()) : undefined);
      return {
        ...it,
        image: it.image || getPrimaryImage(matched?.images) || null,
        brandLabel: matched?.brandLabel || null,
        categoryLabel: matched?.subcategoryLabel || null,
        currentStock: typeof matched?.stock === 'number' ? matched.stock : null,
      };
    });

    const logistics = extractLatestLogistics(refreshed?.timeline);
    const ozonAlreadyDispatched = Boolean(
      logistics.carrier === 'Ozon Express' && logistics.trackingNumber
    );

    return NextResponse.json({
      success: true,
      ozonAlreadyDispatched,
      ozonTrackingNumber: ozonAlreadyDispatched ? logistics.trackingNumber : null,
      codChanged: Number(order.total) !== newTotal,
      order: {
        ...(refreshed || updatedOrder),
        enrichedItems,
        ...(logistics.carrier ? { carrier: logistics.carrier } : {}),
        ...(logistics.trackingNumber ? { trackingNumber: logistics.trackingNumber } : {}),
      },
      message: `Commande #${order.orderNumber} mise à jour (${order.total} → ${newTotal} MAD).`,
    });
  } catch (error) {
    console.error('[Order Items PUT] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la modification des articles.' },
      { status: 500 }
    );
  }
}
