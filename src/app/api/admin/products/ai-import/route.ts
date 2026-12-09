import { NextResponse } from 'next/server';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';
import prisma from '@/lib/prisma';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';
import { OLFACTIVE_FAMILIES } from '@/lib/olfactiveFamilies';
import {
  isLikelyStructuredCatalogCsv,
  matchBrandAgainstDb,
  parseSmartCatalogText,
} from '@/lib/admin/smartCatalogParser';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface IncomingFileDescriptor {
  fileId: string;
  relativePath: string;
  fileName: string;
  folderName: string;
  previewBase64?: string; // Optional small JPEG data URL for Gemini Vision
}

interface AiMappedImage {
  fileId: string;
  role: 'flacon' | 'duo' | 'packaging' | 'detail';
}

export interface AiParsedProduct {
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
  images: AiMappedImage[];
  expectedPhotoNames?: string[];
}

const ROLE_ORDER: Record<string, number> = {
  flacon: 0,
  duo: 1,
  packaging: 2,
  detail: 3,
};

function classifyImageRoleFromName(fileName: string): 'flacon' | 'duo' | 'packaging' | 'detail' {
  const lower = fileName.toLowerCase();
  const hasBox = /\b(box|boite|boîte|pack|packaging|emballage|carton|etui|étui|coffret)\b/.test(lower);
  const hasBottle = /\b(flacon|bottle|parfum|perfume|bouteille|duo|both|ensemble|full|combo|set|avec)\b/.test(lower);
  if (hasBox && hasBottle) return 'duo';
  if (hasBox) return 'packaging';
  if (hasBottle) return 'flacon';
  return 'flacon';
}

function cleanProductStem(raw: string): string {
  return raw
    .replace(/\.(jpe?g|png|webp|avif|gif)$/i, '')
    .replace(/[-_\s]+(box|boite|boîte|pack|packaging|emballage|flacon|bottle|duo|both|ensemble|combo|main|front|back|side|detail|img|photo|pic|\d{1,2})$/gi, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function deterministicFallbackAnalysis(
  files: IncomingFileDescriptor[],
  instructionsText: string,
  brands: Array<{ slug: string; name: string; label: string }>,
  defaults: {
    price: number;
    originalPrice: number | null;
    stock: number;
    size: string;
    gender: 'men' | 'women' | 'unisex';
    family: string;
  }
): AiParsedProduct[] {
  const groups = new Map<string, { displayName: string; files: IncomingFileDescriptor[] }>();

  for (const f of files) {
    const keySource =
      f.folderName && f.folderName.trim() && !/^(images|photos|img|pics|root|archive|zip)$/i.test(f.folderName.trim())
        ? f.folderName.trim()
        : cleanProductStem(f.fileName);
    const key = keySource.toLowerCase() || f.fileId;
    if (!groups.has(key)) {
      groups.set(key, { displayName: keySource || f.fileName, files: [] });
    }
    groups.get(key)!.files.push(f);
  }

  // If no files were sent, parse text lines instead
  if (groups.size === 0 && instructionsText.trim()) {
    const lines = instructionsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    lines.forEach((line, idx) => {
      const namePart = line.split(/[|;,\t]/)[0]?.trim();
      if (namePart) {
        groups.set(`text-${idx}`, { displayName: namePart, files: [] });
      }
    });
  }

  const sortedBrands = [...brands].sort((a, b) => b.name.length - a.name.length);
  const results: AiParsedProduct[] = [];

  for (const [, group] of groups) {
    let name = group.displayName.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
    let size = defaults.size;
    const sizeMatch = name.match(/\b(\d{2,3})\s?ml\b/i);
    if (sizeMatch) {
      size = `${sizeMatch[1]}ml`;
      name = name.replace(sizeMatch[0], '').replace(/\s+/g, ' ').trim();
    }

    const lower = name.toLowerCase();
    let matched: { slug: string; name: string; label: string } | null = null;
    for (const b of sortedBrands) {
      const n = b.name.toLowerCase();
      const l = b.label.toLowerCase();
      if ((n.length >= 3 && lower.includes(n)) || (l.length >= 3 && lower.includes(l))) {
        matched = b;
        break;
      }
    }

    let gender: 'men' | 'women' | 'unisex' = defaults.gender;
    if (/\b(homme|pour homme|men|man)\b/i.test(lower)) gender = 'men';
    else if (/\b(femme|pour femme|women|woman)\b/i.test(lower)) gender = 'women';

    const orderedImages: AiMappedImage[] = group.files
      .map((f) => ({ fileId: f.fileId, role: classifyImageRoleFromName(f.fileName) }))
      .sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9));

    // Deduplicate roles cleanly if multiple default to flacon
    if (orderedImages.length >= 3 && orderedImages.every((img) => img.role === 'flacon')) {
      orderedImages[1].role = 'duo';
      orderedImages[2].role = 'packaging';
    } else if (orderedImages.length === 2 && orderedImages.every((img) => img.role === 'flacon')) {
      orderedImages[1].role = 'packaging';
    }

    results.push({
      name,
      matchedBrandSlug: matched ? matched.slug : null,
      matchedBrandLabel: matched ? matched.label || matched.name : null,
      detectedBrandName: matched ? matched.name : name.split(' ')[0] || '',
      brandStatus: matched ? 'matched' : 'missing_in_db',
      brandProblemMessage: matched
        ? null
        : `Marque introuvable dans votre base pour « ${name} ». Créez la marque ou associez une marque existante.`,
      suggestedBrandDescription: matched
        ? null
        : `Maison de parfumerie de luxe disponible chez NAY Parfums Maroc.`,
      gender,
      price: defaults.price,
      originalPrice: defaults.originalPrice,
      stock: defaults.stock,
      size,
      subcategoryLabel: defaults.family,
      perfectSeason: 'all',
      tagline: `${name} — Haute Parfumerie (${size}).`,
      description: `Découvrez ${name} disponible chez Maison NAY Parfums.`,
      longDescription: `${name} (${size}) disponible chez Maison NAY Parfums avec livraison express partout au Maroc.`,
      notes: { top: [], heart: [], base: [] },
      images: orderedImages,
    });
  }

  return results;
}

