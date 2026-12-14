import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';
import { buildNoelStats } from '@/lib/noelEventStats';

export const dynamic = 'force-dynamic';

/** Statistics of Les Fêtes NAY (visits, sales, wheel). Read only. ?from=&to= (ISO dates) */
export async function GET(request: Request) {
  const { errorResponse } = await requirePermission(request, 'marketing.manage_promotions');
  if (errorResponse) return errorResponse;
  try {
    const url = new URL(request.url);
    return NextResponse.json(await buildNoelStats(url.searchParams.get('from'), url.searchParams.get('to')));
  } catch (error) {
    console.error('[NoelEvent] stats failed:', error);
    return NextResponse.json({ error: 'Statistiques indisponibles.' }, { status: 500 });
  }
}
