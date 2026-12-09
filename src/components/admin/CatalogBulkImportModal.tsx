'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import JSZip from 'jszip';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Archive,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Layers,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  ALL_OLFACTIVE_OPTIONS,
  OLFACTIVE_FAMILIES,
  getBaseSubcategoryFromFamily,
} from '@/lib/olfactiveFamilies';
import { parseSmartCatalogText } from '@/lib/admin/smartCatalogParser';

export type CatalogSectionType = 'tester' | 'original' | 'coffrets' | 'master-copier';

interface BrandOption {
  id: string | number;
  slug: string;
  name: string;
  label?: string;
}

type ImageRole = 'flacon' | 'duo' | 'packaging' | 'detail';

let localSlotSeq = 0;
function nextSlotId(prefix: string): string {
  localSlotSeq += 1;
  return `${prefix}-${localSlotSeq}`;
}

interface ProductImageSlot {
  id: string;
  url: string;
  role: ImageRole;
  fileName?: string;
  matchConfidence?: number;
  matchMethod?: 'exact_filename' | 'ai_vision' | 'manual';
}

interface UnresolvedPhotoIssue {
  issueId: string;
  fileId: string;
  file: File;
  fileName: string;
  objectUrl: string;
  status: 'ambiguous' | 'unmatched';
  confidence: number;
  observedLabel: string;
  reason: string;
  candidateRowIds: string[];
  role: ImageRole;
}

interface PostImportBanner {
  createdCount: number;
  skippedCount: number;
  published: boolean;
}

interface StagedRawFile {
  fileId: string;
  file: File;
  fileName: string;
  relativePath: string;
  folderName: string;
  objectUrl: string;
}

interface DraftRow {
  tempId: string;
  name: string;
  brand: string; // empty string if unresolved
  brandLabel: string;
  detectedBrandName: string;
  brandStatus: 'matched' | 'missing_in_db' | 'unknown';
  brandProblemMessage?: string | null;
  suggestedBrandDescription?: string | null;
  gender: 'men' | 'women' | 'unisex';
  price: number;
  originalPrice: number | '';
  stock: number;
  size: string;
  subcategoryLabel: string;
  perfectSeason: string;
  tagline: string;
  description: string;
  longDescription: string;
  notes: { top: string[]; heart: string[]; base: string[] };
  images: ProductImageSlot[];
  expectedPhotoNames?: string[];
  uploading?: boolean;
  expandedDetails?: boolean;
}

interface CatalogBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectionType: CatalogSectionType;
  sectionTitle: string;
  brands: BrandOption[];
  onBrandCreated?: (brand: BrandOption) => void;
  onImported: (createdCount: number, published: boolean) => void;
}

type ImportMode = 'ai' | 'paste' | 'grid';

const SECTION_DEFAULTS: Record<
  CatalogSectionType,
  {
    price: number;
    originalPrice: number | '';
    stock: number;
    size: string;
    family: string;
    csvFilename: string;
    placeholder: string;
  }
> = {
  tester: {
    price: 299,
    originalPrice: 499,
    stock: 10,
    size: '100ml',
    family: 'Boisé Aromatique',
    csvFilename: 'modele-import-testeurs-nay.csv',
    placeholder:
      'Dior Sauvage EDP 100ml | 299 | Homme | 12\nYSL Libre Intense 90ml | 299 | Femme | 10\nArmani Code EDT 125ml | 299 | Homme | 8',
  },
  original: {
    price: 890,
    originalPrice: 1150,
    stock: 5,
    size: '100ml',
    family: 'Boisé Aromatique',
    csvFilename: 'modele-import-originaux-nay.csv',
    placeholder:
      'Bleu de Chanel EDP 100ml | 1490 | Homme | 5\nDior Jadore EDP 100ml | 1390 | Femme | 4\nXerjoff Naxos 100ml | 2490 | Unisex | 3',
  },
  coffrets: {
    price: 650,
    originalPrice: 850,
    stock: 8,
    size: 'Coffret',
    family: 'Coffrets Cadeaux',
    csvFilename: 'modele-import-coffrets-nay.csv',
    placeholder:
      'Coffret YSL Libre + Miniature | 690 | Femme | 8\nCoffret Dior Sauvage Prestige | 750 | Homme | 10',
  },
  'master-copier': {
    price: 350,
    originalPrice: 500,
    stock: 10,
    size: '100ml',
    family: 'Boisé Aromatique',
    csvFilename: 'modele-import-master-qualite-nay.csv',
    placeholder:
      'Dior Sauvage Elixir 100ml | 350 | Homme | 15\nInitio Side Effect 90ml | 390 | Unisex | 8\nYSL Libre Intense 90ml | 350 | Femme | 12',
  },
};

const ROLE_LABELS: Record<ImageRole, string> = {
  flacon: 'Flacon',
  duo: 'Flacon + Boîte',
  packaging: 'Packaging',
  detail: 'Détail',
};

function slugifyBrand(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isImageFileName(name: string): boolean {
  return /\.(jpe?g|png|webp|avif|gif)$/i.test(name);
}

function isTextInfoFileName(name: string): boolean {
  return /\.(txt|csv|md|json)$/i.test(name);
}

function getParentFolder(relativePath: string): string {
  const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 2];
  }
  return '';
}

// Compress an image File to a crisp JPEG base64 for Gemini Vision analysis (480px reads bottle labels cleanly!)
async function createCompactVisionPreview(
  file: File,
  maxDim = 360,
  quality = 0.76
): Promise<string | undefined> {
  return new Promise((resolve) => {
    try {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(undefined);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          URL.revokeObjectURL(url);
          resolve(dataUrl);
        } catch {
          URL.revokeObjectURL(url);
          resolve(undefined);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(undefined);
      };
      img.src = url;
    } catch {
      resolve(undefined);
    }
  });
}

