import { NextResponse } from 'next/server';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';
import { requirePermission } from '@/lib/auth/rbac/serverGuard';
import { stripAccents } from '@/lib/admin/smartCatalogParser';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface ProductTarget {
  rowId: string;
  name: string;
  brand: string;
  gender?: string;
  size?: string;
  expectedPhotoNames?: string[];
}

interface IncomingPhoto {
  fileId: string;
  fileName: string;
  relativePath: string;
  folderName: string;
  previewBase64?: string;
}

export interface PhotoMatchDecision {
  fileId: string;
  status: 'matched' | 'ambiguous' | 'unmatched';
  matchedRowId: string | null;
  role: 'flacon' | 'duo' | 'packaging' | 'detail';
  confidence: number;
  observedLabel: string;
  reason: string;
  candidateRowIds: string[];
  matchMethod: 'exact_filename' | 'ai_vision' | 'fallback';
}

function classifyRoleFromName(fileName: string): 'flacon' | 'duo' | 'packaging' | 'detail' {
  const lower = fileName.toLowerCase();
  const hasBox = /\b(box|boite|boîte|pack|packaging|emballage|carton|etui|étui|coffret)\b/.test(lower);
  const hasBottle = /\b(flacon|bottle|parfum|perfume|bouteille|duo|both|ensemble|full|combo|set|avec)\b/.test(lower);
  if (hasBox && hasBottle) return 'duo';
  if (hasBox) return 'packaging';
  if (hasBottle) return 'flacon';
  return 'flacon';
}

