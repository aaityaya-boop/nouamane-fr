import prisma from '@/lib/prisma';
import {
  DEFAULT_NEW_YEAR_CAMPAIGN,
  getCampaignPhase,
  type NewYearCampaignConfig,
} from '@/lib/campaignTypes';

export { DEFAULT_NEW_YEAR_CAMPAIGN, type NewYearCampaignConfig };

const CAMPAIGN_ROW_ID = 'new_year_2027';
const DUO_DEAL_ID = 'nay_ny_duo_2027';
const TRIO_DEAL_ID = 'nay_ny_trio_2027';

let tableReady = false;

/**
 * Drops the New Year Duo / Trio deals outside the campaign window (before startDate, after
 * targetEndDate), so switching the campaign on early does not start the discounts early.
 */
export async function withoutOutOfWindowCampaignDeals<T extends { id: string }>(deals: T[]): Promise<T[]> {
  if (!deals.some((d) => d.id === DUO_DEAL_ID || d.id === TRIO_DEAL_ID)) return deals;
  const config = await getNewYearCampaignConfig();
  if (getCampaignPhase(config) === 'live') return deals;
  return deals.filter((d) => d.id !== DUO_DEAL_ID && d.id !== TRIO_DEAL_ID);
}

async function ensureCampaignTable() {
  if (tableReady) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "CampaignConfig" (
      "id" TEXT PRIMARY KEY,
      "payload" TEXT NOT NULL,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

export async function syncNewYearDealsToDb(config: NewYearCampaignConfig): Promise<void> {
  try {
    const duoData = {
      title: `Duo Réveillon · −${config.duoDiscountPercent}%`,
      subtitle: `Livraison offerte + 1 Miniature 5ml au choix dès 2 flacons`,
      badgeText: `DUO −${config.duoDiscountPercent}%`,
      dealType: 'TIERED_QUANTITY',
      buyQuantity: 2,
      getQuantity: 0,
      discountPercent: config.duoDiscountPercent,
      bundlePrice: null,
      applicableScope: 'ALL',
      categories: null,
      productIds: null,
      isAutomatic: true,
      promoCode: null,
      freeShipping: true,
      freeGiftName: 'Miniature 5ml Vaporisateur (Offerte)',
      freeGiftType: 'FIXED',
      freeGiftProductIds: null,
      isActive: config.enabled,
      priority: 90,
    };

    const trioData = {
      title: `Coffret Prestige Trio · −${config.trioDiscountPercent}%`,
      subtitle: `Livraison offerte + 2 Miniatures 5ml + Emballage Prestige dès 3 flacons`,
      badgeText: `TRIO −${config.trioDiscountPercent}%`,
      dealType: 'TIERED_QUANTITY',
      buyQuantity: 3,
      getQuantity: 0,
      discountPercent: config.trioDiscountPercent,
      bundlePrice: null,
      applicableScope: 'ALL',
      categories: null,
      productIds: null,
      isAutomatic: true,
      promoCode: null,
      freeShipping: true,
      freeGiftName: 'Coffret Prestige Nouvel An + 2 Miniatures 5ml',
      freeGiftType: 'FIXED',
      freeGiftProductIds: null,
      isActive: config.enabled,
      priority: 100,
    };

    await Promise.all([
      prisma.specialDeal.upsert({
        where: { id: DUO_DEAL_ID },
        create: { id: DUO_DEAL_ID, ...duoData },
        update: duoData,
      }),
      prisma.specialDeal.upsert({
        where: { id: TRIO_DEAL_ID },
        create: { id: TRIO_DEAL_ID, ...trioData },
        update: trioData,
      }),
    ]);

    // Ensure VIP promo code NAY2027 exists for newsletter/WhatsApp early access
    await prisma.promoCode.upsert({
      where: { code: 'NAY2027' },
      create: {
        code: 'NAY2027',
        type: 'percentage',
        value: config.duoDiscountPercent,
        applicableScope: 'ALL',
        minQuantity: 2,
        description: 'Invitation Privée Nouvel An Maison NAY (−10% dès 2 flacons)',
        isActive: config.enabled,
        requiresAccount: false,
      },
      update: {
        value: config.duoDiscountPercent,
        isActive: config.enabled,
      },
    });
  } catch (err) {
    console.warn('[NewYearCampaign] Could not sync SpecialDeal / PromoCode:', err);
  }
}

export async function getNewYearCampaignConfig(): Promise<NewYearCampaignConfig> {
  try {
    await ensureCampaignTable();
    const rows: Array<{ payload: string; updatedAt: Date | string }> = await prisma.$queryRawUnsafe(
      `SELECT "payload", "updatedAt" FROM "CampaignConfig" WHERE "id" = $1 LIMIT 1`,
      CAMPAIGN_ROW_ID
    );
    if (rows?.[0]?.payload) {
      const parsed = JSON.parse(rows[0].payload);
      return {
        ...DEFAULT_NEW_YEAR_CAMPAIGN,
        ...parsed,
        updatedAt: rows[0].updatedAt ? new Date(rows[0].updatedAt).toISOString() : undefined,
      };
    }

    // First-time bootstrap: save default enabled campaign and sync automatic deals
    const serialized = JSON.stringify(DEFAULT_NEW_YEAR_CAMPAIGN);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "CampaignConfig" ("id", "payload", "updatedAt") VALUES ($1, $2, NOW()) ON CONFLICT ("id") DO NOTHING`,
      CAMPAIGN_ROW_ID,
      serialized
    );
    await syncNewYearDealsToDb(DEFAULT_NEW_YEAR_CAMPAIGN);
    return DEFAULT_NEW_YEAR_CAMPAIGN;
  } catch (err) {
    console.warn('[NewYearCampaign] Fallback to default config:', err);
    return DEFAULT_NEW_YEAR_CAMPAIGN;
  }
}

export async function saveNewYearCampaignConfig(
  patch: Partial<NewYearCampaignConfig>
): Promise<NewYearCampaignConfig> {
  const current = await getNewYearCampaignConfig();
  const next: NewYearCampaignConfig = {
    enabled: typeof patch.enabled === 'boolean' ? patch.enabled : current.enabled,
    editionName:
      typeof patch.editionName === 'string' && patch.editionName.trim()
        ? patch.editionName.trim()
        : current.editionName,
    freeShippingThreshold:
      Number.isFinite(Number(patch.freeShippingThreshold)) && Number(patch.freeShippingThreshold) >= 0
        ? Math.round(Number(patch.freeShippingThreshold))
        : current.freeShippingThreshold,
    duoDiscountPercent:
      Number.isFinite(Number(patch.duoDiscountPercent)) && Number(patch.duoDiscountPercent) >= 0 && Number(patch.duoDiscountPercent) <= 50
        ? Math.round(Number(patch.duoDiscountPercent))
        : current.duoDiscountPercent,
    trioDiscountPercent:
      Number.isFinite(Number(patch.trioDiscountPercent)) && Number(patch.trioDiscountPercent) >= 0 && Number(patch.trioDiscountPercent) <= 50
        ? Math.round(Number(patch.trioDiscountPercent))
        : current.trioDiscountPercent,
    cutoffHour:
      Number.isFinite(Number(patch.cutoffHour)) && Number(patch.cutoffHour) >= 8 && Number(patch.cutoffHour) <= 22
        ? Math.round(Number(patch.cutoffHour))
        : current.cutoffHour,
    startDate:
      typeof patch.startDate === 'string' && Number.isFinite(Date.parse(patch.startDate))
        ? patch.startDate.trim()
        : current.startDate,
    targetEndDate:
      typeof patch.targetEndDate === 'string' && patch.targetEndDate.trim()
        ? patch.targetEndDate.trim()
        : current.targetEndDate,
    updatedAt: new Date().toISOString(),
  };

  await ensureCampaignTable();
  const serialized = JSON.stringify(next);
  await prisma.$executeRawUnsafe(
    `
      INSERT INTO "CampaignConfig" ("id", "payload", "updatedAt")
      VALUES ($1, $2, NOW())
      ON CONFLICT ("id")
      DO UPDATE SET "payload" = EXCLUDED."payload", "updatedAt" = NOW()
    `,
    CAMPAIGN_ROW_ID,
    serialized
  );

  await syncNewYearDealsToDb(next);
  return next;
}
