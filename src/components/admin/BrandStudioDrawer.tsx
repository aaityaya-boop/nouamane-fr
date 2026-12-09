'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Hash,
  Image as ImageIcon,
  Link2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CatalogSlideOverDrawer,
  CATALOG_INPUT_CLASS,
  CATALOG_SECTION_CARD_CLASS,
} from '@/components/admin/CatalogWorkspaceShell';
import { CrownAnimIcon } from '@/components/admin/AnimatedIcons';

export interface BrandStats {
  productCount: number;
  publishedCount: number;
  draftCount: number;
  testerCount: number;
  originalCount: number;
  masterQualityCount: number;
  coffretCount: number;
  inStockCount: number;
  outOfStockCount: number;
  totalUnits: number;
  inventoryValue: number;
  avgPrice: number;
  sampleImages: string[];
}

export interface BrandRecord {
  id: string;
  slug: string;
  name: string;
  label: string;
  description: string;
  image?: string | null;
  createdAt?: string;
  updatedAt?: string;
  stats?: BrandStats;
}

interface BrandStudioDrawerProps {
  isOpen: boolean;
  editingBrand: BrandRecord | null;
  onClose: () => void;
  onSaved: (brand: BrandRecord, mode: 'created' | 'updated', keepOpen: boolean) => void;
}

