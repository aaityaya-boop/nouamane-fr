'use client';

import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Cpu,
  Download,
  EyeOff,
  Layout,
  Loader2,
  Minus,
  Moon,
  Palette,
  PanelLeft,
  PanelRight,
  PanelTop,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Shuffle,
  Sliders,
  Sun,
  Terminal,
  Trash2,
  Type,
  Undo2,
  Upload,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  ADMIN_ACCENT_SWATCHES,
  ADMIN_STYLE_PRESETS,
  AdminBackgroundEffect,
  AdminBorderStrength,
  AdminCardStyle,
  AdminChartPalette,
  AdminContentWidth,
  AdminDensityStyle,
  AdminDesignConfig,
  AdminFontChoice,
  AdminHeadbarStyle,
  AdminHeadingStyle,
  AdminPillStyle,
  AdminRadiusStyle,
  AdminShadowLevel,
  AdminSidebarShape,
  AdminSidebarTone,
  AdminTableStyle,
  AdminTaskbarStyle,
  useAdminTheme,
} from '@/context/AdminThemeContext';
import {
  PAIRED_COMPLETE_RECIPES,
  type PairedRecipeCategory,
  resolvePairedRecipePatch,
} from './appearanceRecipes';
import SidebarEnginePanel, {
  SIDEBAR_MATERIALS,
  SIDEBAR_SHAPES,
} from './SidebarEnginePanel';

type StudioTab = 'themes' | 'sidebar' | 'layout' | 'surfaces' | 'comfort' | 'custom';

