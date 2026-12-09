import { OLFACTIVE_FAMILIES } from '@/lib/olfactiveFamilies';

export interface SmartBrandOption {
  id?: string | number;
  slug: string;
  name: string;
  label?: string;
}

export interface SmartImportDefaults {
  price: number;
  originalPrice: number | null;
  stock: number;
  size: string;
  gender: 'men' | 'women' | 'unisex';
  family: string;
}

export interface SmartParsedCatalogRow {
  name: string;
  matchedBrandSlug: string | null;
  matchedBrandLabel: string | null;
  detectedBrandName: string;
  brandStatus: 'matched' | 'missing_in_db' | 'unknown';
  brandProblemMessage: string | null;
  suggestedBrandDescription: string | null;
  gender: 'men' | 'women' | 'unisex';
  price: number;
  originalPrice: number | null;
  stock: number;
  size: string;
  subcategoryLabel: string;
  perfectSeason: string;
  tagline: string;
  description: string;
  longDescription: string;
  notes: { top: string[]; heart: string[]; base: string[] };
  expectedPhotoNames: string[];
}

export interface SmartCatalogParseResult {
  rows: SmartParsedCatalogRow[];
  isStructuredCsv: boolean;
  mappedColumns: string[];
  totalPhotoRefs: number;
}

type ColumnRole =
  | 'id'
  | 'name'
  | 'tagline'
  | 'brand'
  | 'gender'
  | 'family'
  | 'season'
  | 'notesTop'
  | 'notesHeart'
  | 'notesBase'
  | 'description'
  | 'shortDescription'
  | 'price'
  | 'originalPrice'
  | 'stock'
  | 'size'
  | 'photos'
  | 'source';

const COLUMN_LABELS: Record<ColumnRole, string> = {
  id: 'ID',
  name: 'Nom',
  tagline: 'Accroche',
  brand: 'Marque',
  gender: 'Genre',
  family: 'Famille',
  season: 'Saison',
  notesTop: 'Notes Tête',
  notesHeart: 'Notes Cœur',
  notesBase: 'Notes Fond',
  description: 'Description',
  shortDescription: 'Résumé',
  price: 'Prix',
  originalPrice: 'Ancien Prix',
  stock: 'Stock',
  size: 'Format',
  photos: 'Photos',
  source: 'Source',
};

const BRAND_ALIAS_GROUPS: string[][] = [
  ['giorgio armani', 'emporio armani', 'armani prive', 'armani'],
  ['yves saint laurent', 'ysl', 'saint laurent'],
  ['jean paul gaultier', 'jpg', 'gaultier'],
  ['parfums de marly', 'pdm', 'marly'],
  ['maison francis kurkdjian', 'mfk', 'francis kurkdjian'],
  ['hugo boss', 'boss'],
  ['dolce gabbana', 'dolce et gabbana', 'd g', 'dg'],
  ['carolina herrera', 'ch'],
  ['tom ford', 'tf'],
  ['viktor rolf', 'viktor and rolf', 'viktor et rolf'],
  ['christian dior', 'dior'],
  ['louis vuitton', 'lv'],
  ['calvin klein', 'ck'],
  ['victoria secret', 'victorias secret'],
  ['narciso rodriguez', 'narciso'],
  ['paco rabanne', 'rabanne'],
  ['bulgari', 'bvlgari'],
];