// Recursively read dropped folders via DataTransferItem.webkitGetAsEntry
async function collectDroppedEntries(
  items: DataTransferItemList
): Promise<Array<{ file: File; relativePath: string }>> {
  const collected: Array<{ file: File; relativePath: string }> = [];

  const readEntry = async (entry: any, prefix = ''): Promise<void> => {
    if (!entry) return;
    if (entry.isFile) {
      await new Promise<void>((resolve) => {
        entry.file(
          (file: File) => {
            collected.push({ file, relativePath: prefix ? `${prefix}/${file.name}` : file.name });
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      await new Promise<void>((resolve) => {
        const readBatch = () => {
          reader.readEntries(
            async (entries: any[]) => {
              if (!entries || entries.length === 0) {
                resolve();
                return;
              }
              for (const child of entries) {
                await readEntry(child, nextPrefix);
              }
              readBatch();
            },
            () => resolve()
          );
        };
        readBatch();
      });
    }
  };

  const entryList: any[] = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i] as any;
    if (typeof it.webkitGetAsEntry === 'function') {
      const entry = it.webkitGetAsEntry();
      if (entry) entryList.push(entry);
    } else {
      const f = it.getAsFile?.();
      if (f) collected.push({ file: f, relativePath: f.name });
    }
  }

  for (const entry of entryList) {
    await readEntry(entry, '');
  }
  return collected;
}

export default function CatalogBulkImportModal({
  isOpen,
  onClose,
  sectionType,
  sectionTitle,
  brands: initialBrands,
  onBrandCreated,
  onImported,
}: CatalogBulkImportModalProps) {
  const defaults = SECTION_DEFAULTS[sectionType];

  const [localBrands, setLocalBrands] = useState<BrandOption[]>(initialBrands);
  useEffect(() => {
    setLocalBrands(initialBrands);
  }, [initialBrands]);

  const [mode, setMode] = useState<ImportMode>('ai');
  const [stagedFiles, setStagedFiles] = useState<StagedRawFile[]>([]);
  const [aiInstructions, setAiInstructions] = useState('');
  const [extractedInfoNotice, setExtractedInfoNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // AI Pipeline state
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiStageText, setAiStageText] = useState('');
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [aiSourceBadge, setAiSourceBadge] = useState<string | null>(null);

  // Parsed Product Rows & Pro Review Controls
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [pasteText, setPasteText] = useState('');
  const [csvSummary, setCsvSummary] = useState<{
    totalRows: number;
    mappedColumns: string[];
    totalPhotoRefs: number;
  } | null>(null);
  const [rowFilter, setRowFilter] = useState<
    'all' | 'ready' | 'blocked' | 'with_photos' | 'no_photos'
  >('all');
  const [rowSearch, setRowSearch] = useState('');
  const [brandPanelExpanded, setBrandPanelExpanded] = useState(true);
  const [isLinkingPhotos, setIsLinkingPhotos] = useState(false);
  const [photoLinkProgress, setPhotoLinkProgress] = useState('');
  const [photoLinkResult, setPhotoLinkResult] = useState<string | null>(null);

  // AI Visual Photo Matcher & Quality Audit Report State
  const [unresolvedPhotos, setUnresolvedPhotos] = useState<UnresolvedPhotoIssue[]>([]);
  const [assigningIssueId, setAssigningIssueId] = useState<string | null>(null);
  const [reportPanelExpanded, setReportPanelExpanded] = useState(true);
  const [reportCopied, setReportCopied] = useState(false);
  const [requirePhotoForImport, setRequirePhotoForImport] = useState(true);
  const [postImportBanner, setPostImportBanner] = useState<PostImportBanner | null>(null);
  const [hasRunPhotoAi, setHasRunPhotoAi] = useState(false);

  // Batch Defaults
  const [batchPrice, setBatchPrice] = useState<number>(defaults.price);
  const [batchOriginalPrice, setBatchOriginalPrice] = useState<number | ''>(defaults.originalPrice);
  const [batchStock, setBatchStock] = useState<number>(defaults.stock);
  const [batchSize, setBatchSize] = useState<string>(defaults.size);
  const [batchGender, setBatchGender] = useState<'men' | 'women' | 'unisex'>('unisex');
  const [batchFamily, setBatchFamily] = useState<string>(defaults.family);

  // Creation flags
  const [createAsDraft, setCreateAsDraft] = useState<boolean>(true);
  const [autoEnrichCopy, setAutoEnrichCopy] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [creatingBrandKey, setCreatingBrandKey] = useState<string | null>(null);

  useEffect(() => {
    setBatchPrice(defaults.price);
    setBatchOriginalPrice(defaults.originalPrice);
    setBatchStock(defaults.stock);
    setBatchSize(defaults.size);
    setBatchFamily(defaults.family);
  }, [defaults.price, defaults.originalPrice, defaults.stock, defaults.size, defaults.family]);

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const photosInputRef = useRef<HTMLInputElement | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);
  const photoLinkFolderRef = useRef<HTMLInputElement | null>(null);
  const photoLinkZipRef = useRef<HTMLInputElement | null>(null);
  const photoLinkFilesRef = useRef<HTMLInputElement | null>(null);

  const uploadSingleFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok || !data.url) {
      throw new Error(data.error || 'Échec upload');
    }
    return data.url as string;
  };

  // Ingest any combination of ZIP archives, nested folders, images, and .txt/.csv info files
  const ingestFilesWithPaths = async (
    entries: Array<{ file: File; relativePath: string }>
  ) => {
    const newImages: StagedRawFile[] = [];
    const extractedTexts: string[] = [];

    for (const entry of entries) {
      const { file, relativePath } = entry;
      const lowerName = file.name.toLowerCase();

      // Skip macOS metadata junk
      if (relativePath.includes('__MACOSX') || file.name.startsWith('.')) continue;

      if (lowerName.endsWith('.zip')) {
        try {
          const zip = await JSZip.loadAsync(file);
          const zipEntries = Object.values(zip.files);
          for (const ze of zipEntries) {
            if (ze.dir || ze.name.includes('__MACOSX')) continue;
            const baseName = ze.name.split('/').pop() || ze.name;
            if (baseName.startsWith('.')) continue;

            if (isImageFileName(baseName)) {
              const blob = await ze.async('blob');
              const ext = baseName.split('.').pop()?.toLowerCase() || 'jpg';
              const mime =
                ext === 'png'
                  ? 'image/png'
                  : ext === 'webp'
                  ? 'image/webp'
                  : 'image/jpeg';
              const extractedFile = new File([blob], baseName, { type: mime });
              newImages.push({
                fileId: nextSlotId('zip'),
                file: extractedFile,
                fileName: baseName,
                relativePath: ze.name,
                folderName: getParentFolder(ze.name),
                objectUrl: URL.createObjectURL(extractedFile),
              });
            } else if (isTextInfoFileName(baseName)) {
              const txt = await ze.async('string');
              if (txt.trim()) {
                extractedTexts.push(`--- ${baseName} ---\n${txt.trim()}`);
              }
            }
          }
        } catch (err) {
          console.error('Failed to unzip:', err);
          alert(`Impossible de lire l'archive ZIP "${file.name}".`);
        }
      } else if (file.type.startsWith('image/') || isImageFileName(file.name)) {
        newImages.push({
          fileId: nextSlotId('img'),
          file,
          fileName: file.name,
          relativePath: relativePath || file.name,
          folderName: getParentFolder(relativePath || file.name),
          objectUrl: URL.createObjectURL(file),
        });
      } else if (isTextInfoFileName(file.name)) {
        try {
          const txt = await file.text();
          if (txt.trim()) {
            extractedTexts.push(`--- ${file.name} ---\n${txt.trim()}`);
          }
        } catch {}
      }
    }

    if (newImages.length > 0) {
      setStagedFiles((prev) => [...prev, ...newImages]);
    }
    if (extractedTexts.length > 0) {
      setAiInstructions((prev) =>
        prev.trim()
          ? `${prev.trim()}\n\n${extractedTexts.join('\n\n')}`
          : extractedTexts.join('\n\n')
      );
      setExtractedInfoNotice(
        `${extractedTexts.length} fichier(s) texte/CSV détecté(s) dans le dossier/ZIP et ajoutés automatiquement aux données d'import.`
      );
    }
  };

  // RUN AI PIPELINE: Upload images concurrently + Multimodal Gemini 2.5 Flash analysis!
  const handleRunAiAnalysis = async () => {
    if (stagedFiles.length === 0 && !aiInstructions.trim()) return;
    setIsAnalyzingAi(true);
    setAiWarning(null);
    setAiSourceBadge(null);

    try {
      // Step 1: Build compact previews for Gemini Vision (up to 24 images) & upload full-res images in parallel
      setAiStageText(
        stagedFiles.length > 0
          ? `Préparation & upload des ${stagedFiles.length} photo(s) en cours...`
          : 'Analyse des informations du catalogue...'
      );

      const uploadedUrlMap = new Map<string, string>();
      const previewMap = new Map<string, string>();

      // Generate compact vision previews for up to 24 images
      const previewTargets = stagedFiles.slice(0, 24);
      await Promise.all(
        previewTargets.map(async (sf) => {
          const preview = await createCompactVisionPreview(sf.file);
          if (preview) previewMap.set(sf.fileId, preview);
        })
      );

      // Upload full-resolution photos (3 concurrent workers)
      if (stagedFiles.length > 0) {
        let idx = 0;
        let done = 0;
        const worker = async () => {
          while (idx < stagedFiles.length) {
            const current = stagedFiles[idx++];
            try {
              const url = await uploadSingleFile(current.file);
              uploadedUrlMap.set(current.fileId, url);
            } catch (err) {
              console.error('Upload failed for', current.fileName, err);
            } finally {
              done++;
              setAiStageText(
                `Upload photos (${done}/${stagedFiles.length}) puis classement automatique multi-photos...`
              );
            }
          }
        };
        await Promise.all([worker(), worker(), worker()]);
      }

      // Step 2: Call Multimodal AI Import Engine
      setAiStageText(
        'Regroupement des photos (Flacon / Ensemble / Packaging), affectation des champs et vérification des marques...'
      );

      const aiRes = await fetch('/api/admin/products/ai-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionType,
          instructionsText: aiInstructions,
          files: stagedFiles.map((sf) => ({
            fileId: sf.fileId,
            relativePath: sf.relativePath,
            fileName: sf.fileName,
            folderName: sf.folderName,
            previewBase64: previewMap.get(sf.fileId),
          })),
          defaults: {
            price: batchPrice,
            originalPrice: batchOriginalPrice === '' ? null : batchOriginalPrice,
            stock: batchStock,
            size: batchSize,
            gender: batchGender,
            family: batchFamily,
          },
        }),
      });

      const aiData = await aiRes.json();
      if (!aiRes.ok || !aiData.success) {
        throw new Error(aiData.error || "Erreur lors de l'analyse du catalogue");
      }

      if (aiData.warning) setAiWarning(aiData.warning);
      setAiSourceBadge(
        aiData.source === 'AI_CSV_HYBRID'
          ? `CSV structuré + photos associées (${(aiData.mappedColumns || []).length} colonnes)`
          : aiData.source === 'AI_GEMINI_VISION'
          ? 'Analyse visuelle terminée'
          : 'Analyse locale terminée'
      );

      const fileMetaById = new Map(stagedFiles.map((sf) => [sf.fileId, sf]));

      const mappedRows: DraftRow[] = (aiData.products || []).map((prod: any, idx: number) => {
        const mappedImages: ProductImageSlot[] = (prod.images || [])
          .map((img: any, imgIdx: number) => {
            const uploadedUrl = uploadedUrlMap.get(img.fileId);
            if (!uploadedUrl) return null;
            return {
              id: `${img.fileId}-${imgIdx}`,
              url: uploadedUrl,
              role: (img.role || 'flacon') as ImageRole,
              fileName: fileMetaById.get(img.fileId)?.fileName,
            };
          })
          .filter(Boolean) as ProductImageSlot[];

        return {
          tempId: nextSlotId(`ai-${idx}`),
          name: prod.name || 'Nouveau Parfum',
          brand: prod.matchedBrandSlug || '',
          brandLabel: prod.matchedBrandLabel || '',
          detectedBrandName: prod.detectedBrandName || '',
          brandStatus: prod.brandStatus || (prod.matchedBrandSlug ? 'matched' : 'unknown'),
          brandProblemMessage: prod.brandProblemMessage || null,
          suggestedBrandDescription: prod.suggestedBrandDescription || null,
          gender: prod.gender || batchGender,
          price: Number(prod.price) || batchPrice,
          originalPrice:
            prod.originalPrice !== null && prod.originalPrice !== undefined
              ? Number(prod.originalPrice)
              : batchOriginalPrice,
          stock: Number(prod.stock ?? batchStock),
          size: prod.size || batchSize,
          subcategoryLabel: prod.subcategoryLabel || batchFamily,
          perfectSeason: prod.perfectSeason || 'all',
          tagline: prod.tagline || '',
          description: prod.description || '',
          longDescription: prod.longDescription || '',
          notes: prod.notes || { top: [], heart: [], base: [] },
          images: mappedImages,
          expectedPhotoNames: Array.isArray(prod.expectedPhotoNames) ? prod.expectedPhotoNames : [],
          expandedDetails: false,
        };
      });

      const usedFileIds = new Set<string>();
      (aiData.products || []).forEach((p: any) => {
        (p.images || []).forEach((img: any) => {
          if (img?.fileId) usedFileIds.add(String(img.fileId));
        });
      });

      const unmatchedStaged =
        aiData.source === 'AI_CSV_HYBRID'
          ? stagedFiles.filter((sf) => !usedFileIds.has(sf.fileId))
          : [];

      setRows((prev) => [...prev, ...mappedRows]);
      setStagedFiles([]);
      setAiInstructions('');
      setExtractedInfoNotice(null);
      setHasRunPhotoAi(true);
      setReportPanelExpanded(true);

      // If CSV hybrid left unlinked photos (e.g. random filenames), run zero-mistake Gemini Vision matcher automatically!
      if (unmatchedStaged.length > 0 && mappedRows.length > 0) {
        const leftoverEntries = unmatchedStaged.map((sf) => ({
          file: sf.file,
          relativePath: sf.relativePath,
        }));
        await handleAutoMatchPhotoFiles(leftoverEntries, mappedRows);
      }
    } catch (err: any) {
      console.error(err);
      alert(err?.message || "Erreur lors de l'analyse du catalogue.");
    } finally {
      setIsAnalyzingAi(false);
      setAiStageText('');
    }
  };

  // Missing Brand Groups for the Interactive Problem-Solver!
  const missingBrandGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        detectedName: string;
        suggestedDesc: string;
        problemMessage: string;
        rowIds: string[];
        productNames: string[];
        isUnknown: boolean;
      }
    >();

    for (const r of rows) {
      if (r.brandStatus === 'matched' && r.brand) continue;
      const isUnknown = !r.detectedBrandName.trim();
      const key = isUnknown ? `__unknown__${r.tempId}` : r.detectedBrandName.trim().toLowerCase();
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          detectedName: r.detectedBrandName.trim(),
          suggestedDesc:
            r.suggestedBrandDescription ||
            `Maison de parfumerie ${r.detectedBrandName.trim()}, disponible chez NAY Parfums Maroc.`,
          problemMessage:
            r.brandProblemMessage ||
            (isUnknown
              ? `Marque non identifiée pour « ${r.name} ». Sélectionnez une marque existante ou créez-en une.`
              : `La marque « ${r.detectedBrandName.trim()} » n'existe pas dans votre base de marques.`),
          rowIds: [],
          productNames: [],
          isUnknown,
        });
      }
      groups.get(key)!.rowIds.push(r.tempId);
      groups.get(key)!.productNames.push(r.name || 'Sans nom');
    }

    return Array.from(groups.values());
  }, [rows]);

  // 1-Click Problem Solver: Create Missing Brand in PostgreSQL & Auto-Link all affected rows!
  const handleCreateMissingBrand = async (group: {
    key: string;
    detectedName: string;
    suggestedDesc: string;
    rowIds: string[];
  }) => {
    const brandName = group.detectedName.trim();
    if (!brandName) return;
    const slug = slugifyBrand(brandName);
    if (!slug) return;

    setCreatingBrandKey(group.key);
    try {
      const res = await fetch('/api/admin/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          name: brandName,
          label: brandName,
          description: group.suggestedDesc,
          image: null,
        }),
      });
      const created = await res.json();
      if (!res.ok) {
        throw new Error(created.error || 'Erreur création marque');
      }

      const newBrandOption: BrandOption = {
        id: created.id || slug,
        slug: created.slug || slug,
        name: created.name || brandName,
        label: created.label || brandName,
      };

      setLocalBrands((prev) =>
        prev.some((b) => b.slug === newBrandOption.slug) ? prev : [newBrandOption, ...prev]
      );
      onBrandCreated?.(newBrandOption);

      const targetIds = new Set(group.rowIds);
      setRows((prev) =>
        prev.map((r) =>
          targetIds.has(r.tempId)
            ? {
                ...r,
                brand: newBrandOption.slug,
                brandLabel: newBrandOption.label || newBrandOption.name,
                detectedBrandName: newBrandOption.name,
                brandStatus: 'matched',
                brandProblemMessage: null,
              }
            : r
        )
      );
    } catch (err: any) {
      alert(`Impossible de créer la marque « ${brandName} » : ${err?.message || 'Erreur'}`);
    } finally {
      setCreatingBrandKey(null);
    }
  };

  // Map a missing brand group to an existing DB brand
  const handleMapBrandGroup = (rowIds: string[], targetBrandSlug: string) => {
    const found = localBrands.find((b) => b.slug === targetBrandSlug);
    if (!found) return;
    const targetIds = new Set(rowIds);
    setRows((prev) =>
      prev.map((r) =>
        targetIds.has(r.tempId)
          ? {
              ...r,
              brand: found.slug,
              brandLabel: found.label || found.name,
              detectedBrandName: found.name,
              brandStatus: 'matched',
              brandProblemMessage: null,
            }
          : r
      )
    );
  };

  // Image reordering & per-row image upload
  const moveRowImage = (tempId: string, index: number, direction: -1 | 1) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.tempId !== tempId) return r;
        const target = index + direction;
        if (target < 0 || target >= r.images.length) return r;
        const next = [...r.images];
        const tmp = next[index];
        next[index] = next[target];
        next[target] = tmp;
        return { ...r, images: next };
      })
    );
  };

  const removeRowImage = (tempId: string, imgId: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.tempId === tempId ? { ...r, images: r.images.filter((i) => i.id !== imgId) } : r
      )
    );
  };

  const handleAddPhotoToRow = async (tempId: string, files: FileList) => {
    const imgs = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imgs.length === 0) return;
    setRows((prev) => prev.map((r) => (r.tempId === tempId ? { ...r, uploading: true } : r)));
    try {
      const uploadedSlots: ProductImageSlot[] = [];
      for (const f of imgs) {
        const url = await uploadSingleFile(f);
        uploadedSlots.push({
          id: nextSlotId('manual'),
          url,
          role: 'detail',
          fileName: f.name,
        });
      }
      setRows((prev) =>
        prev.map((r) =>
          r.tempId === tempId
            ? { ...r, uploading: false, images: [...r.images, ...uploadedSlots] }
            : r
        )
      );
    } catch (err: any) {
      alert(err?.message || 'Erreur upload photo');
      setRows((prev) => prev.map((r) => (r.tempId === tempId ? { ...r, uploading: false } : r)));
    }
  };

  // Smart RFC-4180 CSV & Structured Table Parser (auto-maps headers, quoted fields, BOM, notes, descriptions, photo filenames & strict DB brands!)
  const parsePasteLines = (raw: string) => {
    const result = parseSmartCatalogText(raw, localBrands, {
      price: batchPrice,
      originalPrice: batchOriginalPrice === '' ? null : batchOriginalPrice,
      stock: batchStock,
      size: batchSize,
      gender: batchGender,
      family: batchFamily,
    });

    if (result.rows.length === 0) return;

    const generated: DraftRow[] = result.rows.map((item, idx) => ({
      tempId: nextSlotId(`csv-${idx}`),
      name: item.name,
      brand: item.matchedBrandSlug || '',
      brandLabel: item.matchedBrandLabel || '',
      detectedBrandName: item.detectedBrandName,
      brandStatus: item.brandStatus,
      brandProblemMessage: item.brandProblemMessage,
      suggestedBrandDescription: item.suggestedBrandDescription,
      gender: item.gender,
      price: item.price,
      originalPrice: item.originalPrice ?? '',
      stock: item.stock,
      size: item.size,
      subcategoryLabel: item.subcategoryLabel,
      perfectSeason: item.perfectSeason,
      tagline: item.tagline,
      description: item.description,
      longDescription: item.longDescription,
      notes: item.notes,
      images: [],
      expectedPhotoNames: item.expectedPhotoNames,
      expandedDetails: false,
    }));

    setRows((prev) => [...prev, ...generated]);
    setPasteText('');
    setRowFilter('all');
    setPhotoLinkResult(null);
    setCsvSummary({
      totalRows: generated.length,
      mappedColumns: result.mappedColumns,
      totalPhotoRefs: result.totalPhotoRefs,
    });
    setAiSourceBadge(
      result.isStructuredCsv
        ? `CSV Structuré · ${result.mappedColumns.length} colonnes mappées`
        : 'Liste rapide importée'
    );
  };

  // Auto-match a Folder or .ZIP of photos against rows' expectedPhotoNames (from CSV "Fichier(s) Photo" column!)
  // ZERO-MISTAKE HYBRID PHOTO MATCHER:
  // 1) Exact CSV filename match (100% deterministic)
  // 2) Multimodal Gemini 2.5 Flash Vision in batches of 10 (reads bottle labels, flankers & packaging!)
  // 3) Strict >= 80% confidence gate — ambiguous or out-of-list photos go to the Quality Audit Report!
  const handleAutoMatchPhotoFiles = async (
    entries: Array<{ file: File; relativePath: string }>,
    targetRowsOverride?: DraftRow[]
  ) => {
    const activeRows = targetRowsOverride || rows;
    if (activeRows.length === 0) return;

    setIsLinkingPhotos(true);
    setPhotoLinkResult(null);
    setAiWarning(null);
    setPostImportBanner(null);
    setPhotoLinkProgress('Extraction des photos du dossier / archive...');

    try {
      const extractedPhotos: Array<{
        fileId: string;
        file: File;
        fileName: string;
        relativePath: string;
        folderName: string;
      }> = [];

      for (const entry of entries) {
        const { file, relativePath } = entry;
        if (relativePath.includes('__MACOSX') || file.name.startsWith('.')) continue;

        if (file.name.toLowerCase().endsWith('.zip')) {
          const zip = await JSZip.loadAsync(file);
          for (const ze of Object.values(zip.files)) {
            if (ze.dir || ze.name.includes('__MACOSX')) continue;
            const baseName = ze.name.split('/').pop() || ze.name;
            if (baseName.startsWith('.') || !isImageFileName(baseName)) continue;
            const blob = await ze.async('blob');
            const ext = baseName.split('.').pop()?.toLowerCase() || 'jpg';
            const mime =
              ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
            extractedPhotos.push({
              fileId: nextSlotId('match'),
              file: new File([blob], baseName, { type: mime }),
              fileName: baseName,
              relativePath: ze.name,
              folderName: getParentFolder(ze.name),
            });
          }
        } else if (file.type.startsWith('image/') || isImageFileName(file.name)) {
          extractedPhotos.push({
            fileId: nextSlotId('match'),
            file,
            fileName: file.name,
            relativePath: relativePath || file.name,
            folderName: getParentFolder(relativePath || file.name),
          });
        }
      }

      if (extractedPhotos.length === 0) {
        setPhotoLinkResult('Aucune image détectée dans la sélection.');
        return;
      }

      const photoById = new Map(extractedPhotos.map((p) => [p.fileId, p]));

      // Build crisp 480px vision previews only for photos that don't have an exact CSV filename match
      const expectedFilenameSet = new Set<string>();
      activeRows.forEach((r) => {
        (r.expectedPhotoNames || []).forEach((fn) =>
          expectedFilenameSet.add(fn.trim().toLowerCase())
        );
      });

      const previewById = new Map<string, string>();
      const photosNeedingVision = extractedPhotos.filter(
        (p) => !expectedFilenameSet.has(p.fileName.trim().toLowerCase())
      );

      if (photosNeedingVision.length > 0) {
        setPhotoLinkProgress(
          `Préparation visuelle HD (${photosNeedingVision.length} photo${
            photosNeedingVision.length > 1 ? 's' : ''
          }) pour reconnaissance visuelle...`
        );
        for (let i = 0; i < photosNeedingVision.length; i += 10) {
          const slice = photosNeedingVision.slice(i, i + 10);
          await Promise.all(
            slice.map(async (p) => {
              const b64 = await createCompactVisionPreview(p.file, 448, 0.78);
              if (b64) previewById.set(p.fileId, b64);
            })
          );
        }
      }

      const productTargets = activeRows.map((r) => ({
        rowId: r.tempId,
        name: r.name,
        brand: r.brandLabel || r.detectedBrandName || '',
        gender: r.gender,
        size: r.size,
        expectedPhotoNames: r.expectedPhotoNames || [],
      }));

      // Call /api/admin/products/ai-match-photos in batches of 12 photos (3 parallel workers + 55s timeout per batch!)
      const BATCH_SIZE = 12;
      const batches: typeof extractedPhotos[] = [];
      for (let i = 0; i < extractedPhotos.length; i += BATCH_SIZE) {
        batches.push(extractedPhotos.slice(i, i + BATCH_SIZE));
      }
      const totalBatches = batches.length;
      const allDecisions: Array<{
        fileId: string;
        status: 'matched' | 'ambiguous' | 'unmatched';
        matchedRowId: string | null;
        role: ImageRole;
        confidence: number;
        observedLabel: string;
        reason: string;
        candidateRowIds: string[];
        matchMethod: 'exact_filename' | 'ai_vision' | 'fallback';
      }> = [];

      let nextBatch = 0;
      let doneBatches = 0;
      let donePhotos = 0;

      const batchWorker = async () => {
        while (true) {
          const bIdx = nextBatch++;
          if (bIdx >= totalBatches) break;
          const chunk = batches[bIdx];
          try {
            const res = await fetch('/api/admin/products/ai-match-photos', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(55_000),
              body: JSON.stringify({
                products: productTargets,
                photos: chunk.map((p) => ({
                  fileId: p.fileId,
                  fileName: p.fileName,
                  relativePath: p.relativePath,
                  folderName: p.folderName,
                  previewBase64: previewById.get(p.fileId),
                })),
              }),
            });

            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.decisions)) {
              if (data.warning) setAiWarning(data.warning);
              allDecisions.push(...data.decisions);
            } else {
              chunk.forEach((p) =>
                allDecisions.push({
                  fileId: p.fileId,
                  status: 'ambiguous',
                  matchedRowId: null,
                  role: 'flacon',
                  confidence: 0,
                  observedLabel: p.fileName,
                  reason: 'Lot indisponible — assignez manuellement.',
                  candidateRowIds: [],
                  matchMethod: 'fallback',
                })
              );
            }
          } catch {
            chunk.forEach((p) =>
              allDecisions.push({
                fileId: p.fileId,
                status: 'ambiguous',
                matchedRowId: null,
                role: 'flacon',
                confidence: 0,
                observedLabel: p.fileName,
                reason: 'Délai dépassé sur ce lot — assignez manuellement ou réessayez.',
                candidateRowIds: [],
                matchMethod: 'fallback',
              })
            );
          } finally {
            doneBatches++;
            donePhotos = Math.min(extractedPhotos.length, donePhotos + chunk.length);
            setPhotoLinkProgress(
              `Reconnaissance visuelle rapide (×3) : lot ${doneBatches}/${totalBatches} (${donePhotos}/${extractedPhotos.length} photos)...`
            );
          }
        }
      };

      setPhotoLinkProgress(
        `Reconnaissance visuelle rapide (×3) : 0/${extractedPhotos.length} photos...`
      );
      await Promise.all(
        Array.from({ length: Math.min(3, totalBatches) }).map(() => batchWorker())
      );

      const confirmedMatches = allDecisions.filter(
        (d) => d.status === 'matched' && d.matchedRowId && photoById.has(d.fileId)
      );
      const flaggedIssues: UnresolvedPhotoIssue[] = allDecisions
        .filter((d) => d.status !== 'matched' && photoById.has(d.fileId))
        .map((d) => {
          const p = photoById.get(d.fileId)!;
          return {
            issueId: nextSlotId('issue'),
            fileId: p.fileId,
            file: p.file,
            fileName: p.fileName,
            objectUrl: URL.createObjectURL(p.file),
            status: d.status === 'ambiguous' ? 'ambiguous' : 'unmatched',
            confidence: d.confidence,
            observedLabel: d.observedLabel || p.fileName,
            reason: d.reason,
            candidateRowIds: d.candidateRowIds || [],
            role: d.role || 'flacon',
          };
        });

      // Upload ONLY confirmed zero-mistake matches concurrently (3 workers)
      const uploadedByFileId = new Map<string, string>();
      if (confirmedMatches.length > 0) {
        let cursor = 0;
        let completed = 0;
        const worker = async () => {
          while (cursor < confirmedMatches.length) {
            const dec = confirmedMatches[cursor++];
            const p = photoById.get(dec.fileId);
            if (!p) continue;
            try {
              const url = await uploadSingleFile(p.file);
              uploadedByFileId.set(dec.fileId, url);
            } catch (err) {
              console.error('AI matched photo upload failed:', p.fileName, err);
            } finally {
              completed++;
              setPhotoLinkProgress(
                `Upload des photos vérifiées (${completed}/${confirmedMatches.length})...`
              );
            }
          }
        };
        await Promise.all([worker(), worker(), worker()]);
      }

      // Group & order confirmed photos per perfume: flacon -> duo -> packaging -> detail
      const ROLE_ORDER: Record<ImageRole, number> = {
        flacon: 0,
        duo: 1,
        packaging: 2,
        detail: 3,
      };
      const additionsByRow = new Map<string, ProductImageSlot[]>();

      confirmedMatches.forEach((dec) => {
        const url = uploadedByFileId.get(dec.fileId);
        const p = photoById.get(dec.fileId);
        if (!url || !p || !dec.matchedRowId) return;
        if (!additionsByRow.has(dec.matchedRowId)) additionsByRow.set(dec.matchedRowId, []);
        additionsByRow.get(dec.matchedRowId)!.push({
          id: nextSlotId('aimatch'),
          url,
          role: dec.role || 'flacon',
          fileName: p.fileName,
          matchConfidence: dec.confidence,
          matchMethod: dec.matchMethod === 'exact_filename' ? 'exact_filename' : 'ai_vision',
        });
      });

      setRows((prev) =>
        prev.map((row) => {
          const added = additionsByRow.get(row.tempId);
          if (!added || added.length === 0) return row;
          const existingUrls = new Set(row.images.map((i) => i.url));
          const fresh = added.filter((slot) => !existingUrls.has(slot.url));
          const merged = [...row.images, ...fresh].sort(
            (a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9)
          );
          return { ...row, images: merged };
        })
      );

      if (flaggedIssues.length > 0) {
        setUnresolvedPhotos((prev) => [...prev, ...flaggedIssues]);
      }

      setHasRunPhotoAi(true);
      setReportPanelExpanded(true);
      setPhotoLinkResult(
        `${uploadedByFileId.size} photo${uploadedByFileId.size > 1 ? 's' : ''} vérifiée${
          uploadedByFileId.size > 1 ? 's' : ''
        } et placée${uploadedByFileId.size > 1 ? 's' : ''} sur ${
          additionsByRow.size
        } parfum${additionsByRow.size > 1 ? 's' : ''}${
          flaggedIssues.length > 0
            ? ` · ${flaggedIssues.length} photo${
                flaggedIssues.length > 1 ? 's' : ''
              } mise${flaggedIssues.length > 1 ? 's' : ''} en quarantaine (voir rapport ci-dessous)`
            : ' · Zéro erreur détectée !'
        }`
      );
    } catch (err: any) {
      alert(err?.message || "Erreur lors de l'association visuelle des photos.");
    } finally {
      setIsLinkingPhotos(false);
      setPhotoLinkProgress('');
    }
  };

  // Manually assign an ambiguous/unmatched photo from the AI Quality Report to a specific perfume
  const handleAssignUnresolvedPhoto = async (issue: UnresolvedPhotoIssue, targetRowId: string) => {
    if (!targetRowId) return;
    setAssigningIssueId(issue.issueId);
    try {
      const url = await uploadSingleFile(issue.file);
      const ROLE_ORDER: Record<ImageRole, number> = {
        flacon: 0,
        duo: 1,
        packaging: 2,
        detail: 3,
      };
      setRows((prev) =>
        prev.map((row) => {
          if (row.tempId !== targetRowId) return row;
          const nextImages: ProductImageSlot[] = [
            ...row.images,
            {
              id: nextSlotId('manual-assign'),
              url,
              role: row.images.length === 0 ? 'flacon' : issue.role || 'detail',
              fileName: issue.fileName,
              matchMethod: 'manual' as const,
            },
          ].sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9));
          return { ...row, images: nextImages };
        })
      );
      URL.revokeObjectURL(issue.objectUrl);
      setUnresolvedPhotos((prev) => prev.filter((p) => p.issueId !== issue.issueId));
    } catch (err: any) {
      alert(err?.message || "Impossible d'uploader cette photo.");
    } finally {
      setAssigningIssueId(null);
    }
  };

  const handleDismissUnresolvedPhoto = (issue: UnresolvedPhotoIssue) => {
    URL.revokeObjectURL(issue.objectUrl);
    setUnresolvedPhotos((prev) => prev.filter((p) => p.issueId !== issue.issueId));
  };

  const handleApplyDefaultsToAllRows = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        price: batchPrice,
        originalPrice: batchOriginalPrice,
        stock: batchStock,
        size: batchSize,
      }))
    );
  };

  const handleAddBlankRows = (count: number) => {
    const added: DraftRow[] = Array.from({ length: count }).map((_, idx) => ({
      tempId: nextSlotId(`blank-${idx}`),
      name: '',
      brand: '',
      brandLabel: '',
      detectedBrandName: '',
      brandStatus: 'unknown',
      brandProblemMessage: 'Veuillez sélectionner la marque de ce parfum.',
      gender: batchGender,
      price: batchPrice,
      originalPrice: batchOriginalPrice,
      stock: batchStock,
      size: batchSize,
      subcategoryLabel: batchFamily,
      perfectSeason: 'all',
      tagline: '',
      description: '',
      longDescription: '',
      notes: { top: [], heart: [], base: [] },
      images: [],
    }));
    setRows((prev) => [...prev, ...added]);
  };

  const handleDownloadCsvTemplate = () => {
    const csv = [
      'Nom;Prix;Genre;Stock;Format;Marque',
      ...defaults.placeholder.split('\n').map((line) => line.replace(/\s*\|\s*/g, ';')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaults.csvFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateRow = (tempId: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.tempId === tempId ? { ...r, ...patch } : r)));
  };

  const removeRow = (tempId: string) => {
    setRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  const validNamedRows = useMemo(() => rows.filter((r) => r.name.trim().length > 0), [rows]);
  const unresolvedRowsCount = useMemo(
    () => validNamedRows.filter((r) => r.brandStatus !== 'matched' || !r.brand).length,
    [validNamedRows]
  );
  const rowsWithPhotosCount = useMemo(
    () => rows.filter((r) => r.images.length > 0).length,
    [rows]
  );
  const rowsWithoutPhotosCount = useMemo(
    () => validNamedRows.filter((r) => r.images.length === 0).length,
    [validNamedRows]
  );

  // Strict Pre-Import Classification: Ready vs Blocked (Missing Photo / Missing Brand)
  const importableRows = useMemo(
    () =>
      validNamedRows.filter((r) => {
        const brandOk = r.brandStatus === 'matched' && Boolean(r.brand);
        const photoOk = !requirePhotoForImport || r.images.length > 0;
        return brandOk && photoOk;
      }),
    [validNamedRows, requirePhotoForImport]
  );

  const blockedRowsReport = useMemo(
    () =>
      validNamedRows
        .map((r) => {
          const reasons: string[] = [];
          if (r.brandStatus !== 'matched' || !r.brand) {
            reasons.push(
              r.detectedBrandName
                ? `Marque « ${r.detectedBrandName} » absente de votre base`
                : 'Marque non identifiée'
            );
          }
          if (requirePhotoForImport && r.images.length === 0) {
            reasons.push(
              r.expectedPhotoNames && r.expectedPhotoNames.length > 0
                ? `Aucune photo associée (attendue : ${r.expectedPhotoNames.join(', ')})`
                : 'Aucune photo trouvée pour ce parfum'
            );
          }
          return { row: r, reasons };
        })
        .filter((entry) => entry.reasons.length > 0),
    [validNamedRows, requirePhotoForImport]
  );

  const readyRowsCount = importableRows.length;

  const totalExpectedPhotoFiles = useMemo(
    () => rows.reduce((sum, r) => sum + (r.expectedPhotoNames?.length || 0), 0),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    return rows.filter((r) => {
      const isBlocked =
        r.brandStatus !== 'matched' ||
        !r.brand ||
        (requirePhotoForImport && r.images.length === 0);
      if (rowFilter === 'ready' && isBlocked) return false;
      if (rowFilter === 'blocked' && !isBlocked) return false;
      if (rowFilter === 'with_photos' && r.images.length === 0) return false;
      if (rowFilter === 'no_photos' && r.images.length > 0) return false;
      if (q) {
        const hay = `${r.name} ${r.brandLabel} ${r.detectedBrandName} ${r.subcategoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, rowFilter, rowSearch, requirePhotoForImport]);

  const buildDiagnosticReportText = () => {
    const dateStr = new Date().toLocaleString('fr-FR');
    const lines: string[] = [
      `=== RAPPORT DE CONTRÔLE IMPORT · MAISON NAY PARFUMS ===`,
      `Rayon : ${sectionTitle}`,
      `Date : ${dateStr}`,
      `Résumé : ${importableRows.length} prêt(s) · ${blockedRowsReport.length} non ajoutable(s) · ${unresolvedPhotos.length} photo(s) non reconnue(s)/ambiguë(s)`,
      '',
    ];

    if (blockedRowsReport.length > 0) {
      lines.push(`--- PARFUMS IMPOSSIBLES À AJOUTER (${blockedRowsReport.length}) ---`);
      blockedRowsReport.forEach((entry, i) => {
        lines.push(`${i + 1}. ${entry.row.name}`);
        lines.push(`   Marque : ${entry.row.brandLabel || entry.row.detectedBrandName || 'Inconnue'}`);
        lines.push(`   Problème : ${entry.reasons.join(' | ')}`);
      });
      lines.push('');
    }

    if (unresolvedPhotos.length > 0) {
      lines.push(`--- PHOTOS NON CLASSÉES / AMBIGUËS (${unresolvedPhotos.length}) ---`);
      unresolvedPhotos.forEach((p, i) => {
        lines.push(
          `${i + 1}. ${p.fileName} [${p.status === 'ambiguous' ? 'AMBIGUË' : 'HORS LISTE'}]`
        );
        lines.push(`   Étiquette détectée : ${p.observedLabel}`);
        lines.push(`   Raison : ${p.reason}`);
      });
      lines.push('');
    }

    if (importableRows.length > 0) {
      lines.push(`--- PARFUMS PRÊTS & COMPLETS (${importableRows.length}) ---`);
      importableRows.forEach((r, i) => {
        lines.push(
          `${i + 1}. ${r.name} (${r.brandLabel || r.brand}) — ${r.images.length} photo(s) · ${r.price} MAD`
        );
      });
    }

    return lines.join('\n');
  };

  const handleCopyDiagnosticReport = async () => {
    try {
      await navigator.clipboard.writeText(buildDiagnosticReportText());
      setReportCopied(true);
      setTimeout(() => setReportCopied(false), 2400);
    } catch {
      alert('Impossible de copier dans le presse-papiers.');
    }
  };

  const handleDownloadDiagnosticReport = () => {
    const text = buildDiagnosticReportText();
    const blob = new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-import-${sectionType}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canCreateBatch =
    importableRows.length > 0 && !isSubmitting && !isAnalyzingAi && !isLinkingPhotos;

  const handleSubmitBulk = async () => {
    if (!canCreateBatch) return;
    setIsSubmitting(true);
    try {
      const targetRows = importableRows;
      const targetIdSet = new Set(targetRows.map((r) => r.tempId));
      const skippedCount = validNamedRows.length - targetRows.length;

      const res = await fetch('/api/admin/products/bulk-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionType,
          defaultPublished: !createAsDraft,
          autoEnrichCopy,
          strictBrand: true,
          items: targetRows.map((r) => ({
            name: r.name.trim(),
            brand: r.brand,
            brandLabel: r.brandLabel,
            gender: r.gender,
            price: r.price,
            originalPrice: r.originalPrice === '' ? null : r.originalPrice,
            stock: r.stock,
            size: r.size,
            subcategory:
              sectionType === 'coffrets'
                ? 'coffrets'
                : sectionType === 'master-copier'
                ? 'master-copier'
                : getBaseSubcategoryFromFamily(r.subcategoryLabel, 'floral'),
            subcategoryLabel: r.subcategoryLabel,
            perfectSeason: r.perfectSeason,
            tagline: r.tagline,
            description: r.description,
            longDescription: r.longDescription,
            notes: r.notes,
            images: r.images.map((i) => i.url),
            published: !createAsDraft,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de l'import");
      }
      if (data.failedCount > 0 && data.createdCount === 0) {
        throw new Error(data.failed?.[0]?.error || 'Aucun produit créé.');
      }

      const createdCount = data.createdCount || targetRows.length;
      onImported(createdCount, !createAsDraft);

      // If some perfumes were skipped (e.g. missing photo/brand), keep ONLY the skipped ones + open the Audit Report so the user knows exact remaining issues!
      if (skippedCount > 0 || unresolvedPhotos.length > 0) {
        setRows((prev) => prev.filter((r) => !targetIdSet.has(r.tempId)));
        setPostImportBanner({
          createdCount,
          skippedCount,
          published: !createAsDraft,
        });
        setReportPanelExpanded(true);
        setRowFilter('all');
      } else {
        setRows([]);
        setStagedFiles([]);
        setAiInstructions('');
        setUnresolvedPhotos([]);
        setPostImportBanner(null);
        setCsvSummary(null);
        onClose();
      }
    } catch (error: any) {
      alert(error?.message || "Erreur lors de l'import en masse");
    } finally {
      setIsSubmitting(false);
    }
  };

  const uniqueFoldersCount = useMemo(() => {
    const folders = new Set(stagedFiles.map((f) => f.folderName).filter(Boolean));
    return folders.size;
  }, [stagedFiles]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const modalNode = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-2 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmitting && !isAnalyzingAi && onClose()}
            className="fixed inset-0 bg-[#030712]/82 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="relative z-10 w-full max-w-6xl max-h-[94vh] flex flex-col rounded-3xl bg-white dark:bg-[#0b0f18] border border-slate-200 dark:border-white/[0.1] shadow-[0_32px_100px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0e131f] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                  <UploadCloud size={19} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                      Import de catalogue · {sectionTitle}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                      Multi-photos &amp; CSV
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                    Importez un dossier, une archive .ZIP ou un fichier CSV : les visuels (flacon, boîte) et les fiches produits sont classés automatiquement.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting || isAnalyzingAi}
                className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Mode Tabs + Defaults */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08]">
                  {[
                    { id: 'ai' as const, label: '1. Dossier / Archive .ZIP', icon: FolderOpen },
                    { id: 'paste' as const, label: '2. Liste / CSV', icon: ClipboardList },
                    { id: 'grid' as const, label: '3. Saisie Rapide', icon: FileSpreadsheet },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = mode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMode(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0ea5e9] text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon size={14} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Default Values */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Défauts :
                  </span>
                  <input
                    type="number"
                    value={batchPrice}
                    onChange={(e) => setBatchPrice(Number(e.target.value) || 0)}
                    className="w-18 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0d1527] border border-slate-200 dark:border-white/10 font-mono font-bold text-xs text-slate-900 dark:text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    title="Prix par défaut (MAD)"
                  />
                  <input
                    type="number"
                    value={batchOriginalPrice}
                    onChange={(e) =>
                      setBatchOriginalPrice(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className="w-18 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0d1527] border border-slate-200 dark:border-white/10 font-mono text-xs text-rose-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    title="Ancien prix barré"
                    placeholder="Barré"
                  />
                  <input
                    type="number"
                    value={batchStock}
                    onChange={(e) => setBatchStock(Number(e.target.value) || 0)}
                    className="w-14 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0d1527] border border-slate-200 dark:border-white/10 font-mono font-bold text-xs text-slate-900 dark:text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    title="Stock par défaut"
                  />
                  <input
                    type="text"
                    value={batchSize}
                    onChange={(e) => setBatchSize(e.target.value)}
                    className="w-18 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0d1527] border border-slate-200 dark:border-white/10 font-mono text-xs"
                    title="Format par défaut"
                  />
                  <select
                    value={batchGender}
                    onChange={(e) => setBatchGender(e.target.value as 'men' | 'women' | 'unisex')}
                    className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0d1527] border border-slate-200 dark:border-white/10 text-xs font-semibold"
                  >
                    <option value="unisex">Unisex</option>
                    <option value="men">Homme</option>
                    <option value="women">Femme</option>
                  </select>
                </div>
              </div>

              {/* TAB 1: AI FOLDER / ZIP + FREEFORM INFO WORKSPACE */}
              {mode === 'ai' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  {/* Left: Folder / ZIP / Multi-Photo Drop Zone */}
                  <div className="lg:col-span-6 flex flex-col gap-3">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={async (e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.items?.length) {
                          const collected = await collectDroppedEntries(e.dataTransfer.items);
                          await ingestFilesWithPaths(collected);
                        }
                      }}
                      className={`flex-1 rounded-2xl border-2 border-dashed p-5 text-center flex flex-col items-center justify-center transition-all ${
                        isDragging
                          ? 'border-[#0ea5e9] bg-sky-500/12 scale-[0.995]'
                          : 'border-slate-300 dark:border-white/[0.12] bg-slate-50/70 dark:bg-[#070a11] hover:border-[#0ea5e9]/60'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center mb-3">
                        <UploadCloud size={24} />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Déposez votre dossier complet ou archive .ZIP
                      </h3>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                        Regroupe et classe automatiquement les <strong>2 à 3+ photos par parfum</strong> (
                        <span className="text-[#0ea5e9] font-semibold">1. Flacon</span>,{' '}
                        <span className="text-[#0ea5e9] font-semibold">2. Flacon + Boîte</span>,{' '}
                        <span className="text-[#0ea5e9] font-semibold">3. Packaging</span>) y compris en sous-dossiers.
                      </p>

                      {/* 3 Direct Picker Buttons */}
                      <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                        <button
                          type="button"
                          onClick={() => folderInputRef.current?.click()}
                          className="h-9 px-3.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <FolderOpen size={14} />
                          <span>Choisir un Dossier</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => zipInputRef.current?.click()}
                          className="h-9 px-3.5 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Archive size={14} className="text-[#0ea5e9]" />
                          <span>Importer .ZIP</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => photosInputRef.current?.click()}
                          className="h-9 px-3 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ImagePlus size={14} className="text-[#0ea5e9]" />
                          <span>Photos</span>
                        </button>
                      </div>

                      {/* Hidden Inputs */}
                      <input
                        ref={folderInputRef}
                        type="file"
                        multiple
                        {...({ webkitdirectory: '', directory: '' } as any)}
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files?.length) {
                            const list = Array.from(e.target.files).map((f: any) => ({
                              file: f,
                              relativePath: f.webkitRelativePath || f.name,
                            }));
                            await ingestFilesWithPaths(list);
                            e.target.value = '';
                          }
                        }}
                      />
                      <input
                        ref={zipInputRef}
                        type="file"
                        accept=".zip,application/zip"
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files?.length) {
                            const list = Array.from(e.target.files).map((f) => ({
                              file: f,
                              relativePath: f.name,
                            }));
                            await ingestFilesWithPaths(list);
                            e.target.value = '';
                          }
                        }}
                      />
                      <input
                        ref={photosInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files?.length) {
                            const list = Array.from(e.target.files).map((f) => ({
                              file: f,
                              relativePath: f.name,
                            }));
                            await ingestFilesWithPaths(list);
                            e.target.value = '';
                          }
                        }}
                      />
                    </div>

                    {/* Staged Files Summary Strip */}
                    {stagedFiles.length > 0 && (
                      <div className="rounded-2xl p-3 bg-sky-500/[0.07] border border-sky-400/25 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex -space-x-2 shrink-0">
                            {stagedFiles.slice(0, 5).map((sf) => (
                              <img
                                key={sf.fileId}
                                src={sf.objectUrl}
                                alt={sf.fileName}
                                className="w-8 h-8 rounded-lg object-cover border-2 border-white dark:border-[#090f1e]"
                              />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {stagedFiles.length} photo{stagedFiles.length > 1 ? 's' : ''} prête
                              {stagedFiles.length > 1 ? 's' : ''}
                              {uniqueFoldersCount > 0
                                ? ` · ${uniqueFoldersCount} dossier${uniqueFoldersCount > 1 ? 's' : ''}`
                                : ''}
                            </p>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                              Prêtes pour regroupement &amp; classement automatique
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStagedFiles([])}
                          className="text-[11px] font-bold text-rose-500 hover:underline shrink-0 cursor-pointer"
                        >
                          Vider
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right: Freeform Perfume Info Prompt Box */}
                  <div className="lg:col-span-6 rounded-2xl p-4 border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0e131f] flex flex-col justify-between gap-3">
                    <div className="space-y-2 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <FileText size={14} className="text-[#0ea5e9]" />
                          <span>Informations sur vos parfums (texte libre)</span>
                        </label>
                        <span className="text-[10px] font-semibold text-slate-400">
                          FR / EN / Darija / WhatsApp
                        </span>
                      </div>
                      <textarea
                        rows={6}
                        value={aiInstructions}
                        onChange={(e) => setAiInstructions(e.target.value)}
                        placeholder={`Collez ici vos informations (prix, stock, tailles, marques, notes, descriptions) :\n\nEx:\n- Dior Sauvage Elixir : 350 DH, ancien prix 500, stock 15, Homme, 100ml, notes cannelle lavande bois de santal\n- Initio Side Effect : 390 DH, stock 8, Unisex, 90ml\n- YSL Libre Intense : 350 DH, Femme, 90ml, stock 12\n\n(Ou laissez vide si les noms de dossiers/photos suffisent)`}
                        className="flex-1 w-full rounded-xl p-3 bg-white dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs leading-relaxed focus:outline-none focus:border-[#0ea5e9] resize-none"
                      />
                      {extractedInfoNotice && (
                        <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <Check size={12} strokeWidth={3} />
                          <span>{extractedInfoNotice}</span>
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isAnalyzingAi || (stagedFiles.length === 0 && !aiInstructions.trim())}
                      onClick={handleRunAiAnalysis}
                      className="w-full h-11 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs sm:text-[13px] font-bold shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
                    >
                      {isAnalyzingAi ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          <span>{aiStageText || 'Analyse en cours...'}</span>
                        </>
                      ) : (
                        <>
                          <Layers size={15} />
                          <span>
                            Analyser et préparer les fiches
                            {stagedFiles.length > 0 ? ` (${stagedFiles.length} photos)` : ''}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: SMART CSV / TABLE IMPORTER */}
              {mode === 'paste' && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file && /\.(csv|txt|tsv)$/i.test(file.name)) {
                      parsePasteLines(await file.text());
                    }
                  }}
                  className={`rounded-2xl p-4 sm:p-5 border transition-all space-y-3 ${
                    isDragging
                      ? 'border-[#0ea5e9] bg-sky-500/10'
                      : 'border-slate-200 dark:border-sky-400/20 bg-slate-50/70 dark:bg-[#0d1527]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                          Importer un fichier .CSV structuré ou coller une liste
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/25">
                          Auto-détection colonnes RFC-4180
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Détecte automatiquement : <span className="font-semibold text-slate-700 dark:text-slate-200">Nom, Tagline, Marque, Genre, Famille, Saison, Notes (Tête/Cœur/Fond), Description, Prix, Stock, Fichier(s) Photo</span> — ou format rapide <span className="font-mono">Nom | Prix | Genre | Stock</span>.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadCsvTemplate}
                        className="h-8 px-3 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-sky-400/40"
                      >
                        <Download size={12} />
                        <span>Modèle CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => csvFileInputRef.current?.click()}
                        className="h-8 px-3.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <FileSpreadsheet size={12} />
                        <span>Importer .CSV</span>
                      </button>
                      <input
                        ref={csvFileInputRef}
                        type="file"
                        accept=".csv,.txt,.tsv"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) parsePasteLines(await f.text());
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Glissez-déposez un fichier .CSV ici, cliquez « Importer .CSV », ou collez votre tableau :\n${defaults.placeholder}`}
                    className="w-full rounded-xl p-3 bg-white dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs font-mono focus:outline-none focus:border-[#0ea5e9]"
                  />
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] text-slate-400">
                      Astuce : les guillemets, virgules dans les notes/descriptions et accents UTF-8 sont gérés automatiquement.
                    </span>
                    <button
                      type="button"
                      disabled={!pasteText.trim()}
                      onClick={() => parsePasteLines(pasteText)}
                      className="h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Plus size={14} />
                      <span>Analyser &amp; Ajouter au tableau</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: RAPID GRID */}
              {mode === 'grid' && (
                <div className="rounded-2xl p-4 border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0d1527]/70 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Ajoutez plusieurs lignes vides pour saisir rapidement en mode tableur.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddBlankRows(1)}
                      className="h-8 px-3 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-bold cursor-pointer"
                    >
                      + 1 ligne
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddBlankRows(5)}
                      className="h-8 px-3.5 rounded-xl bg-[#0ea5e9] text-white text-xs font-bold cursor-pointer"
                    >
                      + 5 lignes rapides
                    </button>
                  </div>
                </div>
              )}

              {/* WARNING NOTICE (if fallback was used) */}
              {aiWarning && (
                <div className="px-4 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-400/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{aiWarning}</span>
                </div>
              )}

              {/* POST-IMPORT PARTIAL SUCCESS SUMMARY BANNER */}
              {postImportBanner && (
                <div className="rounded-2xl p-4 border-2 border-emerald-500/40 bg-emerald-500/[0.08] dark:bg-[#091c17] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/35 text-emerald-500 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                        {postImportBanner.createdCount} parfum{postImportBanner.createdCount > 1 ? 's' : ''}{' '}
                        {postImportBanner.published ? 'publié(s)' : 'enregistré(s) en brouillon'} avec succès !
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {postImportBanner.skippedCount > 0
                          ? `${postImportBanner.skippedCount} parfum${postImportBanner.skippedCount > 1 ? 's' : ''} n'ont PAS été ajoutés (sans photo ou marque absente). Consultez le rapport de contrôle ci-dessous pour les corriger ou copier la liste.`
                          : 'Consultez les photos restantes dans le rapport ci-dessous ou fermez la fenêtre.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyDiagnosticReport}
                      className="h-8 px-3 rounded-xl bg-white dark:bg-white/10 border border-emerald-500/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {reportCopied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      <span>{reportCopied ? 'Rapport copié !' : 'Copier le rapport'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-8 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Terminer
                    </button>
                  </div>
                </div>
              )}

              {/* PHOTO MATCHER BAR */}
              {rows.length > 0 && (
                <div className="rounded-2xl p-4 border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0e131f] space-y-3">
                  {csvSummary && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-bold">
                          <CheckCircle2 size={13} />
                          <span>{readyRowsCount}/{validNamedRows.length} parfums complets</span>
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Colonnes mappées :{' '}
                          <span className="text-slate-900 dark:text-white font-bold">
                            {csvSummary.mappedColumns.join(' · ')}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={async (e) => {
                      e.preventDefault();
                      if (e.dataTransfer.items?.length) {
                        const collected = await collectDroppedEntries(e.dataTransfer.items);
                        await handleAutoMatchPhotoFiles(collected);
                      }
                    }}
                    className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                        {isLinkingPhotos ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Camera size={17} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {isLinkingPhotos
                              ? photoLinkProgress
                              : rowsWithoutPhotosCount === 0
                              ? `Toutes les fiches disposent d'au moins 1 photo (${rowsWithPhotosCount}/${rows.length})`
                              : `Associer vos photos aux fiches (${rowsWithPhotosCount}/${rows.length} avec photo)`}
                          </p>
                          <span className="px-2 py-0.5 rounded-md text-[9.5px] font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                            Flacons &amp; boîtes
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {photoLinkResult ||
                            (totalExpectedPhotoFiles > 0
                              ? `Déposez votre dossier ou archive .ZIP de photos : correspondance exacte CSV et lecture visuelle automatique des flacons. Les fiches incomplètes apparaissent dans le contrôle ci-dessous.`
                              : `Déposez un dossier, une archive .ZIP ou des images : chaque visuel est associé au produit correspondant et toute ambiguïté est signalée ci-dessous.`)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isLinkingPhotos}
                        onClick={() => photoLinkFolderRef.current?.click()}
                        className="h-8 px-3 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                      >
                        <FolderOpen size={12} />
                        <span>Dossier photos</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLinkingPhotos}
                        onClick={() => photoLinkZipRef.current?.click()}
                        className="h-8 px-3 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Archive size={12} className="text-[#0ea5e9]" />
                        <span>Archive .ZIP</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLinkingPhotos}
                        onClick={() => photoLinkFilesRef.current?.click()}
                        className="h-8 px-3 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <ImagePlus size={12} className="text-[#0ea5e9]" />
                        <span>Photos</span>
                      </button>
                      <input
                        ref={photoLinkFolderRef}
                        type="file"
                        multiple
                        {...({ webkitdirectory: '', directory: '' } as any)}
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files?.length) {
                            const list = Array.from(e.target.files).map((f: any) => ({
                              file: f,
                              relativePath: f.webkitRelativePath || f.name,
                            }));
                            await handleAutoMatchPhotoFiles(list);
                            e.target.value = '';
                          }
                        }}
                      />
                      <input
                        ref={photoLinkZipRef}
                        type="file"
                        accept=".zip,application/zip"
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files?.length) {
                            const list = Array.from(e.target.files).map((f) => ({
                              file: f,
                              relativePath: f.name,
                            }));
                            await handleAutoMatchPhotoFiles(list);
                            e.target.value = '';
                          }
                        }}
                      />
                      <input
                        ref={photoLinkFilesRef}
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files?.length) {
                            const list = Array.from(e.target.files).map((f) => ({
                              file: f,
                              relativePath: f.name,
                            }));
                            await handleAutoMatchPhotoFiles(list);
                            e.target.value = '';
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PRE-IMPORT QUALITY AUDIT REPORT (Sculpted Obsidian — Zero Amber/Yellow) */}
              {rows.length > 0 &&
                (hasRunPhotoAi ||
                  unresolvedPhotos.length > 0 ||
                  (requirePhotoForImport && rowsWithoutPhotosCount > 0)) && (
                  <div className="rounded-2xl p-4 border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0e131f] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/12 border border-indigo-400/25 text-indigo-500 dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <FileText size={17} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              Contrôle avant import
                            </h3>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold">
                              {importableRows.length} prêt{importableRows.length > 1 ? 's' : ''}
                            </span>
                            {blockedRowsReport.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-600 dark:text-rose-300 text-[10px] font-bold">
                                {blockedRowsReport.length} incomplet{blockedRowsReport.length > 1 ? 's' : ''}
                              </span>
                            )}
                            {unresolvedPhotos.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">
                                {unresolvedPhotos.length} photo{unresolvedPhotos.length > 1 ? 's' : ''} à vérifier
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Les fiches sans photo ou sans marque sont isolées ci-dessous avant enregistrement.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyDiagnosticReport}
                          className="h-8 px-2.5 rounded-xl bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-sky-400/50"
                        >
                          {reportCopied ? (
                            <Check size={12} className="text-emerald-500" />
                          ) : (
                            <Copy size={12} />
                          )}
                          <span>{reportCopied ? 'Copié' : 'Copier rapport'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadDiagnosticReport}
                          className="h-8 px-2.5 rounded-xl bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-sky-400/50"
                        >
                          <Download size={12} />
                          <span>Télécharger .txt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportPanelExpanded((p) => !p)}
                          className="h-8 px-2.5 rounded-xl bg-indigo-500/12 border border-indigo-400/25 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{reportPanelExpanded ? 'Réduire' : 'Voir détails'}</span>
                          {reportPanelExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      </div>
                    </div>

                    {reportPanelExpanded && (
                      <div className="space-y-3 pt-1">
                        {/* Section A: Ambiguous / Unrecognized Photos */}
                        {unresolvedPhotos.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                              Photos à vérifier manuellement ({unresolvedPhotos.length})
                            </p>
                            <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                              {unresolvedPhotos.map((issue) => (
                                <div
                                  key={issue.issueId}
                                  className="p-2.5 rounded-xl bg-white dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <img
                                      src={issue.objectUrl}
                                      alt={issue.fileName}
                                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-white/15 shrink-0 bg-white"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                                            issue.status === 'ambiguous'
                                              ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                          }`}
                                        >
                                          {issue.status === 'ambiguous'
                                            ? `Ambiguë (${issue.confidence}%)`
                                            : 'Non reconnue / Hors liste'}
                                        </span>
                                        <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                                          {issue.fileName}
                                        </span>
                                        {issue.observedLabel &&
                                          issue.observedLabel !== issue.fileName && (
                                            <span className="text-[10.5px] text-sky-600 dark:text-sky-300 font-semibold truncate">
                                              · Lu : « {issue.observedLabel} »
                                            </span>
                                          )}
                                      </div>
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                        {issue.reason}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    {issue.candidateRowIds.slice(0, 2).map((candId) => {
                                      const candRow = rows.find((r) => r.tempId === candId);
                                      if (!candRow) return null;
                                      return (
                                        <button
                                          key={candId}
                                          type="button"
                                          disabled={assigningIssueId === issue.issueId}
                                          onClick={() => handleAssignUnresolvedPhoto(issue, candId)}
                                          className="h-7 px-2.5 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 max-w-[180px] truncate"
                                          title={`Assigner à ${candRow.name}`}
                                        >
                                          {assigningIssueId === issue.issueId ? (
                                            <Loader2 size={11} className="animate-spin shrink-0" />
                                          ) : (
                                            <Link2 size={11} className="shrink-0" />
                                          )}
                                          <span className="truncate">{candRow.name}</span>
                                        </button>
                                      );
                                    })}

                                    <select
                                      defaultValue=""
                                      disabled={assigningIssueId === issue.issueId}
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          handleAssignUnresolvedPhoto(issue, e.target.value);
                                          e.target.value = '';
                                        }
                                      }}
                                      className="h-7 px-2 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/15 text-[10.5px] font-bold max-w-[175px] cursor-pointer"
                                    >
                                      <option value="" disabled>
                                        Assigner à un parfum...
                                      </option>
                                      {rows.map((r) => (
                                        <option key={r.tempId} value={r.tempId}>
                                          {r.images.length === 0 ? '[Sans photo] ' : '[OK] '}
                                          {r.name}
                                        </option>
                                      ))}
                                    </select>

                                    <button
                                      type="button"
                                      onClick={() => handleDismissUnresolvedPhoto(issue)}
                                      className="h-7 px-2 rounded-lg text-[10.5px] font-bold text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                      title="Ignorer cette photo"
                                    >
                                      Ignorer
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Section B: Perfumes That Cannot Be Added Yet (Missing Photo / Brand) */}
                        {blockedRowsReport.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                              Parfums impossibles à ajouter pour l&apos;instant ({blockedRowsReport.length})
                            </p>
                            <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                              {blockedRowsReport.map(({ row, reasons }) => (
                                <div
                                  key={row.tempId}
                                  className="px-3 py-2 rounded-xl bg-white/95 dark:bg-[#0f1320] border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                      {row.name}
                                    </p>
                                    <p className="text-[11px] text-rose-600 dark:text-rose-300">
                                      {reasons.join(' · ')}
                                    </p>
                                  </div>

                                  {row.images.length === 0 && (
                                    <label className="h-7 px-2.5 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0">
                                      {row.uploading ? (
                                        <Loader2 size={11} className="animate-spin" />
                                      ) : (
                                        <ImagePlus size={11} />
                                      )}
                                      <span>+ Ajouter photo</span>
                                      <input
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          if (e.target.files?.length) {
                                            handleAddPhotoToRow(row.tempId, e.target.files);
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

              {/* 🚨 STRICT BRAND PROBLEM-SOLVER CENTER (COMPACT, SCROLLABLE & COLLAPSIBLE) */}
              {missingBrandGroups.length > 0 && (
                <div className="rounded-2xl p-4 border border-rose-500/40 bg-rose-500/[0.05] dark:bg-[#190a10]/90 space-y-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/35 text-rose-500 flex items-center justify-center shrink-0">
                        <ShieldAlert size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-extrabold text-rose-600 dark:text-rose-300">
                          {missingBrandGroups.length} marque{missingBrandGroups.length > 1 ? 's' : ''} manquante{missingBrandGroups.length > 1 ? 's' : ''} · {unresolvedRowsCount} parfum{unresolvedRowsCount > 1 ? 's' : ''} bloqué{unresolvedRowsCount > 1 ? 's' : ''}
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">
                          Créez les marques absentes en 1 clic ou associez-les à une marque de votre base avant d&apos;enregistrer.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {missingBrandGroups.filter((g) => !g.isUnknown).length > 1 && (
                        <button
                          type="button"
                          disabled={creatingBrandKey !== null}
                          onClick={async () => {
                            for (const grp of missingBrandGroups) {
                              if (!grp.isUnknown) {
                                await handleCreateMissingBrand(grp);
                              }
                            }
                          }}
                          className="h-8 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus size={12} strokeWidth={3} />
                          <span>
                            Tout créer ({missingBrandGroups.filter((g) => !g.isUnknown).length})
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBrandPanelExpanded((p) => !p)}
                        className="h-8 px-2.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-rose-500/25 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{brandPanelExpanded ? 'Réduire' : 'Afficher'}</span>
                        {brandPanelExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>

                  {brandPanelExpanded && (
                    <div className="space-y-2 max-h-[215px] overflow-y-auto pr-1">
                      {missingBrandGroups.map((grp) => {
                        const previewNames =
                          grp.productNames.length <= 3
                            ? grp.productNames.join(', ')
                            : `${grp.productNames.slice(0, 3).join(', ')} +${grp.productNames.length - 3} autres`;
                        return (
                          <div
                            key={grp.key}
                            className="p-2.5 sm:p-3 rounded-xl bg-white/95 dark:bg-[#11080d] border border-rose-500/25 flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10.5px] font-extrabold">
                                  {grp.isUnknown
                                    ? 'Marque non détectée'
                                    : `Marque absente : « ${grp.detectedName} »`}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                                  {grp.productNames.length} parfum{grp.productNames.length > 1 ? 's' : ''} : {previewNames}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {!grp.isUnknown && (
                                <button
                                  type="button"
                                  disabled={creatingBrandKey === grp.key}
                                  onClick={() => handleCreateMissingBrand(grp)}
                                  className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                >
                                  {creatingBrandKey === grp.key ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <Plus size={12} strokeWidth={3} />
                                  )}
                                  <span>Créer « {grp.detectedName} » &amp; lier</span>
                                </button>
                              )}

                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleMapBrandGroup(grp.rowIds, e.target.value);
                                  }
                                }}
                                className="h-8 px-2.5 rounded-xl bg-slate-50 dark:bg-[#0d1527] border border-slate-200 dark:border-white/15 text-[11px] font-bold cursor-pointer"
                              >
                                <option value="" disabled>
                                  Ou associer à...
                                </option>
                                {localBrands.map((b) => (
                                  <option key={b.id} value={b.slug}>
                                    {b.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STRUCTURED MULTI-PHOTO STAGING REVIEW CARDS */}
              {rows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Layers size={15} className="text-[#0ea5e9]" />
                      <h3 className="text-xs sm:text-sm font-bold">
                        Fiches prêtes à importer ({rows.length})
                      </h3>
                      {aiSourceBadge && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold">
                          {aiSourceBadge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={handleApplyDefaultsToAllRows}
                        className="h-7 px-2.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/25 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Appliquer le prix, ancien prix, stock et format par défaut à toutes les fiches"
                      >
                        <SlidersHorizontal size={11} />
                        <span>Appliquer défauts ({batchPrice} MAD · {batchStock}u · {batchSize})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRows([]);
                          setCsvSummary(null);
                          setPhotoLinkResult(null);
                          setUnresolvedPhotos([]);
                          setPostImportBanner(null);
                          setHasRunPhotoAi(false);
                        }}
                        className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        Tout effacer
                      </button>
                    </div>
                  </div>

                  {/* Filter Pills + Search */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'all' as const, label: `Tous (${rows.length})` },
                        { id: 'ready' as const, label: `Prêts (${readyRowsCount})` },
                        ...(blockedRowsReport.length > 0
                          ? [{ id: 'blocked' as const, label: `Bloqués (${blockedRowsReport.length})` }]
                          : []),
                        { id: 'with_photos' as const, label: `Avec photo (${rowsWithPhotosCount})` },
                        {
                          id: 'no_photos' as const,
                          label: `Sans photo (${rows.length - rowsWithPhotosCount})`,
                        },
                      ].map((pill) => {
                        const active = rowFilter === pill.id;
                        return (
                          <button
                            key={pill.id}
                            type="button"
                            onClick={() => setRowFilter(pill.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              active
                                ? pill.id === 'blocked'
                                  ? 'bg-rose-600 text-white border-rose-500'
                                  : 'bg-[#0ea5e9] text-white border-[#0ea5e9]'
                                : 'bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-sky-400/40'
                            }`}
                          >
                            {pill.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                      <Search
                        size={13}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={rowSearch}
                        onChange={(e) => setRowSearch(e.target.value)}
                        placeholder="Filtrer un parfum ou marque..."
                        className="w-full h-8 pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#0ea5e9]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {filteredRows.map((row) => {
                      const isBrandBlocked = row.brandStatus !== 'matched' || !row.brand;
                      const hasNotes =
                        row.notes.top.length > 0 ||
                        row.notes.heart.length > 0 ||
                        row.notes.base.length > 0;
                      const isCustomFamily =
                        row.subcategoryLabel &&
                        row.subcategoryLabel !== defaults.family &&
                        !ALL_OLFACTIVE_OPTIONS.includes(row.subcategoryLabel);
                      const pendingPhotoNames = (row.expectedPhotoNames || []).filter(
                        (fn) =>
                          !row.images.some(
                            (img) => (img.fileName || '').toLowerCase() === fn.toLowerCase()
                          )
                      );
                      return (
                        <div
                          key={row.tempId}
                          className={`rounded-2xl p-4 border transition-all space-y-3 ${
                            isBrandBlocked
                              ? 'bg-rose-500/[0.04] dark:bg-[#190b11] border-rose-500/40'
                              : 'bg-white dark:bg-[#0e131f] border-slate-200/90 dark:border-white/[0.08]'
                          }`}
                        >
                          {/* Top Row: Multi-Photo Strip + Core Fields */}
                          <div className="flex flex-col lg:flex-row gap-4">
                            {/* Multi-Image Ordered Strip (Flacon + Duo + Packaging!) */}
                            <div className="lg:w-64 shrink-0 space-y-1.5">
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                <span>Photos ({row.images.length})</span>
                                <span className="text-[#0ea5e9]">#1 = Principale</span>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                {row.images.map((img, imgIdx) => (
                                  <div
                                    key={img.id}
                                    className={`relative w-16 h-18 rounded-xl border overflow-hidden group bg-slate-50 dark:bg-[#070b15] ${
                                      imgIdx === 0
                                        ? 'border-[#0ea5e9] ring-1 ring-[#0ea5e9]/35'
                                        : 'border-slate-200 dark:border-white/15'
                                    }`}
                                  >
                                    <Image
                                      src={img.url}
                                      alt={img.role}
                                      fill
                                      sizes="64px"
                                      className="object-cover"
                                    />
                                      {img.matchMethod && img.matchMethod !== 'manual' && (
                                        <span
                                          className="absolute top-0.5 right-0.5 px-1 rounded bg-emerald-600/90 text-white text-[7.5px] font-bold leading-tight"
                                          title={
                                            img.matchMethod === 'exact_filename'
                                              ? 'Fichier CSV exact (100%)'
                                              : `Confiance visuelle (${img.matchConfidence ?? 95}%)`
                                          }
                                        >
                                          {img.matchMethod === 'exact_filename'
                                            ? 'CSV'
                                            : `${img.matchConfidence ?? 95}%`}
                                        </span>
                                      )}
                                    <span className="absolute bottom-0 inset-x-0 bg-black/70 text-white text-[8.5px] font-bold text-center py-0.5 truncate px-0.5">
                                      {imgIdx + 1} · {ROLE_LABELS[img.role]}
                                    </span>

                                    {/* Reorder & Remove Hover Controls */}
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-0.5">
                                      {imgIdx > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => moveRowImage(row.tempId, imgIdx, -1)}
                                          className="p-1 rounded bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                                          title="Déplacer avant"
                                        >
                                          <ChevronLeft size={11} />
                                        </button>
                                      )}
                                      {imgIdx < row.images.length - 1 && (
                                        <button
                                          type="button"
                                          onClick={() => moveRowImage(row.tempId, imgIdx, 1)}
                                          className="p-1 rounded bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                                          title="Déplacer après"
                                        >
                                          <ChevronRight size={11} />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => removeRowImage(row.tempId, img.id)}
                                        className="p-1 rounded bg-rose-600/80 hover:bg-rose-500 text-white cursor-pointer"
                                        title="Retirer photo"
                                      >
                                        <X size={11} />
                                      </button>
                                    </div>
                                  </div>
                                ))}

                                {/* Add Extra Photo Slot */}
                                <label className="w-14 h-18 rounded-xl border-2 border-dashed border-slate-300 dark:border-white/15 hover:border-[#0ea5e9] flex flex-col items-center justify-center text-slate-400 hover:text-[#0ea5e9] cursor-pointer transition-colors">
                                  {row.uploading ? (
                                    <Loader2 size={14} className="animate-spin text-[#0ea5e9]" />
                                  ) : (
                                    <>
                                      <ImagePlus size={14} />
                                      <span className="text-[8.5px] font-bold mt-0.5">+ Photo</span>
                                    </>
                                  )}
                                  <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      if (e.target.files?.length) {
                                        handleAddPhotoToRow(row.tempId, e.target.files);
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>

                            {/* Structured Editable Fields */}
                            <div className="flex-1 min-w-0 grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                              <div className="col-span-2 sm:col-span-3">
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Nom du parfum
                                </label>
                                <input
                                  type="text"
                                  value={row.name}
                                  onChange={(e) => updateRow(row.tempId, { name: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs font-bold focus:outline-none focus:border-[#0ea5e9]"
                                />
                              </div>

                              <div className="col-span-2 sm:col-span-3">
                                <label className="flex items-center justify-between text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  <span>Marque (Strict DB)</span>
                                  {isBrandBlocked ? (
                                    <span className="text-rose-500">Introuvable</span>
                                  ) : (
                                    <span className="text-emerald-500">Vérifiée ✓</span>
                                  )}
                                </label>
                                <select
                                  value={row.brand}
                                  onChange={(e) => {
                                    const b = localBrands.find((x) => x.slug === e.target.value);
                                    if (b) {
                                      updateRow(row.tempId, {
                                        brand: b.slug,
                                        brandLabel: b.label || b.name,
                                        detectedBrandName: b.name,
                                        brandStatus: 'matched',
                                        brandProblemMessage: null,
                                      });
                                    }
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                                    isBrandBlocked
                                      ? 'bg-rose-500/10 border-rose-500/50 text-rose-600 dark:text-rose-300'
                                      : 'bg-slate-50 dark:bg-[#070b15] border-slate-200 dark:border-white/10'
                                  }`}
                                >
                                  <option value="">
                                    {row.detectedBrandName
                                      ? `Absente : ${row.detectedBrandName}`
                                      : 'Sélectionner une marque...'}
                                  </option>
                                  {localBrands.map((b) => (
                                    <option key={b.id} value={b.slug}>
                                      {b.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Prix (MAD)
                                </label>
                                <input
                                  type="number"
                                  value={row.price}
                                  onChange={(e) =>
                                    updateRow(row.tempId, { price: Number(e.target.value) || 0 })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs font-mono font-bold"
                                />
                              </div>

                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Barré
                                </label>
                                <input
                                  type="number"
                                  value={row.originalPrice}
                                  onChange={(e) =>
                                    updateRow(row.tempId, {
                                      originalPrice:
                                        e.target.value === '' ? '' : Number(e.target.value),
                                    })
                                  }
                                  placeholder="—"
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs font-mono text-rose-500"
                                />
                              </div>

                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Stock
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={row.stock}
                                  onChange={(e) =>
                                    updateRow(row.tempId, { stock: Number(e.target.value) || 0 })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs font-mono font-bold"
                                />
                              </div>

                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Format
                                </label>
                                <input
                                  type="text"
                                  value={row.size}
                                  onChange={(e) => updateRow(row.tempId, { size: e.target.value })}
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs font-mono"
                                />
                              </div>

                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Genre
                                </label>
                                <select
                                  value={row.gender}
                                  onChange={(e) =>
                                    updateRow(row.tempId, {
                                      gender: e.target.value as 'men' | 'women' | 'unisex',
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                >
                                  <option value="women">Femme</option>
                                  <option value="men">Homme</option>
                                  <option value="unisex">Unisex</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Famille
                                </label>
                                <select
                                  value={row.subcategoryLabel}
                                  onChange={(e) =>
                                    updateRow(row.tempId, { subcategoryLabel: e.target.value })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                >
                                  {isCustomFamily && (
                                    <option value={row.subcategoryLabel}>
                                      {row.subcategoryLabel}
                                    </option>
                                  )}
                                  {!ALL_OLFACTIVE_OPTIONS.includes(defaults.family) && (
                                    <option value={defaults.family}>{defaults.family}</option>
                                  )}
                                  {OLFACTIVE_FAMILIES.map((g) => (
                                    <optgroup key={g.group} label={g.group}>
                                      {g.options.map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt}
                                        </option>
                                      ))}
                                    </optgroup>
                                  ))}
                                </select>
                              </div>
                              {/* Compact Status Pills for Notes, Bio & Pending Photo Ref */}
                              <div className="col-span-2 sm:col-span-6 flex flex-wrap items-center gap-1.5 pt-0.5">
                                {hasNotes && (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20 text-[10px] font-semibold">
                                    Pyramide ({row.notes.top.length}/{row.notes.heart.length}/{row.notes.base.length})
                                  </span>
                                )}
                                {row.longDescription && (
                                  <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/20 text-[10px] font-semibold">
                                    Description complète
                                  </span>
                                )}
                                {row.perfectSeason && row.perfectSeason !== 'all' && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                                    {row.perfectSeason}
                                  </span>
                                )}
                                {pendingPhotoNames.length > 0 && (
                                  <span
                                    className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-400/25 text-[10px] font-semibold truncate max-w-[260px]"
                                    title={`Photos attendues : ${pendingPhotoNames.join(', ')}`}
                                  >
                                    Photo CSV attendue : {pendingPhotoNames.join(', ')}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex lg:flex-col items-center justify-end gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  updateRow(row.tempId, { expandedDetails: !row.expandedDetails })
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-[#0284c7] dark:text-[#38bdf8] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="Voir / éditer les notes olfactives et descriptions"
                              >
                                <span>Notes &amp; Bio</span>
                                {row.expandedDetails ? (
                                  <ChevronUp size={12} />
                                ) : (
                                  <ChevronDown size={12} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRow(row.tempId)}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                title="Retirer ce produit"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          {/* Expandable AI-Filled Notes & Description Panel */}
                          {row.expandedDetails && (
                            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Notes de Tête
                                </label>
                                <input
                                  type="text"
                                  value={row.notes.top.join(', ')}
                                  onChange={(e) =>
                                    updateRow(row.tempId, {
                                      notes: {
                                        ...row.notes,
                                        top: e.target.value
                                          .split(',')
                                          .map((s) => s.trim())
                                          .filter(Boolean),
                                      },
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Notes de Cœur
                                </label>
                                <input
                                  type="text"
                                  value={row.notes.heart.join(', ')}
                                  onChange={(e) =>
                                    updateRow(row.tempId, {
                                      notes: {
                                        ...row.notes,
                                        heart: e.target.value
                                          .split(',')
                                          .map((s) => s.trim())
                                          .filter(Boolean),
                                      },
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Notes de Fond
                                </label>
                                <input
                                  type="text"
                                  value={row.notes.base.join(', ')}
                                  onChange={(e) =>
                                    updateRow(row.tempId, {
                                      notes: {
                                        ...row.notes,
                                        base: e.target.value
                                          .split(',')
                                          .map((s) => s.trim())
                                          .filter(Boolean),
                                      },
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                />
                              </div>
                                <div className="md:col-span-2">
                                  <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                    Accroche (Tagline)
                                  </label>
                                  <input
                                    type="text"
                                    value={row.tagline}
                                    onChange={(e) => updateRow(row.tempId, { tagline: e.target.value })}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                    Saison Idéale
                                  </label>
                                  <input
                                    type="text"
                                    value={row.perfectSeason}
                                    onChange={(e) =>
                                      updateRow(row.tempId, { perfectSeason: e.target.value })
                                    }
                                    placeholder="Printemps, Été, Automne, Hiver"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                  />
                                </div>
                              <div className="md:col-span-3">
                                <label className="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">
                                  Description Complète
                                </label>
                                <textarea
                                  rows={2}
                                  value={row.longDescription}
                                  onChange={(e) =>
                                    updateRow(row.tempId, { longDescription: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-6 py-4 border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#070a11] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCreateAsDraft((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                    createAsDraft
                      ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border-indigo-400/30'
                      : 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/30'
                  }`}
                >
                  {createAsDraft ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>
                    {createAsDraft
                      ? 'Statut : Brouillons (Masqués)'
                      : 'Statut : Publiés immédiatement'}
                  </span>
                </button>

                  <button
                    type="button"
                    onClick={() => setRequirePhotoForImport((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                      requirePhotoForImport
                        ? 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/30'
                        : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10'
                    }`}
                    title="Empêche d'ajouter un parfum qui n'a pas encore de photo"
                  >
                    <ShieldCheck size={13} />
                    <span>
                      {requirePhotoForImport
                        ? 'Photo obligatoire'
                        : 'Autoriser sans photo'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoEnrichCopy((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                      autoEnrichCopy
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                        : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <FileText size={13} />
                    <span>Compléter descriptions vides</span>
                    {autoEnrichCopy && <Check size={12} strokeWidth={3} />}
                  </button>
                </div>

                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting || isAnalyzingAi || isLinkingPhotos}
                    className="h-10 px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={!canCreateBatch}
                    onClick={handleSubmitBulk}
                    className={`h-10 px-5 rounded-xl text-white text-xs font-bold shadow-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 whitespace-nowrap ${
                      importableRows.length === 0
                        ? 'bg-rose-600'
                        : 'bg-[#0ea5e9] hover:bg-[#0284c7]'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Création en cours...</span>
                      </>
                    ) : importableRows.length === 0 ? (
                      <>
                        <ShieldAlert size={14} />
                        <span>
                          {validNamedRows.length === 0
                            ? 'Aucun parfum à créer'
                            : requirePhotoForImport && rowsWithoutPhotosCount === validNamedRows.length
                            ? 'Ajoutez les photos pour importer'
                            : `Résolvez ${blockedRowsReport.length} blocage${blockedRowsReport.length > 1 ? 's' : ''}`}
                        </span>
                      </>
                    ) : blockedRowsReport.length > 0 ? (
                      <>
                        <CheckCircle2 size={14} />
                        <span>
                          Importer {importableRows.length} complet{importableRows.length > 1 ? 's' : ''} ({blockedRowsReport.length} exclu{blockedRowsReport.length > 1 ? 's' : ''})
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} />
                        <span>
                          Créer {importableRows.length}{' '}
                          {createAsDraft ? 'brouillon' : 'produit'}
                          {importableRows.length > 1 ? 's' : ''}
                        </span>
                      </>
                    )}
                  </button>
                </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalNode, document.body);
}
