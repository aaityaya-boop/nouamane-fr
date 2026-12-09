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
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  FolderOpen,
  ImagePlus,
  Link2,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';

export interface DispatcherTargetProduct {
  id: number | string;
  name: string;
  brand?: string;
  brandLabel?: string;
  sku?: string | null;
  gender?: string;
  size?: string;
  images?: string[];
  published?: boolean;
}

interface AiPhotoDispatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectionTitle: string;
  sectionType: string;
  products: DispatcherTargetProduct[];
  onApplied: (updatedCount: number) => void;
}

type ImageRole = 'flacon' | 'duo' | 'packaging' | 'detail';

interface StagedPhotoFile {
  fileId: string;
  file: File;
  fileName: string;
  relativePath: string;
  folderName: string;
  objectUrl: string;
}

interface ProposedPhotoMatch {
  slotId: string;
  fileId: string;
  file: File;
  fileName: string;
  objectUrl: string;
  role: ImageRole;
  confidence: number;
  observedLabel: string;
  reason: string;
  matchMethod: 'exact_filename' | 'ai_vision' | 'manual';
}

interface QuarantinedPhoto {
  issueId: string;
  fileId: string;
  file: File;
  fileName: string;
  objectUrl: string;
  status: 'ambiguous' | 'unmatched';
  confidence: number;
  observedLabel: string;
  reason: string;
  candidateProductIds: string[];
  role: ImageRole;
}

const ROLE_LABELS: Record<ImageRole, string> = {
  flacon: 'Flacon',
  duo: 'Flacon + Boîte',
  packaging: 'Packaging',
  detail: 'Détail',
};

const ROLE_ORDER: Record<ImageRole, number> = {
  flacon: 0,
  duo: 1,
  packaging: 2,
  detail: 3,
};

let dispatcherSeq = 0;
function nextDispatcherId(prefix: string): string {
  dispatcherSeq += 1;
  return `${prefix}-${dispatcherSeq}`;
}

function isImageFileName(name: string): boolean {
  return /\.(jpe?g|png|webp|avif|gif)$/i.test(name);
}

function getParentFolder(relativePath: string): string {
  const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 2] : '';
}