export function stripAccents(value: string): string {
  return value
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function normalizeBrandKey(value: string): string {
  return stripAccents(value)
    .replace(/['’`]/g, '')
    .replace(/[&+]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanBrandDisplayName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Remove trailing parenthetical collection tags like "Giorgio Armani (Armani Privé)" -> "Giorgio Armani"
  const withoutParens = trimmed.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  return withoutParens || trimmed;
}

export function matchBrandAgainstDb(
  rawBrandText: string,
  productName: string,
  brands: SmartBrandOption[]
): {
  brand: SmartBrandOption | null;
  detectedName: string;
  status: 'matched' | 'missing_in_db' | 'unknown';
  problemMessage: string | null;
} {
  const cleanRaw = rawBrandText.trim();
  const baseDisplay = cleanBrandDisplayName(cleanRaw);

  // Build normalized lookup structures for all DB brands
  const indexedBrands = brands.map((b) => ({
    brand: b,
    normName: normalizeBrandKey(b.name || ''),
    normLabel: normalizeBrandKey(b.label || ''),
    normSlug: normalizeBrandKey(b.slug || ''),
  }));

  const findExactOrAlias = (candidate: string): SmartBrandOption | null => {
    const norm = normalizeBrandKey(candidate);
    if (!norm || norm.length < 2) return null;

    // 1. Direct normalized equality against name, label, or slug
    for (const item of indexedBrands) {
      if (item.normName === norm || item.normLabel === norm || item.normSlug === norm) {
        return item.brand;
      }
    }

    // 2. Alias group match (e.g., "Emporio Armani" -> "Giorgio Armani" / slug "armani")
    for (const group of BRAND_ALIAS_GROUPS) {
      if (group.includes(norm)) {
        for (const alias of group) {
          for (const item of indexedBrands) {
            if (item.normName === alias || item.normLabel === alias || item.normSlug === alias) {
              return item.brand;
            }
          }
        }
      }
    }

    return null;
  };

  // Try matching explicit brand cell first (full value, without parens, and inside parens)
  if (cleanRaw) {
    const direct = findExactOrAlias(cleanRaw) || findExactOrAlias(baseDisplay);
    if (direct) {
      return {
        brand: direct,
        detectedName: direct.name,
        status: 'matched',
        problemMessage: null,
      };
    }

    // Check inside parentheses e.g. "Maison X (Armani)"
    const parenMatch = cleanRaw.match(/\(([^)]+)\)/);
    if (parenMatch?.[1]) {
      const parenHit = findExactOrAlias(parenMatch[1]);
      if (parenHit) {
        return {
          brand: parenHit,
          detectedName: parenHit.name,
          status: 'matched',
          problemMessage: null,
        };
      }
    }

    // Explicit brand was provided in CSV, and it does NOT exist in DB -> strictly block!
    const missingLabel = baseDisplay || cleanRaw;
    return {
      brand: null,
      detectedName: missingLabel,
      status: 'missing_in_db',
      problemMessage: `La marque « ${missingLabel} » n'existe pas encore dans votre catalogue. Créez-la en 1 clic ou associez-la à une marque existante.`,
    };
  }

  // No explicit brand column -> attempt strict detection from product name against DB brands & aliases
  const normProduct = ` ${normalizeBrandKey(productName)} `;
  const sortedByLength = [...indexedBrands].sort(
    (a, b) => Math.max(b.normName.length, b.normLabel.length) - Math.max(a.normName.length, a.normLabel.length)
  );

  for (const item of sortedByLength) {
    if (item.normName.length >= 3 && normProduct.includes(` ${item.normName} `)) {
      return {
        brand: item.brand,
        detectedName: item.brand.name,
        status: 'matched',
        problemMessage: null,
      };
    }
    if (item.normLabel.length >= 3 && normProduct.includes(` ${item.normLabel} `)) {
      return {
        brand: item.brand,
        detectedName: item.brand.name,
        status: 'matched',
        problemMessage: null,
      };
    }
  }

  // Check alias mentions inside product name (e.g. "YSL Libre Intense" -> Yves Saint Laurent)
  for (const group of BRAND_ALIAS_GROUPS) {
    const hitAlias = group.find((alias) => alias.length >= 3 && normProduct.includes(` ${alias} `));
    if (hitAlias) {
      for (const alias of group) {
        const dbMatch = findExactOrAlias(alias);
        if (dbMatch) {
          return {
            brand: dbMatch,
            detectedName: dbMatch.name,
            status: 'matched',
            problemMessage: null,
          };
        }
      }
    }
  }

  return {
    brand: null,
    detectedName: '',
    status: 'unknown',
    problemMessage: `Marque introuvable pour « ${productName} ». Sélectionnez une marque existante ou créez-en une.`,
  };
}

// Clean wrapper lines such as "--- catalogue.csv ---" injected when extracting text files from ZIP/folders
function stripWrapperMarkers(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/^---\s*[^\r\n]+\.(?:csv|txt|tsv)\s*---\s*\r?\n/gim, '')
    .trim();
}

function detectDelimiter(text: string): string {
  const sampleLines: string[] = [];
  let inQuotes = false;
  let current = '';

  for (let i = 0; i < text.length && sampleLines.length < 6; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (current.trim()) sampleLines.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim() && sampleLines.length < 6) sampleLines.push(current);

  const candidates = [',', ';', '\t', '|'];
  let bestDelim = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => {
      let count = 0;
      let q = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') {
          if (q && line[i + 1] === '"') i++;
          else q = !q;
        } else if (!q && line[i] === delim) {
          count++;
        }
      }
      return count;
    });

    const firstCount = counts[0] || 0;
    if (firstCount === 0) continue;

    // Prefer delimiters with consistent column counts across lines
    const matchingLines = counts.filter((c) => c === firstCount).length;
    const score = matchingLines * 100 + firstCount;
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }

  return bestDelim;
}

