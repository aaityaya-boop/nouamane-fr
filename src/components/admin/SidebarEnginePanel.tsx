'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Columns2,
  Layers,
  PanelLeft,
  PanelRight,
  Sliders,
  Activity,
  LayoutGrid,
} from 'lucide-react';
import { SIDEBAR_MOTIONS, SIDEBAR_NAV_STYLES } from '@/lib/sidebarPresets';
import type {
  AdminDesignConfig,
  AdminSidebarShape,
  AdminSidebarTone,
} from '@/context/AdminThemeContext';

export type SidebarMaterialCategory = 'all' | 'dark' | 'glass' | 'atelier' | 'accent';

export interface SidebarMaterialSpec {
  id: AdminSidebarTone;
  label: string;
  spec: string;
  category: Exclude<SidebarMaterialCategory, 'all'>;
  previewBg: string;
  previewSpine: string;
  isDarkSurface: boolean;
  borderHex: string;
}

export const SIDEBAR_MATERIALS: SidebarMaterialSpec[] = [
  // Sombres & Carbone (10)
  {
    id: 'obsidian',
    label: 'Obsidienne',
    spec: 'Noir profond mat',
    category: 'dark',
    previewBg: '#0b0f18',
    previewSpine: '#050811',
    isDarkSurface: true,
    borderHex: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'carbon_weave',
    label: 'Carbone Tissé',
    spec: 'Trame micro-carbone',
    category: 'dark',
    previewBg:
      'repeating-linear-gradient(45deg,rgba(255,255,255,0.05) 0,rgba(255,255,255,0.05) 1px,transparent 1px,transparent 5px),linear-gradient(180deg,#0d1118,#07090e)',
    previewSpine: '#04060a',
    isDarkSurface: true,
    borderHex: 'rgba(148,163,184,0.22)',
  },
  {
    id: 'monochrome_matte',
    label: 'Noir Absolu OLED',
    spec: 'Noir pur 0% reflet',
    category: 'dark',
    previewBg: '#000000',
    previewSpine: '#080808',
    isDarkSurface: true,
    borderHex: 'rgba(255,255,255,0.15)',
  },
  {
    id: 'graphite_rail',
    label: 'Graphite Rail',
    spec: 'Anthracite technique',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#181a1f,#101216)',
    previewSpine: '#0b0d10',
    isDarkSurface: true,
    borderHex: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'slate_architect',
    label: 'Ardoise Studio',
    spec: 'Gris minéral équilibré',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#1e293b,#0f172a)',
    previewSpine: '#0b1220',
    isDarkSurface: true,
    borderHex: 'rgba(148,163,184,0.25)',
  },
  {
    id: 'midnight_blue',
    label: 'Bleu Nuit',
    spec: 'Marine exécutif',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#0f1d40,#091229)',
    previewSpine: '#060c1d',
    isDarkSurface: true,
    borderHex: 'rgba(96,165,250,0.25)',
  },
  {
    id: 'cobalt_noir',
    label: 'Cobalt Nocturne',
    spec: 'Bleu royal profond',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#091638,#102559)',
    previewSpine: '#060e26',
    isDarkSurface: true,
    borderHex: 'rgba(56,189,248,0.28)',
  },
  {
    id: 'indigo_velvet',
    label: 'Velours Indigo',
    spec: 'Indigo crépusculaire',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#0f1230,#171c47)',
    previewSpine: '#090b21',
    isDarkSurface: true,
    borderHex: 'rgba(129,140,248,0.28)',
  },
  {
    id: 'abyssal_teal',
    label: 'Abysse Émeraude',
    spec: 'Pétrole & cyan sombre',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#061d24,#0b2d36)',
    previewSpine: '#041419',
    isDarkSurface: true,
    borderHex: 'rgba(45,212,191,0.25)',
  },
  {
    id: 'rose_obsidian',
    label: 'Obsidienne Rose',
    spec: 'Charbon fumé rose',
    category: 'dark',
    previewBg: 'linear-gradient(180deg,#180d14,#24111d)',
    previewSpine: '#0e070b',
    isDarkSurface: true,
    borderHex: 'rgba(244,63,94,0.26)',
  },

  // Verre & Optique (5)
  {
    id: 'liquid_glass',
    label: 'Verre Optique',
    spec: 'Flou 24px + spéculaire',
    category: 'glass',
    previewBg: 'linear-gradient(160deg,rgba(224,242,254,0.9),rgba(255,255,255,0.85))',
    previewSpine: '#0b1120',
    isDarkSurface: false,
    borderHex: 'rgba(14,165,233,0.28)',
  },
  {
    id: 'translucent',
    label: 'Verre Givré',
    spec: 'Voile translucide doux',
    category: 'glass',
    previewBg: 'linear-gradient(160deg,#f1f5f9,#e2e8f0)',
    previewSpine: '#0f172a',
    isDarkSurface: false,
    borderHex: 'rgba(148,163,184,0.32)',
  },
  {
    id: 'cerulean_mist',
    label: 'Brume Céruléenne',
    spec: 'Signature NAY glacée',
    category: 'glass',
    previewBg: 'linear-gradient(180deg,#e0f2fe,#f0f9ff)',
    previewSpine: '#081b2e',
    isDarkSurface: false,
    borderHex: 'rgba(14,165,233,0.3)',
  },
  {
    id: 'frosted_iris',
    label: 'Brume Indigo',
    spec: 'Quartz indigo translucide',
    category: 'glass',
    previewBg: 'linear-gradient(180deg,#eef2ff,#f5f3ff)',
    previewSpine: '#171430',
    isDarkSurface: false,
    borderHex: 'rgba(99,102,241,0.25)',
  },
  {
    id: 'minimal_border',
    label: 'Transparente',
    spec: 'Surface nue + filet fin',
    category: 'glass',
    previewBg: 'repeating-linear-gradient(-45deg,rgba(148,163,184,0.08) 0,rgba(148,163,184,0.08) 4px,transparent 4px,transparent 8px)',
    previewSpine: '#1e293b',
    isDarkSurface: false,
    borderHex: 'rgba(148,163,184,0.35)',
  },

  // Atelier & Matières (6)
  {
    id: 'auto',
    label: 'Adaptative',
    spec: 'Suit le thème actif',
    category: 'atelier',
    previewBg: '#ffffff',
    previewSpine: '#090d16',
    isDarkSurface: false,
    borderHex: 'rgba(148,163,184,0.28)',
  },
  {
    id: 'arctic_porcelain',
    label: 'Porcelaine Arctique',
    spec: 'Céramique blanche + alu',
    category: 'atelier',
    previewBg: 'linear-gradient(180deg,#ffffff,#f1f5f9)',
    previewSpine: '#cbd5e1',
    isDarkSurface: false,
    borderHex: 'rgba(148,163,184,0.35)',
  },
  {
    id: 'titanium_brushed',
    label: 'Titane Brossé',
    spec: 'Métal anodisé satiné',
    category: 'atelier',
    previewBg: 'linear-gradient(160deg,#e2e8f0,#f8fafc 48%,#cbd5e1)',
    previewSpine: '#1f242d',
    isDarkSurface: false,
    borderHex: 'rgba(100,116,139,0.35)',
  },
  {
    id: 'linen_paper',
    label: 'Lin Papier',
    spec: 'Éditorial parchemin',
    category: 'atelier',
    previewBg: '#f7f3ea',
    previewSpine: '#27231e',
    isDarkSurface: false,
    borderHex: 'rgba(120,113,108,0.28)',
  },
  {
    id: 'forest_velvet',
    label: 'Forêt Pin',
    spec: 'Velours émeraude nuit',
    category: 'atelier',
    previewBg: 'linear-gradient(180deg,#071913,#0d2b20)',
    previewSpine: '#04110c',
    isDarkSurface: true,
    borderHex: 'rgba(52,211,153,0.25)',
  },
  {
    id: 'burgundy_atelier',
    label: 'Bordeaux Couture',
    spec: 'Velours grenat profond',
    category: 'atelier',
    previewBg: 'linear-gradient(180deg,#1d0911,#2e0f1c)',
    previewSpine: '#12050a',
    isDarkSurface: true,
    borderHex: 'rgba(244,63,94,0.26)',
  },

  // Accent & Signature (3)
  {
    id: 'espresso_lux',
    label: 'Expresso Atelier',
    spec: 'Cuir torréfié sombre',
    category: 'accent',
    previewBg: 'linear-gradient(180deg,#1c1410,#2a1d17)',
    previewSpine: '#120c09',
    isDarkSurface: true,
    borderHex: 'rgba(180,145,115,0.25)',
  },
  {
    id: 'tinted',
    label: 'Voile Accent',
    spec: 'Teintée par votre accent',
    category: 'accent',
    previewBg: 'linear-gradient(160deg,rgba(14,165,233,0.16),rgba(248,250,252,0.92))',
    previewSpine: '#0b1120',
    isDarkSurface: false,
    borderHex: 'rgba(14,165,233,0.32)',
  },
  {
    id: 'accent_solid',
    label: 'Accent Plein',
    spec: 'Monobloc couleur signature',
    category: 'accent',
    previewBg: '#0ea5e9',
    previewSpine: 'rgba(0,0,0,0.24)',
    isDarkSurface: true,
    borderHex: 'rgba(255,255,255,0.25)',
  },
];

