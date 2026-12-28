/**
 * NAY Parfum — Enterprise Ozon Express API Client & Config Store
 * -----------------------------------------------------------------------------
 * Verified live endpoints:
 *  - Public cities (817 Moroccan cities & districts): GET  https://api.ozonexpress.ma/cities
 *  - API key check:                                   GET  https://api.ozonexpress.ma/customers/{id}/{key}/cities
 *  - Create parcel:                                   POST https://api.ozonexpress.ma/customers/{id}/{key}/add-parcel
 *  - Tracking history:                                POST https://api.ozonexpress.ma/customers/{id}/{key}/tracking
 *  - Parcel info:                                     POST https://api.ozonexpress.ma/customers/{id}/{key}/parcel-info
 *
 * Security:
 *  - Server-only module. Never import from Client Components.
 *  - API keys are NEVER returned in plaintext to the browser (always masked).
 *  - API keys are redacted from all error messages and logs.
 */

import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { resolveCasablancaSector } from '@/lib/ozonCasablancaSectors';

const OZON_ROW_ID = 'ozon_express';
export const OZON_PUBLIC_BASE = 'https://api.ozonexpress.ma';
export const OZON_API_BASE = `${OZON_PUBLIC_BASE}/customers`;
export const OZON_PDF_BASE = 'https://client.ozoneexpress.ma';

export interface OzonDeliveryNoteUrls {
  standardPdf: string;
  ticketsA4: string;
  tickets4x4: string;
}

export function getOzonDeliveryNoteUrls(blRef: string): OzonDeliveryNoteUrls {
  const ref = encodeURIComponent(blRef.trim());
  return {
    standardPdf: `${OZON_PDF_BASE}/pdf-delivery-note?dn-ref=${ref}`,
    ticketsA4: `${OZON_PDF_BASE}/pdf-delivery-note-tickets?dn-ref=${ref}`,
    tickets4x4: `${OZON_PDF_BASE}/pdf-delivery-note-tickets-4-4?dn-ref=${ref}`,
  };
}

export interface OzonExpressConfig {
  enabled: boolean;
  autoPushOnConfirm: boolean;
  customerId: string;
  apiKey: string;
  defaultOpenParcel: boolean;
  defaultFragile: boolean;
  defaultStock: boolean;
  defaultNature: string;
  defaultNotePrefix: string;
  webhookSecret?: string;
  updatedAt?: string;
}

export interface OzonExpressPublicConfig {
  enabled: boolean;
  autoPushOnConfirm: boolean;
  customerId: string;
  hasApiKey: boolean;
  apiKeyMasked: string;
  source: 'database' | 'env' | 'none';
  baseUrlPreview: string;
  webhookUrlPreview: string;
  defaultOpenParcel: boolean;
  defaultFragile: boolean;
  defaultStock: boolean;
  defaultNature: string;
  defaultNotePrefix: string;
  updatedAt?: string;
}

export interface OzonCityDeliveryInfo {
  CATEGORY?: string;
  LABEL?: string;
  DELAY?: string;
  NOTE?: string;
}

export interface OzonCity {
  ID: string | number;
  REF?: string;
  NAME: string;
  'DELIVERED-PRICE'?: number | string;
  'RETURNED-PRICE'?: number | string;
  'REFUSED-PRICE'?: number | string;
  DELIVERY?: OzonCityDeliveryInfo;
}

export interface OzonApiError {
  ok: false;
  status: number;
  maintenance: boolean;
  retryAfter?: number;
  message: string;
}

export const DEFAULT_OZON_CONFIG: OzonExpressConfig = {
  enabled: true,
  autoPushOnConfirm: true,
  customerId: '',
  apiKey: '',
  defaultOpenParcel: true,
  defaultFragile: true,
  defaultStock: false,
  defaultNature: 'Parfum',
  defaultNotePrefix: '!!!! PRODUIT TRES FRAGILE !!!!',
};