function normalizeTokenText(s: string): string {
  return stripAccents(s)
    .replace(/\.(jpe?g|png|webp|avif|gif)$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tryExactFilenameMatch(
  photo: IncomingPhoto,
  products: ProductTarget[]
): PhotoMatchDecision | null {
  const baseLower = photo.fileName.trim().toLowerCase();
  if (!baseLower) return null;

  for (const prod of products) {
    const expected = prod.expectedPhotoNames || [];
    const hitIdx = expected.findIndex((fn) => fn.trim().toLowerCase() === baseLower);
    if (hitIdx !== -1) {
      const nameRole = classifyRoleFromName(photo.fileName);
      const role: 'flacon' | 'duo' | 'packaging' | 'detail' =
        hitIdx === 0
          ? 'flacon'
          : nameRole !== 'flacon'
          ? nameRole
          : hitIdx === 1
          ? 'duo'
          : hitIdx === 2
          ? 'packaging'
          : 'detail';

      return {
        fileId: photo.fileId,
        status: 'matched',
        matchedRowId: prod.rowId,
        role,
        confidence: 100,
        observedLabel: prod.name,
        reason: `Correspondance exacte avec le fichier CSV « ${photo.fileName} ».`,
        candidateRowIds: [prod.rowId],
        matchMethod: 'exact_filename',
      };
    }
  }
  return null;
}

function strictFallbackTextMatch(
  photo: IncomingPhoto,
  products: ProductTarget[]
): PhotoMatchDecision {
  const stem = normalizeTokenText(`${photo.folderName} ${photo.fileName}`);
  const tokens = stem.split(' ').filter((t) => t.length >= 3 && !/^(photo|img|pic|image|jpg|png|202\d)$/.test(t));

  if (tokens.length < 2) {
    return {
      fileId: photo.fileId,
      status: 'unmatched',
      matchedRowId: null,
      role: 'flacon',
      confidence: 0,
      observedLabel: photo.fileName,
      reason:
        "Nom de fichier générique et analyse visuelle IA indisponible — assignez cette photo manuellement pour éviter toute erreur.",
      candidateRowIds: [],
      matchMethod: 'fallback',
    };
  }

  let bestProd: ProductTarget | null = null;
  let bestScore = 0;
  let secondScore = 0;
  const candidates: Array<{ rowId: string; score: number }> = [];

  for (const prod of products) {
    const prodNorm = normalizeTokenText(`${prod.brand} ${prod.name}`);
    const prodTokens = prodNorm.split(' ').filter((t) => t.length >= 3);
    if (prodTokens.length === 0) continue;

    const hits = tokens.filter((t) => prodTokens.includes(t)).length;
    const score = Math.round((hits / Math.max(tokens.length, 2)) * 100);
    if (score >= 50) {
      candidates.push({ rowId: prod.rowId, score });
    }
    if (score > bestScore) {
      secondScore = bestScore;
      bestScore = score;
      bestProd = prod;
    } else if (score > secondScore) {
      secondScore = score;
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  if (bestProd && bestScore >= 85 && bestScore - secondScore >= 20) {
    return {
      fileId: photo.fileId,
      status: 'matched',
      matchedRowId: bestProd.rowId,
      role: classifyRoleFromName(photo.fileName),
      confidence: bestScore,
      observedLabel: bestProd.name,
      reason: `Correspondance forte par nom de dossier/fichier (${bestScore}%).`,
      candidateRowIds: [bestProd.rowId],
      matchMethod: 'fallback',
    };
  }

  if (candidates.length > 0) {
    return {
      fileId: photo.fileId,
      status: 'ambiguous',
      matchedRowId: null,
      role: classifyRoleFromName(photo.fileName),
      confidence: bestScore,
      observedLabel: photo.fileName,
      reason:
        "Plusieurs parfums proches ou correspondance incertaine — vérifiez et assignez manuellement.",
      candidateRowIds: candidates.slice(0, 3).map((c) => c.rowId),
      matchMethod: 'fallback',
    };
  }

  return {
    fileId: photo.fileId,
    status: 'unmatched',
    matchedRowId: null,
    role: 'flacon',
    confidence: 0,
    observedLabel: photo.fileName,
    reason: "Aucun parfum de la liste ne correspond à cette photo.",
    candidateRowIds: [],
    matchMethod: 'fallback',
  };
}

export async function POST(request: Request) {
  try {
    const { errorResponse } = await requirePermission(request, 'products.create');
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const products: ProductTarget[] = Array.isArray(body?.products) ? body.products : [];
    const photos: IncomingPhoto[] = Array.isArray(body?.photos) ? body.photos : [];

    if (products.length === 0) {
      return NextResponse.json(
        { error: 'Ajoutez d’abord la liste des parfums avant d’associer les photos.' },
        { status: 400 }
      );
    }

    if (photos.length === 0) {
      return NextResponse.json(
        { error: 'Aucune photo reçue pour le matching visuel.' },
        { status: 400 }
      );
    }

    const validRowIds = new Set(products.map((p) => p.rowId));
    const decisions: PhotoMatchDecision[] = [];
    const remainingForVision: IncomingPhoto[] = [];

    // Step 1: 100% deterministic exact filename matches first (zero chance of AI error)
    for (const photo of photos) {
      const exact = tryExactFilenameMatch(photo, products);
      if (exact) {
        decisions.push(exact);
      } else {
        remainingForVision.push(photo);
      }
    }

    if (remainingForVision.length === 0) {
      return NextResponse.json({
        success: true,
        source: 'EXACT_FILENAME',
        decisions,
      });
    }

    const rawKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
    const cleanedKey = rawKey ? rawKey.replace(/['"]/g, '').trim() : '';

    if (!cleanedKey || cleanedKey.length <= 10) {
      for (const photo of remainingForVision) {
        decisions.push(strictFallbackTextMatch(photo, products));
      }
      return NextResponse.json({
        success: true,
        source: 'FALLBACK_MATCHER',
        warning:
          'Clé Gemini Vision non configurée — seule la correspondance stricte par nom de fichier a été appliquée.',
        decisions,
      });
    }

    const google = createGoogleGenerativeAI({ apiKey: cleanedKey });
    // gemini-3.5-flash-lite is 8-20x faster than gemini-3.5-flash while reading bottles & boxes accurately!
    const VISION_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash'];

    // Ultra-compact catalog lines (4x fewer input tokens = much faster Vision latency on 100+ products!)
    const compactCatalogText = products
      .map((p) => `${p.rowId} | ${p.name} | ${p.brand || '-'}`)
      .join('\n');

    const systemPrompt = `Tu es l'Expert Vision Haute Parfumerie de "Maison NAY Parfums".
Ta mission : identifier visuellement CHAQUE photo de parfum fournie — QU'IL S'AGISSE D'UN FLACON SEUL, D'UN DUO FLACON + BOÎTE, OU D'UN PACKAGING / BOÎTE SEULE — et l'associer au BON parfum dans le CATALOGUE FOURNI, avec ZÉRO ERREUR.

RÈGLES ABSOLUES (MULTI-PHOTOS FLACON + PACKAGING · TOLÉRANCE ZÉRO) :
1. RECONNAISSANCE DES FLACONS **ET** DES PACKAGINGS / BOÎTES (TRÈS IMPORTANT) :
   - Chaque parfum peut avoir PLUSIEURS photos dans ce lot (ex: 1 photo du flacon seul, 1 photo du flacon + boîte ensemble, 1 photo de la boîte / du packaging seul).
   - NE SKIPPE ET N'IGNORE JAMAIS une photo de boîte / emballage / packaging ! Lis le texte imprimé, embossé ou gravé sur la boîte (marque, nom du parfum, concentration : Eau de Parfum, EDP Intense, Parfum, Extrait, Elixir, Absolu, Platine, Extreme, Black, Gold, Pura, X, etc.), ainsi que la couleur, le motif, le ruban ou la texture du coffret.
   - Si tu reconnais clairement le parfum sur une boîte/packaging seul : associe-le au MÊME matchedRowId que son flacon avec "role": "packaging" !
   - Si tu vois le flacon ET sa boîte ensemble : associe-le avec "role": "duo" !
   - Si tu vois le flacon seul : associe-le avec "role": "flacon" !
   - Distingue très soigneusement les flankers proches :
     * Burberry Goddess vs Burberry Goddess Intense
     * Nishane Hacivat vs Nishane Hacivat X
     * Xerjoff Erba Pura vs Xerjoff Erba Gold
     * Tom Ford Lost Cherry vs Cherry Smoke vs Electric Cherry
     * Tom Ford Vanilla Sex vs Vanille Fatale
     * YSL Libre Intense vs Libre L'Absolu Platine vs Libre Berry Crush
     * Givenchy L'Interdit Intense vs L'Interdit Absolu
2. NE DEVINE JAMAIS AU HASARD :
   - Si tu es SÛR à >= 85% que la photo (flacon, duo OU boîte/packaging) correspond exactement à un parfum du catalogue :
     "status": "matched", "matchedRowId": "<rowId exact>", "confidence": 85..100
   - Si le visuel est flou, coupé, ou peut correspondre à 2 flankers proches sans certitude absolue :
     "status": "ambiguous", "matchedRowId": null, "confidence": 40..79, "candidateRowIds": ["rowId1", "rowId2"], "reason": "Explication précise en français du doute."
   - Si la photo montre un parfum QUI N'EST PAS dans la liste du catalogue (ou n'est pas un parfum) :
     "status": "unmatched", "matchedRowId": null, "confidence": 0..50, "candidateRowIds": [], "reason": "Parfum identifié sur l'image (<Nom lu>) mais absent de votre liste de produits."
3. RÔLE DE CHAQUE PHOTO :
   - "flacon" : le flacon de parfum seul (photo principale catalogue)
   - "duo" : le flacon ET sa boîte / packaging ensemble sur la même photo
   - "packaging" : la boîte / l'emballage / le carton seul
   - "detail" : gros plan, dos de boîte, code-barres ou autre angle
4. UN MÊME PARFUM DOIT RECEVOIR TOUTES SES PHOTOS (flacon + duo + packaging) avec le même matchedRowId !
5. FORMAT DE RÉPONSE :
   Réponds UNIQUEMENT avec un objet JSON STRICT valide (aucun texte avant/après, aucun markdown \`\`\`json) :
   {
     "decisions": [
       {
         "fileId": "id exact fourni",
         "status": "matched | ambiguous | unmatched",
         "matchedRowId": "rowId exact ou null",
         "role": "flacon | duo | packaging | detail",
         "confidence": 96,
         "observedLabel": "Ce que tu as lu/reconnu sur le flacon ou la boîte",
         "reason": "Brève justification claire en français",
         "candidateRowIds": ["rowId1"]
       }
     ]
   }`;

    const contentParts: Array<{ type: 'text'; text: string } | { type: 'image'; image: string }> = [
      {
        type: 'text',
        text: `CATALOGUE CIBLE (${products.length} parfums — format: rowId | Nom | Marque) :\n${compactCatalogText}\n\nAnalyse chacune des ${remainingForVision.length} photo(s) ci-dessous et renvoie exactement une décision JSON par fileId :`,
      },
    ];

    for (const photo of remainingForVision) {
      contentParts.push({
        type: 'text',
        text: `[PHOTO fileId="${photo.fileId}" | fichier="${photo.fileName}" | dossier="${photo.folderName || 'racine'}"]`,
      });
      if (photo.previewBase64) {
        contentParts.push({
          type: 'image',
          image: photo.previewBase64,
        });
      }
    }

    try {
      let text = '';
      let modelUsed = VISION_MODELS[0];
      let lastErr: any = null;

      for (const candidateModel of VISION_MODELS) {
        try {
          const res = await generateText({
            model: google(candidateModel) as any,
            system: systemPrompt,
            messages: [{ role: 'user', content: contentParts }],
            temperature: 0.1,
            abortSignal: AbortSignal.timeout(45_000),
          });
          text = res.text;
          modelUsed = candidateModel;
          lastErr = null;
          break;
        } catch (err: any) {
          console.warn(`[ai-match-photos] Model ${candidateModel} failed, trying fallback:`, err?.message);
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
      const rawDecisions: any[] = Array.isArray(parsed?.decisions) ? parsed.decisions : [];
      const byFileId = new Map<string, any>();
      rawDecisions.forEach((d) => {
        if (d && d.fileId) byFileId.set(String(d.fileId), d);
      });

      for (const photo of remainingForVision) {
        const ai = byFileId.get(photo.fileId);
        if (!ai) {
          decisions.push({
            fileId: photo.fileId,
            status: 'unmatched',
            matchedRowId: null,
            role: 'flacon',
            confidence: 0,
            observedLabel: photo.fileName,
            reason: "L'IA n'a pas pu analyser cette image — veuillez l'assigner manuellement.",
            candidateRowIds: [],
            matchMethod: 'ai_vision',
          });
          continue;
        }

        const confidence = Math.max(0, Math.min(100, Number(ai.confidence) || 0));
        const rawRowId =
          typeof ai.matchedRowId === 'string' && validRowIds.has(ai.matchedRowId)
            ? ai.matchedRowId
            : null;
        const candidateRowIds = Array.isArray(ai.candidateRowIds)
          ? ai.candidateRowIds.map(String).filter((id: string) => validRowIds.has(id))
          : rawRowId
          ? [rawRowId]
          : [];

        const role: 'flacon' | 'duo' | 'packaging' | 'detail' =
          ai.role === 'flacon' ||
          ai.role === 'duo' ||
          ai.role === 'packaging' ||
          ai.role === 'detail'
            ? ai.role
            : classifyRoleFromName(photo.fileName);

        // STRICT ZERO-MISTAKE GATE FOR OFFICIAL WEBSITE: Require confidence >= 85 AND valid rowId for auto-placement!
        let finalStatus: 'matched' | 'ambiguous' | 'unmatched' = 'unmatched';
        let finalRowId: string | null = null;
        let finalReason = String(ai.reason || '').trim();

        if (ai.status === 'matched' && rawRowId && confidence >= 85) {
          finalStatus = 'matched';
          finalRowId = rawRowId;
          if (!finalReason) finalReason = `Reconnu visuellement par l'IA (${confidence}%).`;
        } else if (
          ai.status === 'ambiguous' ||
          (ai.status === 'matched' && rawRowId && confidence < 85) ||
          candidateRowIds.length > 0
        ) {
          finalStatus = 'ambiguous';
          finalRowId = null;
          if (!finalReason) {
            finalReason = `Certitude insuffisante (${confidence}% < 85%) — vérification humaine obligatoire avant publication sur le site officiel.`;
          }
        } else {
          finalStatus = 'unmatched';
          finalRowId = null;
          if (!finalReason) {
            finalReason = "Ce visuel ne correspond à aucun parfum de votre liste.";
          }
        }

        decisions.push({
          fileId: photo.fileId,
          status: finalStatus,
          matchedRowId: finalRowId,
          role,
          confidence,
          observedLabel: String(ai.observedLabel || photo.fileName).trim(),
          reason: finalReason,
          candidateRowIds:
            finalRowId && !candidateRowIds.includes(finalRowId)
              ? [finalRowId, ...candidateRowIds]
              : candidateRowIds,
          matchMethod: 'ai_vision',
        });
      }

      return NextResponse.json({
        success: true,
        source: 'AI_GEMINI_VISION',
        modelUsed,
        decisions,
      });
    } catch (aiErr: any) {
      console.error('[ai-match-photos] Gemini Vision error:', aiErr);
      for (const photo of remainingForVision) {
        decisions.push(strictFallbackTextMatch(photo, products));
      }
      return NextResponse.json({
        success: true,
        source: 'FALLBACK_MATCHER',
        warning:
          'Analyse visuelle Gemini temporairement indisponible — correspondance stricte par nom de fichier appliquée (aucune supposition).',
        decisions,
      });
    }
  } catch (error: any) {
    console.error('[ai-match-photos] Fatal error:', error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors de l'association visuelle IA." },
      { status: 500 }
    );
  }
}
