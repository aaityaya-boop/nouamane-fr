import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { arePhonesMatching, createInvoiceToken } from '@/lib/orderAuth';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import {
  classifyOzonStatus,
  getOzonTracking,
  mapOzonStatusToNayStatus,
} from '@/lib/ozonExpress';

export const dynamic = 'force-dynamic';

const INTERNAL_TITLE_PATTERNS = [
  /note interne/i,
  /acompte/i,
  /échec envoi auto/i,
  /echec envoi auto/i,
  /articles de la commande modifiés/i,
  /bordereau transporteur mis à jour/i,
  /reçu cih|wafacash|barid|rib|marge|coût|cout/i,
  /client injoignable lors de la tentative/i,
  /a demandé un rappel/i,
  /appel confirmé avec le client/i,
];

function parseEventMetadata(raw: unknown): Record<string, any> | null {
  if (!raw) return null;
  if (typeof raw === 'object') return raw as Record<string, any>;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
}

function isOzonTimelineEvent(ev: any): boolean {
  const meta = parseEventMetadata(ev?.metadata);
  const provider = String(meta?.provider || '').toLowerCase();
  const carrier = String(ev?.carrier || '').toLowerCase();
  const title = String(ev?.title || '').toLowerCase();
  return (
    provider.startsWith('ozon_') ||
    (carrier.includes('ozon') && (title.includes('ozon') || title.includes('commentaire')))
  );
}