let tableReady = false;
let cityCache: { cities: OzonCity[]; fetchedAt: number } | null = null;
const CITY_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export function maskApiKey(key?: string | null): string {
  const clean = (key || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 6)}••••••${clean.slice(-6)}`;
}

function redactSecret(text: string, secret: string): string {
  if (!secret || !text) return text;
  return text.split(secret).join('[REDACTED]');
}

async function ensureCarrierConfigTable(): Promise<void> {
  if (tableReady) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "CarrierConfig" (
      "id" TEXT PRIMARY KEY,
      "payload" TEXT NOT NULL,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

export async function getOzonConfig(): Promise<{
  config: OzonExpressConfig;
  source: 'database' | 'env' | 'none';
}> {
  const envCustomerId = (process.env.OZON_EXPRESS_CUSTOMER_ID || '').trim();
  const envApiKey = (process.env.OZON_EXPRESS_API_KEY || '').trim();

  try {
    await ensureCarrierConfigTable();
    const rows: Array<{ payload: string; updatedAt: Date | string }> =
      await prisma.$queryRawUnsafe(
        `SELECT "payload", "updatedAt" FROM "CarrierConfig" WHERE "id" = $1 LIMIT 1`,
        OZON_ROW_ID
      );

    if (rows?.[0]?.payload) {
      const parsed = JSON.parse(rows[0].payload) as Partial<OzonExpressConfig>;
      const customerId = (parsed.customerId || envCustomerId || '').trim();
      const apiKey = (parsed.apiKey || envApiKey || '').trim();
      return {
        config: {
          ...DEFAULT_OZON_CONFIG,
          ...parsed,
          customerId,
          apiKey,
          webhookSecret: parsed.webhookSecret || '',
          updatedAt: rows[0].updatedAt
            ? new Date(rows[0].updatedAt).toISOString()
            : undefined,
        },
        source: parsed.apiKey ? 'database' : envApiKey ? 'env' : 'none',
      };
    }
  } catch (err) {
    console.warn('[OzonExpress] Failed to read CarrierConfig from DB, using env fallback:', err);
  }

  return {
    config: {
      ...DEFAULT_OZON_CONFIG,
      customerId: envCustomerId,
      apiKey: envApiKey,
    },
    source: envApiKey && envCustomerId ? 'env' : 'none',
  };
}

export function toPublicOzonConfig(
  config: OzonExpressConfig,
  source: 'database' | 'env' | 'none'
): OzonExpressPublicConfig {
  const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nayparfum.ma').replace(/\/$/, '');
  return {
    enabled: Boolean(config.enabled),
    autoPushOnConfirm: config.autoPushOnConfirm !== false,
    customerId: config.customerId,
    hasApiKey: Boolean(config.apiKey),
    apiKeyMasked: maskApiKey(config.apiKey),
    source,
    baseUrlPreview: config.customerId
      ? `${OZON_API_BASE}/${config.customerId}/{api_key}`
      : `${OZON_API_BASE}/{customer_id}/{api_key}`,
    webhookUrlPreview: config.webhookSecret
      ? `${siteBase}/api/webhooks/ozon?token=${config.webhookSecret}`
      : `${siteBase}/api/webhooks/ozon`,
    defaultOpenParcel: Boolean(config.defaultOpenParcel),
    defaultFragile: Boolean(config.defaultFragile),
    defaultStock: Boolean(config.defaultStock),
    defaultNature: config.defaultNature || DEFAULT_OZON_CONFIG.defaultNature,
    defaultNotePrefix: config.defaultNotePrefix || DEFAULT_OZON_CONFIG.defaultNotePrefix,
    updatedAt: config.updatedAt,
  };
}

export async function saveOzonConfig(
  patch: Partial<OzonExpressConfig> & { rotateWebhookSecret?: boolean }
): Promise<{ config: OzonExpressConfig; source: 'database' | 'env' | 'none' }> {
  const { config: current } = await getOzonConfig();
  const webhookSecret =
    patch.rotateWebhookSecret || !current.webhookSecret
      ? crypto.randomBytes(16).toString('hex')
      : current.webhookSecret;

  const next: OzonExpressConfig = {
    enabled: typeof patch.enabled === 'boolean' ? patch.enabled : current.enabled,
    autoPushOnConfirm:
      typeof patch.autoPushOnConfirm === 'boolean'
        ? patch.autoPushOnConfirm
        : current.autoPushOnConfirm !== false,
    customerId:
      typeof patch.customerId === 'string' && patch.customerId.trim()
        ? patch.customerId.trim().replace(/[^0-9a-zA-Z_-]/g, '')
        : current.customerId,
    apiKey:
      typeof patch.apiKey === 'string' &&
      patch.apiKey.trim() &&
      !patch.apiKey.includes('••')
        ? patch.apiKey.trim()
        : current.apiKey,
    defaultOpenParcel:
      typeof patch.defaultOpenParcel === 'boolean'
        ? patch.defaultOpenParcel
        : current.defaultOpenParcel,
    defaultFragile:
      typeof patch.defaultFragile === 'boolean'
        ? patch.defaultFragile
        : current.defaultFragile,
    defaultStock:
      typeof patch.defaultStock === 'boolean' ? patch.defaultStock : current.defaultStock,
    defaultNature:
      typeof patch.defaultNature === 'string' && patch.defaultNature.trim()
        ? patch.defaultNature.trim().slice(0, 120)
        : current.defaultNature,
    defaultNotePrefix:
      typeof patch.defaultNotePrefix === 'string'
        ? patch.defaultNotePrefix.trim().slice(0, 200)
        : current.defaultNotePrefix,
    webhookSecret,
    updatedAt: new Date().toISOString(),
  };

  await ensureCarrierConfigTable();
  await prisma.$executeRawUnsafe(
    `
      INSERT INTO "CarrierConfig" ("id", "payload", "updatedAt")
      VALUES ($1, $2, NOW())
      ON CONFLICT ("id")
      DO UPDATE SET "payload" = EXCLUDED."payload", "updatedAt" = NOW()
    `,
    OZON_ROW_ID,
    JSON.stringify(next)
  );

  return {
    config: next,
    source: next.apiKey ? 'database' : 'none',
  };
}

async function rawOzonRequest<T = any>(
  url: string,
  options: {
    method?: 'GET' | 'POST';
    formData?: FormData;
    timeoutMs?: number;
    redactKey?: string;
  } = {}
): Promise<{ ok: true; status: number; data: T } | OzonApiError> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);
  const redactKey = options.redactKey || '';

  try {
    const res = await fetch(url, {
      method: options.method ?? (options.formData ? 'POST' : 'GET'),
      body: options.formData,
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const rawText = await res.text();
    let json: any = null;
    try {
      json = rawText ? JSON.parse(rawText) : null;
    } catch {
      json = null;
    }

    if (res.status === 503 || json?.maintenance === true) {
      return {
        ok: false,
        status: 503,
        maintenance: true,
        retryAfter: Number(json?.retry_after) || 900,
        message:
          json?.message ||
          'Ozon Express est temporairement en maintenance. Vos identifiants sont prêts.',
      };
    }

    if (!res.ok) {
      const msg =
        json?.CHECK_API?.MESSAGE ||
        json?.MESSAGE ||
        json?.message ||
        json?.error ||
        `Erreur Ozon Express HTTP ${res.status}`;
      return {
        ok: false,
        status: res.status,
        maintenance: false,
        message: redactSecret(String(msg), redactKey),
      };
    }

    // Check Ozon Express auth envelope (even on HTTP 200)
    if (json?.CHECK_API?.RESULT && String(json.CHECK_API.RESULT).toUpperCase() === 'ERROR') {
      return {
        ok: false,
        status: 401,
        maintenance: false,
        message: redactSecret(
          String(json.CHECK_API.MESSAGE || 'Clé API ou ID Client Ozon Express invalide.'),
          redactKey
        ),
      };
    }

    return {
      ok: true,
      status: res.status,
      data: (json ?? rawText) as T,
    };
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    const rawMsg = isAbort
      ? 'Délai dépassé lors de la connexion à Ozon Express (timeout).'
      : err?.message || 'Erreur réseau vers api.ozonexpress.ma.';
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      maintenance: false,
      message: redactSecret(String(rawMsg), redactKey),
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function ozonCustomerFetch<T = any>(
  config: OzonExpressConfig,
  endpoint: string,
  options: { method?: 'GET' | 'POST'; formData?: FormData; timeoutMs?: number } = {}
): Promise<{ ok: true; status: number; data: T } | OzonApiError> {
  if (!config.customerId || !config.apiKey) {
    return {
      ok: false,
      status: 400,
      maintenance: false,
      message: 'Identifiants Ozon Express manquants (ID Client ou Clé API).',
    };
  }

  const cleanPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${OZON_API_BASE}/${encodeURIComponent(config.customerId)}/${encodeURIComponent(
    config.apiKey
  )}${cleanPath}`;
  return rawOzonRequest<T>(url, { ...options, redactKey: config.apiKey });
}

