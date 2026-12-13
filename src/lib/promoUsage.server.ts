import prisma from '@/lib/prisma';

/** Orders in these states do not count: the code was never really used. */
const CANCELLED = ['cancelled', 'canceled', 'annulee', 'annulée'];

export const PROMO_ALREADY_USED_MESSAGE =
  'Vous avez déjà utilisé ce code : chaque code promo ne sert qu’une seule fois par client.';

/**
 * True when this customer already placed an order with this promo code. The customer is
 * matched by account and by phone number, so a second account or no account at all does not
 * reopen the code. Read only.
 */
export async function promoUsedBy(code: string, who: { customerId?: string | null; phone?: string | null }): Promise<boolean> {
  const clean = String(code || '').trim();
  if (!clean) return false;
  const match: Array<{ customerId: string } | { customerPhone: string }> = [];
  if (who.customerId) match.push({ customerId: String(who.customerId) });
  if (who.phone) match.push({ customerPhone: String(who.phone) });
  if (match.length === 0) return false;
  const hit = await prisma.order.findFirst({
    where: {
      promoCode: { equals: clean, mode: 'insensitive' },
      status: { notIn: CANCELLED },
      OR: match,
    },
    select: { id: true },
  });
  return Boolean(hit);
}
