export type AdminSidebarMotion =
  | 'spring_glide'
  | 'cascade_wave'
  | 'magnetic_pop'
  | 'curtain_unfold'
  | 'flip_deck'
  | 'blur_focus'
  | 'zoom_portal'
  | 'swing_pendulum'
  | 'ribbon_sweep'
  | 'zen_fade'
  | 'elastic_bounce'
  | 'instant_swiss';

export type AdminSidebarNavStyle =
  | 'atelier_pill'
  | 'solid_obsidian'
  | 'neon_edge'
  | 'glass_capsule'
  | 'underline_editorial'
  | 'framed_tile'
  | 'floating_dot'
  | 'gradient_silk'
  | 'icon_spotlight'
  | 'split_ribbon'
  | 'monochrome_ink'
  | 'outlined_luxury';

export interface SidebarMotionSpec {
  id: AdminSidebarMotion;
  code: string;
  label: string;
  spec: string;
  pillTransition: Record<string, any>;
  panelInitial: Record<string, any>;
  panelAnimate: Record<string, any>;
  panelExit: Record<string, any>;
  panelTransition: Record<string, any>;
  itemInitial: Record<string, any>;
  itemAnimate: Record<string, any>;
  itemDuration: number;
  staggerStep: number;
  maxDelay: number;
  hoverScale: number;
}

export interface SidebarNavStyleSpec {
  id: AdminSidebarNavStyle;
  code: string;
  label: string;
  spec: string;
  pillShapeClass: string;
}