export const SIDEBAR_SHAPES: Array<{
  id: AdminSidebarShape;
  label: string;
  desc: string;
  code: string;
}> = [
  { id: 'floating', label: 'Flottante', desc: 'Détachée des bords', code: 'S01' },
  { id: 'docked', label: 'Ancrée Pleine', desc: 'Collée bord à bord', code: 'S02' },
  { id: 'curved_blade', label: 'Lame Galbée', desc: 'Bord interne 28px', code: 'S03' },
  { id: 'architect_sharp', label: 'Équerre 0px', desc: 'Angles droits suisses', code: 'S04' },
  { id: 'split_island', label: 'Îlot Suspendu', desc: 'Marge haute & basse', code: 'S05' },
  { id: 'accent_rail', label: 'Bordure Signature', desc: 'Filet 3px lumineux', code: 'S06' },
  { id: 'framed_glass', label: 'Cadre Double Halo', desc: 'Double liseré optique', code: 'S07' },
  { id: 'inset_frame', label: 'Encastrée', desc: 'Marges 16px régulières', code: 'S08' },
  { id: 'pill_nav', label: 'Pilule Douce', desc: 'Angles très arrondis', code: 'S09' },
  { id: 'icon_dock', label: 'Capsule Dock', desc: 'Silhouette compacte', code: 'S10' },
];

