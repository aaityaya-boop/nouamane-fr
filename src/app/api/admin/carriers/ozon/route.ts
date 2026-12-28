import { NextResponse } from 'next/server';
import { requirePermission, requireAnyPermission } from '@/lib/auth/rbac/serverGuard';
import {
  fetchOzonCities,
  getOzonConfig,
  saveOzonConfig,
  testOzonConnection,
  toPublicOzonConfig,
} from '@/lib/ozonExpress';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requireAnyPermission(request, [
    'settings.view',
    'orders.view',
  ]);
  if (errorResponse) return errorResponse;

  const { config, source } = await getOzonConfig();
  return NextResponse.json({
    success: true,
    config: toPublicOzonConfig(config, source),
  });
}

export async function PUT(request: Request) {
  const { errorResponse } = await requirePermission(request, 'settings.edit');
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { config, source } = await saveOzonConfig({
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
      autoPushOnConfirm:
        typeof body.autoPushOnConfirm === 'boolean' ? body.autoPushOnConfirm : undefined,
      customerId: typeof body.customerId === 'string' ? body.customerId : undefined,
      apiKey: typeof body.apiKey === 'string' ? body.apiKey : undefined,
      defaultOpenParcel:
        typeof body.defaultOpenParcel === 'boolean' ? body.defaultOpenParcel : undefined,
      defaultFragile:
        typeof body.defaultFragile === 'boolean' ? body.defaultFragile : undefined,
      defaultStock:
        typeof body.defaultStock === 'boolean' ? body.defaultStock : undefined,
      defaultNature:
        typeof body.defaultNature === 'string' ? body.defaultNature : undefined,
      defaultNotePrefix:
        typeof body.defaultNotePrefix === 'string' ? body.defaultNotePrefix : undefined,
      rotateWebhookSecret: body.rotateWebhookSecret === true,
    });

    return NextResponse.json({
      success: true,
      config: toPublicOzonConfig(config, source),
      message: 'Configuration Ozon Express enregistrée avec succès.',
    });
  } catch (err: any) {
    console.error('[OzonExpress API] PUT error:', err);
    return NextResponse.json(
      { success: false, error: 'Impossible de sauvegarder la configuration Ozon Express.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAnyPermission(request, [
    'settings.view',
    'settings.edit',
    'orders.edit',
  ]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const action = body?.action || 'test';

    if (action === 'cities') {
      const citiesRes = await fetchOzonCities(Boolean(body?.force));
      if (!citiesRes.ok) {
        return NextResponse.json(
          {
            success: false,
            maintenance: citiesRes.maintenance,
            error: citiesRes.message,
            retryAfter: citiesRes.retryAfter,
          },
          { status: citiesRes.status === 503 ? 503 : 502 }
        );
      }
      const query = String(body?.query || '').trim().toLowerCase();
      const filtered = query
        ? citiesRes.cities.filter((c) => c.NAME.toLowerCase().includes(query))
        : citiesRes.cities;
      return NextResponse.json({
        success: true,
        count: citiesRes.cities.length,
        cities: filtered.map((c) => ({
          id: String(c.ID),
          name: c.NAME,
          ref: c.REF || '',
          deliveredPrice: Number(c['DELIVERED-PRICE']) || 0,
          refusedPrice: Number(c['REFUSED-PRICE']) || 0,
          delay: c.DELIVERY?.DELAY || '',
        })),
      });
    }

    const testResult = await testOzonConnection();
    return NextResponse.json(testResult, { status: 200 });
  } catch (err: any) {
    console.error('[OzonExpress API] POST error:', err);
    return NextResponse.json(
      { success: false, error: 'Erreur lors du test de connexion Ozon Express.' },
      { status: 500 }
    );
  }
}