function slugifyBrand(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EDITORIAL_TEMPLATES = [
  {
    id: 'haute',
    label: 'Haute Parfumerie',
    build: (name: string) =>
      `Maison emblématique de haute parfumerie, ${name} conjugue savoir-faire d'exception, matières premières nobles et sillages iconiques intemporels.`,
  },
  {
    id: 'niche',
    label: 'Maison de Niche',
    build: (name: string) =>
      `Maison de parfumerie de niche reconnue pour ses créations audacieuses et ses concentrations rares, ${name} signe des compositions artistiques au caractère inoubliable.`,
  },
  {
    id: 'oriental',
    label: 'Orientale & Oud',
    build: (name: string) =>
      `Inspirée par la richesse des essences orientales, ${name} sublime l'oud, l'ambre, les épices précieuses et les fleurs opulentes dans des élixirs à tenue remarquable.`,
  },
];

export default function BrandStudioDrawer({
  isOpen,
  editingBrand,
  onClose,
  onSaved,
}: BrandStudioDrawerProps) {
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');

  const [slugTouched, setSlugTouched] = useState(false);
  const [labelTouched, setLabelTouched] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [previewSurface, setPreviewSurface] = useState<'light' | 'dark'>('light');
  const [showUrlInput, setShowUrlInput] = useState(false);

  // Sync form state whenever drawer opens or editing target changes
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCopiedUrl(false);
    setShowUrlInput(false);

    if (editingBrand) {
      setName(editingBrand.name || '');
      setSlug(editingBrand.slug || '');
      setLabel(editingBrand.label || editingBrand.name || '');
      setDescription(editingBrand.description || '');
      setImage(editingBrand.image || '');
      setSlugTouched(true);
      setLabelTouched(true);
    } else {
      setName('');
      setSlug('');
      setLabel('');
      setDescription('');
      setImage('');
      setSlugTouched(false);
      setLabelTouched(false);
    }

    const timer = setTimeout(() => {
      nameInputRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, [isOpen, editingBrand]);

  // Escape key closes drawer cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSaving, onClose]);

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    setErrorMsg(null);
    if (!editingBrand && !slugTouched) {
      setSlug(slugifyBrand(nextName));
    }
    if (!labelTouched) {
      setLabel(nextName);
    }
  };

  const uploadLogoFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Veuillez sélectionner un fichier image (PNG, SVG, WebP, JPG).');
      return;
    }
    const uploadData = new FormData();
    uploadData.append('file', file);

    setIsUploading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: uploadData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur serveur lors de l'upload");
      }
      if (data.url) {
        setImage(data.url);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Erreur lors du téléchargement du logo.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    e.target.value = '';
    await uploadLogoFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await uploadLogoFile(file);
    }
  };

  const submitBrand = async (e: React.FormEvent, keepOpenForNext = false) => {
    e.preventDefault();
    if (isSaving) return;

    const cleanName = name.trim();
    const cleanSlug = slugifyBrand(slug.trim() || cleanName);
    const cleanLabel = label.trim() || cleanName;
    const cleanDescription = description.trim();
    const cleanImage = image.trim();

    if (!cleanName) {
      setErrorMsg('Veuillez saisir le nom de la maison.');
      nameInputRef.current?.focus();
      return;
    }
    if (!cleanSlug) {
      setErrorMsg('Veuillez renseigner un slug URL valide (lettres et chiffres).');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      const method = editingBrand ? 'PUT' : 'POST';
      const url = editingBrand ? `/api/admin/brands/${editingBrand.id}` : '/api/admin/brands';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          slug: cleanSlug,
          label: cleanLabel,
          description: cleanDescription,
          image: cleanImage || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la sauvegarde de la marque.');
      }

      onSaved(data, editingBrand ? 'updated' : 'created', keepOpenForNext);

      if (keepOpenForNext && !editingBrand) {
        setName('');
        setSlug('');
        setLabel('');
        setDescription('');
        setImage('');
        setSlugTouched(false);
        setLabelTouched(false);
        setShowUrlInput(false);
        setTimeout(() => nameInputRef.current?.focus(), 60);
      } else {
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur réseau lors de la sauvegarde.');
    } finally {
      setIsSaving(false);
    }
  };

  const previewSlug = slugifyBrand(slug || name || 'maison');
  const storefrontPath = `/fr/brands/${previewSlug}`;
  const fullStorefrontUrl = `nayparfums.ma${storefrontPath}`;

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(`https://${fullStorefrontUrl}`).catch(() => {});
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  const completenessSteps = [
    { label: 'Nom & Slug', done: Boolean(name.trim() && previewSlug) },
    { label: 'Logo HD', done: Boolean(image.trim()) },
    { label: 'Histoire Maison', done: description.trim().length >= 25 },
  ];
  const completenessPct = Math.round(
    (completenessSteps.filter((s) => s.done).length / completenessSteps.length) * 100
  );

  return (
    <CatalogSlideOverDrawer
      isOpen={isOpen}
      onClose={() => !isSaving && onClose()}
      title={editingBrand ? `Modifier · ${editingBrand.name}` : 'Nouvelle Maison & Marque'}
      subtitle={
        editingBrand
          ? `URL vitrine : ${fullStorefrontUrl} · Synchronisé avec le catalogue`
          : 'Créez instantanément une nouvelle maison partenaire sans quitter votre vue.'
      }
      saveLabel={
        isSaving
          ? 'Enregistrement...'
          : editingBrand
          ? 'Enregistrer les modifications'
          : 'Créer la marque'
      }
      onSave={(e) => submitBrand(e, false)}
      secondarySaveLabel={!editingBrand ? 'Créer & Suivante' : undefined}
      onSecondarySave={!editingBrand ? (e) => submitBrand(e, true) : undefined}
      icon={<CrownAnimIcon size={18} active />}
    >
      <form onSubmit={(e) => submitBrand(e, false)} className="max-w-3xl mx-auto space-y-5">
        {/* Error Banner */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Live Storefront Preview + Completeness Meter */}
        <div className={CATALOG_SECTION_CARD_CLASS}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Aperçu Vitrine en Direct
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Vérifiez la lisibilité du logo et de la signature éditoriale avant publication.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-[#070b14] border border-slate-200/80 dark:border-white/10 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPreviewSurface('light')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    previewSurface === 'light'
                      ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Fond clair
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSurface('dark')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    previewSurface === 'dark'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Fond sombre
                </button>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/25">
                {completenessPct}% complet
              </span>
            </div>
          </div>

          <div
            className={`rounded-2xl p-4 sm:p-5 border transition-colors flex flex-col sm:flex-row items-start sm:items-center gap-4 ${
              previewSurface === 'dark'
                ? 'bg-[#070b14] border-white/10 text-white'
                : 'bg-[#fafaf8] border-slate-200/90 text-slate-900'
            }`}
          >
            {/* Logo Badge */}
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center shrink-0 overflow-hidden relative">
              {image ? (
                <Image
                  src={image}
                  alt={name || 'Logo'}
                  fill
                  unoptimized={image.startsWith('http')}
                  className="object-contain p-2"
                />
              ) : (
                <span className="text-lg font-extrabold text-slate-800 tracking-tight">
                  {(name.trim() || 'N').slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[15px] font-bold tracking-tight truncate">
                  {label.trim() || name.trim() || 'Nom de la Maison'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium border ${
                    previewSurface === 'dark'
                      ? 'bg-white/[0.06] border-white/10 text-slate-300'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  <Hash size={10} className="opacity-60" />
                  {previewSlug}
                </span>
              </div>
              <p
                className={`text-xs leading-relaxed line-clamp-2 ${
                  previewSurface === 'dark' ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {description.trim() ||
                  "Ajoutez une courte histoire ou utilisez un modèle éditorial ci-dessous pour enrichir la page vitrine de cette maison."}
              </p>
              <div className="flex items-center gap-3 pt-1 flex-wrap">
                {completenessSteps.map((step) => (
                  <span
                    key={step.label}
                    className={`inline-flex items-center gap-1 text-[10.5px] font-semibold ${
                      step.done
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : previewSurface === 'dark'
                        ? 'text-slate-500'
                        : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        step.done ? 'bg-emerald-500' : 'bg-slate-400/50'
                      }`}
                    />
                    {step.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Identité & Routage URL */}
        <div className={CATALOG_SECTION_CARD_CLASS}>
          <h3 className="text-xs font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3 uppercase tracking-wider">
            Identité &amp; Routage Vitrine
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                Nom de la maison *
              </label>
              <input
                ref={nameInputRef}
                required
                type="text"
                className={`${CATALOG_INPUT_CLASS} font-medium`}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ex: Parfums de Marly, Xerjoff, Dior..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                Label affiché sur les fiches
              </label>
              <input
                type="text"
                className={`${CATALOG_INPUT_CLASS} font-medium`}
                value={label}
                onChange={(e) => {
                  setLabelTouched(true);
                  setLabel(e.target.value);
                }}
                placeholder="Ex: Parfums de Marly"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase">
                  Slug (URL Boutique) *
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/[0.05] px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-white/10">
                    {fullStorefrontUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="p-1 rounded-md text-slate-400 hover:text-[#0ea5e9] hover:bg-sky-500/10 transition-colors cursor-pointer"
                    title="Copier le lien vitrine"
                  >
                    {copiedUrl ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                  {editingBrand && (
                    <a
                      href={storefrontPath}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 rounded-md text-slate-400 hover:text-[#0ea5e9] hover:bg-sky-500/10 transition-colors"
                      title="Ouvrir la page marque sur la boutique"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
              <input
                required
                type="text"
                disabled={Boolean(editingBrand)}
                className={`${CATALOG_INPUT_CLASS} ${
                  editingBrand ? 'opacity-65 cursor-not-allowed' : ''
                }`}
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="ex: parfums-de-marly"
              />
              {editingBrand && (
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Le slug reste verrouillé en édition afin de préserver les liens SEO et produits associés.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 3. Logo & Identité Visuelle */}
        <div className={CATALOG_SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Logo de la Maison
            </h3>
            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
            >
              <Link2 size={12} />
              <span>{showUrlInput ? 'Masquer lien direct' : 'Coller une URL image'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {image ? (
              <div className="relative w-24 h-24 rounded-2xl border border-slate-200 dark:border-white/15 bg-white shadow-xs overflow-hidden shrink-0 group">
                <Image
                  src={image}
                  alt="Logo"
                  fill
                  unoptimized={image.startsWith('http')}
                  className="object-contain p-2.5"
                />
                <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="p-2 rounded-xl bg-white text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shadow-xs"
                    title="Retirer le logo"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-24 h-24 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0c101b] flex flex-col items-center justify-center text-slate-400 shrink-0">
                <ImageIcon size={20} className="opacity-60" />
                <span className="text-[10px] font-medium mt-1">Aucun logo</span>
              </div>
            )}

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex-1 rounded-2xl border-2 border-dashed p-4 transition-all cursor-pointer flex items-center gap-3.5 ${
                isDragging
                  ? 'border-[#0ea5e9] bg-sky-500/10'
                  : 'border-slate-200 dark:border-white/12 bg-slate-50/70 dark:bg-[#0c101b] hover:border-[#0ea5e9]/60 hover:bg-sky-500/[0.04]'
              } ${isUploading ? 'opacity-60 pointer-events-none' : ''}`}
            >
              <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                {isUploading ? (
                  <div className="w-4 h-4 border-2 border-sky-300 border-t-[#0ea5e9] rounded-full animate-spin" />
                ) : (
                  <Upload size={17} />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {isUploading
                    ? 'Téléchargement en cours...'
                    : image
                    ? 'Remplacer le logo (glisser-déposer ou cliquer)'
                    : 'Déposez votre logo ici ou cliquez pour parcourir'}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  PNG transparent, SVG ou WebP recommandé · Rendu optimal sur badge blanc et sombre.
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleFileInput}
                disabled={isUploading}
              />
            </label>
          </div>

          {showUrlInput && (
            <div className="pt-1">
              <input
                type="url"
                className={CATALOG_INPUT_CLASS}
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://... ou /uploads/logo-maison.png"
              />
            </div>
          )}
        </div>

        {/* 4. Histoire & Signature Éditoriale */}
        <div className={CATALOG_SECTION_CARD_CLASS}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Histoire &amp; Signature Éditoriale
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10.5px] font-medium text-slate-400">Modèles rapides :</span>
              {EDITORIAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setDescription(tpl.build(name.trim() || 'cette maison'))}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-sky-500/15 hover:text-[#0284c7] dark:hover:text-[#38bdf8] text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10 transition-colors cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <textarea
              className={`${CATALOG_INPUT_CLASS} min-h-[110px] leading-relaxed resize-y p-3`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez l'univers olfactif, l'héritage et la signature de cette maison (affiché sur la page marque SEO)..."
            />
            <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
              <span>Recommandé pour le référencement SEO de la page maison.</span>
              <span className="tabular-nums">{description.trim().length} car.</span>
            </div>
          </div>
        </div>

        <div className="h-4" />
      </form>
    </CatalogSlideOverDrawer>
  );
}