const SIDEBAR_COMBO_PRESETS: Array<{
  id: string;
  name: string;
  tag: string;
  patch: Partial<AdminDesignConfig>;
  collapsed?: boolean;
}> = [
  {
    id: 'linear_obsidian',
    name: 'Linear Obsidienne',
    tag: 'Pro',
    patch: { sidebarTone: 'obsidian', sidebarShape: 'docked', sidebarWidthPx: 274, sidebarHidden: false, sidebarPosition: 'left' },
    collapsed: false,
  },
  {
    id: 'carbon_blade',
    name: 'Carbone Lame Galbée',
    tag: 'Créatif',
    patch: { sidebarTone: 'carbon_weave', sidebarShape: 'curved_blade', sidebarWidthPx: 286, sidebarHidden: false, sidebarPosition: 'left' },
    collapsed: false,
  },
  {
    id: 'optical_halo',
    name: 'Verre Double Halo',
    tag: 'Optique',
    patch: { sidebarTone: 'liquid_glass', sidebarShape: 'framed_glass', sidebarWidthPx: 282, sidebarHidden: false, sidebarPosition: 'left' },
    collapsed: false,
  },
  {
    id: 'swiss_porcelain',
    name: 'Suisse 0px Porcelaine',
    tag: 'Minimal',
    patch: { sidebarTone: 'arctic_porcelain', sidebarShape: 'architect_sharp', sidebarWidthPx: 264, sidebarHidden: false, sidebarPosition: 'left' },
    collapsed: false,
  },
  {
    id: 'cobalt_signature',
    name: 'Cobalt Rail Accent',
    tag: 'Luxe',
    patch: { sidebarTone: 'cobalt_noir', sidebarShape: 'accent_rail', sidebarWidthPx: 284, sidebarHidden: false, sidebarPosition: 'left' },
    collapsed: false,
  },
  {
    id: 'island_dock',
    name: 'Îlot Dock Magnétique',
    tag: 'Compact',
    patch: { sidebarTone: 'indigo_velvet', sidebarShape: 'split_island', sidebarHidden: false, sidebarPosition: 'left' },
    collapsed: true,
  },
];