function sanitizeCustomerTimeline(events: any[]) {
  return events
    .filter((ev) => {
      const status = String(ev?.status || '').toUpperCase();
      const title = String(ev?.title || '');
      const desc = String(ev?.description || '');
      const isOzon = isOzonTimelineEvent(ev);

      if (status === 'CALL_ATTEMPT') return false;
      if (status === 'NOTE' && !isOzon) return false;
      if (!isOzon && INTERNAL_TITLE_PATTERNS.some((re) => re.test(title) || re.test(desc))) {
        return false;
      }
      return true;
    })
    .map((ev) => {
      const isOzon = isOzonTimelineEvent(ev);
      const rawTitle = String(ev?.title || '')
        .replace(/^Notification Ozon Express\s*:\s*/i, 'Ozon Express : ')
        .trim();
      const rawDesc = ev?.description
        ? String(ev.description)
            .replace(/^Webhook Ozon Express\s*:\s*/i, 'Ozon Express : ')
            .replace(/^Synchronisation auto Ozon Express\s*:\s*/i, 'Ozon Express : ')
            .replace(/^Suivi API Ozon Express\s*:\s*/i, 'Ozon Express : ')
            .trim()
        : null;

      return {
        id: ev.id,
        status: ev.status,
        title: rawTitle || ev.status,
        description: rawDesc,
        carrier: ev.carrier || null,
        trackingNumber: ev.trackingNumber || null,
        createdAt: ev.createdAt,
        isCarrierUpdate: isOzon,
      };
    });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { orderNumber, phone } = body;

    if (!orderNumber || typeof orderNumber !== 'string' || !orderNumber.trim()) {
      return NextResponse.json(
        { error: 'Veuillez spécifier votre numéro de commande.' },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== 'string' || !phone.trim()) {
      return NextResponse.json(
        { error: 'Veuillez saisir votre numéro de téléphone pour vérifier votre identité.' },
        { status: 400 }
      );
    }

    const cleanOrderNumber = orderNumber.trim().toUpperCase();
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(`verify_tracking:${clientIp}:${cleanOrderNumber}`, 12, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Trop de tentatives de vérification pour cette commande. Veuillez réessayer plus tard.' },
        { status: 429 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: cleanOrderNumber },
      include: {
        timeline: {
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: `Aucune commande trouvée avec le numéro "${cleanOrderNumber}". Vérifiez la référence inscrite sur votre facture.` },
        { status: 404 }
      );
    }

    const matches = arePhonesMatching(phone, order.customerPhone || '');

    if (!matches) {
      return NextResponse.json(
        {
          error: 'Le numéro de téléphone saisi ne correspond pas à cette commande. Veuillez saisir le numéro utilisé lors de votre achat.',
          code: 'PHONE_MISMATCH',
        },
        { status: 401 }
      );
    }

    // Parse items if string
    let parsedItems = [];
    try {
      parsedItems = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
    } catch {
      parsedItems = [];
    }

    // Generate secure, time-limited invoice access token
    const invoiceToken = await createInvoiceToken(cleanOrderNumber);

    // Optional non-blocking live Ozon Express tracking lookup when order has an Ozon tracking number
    const ozonEvent = [...(order.timeline || [])]
      .reverse()
      .find(
        (ev) =>
          (ev.carrier || '').toLowerCase().includes('ozon') &&
          Boolean(ev.trackingNumber?.trim())
      );
    // Extract any saved livreur info from timeline metadata (webhook/manual/sync)
    let savedLivName: string | null = null;
    let savedLivPhone: string | null = null;
    for (let i = (order.timeline || []).length - 1; i >= 0; i--) {
      const meta = parseEventMetadata(order.timeline[i]?.metadata);
      if (!savedLivName && typeof meta?.livreurName === 'string' && meta.livreurName.trim()) {
        savedLivName = meta.livreurName.trim();
      }
      if (!savedLivPhone && typeof meta?.livreurPhone === 'string' && meta.livreurPhone.trim()) {
        savedLivPhone = meta.livreurPhone.trim();
      }
      if (savedLivName && savedLivPhone) break;
    }

    let ozonTracking: any = null;
    if (ozonEvent?.trackingNumber) {
      const trRes = await getOzonTracking(ozonEvent.trackingNumber).catch(() => null);
      if (trRes && trRes.ok && trRes.parsed?.found) {
        const stageMeta = classifyOzonStatus(trRes.parsed.statusText);
        ozonTracking = {
          trackingNumber: ozonEvent.trackingNumber,
          statusText: trRes.parsed.statusText,
          ozonStage: stageMeta.stage,
          ozonTone: stageMeta.tone,
          mappedStatus: mapOzonStatusToNayStatus(trRes.parsed.statusText),
          comment: trRes.parsed.comment || null,
          latestComment: trRes.parsed.latestComment || trRes.parsed.comment || null,
          livreurName: trRes.parsed.livreurName || savedLivName || null,
          livreurPhone: trRes.parsed.livreurPhone || savedLivPhone || null,
          updatedAt: trRes.parsed.updatedAt,
          history: trRes.parsed.history || [],
        };
      } else if (savedLivName || savedLivPhone) {
        ozonTracking = {
          trackingNumber: ozonEvent.trackingNumber,
          statusText: null,
          ozonStage: 'other',
          ozonTone: 'sky',
          mappedStatus: null,
          comment: null,
          latestComment: null,
          livreurName: savedLivName,
          livreurPhone: savedLivPhone,
          updatedAt: null,
          history: [],
        };
      }
    }

    const safeTimeline = sanitizeCustomerTimeline(order.timeline || []);

    // Surface real courier return/refusal reason ONLY from authentic Ozon Express data
    const effectiveStatus = String(order.status || '').toLowerCase();
    const isReturnOrRefused =
      effectiveStatus === 'returned' ||
      effectiveStatus === 'refused' ||
      ozonTracking?.mappedStatus === 'returned' ||
      ozonTracking?.mappedStatus === 'refused';
    let returnReason: string | null = null;
    if (isReturnOrRefused) {
      if (ozonTracking?.latestComment) {
        returnReason = ozonTracking.latestComment;
      } else {
        const lastCarrierEv = [...safeTimeline]
          .reverse()
          .find(
            (ev) =>
              ev.isCarrierUpdate &&
              ev.description &&
              !/^Mise à jour reçue pour le colis/i.test(ev.description)
          );
        if (lastCarrierEv?.description) {
          returnReason = lastCarrierEv.description.replace(/^Ozon Express\s*:\s*/i, '').trim() || null;
        }
      }
    }

    const response = NextResponse.json({
      success: true,
      verified: true,
      invoiceToken,
      order: {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        shippingAddress: order.shippingAddress,
        shippingCity: order.shippingCity,
        shippingPostalCode: order.shippingPostalCode,
        paymentMethod: order.paymentMethod,
        subtotal: order.subtotal,
        shippingCost: order.shippingCost,
        total: order.total,
        discount: order.discount,
        promoCode: order.promoCode,
        status: order.status,
        createdAt: order.createdAt,
        items: parsedItems,
        timeline: safeTimeline,
        carrier: ozonEvent?.carrier || null,
        trackingNumber: ozonEvent?.trackingNumber || null,
        ozonTracking,
        returnReason,
      },
    }, {
      headers: {
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      },
    });

    response.cookies.set(`order_access_${cleanOrderNumber}`, invoiceToken, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours (short-lived access)
    });

    return response;
  } catch (error) {
    console.error('Error verifying order tracking:', error);
    return NextResponse.json(
      { error: 'Une erreur est survenue lors de la vérification de la commande.' },
      { status: 500 }
    );
  }
}
