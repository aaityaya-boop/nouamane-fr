import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';
import {
  getNewYearCampaignConfig,
  saveNewYearCampaignConfig,
} from '@/lib/newYearCampaign';

export async function GET(request: Request) {
  const { errorResponse } = await requirePermission(request, 'settings.view');
  if (errorResponse) return errorResponse;

  const config = await getNewYearCampaignConfig();
  return NextResponse.json({ success: true, campaign: config });
}

export async function PUT(request: Request) {
  const { errorResponse } = await requirePermission(request, 'settings.edit');
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const updated = await saveNewYearCampaignConfig(body || {});

    const paths = ['/fr', '/en', '/ar', '/fr/shop', '/en/shop', '/ar/shop', '/api/campaign', '/api/deals/active'];
    for (const p of paths) {
      try {
        revalidatePath(p);
      } catch {
        // ignore path revalidation warnings in dev
      }
    }

    return NextResponse.json({
      success: true,
      campaign: updated,
      message: updated.enabled
        ? 'Édition Nouvel An activée et offres automatiques synchronisées.'
        : 'Édition Nouvel An désactivée — vitrine classique restaurée.',
    });
  } catch (error) {
    console.error('Error updating campaign config:', error);
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la campagne.' },
      { status: 500 }
    );
  }
}