export const SIDEBAR_MOTIONS: SidebarMotionSpec[] = [
  {
    id: 'spring_glide',
    code: 'M01',
    label: 'Glissement Élastique',
    spec: 'Ressort latéral fluide (22ms)',
    pillTransition: { type: 'spring', stiffness: 460, damping: 34 },
    panelInitial: { opacity: 0, x: -10 },
    panelAnimate: { opacity: 1, x: 0 },
    panelExit: { opacity: 0, x: 8 },
    panelTransition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, x: -10 },
    itemAnimate: { opacity: 1, x: 0 },
    itemDuration: 0.2,
    staggerStep: 0.022,
    maxDelay: 0.2,
    hoverScale: 1.05,
  },
  {
    id: 'cascade_wave',
    code: 'M02',
    label: 'Vague en Cascade',
    spec: 'Ondulation verticale rythmée',
    pillTransition: { type: 'spring', stiffness: 360, damping: 28 },
    panelInitial: { opacity: 0, y: 12 },
    panelAnimate: { opacity: 1, y: 0 },
    panelExit: { opacity: 0, y: -8 },
    panelTransition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, y: 12, scale: 0.96 },
    itemAnimate: { opacity: 1, y: 0, scale: 1 },
    itemDuration: 0.26,
    staggerStep: 0.036,
    maxDelay: 0.28,
    hoverScale: 1.06,
  },
  {
    id: 'magnetic_pop',
    code: 'M03',
    label: 'Pop Magnétique',
    spec: 'Élan dynamique & rebond sec',
    pillTransition: { type: 'spring', stiffness: 540, damping: 24 },
    panelInitial: { opacity: 0, scale: 0.94 },
    panelAnimate: { opacity: 1, scale: 1 },
    panelExit: { opacity: 0, scale: 0.96 },
    panelTransition: { type: 'spring', stiffness: 480, damping: 26 },
    itemInitial: { opacity: 0, scale: 0.88 },
    itemAnimate: { opacity: 1, scale: 1 },
    itemDuration: 0.22,
    staggerStep: 0.025,
    maxDelay: 0.2,
    hoverScale: 1.09,
  },
  {
    id: 'curtain_unfold',
    code: 'M04',
    label: 'Rideau Atelier',
    spec: 'Déploiement soyeux vers le bas',
    pillTransition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
    panelInitial: { opacity: 0, y: -12 },
    panelAnimate: { opacity: 1, y: 0 },
    panelExit: { opacity: 0, y: -6 },
    panelTransition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
    itemInitial: { opacity: 0, y: -8 },
    itemAnimate: { opacity: 1, y: 0 },
    itemDuration: 0.24,
    staggerStep: 0.028,
    maxDelay: 0.24,
    hoverScale: 1.04,
  },
  {
    id: 'flip_deck',
    code: 'M05',
    label: 'Cartes 3D Flip',
    spec: 'Rotation perspective architecturale',
    pillTransition: { type: 'spring', stiffness: 420, damping: 30 },
    panelInitial: { opacity: 0, rotateX: -18, y: 6 },
    panelAnimate: { opacity: 1, rotateX: 0, y: 0 },
    panelExit: { opacity: 0, rotateX: 14 },
    panelTransition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, rotateX: -28, y: 6 },
    itemAnimate: { opacity: 1, rotateX: 0, y: 0 },
    itemDuration: 0.28,
    staggerStep: 0.032,
    maxDelay: 0.26,
    hoverScale: 1.06,
  },
  {
    id: 'blur_focus',
    code: 'M06',
    label: 'Focus Optique',
    spec: 'Mise au point flou → netteté',
    pillTransition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
    panelInitial: { opacity: 0, filter: 'blur(6px)', scale: 0.98 },
    panelAnimate: { opacity: 1, filter: 'blur(0px)', scale: 1 },
    panelExit: { opacity: 0, filter: 'blur(4px)' },
    panelTransition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, filter: 'blur(5px)', y: 4 },
    itemAnimate: { opacity: 1, filter: 'blur(0px)', y: 0 },
    itemDuration: 0.26,
    staggerStep: 0.024,
    maxDelay: 0.2,
    hoverScale: 1.04,
  },
  {
    id: 'zoom_portal',
    code: 'M07',
    label: 'Zoom Spatial',
    spec: 'Profondeur visionOS progressive',
    pillTransition: { type: 'spring', stiffness: 380, damping: 30 },
    panelInitial: { opacity: 0, scale: 0.91, x: -8 },
    panelAnimate: { opacity: 1, scale: 1, x: 0 },
    panelExit: { opacity: 0, scale: 1.04 },
    panelTransition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, scale: 0.9, x: -6 },
    itemAnimate: { opacity: 1, scale: 1, x: 0 },
    itemDuration: 0.24,
    staggerStep: 0.026,
    maxDelay: 0.22,
    hoverScale: 1.07,
  },
  {
    id: 'swing_pendulum',
    code: 'M08',
    label: 'Balancier Couture',
    spec: 'Inclinaison douce & pose précise',
    pillTransition: { type: 'spring', stiffness: 340, damping: 24 },
    panelInitial: { opacity: 0, rotate: -1.8, x: -12 },
    panelAnimate: { opacity: 1, rotate: 0, x: 0 },
    panelExit: { opacity: 0, rotate: 1.4, x: 8 },
    panelTransition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, rotate: -2.4, x: -12 },
    itemAnimate: { opacity: 1, rotate: 0, x: 0 },
    itemDuration: 0.26,
    staggerStep: 0.03,
    maxDelay: 0.24,
    hoverScale: 1.06,
  },
  {
    id: 'ribbon_sweep',
    code: 'M09',
    label: 'Ruban Rapide',
    spec: 'Balayage horizontal vif',
    pillTransition: { type: 'spring', stiffness: 560, damping: 38 },
    panelInitial: { opacity: 0, x: -24 },
    panelAnimate: { opacity: 1, x: 0 },
    panelExit: { opacity: 0, x: -14 },
    panelTransition: { duration: 0.17, ease: [0.22, 1, 0.36, 1] },
    itemInitial: { opacity: 0, x: -22 },
    itemAnimate: { opacity: 1, x: 0 },
    itemDuration: 0.18,
    staggerStep: 0.018,
    maxDelay: 0.16,
    hoverScale: 1.05,
  },
  {
    id: 'zen_fade',
    code: 'M10',
    label: 'Fondu Zen',
    spec: 'Transition pure sans déplacement',
    pillTransition: { duration: 0.22, ease: 'easeInOut' },
    panelInitial: { opacity: 0 },
    panelAnimate: { opacity: 1 },
    panelExit: { opacity: 0 },
    panelTransition: { duration: 0.2, ease: 'easeInOut' },
    itemInitial: { opacity: 0 },
    itemAnimate: { opacity: 1 },
    itemDuration: 0.22,
    staggerStep: 0.014,
    maxDelay: 0.12,
    hoverScale: 1.02,
  },
  {
    id: 'elastic_bounce',
    code: 'M11',
    label: 'Rebond Cinétique',
    spec: 'Ressort expressif haute énergie',
    pillTransition: { type: 'spring', stiffness: 430, damping: 18 },
    panelInitial: { opacity: 0, y: 14, scale: 0.95 },
    panelAnimate: { opacity: 1, y: 0, scale: 1 },
    panelExit: { opacity: 0, y: -6, scale: 0.97 },
    panelTransition: { type: 'spring', stiffness: 400, damping: 20 },
    itemInitial: { opacity: 0, y: 14, scale: 0.92 },
    itemAnimate: { opacity: 1, y: 0, scale: 1 },
    itemDuration: 0.3,
    staggerStep: 0.032,
    maxDelay: 0.26,
    hoverScale: 1.1,
  },
  {
    id: 'instant_swiss',
    code: 'M12',
    label: 'Précision Suisse',
    spec: 'Ultra-rapide 90ms sans inertie',
    pillTransition: { duration: 0.09, ease: 'easeOut' },
    panelInitial: { opacity: 0.35 },
    panelAnimate: { opacity: 1 },
    panelExit: { opacity: 0.35 },
    panelTransition: { duration: 0.09, ease: 'easeOut' },
    itemInitial: { opacity: 0.4 },
    itemAnimate: { opacity: 1 },
    itemDuration: 0.09,
    staggerStep: 0.005,
    maxDelay: 0.05,
    hoverScale: 1.03,
  },
];

