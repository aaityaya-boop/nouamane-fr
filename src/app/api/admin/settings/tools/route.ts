import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';

function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'settings.view');
    if (errorResponse) return errorResponse;

    const [
      totalProducts,
      publishedProducts,
      draftProducts,
      mqTotal,
      mqPublished,
      outOfStockCount,
      seoCoveredCount,
      brandsCount,
      pendingOrdersCount,
      openSavCount,
      publishedBlogCount,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { published: true } }),
      prisma.product.count({ where: { published: false } }),
      prisma.product.count({ where: { subcategory: 'master-copier' } }),
      prisma.product.count({ where: { subcategory: 'master-copier', published: true } }),
      prisma.product.count({ where: { OR: [{ inStock: false }, { stock: { lte: 0 } }] } }),
      prisma.productSeo.count(),
      prisma.brand.count(),
      prisma.order.count({ where: { status: { in: ['pending', 'unconfirmed'] } } }),
      prisma.claimTicket.count({ where: { status: { notIn: ['RESOLVED', 'CLOSED'] } } }).catch(() => 0),
      prisma.blogPost.count({ where: { status: 'published' } }),
    ]);

    return NextResponse.json({
      success: true,
      telemetry: {
        totalProducts,
        publishedProducts,
        draftProducts,
        mqTotal,
        mqPublished,
        mqDrafts: Math.max(0, mqTotal - mqPublished),
        outOfStockCount,
        seoCoveredCount,
        brandsCount,
        pendingOrdersCount,
        openSavCount,
        publishedBlogCount,
      },
    });
  } catch (error) {
    console.error('[Settings Tools GET]', error);
    return NextResponse.json({ error: 'Impossible de charger le diagnostic' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'settings.edit');
    if (errorResponse) return errorResponse;

    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || '');

    if (action === 'revalidate_all') {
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
        '/fr/testeurs',
        '/fr/parfums-originaux',
        '/fr/parfums-orientaux',
        '/fr/coffrets',
        '/fr/blog',
        '/sitemap.xml',
      ];
      for (const p of paths) {
        try {
          revalidatePath(p);
        } catch {
          // ignore individual path errors
        }
      }
      return NextResponse.json({
        success: true,
        revalidatedCount: paths.length,
        message: `${paths.length} routes vitrine & sitemap.xml actualisées instantanément.`,
      });
    }

    if (action === 'export_catalog_csv') {
      const products = await prisma.product.findMany({
        include: { seo: { select: { seoScore: true, focusKeyword: true } } },
        orderBy: [{ subcategory: 'asc' }, { brandLabel: 'asc' }, { name: 'asc' }],
      });

      const header = [
        'ID',
        'SKU',
        'Nom',
        'Marque',
        'Genre',
        'Rayon',
        'Famille Olfactive',
        'Contenance',
        'Prix MAD',
        'Prix Barré MAD',
        'Stock',
        'En Stock',
        'Statut',
        'Score SEO',
        'Mot-Clé SEO',
        'Slug',
      ];

      const lines = [header.map(csvEscape).join(',')];
      for (const p of products) {
        let ml = '';
        try {
          const sizes = JSON.parse(p.sizes || '[]');
          if (Array.isArray(sizes) && sizes[0]?.label) ml = sizes[0].label;
        } catch {}
        const sectionLabel =
          p.subcategory === 'master-copier'
            ? 'Master Qualité'
            : p.subcategory === 'coffrets'
            ? 'Coffrets'
            : p.isTester
            ? 'Testeurs'
            : 'Parfums Originaux';

        lines.push(
          [
            p.id,
            p.sku || '',
            p.name,
            p.brandLabel,
            p.gender,
            sectionLabel,
            p.subcategoryLabel,
            ml,
            p.price,
            p.originalPrice ?? '',
            p.stock,
            p.inStock ? 'Oui' : 'Non',
            p.published ? 'Publié' : 'Brouillon',
            p.seo?.seoScore ?? 0,
            p.seo?.focusKeyword || '',
            p.slug,
          ]
            .map(csvEscape)
            .join(',')
        );
      }

      return NextResponse.json({
        success: true,
        filename: `nay-catalogue-complet-${new Date().toISOString().slice(0, 10)}.csv`,
        count: products.length,
        csv: '\uFEFF' + lines.join('\r\n'),
      });
    }

    if (action === 'export_config_json') {
      const [config, categorySeo] = await Promise.all([
        prisma.siteConfig.findFirst(),
        prisma.categorySeo.findMany(),
      ]);

      const safeConfig = config
        ? (({ adminPassword: _a, smtpPass: _s, resendApiKey: _r, ...rest }) => rest)(config)
        : {};

      return NextResponse.json({
        success: true,
        filename: `nay-config-backup-${new Date().toISOString().slice(0, 10)}.json`,
        payload: {
          exportedAt: new Date().toISOString(),
          brand: 'Maison NAY Parfums Maroc',
          siteConfig: safeConfig,
          categorySeo,
        },
      });
    }

    return NextResponse.json({ error: 'Action non reconnue' }, { status: 400 });
  } catch (error) {
    console.error('[Settings Tools POST]', error);
    return NextResponse.json({ error: 'Erreur lors de l’exécution de l’outil' }, { status: 500 });
  }
}