const FONT_OPTIONS: Array<{
  id: AdminFontChoice;
  label: string;
  spec: string;
  previewFont: string;
}> = [
  { id: 'inter', label: 'Inter', spec: 'Sans-serif précision', previewFont: 'var(--font-admin), sans-serif' },
  { id: 'jakarta', label: 'Plus Jakarta Sans', spec: 'Géométrique moderne', previewFont: 'var(--font-admin-jakarta), sans-serif' },
  { id: 'manrope', label: 'Manrope', spec: 'Architectural épuré', previewFont: 'var(--font-admin-manrope), sans-serif' },
  { id: 'dm_sans', label: 'DM Sans', spec: 'Minimaliste net', previewFont: 'var(--font-admin-dm), sans-serif' },
  { id: 'serif', label: 'Playfair Display', spec: 'Éditorial maison', previewFont: 'var(--font-admin-serif), Georgia, serif' },
  { id: 'cormorant', label: 'Cormorant Garamond', spec: 'Haute parfumerie', previewFont: 'var(--font-admin-cormorant), Georgia, serif' },
  { id: 'mono', label: 'JetBrains Mono', spec: 'Technique tabulaire', previewFont: 'var(--font-admin-mono), monospace' },
  { id: 'system', label: 'Système Natif', spec: 'SF Pro / Segoe UI', previewFont: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
];

const LAYOUT_BLUEPRINTS: Array<{
  id: string;
  label: string;
  desc: string;
  patch: Partial<AdminDesignConfig>;
  kind: 'floating' | 'docked' | 'right' | 'focus' | 'compact';
}> = [
  {
    id: 'floating',
    label: 'Flottant Moderne',
    desc: 'Menu gauche détaché + en-tête flottant',
    kind: 'floating',
    patch: {
      sidebarHidden: false,
      sidebarPosition: 'left',
      sidebarShape: 'floating',
      headbarStyle: 'floating',
      taskbarStyle: 'floating_dock',
      taskbarShowOnDesktop: false,
      contentWidth: 'wide',
      density: 'comfortable',
    },
  },
  {
    id: 'docked',
    label: 'Bureau Ancré',
    desc: 'Barres collées bord à bord, zéro marge',
    kind: 'docked',
    patch: {
      sidebarHidden: false,
      sidebarPosition: 'left',
      sidebarShape: 'docked',
      headbarStyle: 'docked',
      taskbarStyle: 'windows_bar',
      taskbarShowOnDesktop: false,
      contentWidth: 'wide',
    },
  },
  {
    id: 'right',
    label: 'Navigation à Droite',
    desc: 'Menu à droite, contenu principal à gauche',
    kind: 'right',
    patch: {
      sidebarHidden: false,
      sidebarPosition: 'right',
      sidebarShape: 'floating',
      headbarStyle: 'floating',
      taskbarShowOnDesktop: false,
    },
  },
  {
    id: 'focus',
    label: 'Focus Plein Écran',
    desc: 'Sans barre latérale + dock discret en bas',
    kind: 'focus',
    patch: {
      sidebarHidden: true,
      headbarStyle: 'compact_slim',
      taskbarStyle: 'floating_dock',
      taskbarShowOnDesktop: true,
      taskbarShowLabels: true,
      contentWidth: 'full',
    },
  },
  {
    id: 'compact',
    label: 'Poste Haute Densité',
    desc: 'Largeur 100%, menu étroit et lignes denses',
    kind: 'compact',
    patch: {
      sidebarHidden: false,
      sidebarPosition: 'left',
      sidebarShape: 'docked',
      sidebarWidthPx: 242,
      headbarStyle: 'compact_slim',
      headbarHeightPx: 46,
      taskbarStyle: 'none',
      taskbarShowOnDesktop: false,
      contentWidth: 'full',
      density: 'compact',
      rootFontSizePx: 14,
      tableStyle: 'striped',
    },
  },
];

const HEADBAR_OPTIONS: Array<{
  id: AdminHeadbarStyle;
  label: string;
  desc: string;
  previewKind: 'glass' | 'floating' | 'split' | 'docked' | 'dark' | 'accent' | 'slim' | 'minimal' | 'double' | 'ink' | 'centerpill' | 'architect';
}> = [
  { id: 'floating', label: 'Capsule Flottante', desc: 'Suspendue avec bordure fine', previewKind: 'floating' },
  { id: 'docked', label: 'Ancrée Pleine Largeur', desc: 'Bord à bord classique', previewKind: 'docked' },
  { id: 'compact_slim', label: 'Barre Fine', desc: 'Hauteur réduite, gain d’espace', previewKind: 'slim' },
  { id: 'minimal', label: 'Minimaliste', desc: 'Transparente + filet discret', previewKind: 'minimal' },
  { id: 'obsidian', label: 'Obsidienne', desc: 'Bandeau sombre permanent', previewKind: 'dark' },
  { id: 'translucent_frosted', label: 'Verre Givré', desc: 'Surface translucide douce', previewKind: 'glass' },
  { id: 'liquid_glass', label: 'Verre Optique', desc: 'Flou prononcé & bord lumineux', previewKind: 'glass' },
  { id: 'glass_pill_center', label: 'Pilule Centrée', desc: 'Barre panoramique centrée', previewKind: 'centerpill' },
  { id: 'capsule_split', label: 'Îlots Séparés', desc: 'Groupes d’actions détachés', previewKind: 'split' },
  { id: 'double_decker', label: 'Filet Signature', desc: 'Soulignée par votre accent', previewKind: 'double' },
  { id: 'accent_band', label: 'Bandeau Accent', desc: 'Teintée par votre couleur', previewKind: 'accent' },
  { id: 'monochrome_ink', label: 'Encre Éditoriale', desc: 'Papier ivoire ou noir mat', previewKind: 'ink' },
  { id: 'bordered_architect', label: 'Cadre Architecte', desc: 'Contour net structuré', previewKind: 'architect' },
];

const SIDEBAR_TONE_OPTIONS: Array<{
  id: AdminSidebarTone;
  label: string;
  swatch: string;
}> = [
  { id: 'auto', label: 'Adaptative', swatch: '#ffffff' },
  { id: 'obsidian', label: 'Obsidienne', swatch: '#0b0f18' },
  { id: 'graphite_rail', label: 'Graphite', swatch: '#181a1f' },
  { id: 'midnight_blue', label: 'Bleu Nuit', swatch: '#0f1d40' },
  { id: 'translucent', label: 'Verre Givré', swatch: 'linear-gradient(135deg,#f1f5f9,#cbd5e1)' },
  { id: 'liquid_glass', label: 'Verre Optique', swatch: 'linear-gradient(135deg,#e0f2fe,#ffffff)' },
  { id: 'forest_velvet', label: 'Forêt Pin', swatch: '#0d2b20' },
  { id: 'burgundy_atelier', label: 'Bordeaux', swatch: '#2e0f1c' },
  { id: 'espresso_lux', label: 'Expresso', swatch: '#2a1d17' },
  { id: 'linen_paper', label: 'Lin Papier', swatch: '#f7f3ea' },
  { id: 'frosted_iris', label: 'Brume Indigo', swatch: 'linear-gradient(135deg,#e0e7ff,#f3e8ff)' },
  { id: 'tinted', label: 'Voile Accent', swatch: 'linear-gradient(135deg,#bae6fd,#f8fafc)' },
  { id: 'accent_solid', label: 'Accent Plein', swatch: '#0ea5e9' },
  { id: 'minimal_border', label: 'Transparente', swatch: 'transparent' },
];

const SIDEBAR_SHAPE_OPTIONS: Array<{ id: AdminSidebarShape; label: string; desc: string }> = [
  { id: 'floating', label: 'Flottante', desc: 'Détachée des bords' },
  { id: 'docked', label: 'Ancrée', desc: 'Pleine hauteur' },
  { id: 'inset_frame', label: 'Encastrée', desc: 'Marges uniformes' },
  { id: 'pill_nav', label: 'Arrondie', desc: 'Coins souples' },
  { id: 'icon_dock', label: 'Capsule', desc: 'Silhouette compacte' },
];

const TASKBAR_STYLE_OPTIONS: Array<{
  id: AdminTaskbarStyle;
  label: string;
  desc: string;
}> = [
  { id: 'floating_dock', label: 'Dock Flottant', desc: 'Capsule centrée en bas' },
  { id: 'windows_bar', label: 'Barre Pleine', desc: 'Ancrée sur toute la largeur' },
  { id: 'obsidian_bar', label: 'Barre Obsidienne', desc: 'Socle sombre contrasté' },
  { id: 'glass_shelf', label: 'Étagère Verre', desc: 'Surface translucide continue' },
  { id: 'minimal_line', label: 'Filet Discret', desc: 'Transparente + ligne fine' },
  { id: 'ribbon_tab', label: 'Ruban Accent', desc: 'Filet supérieur coloré' },
  { id: 'capsule_split', label: 'Capsules', desc: 'Boutons regroupés en pilule' },
  { id: 'compact_pills', label: 'Pilules Tactiles', desc: 'Accès rapide mobile/tablette' },
  { id: 'accent_bar', label: 'Bande Signature', desc: 'Habillée de votre accent' },
  { id: 'none', label: 'Masquée', desc: 'Libère 100% du bas d’écran' },
];

const CARD_STYLE_OPTIONS: Array<{ id: AdminCardStyle; label: string; desc: string }> = [
  { id: 'bordered', label: 'Bordure Architecte', desc: 'Contour net, zéro flou, très lisible' },
  { id: 'flat', label: 'Mat Uni', desc: 'Surface plane sans ombre' },
  { id: 'elevated', label: 'Élévation Douce', desc: 'Relief subtil sur ombre diffuse' },
  { id: 'glass', label: 'Verre Givré', desc: 'Translucidité équilibrée' },
  { id: 'frosted_crystal', label: 'Cristal Satiné', desc: 'Flou prononcé & liseré fin' },
  { id: 'real_glass', label: 'Verre Optique', desc: 'Reflet spéculaire sur fond profond' },
  { id: 'tinted_smoke', label: 'Verre Fumé', desc: 'Surface minérale teintée' },
  { id: 'neumorphic_soft', label: 'Relief Sculpté', desc: 'Volume tactile par double ombrage' },
];

const CHART_PALETTE_OPTIONS: Array<{
  id: AdminChartPalette;
  label: string;
  colors: [string, string, string];
}> = [
  { id: 'default', label: 'Céruléen & Émeraude', colors: ['#0ea5e9', '#10b981', '#6366f1'] },
  { id: 'emerald_pro', label: 'Sauge & Pin', colors: ['#059669', '#14b8a6', '#065f46'] },
  { id: 'monochrome', label: 'Graphite Pur', colors: ['#18181b', '#64748b', '#cbd5e1'] },
  { id: 'luxury_gold', label: 'Terre & Bronze', colors: ['#92400e', '#b45309', '#78350f'] },
];

// Real WCAG 2.1 contrast ratio helper so custom themes always stay readable
function getLuminance(hex: string): number | null {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const rgb = [0, 2, 4].map((offset) => {
    const c = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function getContrastRatio(hexA: string, hexB: string): number | null {
  const l1 = getLuminance(hexA);
  const l2 = getLuminance(hexB);
  if (l1 === null || l2 === null) return null;
  const brightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  return Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

function encodeShareCode(theme: 'light' | 'dark', design: AdminDesignConfig): string {
  const payload = JSON.stringify({ t: theme, d: design });
  const encoded = btoa(unescape(encodeURIComponent(payload)));
  return `NAY-STYLE:${encoded}`;
}

function decodeShareCode(code: string): { theme?: 'light' | 'dark'; design: Partial<AdminDesignConfig> } | null {
  const trimmed = code.trim();
  const raw = trimmed.startsWith('NAY-STYLE:') ? trimmed.slice('NAY-STYLE:'.length) : trimmed;
  try {
    const jsonStr = decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(jsonStr);
    if (parsed?.d && typeof parsed.d === 'object') {
      return {
        theme: parsed.t === 'dark' ? 'dark' : parsed.t === 'light' ? 'light' : undefined,
        design: parsed.d,
      };
    }
    if (parsed?.design && typeof parsed.design === 'object') {
      return {
        theme: parsed.theme === 'dark' ? 'dark' : parsed.theme === 'light' ? 'light' : undefined,
        design: parsed.design,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function StudioToggleRow({
  title,
  description,
  checked,
  accentColor,
  onToggle,
}: {
  title: string;
  description?: string;
  checked: boolean;
  accentColor: string;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/60 dark:bg-[#070a11]">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-900 dark:text-white">{title}</div>
        {description && (
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`w-10 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
          checked ? '' : 'bg-slate-300 dark:bg-white/20'
        }`}
        style={checked ? { backgroundColor: accentColor } : undefined}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform mt-0.5 ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

function FreeColorOverrideCard({
  label,
  value,
  fallback,
  onChange,
  onClear,
}: {
  label: string;
  value: string;
  fallback: string;
  onChange: (hex: string) => void;
  onClear: () => void;
}) {
  const isSet = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/60 dark:bg-[#070a11] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white">{label}</span>
        {isSet && (
          <button
            type="button"
            onClick={onClear}
            className="text-[10.5px] font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
          >
            Auto
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={isSet ? value : fallback}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent cursor-pointer p-0.5 shrink-0"
        />
        <span className="text-xs font-mono text-slate-600 dark:text-slate-300 uppercase">
          {isSet ? value : 'Auto (Thème)'}
        </span>
      </div>
    </div>
  );
}

export default function AdminAppearanceStudio() {
  const {
    theme,
    setTheme,
    design,
    updateDesign,
    resetDesign,
    savedProfiles,
    saveCurrentProfile,
    applySavedProfile,
    deleteSavedProfile,
    isSidebarCollapsed,
    setSidebarCollapsed,
    isPrivacyHidden,
    setPrivacyHidden,
    accountOwner,
    syncStatus,
  } = useAdminTheme();

  const [activeTab, setActiveTab] = useState<StudioTab>('sidebar');
  const [inspectorMode, setInspectorMode] = useState<'viewport' | 'tokens'>('viewport');
  const [historyStack, setHistoryStack] = useState<AdminDesignConfig[]>([]);
  const [mixIndex, setMixIndex] = useState(0);
  const [copiedCss, setCopiedCss] = useState(false);
  const [recipeCategory, setRecipeCategory] = useState<PairedRecipeCategory>('all');
  const [showAllPalettes, setShowAllPalettes] = useState(false);
  const [showAdvancedJson, setShowAdvancedJson] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [shareCodeInput, setShareCodeInput] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [rawJsonDraft, setRawJsonDraft] = useState<string>(() => JSON.stringify(design, null, 2));

  const applyEngineDesign = (patch: Partial<AdminDesignConfig>) => {
    setHistoryStack((prev) => [...prev.slice(-11), design]);
    updateDesign(patch);
  };

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    updateDesign(previous);
    flashStatus('Dernière modification annulée');
  };

  const handleHarmonicMix = () => {
    const curatedMixes: Array<{ name: string; patch: Partial<AdminDesignConfig> }> = [
      { name: 'Carbone Lame Galbée', patch: { sidebarTone: 'carbon_weave', sidebarShape: 'curved_blade', accentColor: '#0ea5e9', cardStyle: 'bordered' } },
      { name: 'Cobalt Rail Signature', patch: { sidebarTone: 'cobalt_noir', sidebarShape: 'accent_rail', accentColor: '#3b82f6', cardStyle: 'elevated' } },
      { name: 'Velours Indigo Halo', patch: { sidebarTone: 'indigo_velvet', sidebarShape: 'framed_glass', accentColor: '#6366f1', cardStyle: 'frosted_crystal' } },
      { name: 'Abysse Émeraude', patch: { sidebarTone: 'abyssal_teal', sidebarShape: 'split_island', accentColor: '#10b981', cardStyle: 'glass' } },
      { name: 'Porcelaine Équerre 0px', patch: { sidebarTone: 'arctic_porcelain', sidebarShape: 'architect_sharp', accentColor: '#0284c7', cardStyle: 'bordered' } },
      { name: 'Obsidienne Rose', patch: { sidebarTone: 'rose_obsidian', sidebarShape: 'floating', accentColor: '#e11d48', cardStyle: 'real_glass' } },
    ];
    const picked = curatedMixes[mixIndex % curatedMixes.length];
    setMixIndex((i) => i + 1);
    applyEngineDesign({ ...picked.patch, sidebarHidden: false });
    flashStatus(`Mix harmonique « ${picked.name} »`);
  };

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 2600);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    saveCurrentProfile(newProfileName);
    flashStatus(`Style « ${newProfileName.trim()} » enregistré`);
    setNewProfileName('');
  };

  const handleCopyShareCode = () => {
    const code = encodeShareCode(theme, design);
    navigator.clipboard?.writeText(code);
    setCopiedShare(true);
    flashStatus('Code de style copié — partagez-le à un collègue');
    setTimeout(() => setCopiedShare(false), 2200);
  };

  const handleApplyShareCode = () => {
    setImportError(null);
    const decoded = decodeShareCode(shareCodeInput);
    if (!decoded) {
      setImportError('Code de style invalide. Vérifiez le texte collé (format NAY-STYLE:...).');
      return;
    }
    if (decoded.theme) setTheme(decoded.theme);
    updateDesign(decoded.design);
    setShareCodeInput('');
    flashStatus('Style partagé appliqué à votre compte');
  };

  const handleExport = () => {
    const payload = JSON.stringify({ theme, design }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nay-style-${(accountOwner?.name || 'compte').toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('Fichier de style exporté');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed.theme === 'light' || parsed.theme === 'dark') setTheme(parsed.theme);
        if (parsed.design && typeof parsed.design === 'object') {
          updateDesign(parsed.design as Partial<AdminDesignConfig>);
        }
        flashStatus('Style importé et appliqué');
      } catch {
        setImportError('Fichier JSON invalide.');
      }
    };
    reader.readAsText(file);
  };

  const handleApplyRawJson = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(rawJsonDraft);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setImportError('Le JSON doit être un objet valide.');
        return;
      }
      updateDesign(parsed as Partial<AdminDesignConfig>);
      flashStatus('Configuration JSON appliquée');
    } catch {
      setImportError('Syntaxe JSON invalide.');
    }
  };

  const activePresetObj =
    ADMIN_STYLE_PRESETS.find((p) => p.id === design.stylePreset) || ADMIN_STYLE_PRESETS[0];
  const activeFontObj = FONT_OPTIONS.find((f) => f.id === design.fontFamily) || FONT_OPTIONS[0];
  const activePaletteObj =
    CHART_PALETTE_OPTIONS.find((c) => c.id === design.chartPalette) || CHART_PALETTE_OPTIONS[0];

  const previewCanvasBg = design.customBgColor
    ? design.customBgColor
    : theme === 'dark'
    ? activePresetObj.darkBg
    : activePresetObj.lightBg;

  const isGlassSurface =
    design.cardStyle === 'real_glass' ||
    design.cardStyle === 'frosted_crystal' ||
    design.cardStyle === 'prism_edge' ||
    design.cardStyle === 'tinted_smoke' ||
    design.cardStyle === 'liquid' ||
    design.cardStyle === 'glass';

  const previewCardHex = design.customCardColor || (theme === 'dark' ? '#0b0f18' : '#ffffff');
  const previewTextHex = design.customTextColor || (theme === 'dark' ? '#f8fafc' : '#0f172a');
  const textContrastRatio = useMemo(
    () => getContrastRatio(previewCardHex, previewTextHex),
    [previewCardHex, previewTextHex]
  );
  const accentContrastOnWhite = useMemo(
    () => getContrastRatio(design.accentColor, '#ffffff'),
    [design.accentColor]
  );

  const previewRadiusPx =
    typeof design.customRadiusPx === 'number'
      ? `${design.customRadiusPx}px`
      : design.borderRadius === 'sharp'
      ? '6px'
      : design.borderRadius === 'pill'
      ? '18px'
      : '12px';

  const previewBtnRadius =
    design.pillStyle === 'square' ? '5px' : design.pillStyle === 'capsule' ? '9999px' : '8px';

  const activeSidebarMaterial =
    SIDEBAR_MATERIALS.find((m) => m.id === design.sidebarTone) || SIDEBAR_MATERIALS[0];
  const activeSidebarShapeObj =
    SIDEBAR_SHAPES.find((s) => s.id === design.sidebarShape) || SIDEBAR_SHAPES[0];

  const previewSidebarBg =
    design.sidebarTone === 'accent_solid'
      ? design.accentColor
      : design.sidebarTone === 'auto'
      ? theme === 'dark'
        ? '#0b0f18'
        : '#ffffff'
      : activeSidebarMaterial.previewBg;

  const liveCssTokensSnippet = useMemo(() => {
    return [
      `/* NAY UI Engine — Active Runtime Tokens */`,
      `:root[data-theme="${theme}"] {`,
      `  --admin-accent: ${design.accentColor};`,
      `  --admin-sidebar-w: ${design.sidebarWidthPx ?? 284}px;`,
      `  --admin-headbar-h: ${design.headbarHeightPx ?? 54}px;`,
      `  --admin-glass-blur: ${design.glassBlurPx ?? 24}px;`,
      `  --admin-glass-alpha: ${((design.glassOpacityPct ?? 78) / 100).toFixed(2)};`,
      `}`,
      `/* Attributes */`,
      `data-admin-sidebar="${design.sidebarTone}"`,
      `data-admin-sidebar-shape="${design.sidebarShape}"`,
      `data-admin-sidebar-pos="${design.sidebarPosition}"`,
      `data-admin-headbar="${design.headbarStyle}"`,
      `data-admin-taskbar="${design.taskbarStyle}"`,
      `data-admin-card="${design.cardStyle}"`,
      `data-admin-font="${design.fontFamily}"`,
      `data-admin-radius="${design.borderRadius}"`,
    ].join('\n');
  }, [theme, design]);

  const previewHeadbarBg =
    design.headbarStyle === 'obsidian'
      ? '#0b0f18'
      : design.headbarStyle === 'accent_band'
      ? design.accentColor
      : design.headbarStyle === 'minimal' || design.headbarStyle === 'capsule_split'
      ? 'transparent'
      : design.headbarStyle === 'monochrome_ink'
      ? theme === 'dark'
        ? '#0b0c0e'
        : '#faf8f3'
      : theme === 'dark'
      ? '#0b0f18'
      : '#ffffff';

  const previewHeadbarLightText =
    design.headbarStyle === 'obsidian' || design.headbarStyle === 'accent_band' || theme === 'dark';

  const filteredRecipes = useMemo(
    () =>
      PAIRED_COMPLETE_RECIPES.filter(
        (rec) => recipeCategory === 'all' || rec.category === recipeCategory
      ),
    [recipeCategory]
  );

  // Curated accent swatches (remove gold/amber clutter from top defaults; users still have full color picker)
  const curatedSwatches = useMemo(
    () =>
      ADMIN_ACCENT_SWATCHES.filter(
        (s) => !['#b45309', '#d97706', '#78350f'].includes(s.hex.toLowerCase())
      ),
    []
  );

  const initials = accountOwner?.name
    ? accountOwner.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'NA';

  return (
    <div className="space-y-5">
      {/* ── 1. REAL-TIME THEME ENGINE TELEMETRY COMMAND BAR ─────────────────── */}
      <div className="bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
              style={{ backgroundColor: design.accentColor }}
            >
              <Cpu size={17} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white truncate">
                  NAY UI Engine · {accountOwner?.name || 'Compte actif'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Rendu en direct
                </span>
                {textContrastRatio !== null && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] tabular-nums">
                    WCAG {textContrastRatio}:1 {textContrastRatio >= 7 ? 'AAA' : textContrastRatio >= 4.5 ? 'AA' : 'Faible'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                <span>Sidebar : <strong className="text-slate-800 dark:text-slate-200">{activeSidebarMaterial.label}</strong></span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span>Forme : <strong className="text-slate-800 dark:text-slate-200">{activeSidebarShapeObj.label}</strong></span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span>Police : <strong className="text-slate-800 dark:text-slate-200">{activeFontObj.label}</strong></span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span>Largeur : <strong className="text-slate-800 dark:text-slate-200">{design.sidebarWidthPx ?? 284}px</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {/* Harmonic Mixer */}
            <button
              type="button"
              onClick={handleHarmonicMix}
              className="h-8.5 inline-flex items-center gap-1.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-[11px] font-bold transition-colors cursor-pointer"
              title="Composer une combinaison harmonieuse en 1 clic"
            >
              <Shuffle size={12} />
              <span>Mixer</span>
            </button>

            {/* Undo Last Engine Change */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyStack.length === 0}
              className="h-8.5 inline-flex items-center gap-1.5 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-[#070a11] dark:hover:bg-white/[0.08] border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Annuler la dernière modification"
            >
              <Undo2 size={12} />
              <span>Annuler</span>
              {historyStack.length > 0 && (
                <span className="text-[9.5px] opacity-60 tabular-nums">({historyStack.length})</span>
              )}
            </button>

            {/* Quick Day / Night Switch */}
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun size={12} />
                <span>Clair</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#141c2c] text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon size={12} />
                <span>Sombre</span>
              </button>
            </div>

            {/* Sync Status */}
            <div className="text-[11px] font-semibold">
              {syncStatus === 'saving' && (
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 px-2 py-1">
                  <Loader2 size={12} className="animate-spin" />
                  <span>Sync...</span>
                </span>
              )}
              {syncStatus === 'saved' && (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  <CheckCircle2 size={12} />
                  <span>Compte sync</span>
                </span>
              )}
              {syncStatus === 'local' && (
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06] px-2.5 py-1 rounded-lg">
                  <UserCheck size={12} />
                  <span>Local</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {importError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
          {importError}
        </div>
      )}

      {/* ── 2. 6-MODULE ENGINE NAVIGATOR ────────────────────────────────────── */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] overflow-x-auto max-w-full"
        style={{ scrollbarWidth: 'none' }}
      >
        {(
          [
            { id: 'sidebar', label: 'Moteur Sidebar (24×10)', icon: PanelLeft },
            { id: 'themes', label: 'Thèmes Complets', icon: Palette },
            { id: 'layout', label: 'En-tête & Dock', icon: PanelTop },
            { id: 'surfaces', label: 'Surfaces & Typo', icon: Type },
            { id: 'comfort', label: 'Confort & Densité', icon: Sliders },
            { id: 'custom', label: 'Tokens & Partage', icon: Wrench },
          ] as Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ size?: number }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'custom') setRawJsonDraft(JSON.stringify(design, null, 2));
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
              style={active ? { backgroundColor: design.accentColor } : undefined}
            >
              <Icon size={13.5} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── 3. MAIN SPLIT ENGINE WORKBENCH (8 COLS INSPECTOR + 4 COLS VIEWPORT) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] rounded-2xl divide-y divide-slate-100 dark:divide-white/[0.06]">
          {/* ================= TAB 0: DEDICATED SIDEBAR ENGINE (24 x 10) ================= */}
          {activeTab === 'sidebar' && (
            <SidebarEnginePanel
              design={design}
              isSidebarCollapsed={isSidebarCollapsed}
              setSidebarCollapsed={setSidebarCollapsed}
              updateDesign={applyEngineDesign}
              onFlash={flashStatus}
            />
          )}
          {/* ================= TAB 1: THEMES & COLORS ================= */}
          {activeTab === 'themes' && (
            <>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Thèmes complets prêts à l&apos;emploi
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Chaque thème calibre automatiquement le fond, la barre latérale, l&apos;en-tête, les cartes et la typographie en mode clair ou sombre.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap shrink-0">
                    {(
                      [
                        { id: 'all', label: 'Tous' },
                        { id: 'signature', label: 'Signature' },
                        { id: 'glass', label: 'Verre' },
                        { id: 'luxury', label: 'Maison' },
                        { id: 'focus', label: 'Productivité' },
                      ] as Array<{ id: PairedRecipeCategory; label: string }>
                    ).map((cat) => {
                      const activeCat = recipeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setRecipeCategory(cat.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                            activeCat
                              ? 'text-white border-transparent'
                              : 'border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                          }`}
                          style={activeCat ? { backgroundColor: design.accentColor } : undefined}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visual Mini-Dashboard Theme Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {filteredRecipes.map((rec) => {
                    const lightPatch = resolvePairedRecipePatch(rec, 'light');
                    const darkPatch = resolvePairedRecipePatch(rec, 'dark');
                    const isLightMatch =
                      theme === 'light' &&
                      design.stylePreset === lightPatch.stylePreset &&
                      (lightPatch.headbarStyle ? design.headbarStyle === lightPatch.headbarStyle : true) &&
                      (lightPatch.sidebarTone ? design.sidebarTone === lightPatch.sidebarTone : true);
                    const isDarkMatch =
                      theme === 'dark' &&
                      design.stylePreset === darkPatch.stylePreset &&
                      (darkPatch.headbarStyle ? design.headbarStyle === darkPatch.headbarStyle : true) &&
                      (darkPatch.sidebarTone ? design.sidebarTone === darkPatch.sidebarTone : true);
                    const isAnyMatch = isLightMatch || isDarkMatch;
                    const thumb = theme === 'dark' ? rec.darkSwatch : rec.lightSwatch;
                    const sidebarHidden = rec.basePatch.sidebarHidden === true;
                    const sidebarRight = rec.basePatch.sidebarPosition === 'right';

                    return (
                      <div
                        key={rec.id}
                        className={`rounded-2xl border overflow-hidden transition-all flex flex-col justify-between ${
                          isAnyMatch
                            ? 'border-[#0ea5e9] ring-1 ring-[#0ea5e9]/30 bg-sky-500/[0.02] dark:bg-sky-500/[0.04]'
                            : 'border-slate-200/90 dark:border-white/[0.08] bg-slate-50/40 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        {/* Real Visual Mini-App Thumbnail */}
                        <div
                          onClick={() => {
                            const patch = theme === 'dark' ? darkPatch : lightPatch;
                            updateDesign(patch);
                            flashStatus(`Thème « ${rec.name} » activé`);
                          }}
                          className="h-24 p-2.5 flex gap-1.5 cursor-pointer relative border-b border-slate-200/70 dark:border-white/[0.06]"
                          style={{
                            backgroundColor: thumb[0],
                            flexDirection: sidebarRight ? 'row-reverse' : 'row',
                          }}
                        >
                          {!sidebarHidden && (
                            <div
                              className="w-6 rounded-md p-1 flex flex-col items-center justify-between border border-black/10 dark:border-white/10 shrink-0"
                              style={{ backgroundColor: thumb[2] }}
                            >
                              <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: thumb[1] }} />
                              <div className="space-y-1 w-full flex flex-col items-center">
                                <span className="w-3 h-0.5 rounded-full bg-slate-400/50" />
                                <span className="w-3 h-0.5 rounded-full bg-slate-400/35" />
                              </div>
                            </div>
                          )}
                          <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                            <div
                              className="h-4 rounded-md px-1.5 flex items-center justify-between border border-black/8 dark:border-white/10"
                              style={{ backgroundColor: thumb[2] }}
                            >
                              <span className="w-8 h-1 rounded-full bg-slate-400/45" />
                              <span className="w-4 h-1.5 rounded-full" style={{ backgroundColor: thumb[1] }} />
                            </div>
                            <div
                              className="flex-1 rounded-md p-1.5 border border-black/8 dark:border-white/10 flex flex-col justify-between"
                              style={{ backgroundColor: thumb[2] }}
                            >
                              <div className="flex items-center justify-between">
                                <span className="w-10 h-1.5 rounded-full bg-slate-400/50" />
                                <span className="w-3 h-1 rounded-full bg-emerald-500/70" />
                              </div>
                              <div className="flex items-end gap-1 h-4">
                                <span className="flex-1 h-2/4 rounded-xs opacity-45" style={{ backgroundColor: thumb[1] }} />
                                <span className="flex-1 h-3/4 rounded-xs opacity-65" style={{ backgroundColor: thumb[1] }} />
                                <span className="flex-1 h-full rounded-xs" style={{ backgroundColor: thumb[1] }} />
                                <span className="flex-1 h-2/3 rounded-xs opacity-55" style={{ backgroundColor: thumb[1] }} />
                              </div>
                            </div>
                          </div>
                          {isAnyMatch && (
                            <span
                              className="absolute top-1.5 right-1.5 w-4.5 h-4.5 rounded-full text-white flex items-center justify-center shadow-xs"
                              style={{ backgroundColor: design.accentColor }}
                            >
                              <Check size={10} strokeWidth={3} />
                            </span>
                          )}
                        </div>

                        {/* Metadata + Light/Dark 1-click actions */}
                        <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {rec.name}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">
                              {rec.desc}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTheme('light');
                                updateDesign(lightPatch);
                                flashStatus(`« ${rec.name} » (Clair)`);
                              }}
                              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                isLightMatch
                                  ? 'text-white border-transparent'
                                  : 'bg-white dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200'
                              }`}
                              style={isLightMatch ? { backgroundColor: design.accentColor } : undefined}
                            >
                              <Sun size={11} />
                              <span>Clair</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTheme('dark');
                                updateDesign(darkPatch);
                                flashStatus(`« ${rec.name} » (Sombre)`);
                              }}
                              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                isDarkMatch
                                  ? 'text-white border-transparent'
                                  : 'bg-slate-900/[0.04] dark:bg-[#0e1422] hover:bg-slate-900 hover:text-white dark:hover:bg-[#172033] border-slate-200/80 dark:border-white/[0.08] text-slate-800 dark:text-slate-200'
                              }`}
                              style={isDarkMatch ? { backgroundColor: design.accentColor } : undefined}
                            >
                              <Moon size={11} />
                              <span>Sombre</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Signature Accent Color */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Couleur d&apos;accentuation personnelle
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Appliquée aux boutons principaux, filtres actifs et repères visuels.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {accentContrastOnWhite !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold border ${
                          accentContrastOnWhite >= 4.5
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08]'
                        }`}
                        title="Contraste du texte blanc sur votre couleur d'accent"
                      >
                        Contraste {accentContrastOnWhite}:1
                      </span>
                    )}
                    <input
                      type="color"
                      aria-label="Couleur d'accent personnalisée"
                      value={design.accentColor}
                      onChange={(e) => updateDesign({ accentColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent cursor-pointer p-0.5"
                    />
                    <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 uppercase">
                      {design.accentColor}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {curatedSwatches.map((swatch) => {
                    const active = design.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => updateDesign({ accentColor: swatch.hex })}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-slate-900 dark:border-white bg-slate-900/[0.04] dark:bg-white/[0.08] text-slate-900 dark:text-white font-semibold'
                            : 'border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: swatch.hex }} />
                        <span>{swatch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible Full 30-Palette Explorer */}
              <div className="p-5 sm:p-6 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowAllPalettes((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Palette étendue ({ADMIN_STYLE_PRESETS.length} nuances d&apos;ambiance)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Affinez uniquement la teinte de fond sans changer votre disposition actuelle.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 shrink-0">
                    <span>{showAllPalettes ? 'Masquer' : 'Explorer'}</span>
                    {showAllPalettes ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </span>
                </button>

                {showAllPalettes && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2">
                    {ADMIN_STYLE_PRESETS.map((preset) => {
                      const active = design.stylePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            updateDesign({
                              stylePreset: preset.id,
                              accentColor: preset.defaultAccent,
                              customBgColor: '',
                            });
                            flashStatus(`Ambiance « ${preset.name} »`);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                            active
                              ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                              : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/50 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                          }`}
                        >
                          <div className="h-5 w-full rounded-md overflow-hidden flex border border-black/10 dark:border-white/10">
                            <span className="w-1/2 h-full" style={{ backgroundColor: preset.lightBg }} />
                            <span className="w-1/2 h-full" style={{ backgroundColor: preset.darkBg }} />
                          </div>
                          <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                            {preset.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ================= TAB 2: LAYOUT & NAVIGATION BARS ================= */}
          {activeTab === 'layout' && (
            <>
              {/* 5 Visual Layout Blueprints */}
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layout size={15} style={{ color: design.accentColor }} />
                    <span>Architectures d&apos;espace de travail</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Choisissez l&apos;organisation générale de votre console en un clic, puis ajustez chaque barre si besoin.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {LAYOUT_BLUEPRINTS.map((bp) => {
                    const isSelected =
                      (bp.kind === 'focus' && design.sidebarHidden) ||
                      (bp.kind === 'right' && !design.sidebarHidden && design.sidebarPosition === 'right') ||
                      (bp.kind === 'compact' && !design.sidebarHidden && design.density === 'compact' && design.sidebarShape === 'docked') ||
                      (bp.kind === 'docked' && !design.sidebarHidden && design.sidebarPosition === 'left' && design.sidebarShape === 'docked' && design.density !== 'compact') ||
                      (bp.kind === 'floating' && !design.sidebarHidden && design.sidebarPosition === 'left' && design.sidebarShape === 'floating');

                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => {
                          updateDesign(bp.patch);
                          flashStatus(`Disposition « ${bp.label} » appliquée`);
                        }}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                            : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        {/* Blueprint Mini Schematic */}
                        <div
                          className={`h-14 rounded-lg bg-slate-200/60 dark:bg-[#0e131f] border border-slate-300/60 dark:border-white/[0.08] p-1 flex gap-1 ${
                            bp.kind === 'right' ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          {bp.kind !== 'focus' && (
                            <div
                              className={`h-full bg-slate-400/50 dark:bg-white/20 ${
                                bp.kind === 'compact' ? 'w-2.5 rounded-xs' : bp.kind === 'docked' ? 'w-3.5 rounded-xs' : 'w-3.5 rounded'
                              }`}
                            />
                          )}
                          <div className="flex-1 flex flex-col gap-1">
                            <div className="h-2 rounded-xs bg-slate-400/40 dark:bg-white/15" />
                            <div className="flex-1 rounded-xs bg-white/80 dark:bg-white/[0.06]" />
                            {bp.kind === 'focus' && (
                              <div className="h-2 w-2/3 mx-auto rounded-full" style={{ backgroundColor: design.accentColor }} />
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{bp.label}</div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{bp.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Headbar Configuration */}
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <PanelTop size={15} style={{ color: design.accentColor }} />
                    <span>Barre supérieure (En-tête)</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Apparence, hauteur et outils affichés en haut de votre écran.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {HEADBAR_OPTIONS.map((hb) => {
                    const active = design.headbarStyle === hb.id;
                    return (
                      <button
                        key={hb.id}
                        type="button"
                        onClick={() => updateDesign({ headbarStyle: hb.id })}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                          active
                            ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                            : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/40 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{hb.label}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">{hb.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Hauteur de l&apos;en-tête</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{design.headbarHeightPx ?? 54}px</span>
                  </div>
                  <input
                    type="range"
                    min={44}
                    max={68}
                    step={2}
                    value={design.headbarHeightPx ?? 54}
                    onChange={(e) => updateDesign({ headbarHeightPx: Number(e.target.value) })}
                    className="w-full cursor-pointer"
                    style={{ accentColor: design.accentColor }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <StudioToggleRow
                    title="Barre de recherche ⌘K"
                    description="Accès rapide aux pages et commandes"
                    checked={design.headbarShowSearch}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ headbarShowSearch: !design.headbarShowSearch })}
                  />
                  <StudioToggleRow
                    title="Horloge Casablanca"
                    description="Afficher l'heure locale dans la barre"
                    checked={design.headbarShowClock}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ headbarShowClock: !design.headbarShowClock })}
                  />
                  <StudioToggleRow
                    title="Bouton ajout rapide (+)"
                    description="Créer une commande ou un produit"
                    checked={design.headbarShowQuickAdd}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ headbarShowQuickAdd: !design.headbarShowQuickAdd })}
                  />
                  <StudioToggleRow
                    title="Pastille de section"
                    description="Afficher le nom du module actif"
                    checked={design.headbarShowModuleBadge}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ headbarShowModuleBadge: !design.headbarShowModuleBadge })}
                  />
                </div>
              </div>

              {/* Sidebar Engine Quick Jump Card */}
              <div className="p-5 sm:p-6">
                <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <PanelLeft size={14} style={{ color: design.accentColor }} />
                      <span>Moteur Sidebar actif : {activeSidebarMaterial.label} · {activeSidebarShapeObj.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Explorez les 24 matières et 10 silhouettes architecturales dans l&apos;onglet dédié Moteur Sidebar.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('sidebar')}
                    className="h-9 px-3.5 rounded-xl text-white text-xs font-bold shrink-0 cursor-pointer"
                    style={{ backgroundColor: design.accentColor }}
                  >
                    Ouvrir Moteur Sidebar →
                  </button>
                </div>
              </div>

              {/* Bottom Dock / Taskbar */}
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Barre inférieure / Dock rapide
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Raccourcis de navigation en bas d&apos;écran (sur mobile, et en option sur ordinateur).
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {TASKBAR_STYLE_OPTIONS.map((tb) => {
                    const active = design.taskbarStyle === tb.id;
                    return (
                      <button
                        key={tb.id}
                        type="button"
                        onClick={() => updateDesign({ taskbarStyle: tb.id })}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                          active
                            ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                            : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/40 dark:bg-[#070a11]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{tb.label}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{tb.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <StudioToggleRow
                    title="Afficher sur ordinateur"
                    checked={design.taskbarShowOnDesktop}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ taskbarShowOnDesktop: !design.taskbarShowOnDesktop })}
                  />
                  <StudioToggleRow
                    title="Afficher les libellés"
                    checked={design.taskbarShowLabels}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ taskbarShowLabels: !design.taskbarShowLabels })}
                  />
                  <StudioToggleRow
                    title="Format compact"
                    checked={design.taskbarCompact}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ taskbarCompact: !design.taskbarCompact })}
                  />
                </div>
              </div>
            </>
          )}

          {/* ================= TAB 3: SURFACES & TYPOGRAPHY ================= */}
          {activeTab === 'surfaces' && (
            <>
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Surface des cartes &amp; finition
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Choisissez entre une finition mate architecturale ou des surfaces translucides.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {CARD_STYLE_OPTIONS.map((cs) => {
                    const active = design.cardStyle === cs.id;
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => updateDesign({ cardStyle: cs.id })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                          active
                            ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                            : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/40 dark:bg-[#070a11]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">{cs.label}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{cs.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {isGlassSurface && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Flou du verre</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{design.glassBlurPx}px</span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={40}
                        step={2}
                        value={design.glassBlurPx}
                        onChange={(e) => updateDesign({ glassBlurPx: Number(e.target.value) })}
                        className="w-full cursor-pointer"
                        style={{ accentColor: design.accentColor }}
                      />
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Opacité des cartes</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{design.glassOpacityPct ?? 62}%</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={92}
                        step={2}
                        value={design.glassOpacityPct ?? 62}
                        onChange={(e) => updateDesign({ glassOpacityPct: Number(e.target.value) })}
                        className="w-full cursor-pointer"
                        style={{ accentColor: design.accentColor }}
                      />
                    </div>
                  </div>
                )}

                {/* Geometry & Borders & Shadows */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Arrondi des angles</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'sharp', label: 'Net' },
                          { id: 'balanced', label: 'Équilibré' },
                          { id: 'pill', label: 'Doux' },
                        ] as Array<{ id: AdminRadiusStyle; label: string }>
                      ).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => updateDesign({ borderRadius: r.id, customRadiusPx: null })}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            design.borderRadius === r.id && design.customRadiusPx === null
                              ? 'text-white'
                              : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                          style={
                            design.borderRadius === r.id && design.customRadiusPx === null
                              ? { backgroundColor: design.accentColor }
                              : undefined
                          }
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Bordures</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'none', label: 'Off' },
                          { id: 'subtle', label: 'Fin' },
                          { id: 'crisp', label: 'Net' },
                          { id: 'bold', label: 'Fort' },
                        ] as Array<{ id: AdminBorderStrength; label: string }>
                      ).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateDesign({ borderStrength: b.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            design.borderStrength === b.id
                              ? 'text-white'
                              : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                          style={design.borderStrength === b.id ? { backgroundColor: design.accentColor } : undefined}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Ombres</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'flat', label: 'Plat' },
                          { id: 'soft', label: 'Doux' },
                          { id: 'elevated', label: 'Haut' },
                          { id: 'dramatic', label: 'Fort' },
                        ] as Array<{ id: AdminShadowLevel; label: string }>
                      ).map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => updateDesign({ shadowLevel: sh.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            design.shadowLevel === sh.id
                              ? 'text-white'
                              : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                          style={design.shadowLevel === sh.id ? { backgroundColor: design.accentColor } : undefined}
                        >
                          {sh.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Background Texture & Pill Shape */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Fond d&apos;écran console</div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'solid', label: 'Mat Uni' },
                          { id: 'aurora', label: 'Halo Doux' },
                          { id: 'grid', label: 'Grille' },
                          { id: 'dots', label: 'Points' },
                          { id: 'silk_waves', label: 'Ondes' },
                        ] as Array<{ id: AdminBackgroundEffect; label: string }>
                      ).map((bg) => (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => updateDesign({ backgroundEffect: bg.id })}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            design.backgroundEffect === bg.id
                              ? 'text-white'
                              : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                          style={design.backgroundEffect === bg.id ? { backgroundColor: design.accentColor } : undefined}
                        >
                          {bg.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Forme des boutons &amp; badges</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'square', label: 'Carré' },
                          { id: 'rounded', label: 'Arrondi' },
                          { id: 'capsule', label: 'Pilule' },
                        ] as Array<{ id: AdminPillStyle; label: string }>
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updateDesign({ pillStyle: p.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            design.pillStyle === p.id
                              ? 'text-white'
                              : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                          style={design.pillStyle === p.id ? { backgroundColor: design.accentColor } : undefined}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Typography Section */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Type size={15} style={{ color: design.accentColor }} />
                      <span>Typographie &amp; Lisibilité</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Choisissez votre police principale et votre taille de lecture confortable.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-[#070a11] p-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => updateDesign({ rootFontSizePx: Math.max(13, design.rootFontSizePx - 1) })}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-white/[0.06] flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="px-2 font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                      {design.rootFontSizePx}px
                    </span>
                    <button
                      type="button"
                      onClick={() => updateDesign({ rootFontSizePx: Math.min(19, design.rootFontSizePx + 1) })}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-white/[0.06] flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {FONT_OPTIONS.map((f) => {
                    const active = design.fontFamily === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateDesign({ fontFamily: f.id })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors space-y-1.5 ${
                          active
                            ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                            : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/40 dark:bg-[#070a11]'
                        }`}
                      >
                        <div className="text-base font-bold text-slate-900 dark:text-white" style={{ fontFamily: f.previewFont }}>
                          Aa · 350 MAD
                        </div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{f.label}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">{f.spec}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Style des titres</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'normal', label: 'Standard' },
                          { id: 'editorial', label: 'Éditorial' },
                          { id: 'uppercase', label: 'Majuscules' },
                        ] as Array<{ id: AdminHeadingStyle; label: string }>
                      ).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => updateDesign({ headingStyle: h.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            design.headingStyle === h.id
                              ? 'text-white'
                              : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                          style={design.headingStyle === h.id ? { backgroundColor: design.accentColor } : undefined}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <StudioToggleRow
                    title="Chiffres alignés (tabular-nums)"
                    description="Aligne parfaitement les prix, stocks et tableaux"
                    checked={design.tabularNumbers !== false}
                    accentColor={design.accentColor}
                    onToggle={() => updateDesign({ tabularNumbers: design.tabularNumbers === false })}
                  />
                </div>
              </div>
            </>
          )}

          {/* ================= TAB 4: COMFORT & ACCESSIBILITY ================= */}
          {activeTab === 'comfort' && (
            <div className="p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Confort de travail &amp; ergonomie
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Adaptez la densité, la largeur d&apos;écran et la confidentialité à votre poste de travail.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Densité</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'compact', label: 'Compact' },
                        { id: 'comfortable', label: 'Normal' },
                        { id: 'spacious', label: 'Aéré' },
                      ] as Array<{ id: AdminDensityStyle; label: string }>
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => updateDesign({ density: d.id })}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          design.density === d.id
                            ? 'text-white'
                            : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                        }`}
                        style={design.density === d.id ? { backgroundColor: design.accentColor } : undefined}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Largeur de page</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'standard', label: 'Standard' },
                        { id: 'wide', label: 'Large' },
                        { id: 'full', label: '100%' },
                      ] as Array<{ id: AdminContentWidth; label: string }>
                    ).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => updateDesign({ contentWidth: w.id })}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          design.contentWidth === w.id
                            ? 'text-white'
                            : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                        }`}
                        style={design.contentWidth === w.id ? { backgroundColor: design.accentColor } : undefined}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Style des tableaux</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'clean', label: 'Épuré' },
                        { id: 'striped', label: 'Zébré' },
                        { id: 'cards', label: 'Cartes' },
                      ] as Array<{ id: AdminTableStyle; label: string }>
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateDesign({ tableStyle: t.id })}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          design.tableStyle === t.id
                            ? 'text-white'
                            : 'bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                        }`}
                        style={design.tableStyle === t.id ? { backgroundColor: design.accentColor } : undefined}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Palette des graphiques</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CHART_PALETTE_OPTIONS.map((pal) => {
                    const active = design.chartPalette === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => updateDesign({ chartPalette: pal.id })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors space-y-2 ${
                          active
                            ? 'border-[#0ea5e9] bg-sky-500/[0.06]'
                            : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/40 dark:bg-[#070a11]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {pal.colors.map((hex) => (
                            <span key={hex} className="w-4 h-4 rounded-md" style={{ backgroundColor: hex }} />
                          ))}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">{pal.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <StudioToggleRow
                  title="Mode confidentialité"
                  description="Flouter les montants financiers en public"
                  checked={isPrivacyHidden}
                  accentColor={design.accentColor}
                  onToggle={() => setPrivacyHidden(!isPrivacyHidden)}
                />
                <StudioToggleRow
                  title="Menu réduit au démarrage"
                  description="Garder la barre latérale en mode icônes"
                  checked={isSidebarCollapsed}
                  accentColor={design.accentColor}
                  onToggle={() => setSidebarCollapsed(!isSidebarCollapsed)}
                />
                <StudioToggleRow
                  title="Contraste renforcé"
                  description="Accentue la lisibilité des textes et bordures"
                  checked={design.highContrast}
                  accentColor={design.accentColor}
                  onToggle={() => updateDesign({ highContrast: !design.highContrast })}
                />
                <StudioToggleRow
                  title="Transitions & animations"
                  description="Désactivez pour une réactivité instantanée"
                  checked={design.animationsEnabled}
                  accentColor={design.accentColor}
                  onToggle={() => updateDesign({ animationsEnabled: !design.animationsEnabled })}
                />
              </div>
            </div>
          )}

          {/* ================= TAB 5: FREE CUSTOMIZATION & TEAM SHARING ================= */}
          {activeTab === 'custom' && (
            <>
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Création libre (Couleurs &amp; Rayon exact)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Définissez vos propres teintes HEX avec vérification automatique du contraste de lecture.
                    </p>
                  </div>
                  {textContrastRatio !== null && (
                    <span
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold border shrink-0 ${
                        textContrastRatio >= 7
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : textContrastRatio >= 4.5
                          ? 'bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border-sky-400/25'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                      }`}
                    >
                      Lisibilité {textContrastRatio >= 7 ? 'AAA' : textContrastRatio >= 4.5 ? 'AA' : 'Faible'} ({textContrastRatio}:1)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FreeColorOverrideCard
                    label="Fond de page"
                    value={design.customBgColor}
                    fallback={theme === 'dark' ? '#060913' : '#f3f6fb'}
                    onChange={(hex) => updateDesign({ customBgColor: hex })}
                    onClear={() => updateDesign({ customBgColor: '' })}
                  />
                  <FreeColorOverrideCard
                    label="Fond des cartes"
                    value={design.customCardColor}
                    fallback={theme === 'dark' ? '#0b0f18' : '#ffffff'}
                    onChange={(hex) => updateDesign({ customCardColor: hex })}
                    onClear={() => updateDesign({ customCardColor: '' })}
                  />
                  <FreeColorOverrideCard
                    label="Texte principal"
                    value={design.customTextColor}
                    fallback={theme === 'dark' ? '#f8fafc' : '#0f172a'}
                    onChange={(hex) => updateDesign({ customTextColor: hex })}
                    onClear={() => updateDesign({ customTextColor: '' })}
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Rayon des coins personnalisé</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {typeof design.customRadiusPx === 'number' ? `${design.customRadiusPx}px` : 'Auto'}
                      </span>
                      {typeof design.customRadiusPx === 'number' && (
                        <button
                          type="button"
                          onClick={() => updateDesign({ customRadiusPx: null })}
                          className="text-[10.5px] font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    step={2}
                    value={typeof design.customRadiusPx === 'number' ? design.customRadiusPx : 12}
                    onChange={(e) => updateDesign({ customRadiusPx: Number(e.target.value) })}
                    className="w-full cursor-pointer"
                    style={{ accentColor: design.accentColor }}
                  />
                </div>
              </div>

              {/* Team Style Sharing (Copy / Paste NAY-STYLE Code) */}
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Share2 size={15} style={{ color: design.accentColor }} />
                    <span>Partager un style avec un collaborateur</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Copiez votre code de style pour l&apos;envoyer à un membre de l&apos;équipe, ou collez celui d&apos;un collègue pour l&apos;appliquer instantanément.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={shareCodeInput}
                    onChange={(e) => setShareCodeInput(e.target.value)}
                    placeholder="Collez un code NAY-STYLE:... ici"
                    className="flex-1 h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
                  />
                  <button
                    type="button"
                    disabled={!shareCodeInput.trim()}
                    onClick={handleApplyShareCode}
                    className="h-9 px-4 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                    style={{ backgroundColor: design.accentColor }}
                  >
                    Appliquer le code
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyShareCode}
                    className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {copiedShare ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    <span>{copiedShare ? 'Code copié' : 'Copier mon code'}</span>
                  </button>
                </div>
              </div>

              {/* Collapsible Advanced JSON Editor */}
              <div className="p-5 sm:p-6 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdvancedJson((p) => !p);
                    setRawJsonDraft(JSON.stringify(design, null, 2));
                  }}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Code2 size={14} className="text-slate-400" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Configuration avancée (JSON)
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                    <span>{showAdvancedJson ? 'Masquer' : 'Ouvrir'}</span>
                    {showAdvancedJson ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </span>
                </button>

                {showAdvancedJson && (
                  <div className="space-y-2.5 pt-2">
                    <textarea
                      rows={9}
                      value={rawJsonDraft}
                      onChange={(e) => setRawJsonDraft(e.target.value)}
                      spellCheck={false}
                      className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-[#070a11] text-sky-300 font-mono text-[11px] leading-relaxed focus:outline-none focus:border-[#0ea5e9]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRawJsonDraft(JSON.stringify(design, null, 2))}
                        className="h-8 px-3 rounded-lg border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Actualiser
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyRawJson}
                        className="h-8 px-3.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: design.accentColor }}
                      >
                        Appliquer le JSON
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── RIGHT 4 COLS: LIVE ENGINE VIEWPORT & CSS TOKENS INSPECTOR ─────── */}
        <div className="lg:col-span-4 space-y-4 sticky top-20">
          <div className="bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] text-[10.5px] font-semibold">
                <button
                  type="button"
                  onClick={() => setInspectorMode('viewport')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    inspectorMode === 'viewport'
                      ? 'bg-white dark:bg-[#141c2c] text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Viewport Live
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorMode('tokens')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    inspectorMode === 'tokens'
                      ? 'bg-white dark:bg-[#141c2c] text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Terminal size={10.5} />
                  <span>Tokens CSS</span>
                </button>
              </div>
              {statusMessage ? (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate max-w-[155px]">
                  {statusMessage}
                </span>
              ) : (
                <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                  {activeFontObj.label} · {design.rootFontSizePx}px
                </span>
              )}
            </div>

            {inspectorMode === 'tokens' ? (
              <div className="space-y-2.5">
                <pre className="p-3 rounded-xl bg-slate-950 text-sky-300 text-[10.5px] leading-relaxed overflow-x-auto border border-white/10 font-mono">
                  {liveCssTokensSnippet}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(liveCssTokensSnippet);
                    setCopiedCss(true);
                    flashStatus('Tokens CSS copiés');
                    setTimeout(() => setCopiedCss(false), 2000);
                  }}
                  className="w-full h-8.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedCss ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  <span>{copiedCss ? 'Tokens CSS copiés' : 'Copier les tokens CSS actifs'}</span>
                </button>
              </div>
            ) : (
              /* Live Multi-Layer Engine Miniature Console */
              <div
                className={`p-3 border border-slate-200/80 dark:border-white/[0.09] flex gap-2.5 overflow-hidden ${
                  design.sidebarPosition === 'right' ? 'flex-row-reverse' : 'flex-row'
                }`}
                style={{
                  borderRadius: previewRadiusPx,
                  backgroundColor: previewCanvasBg,
                  fontFamily: activeFontObj.previewFont,
                  color: previewTextHex,
                }}
              >
                {!design.sidebarHidden && (
                  <div
                    className={`w-11 p-1.5 flex flex-col items-center justify-between shrink-0 border transition-all ${
                      design.sidebarShape === 'framed_glass'
                        ? 'ring-1 ring-sky-400/50 ring-offset-1 ring-offset-transparent'
                        : ''
                    } ${design.sidebarShape === 'split_island' ? 'my-2.5' : ''}`}
                    style={{
                      borderRadius:
                        design.sidebarShape === 'docked' || design.sidebarShape === 'architect_sharp'
                          ? '0px'
                          : design.sidebarShape === 'curved_blade'
                          ? design.sidebarPosition === 'right'
                            ? '14px 0px 0px 14px'
                            : '0px 14px 14px 0px'
                          : design.sidebarShape === 'pill_nav' || design.sidebarShape === 'icon_dock'
                          ? '9999px'
                          : '10px',
                      background: previewSidebarBg,
                      borderColor:
                        design.sidebarShape === 'accent_rail'
                          ? design.accentColor
                          : activeSidebarMaterial.borderHex,
                      borderRightWidth:
                        design.sidebarShape === 'accent_rail' && design.sidebarPosition !== 'right'
                          ? '3px'
                          : design.sidebarShape === 'architect_sharp'
                          ? '2px'
                          : '1px',
                    }}
                  >
                    <div className="space-y-1.5 flex flex-col items-center">
                      <span
                        className="w-4 h-4 rounded-md"
                        style={{
                          backgroundColor: design.sidebarTone === 'accent_solid' ? '#ffffff' : design.accentColor,
                        }}
                      />
                      <span className="w-4 h-1 rounded-full bg-current opacity-40" />
                      <span className="w-4 h-1 rounded-full bg-current opacity-25" />
                      <span className="w-4 h-1 rounded-full bg-current opacity-20" />
                    </div>
                    <span className="w-3.5 h-3.5 rounded-full bg-current opacity-30" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-2.5">
                  {/* Mini Headbar */}
                  <div
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 border border-black/10 dark:border-white/10"
                    style={{
                      borderRadius:
                        design.headbarStyle === 'docked' || design.headbarStyle === 'minimal'
                          ? '4px'
                          : previewRadiusPx,
                      backgroundColor: previewHeadbarBg,
                      color: previewHeadbarLightText ? '#f8fafc' : '#0f172a',
                    }}
                  >
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold opacity-85 truncate">
                      {design.headbarShowSearch && <Search size={9} />}
                      <span>{design.headbarShowModuleBadge ? 'Catalogue' : 'NAY'}</span>
                      {design.headbarShowClock && <span className="opacity-60 tabular-nums text-[8.5px]">20:15</span>}
                    </span>
                    {design.headbarShowQuickAdd && (
                      <span
                        className="px-2 py-0.5 text-[9px] font-bold shrink-0"
                        style={{
                          backgroundColor: design.headbarStyle === 'accent_band' ? '#ffffff' : design.accentColor,
                          color: design.headbarStyle === 'accent_band' ? design.accentColor : '#ffffff',
                          borderRadius: previewBtnRadius,
                        }}
                      >
                        + Nouveau
                      </span>
                    )}
                  </div>

                  {/* Mini Metric Card */}
                  <div
                    className="p-3 border border-black/10 dark:border-white/10 space-y-2"
                    style={{
                      borderRadius: previewRadiusPx,
                      backgroundColor: previewCardHex,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wider opacity-60">
                        Chiffre d&apos;affaires
                      </span>
                      <span className="text-[9px] font-semibold text-emerald-500 tabular-nums">+18.4%</span>
                    </div>
                    <div className={`text-base font-extrabold ${design.tabularNumbers !== false ? 'tabular-nums' : ''}`}>
                      {isPrivacyHidden ? (
                        <span className="inline-flex items-center gap-1 text-xs opacity-60">
                          <EyeOff size={12} /> Masqué
                        </span>
                      ) : (
                        '27 822 MAD'
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {activePaletteObj.colors.map((c, idx) => (
                        <div key={c} className="h-1.5 rounded-full overflow-hidden bg-slate-400/20">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${90 - idx * 18}%`, backgroundColor: idx === 0 ? design.accentColor : c }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mini Table Rows Preview */}
                  <div
                    className="border border-black/10 dark:border-white/10 overflow-hidden text-[9px]"
                    style={{ borderRadius: previewRadiusPx, backgroundColor: previewCardHex }}
                  >
                    {['Amouage Guidance', 'Xerjoff Erba Pura'].map((item, idx) => (
                      <div
                        key={item}
                        className={`px-2.5 py-1.5 flex items-center justify-between ${
                          idx > 0 ? 'border-t border-black/6 dark:border-white/[0.06]' : ''
                        } ${
                          design.tableStyle === 'striped' && idx % 2 === 1
                            ? 'bg-slate-500/[0.07]'
                            : ''
                        }`}
                      >
                        <span className="font-medium truncate">{item}</span>
                        <span
                          className="px-1.5 py-0.5 font-semibold text-[8px] text-white tabular-nums"
                          style={{ backgroundColor: design.accentColor, borderRadius: previewBtnRadius }}
                        >
                          350 MAD
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Mini Taskbar Preview */}
                  {design.taskbarStyle !== 'none' && (
                    <div className="pt-0.5 flex justify-center">
                      <div
                        className={`px-3 py-1 flex items-center justify-around gap-2 border border-black/10 dark:border-white/10 ${
                          design.taskbarStyle === 'windows_bar' ||
                          design.taskbarStyle === 'obsidian_bar' ||
                          design.taskbarStyle === 'accent_bar' ||
                          design.taskbarStyle === 'ribbon_tab' ||
                          design.taskbarStyle === 'minimal_line'
                            ? 'w-full rounded-lg'
                            : 'w-4/5 rounded-full'
                        }`}
                        style={{
                          background:
                            design.taskbarStyle === 'obsidian_bar'
                              ? '#0b0f18'
                              : design.taskbarStyle === 'accent_bar'
                              ? design.accentColor
                              : design.taskbarStyle === 'minimal_line'
                              ? 'transparent'
                              : previewCardHex,
                        }}
                      >
                        {[0, 1, 2, 3].map((dot) => (
                          <span
                            key={dot}
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor:
                                dot === 0
                                  ? design.taskbarStyle === 'accent_bar'
                                    ? '#ffffff'
                                    : design.accentColor
                                  : 'rgba(148,163,184,0.45)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Saved Personal Styles */}
            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Mes styles enregistrés
                </span>
                <span className="text-[10px] font-mono text-slate-400">{savedProfiles.length}/6</span>
              </div>

              <form onSubmit={handleSaveProfile} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="Ex : Mon bureau nuit"
                  className="flex-1 min-w-0 h-8.5 px-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a11] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
                />
                <button
                  type="submit"
                  className="h-8.5 px-3 rounded-xl text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  style={{ backgroundColor: design.accentColor }}
                >
                  <BookmarkPlus size={12} />
                  <span>Sauver</span>
                </button>
              </form>

              {savedProfiles.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {savedProfiles.map((prof) => (
                    <div
                      key={prof.id}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-lg bg-slate-100 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          applySavedProfile(prof.id);
                          flashStatus(`Style « ${prof.name} » chargé`);
                        }}
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: prof.design.accentColor }}
                        />
                        <span>{prof.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedProfile(prof.id)}
                        aria-label={`Supprimer ${prof.name}`}
                        className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={10.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions: Share / Import / Export / Reset */}
            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyShareCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Copier le code de partage pour un collègue"
                >
                  {copiedShare ? <Check size={11.5} className="text-emerald-500" /> : <Share2 size={11.5} />}
                  <span>{copiedShare ? 'Copié' : 'Partager'}</span>
                </button>
                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <Upload size={11.5} />
                  <span>Importer</span>
                  <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download size={11.5} />
                  <span>JSON</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetDesign();
                  flashStatus('Style par défaut restauré');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/[0.08] cursor-pointer"
              >
                <RotateCcw size={11.5} />
                <span>Réinitialiser</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