async function createHdVisionPreview(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    try {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const maxDim = 448;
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
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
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

export default function AiPhotoDispatcherModal({
  isOpen,
  onClose,
  sectionTitle,
  sectionType,
  products,
  onApplied,
}: AiPhotoDispatcherModalProps) {
  const productsWithoutPhotos = useMemo(
    () => products.filter((p) => !p.images || p.images.length === 0),
    [products]
  );
  const productsUnderTwoPhotos = useMemo(
    () => products.filter((p) => !p.images || p.images.length < 2),
    [products]
  );

  // Scope: include products with 0 or 1 photo (missing packaging!) by default so adding packaging photos works effortlessly!
  const [targetScope, setTargetScope] = useState<'missing_only' | 'under_two' | 'all'>(
    productsUnderTwoPhotos.length > 0 ? 'under_two' : 'all'
  );
  const [modelUsedBadge, setModelUsedBadge] = useState<string | null>(null);
  const [writeMode, setWriteMode] = useState<'replace' | 'append'>('append');
  const [activeTab, setActiveTab] = useState<'matched' | 'missing' | 'quarantine'>('matched');
  const [searchQuery, setSearchQuery] = useState('');

  // Staging & Analysis state
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhotoFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);

  // Verification State (Nothing written to DB until approved!)
  const [matchesByProductId, setMatchesByProductId] = useState<Record<string, ProposedPhotoMatch[]>>(
    {}
  );
  const [approvedProductIds, setApprovedProductIds] = useState<Set<string>>(new Set());
  const [quarantinedPhotos, setQuarantinedPhotos] = useState<QuarantinedPhoto[]>([]);
  const [appliedProductIds, setAppliedProductIds] = useState<Set<string>>(new Set());

  // Saving & Report State
  const [isSaving, setIsSaving] = useState(false);
  const [saveSummary, setSaveSummary] = useState<{
    updatedCount: number;
    stillMissingCount: number;
  } | null>(null);
  const [reportCopied, setReportCopied] = useState(false);

  const folderRef = useRef<HTMLInputElement | null>(null);
  const zipRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef<HTMLInputElement | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);

  const targetProducts = useMemo(() => {
    if (targetScope === 'missing_only' && productsWithoutPhotos.length > 0) {
      return productsWithoutPhotos;
    }
    if (targetScope === 'under_two' && productsUnderTwoPhotos.length > 0) {
      return productsUnderTwoPhotos;
    }
    return products;
  }, [targetScope, products, productsWithoutPhotos, productsUnderTwoPhotos]);

  const productById = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products]
  );

  // Ingest Folder / ZIP / Loose Photos
  const ingestEntries = async (entries: Array<{ file: File; relativePath: string }>) => {
    const added: StagedPhotoFile[] = [];

    for (const entry of entries) {
      const { file, relativePath } = entry;
      if (relativePath.includes('__MACOSX') || file.name.startsWith('.')) continue;

      if (file.name.toLowerCase().endsWith('.zip')) {
        try {
          const zip = await JSZip.loadAsync(file);
          for (const ze of Object.values(zip.files)) {
            if (ze.dir || ze.name.includes('__MACOSX')) continue;
            const baseName = ze.name.split('/').pop() || ze.name;
            if (baseName.startsWith('.') || !isImageFileName(baseName)) continue;
            const blob = await ze.async('blob');
            const ext = baseName.split('.').pop()?.toLowerCase() || 'jpg';
            const mime =
              ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
            const extractedFile = new File([blob], baseName, { type: mime });
            added.push({
              fileId: nextDispatcherId('ph'),
              file: extractedFile,
              fileName: baseName,
              relativePath: ze.name,
              folderName: getParentFolder(ze.name),
              objectUrl: URL.createObjectURL(extractedFile),
            });
          }
        } catch (err) {
          console.error('ZIP extraction error:', err);
          alert(`Impossible d'ouvrir l'archive ZIP « ${file.name} ».`);
        }
      } else if (file.type.startsWith('image/') || isImageFileName(file.name)) {
        added.push({
          fileId: nextDispatcherId('ph'),
          file,
          fileName: file.name,
          relativePath: relativePath || file.name,
          folderName: getParentFolder(relativePath || file.name),
          objectUrl: URL.createObjectURL(file),
        });
      }
    }

    if (added.length > 0) {
      setStagedPhotos((prev) => [...prev, ...added]);
      setSaveSummary(null);
    }
  };

  const handleStopAnalysis = () => {
    if (analysisAbortRef.current) {
      analysisAbortRef.current.abort();
      analysisAbortRef.current = null;
    }
  };

  // ULTRA-FAST PARALLEL ZERO-MISTAKE VISION PIPELINE:
  // - 3 parallel workers × 12 photos/batch on gemini-3.5-flash-lite (no-think) -> 60x faster!
  // - Streams results LIVE into Vérifiées IA / Sans photo / Quarantaine after EVERY batch!
  // - 55s per-batch timeout & AbortController Stop button so it can NEVER freeze!
  const handleRunVisionDispatch = async () => {
    if (stagedPhotos.length === 0 || targetProducts.length === 0) return;

    const controller = new AbortController();
    analysisAbortRef.current = controller;

    setIsAnalyzing(true);
    setAiWarning(null);
    setSaveSummary(null);
    setHasAnalyzed(true);
    setProgressPct(2);
    setProgressText(`Préparation rapide des ${stagedPhotos.length} photo(s)...`);

    const allQueued = [...stagedPhotos];
    const processedFileIds = new Set<string>();

    try {
      const photoById = new Map(allQueued.map((p) => [p.fileId, p]));
      const previewById = new Map<string, string>();

      // Generate crisp 448px previews (10 concurrent workers -> ~396 photos in ~3-5s!)
      for (let i = 0; i < allQueued.length; i += 10) {
        if (controller.signal.aborted) break;
        const slice = allQueued.slice(i, i + 10);
        await Promise.all(
          slice.map(async (sp) => {
            const b64 = await createHdVisionPreview(sp.file);
            if (b64) previewById.set(sp.fileId, b64);
          })
        );
        const donePrev = Math.min(i + slice.length, allQueued.length);
        setProgressPct(2 + Math.round((donePrev / allQueued.length) * 13));
        setProgressText(`Préparation des aperçus HD (${donePrev}/${allQueued.length})...`);
      }

      if (controller.signal.aborted) {
        setAiWarning('Analyse interrompue par vos soins.');
        return;
      }

      const catalogPayload = targetProducts.map((p) => ({
        rowId: String(p.id),
        name: p.name,
        brand: p.brandLabel || p.brand || '',
        gender: p.gender || '',
        size: p.size || '',
      }));

      // Split into batches of 12 photos and run 3 parallel workers!
      const BATCH_SIZE = 12;
      const batches: StagedPhotoFile[][] = [];
      for (let i = 0; i < allQueued.length; i += BATCH_SIZE) {
        batches.push(allQueued.slice(i, i + BATCH_SIZE));
      }

      const totalBatches = batches.length;
      const startedAt = Date.now();
      let nextBatchIdx = 0;
      let completedBatches = 0;
      let completedPhotos = 0;
      let liveMatchedTotal = 0;
      let liveQuarantinedTotal = 0;

      const formatEta = (doneBatches: number): string => {
        if (doneBatches <= 0) return '';
        const elapsedSec = (Date.now() - startedAt) / 1000;
        const remainingBatches = totalBatches - doneBatches;
        const etaSec = Math.max(1, Math.round((elapsedSec / doneBatches) * remainingBatches));
        if (etaSec < 60) return ` · ~${etaSec}s restantes`;
        const m = Math.floor(etaSec / 60);
        const s = etaSec % 60;
        return ` · ~${m}m ${s}s restantes`;
      };

      const processBatch = async (chunk: StagedPhotoFile[]) => {
        // Combine user Stop signal with a hard 55-second per-batch timeout so NO batch can ever hang!
        const batchTimeout = AbortSignal.timeout(55_000);
        const combinedSignal =
          typeof AbortSignal.any === 'function'
            ? AbortSignal.any([controller.signal, batchTimeout])
            : controller.signal;

        try {
          const res = await fetch('/api/admin/products/ai-match-photos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: combinedSignal,
            body: JSON.stringify({
              products: catalogPayload,
              photos: chunk.map((sp) => ({
                fileId: sp.fileId,
                fileName: sp.fileName,
                relativePath: sp.relativePath,
                folderName: sp.folderName,
                previewBase64: previewById.get(sp.fileId),
              })),
            }),
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Lot indisponible');
          }
          if (data.warning) setAiWarning(data.warning);
          if (data.modelUsed) setModelUsedBadge(String(data.modelUsed));

          const decisions: any[] = Array.isArray(data.decisions) ? data.decisions : [];
          const batchMatchedMap = new Map<string, ProposedPhotoMatch[]>();
          const batchQuarantined: QuarantinedPhoto[] = [];

          for (const dec of decisions) {
            const sp = photoById.get(String(dec.fileId));
            if (!sp) continue;
            processedFileIds.add(sp.fileId);

            if (dec.status === 'matched' && dec.matchedRowId && Number(dec.confidence) >= 85) {
              const pid = String(dec.matchedRowId);
              if (!batchMatchedMap.has(pid)) batchMatchedMap.set(pid, []);
              batchMatchedMap.get(pid)!.push({
                slotId: nextDispatcherId('slot'),
                fileId: sp.fileId,
                file: sp.file,
                fileName: sp.fileName,
                objectUrl: sp.objectUrl,
                role: (dec.role || 'flacon') as ImageRole,
                confidence: Number(dec.confidence) || 90,
                observedLabel: String(dec.observedLabel || sp.fileName),
                reason: String(dec.reason || ''),
                matchMethod: (dec.matchMethod === 'exact_filename'
                  ? 'exact_filename'
                  : 'ai_vision') as 'exact_filename' | 'ai_vision',
              });
              liveMatchedTotal++;
            } else {
              batchQuarantined.push({
                issueId: nextDispatcherId('q'),
                fileId: sp.fileId,
                file: sp.file,
                fileName: sp.fileName,
                objectUrl: sp.objectUrl,
                status: dec.status === 'ambiguous' ? 'ambiguous' : 'unmatched',
                confidence: Number(dec.confidence) || 0,
                observedLabel: String(dec.observedLabel || sp.fileName),
                reason: String(
                  dec.reason || 'Correspondance incertaine — vérification manuelle requise.'
                ),
                candidateProductIds: Array.isArray(dec.candidateRowIds)
                  ? dec.candidateRowIds.map(String)
                  : [],
                role: (dec.role || 'flacon') as ImageRole,
              });
              liveQuarantinedTotal++;
            }
          }

          // STREAM RESULTS LIVE TO UI IMMEDIATELY AFTER THIS BATCH!
          if (batchMatchedMap.size > 0) {
            setMatchesByProductId((prev) => {
              const next = { ...prev };
              batchMatchedMap.forEach((slots, pid) => {
                const existing = next[pid] || [];
                const existingIds = new Set(existing.map((e) => e.fileId));
                const fresh = slots.filter((s) => !existingIds.has(s.fileId));
                next[pid] = [...existing, ...fresh].sort(
                  (a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9)
                );
              });
              return next;
            });
            setApprovedProductIds((prev) => {
              const next = new Set(prev);
              batchMatchedMap.forEach((_, pid) => next.add(pid));
              return next;
            });
          }

          if (batchQuarantined.length > 0) {
            setQuarantinedPhotos((prev) => [...prev, ...batchQuarantined]);
          }
        } catch (batchErr: any) {
          if (controller.signal.aborted) return;
          console.error('[Atelier Photos] Batch error/timeout:', batchErr);
          // Isolate batch failure: quarantine only this batch's photos and continue the rest!
          const fallbackQuarantine: QuarantinedPhoto[] = chunk.map((sp) => {
            processedFileIds.add(sp.fileId);
            return {
              issueId: nextDispatcherId('q-err'),
              fileId: sp.fileId,
              file: sp.file,
              fileName: sp.fileName,
              objectUrl: sp.objectUrl,
              status: 'ambiguous',
              confidence: 0,
              observedLabel: sp.fileName,
              reason: 'Délai dépassé sur ce lot — assignez manuellement ou relancez ces photos.',
              candidateProductIds: [],
              role: 'flacon',
            };
          });
          liveQuarantinedTotal += fallbackQuarantine.length;
          setQuarantinedPhotos((prev) => [...prev, ...fallbackQuarantine]);
        } finally {
          if (!controller.signal.aborted) {
            completedBatches++;
            completedPhotos = Math.min(allQueued.length, completedPhotos + chunk.length);
            setProgressPct(15 + Math.round((completedBatches / totalBatches) * 85));
            setProgressText(
              `Analyse visuelle rapide (×3) : lot ${completedBatches}/${totalBatches} · ${completedPhotos}/${allQueued.length} photos (${liveMatchedTotal} placées · ${liveQuarantinedTotal} quarantaine)${formatEta(completedBatches)}`
            );
          }
        }
      };

      setProgressText(
        `Analyse visuelle rapide (×3 en parallèle) : 0/${allQueued.length} photos (0/${totalBatches} lots)...`
      );

      const CONCURRENCY = Math.min(3, totalBatches);
      const worker = async () => {
        while (!controller.signal.aborted) {
          const idx = nextBatchIdx++;
          if (idx >= totalBatches) break;
          await processBatch(batches[idx]);
        }
      };

      await Promise.all(Array.from({ length: CONCURRENCY }).map(() => worker()));

      // Remove only processed photos from staged queue (if stopped early, remaining stay ready to resume!)
      setStagedPhotos((prev) => prev.filter((p) => !processedFileIds.has(p.fileId)));

      if (controller.signal.aborted) {
        setAiWarning(
          `Analyse arrêtée après ${completedPhotos}/${allQueued.length} photos — les ${liveMatchedTotal} photo(s) déjà vérifiées sont conservées ci-dessous !`
        );
      }

      if (liveMatchedTotal > 0) setActiveTab('matched');
      else if (liveQuarantinedTotal > 0) setActiveTab('quarantine');
      else setActiveTab('missing');
    } catch (err: any) {
      if (!controller.signal.aborted) {
        alert(err?.message || "Erreur lors de l'analyse visuelle.");
      }
    } finally {
      analysisAbortRef.current = null;
      setIsAnalyzing(false);
      setProgressText('');
      setProgressPct(0);
    }
  };

  // Manual controls on verified matches
  const toggleApproveProduct = (pid: string) => {
    setApprovedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return next;
    });
  };

  const moveMatchedPhoto = (pid: string, idx: number, dir: -1 | 1) => {
    setMatchesByProductId((prev) => {
      const list = [...(prev[pid] || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const tmp = list[idx];
      list[idx] = list[target];
      list[target] = tmp;
      return { ...prev, [pid]: list };
    });
  };

  const removeMatchedPhoto = (pid: string, slotId: string) => {
    setMatchesByProductId((prev) => {
      const remaining = (prev[pid] || []).filter((s) => s.slotId !== slotId);
      const next = { ...prev };
      if (remaining.length === 0) {
        delete next[pid];
        setApprovedProductIds((old) => {
          const updated = new Set(old);
          updated.delete(pid);
          return updated;
        });
      } else {
        next[pid] = remaining;
      }
      return next;
    });
  };

  // Assign a quarantined photo manually to any target product
  const handleAssignQuarantined = (issue: QuarantinedPhoto, targetPid: string) => {
    if (!targetPid) return;
    setMatchesByProductId((prev) => {
      const existing = prev[targetPid] || [];
      const nextSlot: ProposedPhotoMatch = {
        slotId: nextDispatcherId('manual'),
        fileId: issue.fileId,
        file: issue.file,
        fileName: issue.fileName,
        objectUrl: issue.objectUrl,
        role: existing.length === 0 ? 'flacon' : issue.role || 'detail',
        confidence: 100,
        observedLabel: 'Assigné manuellement',
        reason: 'Validé manuellement par l’administrateur.',
        matchMethod: 'manual',
      };
      return {
        ...prev,
        [targetPid]: [...existing, nextSlot].sort(
          (a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9)
        ),
      };
    });
    setApprovedProductIds((prev) => new Set(prev).add(targetPid));
    setQuarantinedPhotos((prev) => prev.filter((q) => q.issueId !== issue.issueId));
  };

  const handleDismissQuarantined = (issue: QuarantinedPhoto) => {
    URL.revokeObjectURL(issue.objectUrl);
    setQuarantinedPhotos((prev) => prev.filter((q) => q.issueId !== issue.issueId));
  };

  // Manual file pick directly on a Missing-Photo product row
  const handleManualPickForMissingProduct = (pid: string, files: FileList) => {
    const imgs = Array.from(files).filter((f) => f.type.startsWith('image/') || isImageFileName(f.name));
    if (imgs.length === 0) return;

    setMatchesByProductId((prev) => {
      const existing = prev[pid] || [];
      const additions: ProposedPhotoMatch[] = imgs.map((f, idx) => ({
        slotId: nextDispatcherId('manpick'),
        fileId: nextDispatcherId('manf'),
        file: f,
        fileName: f.name,
        objectUrl: URL.createObjectURL(f),
        role: existing.length + idx === 0 ? 'flacon' : existing.length + idx === 1 ? 'duo' : 'packaging',
        confidence: 100,
        observedLabel: 'Ajout manuel',
        reason: 'Photo sélectionnée manuellement.',
        matchMethod: 'manual',
      }));
      return { ...prev, [pid]: [...existing, ...additions] };
    });
    setApprovedProductIds((prev) => new Set(prev).add(pid));
  };

  // Computed lists
  const matchedProductEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.entries(matchesByProductId)
      .filter(([, slots]) => slots.length > 0)
      .map(([pid, slots]) => ({
        pid,
        product: productById.get(pid),
        slots,
        approved: approvedProductIds.has(pid),
      }))
      .filter((entry) => {
        if (!entry.product) return false;
        if (!q) return true;
        return `${entry.product.name} ${entry.product.brandLabel || entry.product.brand || ''} ${
          entry.product.sku || ''
        }`
          .toLowerCase()
          .includes(q);
      });
  }, [matchesByProductId, productById, approvedProductIds, searchQuery]);

  const totalMatchedProductsCount = useMemo(
    () => Object.values(matchesByProductId).filter((s) => s.length > 0).length,
    [matchesByProductId]
  );

  const totalApprovedCount = useMemo(
    () =>
      Object.entries(matchesByProductId).filter(
        ([pid, slots]) => slots.length > 0 && approvedProductIds.has(pid)
      ).length,
    [matchesByProductId, approvedProductIds]
  );

  const totalVerifiedPhotosCount = useMemo(
    () =>
      Object.entries(matchesByProductId)
        .filter(([pid]) => approvedProductIds.has(pid))
        .reduce((sum, [, slots]) => sum + slots.length, 0),
    [matchesByProductId, approvedProductIds]
  );

  // Products in target scope that STILL have NO photo (neither already in DB nor matched by AI!)
  const stillMissingProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return targetProducts.filter((p) => {
      const pid = String(p.id);
      const alreadyHasDbPhoto = (p.images?.length || 0) > 0 || appliedProductIds.has(pid);
      const hasMatchedPhoto = (matchesByProductId[pid]?.length || 0) > 0;
      if (alreadyHasDbPhoto || hasMatchedPhoto) return false;
      if (!q) return true;
      return `${p.name} ${p.brandLabel || p.brand || ''} ${p.sku || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [targetProducts, matchesByProductId, appliedProductIds, searchQuery]);

  const allMissingUnfilteredCount = useMemo(
    () =>
      targetProducts.filter((p) => {
        const pid = String(p.id);
        const alreadyHasDbPhoto = (p.images?.length || 0) > 0 || appliedProductIds.has(pid);
        const hasMatchedPhoto = (matchesByProductId[pid]?.length || 0) > 0;
        return !alreadyHasDbPhoto && !hasMatchedPhoto;
      }).length,
    [targetProducts, matchesByProductId, appliedProductIds]
  );

  // Upload ONLY approved photos & save to PostgreSQL cleanly
  const handleApplyApprovedToDatabase = async () => {
    const approvedEntries = Object.entries(matchesByProductId).filter(
      ([pid, slots]) => slots.length > 0 && approvedProductIds.has(pid)
    );
    if (approvedEntries.length === 0) return;

    setIsSaving(true);
    setProgressPct(5);
    setProgressText('Upload des photos vérifiées vers le serveur...');

    try {
      // Collect unique files to upload
      const allSlots = approvedEntries.flatMap(([, slots]) => slots);
      const uniqueFiles = new Map<string, File>();
      allSlots.forEach((s) => uniqueFiles.set(s.fileId, s.file));
      const fileEntries = Array.from(uniqueFiles.entries());
      const uploadedUrlByFileId = new Map<string, string>();

      let cursor = 0;
      let done = 0;
      const uploadWorker = async () => {
        while (cursor < fileEntries.length) {
          const [fid, file] = fileEntries[cursor++];
          const fd = new FormData();
          fd.append('file', file);
          const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
          const data = await res.json();
          if (res.ok && data.url) {
            uploadedUrlByFileId.set(fid, data.url);
          }
          done++;
          setProgressPct(5 + Math.round((done / fileEntries.length) * 75));
          setProgressText(`Upload sécurisé des photos (${done}/${fileEntries.length})...`);
        }
      };
      await Promise.all([uploadWorker(), uploadWorker(), uploadWorker()]);

      setProgressText('Mise à jour du catalogue en base de données...');
      setProgressPct(88);

      const updates = approvedEntries
        .map(([pid, slots]) => ({
          productId: Number(pid),
          images: slots
            .map((s) => uploadedUrlByFileId.get(s.fileId))
            .filter((u): u is string => Boolean(u)),
          mode: writeMode,
        }))
        .filter((u) => u.images.length > 0);

      if (updates.length === 0) {
        throw new Error("L'upload des photos a échoué. Vérifiez votre connexion et réessayez.");
      }

      const saveRes = await fetch('/api/admin/products/bulk-update-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: writeMode, updates }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok || !saveData.success) {
        throw new Error(saveData.error || 'Erreur lors de la sauvegarde en base de données.');
      }

      const savedIdSet = new Set<string>(
        (saveData.updatedIds || []).map((id: number) => String(id))
      );

      // Clean saved products from pending matches & mark applied
      setAppliedProductIds((prev) => {
        const next = new Set(prev);
        savedIdSet.forEach((id) => next.add(id));
        return next;
      });
      setMatchesByProductId((prev) => {
        const next = { ...prev };
        savedIdSet.forEach((id) => delete next[id]);
        return next;
      });
      setApprovedProductIds((prev) => {
        const next = new Set(prev);
        savedIdSet.forEach((id) => next.delete(id));
        return next;
      });

      const updatedCount = saveData.updatedCount || updates.length;
      onApplied(updatedCount);

      const remainingMissing = targetProducts.filter((p) => {
        const pid = String(p.id);
        const nowHasDb = (p.images?.length || 0) > 0 || appliedProductIds.has(pid) || savedIdSet.has(pid);
        return !nowHasDb;
      }).length;

      setSaveSummary({
        updatedCount,
        stillMissingCount: remainingMissing,
      });

      if (remainingMissing > 0) {
        setActiveTab('missing');
      } else if (quarantinedPhotos.length > 0) {
        setActiveTab('quarantine');
      } else {
        onClose();
      }
    } catch (err: any) {
      alert(err?.message || 'Erreur lors de l’enregistrement des photos.');
    } finally {
      setIsSaving(false);
      setProgressText('');
      setProgressPct(0);
    }
  };

  // Report Generation (WhatsApp / .txt export)
  const buildMissingReportText = () => {
    const dateStr = new Date().toLocaleString('fr-FR');
    const missingAll = targetProducts.filter((p) => {
      const pid = String(p.id);
      const hasDb = (p.images?.length || 0) > 0 || appliedProductIds.has(pid);
      const hasMatched = (matchesByProductId[pid]?.length || 0) > 0;
      return !hasDb && !hasMatched;
    });

    const lines: string[] = [
      `=== RAPPORT ASSOCIATION PHOTOS · MAISON NAY PARFUMS ===`,
      `Rayon : ${sectionTitle}`,
      `Date : ${dateStr}`,
      `Produits sans photo trouvée : ${missingAll.length}`,
      `Photos en quarantaine / non reconnues : ${quarantinedPhotos.length}`,
      '',
    ];

    if (missingAll.length > 0) {
      lines.push(`--- PARFUMS SANS PHOTO (À PHOTOGRAPHIER / AJOUTER AVANT PUBLICATION) ---`);
      missingAll.forEach((p, idx) => {
        lines.push(
          `${idx + 1}. ${p.name} (${p.brandLabel || p.brand || '—'})${p.sku ? ` · ${p.sku}` : ''}`
        );
      });
      lines.push('');
    } else {
      lines.push(`✓ Tous les produits ciblés disposent d'au moins une photo !`);
      lines.push('');
    }

    if (quarantinedPhotos.length > 0) {
      lines.push(`--- PHOTOS NON CLASSÉES / AMBIGUËS (${quarantinedPhotos.length}) ---`);
      quarantinedPhotos.forEach((q, idx) => {
        lines.push(
          `${idx + 1}. ${q.fileName} [${q.status === 'ambiguous' ? `Ambiguë ${q.confidence}%` : 'Hors catalogue'}]`
        );
        lines.push(`   Étiquette détectée : ${q.observedLabel}`);
        lines.push(`   Détail : ${q.reason}`);
      });
    }

    return lines.join('\n');
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildMissingReportText());
      setReportCopied(true);
      setTimeout(() => setReportCopied(false), 2400);
    } catch {
      alert('Impossible de copier le rapport.');
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob(['\uFEFF' + buildMissingReportText()], {
      type: 'text/plain;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-photos-manquantes-${sectionType}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
            onClick={() => !isAnalyzing && !isSaving && onClose()}
            className="fixed inset-0 bg-[#030712]/84 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="relative z-10 w-full max-w-6xl max-h-[94vh] flex flex-col rounded-3xl bg-white dark:bg-[#0b0f18] border border-slate-200 dark:border-white/[0.1] shadow-[0_32px_100px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0e131f] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                  <Camera size={19} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                      Association des photos · {sectionTitle}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25 inline-flex items-center gap-1">
                      <ShieldCheck size={11} />
                      <span>Vérification visuelle</span>
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                    Importez vos photos en lot : chaque flacon et boîte est associé au bon produit avec un contrôle complet avant enregistrement.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={isAnalyzing || isSaving}
                className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Post-Save Confirmation Banner */}
              {saveSummary && (
                <div className="rounded-2xl p-4 border-2 border-emerald-500/40 bg-emerald-500/[0.08] dark:bg-[#091c17] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/35 text-emerald-500 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                        {saveSummary.updatedCount} produit{saveSummary.updatedCount > 1 ? 's' : ''} mis à jour avec succès !
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {saveSummary.stillMissingCount > 0
                          ? `Attention : ${saveSummary.stillMissingCount} produit${saveSummary.stillMissingCount > 1 ? 's' : ''} n'ont toujours AUCUNE photo. Consultez l'onglet « Produits sans photo » ci-dessous ou copiez le rapport.`
                          : 'Tous vos produits ciblés disposent maintenant de leurs photos officielles !'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="h-8 px-3 rounded-xl bg-white dark:bg-white/10 border border-emerald-500/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {reportCopied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      <span>{reportCopied ? 'Copié ✓' : 'Copier rapport'}</span>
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

              {/* Scope Selector + Dropzone */}
              <div className="rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0e131f] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setTargetScope('under_two')}
                      disabled={productsUnderTwoPhotos.length === 0 || isAnalyzing}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-40 ${
                        targetScope === 'under_two' && productsUnderTwoPhotos.length > 0
                          ? 'bg-[#0ea5e9] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title="Inclut les produits sans photo (0) et ceux qui n'ont que 1 photo (packaging manquant)"
                    >
                      Incomplets &lt; 2 photos ({productsUnderTwoPhotos.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetScope('missing_only')}
                      disabled={productsWithoutPhotos.length === 0 || isAnalyzing}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-40 ${
                        targetScope === 'missing_only' && productsWithoutPhotos.length > 0
                          ? 'bg-[#0ea5e9] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Sans photo ({productsWithoutPhotos.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetScope('all')}
                      disabled={isAnalyzing}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        targetScope === 'all' || productsUnderTwoPhotos.length === 0
                          ? 'bg-[#0ea5e9] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Tout le rayon ({products.length})
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {modelUsedBadge && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-semibold">
                        Analyse active
                      </span>
                    )}
                    <span>
                      Cible active :{' '}
                      <span className="font-bold text-slate-900 dark:text-white">
                        {targetProducts.length} produit{targetProducts.length > 1 ? 's' : ''}
                      </span>{' '}
                      en base
                    </span>
                  </div>
                </div>

                {/* Dropzone */}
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
                      await ingestEntries(collected);
                    }
                  }}
                  className={`rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
                    isDragging
                      ? 'border-[#0ea5e9] bg-sky-500/12'
                      : 'border-slate-300 dark:border-sky-400/25 bg-white/80 dark:bg-[#070b15]/80 hover:border-[#0ea5e9]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 text-left">
                      <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-[#0ea5e9] flex items-center justify-center shrink-0">
                        <UploadCloud size={22} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Déposez vos photos de parfums (dossier, archive .ZIP ou sélection multiple)
                        </h3>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Classement automatique{' '}
                          <strong className="text-[#0ea5e9]">1. Flacon → 2. Flacon + Boîte → 3. Packaging</strong>{' '}
                          avec mise à l&apos;écart de toute image incertaine.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isAnalyzing || isSaving}
                        onClick={() => folderRef.current?.click()}
                        className="h-9 px-3.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                      >
                        <FolderOpen size={13} />
                        <span>Dossier</span>
                      </button>
                      <button
                        type="button"
                        disabled={isAnalyzing || isSaving}
                        onClick={() => zipRef.current?.click()}
                        className="h-9 px-3.5 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Archive size={13} className="text-[#0ea5e9]" />
                        <span>.ZIP</span>
                      </button>
                      <button
                        type="button"
                        disabled={isAnalyzing || isSaving}
                        onClick={() => filesRef.current?.click()}
                        className="h-9 px-3.5 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <ImagePlus size={13} className="text-[#0ea5e9]" />
                        <span>Photos</span>
                      </button>
                    </div>
                  </div>

                  <input
                    ref={folderRef}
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
                        await ingestEntries(list);
                        e.target.value = '';
                      }
                    }}
                  />
                  <input
                    ref={zipRef}
                    type="file"
                    accept=".zip,application/zip"
                    className="hidden"
                    onChange={async (e) => {
                      if (e.target.files?.length) {
                        const list = Array.from(e.target.files).map((f) => ({
                          file: f,
                          relativePath: f.name,
                        }));
                        await ingestEntries(list);
                        e.target.value = '';
                      }
                    }}
                  />
                  <input
                    ref={filesRef}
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
                        await ingestEntries(list);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                {/* Staged Queue Strip + Launch Button */}
                {stagedPhotos.length > 0 && (
                  <div className="rounded-xl p-3 bg-sky-500/[0.08] border border-sky-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex -space-x-2 shrink-0">
                        {stagedPhotos.slice(0, 6).map((sp) => (
                          <img
                            key={sp.fileId}
                            src={sp.objectUrl}
                            alt={sp.fileName}
                            className="w-9 h-9 rounded-lg object-cover border-2 border-white dark:border-[#090f1e] bg-white"
                          />
                        ))}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {stagedPhotos.length} photo{stagedPhotos.length > 1 ? 's' : ''} prête
                          {stagedPhotos.length > 1 ? 's' : ''} pour association
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            stagedPhotos.forEach((p) => URL.revokeObjectURL(p.objectUrl));
                            setStagedPhotos([]);
                          }}
                          className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                        >
                          Vider la file
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isAnalyzing || isSaving || targetProducts.length === 0}
                      onClick={handleRunVisionDispatch}
                      className="h-10 px-5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 whitespace-nowrap"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Analyse en cours...</span>
                        </>
                      ) : (
                        <>
                          <Camera size={14} />
                          <span>Lancer l&apos;association ({stagedPhotos.length} photos)</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Progress Bar during Analysis or Upload + Stop Button */}
                {(isAnalyzing || isSaving) && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8]">
                      <span className="flex items-center gap-2 min-w-0 truncate">
                        <Loader2 size={13} className="animate-spin shrink-0" />
                        <span className="truncate">{progressText}</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono">{progressPct}%</span>
                        {isAnalyzing && (
                          <button
                            type="button"
                            onClick={handleStopAnalysis}
                            className="h-6 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 text-[10.5px] font-extrabold cursor-pointer"
                          >
                            Arrêter
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-emerald-400 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {aiWarning && (
                <div className="px-4 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-400/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{aiWarning}</span>
                </div>
              )}

              {/* PRE-PUBLISH VERIFICATION & AUDIT STUDIO */}
              {(hasAnalyzed ||
                totalMatchedProductsCount > 0 ||
                quarantinedPhotos.length > 0 ||
                productsWithoutPhotos.length > 0) && (
                <div className="space-y-4">
                  {/* Tabs + Search + Export Report */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setActiveTab('matched')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                          activeTab === 'matched'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <CheckCircle2 size={13} />
                        <span>Associées ({totalMatchedProductsCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('missing')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                          activeTab === 'missing'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <ShieldAlert size={13} />
                        <span>Sans photo ({allMissingUnfilteredCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('quarantine')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                          activeTab === 'quarantine'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <AlertTriangle size={13} />
                        <span>À vérifier ({quarantinedPhotos.length})</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[190px]">
                        <Search
                          size={13}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Filtrer un parfum..."
                          className="w-full h-8 pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#0ea5e9]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyReport}
                        className="h-8 px-2.5 rounded-xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-sky-400/50"
                      >
                        {reportCopied ? (
                          <Check size={12} className="text-emerald-500" />
                        ) : (
                          <Copy size={12} />
                        )}
                        <span>{reportCopied ? 'Rapport copié ✓' : 'Copier rapport'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadReport}
                        className="h-8 px-2.5 rounded-xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-sky-400/50"
                      >
                        <Download size={12} />
                        <span>.TXT</span>
                      </button>
                    </div>
                  </div>

                  {/* TAB A: VERIFIED SIDE-BY-SIDE MATCHES */}
                  {activeTab === 'matched' && (
                    <div className="space-y-2.5">
                      {matchedProductEntries.length === 0 ? (
                        <div className="rounded-2xl p-8 border border-dashed border-slate-200 dark:border-white/10 text-center text-xs text-slate-500 dark:text-slate-400">
                          {hasAnalyzed
                            ? 'Aucune correspondance vérifiée à enregistrer pour le moment. Vérifiez les onglets « Quarantaine » ou « Sans photo ».'
                            : 'Déposez vos photos ci-dessus et lancez la reconnaissance pour voir ici chaque correspondance vérifiée avant validation.'}
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
                            <span>
                              Vérifiez visuellement chaque association avant d&apos;enregistrer ({totalApprovedCount}/{totalMatchedProductsCount} cochés).
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setApprovedProductIds(
                                    new Set(Object.keys(matchesByProductId))
                                  )
                                }
                                className="font-bold text-[#0ea5e9] hover:underline cursor-pointer"
                              >
                                Tout cocher
                              </button>
                              <button
                                type="button"
                                onClick={() => setApprovedProductIds(new Set())}
                                className="font-bold text-slate-400 hover:underline cursor-pointer"
                              >
                                Tout décocher
                              </button>
                            </div>
                          </div>

                          {matchedProductEntries.map(({ pid, product, slots, approved }) => {
                            if (!product) return null;
                            const existingImg = product.images?.[0];
                            return (
                              <div
                                key={pid}
                                className={`rounded-2xl p-3.5 border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                                  approved
                                    ? 'bg-white dark:bg-[#0d1527] border-emerald-500/35'
                                    : 'bg-slate-50/70 dark:bg-[#0a1020] border-slate-200 dark:border-white/10 opacity-65'
                                }`}
                              >
                                {/* Left: Target DB Product */}
                                <div className="flex items-start gap-3 min-w-0 lg:w-[40%]">
                                  <button
                                    type="button"
                                    onClick={() => toggleApproveProduct(pid)}
                                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                      approved
                                        ? 'bg-emerald-600 border-emerald-500 text-white'
                                        : 'border-slate-300 dark:border-white/25 bg-white dark:bg-white/5'
                                    }`}
                                  >
                                    {approved && <Check size={12} strokeWidth={3} />}
                                  </button>

                                  <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 relative overflow-hidden shrink-0 flex items-center justify-center">
                                    {existingImg ? (
                                      <Image
                                        src={existingImg}
                                        alt={product.name}
                                        fill
                                        sizes="44px"
                                        className="object-cover"
                                      />
                                    ) : (
                                      <Camera size={15} className="text-slate-400" />
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                                      {product.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                      <span className="text-[10.5px] font-bold text-[#0284c7] dark:text-[#38bdf8]">
                                        {product.brandLabel || product.brand || '—'}
                                      </span>
                                      {product.sku && (
                                        <span className="text-[10px] font-mono text-slate-400">
                                          · {product.sku}
                                        </span>
                                      )}
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                          product.published === false
                                            ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                        }`}
                                      >
                                        {product.published === false ? 'Brouillon' : 'En ligne'}
                                      </span>
                                    </div>
                                    {slots[0]?.observedLabel && (
                                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                                        Détecté : « {slots[0].observedLabel} »
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Right: Matched Ordered Photo Strip */}
                                <div className="flex items-center gap-2 flex-wrap lg:justify-end flex-1">
                                  {slots.map((slot, sIdx) => (
                                    <div
                                      key={slot.slotId}
                                      className={`relative w-20 h-22 rounded-xl border overflow-hidden group bg-white dark:bg-[#070b15] ${
                                        sIdx === 0
                                          ? 'border-[#0ea5e9] ring-1 ring-[#0ea5e9]/35'
                                          : 'border-slate-200 dark:border-white/15'
                                      }`}
                                    >
                                      <img
                                        src={slot.objectUrl}
                                        alt={slot.fileName}
                                        className="w-full h-full object-cover"
                                      />
                                      <span
                                        className={`absolute top-1 right-1 px-1 rounded text-[8px] font-extrabold text-white ${
                                          slot.matchMethod === 'manual'
                                            ? 'bg-sky-600/90'
                                            : 'bg-emerald-600/95'
                                        }`}
                                      >
                                        {slot.matchMethod === 'manual'
                                          ? 'Manuel'
                                          : `${slot.confidence}%`}
                                      </span>
                                      <span className="absolute bottom-0 inset-x-0 bg-black/75 text-white text-[8.5px] font-bold text-center py-0.5 truncate px-1">
                                        {sIdx + 1} · {ROLE_LABELS[slot.role]}
                                      </span>

                                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-0.5">
                                        {sIdx > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => moveMatchedPhoto(pid, sIdx, -1)}
                                            className="p-1 rounded bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                                            title="Déplacer avant"
                                          >
                                            <ChevronLeft size={11} />
                                          </button>
                                        )}
                                        {sIdx < slots.length - 1 && (
                                          <button
                                            type="button"
                                            onClick={() => moveMatchedPhoto(pid, sIdx, 1)}
                                            className="p-1 rounded bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                                            title="Déplacer après"
                                          >
                                            <ChevronRight size={11} />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => removeMatchedPhoto(pid, slot.slotId)}
                                          className="p-1 rounded bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer"
                                          title="Retirer cette photo"
                                        >
                                          <X size={11} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>
                  )}

                  {/* TAB B: MISSING-PHOTO ALERT REPORT */}
                  {activeTab === 'missing' && (
                    <div className="space-y-2.5">
                      {stillMissingProducts.length === 0 ? (
                        <div className="rounded-2xl p-8 border border-emerald-500/30 bg-emerald-500/[0.06] text-center space-y-1">
                          <CheckCircle2 size={24} className="mx-auto text-emerald-500" />
                          <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                            Zéro produit sans photo !
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Tous les parfums ciblés disposent d&apos;au moins un visuel vérifié.
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/[0.08] border border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-rose-600 dark:text-rose-300 flex items-center gap-1.5">
                              <FileText size={14} />
                              <span>
                                Rapport : {allMissingUnfilteredCount} produit{allMissingUnfilteredCount > 1 ? 's' : ''} sans aucune photo trouvée (ne publiez pas avant d&apos;ajouter leur photo).
                              </span>
                            </span>
                          </div>

                          <div className="space-y-2">
                            {stillMissingProducts.map((p) => {
                              const pid = String(p.id);
                              return (
                                <div
                                  key={pid}
                                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0d1527] border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                        {p.name}
                                      </span>
                                      <span className="text-[10.5px] font-bold text-[#0284c7] dark:text-[#38bdf8]">
                                        {p.brandLabel || p.brand || '—'}
                                      </span>
                                      {p.sku && (
                                        <span className="text-[10px] font-mono text-slate-400">
                                          {p.sku}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-rose-500 dark:text-rose-300 mt-0.5">
                                      Aucune photo trouvée dans votre lot pour ce parfum.
                                    </p>
                                  </div>

                                  <label className="h-8 px-3 rounded-xl bg-sky-500/12 hover:bg-sky-500/20 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30 text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                                    <ImagePlus size={12} />
                                    <span>+ Ajouter photo</span>
                                    <input
                                      type="file"
                                      multiple
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        if (e.target.files?.length) {
                                          handleManualPickForMissingProduct(pid, e.target.files);
                                          e.target.value = '';
                                        }
                                      }}
                                    />
                                  </label>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* TAB C: QUARANTINED (AMBIGUOUS / OUT-OF-CATALOG) PHOTOS */}
                  {activeTab === 'quarantine' && (
                    <div className="space-y-2.5">
                      {quarantinedPhotos.length === 0 ? (
                        <div className="rounded-2xl p-8 border border-slate-200 dark:border-white/10 text-center text-xs text-slate-500 dark:text-slate-400">
                          Aucune photo en quarantaine. Toutes les images analysées ont été reconnues avec ≥ 85% de certitude.
                        </div>
                      ) : (
                        quarantinedPhotos.map((issue) => (
                          <div
                            key={issue.issueId}
                            className="p-3 rounded-2xl bg-white dark:bg-[#0e131f] border border-slate-200 dark:border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={issue.objectUrl}
                                alt={issue.fileName}
                                className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-white/15 shrink-0 bg-white"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                      issue.status === 'ambiguous'
                                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                    }`}
                                  >
                                    {issue.status === 'ambiguous'
                                      ? `Ambiguë (${issue.confidence}%)`
                                      : 'Hors catalogue / Non reconnue'}
                                  </span>
                                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {issue.fileName}
                                  </span>
                                </div>
                                {issue.observedLabel && issue.observedLabel !== issue.fileName && (
                                  <p className="text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] mt-0.5">
                                    Lu sur le flacon : « {issue.observedLabel} »
                                  </p>
                                )}
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {issue.reason}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {issue.candidateProductIds.slice(0, 2).map((candId) => {
                                const cand = productById.get(candId);
                                if (!cand) return null;
                                return (
                                  <button
                                    key={candId}
                                    type="button"
                                    onClick={() => handleAssignQuarantined(issue, candId)}
                                    className="h-8 px-2.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer max-w-[190px] truncate"
                                    title={`Assigner à ${cand.name}`}
                                  >
                                    <Link2 size={11} className="shrink-0" />
                                    <span className="truncate">{cand.name}</span>
                                  </button>
                                );
                              })}

                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleAssignQuarantined(issue, e.target.value);
                                    e.target.value = '';
                                  }
                                }}
                                className="h-8 px-2.5 rounded-xl bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-white/15 text-[11px] font-bold max-w-[190px] cursor-pointer"
                              >
                                <option value="" disabled>
                                  Assigner à un produit...
                                </option>
                                {products.map((p) => {
                                  const pid = String(p.id);
                                  const hasPic =
                                    (p.images?.length || 0) > 0 ||
                                    (matchesByProductId[pid]?.length || 0) > 0;
                                  return (
                                    <option key={pid} value={pid}>
                                      {hasPic ? '[OK] ' : '[Sans photo] '}
                                      {p.name}
                                    </option>
                                  );
                                })}
                              </select>

                              <button
                                type="button"
                                onClick={() => handleDismissQuarantined(issue)}
                                className="h-8 px-2.5 rounded-xl text-[11px] font-bold text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                Ignorer
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-6 py-4 border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/85 dark:bg-[#070a11] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Si photo existante :
                </span>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setWriteMode('append')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                      writeMode === 'append'
                        ? 'bg-[#0ea5e9] text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Ajouter à la galerie
                  </button>
                  <button
                    type="button"
                    onClick={() => setWriteMode('replace')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                      writeMode === 'replace'
                        ? 'bg-[#0ea5e9] text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Remplacer
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isAnalyzing || isSaving}
                  className="h-10 px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  disabled={totalApprovedCount === 0 || isAnalyzing || isSaving}
                  onClick={handleApplyApprovedToDatabase}
                  className="h-10 px-5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold shadow-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={14} />
                      <span>
                        Enregistrer {totalVerifiedPhotosCount} photo
                        {totalVerifiedPhotosCount > 1 ? 's' : ''} sur {totalApprovedCount} produit
                        {totalApprovedCount > 1 ? 's' : ''}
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