// Full RFC-4180 compliant CSV / TSV / Semicolon / Pipe parser
export function parseRfc4180Table(rawText: string): { rows: string[][]; delimiter: string } {
  const cleaned = stripWrapperMarkers(rawText);
  if (!cleaned) return { rows: [], delimiter: ',' };

  const delimiter = detectDelimiter(cleaned);
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"' && currentCell.trim() === '') {
        inQuotes = true;
        currentCell = '';
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && cleaned[i + 1] === '\n') i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return { rows, delimiter };
}

function classifyHeaderCell(header: string): ColumnRole | null {
  const h = stripAccents(header).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!h) return null;

  if (/^(id|num|numero|index|ref|sku)$/.test(h)) return 'id';
  if (/(tagline|accroche|slogan|sous titre|subtitle|catchphrase)/.test(h)) return 'tagline';
  if (/(description courte|resume|short description|summary)/.test(h)) return 'shortDescription';
  if (/(description|bio|presentation|texte complet)/.test(h)) return 'description';
  if (/(note.*tete|tete|top note|^top$)/.test(h)) return 'notesTop';
  if (/(note.*coeur|coeur|heart note|^heart$|middle note)/.test(h)) return 'notesHeart';
  if (/(note.*fond|fond|base note|^base$)/.test(h)) return 'notesBase';
  if (/(fichier.*photo|photo|image|img|visuel|file)/.test(h)) return 'photos';
  if (/(source|url|lien|link)/.test(h)) return 'source';
  if (/(marque|brand|maison|house)/.test(h)) return 'brand';
  if (/(genre|gender|sexe|cible)/.test(h)) return 'gender';
  if (/(famille|olfactive|family|univers|categorie|category)/.test(h)) return 'family';
  if (/(saison|season)/.test(h)) return 'season';
  if (/(ancien prix|prix barre|original price|compare price|old price|barre)/.test(h)) return 'originalPrice';
  if (/(prix|price|tarif|mad|dh)/.test(h)) return 'price';
  if (/(stock|quantite|qty|quantity|unites)/.test(h)) return 'stock';
  if (/(format|taille|contenance|size|volume|ml)/.test(h)) return 'size';
  if (/(nom du parfum|nom du produit|nom|name|parfum|produit|product|titre|title)/.test(h)) return 'name';

  return null;
}

function detectHeaderColumnMap(firstRow: string[]): {
  isHeader: boolean;
  map: Partial<Record<ColumnRole, number>>;
  mappedLabels: string[];
} {
  const map: Partial<Record<ColumnRole, number>> = {};
  const mappedLabels: string[] = [];
  let matches = 0;

  firstRow.forEach((cell, idx) => {
    const role = classifyHeaderCell(cell);
    if (role && map[role] === undefined) {
      map[role] = idx;
      mappedLabels.push(COLUMN_LABELS[role]);
      matches++;
    }
  });

  // Consider it a structured header if at least 2 known columns match AND name/brand/description is present
  const isHeader =
    matches >= 2 &&
    (map.name !== undefined || map.brand !== undefined || map.description !== undefined);

  return { isHeader, map, mappedLabels };
}

export function normalizeGenderValue(
  raw: string,
  fallback: 'men' | 'women' | 'unisex'
): 'men' | 'women' | 'unisex' {
  const lower = stripAccents(raw).trim();
  if (!lower) return fallback;
  if (/\b(unisex|unisexe|mixte|both|tous)\b/.test(lower)) return 'unisex';
  if (/\b(femme|feminin|feminine|women|woman|female|donna|elle|lady|girl)\b/.test(lower)) return 'women';
  if (/\b(homme|masculin|masculine|men|man|male|uomo|lui|pour homme)\b/.test(lower)) return 'men';
  return fallback;
}

