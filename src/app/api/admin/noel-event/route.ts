import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';
import { getNoelEventState, saveNoelEventConfig, refreshStorefront } from '@/lib/noelEvent';
import { getNoelEventPhase } from '@/lib/noelEventTypes';
import { buildNoelAdminPayload } from '@/lib/noelEventAdmin';

export const dynamic = 'force-dynamic';

/** Catalogue + event config + live state + price preview for the admin screen. */
export async function GET(request: Request) {
  const { errorResponse } = await requirePermission(request, 'marketing.manage_promotions');
  if (errorResponse) return errorResponse;
  return NextResponse.json(await buildNoelAdminPayload());
}

export async function PUT(request: Request) {
  const { errorResponse } = await requirePermission(request, 'marketing.manage_promotions');
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const config = await saveNoelEventConfig(body || {});
    refreshStorefront();
    const state = await getNoelEventState();
    return NextResponse.json({ success: true, config, phase: getNoelEventPhase(config), applied: state.entries.length, status: state.status });
  } catch (error) {
    console.error('[NoelEvent] save failed:', error);
    return NextResponse.json({ error: "Impossible d'enregistrer l'événement." }, { status: 500 });
  }
}