interface SidebarEnginePanelProps {
  design: AdminDesignConfig;
  isSidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  updateDesign: (patch: Partial<AdminDesignConfig>) => void;
  onFlash: (msg: string) => void;
}

export default function SidebarEnginePanel({
  design,
  isSidebarCollapsed,
  setSidebarCollapsed,
  updateDesign,
  onFlash,
}: SidebarEnginePanelProps) {
  const [catFilter, setCatFilter] = useState<SidebarMaterialCategory>('all');

  const filteredMaterials = useMemo(
    () =>
      SIDEBAR_MATERIALS.filter(
        (m) => catFilter === 'all' || m.category === catFilter
      ),
    [catFilter]
  );

  return (
    <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
      {/* 1. One-Click Signature Sidebar Combos */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
              MOTEUR SIDEBAR · 24 MATIÈRES × 10 GÉOMÉTRIES
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
              Architectures Sidebar prêtes à l&apos;emploi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Combinez instantanément matière, silhouette, largeur et ancrage pour transformer la navigation.
            </p>
          </div>

          {/* Anchor Position + Collapse Controls */}
          <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.08] shrink-0">
            <button
              type="button"
              onClick={() => updateDesign({ sidebarPosition: 'left', sidebarHidden: false })}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                !design.sidebarHidden && design.sidebarPosition === 'left'
                  ? 'bg-white dark:bg-[#141c2c] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              <PanelLeft size={12} />
              <span>Gauche</span>
            </button>
            <button
              type="button"
              onClick={() => updateDesign({ sidebarPosition: 'right', sidebarHidden: false })}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                !design.sidebarHidden && design.sidebarPosition === 'right'
                  ? 'bg-white dark:bg-[#141c2c] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              <PanelRight size={12} />
              <span>Droite</span>
            </button>
            <button
              type="button"
              onClick={() => updateDesign({ sidebarHidden: true, taskbarShowOnDesktop: true })}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                design.sidebarHidden
                  ? 'bg-white dark:bg-[#141c2c] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              Masquée
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {SIDEBAR_COMBO_PRESETS.map((combo) => {
            const active =
              !design.sidebarHidden &&
              design.sidebarTone === combo.patch.sidebarTone &&
              design.sidebarShape === combo.patch.sidebarShape &&
              (combo.collapsed !== undefined ? isSidebarCollapsed === combo.collapsed : true);
            const mat = SIDEBAR_MATERIALS.find((m) => m.id === combo.patch.sidebarTone);

            return (
              <button
                key={combo.id}
                type="button"
                onClick={() => {
                  updateDesign(combo.patch);
                  if (combo.collapsed !== undefined) setSidebarCollapsed(combo.collapsed);
                  onFlash(`Architecture « ${combo.name} » appliquée`);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  active
                    ? 'border-[#0ea5e9] bg-sky-500/[0.06] ring-1 ring-[#0ea5e9]/25'
                    : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div
                  className="w-10 h-11 rounded-lg border shrink-0 overflow-hidden flex"
                  style={{
                    background: mat?.previewBg || '#0b0f18',
                    borderColor: mat?.borderHex || 'rgba(148,163,184,0.25)',
                  }}
                >
                  <span className="w-2.5 h-full shrink-0" style={{ background: mat?.previewSpine || '#050811' }} />
                  <div className="flex-1 p-1 space-y-1">
                    <span className="block h-1.5 rounded-xs" style={{ backgroundColor: design.accentColor }} />
                    <span className="block h-1 w-3/4 rounded-xs bg-slate-400/40" />
                    <span className="block h-1 w-1/2 rounded-xs bg-slate-400/25" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{combo.name}</span>
                    <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 shrink-0">
                      {combo.tag}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {mat?.label} · {SIDEBAR_SHAPES.find((s) => s.id === combo.patch.sidebarShape)?.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 24 Visual Mini-Sidebar Material Styles */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={15} style={{ color: design.accentColor }} />
              <span>Bibliothèque de Matières Sidebar ({SIDEBAR_MATERIALS.length})</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chaque matière calibre le fond, la tranche gauche, le contraste typographique et les bordures.
            </p>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'all', label: `Toutes (${SIDEBAR_MATERIALS.length})` },
                { id: 'dark', label: 'Sombres & Carbone' },
                { id: 'glass', label: 'Verre & Optique' },
                { id: 'atelier', label: 'Atelier & Matières' },
                { id: 'accent', label: 'Accent' },
              ] as Array<{ id: SidebarMaterialCategory; label: string }>
            ).map((cat) => {
              const activeCat = catFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCatFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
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

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {filteredMaterials.map((mat) => {
            const active = design.sidebarTone === mat.id;
            const bgValue = mat.id === 'accent_solid' ? design.accentColor : mat.previewBg;
            return (
              <button
                key={mat.id}
                type="button"
                onClick={() => {
                  updateDesign({ sidebarTone: mat.id, sidebarHidden: false });
                  onFlash(`Matière Sidebar « ${mat.label} »`);
                }}
                className={`group rounded-xl border p-2.5 text-left transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'border-[#0ea5e9] bg-sky-500/[0.06] ring-1 ring-[#0ea5e9]/25'
                    : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/40 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                {/* Miniature Dual-Rail Sidebar Material Swatch */}
                <div
                  className="h-14 rounded-lg border overflow-hidden flex relative"
                  style={{
                    background: bgValue,
                    borderColor: mat.borderHex,
                  }}
                >
                  {/* Mini Left Spine */}
                  <div
                    className="w-4 h-full flex flex-col items-center py-1.5 gap-1 shrink-0 border-r border-white/10"
                    style={{ background: mat.previewSpine }}
                  >
                    <span
                      className="w-2 h-2 rounded-xs"
                      style={{ backgroundColor: mat.id === 'accent_solid' ? '#ffffff' : design.accentColor }}
                    />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                  </div>

                  {/* Mini Nav Panel */}
                  <div className="flex-1 p-1.5 flex flex-col justify-between">
                    <div className="space-y-1">
                      <span
                        className="block h-2 w-4/5 rounded-xs"
                        style={{
                          backgroundColor:
                            mat.id === 'accent_solid'
                              ? 'rgba(255,255,255,0.28)'
                              : `${design.accentColor}38`,
                        }}
                      />
                      <span
                        className="block h-1.5 w-3/5 rounded-xs"
                        style={{
                          backgroundColor: mat.isDarkSurface
                            ? 'rgba(248,250,252,0.28)'
                            : 'rgba(15,23,42,0.22)',
                        }}
                      />
                      <span
                        className="block h-1.5 w-2/3 rounded-xs"
                        style={{
                          backgroundColor: mat.isDarkSurface
                            ? 'rgba(248,250,252,0.18)'
                            : 'rgba(15,23,42,0.14)',
                        }}
                      />
                    </div>
                  </div>

                  {active && (
                    <span
                      className="absolute top-1 right-1 w-4 h-4 rounded-full text-white flex items-center justify-center shadow-xs"
                      style={{ backgroundColor: design.accentColor }}
                    >
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {mat.label}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {mat.spec}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. 10 Architectural Sidebar Shapes & Geometries */}
      <div className="p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Columns2 size={15} style={{ color: design.accentColor }} />
            <span>Géométries &amp; Silhouettes Sidebar ({SIDEBAR_SHAPES.length})</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choisissez la structure exacte : flottante, lame galbée, équerre suisse 0px, îlot suspendu ou double halo.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {SIDEBAR_SHAPES.map((shape) => {
            const active = design.sidebarShape === shape.id;
            const barClass =
              shape.id === 'docked'
                ? 'h-full w-4 rounded-none'
                : shape.id === 'architect_sharp'
                ? 'h-full w-4 rounded-none border-r-2 border-slate-500 dark:border-slate-300'
                : shape.id === 'curved_blade'
                ? 'h-full w-4 rounded-r-xl'
                : shape.id === 'split_island'
                ? 'h-8 my-auto ml-1.5 w-3.5 rounded-lg'
                : shape.id === 'accent_rail'
                ? 'h-10 my-auto ml-1 w-4 rounded-md border-r-2'
                : shape.id === 'framed_glass'
                ? 'h-10 my-auto ml-1 w-4 rounded-md ring-1 ring-sky-400/50 ring-offset-1 ring-offset-transparent'
                : shape.id === 'pill_nav'
                ? 'h-10 my-auto ml-1 w-3.5 rounded-full'
                : shape.id === 'icon_dock'
                ? 'h-9 my-auto ml-1.5 w-2.5 rounded-full'
                : shape.id === 'inset_frame'
                ? 'h-9 my-auto ml-1.5 w-4 rounded-md'
                : 'h-10 my-auto ml-1 w-4 rounded-lg';

            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => {
                  updateDesign({ sidebarShape: shape.id, sidebarHidden: false });
                  onFlash(`Silhouette « ${shape.label} »`);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'border-[#0ea5e9] bg-sky-500/[0.06] ring-1 ring-[#0ea5e9]/25'
                    : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/40 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                {/* Mini Silhouette Wireframe */}
                <div className="h-12 rounded-lg bg-slate-200/60 dark:bg-[#0e1422] border border-slate-300/60 dark:border-white/[0.07] flex gap-1.5 overflow-hidden relative">
                  <div
                    className={`${barClass} shrink-0 transition-all`}
                    style={{
                      backgroundColor: active ? design.accentColor : 'rgba(100,116,139,0.5)',
                      borderRightColor: shape.id === 'accent_rail' ? design.accentColor : undefined,
                    }}
                  />
                  <div className="flex-1 p-1.5 flex flex-col gap-1">
                    <span className="h-1.5 w-2/3 rounded-xs bg-slate-400/35 dark:bg-white/15" />
                    <span className="flex-1 rounded-xs bg-white/80 dark:bg-white/[0.06]" />
                  </div>
                  <span className="absolute bottom-1 right-1.5 text-[8.5px] font-bold text-slate-400 dark:text-slate-500">
                    {shape.code}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{shape.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{shape.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 12 Sidebar Active-State & Item Visual Styles */}
      <div className="p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <LayoutGrid size={15} style={{ color: design.accentColor }} />
            <span>Styles Visuels de Navigation ({SIDEBAR_NAV_STYLES.length})</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Personnalisez le rendu des boutons actifs, icônes, liserés et capsules dans la barre latérale.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {SIDEBAR_NAV_STYLES.map((st) => {
            const active = (design.sidebarNavStyle || 'atelier_pill') === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  updateDesign({ sidebarNavStyle: st.id });
                  onFlash(`Style de navigation « ${st.label} »`);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'border-[#0ea5e9] bg-sky-500/[0.07] ring-1 ring-[#0ea5e9]/25'
                    : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/40 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-400">{st.code}</span>
                  {active && (
                    <span
                      className="w-4 h-4 rounded-full text-white flex items-center justify-center"
                      style={{ backgroundColor: design.accentColor }}
                    >
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </div>

                {/* Live Mini Preview of the Item Style */}
                <div className="h-8 px-2 rounded-lg bg-white dark:bg-[#0c1220] border border-slate-200/70 dark:border-white/[0.08] flex items-center gap-2 relative overflow-hidden">
                  {(st.id === 'atelier_pill' || st.id === 'neon_edge' || st.id === 'split_ribbon') && (
                    <span
                      className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r-full"
                      style={{ backgroundColor: design.accentColor }}
                    />
                  )}
                  {st.id === 'underline_editorial' && (
                    <span
                      className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full"
                      style={{ backgroundColor: design.accentColor }}
                    />
                  )}
                  <span
                    className={`w-4 h-4 shrink-0 ${st.id === 'glass_capsule' ? 'rounded-full' : 'rounded-md'}`}
                    style={{
                      backgroundColor:
                        st.id === 'solid_obsidian' || st.id === 'icon_spotlight'
                          ? design.accentColor
                          : st.id === 'monochrome_ink'
                          ? '#0f172a'
                          : `${design.accentColor}26`,
                    }}
                  />
                  <span
                    className={`h-1.5 flex-1 ${st.id === 'glass_capsule' ? 'rounded-full' : 'rounded-xs'}`}
                    style={{
                      backgroundColor:
                        st.id === 'solid_obsidian'
                          ? `${design.accentColor}55`
                          : 'rgba(100,116,139,0.35)',
                    }}
                  />
                  {st.id === 'floating_dot' && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: design.accentColor }}
                    />
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{st.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{st.spec}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. 12 Sidebar Animations & Transitions */}
      <div className="p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Activity size={15} style={{ color: design.accentColor }} />
            <span>Animations &amp; Transitions Sidebar ({SIDEBAR_MOTIONS.length})</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choisissez la physique de transition entre pôles, la cascade des icônes et le mouvement de la capsule active.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {SIDEBAR_MOTIONS.map((mo) => {
            const active = (design.sidebarMotion || 'spring_glide') === mo.id;
            return (
              <button
                key={mo.id}
                type="button"
                onClick={() => {
                  updateDesign({ sidebarMotion: mo.id, animationsEnabled: true });
                  onFlash(`Animation « ${mo.label} » activée`);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'border-[#0ea5e9] bg-sky-500/[0.07] ring-1 ring-[#0ea5e9]/25'
                    : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/40 dark:bg-[#070a11] hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-[#0284c7] dark:text-[#38bdf8]">
                    {mo.code}
                  </span>
                  {active && (
                    <span
                      className="w-4 h-4 rounded-full text-white flex items-center justify-center"
                      style={{ backgroundColor: design.accentColor }}
                    >
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{mo.label}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{mo.spec}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Precision Dimensions & Display Switches */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders size={15} style={{ color: design.accentColor }} />
            <span>Calibration &amp; Modules affichés</span>
          </h3>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!isSidebarCollapsed)}
            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#070a11] text-slate-700 dark:text-slate-200 hover:border-[#0ea5e9] cursor-pointer"
          >
            {isSidebarCollapsed ? 'Mode actuel : Dock Icônes → Déplier' : 'Mode actuel : Studio Déplié → Réduire'}
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Largeur du Studio déplié</span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {design.sidebarWidthPx ?? 284}px
            </span>
          </div>
          <input
            type="range"
            min={228}
            max={340}
            step={4}
            value={design.sidebarWidthPx ?? 284}
            onChange={(e) => updateDesign({ sidebarWidthPx: Number(e.target.value) })}
            className="w-full cursor-pointer"
            style={{ accentColor: design.accentColor }}
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>228px (Compact)</span>
            <span>284px (Équilibré)</span>
            <span>340px (Confort)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              key: 'sidebarShowSearch' as const,
              title: 'Recherche rapide',
              desc: 'Filtre Alt+F dans le panneau',
              val: design.sidebarShowSearch !== false,
            },
            {
              key: 'sidebarShowBadges' as const,
              title: 'Compteurs en direct',
              desc: 'Commandes, SAV, tâches & live',
              val: design.sidebarShowBadges !== false,
            },
            {
              key: 'sidebarShowFooter' as const,
              title: 'Carte profil opérateur',
              desc: 'Nom, rôle et raccourci design',
              val: design.sidebarShowFooter !== false,
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/60 dark:bg-[#070a11]"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">{item.title}</div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.val}
                onClick={() => updateDesign({ [item.key]: !item.val })}
                className={`w-10 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
                  item.val ? '' : 'bg-slate-300 dark:bg-white/20'
                }`}
                style={item.val ? { backgroundColor: design.accentColor } : undefined}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform mt-0.5 ${
                    item.val ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