export function normalizeCityName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function extractCitiesList(data: any): OzonCity[] {
  if (!data) return [];
  const raw = data.CITIES ?? data.cities ?? data.data ?? (Array.isArray(data) ? data : null);
  const arr: OzonCity[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
    ? (Object.values(raw) as OzonCity[])
    : [];
  return arr
    .filter((c) => c && c.ID !== undefined && c.NAME)
    .map((c) => ({
      ...c,
      NAME: String(c.NAME).trim(),
    }));
}

/**
 * Fetches all 817 real Moroccan cities & districts from Ozon Express's public endpoint.
 * Cached in-memory for 6 hours.
 */
export async function fetchOzonCities(
  forceRefresh = false
): Promise<{ ok: true; cities: OzonCity[] } | OzonApiError> {
  if (!forceRefresh && cityCache && Date.now() - cityCache.fetchedAt < CITY_CACHE_TTL_MS) {
    return { ok: true, cities: cityCache.cities };
  }

  const res = await rawOzonRequest(`${OZON_PUBLIC_BASE}/cities`, {
    method: 'GET',
    timeoutMs: 15000,
  });
  if (!res.ok) return res;

  const cities = extractCitiesList(res.data);
  if (cities.length > 0) {
    cities.sort((a, b) => a.NAME.localeCompare(b.NAME, 'fr'));
    cityCache = { cities, fetchedAt: Date.now() };
  }
  return { ok: true, cities };
}

/**
 * Smart city + district matcher.
 * Example: city="Casablanca", address="Bd Attadamone, Sidi Bernoussi"
 *          -> matches ID 2183 "Casablanca – Bernoussi" (20 MAD / 0 MAD refusal)
 */
export function matchOzonCity(
  cityName: string,
  cities: OzonCity[],
  address?: string | null
): OzonCity | null {
  const target = normalizeCityName(cityName || '');
  if (!target || cities.length === 0) return null;

  const aliases: Record<string, string> = {
    casa: 'casablanca',
    darbeida: 'casablanca',
    tangier: 'tanger',
    fez: 'fes',
    marrakesh: 'marrakech',
    sale: 'sale',
    agadir: 'agadir',
    kenitra: 'kenitra',
    tetouan: 'tetouan',
    oujda: 'oujda',
    mohammedia: 'mohammedia',
  };
  const resolved = aliases[target] || target;
  const addrNorm = normalizeCityName(address || '');

  // 1. Casablanca special handling: official Ozon Express 29-sector / 277-quartier matcher (FR + AR)
  if (resolved.includes('casablanca')) {
    const sectorMatch = resolveCasablancaSector(`${cityName || ''} ${address || ''}`);
    if (sectorMatch.confidence === 'default') return null; // Never silently guess Centre-Ville!
    const byId = cities.find((c) => String(c.ID) === sectorMatch.ozonCityId);
    if (byId) return byId;
    return null;
  }

  // 2. Exact match (handles Rabat, Marrakech, Tanger, Fes, Agadir, etc.)
  const exact = cities.find((c) => {
    const n = normalizeCityName(c.NAME);
    return n === resolved || n === target;
  });
  if (exact) return exact;

  // 3. District match inside the address for multi-area cities
  if (addrNorm) {
    const candidates = cities.filter((c) => normalizeCityName(c.NAME).includes(resolved));
    for (const c of candidates) {
      const parts = c.NAME.split(/[–—-]/);
      const area = parts.find((p) => normalizeCityName(p) !== resolved) || '';
      const areaNorm = normalizeCityName(area);
      if (areaNorm && areaNorm.length >= 4 && addrNorm.includes(areaNorm)) {
        return c;
      }
    }
    if (candidates.length > 0) return candidates[0];
  }

  // 4. Safe fallback substring match
  return (
    cities.find((c) => normalizeCityName(c.NAME).startsWith(resolved)) ||
    cities.find(
      (c) =>
        normalizeCityName(c.NAME).includes(resolved) ||
        resolved.includes(normalizeCityName(c.NAME))
    ) ||
    null
  );
}

/**
 * Validates BOTH:
 *  - Merchant API credentials via /customers/{id}/{key}/cities
 *  - Public cities catalog via /cities
 */
export async function testOzonConnection() {
  const start = Date.now();
  const { config, source } = await getOzonConfig();
  const [authRes, citiesRes] = await Promise.all([
    ozonCustomerFetch(config, '/cities', { method: 'GET', timeoutMs: 12000 }),
    fetchOzonCities(true),
  ]);
  const latencyMs = Date.now() - start;

  if (!authRes.ok) {
    return {
      ok: false,
      connected: false,
      maintenance: authRes.maintenance,
      status: authRes.status,
      latencyMs,
      source,
      message: authRes.message,
      retryAfter: authRes.retryAfter,
    };
  }

  const checkMsg =
    (authRes.data as any)?.CHECK_API?.MESSAGE || 'Clé API Ozon Express valide';
  const citiesCount = citiesRes.ok ? citiesRes.cities.length : 0;

  return {
    ok: true,
    connected: true,
    maintenance: false,
    status: authRes.status,
    latencyMs,
    source,
    citiesCount,
    message: `${checkMsg} — ${citiesCount} villes marocaines synchronisées (${latencyMs} ms).`,
  };
}

export interface CreateOzonParcelInput {
  orderNumber: string;
  receiverName: string;
  receiverPhone: string;
  city: string;
  cityId?: string | number | null;
  address: string;
  codPrice: number;
  declaredValue?: number;
  productName: string;
  quantity: number;
  note?: string;
  customTracking?: string;
  openParcel?: boolean;
  fragile?: boolean;
  stock?: boolean;
}

export async function createOzonParcel(input: CreateOzonParcelInput) {
  const { config } = await getOzonConfig();
  if (!config.enabled) {
    return {
      ok: false as const,
      status: 400,
      maintenance: false,
      message: "L'intégration Ozon Express est désactivée dans les paramètres.",
    };
  }

  // Strict pre-flight validation (NEVER send incomplete or guessed client data to Ozon Express)
  const cleanReceiver = (input.receiverName || '').replace(/\s+/g, ' ').trim();
  if (cleanReceiver.length < 2) {
    return {
      ok: false as const,
      status: 422,
      maintenance: false,
      message: 'Nom du destinataire manquant ou invalide (min. 2 caractères).',
    };
  }

  let phone = (input.receiverPhone || '').replace(/[^0-9]/g, '');
  if (phone.startsWith('00212')) phone = `0${phone.slice(5)}`;
  else if (phone.startsWith('212')) phone = `0${phone.slice(3)}`;
  if (!/^0[567]\d{8}$/.test(phone)) {
    return {
      ok: false as const,
      status: 422,
      maintenance: false,
      message: `Téléphone marocain invalide ("${input.receiverPhone}"). Format attendu : 06/07/05 + 8 chiffres.`,
    };
  }

  const cleanAddress = (input.address || '').replace(/\s+/g, ' ').trim();
  if (cleanAddress.length < 5) {
    return {
      ok: false as const,
      status: 422,
      maintenance: false,
      message: 'Adresse trop courte ou incomplète pour Ozon Express (min. 5 caractères).',
    };
  }

  if (!Number.isFinite(Number(input.codPrice)) || Number(input.codPrice) < 0) {
    return {
      ok: false as const,
      status: 422,
      maintenance: false,
      message: 'Montant COD invalide.',
    };
  }

  // Resolve exact Ozon Express city ID (explicit admin override takes priority)
  let cityField = input.cityId ? String(input.cityId).trim() : '';
  let matchedCityName = input.city.trim();
  let deliveryPrice: number | null = null;

  const isCasablanca = normalizeCityName(input.city || '').includes('casa');
  const citiesRes = await fetchOzonCities();
  if (citiesRes.ok && citiesRes.cities.length > 0) {
    const matched = cityField
      ? citiesRes.cities.find((c) => String(c.ID) === cityField) || null
      : matchOzonCity(input.city, citiesRes.cities, input.address);
    if (matched) {
      cityField = String(matched.ID);
      matchedCityName = matched.NAME;
      deliveryPrice = Number(matched['DELIVERED-PRICE']) || null;
    }
  } else if (!cityField && !citiesRes.ok && citiesRes.maintenance) {
    return citiesRes;
  }

  if (!cityField) {
    return {
      ok: false as const,
      status: 422,
      maintenance: false,
      message: isCasablanca
        ? 'Secteur Casablanca non reconnu dans l’adresse. Sélectionnez manuellement le secteur exact avant d’envoyer à Ozon Express.'
        : `Ville "${input.city}" introuvable dans Ozon Express. Choisissez la ville exacte avant l’envoi.`,
    };
  }

  const form = new FormData();
  if (input.customTracking?.trim()) {
    form.append('tracking-number', input.customTracking.trim());
  }
  const roundedPrice = Math.max(0, Math.round(input.codPrice));
  form.append('parcel-receiver', cleanReceiver);
  form.append('parcel-phone', phone);
  form.append('parcel-city', cityField);
  form.append('parcel-address', cleanAddress);
  form.append('parcel-price', String(roundedPrice));

  // Official Ozon Express rule: parcel-declared-value (min 50 MAD) is REQUIRED
  // when parcel-price is 0 (SAV/gift) or >= 5000 MAD.
  if (roundedPrice === 0 || roundedPrice >= 5000) {
    const dv = Math.max(50, Math.round(input.declaredValue || roundedPrice || 50));
    form.append('parcel-declared-value', String(dv));
  }

  const trimmedProduct = input.productName
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
  // Friendly product line inside COMMENTAIRE (omit redundant "1x " on single-unit orders)
  const noteProductLine =
    !trimmedProduct.includes(',') && /^1x\s+/i.test(trimmedProduct)
      ? trimmedProduct.replace(/^1x\s+/i, '')
      : trimmedProduct;

  const clientComment = (input.note || '').trim();
  const fragileHeader = '!!!! PRODUIT TRES FRAGILE !!!!';
  const noteLines = [fragileHeader, noteProductLine || 'Parfum'];
  if (clientComment) {
    noteLines.push(clientComment);
  }
  const finalNote = noteLines.join('\n').slice(0, 500);

  // Ozon Express displays `parcel-nature` in the PRODUITS column on the parcel card
  form.append('parcel-nature', 'Parfum');
  form.append('parcel-note', finalNote);
  form.append('parcel-stock', (input.stock ?? config.defaultStock) ? '1' : '0');
  // Official Ozon Express spec: 1 = Ouvrir le colis, 2 = Ne pas ouvrir le colis
  form.append('parcel-open', (input.openParcel ?? config.defaultOpenParcel) ? '1' : '2');
  form.append('parcel-fragile', (input.fragile ?? config.defaultFragile) ? '1' : '0');
  form.append('parcel-replace', '0');

  const res = await ozonCustomerFetch(config, '/add-parcel', {
    method: 'POST',
    formData: form,
    timeoutMs: 20000,
  });

  if (!res.ok) return res;

  const data: any = res.data;
  const resultObj = data?.['ADD-PARCEL'] || data?.data || data;
  const resultStatus = String(resultObj?.RESULT || data?.RESULT || '').toUpperCase();

  if (resultStatus === 'ERROR' || data?.success === false) {
    return {
      ok: false as const,
      status: 422,
      maintenance: false,
      message: redactSecret(
        String(
          resultObj?.MESSAGE || data?.MESSAGE || data?.message || 'Ozon Express a refusé le colis.'
        ),
        config.apiKey
      ),
    };
  }

  const newParcel = resultObj?.['NEW-PARCEL'] || resultObj?.parcel || resultObj;
  const trackingNumber = String(
    newParcel?.['TRACKING-NUMBER'] ||
      newParcel?.TRACKING_NUMBER ||
      newParcel?.tracking_number ||
      newParcel?.trackingNumber ||
      input.customTracking ||
      ''
  ).trim();

  if (!trackingNumber) {
    return {
      ok: false as const,
      status: 502,
      maintenance: false,
      message: "Colis envoyé mais aucun numéro de suivi n'a été retourné par Ozon Express.",
    };
  }

  return {
    ok: true as const,
    status: res.status,
    trackingNumber,
    cityId: cityField,
    cityMatched: matchedCityName,
    deliveryPrice,
    raw: resultObj,
  };
}

export interface ParsedOzonTracking {
  found: boolean;
  statusText: string | null;
  comment: string | null;
  latestComment: string | null;
  updatedAt: string | null;
  livreurName: string | null;
  livreurPhone: string | null;
  history: Array<{
    status: string;
    comment?: string;
    date?: string;
    livreurName?: string;
    livreurPhone?: string;
  }>;
  errorMessage?: string;
}

export type OzonStatusStage =
  | 'new_parcel'
  | 'picked_up'
  | 'in_transit'
  | 'at_hub'
  | 'out_for_delivery'
  | 'no_answer'
  | 'postponed'
  | 'delivered'
  | 'refused'
  | 'returned'
  | 'cancelled'
  | 'issue'
  | 'other';

export interface OzonStatusMeta {
  stage: OzonStatusStage;
  label: string;
  shortLabel: string;
  tone: 'slate' | 'sky' | 'indigo' | 'purple' | 'amber' | 'emerald' | 'rose';
}

export const OZON_STATUS_FILTERS: Array<{ id: OzonStatusStage; label: string }> = [
  { id: 'new_parcel', label: 'Nouveau Colis' },
  { id: 'picked_up', label: 'Ramassé' },
  { id: 'in_transit', label: 'Expédié / Transit' },
  { id: 'at_hub', label: 'Reçu agence' },
  { id: 'out_for_delivery', label: 'Mise en distribution' },
  { id: 'no_answer', label: 'Pas de réponse / Injoignable' },
  { id: 'postponed', label: 'Reporté' },
  { id: 'delivered', label: 'Livré' },
  { id: 'refused', label: 'Refusé' },
  { id: 'returned', label: 'En retour / Retourné' },
  { id: 'cancelled', label: 'Annulé' },
  { id: 'issue', label: 'Incident / Hors zone' },
];

export function classifyOzonStatus(rawStatus?: string | null): OzonStatusMeta {
  const original = (rawStatus || '').trim();
  const s = original
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (!s) {
    return { stage: 'other', label: 'En attente Ozon', shortLabel: 'Ozon', tone: 'slate' };
  }
  if (/nouveau\s*colis|attente\s*de?\s*ramass|pret\s*pour\s*ramass|en\s*attente\s*pickup|created/.test(s)) {
    return { stage: 'new_parcel', label: original, shortLabel: 'Nouveau', tone: 'slate' };
  }
  if (/ramass|picked\s*up|collected|enleve/.test(s)) {
    return { stage: 'picked_up', label: original, shortLabel: 'Ramassé', tone: 'sky' };
  }
  if (/mise\s*en\s*distribution|en\s*cours\s*de\s*livraison|out\s*for\s*delivery|chez\s*le\s*livreur|sorti\s*livraison/.test(s)) {
    return { stage: 'out_for_delivery', label: original, shortLabel: 'Distribution', tone: 'indigo' };
  }
  if (/recu|arriv|agence|hub|tri|depot|centre/.test(s)) {
    return { stage: 'at_hub', label: original, shortLabel: 'Agence', tone: 'purple' };
  }
  if (/expedi|transit|en\s*route|in\s*transit|en\s*cours\s*d'envoi|sent|envoye/.test(s)) {
    return { stage: 'in_transit', label: original, shortLabel: 'Transit', tone: 'purple' };
  }
  if (/pas\s*de\s*reponse|injoignable|boite\s*vocale|ferme|ne\s*repond|no\s*answer|unreachable|occup/.test(s)) {
    return { stage: 'no_answer', label: original, shortLabel: 'Injoignable', tone: 'amber' };
  }
  if (/report|programm|plus\s*tard|demain|postponed|reschedul/.test(s)) {
    return { stage: 'postponed', label: original, shortLabel: 'Reporté', tone: 'amber' };
  }
  if (/\blivre\b|\blivree\b|\blivraison\s*effectuee\b|\bdelivered\b|\bencaisse\b|\bpaye\b/.test(s)) {
    return { stage: 'delivered', label: original, shortLabel: 'Livré', tone: 'emerald' };
  }
  if (/\brefuse\b|\brefusee\b|\brefused\b/.test(s)) {
    return { stage: 'refused', label: original, shortLabel: 'Refusé', tone: 'rose' };
  }
  if (/\bretour\b|\bretourne\b|\bretournee\b|\ben\s*retour\b|\breturned\b/.test(s)) {
    return { stage: 'returned', label: original, shortLabel: 'Retour', tone: 'rose' };
  }
  if (/\bannul|\bcancel/.test(s)) {
    return { stage: 'cancelled', label: original, shortLabel: 'Annulé', tone: 'rose' };
  }
  if (/hors\s*zone|adresse\s*(incorrecte|erronee|introuvable)|interdit|endommage|perdu/.test(s)) {
    return { stage: 'issue', label: original, shortLabel: 'Incident', tone: 'rose' };
  }
  return { stage: 'other', label: original, shortLabel: original.slice(0, 14), tone: 'sky' };
}

function normalizeMoroccanPhoneCandidate(raw?: unknown): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/[^\d+]/g, '');
  if (!digits) return null;
  let cleaned = digits.replace(/^\+/, '');
  if (cleaned.startsWith('00212')) cleaned = `0${cleaned.slice(5)}`;
  else if (cleaned.startsWith('212') && cleaned.length >= 11) cleaned = `0${cleaned.slice(3)}`;
  if (/^0[567]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

export function extractOzonLivreur(
  obj: any,
  fallbackText?: string | null,
  excludePhone?: string | null
): { name: string | null; phone: string | null } {
  const excludeNorm = normalizeMoroccanPhoneCandidate(excludePhone);
  let name: string | null = null;
  let phone: string | null = null;

  if (obj && typeof obj === 'object') {
    const nestedLivreur =
      (obj.LIVREUR && typeof obj.LIVREUR === 'object' ? obj.LIVREUR : null) ||
      (obj.livreur && typeof obj.livreur === 'object' ? obj.livreur : null) ||
      (obj.DRIVER && typeof obj.DRIVER === 'object' ? obj.DRIVER : null) ||
      (obj.driver && typeof obj.driver === 'object' ? obj.driver : null) ||
      (obj['DELIVERY-MAN'] && typeof obj['DELIVERY-MAN'] === 'object' ? obj['DELIVERY-MAN'] : null) ||
      (obj.DELIVERY_MAN && typeof obj.DELIVERY_MAN === 'object' ? obj.DELIVERY_MAN : null) ||
      null;

    const nameCandidates = [
      obj.LIVREUR_NAME,
      obj['LIVREUR-NAME'],
      obj.NOM_LIVREUR,
      obj.DRIVER_NAME,
      obj['DRIVER-NAME'],
      obj.DELIVERY_MAN_NAME,
      obj['DELIVERY-MAN-NAME'],
      obj.COURIER_NAME,
      obj.DISTRIBUTEUR,
      obj.AGENT,
      obj.livreurName,
      obj.driverName,
      typeof obj.LIVREUR === 'string' ? obj.LIVREUR : null,
      typeof obj.livreur === 'string' ? obj.livreur : null,
      typeof obj.DRIVER === 'string' ? obj.DRIVER : null,
      typeof obj.driver === 'string' ? obj.driver : null,
      nestedLivreur?.NAME,
      nestedLivreur?.name,
      nestedLivreur?.FULLNAME,
    ];
    for (const c of nameCandidates) {
      const s = typeof c === 'string' ? c.trim() : '';
      if (s && s.length >= 2 && !/^0[567]\d{8}$/.test(s.replace(/\s+/g, ''))) {
        name = s;
        break;
      }
    }

    const phoneCandidates = [
      obj.LIVREUR_PHONE,
      obj['LIVREUR-PHONE'],
      obj.LIVREUR_TEL,
      obj['LIVREUR-TEL'],
      obj.TEL_LIVREUR,
      obj.PHONE_LIVREUR,
      obj.TELEPHONE_LIVREUR,
      obj.DRIVER_PHONE,
      obj['DRIVER-PHONE'],
      obj.DRIVER_TEL,
      obj.DELIVERY_MAN_PHONE,
      obj['DELIVERY-MAN-PHONE'],
      obj.DELIVERY_PHONE,
      obj.COURIER_PHONE,
      obj.livreurPhone,
      obj.driverPhone,
      obj.deliveryPhone,
      nestedLivreur?.PHONE,
      nestedLivreur?.TEL,
      nestedLivreur?.phone,
      nestedLivreur?.tel,
    ];
    for (const c of phoneCandidates) {
      const p = normalizeMoroccanPhoneCandidate(c);
      if (p && p !== excludeNorm) {
        phone = p;
        break;
      }
    }
  }

  // Fallback: extract real Moroccan phone from courier comment/note text if present
  if (!phone && fallbackText) {
    const matches = String(fallbackText).match(/(?:\+?212|00212|0)[\s.\-]?[567](?:[\s.\-]?\d){8}/g) || [];
    for (const m of matches) {
      const p = normalizeMoroccanPhoneCandidate(m);
      if (p && p !== excludeNorm) {
        phone = p;
        break;
      }
    }
  }

  if (!name && fallbackText) {
    const nameMatch = String(fallbackText).match(
      /(?:livreur|driver|coursier|distrib(?:uteur)?)\s*[:\-–]\s*([A-Za-zÀ-ÿ\u0600-\u06FF\s]{2,32})/i
    );
    if (nameMatch?.[1]) {
      const cleaned = nameMatch[1].replace(/\b(tel|tél|phone|num|n°|0[567]\d*).*$/i, '').trim();
      if (cleaned.length >= 2) name = cleaned;
    }
  }

  return { name, phone };
}

function extractOzonComment(obj: any, statusText?: string | null): string | null {
  if (!obj || typeof obj !== 'object') return null;
  const raw =
    obj.COMMENT ||
    obj.comment ||
    obj.NOTE ||
    obj.note ||
    obj.REMARK ||
    obj.remark ||
    obj.MOTIF ||
    obj.motif ||
    obj.REASON ||
    obj.reason ||
    obj.SITUATION ||
    obj.situation ||
    '';
  const cleaned = String(raw || '').trim();
  if (!cleaned) return null;
  if (statusText && cleaned.toLowerCase() === statusText.trim().toLowerCase()) {
    return null;
  }
  return cleaned;
}

function parseOzonTimestamp(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const normalized = String(dateStr).trim().replace(' ', 'T');
  const ts = Date.parse(normalized);
  return Number.isFinite(ts) ? ts : 0;
}

export async function getOzonTracking(trackingNumber: string) {
  const { config } = await getOzonConfig();
  const form = new FormData();
  form.append('tracking-number', trackingNumber.trim());

  const res = await ozonCustomerFetch(config, '/tracking', {
    method: 'POST',
    formData: form,
    timeoutMs: 15000,
  });

  if (!res.ok) return res;

  const root: any = res.data;
  const tr = root?.TRACKING;
  const isError = String(tr?.RESULT || '').toUpperCase() === 'ERROR';
  const rawHistory = tr?.HISTORY;
  const historyList: Array<{
    status: string;
    comment?: string;
    date?: string;
    livreurName?: string;
    livreurPhone?: string;
    _ts?: number;
  }> = [];

  if (rawHistory && typeof rawHistory === 'object') {
    const entries = Array.isArray(rawHistory) ? rawHistory : Object.values(rawHistory);
    for (const h of entries as any[]) {
      if (!h) continue;
      const status = String(h.STATUT || h.STATUS || h.status || '').trim();
      const comment = extractOzonComment(h, status) || undefined;
      const date = h.TIME_STR || h.DATE || h.date ? String(h.TIME_STR || h.DATE || h.date).trim() : undefined;
      const liv = extractOzonLivreur(h, comment);
      if (!status && !comment && !liv.phone) continue;
      const numericTs =
        typeof h.TIME === 'number' && Number.isFinite(h.TIME)
          ? h.TIME * (h.TIME < 1e12 ? 1000 : 1)
          : parseOzonTimestamp(date);
      historyList.push({
        status,
        comment,
        date,
        ...(liv.name ? { livreurName: liv.name } : {}),
        ...(liv.phone ? { livreurPhone: liv.phone } : {}),
        _ts: numericTs,
      });
    }
  }

  // Sort newest-first when timestamps are available; otherwise keep reversed API order
  const hasTimestamps = historyList.some((item) => (item._ts || 0) > 0);
  const sortedHistory = hasTimestamps
    ? [...historyList].sort((a, b) => (b._ts || 0) - (a._ts || 0))
    : [...historyList].reverse();
  const cleanHistory = sortedHistory.map(({ status, comment, date, livreurName, livreurPhone }) => ({
    status,
    ...(comment ? { comment } : {}),
    ...(date ? { date } : {}),
    ...(livreurName ? { livreurName } : {}),
    ...(livreurPhone ? { livreurPhone } : {}),
  }));

  const last = tr?.LAST_TRACKING || cleanHistory[0] || null;
  const resolvedStatusText =
    last?.STATUT || last?.STATUS || last?.status || cleanHistory[0]?.status || null;
  const directComment = extractOzonComment(last, resolvedStatusText);
  const latestComment =
    directComment || cleanHistory.find((entry) => entry.comment && entry.comment.trim())?.comment || null;
  const rootLivreur = extractOzonLivreur(tr, directComment || latestComment);
  const lastLivreur = extractOzonLivreur(last, directComment);
  const livreurName =
    lastLivreur.name ||
    rootLivreur.name ||
    cleanHistory.find((e) => e.livreurName)?.livreurName ||
    null;
  const livreurPhone =
    lastLivreur.phone ||
    rootLivreur.phone ||
    cleanHistory.find((e) => e.livreurPhone)?.livreurPhone ||
    null;
  const parsed: ParsedOzonTracking = {
    found: !isError,
    statusText: resolvedStatusText,
    comment: directComment,
    latestComment,
    updatedAt: last?.TIME_STR || last?.DATE || last?.date || cleanHistory[0]?.date || null,
    livreurName,
    livreurPhone,
    history: cleanHistory,
    errorMessage: isError ? String(tr?.MESSAGE || 'Numéro de suivi introuvable.') : undefined,
  };

  return { ok: true as const, status: res.status, data: root, parsed };
}

/**
 * Official Ozon Express Bulk Tracking endpoint:
 * POST https://api.ozonexpress.ma/customers/{id}/{key}/tracking
 * Content-Type: application/json
 * Body: { "tracking-number": ["CODE1", "CODE2", ...] }
 */
export async function getOzonBulkTracking(trackingNumbers: string[]) {
  const codes = Array.from(
    new Set(trackingNumbers.map((c) => c.trim()).filter(Boolean))
  ).slice(0, 100);
  if (codes.length === 0) {
    return {
      ok: true as const,
      status: 200,
      results: new Map<string, ParsedOzonTracking>(),
    };
  }

  const { config } = await getOzonConfig();
  if (!config.customerId || !config.apiKey) {
    return {
      ok: false as const,
      status: 400,
      maintenance: false,
      message: 'Identifiants Ozon Express manquants.',
    };
  }

  const url = `${OZON_API_BASE}/${encodeURIComponent(config.customerId)}/${encodeURIComponent(
    config.apiKey
  )}/tracking`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ 'tracking-number': codes }),
      signal: controller.signal,
      cache: 'no-store',
    });

    const data: any = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false as const,
        status: res.status,
        maintenance: res.status === 503,
        message: `Erreur bulk tracking Ozon Express (HTTP ${res.status}).`,
      };
    }

    const results = new Map<string, ParsedOzonTracking>();

    // Official live bulk schema: { MODE: "MULTI", "TRACKING-LIST": { CODE: { RESULT, STATUT, TIME_STR, MESSAGE } } }
    const multiList = data?.['TRACKING-LIST'];
    if (multiList && typeof multiList === 'object') {
      for (const [code, entry] of Object.entries(multiList) as Array<[string, any]>) {
        if (!entry || typeof entry !== 'object') continue;
        const cleanCode = String(code || '').trim();
        if (!cleanCode) continue;
        const isErr = String(entry.RESULT || '').toUpperCase() === 'ERROR';
        const entryStatus = entry.STATUT ? String(entry.STATUT).trim() : null;
        const entryComment = extractOzonComment(entry, entryStatus);
        const entryLiv = extractOzonLivreur(entry, entryComment);
        results.set(cleanCode, {
          found: !isErr,
          statusText: entryStatus,
          comment: entryComment,
          latestComment: entryComment,
          updatedAt: entry.TIME_STR ? String(entry.TIME_STR).trim() : null,
          livreurName: entryLiv.name,
          livreurPhone: entryLiv.phone,
          history: [],
          errorMessage: isErr ? String(entry.MESSAGE || 'Tracking number not found') : undefined,
        });
      }
    }

    // Fallback when API returned a single TRACKING object instead of TRACKING-LIST
    const rawMap = data?.TRACKING;
    if (results.size === 0 && rawMap?.['TRACKING-NUMBER']) {
      const code = String(rawMap['TRACKING-NUMBER']).trim();
      const isErr = String(rawMap.RESULT || '').toUpperCase() === 'ERROR';
      const last = rawMap.LAST_TRACKING || null;
      const lastStatus = last?.STATUT ? String(last.STATUT).trim() : null;
      const lastComment = extractOzonComment(last, lastStatus);
      const lastLiv = extractOzonLivreur(last, lastComment);
      results.set(code, {
        found: !isErr,
        statusText: lastStatus,
        comment: lastComment,
        latestComment: lastComment,
        updatedAt: last?.TIME_STR || null,
        livreurName: lastLiv.name,
        livreurPhone: lastLiv.phone,
        history: [],
        errorMessage: isErr ? String(rawMap.MESSAGE || 'Introuvable') : undefined,
      });
    }

    return { ok: true as const, status: res.status, results };
  } catch (err: any) {
    return {
      ok: false as const,
      status: err?.name === 'AbortError' ? 504 : 502,
      maintenance: false,
      message: redactSecret(
        err?.message || 'Erreur réseau lors du bulk tracking Ozon Express.',
        config.apiKey
      ),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getOzonParcelInfo(trackingNumber: string) {
  const { config } = await getOzonConfig();
  const form = new FormData();
  form.append('tracking-number', trackingNumber.trim());

  const res = await ozonCustomerFetch(config, '/parcel-info', {
    method: 'POST',
    formData: form,
    timeoutMs: 15000,
  });

  if (!res.ok) return res;

  const root: any = res.data;
  const info = root?.['PARCEL-INFO'];
  const isError = String(info?.RESULT || '').toUpperCase() === 'ERROR';

  return {
    ok: true as const,
    status: res.status,
    data: root,
    found: !isError,
    errorMessage: isError ? String(info?.MESSAGE || 'Colis introuvable.') : undefined,
  };
}

/**
 * Official 3-step Ozon Express Bon de livraison (BL) creation:
 *  1. POST /add-delivery-note
 *  2. POST /add-parcel-to-delivery-note  (Ref, Codes[0], Codes[1], ...)
 *  3. POST /save-delivery-note           (Ref)
 * Once saved, the BL appears immediately under "Mes bons de ramassage"
 * with printable Standard PDF, A4 tickets, and 10x10cm (4x4) labels.
 */
export async function createOzonDeliveryNoteForParcels(trackingNumbers: string[]) {
  const codes = trackingNumbers.map((c) => c.trim()).filter(Boolean);
  if (codes.length === 0) {
    return {
      ok: false as const,
      status: 400,
      maintenance: false,
      message: 'Aucun numéro de suivi fourni pour le Bon de livraison.',
    };
  }

  const { config } = await getOzonConfig();
  if (!config.customerId || !config.apiKey) {
    return {
      ok: false as const,
      status: 400,
      maintenance: false,
      message: 'Identifiants Ozon Express manquants.',
    };
  }

  // Step 1: Create empty BL
  const createRes = await ozonCustomerFetch(config, '/add-delivery-note', {
    method: 'POST',
    timeoutMs: 15000,
  });
  if (!createRes.ok) return createRes;

  const createData: any = createRes.data;
  const blRef = String(
    createData?.ref ||
      createData?.REF ||
      createData?.['ADD-DN']?.REF ||
      createData?.['ADD-DELIVERY-NOTE']?.REF ||
      createData?.data?.ref ||
      createData?.data?.REF ||
      ''
  ).trim();

  if (!blRef) {
    return {
      ok: false as const,
      status: 502,
      maintenance: false,
      message: "Ozon Express n'a pas retourné de référence BL lors de /add-delivery-note.",
    };
  }

  // Step 2: Attach parcel tracking code(s)
  const attachForm = new FormData();
  attachForm.append('Ref', blRef);
  codes.forEach((code, idx) => {
    attachForm.append(`Codes[${idx}]`, code);
  });

  const attachRes = await ozonCustomerFetch(config, '/add-parcel-to-delivery-note', {
    method: 'POST',
    formData: attachForm,
    timeoutMs: 20000,
  });
  if (!attachRes.ok) return attachRes;

  // Step 3: Save/finalize the BL so it appears under "Mes bons de ramassage"
  const saveForm = new FormData();
  saveForm.append('Ref', blRef);

  const saveRes = await ozonCustomerFetch(config, '/save-delivery-note', {
    method: 'POST',
    formData: saveForm,
    timeoutMs: 15000,
  });
  if (!saveRes.ok) return saveRes;

  return {
    ok: true as const,
    status: 200,
    ref: blRef,
    trackingNumbers: codes,
    urls: getOzonDeliveryNoteUrls(blRef),
  };
}

/**
 * Maps Ozon Express French/English courier statuses onto NAY Parfum order statuses.
 */
export function mapOzonStatusToNayStatus(
  rawStatus?: string | null
): 'delivered' | 'refused' | 'returned' | 'shipped' | null {
  const s = (rawStatus || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (!s) return null;
  if (/\blivre\b|\blivree\b|\blivraison effectuee\b|\bdelivered\b|\bencaisse\b|\bpaye\b/.test(s)) {
    return 'delivered';
  }
  if (/\brefuse\b|\brefusee\b|\brefused\b|\bcancel|\bannule\b|\bannulee\b/.test(s)) {
    return 'refused';
  }
  if (/\bretour\b|\bretourne\b|\bretournee\b|\ben retour\b|\breturned\b/.test(s)) {
    return 'returned';
  }
  if (
    /ramass|expedi|transit|en cours|distribution|arrive|agence|recu|sent|out_for_delivery|in_transit|received|picked|shipped|mise en distribution/.test(
      s
    )
  ) {
    return 'shipped';
  }
  return null;
}