export function normalizeSeasonValue(raw: string): string {
  const lower = stripAccents(raw).trim();
  if (!lower) return 'all';
  if (lower.includes('toute l') || lower.includes('toutes saisons') || lower === 'all') {
    return 'Printemps, Été, Automne, Hiver';
  }
  const seasons: string[] = [];
  if (lower.includes('printemps') || lower.includes('spring')) seasons.push('Printemps');
  if (lower.includes('ete') || lower.includes('summer')) seasons.push('Été');
  if (lower.includes('automne') || lower.includes('autumn') || lower.includes('fall')) seasons.push('Automne');
  if (lower.includes('hiver') || lower.includes('winter')) seasons.push('Hiver');

  if (seasons.length > 0) return seasons.join(', ');
  return raw.trim();
}

export function normalizeOlfactiveFamily(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Try exact accent-insensitive match against standard options first
  const norm = stripAccents(trimmed);
  const allOptions = OLFACTIVE_FAMILIES.flatMap((g) => g.options);
  const exact = allOptions.find((opt) => stripAccents(opt) === norm);
  if (exact) return exact;

  // Preserve the exact rich CSV family label cleanly (e.g. "Boisé Aromatique Gourmand")
  return trimmed;
}

// Split olfactive notes cleanly by comma/semicolon without breaking parenthetical lists
export function parseNotesCell(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const result: string[] = [];
  let current = '';
  let depth = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;

    if ((ch === ',' || ch === ';' || ch === '•') && depth === 0) {
      const part = current.trim();
      if (part) result.push(part);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

// Extract 1 or multiple photo filenames from strings like:
// "photo_3_2026-12-06_13-39-14.jpg ; photo_4_2026-12-06_13-39-14.jpg (2 photos : nouvelle et ancienne édition)"
export function extractPhotoFilenames(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  const matches = raw.match(/[A-Za-z0-9À-ÖØ-öø-ÿ._() -]+\.(?:jpe?g|png|webp|avif|gif)/gi);
  if (!matches) return [];
  return Array.from(
    new Set(
      matches
        .map((m) => m.trim().replace(/^[,;|\s]+/, '').trim())
        .filter((m) => m.length >= 5)
    )
  );
}

function buildShortSummary(tagline: string, longDesc: string): string {
  if (tagline.trim()) return tagline.trim();
  const clean = longDesc.trim();
  if (!clean) return '';
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] || clean;
  return firstSentence.length > 220 ? `${firstSentence.slice(0, 217).trim()}...` : firstSentence;
}

function extractSizeFromText(text: string): string | null {
  const m = text.match(/\b(\d{2,3})\s?ml\b/i);
  return m ? `${m[1]}ml` : null;
}

export function isLikelyStructuredCatalogCsv(rawText: string): boolean {
  const { rows } = parseRfc4180Table(rawText);
  if (rows.length < 2) return false;
  const { isHeader } = detectHeaderColumnMap(rows[0]);
  return isHeader;
}

export function parseSmartCatalogText(
  rawText: string,
  brands: SmartBrandOption[],
  defaults: SmartImportDefaults
): SmartCatalogParseResult {
  const { rows: tableRows } = parseRfc4180Table(rawText);
  if (tableRows.length === 0) {
    return { rows: [], isStructuredCsv: false, mappedColumns: [], totalPhotoRefs: 0 };
  }

  const headerInfo = detectHeaderColumnMap(tableRows[0]);
  const parsed: SmartParsedCatalogRow[] = [];
  let totalPhotoRefs = 0;

  if (headerInfo.isHeader) {
    const col = headerInfo.map;
    const dataRows = tableRows.slice(1);

    for (const row of dataRows) {
      const getCell = (role: ColumnRole): string => {
        const idx = col[role];
        if (idx === undefined || idx < 0 || idx >= row.length) return '';
        return (row[idx] || '').trim();
      };

      const rawName = getCell('name');
      if (!rawName) continue;

      const rawBrand = getCell('brand');
      const brandMatch = matchBrandAgainstDb(rawBrand, rawName, brands);

      const rawPrice = getCell('price');
      const parsedPrice = rawPrice ? parseFloat(rawPrice.replace(/[^0-9.,]/g, '').replace(',', '.')) : NaN;
      const rawOrigPrice = getCell('originalPrice');
      const parsedOrigPrice = rawOrigPrice
        ? parseFloat(rawOrigPrice.replace(/[^0-9.,]/g, '').replace(',', '.'))
        : NaN;
      const rawStock = getCell('stock');
      const parsedStock = rawStock ? parseInt(rawStock.replace(/[^0-9]/g, ''), 10) : NaN;

      const rawSize = getCell('size');
      const size = rawSize || extractSizeFromText(rawName) || defaults.size;

      const gender = normalizeGenderValue(getCell('gender') || rawName, defaults.gender);
      const subcategoryLabel = normalizeOlfactiveFamily(getCell('family'), defaults.family);
      const perfectSeason = normalizeSeasonValue(getCell('season'));

      const tagline = getCell('tagline');
      const longDescription = getCell('description');
      const shortDescription = getCell('shortDescription') || buildShortSummary(tagline, longDescription);

      const notes = {
        top: parseNotesCell(getCell('notesTop')),
        heart: parseNotesCell(getCell('notesHeart')),
        base: parseNotesCell(getCell('notesBase')),
      };

      const expectedPhotoNames = extractPhotoFilenames(getCell('photos'));
      totalPhotoRefs += expectedPhotoNames.length;

      parsed.push({
        name: rawName,
        matchedBrandSlug: brandMatch.brand?.slug || null,
        matchedBrandLabel: brandMatch.brand?.label || brandMatch.brand?.name || null,
        detectedBrandName: brandMatch.detectedName,
        brandStatus: brandMatch.status,
        brandProblemMessage: brandMatch.problemMessage,
        suggestedBrandDescription:
          brandMatch.status === 'missing_in_db' && brandMatch.detectedName
            ? `Maison de parfumerie ${brandMatch.detectedName}, disponible chez NAY Parfums Maroc.`
            : null,
        gender,
        price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : defaults.price,
        originalPrice:
          Number.isFinite(parsedOrigPrice) && parsedOrigPrice > 0
            ? parsedOrigPrice
            : defaults.originalPrice,
        stock: Number.isFinite(parsedStock) && parsedStock >= 0 ? parsedStock : defaults.stock,
        size,
        subcategoryLabel,
        perfectSeason,
        tagline,
        description: shortDescription,
        longDescription,
        notes,
        expectedPhotoNames,
      });
    }

    return {
      rows: parsed,
      isStructuredCsv: true,
      mappedColumns: headerInfo.mappedLabels,
      totalPhotoRefs,
    };
  }

  // Fallback for quick headerless format: "Nom | Prix | Genre | Stock | Format | Marque"
  for (const row of tableRows) {
    const rawName = (row[0] || '').trim();
    if (!rawName) continue;

    const rawPrice = row[1] || '';
    const parsedPrice = rawPrice ? parseFloat(rawPrice.replace(/[^0-9.,]/g, '').replace(',', '.')) : NaN;
    const gender = normalizeGenderValue(row[2] || rawName, defaults.gender);
    const rawStock = row[3] || '';
    const parsedStock = rawStock ? parseInt(rawStock.replace(/[^0-9]/g, ''), 10) : NaN;
    const size = (row[4] || '').trim() || extractSizeFromText(rawName) || defaults.size;
    const rawBrand = (row[5] || '').trim();

    const brandMatch = matchBrandAgainstDb(rawBrand, rawName, brands);

    parsed.push({
      name: rawName,
      matchedBrandSlug: brandMatch.brand?.slug || null,
      matchedBrandLabel: brandMatch.brand?.label || brandMatch.brand?.name || null,
      detectedBrandName: brandMatch.detectedName,
      brandStatus: brandMatch.status,
      brandProblemMessage: brandMatch.problemMessage,
      suggestedBrandDescription:
        brandMatch.status === 'missing_in_db' && brandMatch.detectedName
          ? `Maison de parfumerie ${brandMatch.detectedName}, disponible chez NAY Parfums Maroc.`
          : null,
      gender,
      price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : defaults.price,
      originalPrice: defaults.originalPrice,
      stock: Number.isFinite(parsedStock) && parsedStock >= 0 ? parsedStock : defaults.stock,
      size,
      subcategoryLabel: defaults.family,
      perfectSeason: 'all',
      tagline: '',
      description: '',
      longDescription: '',
      notes: { top: [], heart: [], base: [] },
      expectedPhotoNames: [],
    });
  }

  return {
    rows: parsed,
    isStructuredCsv: false,
    mappedColumns: ['Nom', 'Prix', 'Genre', 'Stock', 'Format', 'Marque'],
    totalPhotoRefs: 0,
  };
}