export const SIDEBAR_NAV_STYLES: SidebarNavStyleSpec[] = [
  { id: 'atelier_pill', code: 'S01', label: 'Pilule Atelier', spec: 'Capsule teintée + barre verticale', pillShapeClass: 'rounded-xl' },
  { id: 'solid_obsidian', code: 'S02', label: 'Obsidienne Pleine', spec: 'Bloc plein haute lisibilité', pillShapeClass: 'rounded-xl' },
  { id: 'neon_edge', code: 'S03', label: 'Liseré Lumineux', spec: 'Rail vertical brillant & air pur', pillShapeClass: 'rounded-lg' },
  { id: 'glass_capsule', code: 'S04', label: 'Capsule Verre', spec: 'Pilule ronde givrée spéculaire', pillShapeClass: 'rounded-full' },
  { id: 'underline_editorial', code: 'S05', label: 'Filet Éditorial', spec: 'Soulignement fin & typo maison', pillShapeClass: 'rounded-none' },
  { id: 'framed_tile', code: 'S06', label: 'Tuile Encadrée', spec: 'Carte 1px relief & reflet haut', pillShapeClass: 'rounded-xl' },
  { id: 'floating_dot', code: 'S07', label: 'Point de Précision', spec: 'Point lumineux minimaliste', pillShapeClass: 'rounded-lg' },
  { id: 'gradient_silk', code: 'S08', label: 'Dégradé Soie', spec: 'Voile progressif latéral', pillShapeClass: 'rounded-xl' },
  { id: 'icon_spotlight', code: 'S09', label: 'Halo Icône', spec: 'Écrin icône plein & ligne sobre', pillShapeClass: 'rounded-xl' },
  { id: 'split_ribbon', code: 'S10', label: 'Ruban Signet', spec: 'Marque-page adossé à la tranche', pillShapeClass: 'rounded-r-xl rounded-l-none' },
  { id: 'monochrome_ink', code: 'S11', label: 'Encre Monochrome', spec: 'Noir & blanc architectural pur', pillShapeClass: 'rounded-lg' },
  { id: 'outlined_luxury', code: 'S12', label: 'Contour Joaillerie', spec: 'Double filet fin haute précision', pillShapeClass: 'rounded-xl' },
];

export function getSidebarMotionSpec(id?: string): SidebarMotionSpec {
  return SIDEBAR_MOTIONS.find((m) => m.id === id) || SIDEBAR_MOTIONS[0];
}

export function getSidebarNavStyleSpec(id?: string): SidebarNavStyleSpec {
  return SIDEBAR_NAV_STYLES.find((s) => s.id === id) || SIDEBAR_NAV_STYLES[0];
}