export async function POST(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'products.create');
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const sectionType = String(body?.sectionType || 'master-copier');
    const instructionsText = String(body?.instructionsText || '').trim();
    const files: IncomingFileDescriptor[] = Array.isArray(body?.files) ? body.files : [];
    const defaults = {
      price: Number(body?.defaults?.price) || 350,
      originalPrice:
        body?.defaults?.originalPrice !== undefined &&
        body?.defaults?.originalPrice !== null &&
        body?.defaults?.originalPrice !== ''
          ? Number(body.defaults.originalPrice)
          : null,
      stock: Number(body?.defaults?.stock) || 10,
      size: String(body?.defaults?.size || '100ml'),
      gender: (body?.defaults?.gender === 'men' ||
      body?.defaults?.gender === 'women' ||
      body?.defaults?.gender === 'unisex'
        ? body.defaults.gender
        : 'unisex') as 'men' | 'women' | 'unisex',
      family: String(body?.defaults?.family || 'Boisé Aromatique'),
    };

    if (files.length === 0 && !instructionsText) {
      return NextResponse.json(
        { error: 'Ajoutez un dossier/ZIP de photos ou collez les informations des parfums.' },
        { status: 400 }
      );
    }

    const brands = await prisma.brand.findMany({
      select: { slug: true, name: true, label: true },
      orderBy: { name: 'asc' },
    });

    const brandBySlug = new Map(brands.map((b) => [b.slug.toLowerCase(), b]));
    const allFamilies = OLFACTIVE_FAMILIES.flatMap((g) => g.options);

    // FAST-PATH HYBRID ENGINE: If instructionsText contains a structured CSV (e.g. 44+ perfumes with full notes/descriptions & photo filenames),
    // parse 100% deterministically with RFC-4180 accuracy and link all uploaded photos by filename without losing a single row!
    if (instructionsText && isLikelyStructuredCatalogCsv(instructionsText)) {
      const csvParsed = parseSmartCatalogText(instructionsText, brands, defaults);
      if (csvParsed.rows.length > 0) {
        const filesByLowerName = new Map<string, IncomingFileDescriptor[]>();
        for (const f of files) {
          const base = (f.fileName || f.relativePath.split('/').pop() || '').trim().toLowerCase();
          if (!base) continue;
          if (!filesByLowerName.has(base)) filesByLowerName.set(base, []);
          filesByLowerName.get(base)!.push(f);
        }

        const hybridProducts: AiParsedProduct[] = csvParsed.rows.map((row) => {
          const matchedImages: AiMappedImage[] = [];
          const seenFileIds = new Set<string>();

          row.expectedPhotoNames.forEach((photoName, idx) => {
            const key = photoName.trim().toLowerCase();
            const hits = filesByLowerName.get(key) || [];
            for (const hit of hits) {
              if (seenFileIds.has(hit.fileId)) continue;
              seenFileIds.add(hit.fileId);
              const detectedRole = classifyImageRoleFromName(hit.fileName);
              const role: 'flacon' | 'duo' | 'packaging' | 'detail' =
                idx === 0
                  ? 'flacon'
                  : detectedRole !== 'flacon'
                  ? detectedRole
                  : idx === 1
                  ? 'duo'
                  : idx === 2
                  ? 'packaging'
                  : 'detail';
              matchedImages.push({ fileId: hit.fileId, role });
            }
          });

          matchedImages.sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9));

          return {
            name: row.name,
            matchedBrandSlug: row.matchedBrandSlug,
            matchedBrandLabel: row.matchedBrandLabel,
            detectedBrandName: row.detectedBrandName,
            brandStatus: row.brandStatus,
            brandProblemMessage: row.brandProblemMessage,
            suggestedBrandDescription: row.suggestedBrandDescription,
            gender: row.gender,
            price: row.price,
            originalPrice: row.originalPrice,
            stock: row.stock,
            size: row.size,
            subcategoryLabel: row.subcategoryLabel,
            perfectSeason: row.perfectSeason,
            tagline: row.tagline,
            description: row.description,
            longDescription: row.longDescription,
            notes: row.notes,
            images: matchedImages,
            expectedPhotoNames: row.expectedPhotoNames,
          };
        });

        return NextResponse.json({
          success: true,
          source: 'AI_CSV_HYBRID',
          mappedColumns: csvParsed.mappedColumns,
          products: hybridProducts,
        });
      }
    }

    const rawKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
    const cleanedKey = rawKey ? rawKey.replace(/['"]/g, '').trim() : '';

    if (!cleanedKey || cleanedKey.length <= 10) {
      const fallback = deterministicFallbackAnalysis(files, instructionsText, brands, defaults);
      return NextResponse.json({
        success: true,
        source: 'FALLBACK_PARSER',
        warning: 'Clé IA Gemini non configurée — analyse locale intelligente appliquée.',
        products: fallback,
      });
    }

    const google = createGoogleGenerativeAI({ apiKey: cleanedKey });
    const VISION_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash'];

    const systemPrompt = `Tu es l'Assistant IA Expert Catalogue & Haute Parfumerie de "Maison NAY Parfums" (Maroc).
Ta mission est d'analyser un lot de fichiers/photos (issus d'un dossier ou d'un ZIP) ET les informations textuelles fournies par l'administrateur pour créer des fiches produits parfaitement structurées.

RÈGLES ABSOLUES ET STRICTES :
1. REGROUPEMENT MULTI-PHOTOS :
   - Un même parfum peut avoir 1, 2, 3 ou 4+ photos (souvent : photo du flacon seul, photo du packaging/boîte, photo du flacon + packaging ensemble).
   - Regroupe TOUTES les photos appartenant au même parfum dans un SEUL objet produit (utilise le nom du sous-dossier, le nom des fichiers, les infos textuelles ET l'inspection visuelle des images jointes).
   - Classe et ORDONNE toujours les photos de chaque parfum dans cet ordre précis :
     1) role: "flacon" (le flacon de parfum principal, en premier !)
     2) role: "duo" (flacon + boîte / packaging ensemble, en deuxième !)
     3) role: "packaging" (boîte / packaging seul, en troisième !)
     4) role: "detail" (autre angle / détail)
   - Chaque fileId d'image fourni doit être assigné au bon parfum (ne perds aucune photo).

2. VÉRIFICATION STRICTE DES MARQUES (CRITIQUE) :
   - Voici la liste EXACTE des marques existantes en base de données (EXISTING_BRANDS) :
     ${JSON.stringify(brands)}
   - Pour chaque parfum, identifie sa vraie maison/marque (ex: Dior, Yves Saint Laurent, Lattafa, Xerjoff, Initio, Parfums de Marly, Giorgio Armani, Creed, etc.).
   - Si cette marque existe dans EXISTING_BRANDS (même sous une abréviation comme YSL -> yves-saint-laurent, JPG -> jean-paul-gaultier, MFK -> maison-francis-kurkdjian), renvoie :
     "matchedBrandSlug": "<slug exact de EXISTING_BRANDS>",
     "brandStatus": "matched",
     "detectedBrandName": "<Nom officiel de la marque>",
     "brandProblemMessage": null
   - Si la marque N'EXISTE PAS dans EXISTING_BRANDS :
     NE CHOISIS JAMAIS une autre marque au hasard ! Renvoie OBLIGATOIREMENT :
     "matchedBrandSlug": null,
     "brandStatus": "missing_in_db",
     "detectedBrandName": "<Nom exact de la marque manquante, ex: Initio Parfums Privés>",
     "brandProblemMessage": "La marque « <Nom> » n'existe pas dans votre base de marques. Créez-la en 1 clic ou associez une marque existante avant d'ajouter ce parfum.",
     "suggestedBrandDescription": "<Description luxe en français de 1 à 2 phrases sur cette maison de parfumerie>"
   - Si aucune marque ne peut être devinée :
     "matchedBrandSlug": null, "brandStatus": "unknown", "detectedBrandName": "", "brandProblemMessage": "Impossible d'identifier la marque de ce parfum. Sélectionnez ou créez la marque manuellement."

3. PLACEMENT PARFAIT DES INFORMATIONS :
   - Extrais fidèlement chaque information fournie par l'utilisateur (prix, ancien prix, stock, contenance/taille, genre, notes de tête/cœur/fond, famille olfactive, descriptions) et mets-la exactement au bon endroit.
   - Pour les informations non précisées par l'utilisateur :
     * price / originalPrice / stock / size : utilise les valeurs par défaut fournies (${JSON.stringify(defaults)}).
     * subcategoryLabel : choisis la famille la plus précise dans cette liste : ${JSON.stringify(allFamilies)} (ou "${defaults.family}").
     * perfectSeason : "all", "spring", "summer", "autumn", ou "winter".
     * notes : remplis les vraies notes olfactives connues du parfum ({ "top": [...], "heart": [...], "base": [...] }) en français si c'est un parfum connu !
     * tagline, description, longDescription : rédige un texte français luxe, professionnel, fluide et naturel adapté au rayon "${sectionType}".

4. FORMAT DE RÉPONSE :
   Réponds UNIQUEMENT avec un objet JSON STRICT valide (aucun texte avant/après, aucun bloc markdown \`\`\`json) :
   {
     "products": [
       {
         "name": "Nom complet propre du parfum",
         "matchedBrandSlug": "slug-ou-null",
         "detectedBrandName": "Nom de la marque",
         "brandStatus": "matched | missing_in_db | unknown",
         "brandProblemMessage": "string ou null",
         "suggestedBrandDescription": "string ou null",
         "gender": "men | women | unisex",
         "price": 350,
         "originalPrice": 500,
         "stock": 10,
         "size": "100ml",
         "subcategoryLabel": "Boisé Épicé",
         "perfectSeason": "all",
         "tagline": "...",
         "description": "...",
         "longDescription": "...",
         "notes": { "top": ["..."], "heart": ["..."], "base": ["..."] },
         "images": [
           { "fileId": "f-0", "role": "flacon" },
           { "fileId": "f-1", "role": "duo" },
           { "fileId": "f-2", "role": "packaging" }
         ]
       }
     ]
   }`;

    const fileManifest = files.map((f) => ({
      fileId: f.fileId,
      relativePath: f.relativePath,
      folderName: f.folderName,
      fileName: f.fileName,
    }));

    // Build multimodal message parts (text manifest + up to 24 compact vision previews!)
    const contentParts: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; image: string }
    > = [
      {
        type: 'text',
        text: `RAYON CIBLE : ${sectionType}
VALEURS PAR DÉFAUT : ${JSON.stringify(defaults)}

FICHIERS IMAGES FOURNIS (${files.length}) :
${JSON.stringify(fileManifest, null, 2)}

INFORMATIONS FOURNIES PAR L'ADMIN (texte libre / notes / prix / listes) :
${instructionsText || '(Aucune note textuelle supplémentaire — analyse les noms de dossiers, fichiers et les visuels joints)'}`,
      },
    ];

    // Attach up to 24 small preview images for Gemini Vision so it can tell bottle vs duo vs packaging & read bottle labels!
    const visionFiles = files.filter((f) => f.previewBase64).slice(0, 24);
    for (const vf of visionFiles) {
      contentParts.push({
        type: 'text',
        text: `[Aperçu visuel pour fileId="${vf.fileId}" | chemin="${vf.relativePath}"]`,
      });
      contentParts.push({
        type: 'image',
        image: vf.previewBase64!,
      });
    }

    try {
      let text = '';
      let lastErr: any = null;
      for (const candidateModel of VISION_MODELS) {
        try {
          const res = await generateText({
            model: google(candidateModel) as any,
            system: systemPrompt,
            messages: [
              {
                role: 'user',
                content: contentParts,
              },
            ],
            temperature: 0.2,
            abortSignal: AbortSignal.timeout(50_000),
          });
          text = res.text;
          lastErr = null;
          break;
        } catch (err: any) {
          console.warn(`[ai-import] Model ${candidateModel} failed, trying fallback:`, err?.message);
          lastErr = err;
        }
      }
      if (lastErr || !text) {
        throw lastErr || new Error('Aucun modèle Gemini Vision disponible.');
      }

      const cleanText = text
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleanText);
      const rawProducts: any[] = Array.isArray(parsed?.products) ? parsed.products : [];

      const validFileIds = new Set(files.map((f) => f.fileId));

      // Server-side strict verification of brands & image ordering
      const verifiedProducts: AiParsedProduct[] = rawProducts.map((item) => {
        const candidateSlug =
          typeof item.matchedBrandSlug === 'string' && item.matchedBrandSlug.trim()
            ? item.matchedBrandSlug.trim().toLowerCase()
            : null;
        let resolvedBrand = candidateSlug ? brandBySlug.get(candidateSlug) || null : null;

        // Secondary smart alias/accent/parenthetical check against DB
        if (!resolvedBrand) {
          const smartMatch = matchBrandAgainstDb(
            String(item.detectedBrandName || ''),
            String(item.name || ''),
            brands
          );
          if (smartMatch.brand) {
            resolvedBrand = smartMatch.brand as { slug: string; name: string; label: string };
          }
        }

        const brandStatus: 'matched' | 'missing_in_db' | 'unknown' = resolvedBrand
          ? 'matched'
          : item.detectedBrandName && String(item.detectedBrandName).trim()
          ? 'missing_in_db'
          : 'unknown';

        const detectedBrandName = resolvedBrand
          ? resolvedBrand.label || resolvedBrand.name
          : String(item.detectedBrandName || '').trim();

        const rawImages: AiMappedImage[] = Array.isArray(item.images)
          ? item.images
              .filter((img: any) => img && validFileIds.has(String(img.fileId)))
              .map((img: any) => ({
                fileId: String(img.fileId),
                role:
                  img.role === 'flacon' ||
                  img.role === 'duo' ||
                  img.role === 'packaging' ||
                  img.role === 'detail'
                    ? img.role
                    : 'detail',
              }))
          : [];

        rawImages.sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9));

        const notesObj = {
          top: Array.isArray(item.notes?.top) ? item.notes.top.map(String).filter(Boolean) : [],
          heart: Array.isArray(item.notes?.heart) ? item.notes.heart.map(String).filter(Boolean) : [],
          base: Array.isArray(item.notes?.base) ? item.notes.base.map(String).filter(Boolean) : [],
        };

        return {
          name: String(item.name || 'Nouveau Parfum').trim(),
          matchedBrandSlug: resolvedBrand ? resolvedBrand.slug : null,
          matchedBrandLabel: resolvedBrand ? resolvedBrand.label || resolvedBrand.name : null,
          detectedBrandName,
          brandStatus,
          brandProblemMessage:
            brandStatus === 'matched'
              ? null
              : String(
                  item.brandProblemMessage ||
                    (detectedBrandName
                      ? `La marque « ${detectedBrandName} » n'existe pas dans votre base de marques. Créez-la en 1 clic ou associez une marque existante.`
                      : `Marque introuvable pour « ${item.name || 'ce parfum'} ». Veuillez sélectionner ou créer la marque.`)
                ),
          suggestedBrandDescription:
            brandStatus === 'missing_in_db'
              ? String(
                  item.suggestedBrandDescription ||
                    `Maison de parfumerie ${detectedBrandName}, fragrances sélectionnées par NAY Parfums Maroc.`
                )
              : null,
          gender:
            item.gender === 'men' || item.gender === 'women' || item.gender === 'unisex'
              ? item.gender
              : defaults.gender,
          price: Number(item.price) > 0 ? Number(item.price) : defaults.price,
          originalPrice:
            item.originalPrice !== undefined &&
            item.originalPrice !== null &&
            Number(item.originalPrice) > 0
              ? Number(item.originalPrice)
              : defaults.originalPrice,
          stock:
            item.stock !== undefined && item.stock !== null && !isNaN(Number(item.stock))
              ? Math.max(0, parseInt(String(item.stock), 10))
              : defaults.stock,
          size: String(item.size || defaults.size).trim() || defaults.size,
          subcategoryLabel: String(item.subcategoryLabel || defaults.family).trim() || defaults.family,
          perfectSeason: String(item.perfectSeason || 'all'),
          tagline: String(item.tagline || '').trim(),
          description: String(item.description || '').trim(),
          longDescription: String(item.longDescription || '').trim(),
          notes: notesObj,
          images: rawImages,
        };
      });

      return NextResponse.json({
        success: true,
        source: 'AI_GEMINI_VISION',
        products: verifiedProducts,
      });
    } catch (aiErr: any) {
      console.error('[ai-import] Gemini error, using deterministic fallback:', aiErr);
      const fallback = deterministicFallbackAnalysis(files, instructionsText, brands, defaults);
      return NextResponse.json({
        success: true,
        source: 'FALLBACK_PARSER',
        warning:
          'Analyse IA temporairement indisponible — regroupement intelligent et contrôle strict des marques appliqués localement.',
        products: fallback,
      });
    }
  } catch (error: any) {
    console.error('[ai-import] Fatal error:', error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors de l'analyse IA du lot." },
      { status: 500 }
    );
  }
}
