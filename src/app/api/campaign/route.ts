import { NextResponse } from 'next/server';
import { getNewYearCampaignConfig } from '@/lib/newYearCampaign';

export const revalidate = 60;

export async function GET() {
  const config = await getNewYearCampaignConfig();
  return NextResponse.json(config);
}
