export interface NewYearCampaignConfig {
  enabled: boolean;
  editionName: string;
  freeShippingThreshold: number;
  duoDiscountPercent: number;
  trioDiscountPercent: number;
  cutoffHour: number;
  /** ISO date the seasonal look (snow, ribbon, offers section) switches on. */
  startDate: string;
  targetEndDate: string;
  updatedAt?: string;
}

export const DEFAULT_NEW_YEAR_CAMPAIGN: NewYearCampaignConfig = {
  enabled: true,
  editionName: 'Minuit & Cristal',
  freeShippingThreshold: 550,
  duoDiscountPercent: 10,
  trioDiscountPercent: 15,
  cutoffHour: 16,
  startDate: '2026-12-15T00:00:00+01:00',
  targetEndDate: '2027-01-07T23:59:59+01:00',
};

export type CampaignPhase = 'off' | 'upcoming' | 'live' | 'ended';

/**
 * Where the campaign stands at `now`. The admin `enabled` switch always wins;
 * otherwise the start / end dates decide, so the look turns on by itself on 15/12.
 */
export function getCampaignPhase(config: NewYearCampaignConfig, now: Date = new Date()): CampaignPhase {
  if (!config.enabled) return 'off';
  const start = Date.parse(config.startDate || DEFAULT_NEW_YEAR_CAMPAIGN.startDate);
  const end = Date.parse(config.targetEndDate || DEFAULT_NEW_YEAR_CAMPAIGN.targetEndDate);
  const t = now.getTime();
  if (Number.isFinite(start) && t < start) return 'upcoming';
  if (Number.isFinite(end) && t > end) return 'ended';
  return 'live';
}
