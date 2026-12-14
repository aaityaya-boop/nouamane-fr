import { NextResponse, after } from 'next/server';
import { extractTikTokRequestContext, sendTikTokServerEvents } from '@/lib/tiktok-events-api';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getNewYearCampaignConfig } from '@/lib/newYearCampaign';
import { evaluateDealsServerSide } from '@/lib/serverDeals';
import { createAdminNotification } from '@/lib/notificationService';
import { createInvoiceToken } from '@/lib/orderAuth';
import { validateAndNormalizePhone } from '@/lib/phone';
import { verifyCustomerToken } from '@/lib/security/jwt';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { syncNoelEventPrices } from '@/lib/noelEvent';
import { isWheelCode } from '@/lib/luckyWheelPrizes';
import { checkWheelCode, wheelDiscount } from '@/lib/luckyWheel.server';
import { PROMO_ALREADY_USED_MESSAGE, promoUsedBy } from '@/lib/promoUsage.server';
import { hasEventPromoItem } from '@/lib/noelEvent';
import { EVENT_CODE_BLOCKED_MESSAGE } from '@/lib/noelEventTypes';

/**
 * POST /api/orders — Create a new order.
 */
export async function POST(request: Request) {
  // Make sure the Fêtes event prices are applied / restored before prices are read.
  await syncNoelEventPrices();
  try {
    const clientIp = getClientIp(request);
    const rate = checkRateLimit(`create_order:${clientIp}`, 12, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Trop de commandes soumises récemment. Veuillez patienter quelques minutes.' },
        { status: 429 }
      );
    }

    const body = await request.json();

    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      shippingCity,
      shippingPostalCode,
      paymentMethod,
      items,
      promoCode,
      selectedFreeGift,
      notes,
      newYearGiftWrap,
      giftNote,
    } = body;

    const noteParts: string[] = [];
    if (newYearGiftWrap === true) {
      noteParts.push('Emballage Cadeau Nouvel An (Offert)');
    }
    if (typeof giftNote === 'string' && giftNote.trim()) {
      noteParts.push(`Carte cadeau: ${giftNote.trim().slice(0, 160)}`);
    }
    if (typeof notes === 'string' && notes.trim()) {
      noteParts.push(`Livraison: ${notes.trim().slice(0, 300)}`);
    }
    const combinedOrderNotes = noteParts.length > 0 ? noteParts.join(' · ') : null;

    // Basic validation (customerEmail is optional)
    const cleanCustomerName = typeof customerName === 'string' ? customerName.trim() : '';
    const cleanEmail = typeof customerEmail === 'string' ? customerEmail.trim().toLowerCase() : '';
    const cleanShippingAddress = typeof shippingAddress === 'string' ? shippingAddress.trim() : '';
    const cleanShippingCity = typeof shippingCity === 'string' ? shippingCity.trim() : '';
    const cleanPostalCode = typeof shippingPostalCode === 'string' ? shippingPostalCode.trim() : '';

    if (
      !cleanCustomerName ||
      !customerPhone ||
      !cleanShippingAddress ||
      !cleanShippingCity ||
      !paymentMethod ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 50
    ) {
      return NextResponse.json(
        { error: 'Veuillez remplir tous les champs obligatoires pour finaliser votre commande.' },
        { status: 400 }
      );
    }

    // Validate email format only if the client chose to provide one
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Adresse email invalide. Corrigez-la ou laissez le champ vide.' },
        { status: 400 }
      );
    }

    // Phone Validation and Normalization (Supports 06, 07, 05, +212, and International)
    const phoneResult = validateAndNormalizePhone(customerPhone);
    if (!phoneResult.isValid) {
      return NextResponse.json(
        { error: phoneResult.error || 'Numéro de téléphone invalide. Veuillez entrer un numéro marocain valide (ex: 06XXXXXXXX ou 07XXXXXXXX).' },
        { status: 400 }
      );
    }
    const normalizedPhone = phoneResult.normalized;

    // Generate cryptographically random order number: NF-<timestamp base36>-<random>
    const orderNumber = `NF-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(100, 1000)}`;

    // Verify customer session once up-front (used both for customer linking and promo validation)
    const cookieStore = await cookies();
    const customerToken = cookieStore.get('customer_token')?.value;
    let verifiedTokenPayload = customerToken ? await verifyCustomerToken(customerToken) : null;

    // Check if promoCode refers to an active LandingPage promo offer
    const cleanPromoInput = typeof promoCode === 'string' ? promoCode.trim() : '';
    const landingPageOffer =
      cleanPromoInput && !cleanPromoInput.startsWith('OFFRE:')
        ? await prisma.landingPage.findFirst({
            where: { slug: cleanPromoInput, status: 'active' },
          })
        : null;

    // Authoritative Stock Validation, SKU Resolution & Server-Side Price Verification
    let verifiedSubtotal = 0;
    const itemsWithSKU = await Promise.all(
      items.map(async (item: any) => {
        const qty = Math.max(1, Math.min(25, Math.floor(Number(item?.quantity) || 1)));

        if (landingPageOffer) {
          const allowedPrices: number[] = [];
          try {
            const rawCfg = JSON.parse(landingPageOffer.productSlugs || '{}');
            const bundles = Array.isArray(rawCfg?.bundles) ? rawCfg.bundles : [];
            for (const b of bundles) {
              if (b && Number(b.price) > 0) allowedPrices.push(Number(b.price));
            }
            const cfgProds = Array.isArray(rawCfg) ? rawCfg : (Array.isArray(rawCfg?.products) ? rawCfg.products : []);
            for (const p of cfgProds) {
              if (p && Number(p.promoPrice) > 0) allowedPrices.push(Number(p.promoPrice));
              if (p && p.slug) {
                const dbProd = await prisma.product.findUnique({
                  where: { slug: String(p.slug) },
                  select: { price: true },
                });
                if (dbProd && Number(dbProd.price) > 0) allowedPrices.push(Number(dbProd.price));
              }
            }
            const customProds = Array.isArray(rawCfg?.customProducts) ? rawCfg.customProducts : [];
            for (const cp of customProds) {
              if (cp && Number(cp.price) > 0) allowedPrices.push(Number(cp.price));
            }
          } catch {}
          const requestedPrice = Number(item?.price);
          const matchedLandingPrice =
            allowedPrices.find((p) => Math.abs(p - requestedPrice) < 0.01) ??
            (allowedPrices[0] || requestedPrice);
          if (!Number.isFinite(matchedLandingPrice) || matchedLandingPrice <= 0) {
            throw new Error('INVALID_PRICE');
          }
          verifiedSubtotal += matchedLandingPrice * qty;
          return {
            ...item,
            quantity: qty,
            price: matchedLandingPrice,
            sku: item?.sku || `LP-${landingPageOffer.slug}`,
          };
        }

        const numericId = Number(item?.id);
        const product = Number.isInteger(numericId) && numericId > 0
          ? await prisma.product.findUnique({
              where: { id: numericId },
              select: { id: true, name: true, price: true, sizes: true, inStock: true, stock: true, sku: true },
            })
          : item?.slug
          ? await prisma.product.findUnique({
              where: { slug: String(item.slug) },
              select: { id: true, name: true, price: true, sizes: true, inStock: true, stock: true, sku: true },
            })
          : null;

        if (!product) {
          throw new Error('PRODUCT_NOT_FOUND');
        }

        if (!product.inStock || product.stock <= 0) {
          throw new Error(`RUPTURE_STOCK:${product.name}`);
        }

        let unitPrice = Number(product.price);
        try {
          const parsedSizes = typeof product.sizes === 'string' ? JSON.parse(product.sizes) : product.sizes;
          if (Array.isArray(parsedSizes) && parsedSizes.length > 0 && item?.size) {
            const matchedSize = parsedSizes.find((s: any) => s?.label === item.size);
            if (matchedSize && typeof matchedSize.price === 'number' && matchedSize.price > 0) {
              unitPrice = Number(matchedSize.price);
            }
          }
        } catch {}

        verifiedSubtotal += unitPrice * qty;
        return {
          ...item,
          id: product.id,
          quantity: qty,
          price: unitPrice,
          sku: product.sku || null,
        };
      })
    );

    verifiedSubtotal = Math.round(verifiedSubtotal * 100) / 100;

    // 🔒 Rule of the Maison: a product at its Fêtes price does not combine with any promo code,
    // the codes of La roue des Fêtes included. Refused (not silently dropped) so the customer
    // never pays a total different from the one shown.
    if (cleanPromoInput && !cleanPromoInput.startsWith('OFFRE:') && !landingPageOffer && (await hasEventPromoItem(itemsWithSKU))) {
      return NextResponse.json({ error: EVENT_CODE_BLOCKED_MESSAGE, eventBlocked: true }, { status: 400 });
    }

    // Server-side Discount & Shipping Computation
    let verifiedDiscount = 0;
    let verifiedShippingCost = 35;
    let qualifiedDealLabel: string | null = null;
    let dealGrantsGift = false;
    let wheelFreeShipping = false;
    // A promo code that actually applies replaces the free-shipping threshold: the customer then
    // pays the shipping fee, unless the code itself is a "livraison offerte" one.
    let codeApplied = false;
    let codeFreeShipping = false;
    // a wheel code may keep the free-shipping threshold (rule set in the admin)
    let codeKeepsThreshold = false;

    try {
      const siteConfig = await prisma.siteConfig.findFirst({
        select: { shippingFee: true },
      });
      if (siteConfig && Number.isFinite(siteConfig.shippingFee) && siteConfig.shippingFee >= 0) {
        verifiedShippingCost = Number(siteConfig.shippingFee);
      }
    } catch {}

    if (landingPageOffer) {
      verifiedShippingCost = 0;
      verifiedDiscount = 0;
    } else if (!cleanPromoInput || cleanPromoInput.startsWith('OFFRE:')) {
      // 🔒 Authoritative automatic-deal evaluation on the VERIFIED cart.
      // The client's "OFFRE:" tag, discount and free-shipping state are ignored:
      // a deal only grants a discount / free shipping / gift if the items actually
      // submitted meet its minimum quantity (blocks the add-3-then-remove-2 trick).
      try {
        const evaluation = await evaluateDealsServerSide(
          itemsWithSKU.map((it: any) => ({ id: it.id, price: Number(it.price), quantity: Number(it.quantity) }))
        );
        if (evaluation.bestDeal) {
          qualifiedDealLabel = evaluation.bestDeal.badgeText || evaluation.bestDeal.title;
          dealGrantsGift = Boolean(evaluation.freeGift);
          verifiedDiscount = Math.min(evaluation.dealDiscount, verifiedSubtotal);
          if (evaluation.freeShippingUnlocked) verifiedShippingCost = 0;
        }
      } catch (dealErr) {
        console.error('[Orders] Deal evaluation failed, charging standard rates:', dealErr);
      }
    } else if (isWheelCode(cleanPromoInput)) {
      // 🎡 "La roue des Fêtes": signed single-use code, checked again here.
      // the prize minimum is checked against the verified products total
      const wheel = await checkWheelCode(cleanPromoInput, verifiedTokenPayload?.id ? String(verifiedTokenPayload.id) : null, verifiedSubtotal);
      if (!wheel.ok) {
        // never charge the full price in silence: tell the customer why the code does not apply
        return NextResponse.json({ error: wheel.error, promoRejected: true }, { status: 400 });
      }
      {
        codeApplied = true;
        codeKeepsThreshold = wheel.rules.keepFreeShipping;
        if (wheel.prize.kind === 'free_shipping') {
          wheelFreeShipping = true;
        } else {
          verifiedDiscount = wheelDiscount(wheel.prize, verifiedSubtotal, wheel.rules);
        }
      }
    } else if (cleanPromoInput) {
      const upperCode = cleanPromoInput.toUpperCase().replace(/\s+/g, '');
      const promo = await prisma.promoCode.findUnique({ where: { code: upperCode } });
      const nowDate = new Date();
      const totalQty = itemsWithSKU.reduce((sum, it) => sum + it.quantity, 0);
      const isValidPromo =
        promo &&
        promo.isActive &&
        (!promo.expiresAt || new Date(promo.expiresAt) >= nowDate) &&
        (!promo.maxUses || promo.usageCount < promo.maxUses) &&
        (!promo.requiresAccount || Boolean(verifiedTokenPayload)) &&
        (!promo.minOrderAmount || verifiedSubtotal >= promo.minOrderAmount) &&
        (!promo.minQuantity || totalQty >= promo.minQuantity);

      // One use per customer (account or phone number).
      if (isValidPromo && (await promoUsedBy(promo.code, { customerId: verifiedTokenPayload?.id ? String(verifiedTokenPayload.id) : null, phone: normalizedPhone }))) {
        return NextResponse.json({ error: PROMO_ALREADY_USED_MESSAGE, promoRejected: true }, { status: 400 });
      }
      if (isValidPromo) {
        codeApplied = true;
        if (promo.type === 'free_shipping') codeFreeShipping = true;
        let eligibleSub = verifiedSubtotal;
        if (promo.applicableScope === 'SPECIFIC_PRODUCTS' && promo.productIds) {
          try {
            const ids = new Set<number>(JSON.parse(promo.productIds).map(Number));
            eligibleSub = itemsWithSKU
              .filter((it) => ids.has(Number(it.id)))
              .reduce((sum, it) => sum + it.price * it.quantity, 0);
          } catch {}
        }
        if (eligibleSub > 0) {
          if (promo.type === 'percentage') {
            verifiedDiscount = Math.round(((eligibleSub * Math.min(100, promo.value)) / 100) * 100) / 100;
          } else if (promo.type === 'fixed') {
            verifiedDiscount = Math.min(promo.value, eligibleSub);
          }
        }
      }
    }

    const campaignConfig = await getNewYearCampaignConfig().catch(() => null);
    const activeFreeShippingThreshold = campaignConfig?.enabled
      ? campaignConfig.freeShippingThreshold
      : 800;

    if (((!codeApplied || codeKeepsThreshold) && verifiedSubtotal >= activeFreeShippingThreshold) || wheelFreeShipping || codeFreeShipping) {
      verifiedShippingCost = 0;
    }

    const verifiedTotal = Math.max(
      0,
      Math.round((verifiedSubtotal - verifiedDiscount + verifiedShippingCost) * 100) / 100
    );

    // Check for Affiliate Cookie & compute commission using verified server total
    const affiliateRef = cookieStore.get('affiliate_ref')?.value;
    let affiliate = null;
    let commission = 0;
    if (affiliateRef) {
      affiliate = await prisma.affiliate.findUnique({ where: { code: affiliateRef } });
      if (affiliate && affiliate.status === 'ACTIVE') {
        const type = affiliate.commissionType || 'PERCENTAGE';
        const orderTotal = verifiedTotal;

        if (type === 'PERCENTAGE') {
          commission = (orderTotal * affiliate.commissionRate) / 100;
        } else if (type === 'FIXED_PER_ORDER') {
          commission = affiliate.fixedPerOrder;
        } else if (type === 'HYBRID') {
          commission = ((orderTotal * affiliate.commissionRate) / 100) + affiliate.fixedPerOrder;
        } else if (type === 'PAY_PER_VISIT' || type === 'PAY_PER_LEAD' || type === 'MONTHLY_RETAINER') {
          commission = 0;
        } else {
          commission = (orderTotal * affiliate.commissionRate) / 100;
        }
      }
    }

    // Append selected free sample if present AND no promo code is applied (offers are non-cumulative)
    const finalItemsWithSKU = [...itemsWithSKU];
    // 🔒 Gift is only honoured if the server-verified cart qualifies for a gift deal
    if (dealGrantsGift && selectedFreeGift && selectedFreeGift.name) {
      finalItemsWithSKU.push({
        id: Number(selectedFreeGift.id) || 0,
        sku: 'GIFT-5ML',
        slug: selectedFreeGift.slug || '',
        name: `🎁 Échantillon Offert : ${selectedFreeGift.name}`,
        price: 0,
        image: selectedFreeGift.image || '',
        quantity: 1,
        size: '5ml',
      });
    }

    // ── Automatic Customer Creation & Linking ──────────────────────────────
    let customerId: string | null = null;

    try {
      // 1. Check if logged-in customer session exists (verifiedTokenPayload from earlier)
      if (verifiedTokenPayload?.id) {
        const loggedInCustomer = await prisma.customer.findUnique({
          where: { id: verifiedTokenPayload.id }
        });
        if (loggedInCustomer) {
          customerId = loggedInCustomer.id;
        }
      }

      // 2. If not logged in, search existing customer by email (only if provided) or phone
      let targetCustomer = customerId
        ? await prisma.customer.findUnique({ where: { id: customerId } })
        : cleanEmail
        ? await prisma.customer.findUnique({ where: { email: cleanEmail } })
        : null;

      if (!targetCustomer && normalizedPhone) {
        targetCustomer = await prisma.customer.findFirst({
          where: { phone: normalizedPhone }
        });
      }

      if (targetCustomer) {
        customerId = targetCustomer.id;
        // Update contact & address if missing or newer
        await prisma.customer.update({
          where: { id: targetCustomer.id },
          data: {
            name: cleanCustomerName || targetCustomer.name,
            phone: normalizedPhone || targetCustomer.phone,
            address: cleanShippingAddress || targetCustomer.address,
            city: cleanShippingCity || targetCustomer.city,
            postalCode: cleanPostalCode || targetCustomer.postalCode,
          }
        });
      } else {
        // 3. New visitor/guest order: AUTOMATICALLY create real Customer record in DB.
        // Customer.email is @unique in Prisma, so generate a collision-free internal placeholder if email was omitted.
        const randomPassword = crypto.randomBytes(16).toString('hex');
        const hashedPassword = await bcrypt.hash(randomPassword, 10);
        const phoneDigits = normalizedPhone.replace(/\D/g, '') || crypto.randomBytes(4).toString('hex');
        const crmEmail =
          cleanEmail ||
          `client.${phoneDigits}.${crypto.randomBytes(2).toString('hex')}@noemail.nayparfum.local`;

        const newCustomer = await prisma.customer.create({
          data: {
            name: cleanCustomerName,
            email: crmEmail,
            phone: normalizedPhone,
            address: cleanShippingAddress,
            city: cleanShippingCity,
            postalCode: cleanPostalCode,
            password: hashedPassword,
            tags: {
              create: [
                { tag: 'Commande Directe' }
              ]
            }
          }
        });
        customerId = newCustomer.id;
      }
    } catch (custError) {
      console.error('[Automatic Customer] Error creating or linking customer:', custError);
    }

    const created = await prisma.order.create({
      data: {
        orderNumber,
        customerName: cleanCustomerName,
        customerEmail: cleanEmail,
        customerPhone: normalizedPhone,
        shippingAddress: cleanShippingAddress,
        shippingCity: cleanShippingCity,
        shippingPostalCode: cleanPostalCode,
        paymentMethod,
        items: JSON.stringify(finalItemsWithSKU),
        subtotal: verifiedSubtotal,
        shippingCost: verifiedShippingCost,
        total: verifiedTotal,
        promoCode: qualifiedDealLabel
          ? `OFFRE:${qualifiedDealLabel}`
          : cleanPromoInput && !cleanPromoInput.startsWith('OFFRE:')
          ? (isWheelCode(cleanPromoInput) ? cleanPromoInput.toUpperCase() : promoCode)
          : null,
        discount: verifiedDiscount > 0 ? verifiedDiscount : null,
        paymentNotes: combinedOrderNotes,
        status: 'pending',
        affiliateCode: affiliate ? affiliate.code : null,
        customerId: customerId || null,
      }
    });

    // Update Affiliate Stats
    if (affiliate) {
      await prisma.affiliate.update({
        where: { code: affiliate.code },
        data: {
          sales: { increment: 1 },
          revenueGenerated: { increment: verifiedTotal },
          commissionEarned: { increment: commission }
        }
      });
    }

    // Update Promo Code Usage Count
    if (promoCode && !promoCode.startsWith('OFFRE:') && !isWheelCode(promoCode)) {
      await prisma.promoCode.update({
        where: { code: promoCode.trim().toUpperCase() },
        data: { usageCount: { increment: 1 } }
      }).catch(() => {});
    }

    // Mark the live cart session as COMPLETED so it doesn't show in abandoned carts
    const sessionCookie = cookieStore.get('nouamaneSession')?.value || body.sessionId;
    if (sessionCookie) {
      await prisma.liveCartSession.updateMany({
        where: { sessionId: sessionCookie },
        data: { status: 'COMPLETED' }
      }).catch(() => {});
    }

    // Record Initial Order Timeline Event
    try {
      await prisma.orderTimelineEvent.create({
        data: {
          orderId: created.id,
          status: 'CREATED',
          title: 'Commande créée',
          description: combinedOrderNotes
            ? `Commande #${created.orderNumber} enregistrée via la boutique en ligne — ${combinedOrderNotes}`
            : `Commande #${created.orderNumber} enregistrée via la boutique en ligne`,
          actorName: `${created.customerName} (Client)`,
          actorRole: 'CLIENT',
        },
      });
    } catch (e) {
      console.error('Failed to create order timeline event:', e);
    }

    // Dispatch REAL admin notification for new order (Instant SSE Broadcast)
    try {
      await createAdminNotification({
        type: 'ORDER',
        title: `Nouvelle Commande #${created.orderNumber} (${created.total} DH)`,
        message: `Commande passée par ${created.customerName} (${created.shippingCity})`,
        link: '/admin/orders',
        metadata: { orderId: created.id, orderNumber: created.orderNumber, total: created.total, customerName: created.customerName, city: created.shippingCity },
      });
    } catch (e) {
      console.error('Failed to dispatch order notification:', e);
    }

    // Decrement stock for ordered items
    for (const item of itemsWithSKU) {
      if (item.id && Number.isInteger(Number(item.id))) {
        try {
          const qty = Math.max(1, Number(item.quantity) || 1);
          const updatedProd = await prisma.product.update({
            where: { id: Number(item.id) },
            data: {
              stock: {
                decrement: qty,
              },
            },
            select: { id: true, name: true, stock: true },
          });

          if (updatedProd.stock <= 0) {
            await prisma.product.update({
              where: { id: updatedProd.id },
              data: { inStock: false },
            });
            await createAdminNotification({
              type: 'STOCK',
              title: `Rupture de Stock : ${updatedProd.name}`,
              message: `Le produit "${updatedProd.name}" est désormais épuisé (stock: ${updatedProd.stock}).`,
              link: '/admin/inventory',
              metadata: { productId: updatedProd.id, stock: updatedProd.stock },
            }).catch(() => {});
          }
        } catch (stockErr) {
          console.error('Failed to update product stock:', stockErr);
        }
      }
    }

    // Fire TikTok Events API v1.3 server-side conversion events after responding (exact deduplication via event_id)
    const tiktokReqCtx = extractTikTokRequestContext(request);
    const tiktokContents = finalItemsWithSKU.map((item: any) => ({
      content_id: String(item.sku || item.id || item.name || 'product'),
      content_type: 'product' as const,
      content_name: String(item.name || ''),
      quantity: Math.max(1, Number(item.quantity) || 1),
      price: Number(item.price) || 0,
    }));
    const tiktokUser = {
      email: cleanEmail || undefined,
      phone: normalizedPhone || undefined,
      externalId: customerId ? String(customerId) : sessionCookie || undefined,
      ip: tiktokReqCtx.ip || clientIp,
      userAgent: tiktokReqCtx.userAgent,
      ttp: tiktokReqCtx.ttp,
      ttclid: tiktokReqCtx.ttclid,
    };
    const tiktokEventTime = Math.floor(Date.now() / 1000);
    const tiktokUrl = tiktokReqCtx.url || 'https://nayparfum.ma/fr/checkout';

    after(async () => {
      await sendTikTokServerEvents([
        {
          event: 'AddPaymentInfo',
          eventId: `${created.orderNumber}_payment`,
          eventTime: tiktokEventTime,
          url: tiktokUrl,
          value: verifiedTotal,
          currency: 'MAD',
          contents: tiktokContents,
          user: tiktokUser,
        },
        {
          event: 'PlaceAnOrder',
          eventId: `${created.orderNumber}_place`,
          eventTime: tiktokEventTime,
          url: tiktokUrl,
          value: verifiedTotal,
          currency: 'MAD',
          contents: tiktokContents,
          user: tiktokUser,
        },
        {
          event: 'Purchase',
          eventId: created.orderNumber,
          eventTime: tiktokEventTime,
          url: tiktokUrl,
          value: verifiedTotal,
          currency: 'MAD',
          contents: tiktokContents,
          user: tiktokUser,
        },
      ]);
    });

    // Generate secure invoice access token for the customer
    const invoiceToken = await createInvoiceToken(created.orderNumber);

    const response = NextResponse.json({
      success: true,
      orderNumber: created.orderNumber,
      id: created.id,
      invoiceToken,
    });

    response.cookies.set(`order_access_${created.orderNumber}`, invoiceToken, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours (short-lived access)
    });

    return response;
  } catch (error: any) {
    if (error?.message === 'PRODUCT_NOT_FOUND' || error?.message === 'INVALID_PRICE') {
      return NextResponse.json(
        { error: 'Un ou plusieurs produits de votre panier sont introuvables ou invalides.' },
        { status: 400 }
      );
    }
    if (error?.message?.startsWith('RUPTURE_STOCK:')) {
      const prodName = error.message.replace('RUPTURE_STOCK:', '');
      return NextResponse.json(
        { error: `Le produit "${prodName}" est actuellement en rupture de stock et ne peut plus être commandé.` },
        { status: 400 }
      );
    }
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}
