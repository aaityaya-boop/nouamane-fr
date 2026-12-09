'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Archive,
  ArrowUpDown,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  Gift,
  Hash,
  Layers,
  LayoutGrid,
  LayoutList,
  Maximize2,
  Minus,
  Percent,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Product } from '@/lib/products';
import {
  ALL_OLFACTIVE_OPTIONS,
  OLFACTIVE_FAMILIES,
  getBaseSubcategoryFromFamily,
  isRealOlfactiveFamily,
} from '@/lib/olfactiveFamilies';
import SeasonSelector from '@/components/admin/SeasonSelector';
import CatalogSectionsCard from '@/components/admin/CatalogSectionsCard';
import CatalogBulkImportModal, {
  CatalogSectionType,
} from '@/components/admin/CatalogBulkImportModal';
import AiPhotoDispatcherModal from '@/components/admin/AiPhotoDispatcherModal';
import ProductImageLightbox from '@/components/ProductImageLightbox';
import {
  CatalogSlideOverDrawer,
  CATALOG_INPUT_CLASS,
  CATALOG_SECTION_CARD_CLASS,
} from '@/components/admin/CatalogWorkspaceShell';

type StockFilter = 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'INCOMPLETE';
type PublicationFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';
type SortOption = 'NAME_ASC' | 'PRICE_ASC' | 'PRICE_DESC' | 'STOCK_ASC' | 'NEWEST';
type ViewMode = 'table' | 'grid';

interface SectionMeta {
  key: CatalogSectionType;
  href: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  defaultPrice: number;
  defaultStock: number;
  defaultSize: string;
  defaultFamily: string;
  defaultNewPublished: boolean;
  slugSuffix: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  matchProduct: (p: any) => boolean;
}

const SECTIONS: Record<CatalogSectionType, SectionMeta> = {
  tester: {
    key: 'tester',
    href: '/admin/products',
    shortLabel: 'Testeurs',
    title: 'Atelier Testeurs Authentiques',
    subtitle:
      'Pilotage des flacons testeurs d’origine, stocks d’atelier, tarifs privilégiés et mises en ligne groupées.',
    badgeLabel: 'Testeur',
    heroTitle: 'TOTAL TESTEURS',
    heroSubtitle: 'Flacons d’origine NAY',
    defaultPrice: 299,
    defaultStock: 10,
    defaultSize: '100ml',
    defaultFamily: 'Boisé Aromatique',
    defaultNewPublished: false,
    slugSuffix: 'tester',
    icon: FlaskConical,
    matchProduct: (p) =>
      p.isTester === true && p.subcategory !== 'coffrets' && p.subcategory !== 'master-copier',
  },
  original: {
    key: 'original',
    href: '/admin/parfums-originaux',
    shortLabel: 'Originaux',
    title: 'Parfums Originaux',
    subtitle:
      'Éditions boutique scellées, tarifs, inventaire et publication sur le catalogue.',
    badgeLabel: 'Original Scellé',
    heroTitle: 'TOTAL ORIGINAUX',
    heroSubtitle: 'Éditions scellées boutique',
    defaultPrice: 890,
    defaultStock: 5,
    defaultSize: '100ml',
    defaultFamily: 'Boisé Aromatique',
    defaultNewPublished: false,
    slugSuffix: 'original',
    icon: Crown,
    matchProduct: (p) =>
      p.isTester === false && p.subcategory !== 'coffrets' && p.subcategory !== 'master-copier',
  },
  coffrets: {
    key: 'coffrets',
    href: '/admin/coffrets',
    shortLabel: 'Coffrets',
    title: 'Coffrets Cadeaux',
    subtitle:
      'Écrins cadeaux, éditions saisonnières et suivi des stocks en temps réel.',
    badgeLabel: 'Coffret',
    heroTitle: 'TOTAL COFFRETS',
    heroSubtitle: 'Écrins & éditions cadeaux',
    defaultPrice: 650,
    defaultStock: 8,
    defaultSize: 'Coffret',
    defaultFamily: 'Coffrets Cadeaux',
    defaultNewPublished: false,
    slugSuffix: 'coffret',
    icon: Gift,
    matchProduct: (p) => p.subcategory === 'coffrets',
  },
  'master-copier': {
    key: 'master-copier',
    href: '/admin/master-quality',
    shortLabel: 'Master Qualité',
    title: 'Collection Master Qualité',
    subtitle:
      'Gestion des références Master Qualité, visuels, stocks et publication groupée.',
    badgeLabel: 'Master Qualité',
    heroTitle: 'TOTAL MASTER QUALITÉ',
    heroSubtitle: 'Collection Master Qualité',
    defaultPrice: 350,
    defaultStock: 10,
    defaultSize: '100ml',
    defaultFamily: 'Boisé Aromatique',
    defaultNewPublished: false,
    slugSuffix: 'master-quality',
    icon: Layers,
    matchProduct: (p) => p.subcategory === 'master-copier',
  },
};

const SECTION_ORDER: CatalogSectionType[] = ['tester', 'original', 'coffrets', 'master-copier'];

function slugifyForSection(name: string, suffix: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base ? `${base}-${suffix}` : '';
}

function getProductHealthIssues(p: Product): string[] {
  const issues: string[] = [];
  if (!p.images || p.images.length === 0) issues.push('Sans photo');
  if (!p.price || Number(p.price) <= 0) issues.push('Prix 0');
  if (!p.sku || !String(p.sku).trim()) issues.push('Sans SKU');
  return issues;
}

const formatMAD = (value: number) =>
  new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 0 }).format(Math.round(value));

export default function CatalogSectionWorkstation({
  section,
}: {
  section: CatalogSectionType;
}) {
  const meta = SECTIONS[section];
  const SectionIcon = meta.icon;

  const [allCatalogProducts, setAllCatalogProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & View State
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');
  const [publicationFilter, setPublicationFilter] = useState<PublicationFilter>('ALL');
  const [familyFilter, setFamilyFilter] = useState('ALL');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('NAME_ASC');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Batch & Launch Modals
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [launchSelectedIds, setLaunchSelectedIds] = useState<Set<number>>(new Set());
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [showPhotoDispatcherModal, setShowPhotoDispatcherModal] = useState(false);
  const [activeBatchPopover, setActiveBatchPopover] = useState<'price' | 'stock' | null>(null);
  const [bulkPriceMode, setBulkPriceMode] = useState<'exact' | 'discount'>('exact');
  const [bulkPriceInput, setBulkPriceInput] = useState<string>(String(meta.defaultPrice));
  const [bulkDiscountInput, setBulkDiscountInput] = useState<string>('15');
  const [bulkStockInput, setBulkStockInput] = useState<string>(String(meta.defaultStock));
  const [isBulkWorking, setIsBulkWorking] = useState(false);

  // Drawer & Lightbox State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    initialIndex?: number;
    productName: string;
    brandLabel?: string;
    subtitle?: string;
    priceLabel?: string;
  } | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingSections, setPendingSections] = useState({
    tester: { enabled: false, price: 0, stock: 0 },
    original: { enabled: false, price: 0, stock: 0 },
    masterCopy: { enabled: false, price: 0, stock: 0 },
    coffret: { enabled: false, price: 0, stock: 0 },
  });

  // Feedback Toast
  const [toast, setToast] = useState<{ text: string; tone: 'emerald' | 'indigo' | 'sky' } | null>(
    null
  );
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (text: string, tone: 'emerald' | 'indigo' | 'sky' = 'emerald') => {
    setToast({ text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4200);
  };

  const fetchCatalog = async () => {
    setIsLoading(true);
    try {
      const [prodRes, brandRes] = await Promise.all([
        fetch('/api/admin/products'),
        fetch('/api/admin/brands'),
      ]);
      const prodData = await prodRes.json();
      const brandData = await brandRes.json();

      if (Array.isArray(brandData)) setBrands(brandData);

      if (Array.isArray(prodData)) {
        const parsed: Product[] = prodData.map((p: any) => ({
          ...p,
          images: typeof p.images === 'string' ? JSON.parse(p.images) : p.images || [],
          sizes: typeof p.sizes === 'string' ? JSON.parse(p.sizes) : p.sizes || [],
          notes: typeof p.notes === 'string' ? JSON.parse(p.notes) : p.notes || { top: [], heart: [], base: [] },
          tags: typeof p.tags === 'string' ? JSON.parse(p.tags) : p.tags || [],
        }));
        setAllCatalogProducts(parsed);
      } else {
        setAllCatalogProducts([]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setViewMode('grid');
    }
  }, []);

  // Keyboard shortcuts: `/` focuses search, `Escape` clears popovers/selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === '/' && !isTyping && !isModalOpen && !showBulkImportModal && !showLaunchModal) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (activeBatchPopover) setActiveBatchPopover(null);
        else if (showLaunchModal) setShowLaunchModal(false);
        else if (selectedIds.size > 0 && !isModalOpen && !showBulkImportModal) {
          setSelectedIds(new Set());
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBatchPopover, showLaunchModal, selectedIds.size, isModalOpen, showBulkImportModal]);

  // Section counts for Top Switcher Dock
  const sectionCounts = useMemo(() => {
    const result: Record<CatalogSectionType, { total: number; drafts: number }> = {
      tester: { total: 0, drafts: 0 },
      original: { total: 0, drafts: 0 },
      coffrets: { total: 0, drafts: 0 },
      'master-copier': { total: 0, drafts: 0 },
    };
    for (const p of allCatalogProducts) {
      for (const k of SECTION_ORDER) {
        if (SECTIONS[k].matchProduct(p)) {
          result[k].total++;
          if (p.published === false) result[k].drafts++;
          break;
        }
      }
    }
    return result;
  }, [allCatalogProducts]);

  // Current section products
  const products = useMemo(
    () => allCatalogProducts.filter((p) => meta.matchProduct(p)),
    [allCatalogProducts, meta]
  );

  // Rich workstation metrics
  const metrics = useMemo(() => {
    const totalCount = products.length;
    const inStockCount = products.filter((p) => p.inStock).length;
    const outOfStockCount = products.filter((p) => !p.inStock).length;
    const lowStockCount = products.filter((p) => {
      const s = p.stock !== undefined && p.stock !== null ? p.stock : p.inStock ? meta.defaultStock : 0;
      return p.inStock && s > 0 && s <= 3;
    }).length;
    const publishedCount = products.filter((p) => p.published !== false).length;
    const draftCount = products.filter((p) => p.published === false).length;
    const incompleteCount = products.filter((p) => getProductHealthIssues(p).length > 0).length;
    const missingPhotoCount = products.filter((p) => !p.images || p.images.length === 0).length;

    let totalUnits = 0;
    let totalInventoryValue = 0;
    let priceSum = 0;

    for (const p of products) {
      const s = p.stock !== undefined && p.stock !== null ? p.stock : p.inStock ? meta.defaultStock : 0;
      const pr = Number(p.price) || 0;
      totalUnits += s;
      totalInventoryValue += s * pr;
      priceSum += pr;
    }

    const avgPrice = totalCount > 0 ? Math.round(priceSum / totalCount) : 0;
    const stockRatio = totalCount > 0 ? Math.round((inStockCount / totalCount) * 100) : 0;
    const withPhotosCount = totalCount - missingPhotoCount;
    const photoReadyPct = totalCount > 0 ? Math.round((withPhotosCount / totalCount) * 100) : 100;

    // Top 7 brands for Home-Dashboard-style micro-bar sparkline
    const brandCounts = new Map<string, number>();
    for (const p of products) {
      const label = (p.brandLabel || p.brand || 'NAY').trim();
      brandCounts.set(label, (brandCounts.get(label) || 0) + 1);
    }
    const topBrandBars = Array.from(brandCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name, count]) => ({ name, count }));

    const families = Array.from(
      new Set(products.map((p) => p.subcategoryLabel).filter(Boolean) as string[])
    ).sort();
    const brandOptions = Array.from(
      new Set(products.map((p) => p.brandLabel).filter(Boolean) as string[])
    ).sort();

    return {
      totalCount,
      inStockCount,
      outOfStockCount,
      lowStockCount,
      publishedCount,
      draftCount,
      incompleteCount,
      missingPhotoCount,
      withPhotosCount,
      photoReadyPct,
      topBrandBars,
      totalUnits,
      totalInventoryValue,
      avgPrice,
      stockRatio,
      families,
      brandOptions,
    };
  }, [products, meta.defaultStock]);

  const draftProducts = useMemo(
    () => products.filter((p) => p.published === false),
    [products]
  );

  // Filtered & sorted list
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (q) {
          const hit =
            p.name.toLowerCase().includes(q) ||
            (p.brandLabel || '').toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            (p.subcategoryLabel || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        const s = p.stock !== undefined && p.stock !== null ? p.stock : p.inStock ? meta.defaultStock : 0;
        if (stockFilter === 'IN_STOCK' && !p.inStock) return false;
        if (stockFilter === 'OUT_OF_STOCK' && p.inStock) return false;
        if (stockFilter === 'LOW_STOCK' && !(p.inStock && s > 0 && s <= 3)) return false;
        if (stockFilter === 'INCOMPLETE' && getProductHealthIssues(p).length === 0) return false;

        if (publicationFilter === 'PUBLISHED' && p.published === false) return false;
        if (publicationFilter === 'DRAFT' && p.published !== false) return false;

        if (brandFilter !== 'ALL' && p.brandLabel !== brandFilter) return false;
        if (familyFilter !== 'ALL' && p.subcategoryLabel !== familyFilter && p.subcategory !== familyFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'PRICE_ASC') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'PRICE_DESC') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'STOCK_ASC') {
          const sa = a.stock !== undefined && a.stock !== null ? a.stock : a.inStock ? meta.defaultStock : 0;
          const sb = b.stock !== undefined && b.stock !== null ? b.stock : b.inStock ? meta.defaultStock : 0;
          return sa - sb;
        }
        if (sortBy === 'NEWEST') return Number(b.id) - Number(a.id);
        return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
      });
  }, [products, search, stockFilter, publicationFilter, brandFilter, familyFilter, sortBy, meta.defaultStock]);

  // Quick Inline Update (price, stock, inStock, published, sku)
  const handleQuickUpdate = async (id: number, field: string, value: any) => {
    try {
      const body: any = { [field]: value };
      let updatedSizes: any = null;

      if (field === 'price') {
        const p = products.find((x) => Number(x.id) === id);
        if (p && p.sizes && p.sizes.length === 1) {
          updatedSizes = [...p.sizes];
          updatedSizes[0].price = value;
          body.sizes = updatedSizes;
        }
      }
      if (field === 'stock') {
        const num = Math.max(0, parseInt(String(value), 10) || 0);
        body.stock = num;
        body.inStock = num > 0;
      }

      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Update failed');

      setAllCatalogProducts((prev) =>
        prev.map((p) => {
          if (Number(p.id) !== id) return p;
          const next = { ...p, [field]: value };
          if (updatedSizes) next.sizes = updatedSizes;
          if (field === 'stock') {
            next.stock = body.stock;
            next.inStock = body.inStock;
          }
          if (field === 'inStock' && value === false) {
            next.stock = 0;
          }
          return next;
        })
      );

      if (field === 'published') {
        showToast(
          value
            ? 'Produit publié en direct sur la boutique.'
            : 'Produit passé en brouillon (masqué sur la boutique).',
          value ? 'emerald' : 'indigo'
        );
      }
    } catch (error) {
      console.error(error);
      alert('Erreur lors de la modification rapide');
    }
  };

  // Batch Action Executor
  const runBulkAction = async (payload: {
    ids: number[];
    action: 'publish' | 'unpublish' | 'set_stock' | 'adjust_stock' | 'set_price' | 'apply_discount' | 'delete';
    stock?: number;
    delta?: number;
    price?: number;
    percent?: number;
  }) => {
    if (payload.ids.length === 0) return;
    if (
      payload.action === 'delete' &&
      !confirm(`Supprimer définitivement ${payload.ids.length} produit(s) ?`)
    ) {
      return;
    }

    setIsBulkWorking(true);
    try {
      const res = await fetch('/api/admin/products/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de l’action groupée');
      }

      setSelectedIds(new Set());
      setActiveBatchPopover(null);
      setShowLaunchModal(false);
      await fetchCatalog();

      const c = data.updatedCount || payload.ids.length;
      if (payload.action === 'publish') {
        showToast(`${c} produit${c > 1 ? 's' : ''} publié${c > 1 ? 's' : ''} simultanément sur la boutique !`, 'emerald');
      } else if (payload.action === 'unpublish') {
        showToast(`${c} produit${c > 1 ? 's' : ''} passé${c > 1 ? 's' : ''} en brouillon (masqué${c > 1 ? 's' : ''}).`, 'indigo');
      } else if (payload.action === 'set_stock' || payload.action === 'adjust_stock') {
        showToast(`Stock mis à jour sur ${c} produit${c > 1 ? 's' : ''}.`, 'sky');
      } else if (payload.action === 'set_price' || payload.action === 'apply_discount') {
        showToast(`Tarifs mis à jour sur ${c} produit${c > 1 ? 's' : ''}.`, 'sky');
      } else if (payload.action === 'delete') {
        showToast(`${c} produit${c > 1 ? 's' : ''} supprimé${c > 1 ? 's' : ''}.`, 'indigo');
      }
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Erreur lors de l’action groupée');
    } finally {
      setIsBulkWorking(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) return;
    try {
      await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      fetchCatalog();
      showToast('Produit supprimé.', 'indigo');
    } catch (error) {
      console.error(error);
    }
  };

  const handleGenerateSKUs = async () => {
    if (
      !confirm(
        "Voulez-vous générer des numéros de série (SKU) pour tous les produits qui n'en ont pas ?"
      )
    ) {
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/products/generate-skus', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(`${data.updatedCount} SKU(s) générés avec succès.`, 'sky');
        fetchCatalog();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // Export filtered catalog to UTF-8 Excel CSV
  const handleExportCsv = () => {
    const header = [
      'SKU',
      'Nom',
      'Marque',
      'Genre',
      'Famille',
      'Prix (MAD)',
      'Ancien Prix',
      'Stock',
      'Disponibilité',
      'Visibilité',
    ];
    const csvRows = filteredProducts.map((p) => {
      const s = p.stock !== undefined && p.stock !== null ? p.stock : p.inStock ? meta.defaultStock : 0;
      return [
        p.sku || '',
        `"${String(p.name || '').replace(/"/g, '""')}"`,
        `"${String(p.brandLabel || '').replace(/"/g, '""')}"`,
        p.gender || 'unisex',
        `"${String(p.subcategoryLabel || '').replace(/"/g, '""')}"`,
        p.price || 0,
        p.originalPrice || '',
        s,
        p.inStock ? 'En stock' : 'Rupture',
        p.published === false ? 'Brouillon' : 'En ligne',
      ].join(';');
    });
    const content = '\uFEFF' + [header.join(';'), ...csvRows].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catalogue-nay-${section}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Export CSV généré (${filteredProducts.length} produits).`, 'sky');
  };

  // Drawer Openers
  const openAddModal = (defaultPublished = meta.defaultNewPublished) => {
    setEditingProduct(null);
    setSlugTouched(false);
    setPendingSections({
      tester: { enabled: false, price: meta.defaultPrice, stock: meta.defaultStock },
      original: { enabled: false, price: meta.defaultPrice, stock: meta.defaultStock },
      masterCopy: { enabled: false, price: meta.defaultPrice, stock: meta.defaultStock },
      coffret: { enabled: false, price: meta.defaultPrice, stock: meta.defaultStock },
    });
    setFormData({
      id: `p-${Date.now()}`,
      slug: '',
      name: '',
      brand: brands[0]?.slug || 'valentino',
      brandLabel: brands[0]?.label || brands[0]?.name || 'Valentino',
      gender: 'unisex',
      subcategory:
        section === 'coffrets'
          ? 'coffrets'
          : section === 'master-copier'
          ? 'master-copier'
          : 'floral',
      subcategoryLabel: meta.defaultFamily,
      price: meta.defaultPrice,
      originalPrice: 0,
      images: [],
      rating: 5.0,
      reviewCount: 0,
      description: '',
      longDescription: '',
      notes: { top: [], heart: [], base: [] },
      ingredients: '',
      sizes: [{ label: meta.defaultSize, price: meta.defaultPrice }],
      tags: [],
      bottleColor: 'transparent',
      bottleMaterial: 'glass',
      perfectSeason: 'all',
      tagline: '',
      releaseDate: new Date().toISOString(),
      inStock: true,
      stock: meta.defaultStock,
      isTester: section === 'tester',
      published: defaultPublished,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setSlugTouched(true);
    setPendingSections({
      tester: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
      original: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
      masterCopy: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
      coffret: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
    });
    setFormData({
      ...product,
      brand: (product as any).brandId || product.brand || brands[0]?.slug || 'valentino',
      published: product.published !== false,
    });
    setIsModalOpen(true);
  };

  const handleDuplicate = (product: Product) => {
    setEditingProduct(null);
    setSlugTouched(false);
    setPendingSections({
      tester: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
      original: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
      masterCopy: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
      coffret: { enabled: false, price: product.price || meta.defaultPrice, stock: product.stock || meta.defaultStock },
    });
    setFormData({
      ...product,
      id: `p-${Date.now()}`,
      brand: (product as any).brandId || product.brand || brands[0]?.slug || 'valentino',
      name: `${product.name} (Copie)`,
      slug: `${slugifyForSection(product.name, meta.slugSuffix)}-${Math.floor(10 + Math.random() * 89)}`,
      sku: '',
      published: false,
      releaseDate: new Date().toISOString(),
    });
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const uploadData = new FormData();
    uploadData.append('file', file);

    setIsUploading(true);
    try {
      const res = await fetch('/api/admin/upload', { method: 'POST', body: uploadData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur serveur lors de l'upload");
      if (data.url) {
        setFormData((prev: any) => ({ ...prev, images: [...(prev.images || []), data.url] }));
      }
    } catch (error: any) {
      alert(`Erreur upload : ${error.message}`);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const saveProduct = async (
    e: React.FormEvent,
    publishedOverride?: boolean,
    keepOpenForNext = false
  ) => {
    e.preventDefault();
    if (isSaving) return;
    if (!formData.name?.trim()) {
      alert('Veuillez saisir le nom du parfum.');
      return;
    }

    const finalSlug =
      (formData.slug || '').trim() || slugifyForSection(formData.name, meta.slugSuffix);
    const finalPublished =
      publishedOverride !== undefined ? publishedOverride : formData.published !== false;
    const finalSubcategory =
      section === 'coffrets'
        ? 'coffrets'
        : section === 'master-copier'
        ? 'master-copier'
        : getBaseSubcategoryFromFamily(formData.subcategoryLabel || 'Floral', 'floral');

    // Never include the current section itself in pendingSections (prevents self-duplication)
    const sanitizedPendingSections =
      section === 'coffrets'
        ? undefined
        : {
            tester: section === 'tester' ? { ...pendingSections.tester, enabled: false } : pendingSections.tester,
            original: section === 'original' ? { ...pendingSections.original, enabled: false } : pendingSections.original,
            masterCopy:
              section === 'master-copier'
                ? { ...pendingSections.masterCopy, enabled: false }
                : pendingSections.masterCopy,
            coffret: { ...pendingSections.coffret, enabled: false },
          };

    const hasPendingSibling =
      sanitizedPendingSections &&
      (sanitizedPendingSections.tester.enabled ||
        sanitizedPendingSections.original.enabled ||
        sanitizedPendingSections.masterCopy.enabled);

    setIsSaving(true);
    try {
      const method = editingProduct ? 'PUT' : 'POST';
      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          slug: finalSlug,
          subcategory: finalSubcategory,
          subcategoryLabel: formData.subcategoryLabel || meta.defaultFamily,
          isTester: section === 'tester',
          published: finalPublished,
          pendingSections: hasPendingSibling ? sanitizedPendingSections : undefined,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erreur lors de la sauvegarde');
      }

      const savedName = formData.name;
      fetchCatalog();

      if (keepOpenForNext && !editingProduct) {
        setSlugTouched(false);
        setFormData((prev: any) => ({
          ...prev,
          id: `p-${Date.now()}`,
          name: '',
          slug: '',
          sku: '',
          tagline: '',
          description: '',
          longDescription: '',
          images: [],
          notes: { top: [], heart: [], base: [] },
          published: false,
          releaseDate: new Date().toISOString(),
        }));
        showToast(`"${savedName}" enregistré en brouillon · Prêt pour le suivant !`, 'indigo');
      } else {
        setIsModalOpen(false);
        showToast(
          finalPublished
            ? `"${savedName}" enregistré et publié en ligne.`
            : `"${savedName}" enregistré en brouillon (masqué sur la boutique).`,
          finalPublished ? 'emerald' : 'indigo'
        );
      }
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  // Selection helpers
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredProducts.map((p) => Number(p.id));
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
    setSelectedIds(allSelected ? new Set() : new Set(visibleIds));
  };

  const allVisibleSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.has(Number(p.id)));
  const selectedArray = Array.from(selectedIds);
  const selectedDraftCount = products.filter(
    (p) => selectedIds.has(Number(p.id)) && p.published === false
  ).length;
  const selectedPublishedCount = products.filter(
    (p) => selectedIds.has(Number(p.id)) && p.published !== false
  ).length;

  return (
    <div className="max-w-[1640px] mx-auto space-y-5 pb-28 font-sans text-slate-900 dark:text-slate-100">
      {/* Live Feedback Toast (Portaled to document.body -> Always visible in live viewport!) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                className="fixed top-20 right-5 z-[150] max-w-md"
              >
                <div
                  className={`px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center gap-2.5 text-xs font-bold ${
                    toast.tone === 'emerald'
                      ? 'bg-emerald-950/92 border-emerald-500/40 text-emerald-200'
                      : toast.tone === 'indigo'
                      ? 'bg-[#0c1322]/95 border-indigo-400/40 text-indigo-200'
                      : 'bg-sky-950/92 border-sky-500/40 text-sky-200'
                  }`}
                >
                  <CheckCircle2 size={16} className="shrink-0" />
                  <span>{toast.text}</span>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* 1. UNIFIED 4-SECTION LIVE CATALOG SWITCHER DOCK */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <nav
          aria-label="Sections du catalogue"
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/95 dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] shadow-2xs overflow-x-auto max-w-full"
        >
          {SECTION_ORDER.map((k) => {
            const cfg = SECTIONS[k];
            const Icon = cfg.icon;
            const active = k === section;
            const counts = sectionCounts[k];
            return (
              <Link
                key={k}
                href={cfg.href}
                className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#0ea5e9] text-white shadow-[0_1px_2px_rgba(0,0,0,0.25)]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                <Icon size={14} strokeWidth={2.2} />
                <span>{cfg.shortLabel}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-extrabold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {counts.total}
                </span>
                {counts.drafts > 0 && (
                  <span
                    title={`${counts.drafts} brouillon(s) en préparation`}
                    className={`w-1.5 h-1.5 rounded-full ${
                      active ? 'bg-white ring-2 ring-white/35' : 'bg-[#38bdf8]'
                    }`}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden xl:flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 font-mono text-[10px]">
            /
          </kbd>
          <span>Rechercher</span>
          <span className="opacity-40">·</span>
          <span>Clic prix ou stock pour édition instantanée</span>
        </div>
      </div>

      {/* 2. EDITORIAL CATALOG HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center shrink-0 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <SectionIcon size={20} strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400">
              <span>MAISON NAY · CATALOGUE</span>
              <span className="opacity-40">/</span>
              <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {metrics.publishedCount} en ligne
                {metrics.draftCount > 0 && (
                  <span className="text-slate-500 dark:text-slate-400">
                    · {metrics.draftCount} brouillon{metrics.draftCount > 1 ? 's' : ''}
                  </span>
                )}
              </span>
            </div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              {meta.title}
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
              {meta.subtitle}
            </p>
          </div>
        </div>

        {/* Clean Architectural Actions Bar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchCatalog}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#0e131f] hover:bg-slate-50 dark:hover:bg-[#151c2c] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Actualiser"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin text-[#0ea5e9]' : 'text-slate-400'} />
            <span className="hidden sm:inline">Actualiser</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#0e131f] hover:bg-slate-50 dark:hover:bg-[#151c2c] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Exporter en CSV"
          >
            <Download size={13} className="text-slate-400" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateSKUs}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#0e131f] hover:bg-slate-50 dark:hover:bg-[#151c2c] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Générer les références SKU manquantes"
          >
            <Hash size={13} className="text-slate-400" />
            <span>SKUs</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPhotoDispatcherModal(true)}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#101827] hover:bg-sky-50 dark:hover:bg-[#152033] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-sky-400/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Associer un dossier ou une archive de photos aux produits"
          >
            <Camera size={13.5} className="text-[#0ea5e9] shrink-0" />
            <span>Photos</span>
            {metrics.missingPhotoCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-mono font-bold leading-none tabular-nums">
                {metrics.missingPhotoCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowBulkImportModal(true)}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#101827] hover:bg-sky-50 dark:hover:bg-[#152033] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-white/[0.1] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Upload size={13.5} className="text-[#0ea5e9]" />
            <span>Importer</span>
          </button>

          <button
            type="button"
            onClick={() => openAddModal(false)}
            className="h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus size={14} strokeWidth={2.4} />
            <span>Nouveau produit</span>
          </button>
        </div>
      </div>

      {/* 3. EXECUTIVE 4-COLUMN LEDGER BAR (Sculpted Obsidian Dark Mode) */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] shadow-2xs overflow-hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/[0.06]">
        {/* Col 1: Primary Cerulean Anchor — Collection & Inventory Valuation */}
        <div
          onClick={() => {
            setStockFilter('ALL');
            setPublicationFilter('ALL');
          }}
          className="p-5 sm:p-6 flex flex-col justify-between relative border-t-[3px] border-t-[#0ea5e9] cursor-pointer hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <SectionIcon size={13} className="text-[#0ea5e9]" />
              <span>{meta.heroTitle}</span>
            </span>
            <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
              Moy. {formatMAD(metrics.avgPrice)} MAD
            </span>
          </div>

          <div className="my-3.5">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                {metrics.totalCount}
              </span>
              <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                références
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              {meta.heroSubtitle}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Valeur stock atelier</span>
            <span className="font-mono font-extrabold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
              {formatMAD(metrics.totalInventoryValue)} MAD
            </span>
          </div>
        </div>

        {/* Col 2: Physical Reserve + 7-Brand Micro-Bar Sparkline */}
        <div
          onClick={() => setStockFilter((prev) => (prev === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK'))}
          className={`p-5 sm:p-6 flex flex-col justify-between cursor-pointer transition-colors ${
            stockFilter === 'LOW_STOCK'
              ? 'bg-sky-500/[0.06]'
              : 'hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <Archive size={13} className="text-slate-600 dark:text-slate-300" />
              <span>Flacons en Réserve</span>
            </span>
            <span
              className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                metrics.lowStockCount > 0
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {metrics.lowStockCount > 0 ? `${metrics.lowStockCount} bas` : 'Optimal'}
            </span>
          </div>

          <div className="my-3.5 flex items-end justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                  {formatMAD(metrics.totalUnits)}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  unités
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                {metrics.brandOptions.length} maison{metrics.brandOptions.length > 1 ? 's' : ''} représentée{metrics.brandOptions.length > 1 ? 's' : ''}
              </div>
            </div>

            {/* Top-7 Brands Micro-Bar Sparkline (Home Dashboard Signature) */}
            <div className="flex items-end gap-1.5 h-11 w-28 shrink-0 px-1.5 py-1 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07]">
              {(metrics.topBrandBars.length > 0
                ? metrics.topBrandBars
                : [{ name: 'NAY', count: 0 }]
              ).map((b, i) => {
                const maxC = Math.max(...metrics.topBrandBars.map((x) => x.count), 1);
                const h = b.count > 0 ? Math.max(Math.round((b.count / maxC) * 100), 24) : 16;
                return (
                  <div
                    key={b.name}
                    title={`${b.name} : ${b.count} référence${b.count > 1 ? 's' : ''}`}
                    className="flex-1 h-full flex items-end justify-center group/bar"
                  >
                    <div
                      style={{
                        height: `${h}%`,
                        opacity: i === 0 ? 1 : Math.max(0.42, 0.88 - i * 0.08),
                      }}
                      className="w-full rounded-sm bg-[#0ea5e9] transition-opacity group-hover/bar:opacity-100"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Stock faible (≤ 3 u.)</span>
            <span
              className={`font-semibold ${
                metrics.lowStockCount > 0
                  ? 'text-rose-500'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {metrics.lowStockCount > 0 ? 'Filtrer →' : '100% Sain'}
            </span>
          </div>
        </div>

        {/* Col 3: Availability & Visual Readiness — Dual-Arc SVG Cockpit */}
        <div
          onClick={() => setStockFilter((prev) => (prev === 'IN_STOCK' ? 'ALL' : 'IN_STOCK'))}
          className={`p-5 sm:p-6 flex flex-col justify-between cursor-pointer transition-colors ${
            stockFilter === 'IN_STOCK'
              ? 'bg-emerald-500/[0.05]'
              : 'hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <CheckCircle2 size={13} className="text-emerald-500" />
              <span>Disponibilité &amp; Visuels</span>
            </span>
            <span className="text-[10.5px] font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {metrics.stockRatio}% stock
            </span>
          </div>

          <div className="my-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                  {metrics.inStockCount}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  prêts 24h
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {metrics.photoReadyPct}% avec photos
                </span>
              </div>
            </div>

            {/* Dual-Arc SVG Cockpit Ring */}
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-14 h-14 -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  className="text-slate-200 dark:text-white/[0.08]"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={2 * Math.PI * 26 * (1 - metrics.stockRatio / 100)}
                />
                <circle
                  cx="32"
                  cy="32"
                  r="18.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-slate-200 dark:text-white/[0.08]"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="18.5"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 18.5}
                  strokeDashoffset={2 * Math.PI * 18.5 * (1 - metrics.photoReadyPct / 100)}
                />
              </svg>
              <span className="absolute text-[9.5px] font-mono font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
                {metrics.photoReadyPct}%
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">{metrics.publishedCount}</strong> en ligne
            </span>
            <span>
              <strong className="font-mono text-indigo-600 dark:text-indigo-300">{metrics.draftCount}</strong> brouillon{metrics.draftCount > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Col 4: Catalog Quality Audit & Out-of-Stock */}
        <div
          onClick={() =>
            setStockFilter((prev) =>
              prev === 'INCOMPLETE'
                ? 'OUT_OF_STOCK'
                : prev === 'OUT_OF_STOCK'
                ? 'ALL'
                : metrics.incompleteCount > 0
                ? 'INCOMPLETE'
                : 'OUT_OF_STOCK'
            )
          }
          className={`p-5 sm:p-6 flex flex-col justify-between cursor-pointer transition-colors ${
            stockFilter === 'OUT_OF_STOCK' || stockFilter === 'INCOMPLETE'
              ? 'bg-rose-500/[0.05]'
              : 'hover:bg-sky-500/[0.02] dark:hover:bg-white/[0.02]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <AlertTriangle size={13} className={metrics.incompleteCount > 0 || metrics.outOfStockCount > 0 ? 'text-rose-500' : 'text-emerald-500'} />
              <span>Audit Qualité</span>
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                metrics.outOfStockCount > 0 || metrics.incompleteCount > 0
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {metrics.outOfStockCount > 0 || metrics.incompleteCount > 0 ? 'À vérifier' : 'Complet'}
            </span>
          </div>

          <div className="my-3.5 space-y-2.5">
            <div className="flex items-baseline gap-4">
              <div>
                <span
                  className={`text-2xl font-extrabold tabular-nums leading-none ${
                    metrics.outOfStockCount > 0 ? 'text-rose-500' : 'text-emerald-500'
                  }`}
                >
                  {metrics.outOfStockCount}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1">épuisés</span>
              </div>
              <span className="text-slate-200 dark:text-white/10">|</span>
              <div>
                <span
                  className={`text-2xl font-extrabold tabular-nums leading-none ${
                    metrics.incompleteCount > 0 ? 'text-[#0284c7] dark:text-[#38bdf8]' : 'text-emerald-500'
                  }`}
                >
                  {metrics.incompleteCount}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1">sans photo</span>
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0ea5e9] to-emerald-400 transition-all duration-500"
                style={{ width: `${metrics.photoReadyPct}%` }}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{metrics.withPhotosCount}/{metrics.totalCount} fiches complètes</span>
            <span className="font-semibold text-[#0284c7] dark:text-[#38bdf8]">Auditer →</span>
          </div>
        </div>
      </div>

      {/* 4. LAUNCH DOCK (Sculpted Obsidian & Cerulean — Clean Editorial) */}
      {metrics.draftCount > 0 ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0b0f18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] shadow-2xs">
          <div className="p-4 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#121826] border border-slate-200/80 dark:border-white/[0.08] text-[#0ea5e9] flex items-center justify-center shrink-0">
                <Layers size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                    Publication groupée
                  </span>
                  <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white">
                    {metrics.draftCount} {meta.shortLabel} en brouillon
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Masqués sur la boutique publique jusqu&apos;à leur mise en ligne.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center -space-x-2 mr-1">
                {draftProducts.slice(0, 5).map((dp) => (
                  <div
                    key={`draft-thumb-${dp.id}`}
                    title={dp.name}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#111726] border-2 border-slate-200 dark:border-[#1e293b] overflow-hidden relative flex items-center justify-center"
                  >
                    {dp.images?.[0] ? (
                      <Image src={dp.images[0]} alt={dp.name} fill className="object-cover" />
                    ) : (
                      <SectionIcon size={11} className="text-slate-400" />
                    )}
                  </div>
                ))}
                {draftProducts.length > 5 && (
                  <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#141c2c] border-2 border-slate-200 dark:border-[#1e293b] text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center">
                    +{draftProducts.length - 5}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPublicationFilter((prev) => (prev === 'DRAFT' ? 'ALL' : 'DRAFT'))}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  publicationFilter === 'DRAFT'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-[#111726] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/[0.09] hover:border-sky-400/40'
                }`}
              >
                <EyeOff size={13} />
                <span>{publicationFilter === 'DRAFT' ? 'Voir tout' : `Brouillons (${metrics.draftCount})`}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLaunchSelectedIds(new Set(draftProducts.map((d) => Number(d.id))));
                  setShowLaunchModal(true);
                }}
                disabled={isBulkWorking}
                className="h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Rocket size={13.5} />
                <span>Publier la sélection ({metrics.draftCount})</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl px-4 py-3 border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0b0f18] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-[#0ea5e9] flex items-center justify-center shrink-0">
              <Layers size={14} />
            </span>
            <span>
              <strong className="text-slate-900 dark:text-white">Publication groupée :</strong>{' '}
              préparez vos prochains {meta.shortLabel} en brouillon, puis publiez toute la collection ensemble.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setShowBulkImportModal(true)}
              className="h-8 px-3 rounded-xl bg-slate-100 dark:bg-[#121826] hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/[0.09] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload size={13} className="text-[#0ea5e9]" />
              <span>Importer CSV / Photos</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal(false)}
              className="h-8 px-3 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus size={13} strokeWidth={2.4} />
              <span>Nouveau brouillon</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. PRO FILTER TOOLBAR + TABLE / GALLERY SWITCHER */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] shadow-2xs space-y-3">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Rechercher un ${meta.shortLabel} par nom, marque ou SKU... (touche /)`}
              className="w-full pl-10 pr-8 py-2.5 bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Dropdown Filters + View Switcher */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {metrics.brandOptions.length > 0 && (
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="ALL">Toutes marques ({metrics.brandOptions.length})</option>
                {metrics.brandOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            )}

            <select
              value={familyFilter}
              onChange={(e) => setFamilyFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="ALL">Toutes familles ({metrics.families.length})</option>
              {metrics.families.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <div className="relative flex items-center">
              <ArrowUpDown size={12} className="absolute left-2.5 text-slate-400 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="pl-7 pr-3 py-2 bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="NAME_ASC">Nom (A → Z)</option>
                <option value="NEWEST">Plus récents</option>
                <option value="PRICE_ASC">Prix croissant</option>
                <option value="PRICE_DESC">Prix décroissant</option>
                <option value="STOCK_ASC">Stock critique</option>
              </select>
            </div>

            {/* Table vs Gallery Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#070b15] border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#0ea5e9] text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Vue Tableau Pro"
              >
                <LayoutList size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#0ea5e9] text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Vue Galerie Flacons"
              >
                <LayoutGrid size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Second Row: Stock & Visibility Pill Filters */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 sm:pb-0 sm:flex-wrap">
            {(
              [
                { id: 'ALL', label: `Tous (${metrics.totalCount})` },
                { id: 'IN_STOCK', label: `En stock (${metrics.inStockCount})` },
                { id: 'LOW_STOCK', label: `Stock bas (${metrics.lowStockCount})` },
                { id: 'OUT_OF_STOCK', label: `Ruptures (${metrics.outOfStockCount})` },
                { id: 'INCOMPLETE', label: `À compléter (${metrics.incompleteCount})` },
              ] as const
            ).map((pill) => {
              const active = stockFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStockFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                    active
                      ? pill.id === 'OUT_OF_STOCK'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : pill.id === 'LOW_STOCK' || pill.id === 'INCOMPLETE'
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-[#0ea5e9] text-white border-[#0ea5e9]'
                      : 'bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-sky-400/40'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 sm:pb-0">
            {(
              [
                { id: 'ALL', label: 'Visibilité : Tous' },
                { id: 'PUBLISHED', label: `En ligne (${metrics.publishedCount})` },
                { id: 'DRAFT', label: `Brouillons (${metrics.draftCount})` },
              ] as const
            ).map((pill) => {
              const active = publicationFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setPublicationFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                    active
                      ? pill.id === 'DRAFT'
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : pill.id === 'PUBLISHED'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-800 dark:bg-slate-700 text-white border-slate-700'
                      : 'bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-sky-400/40'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
            <span className="hidden sm:inline text-[11px] font-mono font-bold text-[#0ea5e9] pl-1 tabular-nums">
              {filteredProducts.length} affiché{filteredProducts.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* 6. MAIN CATALOG DISPLAY: TABLE VIEW OR GALLERY VIEW */}
      {isLoading ? (
        <div className="rounded-2xl p-16 text-center bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08]">
          <div className="w-11 h-11 rounded-2xl bg-sky-500/10 text-[#0ea5e9] flex items-center justify-center mx-auto mb-3 animate-spin">
            <RefreshCw size={18} />
          </div>
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Chargement de la collection {meta.shortLabel}...
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl p-14 text-center bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-400/20 text-[#0ea5e9] flex items-center justify-center mx-auto">
            <SectionIcon size={24} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Aucun produit {meta.shortLabel} dans cette vue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Glissez des photos en masse ou créez un nouveau brouillon en quelques secondes.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowBulkImportModal(true)}
              className="h-9 px-4 rounded-xl bg-white dark:bg-[#111726] hover:bg-sky-50 dark:hover:bg-[#172033] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-white/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload size={14} className="text-[#0ea5e9]" />
              <span>Importer (Photos / CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal(false)}
              className="h-9 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>Nouveau brouillon</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* ── CREATIVE VISUAL GALLERY GRID VIEW ── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((p) => {
            const idNum = Number(p.id);
            const imgSrc = p.images?.[0];
            const stockCount =
              p.stock !== undefined && p.stock !== null ? p.stock : p.inStock ? meta.defaultStock : 0;
            const isDraft = p.published === false;
            const isSelected = selectedIds.has(idNum);
            const hasPromo = typeof p.originalPrice === 'number' && p.originalPrice > p.price;
            const issues = getProductHealthIssues(p);

            return (
              <div
                key={`grid-${p.id}`}
                className={`rounded-2xl overflow-hidden border transition-all flex flex-col justify-between bg-white dark:bg-[#0b0f18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] ${
                  isSelected
                    ? 'border-[#0ea5e9] ring-2 ring-[#0ea5e9]/30'
                    : isDraft
                    ? 'border-indigo-400/25 hover:border-sky-400/40'
                    : 'border-slate-200/90 dark:border-white/[0.08] hover:border-sky-400/40'
                }`}
              >
                {/* Visual Flacon Showcase */}
                <div className="relative h-48 bg-slate-50/90 dark:bg-[#070a11] border-b border-slate-100 dark:border-white/[0.05] flex items-center justify-center p-4">
                  {/* Checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleSelect(idNum)}
                    className={`absolute top-3 left-3 z-10 w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#0ea5e9] border-[#0ea5e9] text-white'
                        : 'bg-white/90 dark:bg-[#0d1527]/90 border-slate-300 dark:border-white/20'
                    }`}
                  >
                    {isSelected && <Check size={12} strokeWidth={3} />}
                  </button>

                  {/* Visibility Pill */}
                  <button
                    type="button"
                    onClick={() => handleQuickUpdate(idNum, 'published', isDraft)}
                    className={`absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-[10px] font-extrabold border inline-flex items-center gap-1 cursor-pointer ${
                      isDraft
                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-400/35 backdrop-blur-sm'
                        : 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border-sky-400/35 backdrop-blur-sm'
                    }`}
                  >
                    {isDraft ? <EyeOff size={10} /> : <Eye size={10} />}
                    <span>{isDraft ? 'Brouillon' : 'En ligne'}</span>
                  </button>

                  {imgSrc ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxState({
                          images: p.images?.length ? p.images : [imgSrc],
                          initialIndex: 0,
                          productName: p.name,
                          brandLabel: p.brandLabel || p.brand || 'NAY',
                          subtitle: p.sku ? `SKU: ${p.sku}` : p.subcategoryLabel,
                          priceLabel: `${p.price} MAD`,
                        })
                      }
                      aria-label={`Agrandir la photo de ${p.name}`}
                      title="Cliquer pour agrandir la photo"
                      className="group/img absolute inset-0 w-full h-full cursor-zoom-in focus:outline-none"
                    >
                      <Image
                        src={imgSrc}
                        alt={p.name}
                        fill
                        sizes="320px"
                        className="object-contain p-4 transition-transform duration-300 group-hover/img:scale-105"
                      />
                      <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-7 h-7 rounded-lg bg-slate-900/75 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity shadow-sm backdrop-blur-sm">
                        <Maximize2 size={12} />
                      </span>
                    </button>
                  ) : (
                    <div className="text-slate-400 flex flex-col items-center gap-1.5">
                      <SectionIcon size={28} />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Sans photo</span>
                    </div>
                  )}

                  {hasPromo && p.originalPrice && (
                    <span className="absolute bottom-2.5 left-3 px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-extrabold tabular-nums">
                      -{Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)}%
                    </span>
                  )}

                  {issues.length > 0 && (
                    <span className="absolute bottom-2.5 right-3 px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 text-[9.5px] font-bold">
                      {issues[0]}
                    </span>
                  )}
                </div>

                {/* Details + Inline Stock Stepper */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0284c7] dark:text-[#38bdf8]">
                      <span className="truncate">{p.brandLabel || 'NAY'}</span>
                      <span className="font-mono text-slate-400">{p.sku || 'SANS-SKU'}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                      {p.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {p.subcategoryLabel || meta.defaultFamily}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                    <div>
                      <span className="font-mono text-base font-black tabular-nums">
                        {p.price} MAD
                      </span>
                      {hasPromo && (
                        <span className="text-[10.5px] font-mono text-rose-500 line-through ml-1.5">
                          {p.originalPrice}
                        </span>
                      )}
                    </div>

                    {/* Inline Stock Stepper */}
                    <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 p-0.5">
                      <button
                        type="button"
                        onClick={() => handleQuickUpdate(idNum, 'stock', Math.max(0, stockCount - 1))}
                        className="w-6 h-6 rounded-lg hover:bg-white dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                        title="-1 unité"
                      >
                        <Minus size={11} />
                      </button>
                      <span
                        className={`min-w-[26px] text-center font-mono text-xs font-extrabold tabular-nums ${
                          stockCount === 0
                            ? 'text-rose-500'
                            : stockCount <= 3
                            ? 'text-[#38bdf8]'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {stockCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickUpdate(idNum, 'stock', stockCount + 1)}
                        className="w-6 h-6 rounded-lg hover:bg-white dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                        title="+1 unité"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="flex-1 h-8 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit2 size={12} />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p)}
                      className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-sky-500/15 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 flex items-center justify-center cursor-pointer"
                      title="Dupliquer en brouillon"
                    >
                      <Copy size={12} />
                    </button>
                    {!isDraft && p.slug && (
                      <Link
                        href={`/fr/product/${p.slug}`}
                        target="_blank"
                        className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-sky-500/15 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 flex items-center justify-center"
                        title="Voir sur la boutique"
                      >
                        <ExternalLink size={12} />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(idNum)}
                      className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 flex items-center justify-center cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── PRO WORKSTATION TABLE VIEW (Sculpted Obsidian) ── */
        <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0b0f18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50/90 dark:bg-[#080b12] border-b border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-[0.12em] font-bold">
                <tr>
                  <th className="pl-5 pr-2 py-3.5 w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAllVisible}
                      aria-label="Tout sélectionner"
                      className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                        allVisibleSelected
                          ? 'bg-[#0ea5e9] border-[#0ea5e9] text-white'
                          : 'border-slate-300 dark:border-white/25 bg-white dark:bg-white/5'
                      }`}
                    >
                      {allVisibleSelected && <Check size={11} strokeWidth={3} />}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Produit &amp; SKU</th>
                  <th className="px-4 py-3.5">Maison</th>
                  <th className="px-4 py-3.5">Famille</th>
                  <th className="px-4 py-3.5">Tarif (MAD)</th>
                  <th className="px-4 py-3.5">Stock Atelier</th>
                  <th className="px-4 py-3.5">Visibilité</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {filteredProducts.map((p) => {
                  const idNum = Number(p.id);
                  const imgSrc = p.images?.[0];
                  const stockCount =
                    p.stock !== undefined && p.stock !== null ? p.stock : p.inStock ? meta.defaultStock : 0;
                  const isDraft = p.published === false;
                  const isSelected = selectedIds.has(idNum);
                  const hasPromo = typeof p.originalPrice === 'number' && p.originalPrice > p.price;
                  const issues = getProductHealthIssues(p);

                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors group border-l-2 ${
                        isSelected
                          ? 'bg-sky-500/[0.07] dark:bg-sky-500/[0.1] border-l-[#0ea5e9]'
                          : 'border-l-transparent hover:border-l-[#0ea5e9]/70 hover:bg-slate-50/80 dark:hover:bg-white/[0.025]'
                      }`}
                    >
                      <td className="pl-5 pr-2 py-3 align-middle">
                        <button
                          type="button"
                          onClick={() => toggleSelect(idNum)}
                          className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                            isSelected
                              ? 'bg-[#0ea5e9] border-[#0ea5e9] text-white'
                              : 'border-slate-300 dark:border-white/25 bg-white dark:bg-white/5'
                          }`}
                        >
                          {isSelected && <Check size={11} strokeWidth={3} />}
                        </button>
                      </td>

                      {/* Product + SKU + Health */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {imgSrc ? (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  images: p.images?.length ? p.images : [imgSrc],
                                  initialIndex: 0,
                                  productName: p.name,
                                  brandLabel: p.brandLabel || p.brand || 'NAY',
                                  subtitle: p.sku ? `SKU: ${p.sku}` : p.subcategoryLabel,
                                  priceLabel: `${p.price} MAD`,
                                })
                              }
                              title="Cliquer pour voir la photo en grand"
                              aria-label={`Agrandir la photo de ${p.name}`}
                              className="group/thumb w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#070a11] overflow-hidden relative border border-slate-200/80 dark:border-white/[0.09] hover:border-[#0ea5e9] shrink-0 flex items-center justify-center cursor-zoom-in transition-all hover:scale-105"
                            >
                              <Image src={imgSrc} alt={p.name} fill className="object-cover" />
                              <span className="absolute inset-0 bg-slate-950/45 text-white flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity z-10">
                                <Maximize2 size={13} />
                              </span>
                              {p.images && p.images.length > 0 && (
                                <span
                                  title={`${p.images.length} photo(s)`}
                                  className="absolute bottom-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded bg-slate-950/80 text-white text-[9px] font-mono font-bold flex items-center justify-center leading-none"
                                >
                                  {p.images.length}
                                </span>
                              )}
                            </button>
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#070a11] overflow-hidden relative border border-slate-200/80 dark:border-white/[0.09] shrink-0 flex items-center justify-center">
                              <SectionIcon size={15} className="text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 sm:pb-0">
                              <span className="font-bold text-[13px] text-slate-900 dark:text-white truncate max-w-[230px] xl:max-w-[280px] group-hover:text-[#0ea5e9] transition-colors">
                                {p.name}
                              </span>
                              {issues.length > 0 && (
                                <span
                                  title={`À compléter : ${issues.join(', ')}`}
                                  className="px-1.5 py-0.5 rounded bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/20 text-[9.5px] font-bold shrink-0"
                                >
                                  {issues[0]}
                                </span>
                              )}
                            </div>
                            <input
                              key={`${p.id}-sku-${p.sku || ''}`}
                              type="text"
                              placeholder="SKU..."
                              defaultValue={p.sku || ''}
                              onBlur={(e) => {
                                if (e.target.value !== (p.sku || '')) {
                                  handleQuickUpdate(idNum, 'sku', e.target.value);
                                }
                              }}
                              className="text-[10.5px] font-mono text-slate-400 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-[#0ea5e9] focus:outline-none w-28 mt-0.5"
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#0284c7] dark:text-[#38bdf8]">
                          {p.brandLabel || 'NAY'}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {p.subcategoryLabel || meta.defaultFamily}
                        </span>
                      </td>

                      {/* Inline Editable Price */}
                      <td className="px-4 py-3 font-mono">
                        <div className="flex items-center gap-1">
                          <input
                            key={`${p.id}-price-${p.price}`}
                            type="number"
                            defaultValue={p.price}
                            onBlur={(e) => {
                              const v = Number(e.target.value);
                              if (v !== p.price && v >= 0) {
                                handleQuickUpdate(idNum, 'price', v);
                              }
                            }}
                            className="w-16 bg-transparent border border-transparent rounded-md px-1 py-0.5 hover:border-slate-300 dark:hover:border-white/15 focus:border-[#0ea5e9] focus:bg-slate-50 dark:focus:bg-[#070b15] focus:outline-none text-right font-extrabold tabular-nums text-slate-900 dark:text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <span className="text-[11px] text-slate-400 font-sans">MAD</span>
                        </div>
                        {hasPromo && (
                          <div className="text-[10px] text-rose-500 line-through pl-3 tabular-nums">
                            {p.originalPrice} MAD
                          </div>
                        )}
                      </td>

                      {/* Inline Stock Stepper */}
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 dark:bg-[#070b15] border border-slate-200 dark:border-white/10 p-0.5">
                          <button
                            type="button"
                            onClick={() => handleQuickUpdate(idNum, 'stock', Math.max(0, stockCount - 1))}
                            className="w-6 h-6 rounded-lg hover:bg-white dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                            title="Retirer 1"
                          >
                            <Minus size={11} />
                          </button>
                          <input
                            key={`${p.id}-stock-${stockCount}`}
                            type="number"
                            min={0}
                            defaultValue={stockCount}
                            onBlur={(e) => {
                              const nextVal = Math.max(0, parseInt(e.target.value, 10) || 0);
                              if (nextVal !== stockCount) {
                                handleQuickUpdate(idNum, 'stock', nextVal);
                              }
                            }}
                            className={`w-9 text-center bg-transparent font-mono text-xs font-extrabold focus:outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                              stockCount === 0
                                ? 'text-rose-500'
                                : stockCount <= 3
                                ? 'text-[#38bdf8]'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => handleQuickUpdate(idNum, 'stock', stockCount + 1)}
                            className="w-6 h-6 rounded-lg hover:bg-white dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                            title="Ajouter 1"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </td>

                      {/* 1-Click Publish / Draft Badge */}
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(idNum, 'published', isDraft)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                            isDraft
                              ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-400/30 hover:bg-indigo-500/20'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                          }`}
                        >
                          {isDraft ? <EyeOff size={11} /> : <Eye size={11} />}
                          <span>{isDraft ? 'Brouillon · Masqué' : 'En ligne'}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isDraft && p.slug && (
                            <Link
                              href={`/fr/product/${p.slug}`}
                              target="_blank"
                              className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-300 hover:text-[#0ea5e9] hover:bg-sky-500/10 border border-slate-200/80 dark:border-white/10 transition-colors"
                              title="Voir la fiche en direct sur la boutique"
                            >
                              <ExternalLink size={13} />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-300 hover:text-[#0ea5e9] hover:bg-sky-500/10 border border-slate-200/80 dark:border-white/10 transition-colors cursor-pointer"
                            title="Dupliquer en brouillon"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="px-2.5 h-8 flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:text-[#0ea5e9] hover:bg-sky-500/10 border border-slate-200/80 dark:border-white/10 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <Edit2 size={12} />
                            <span>Modifier</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(idNum)}
                            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 border border-slate-200/80 dark:border-white/10 transition-colors cursor-pointer"
                            title="Supprimer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. FLOATING WORKSTATION BATCH COMMAND BAR (Portaled to document.body -> Always pinned to viewport!) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedArray.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.96 }}
                className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[115] w-[calc(100%-24px)] max-w-3xl"
              >
            {/* Inline Popover for Bulk Price / Promo */}
            {activeBatchPopover === 'price' && (
              <div className="mb-2.5 p-4 rounded-2xl bg-[#0a1222]/98 text-white border border-sky-400/35 shadow-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold flex items-center gap-1.5 text-[#38bdf8]">
                    <Tag size={13} />
                    <span>Modifier tarifs sur {selectedArray.length} produit(s)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveBatchPopover(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkPriceMode('exact')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      bulkPriceMode === 'exact' ? 'bg-[#0ea5e9] text-white' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    Prix fixe (MAD)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkPriceMode('discount')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      bulkPriceMode === 'discount' ? 'bg-[#0ea5e9] text-white' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    <Percent size={12} />
                    <span>Appliquer remise %</span>
                  </button>

                  {bulkPriceMode === 'exact' ? (
                    <input
                      type="number"
                      min={0}
                      value={bulkPriceInput}
                      onChange={(e) => setBulkPriceInput(e.target.value)}
                      className="w-28 px-3 py-1.5 rounded-lg bg-[#060a13] border border-sky-400/30 font-mono font-bold text-xs text-white"
                      placeholder="Ex: 299"
                    />
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={80}
                        value={bulkDiscountInput}
                        onChange={(e) => setBulkDiscountInput(e.target.value)}
                        className="w-20 px-3 py-1.5 rounded-lg bg-[#060a13] border border-sky-400/30 font-mono font-bold text-xs text-white"
                        placeholder="15"
                      />
                      <span className="text-xs text-slate-300">% (prix barré auto)</span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isBulkWorking}
                    onClick={() =>
                      bulkPriceMode === 'exact'
                        ? runBulkAction({
                            ids: selectedArray,
                            action: 'set_price',
                            price: Number(bulkPriceInput) || 0,
                          })
                        : runBulkAction({
                            ids: selectedArray,
                            action: 'apply_discount',
                            percent: Number(bulkDiscountInput) || 10,
                          })
                    }
                    className="ml-auto px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    Appliquer
                  </button>
                </div>
              </div>
            )}

            {/* Inline Popover for Bulk Stock */}
            {activeBatchPopover === 'stock' && (
              <div className="mb-2.5 p-4 rounded-2xl bg-[#0a1222]/98 text-white border border-sky-400/35 shadow-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold flex items-center gap-1.5 text-[#38bdf8]">
                    <Archive size={13} />
                    <span>Ajuster stock sur {selectedArray.length} produit(s)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveBatchPopover(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBulkWorking}
                    onClick={() => runBulkAction({ ids: selectedArray, action: 'adjust_stock', delta: 5 })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold cursor-pointer"
                  >
                    +5 unités
                  </button>
                  <button
                    type="button"
                    disabled={isBulkWorking}
                    onClick={() => runBulkAction({ ids: selectedArray, action: 'adjust_stock', delta: 10 })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold cursor-pointer"
                  >
                    +10 unités
                  </button>
                  <button
                    type="button"
                    disabled={isBulkWorking}
                    onClick={() => runBulkAction({ ids: selectedArray, action: 'set_stock', stock: 0 })}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold cursor-pointer"
                  >
                    Rupture (0)
                  </button>
                  <div className="inline-flex items-center gap-1.5 ml-auto">
                    <input
                      type="number"
                      min={0}
                      value={bulkStockInput}
                      onChange={(e) => setBulkStockInput(e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-[#060a13] border border-sky-400/30 font-mono font-bold text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={isBulkWorking}
                      onClick={() =>
                        runBulkAction({
                          ids: selectedArray,
                          action: 'set_stock',
                          stock: Number(bulkStockInput) || 0,
                        })
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-[#0ea5e9] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Fixer stock
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Main Batch Dock */}
            <div className="bg-[#0b0f18]/96 text-white border border-white/[0.12] backdrop-blur-xl rounded-2xl px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.75)] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="w-6 h-6 rounded-lg bg-[#0ea5e9] text-white flex items-center justify-center font-mono text-[11px]">
                  {selectedArray.length}
                </span>
                <span>sélectionné{selectedArray.length > 1 ? 's' : ''}</span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {selectedDraftCount > 0 && (
                  <button
                    type="button"
                    disabled={isBulkWorking}
                    onClick={() => runBulkAction({ ids: selectedArray, action: 'publish' })}
                    className="h-8 px-3 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Rocket size={12} />
                    <span>Publier ({selectedArray.length})</span>
                  </button>
                )}

                {selectedPublishedCount > 0 && (
                  <button
                    type="button"
                    disabled={isBulkWorking}
                    onClick={() => runBulkAction({ ids: selectedArray, action: 'unpublish' })}
                    className="h-8 px-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <EyeOff size={12} />
                    <span>Brouillon</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveBatchPopover((p) => (p === 'price' ? null : 'price'))}
                  className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                    activeBatchPopover === 'price'
                      ? 'bg-sky-500 text-white border-sky-400'
                      : 'bg-white/10 hover:bg-white/15 text-slate-200 border-white/10'
                  }`}
                >
                  <Tag size={12} />
                  <span>Prix / Promo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveBatchPopover((p) => (p === 'stock' ? null : 'stock'))}
                  className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                    activeBatchPopover === 'stock'
                      ? 'bg-sky-500 text-white border-sky-400'
                      : 'bg-white/10 hover:bg-white/15 text-slate-200 border-white/10'
                  }`}
                >
                  <Archive size={12} />
                  <span>Stock</span>
                </button>

                <button
                  type="button"
                  disabled={isBulkWorking}
                  onClick={() => runBulkAction({ ids: selectedArray, action: 'delete' })}
                  className="h-8 px-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/30 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="Supprimer la sélection"
                >
                  <Trash2 size={12} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds(new Set());
                    setActiveBatchPopover(null);
                  }}
                  className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Effacer
                </button>
              </div>
            </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* 8. COLLECTION DROP LAUNCH MODAL (Portaled to document.body -> Always centered in live viewport!) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showLaunchModal && (
              <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isBulkWorking && setShowLaunchModal(false)}
              className="fixed inset-0 bg-[#030712]/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative z-10 w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-white dark:bg-[#0b0f18] border border-slate-200 dark:border-white/[0.1] shadow-[0_32px_90px_rgba(0,0,0,0.8)] overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0e131f] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-[#111827] border border-sky-200/80 dark:border-white/[0.09] text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center">
                    <Rocket size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Lancer la Collection · {meta.shortLabel}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Vérifiez vos brouillons puis publiez-les simultanément sur la boutique.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLaunchModal(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-2 flex-1">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 pb-1">
                  <span>
                    {launchSelectedIds.size} / {draftProducts.length} sélectionné(s)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLaunchSelectedIds(
                        launchSelectedIds.size === draftProducts.length
                          ? new Set()
                          : new Set(draftProducts.map((d) => Number(d.id)))
                      )
                    }
                    className="text-[#0ea5e9] hover:underline cursor-pointer normal-case"
                  >
                    {launchSelectedIds.size === draftProducts.length ? 'Tout décocher' : 'Tout cocher'}
                  </button>
                </div>

                {draftProducts.map((item) => {
                  const idNum = Number(item.id);
                  const checked = launchSelectedIds.has(idNum);
                  const issues = getProductHealthIssues(item);

                  return (
                    <button
                      key={`launch-${item.id}`}
                      type="button"
                      onClick={() =>
                        setLaunchSelectedIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(idNum)) next.delete(idNum);
                          else next.add(idNum);
                          return next;
                        })
                      }
                      className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                        checked
                          ? 'bg-sky-500/[0.07] border-sky-400/40'
                          : 'bg-slate-50/70 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/10 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#0ea5e9] border-[#0ea5e9] text-white'
                              : 'border-slate-300 dark:border-white/25'
                          }`}
                        >
                          {checked && <Check size={12} strokeWidth={3} />}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 relative overflow-hidden shrink-0 flex items-center justify-center">
                          {item.images?.[0] ? (
                            <Image src={item.images[0]} alt={item.name} fill className="object-cover" />
                          ) : (
                            <SectionIcon size={14} className="text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-[13px] truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span>{item.brandLabel || 'NAY'}</span>
                            <span>·</span>
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                              {item.price} MAD
                            </span>
                            <span>·</span>
                            <span>Stock {item.stock ?? meta.defaultStock}</span>
                          </div>
                        </div>
                      </div>

                      {issues.length === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                          <Check size={10} strokeWidth={3} />
                          Prêt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/25 shrink-0">
                          <AlertTriangle size={10} />
                          {issues[0]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="px-6 py-4 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#080d1a] flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-slate-500">
                  Publication instantanée + rafraîchissement du catalogue public.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLaunchModal(false)}
                    disabled={isBulkWorking}
                    className="h-9 px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={isBulkWorking || launchSelectedIds.size === 0}
                    onClick={() =>
                      runBulkAction({ ids: Array.from(launchSelectedIds), action: 'publish' })
                    }
                    className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <Rocket size={13} />
                    <span>
                      {isBulkWorking
                        ? 'Publication...'
                        : `Publier ${launchSelectedIds.size} produit${launchSelectedIds.size > 1 ? 's' : ''}`}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* 9. SLIDE-OVER ADD / EDIT DRAWER */}
      <CatalogSlideOverDrawer
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingProduct
            ? `Modifier · ${meta.shortLabel}`
            : `Nouveau produit · ${meta.shortLabel}`
        }
        subtitle={
          formData.published === false
            ? 'Mode Brouillon : masqué sur la boutique jusqu’à votre publication.'
            : 'Mode En Ligne : visible et achetable sur la boutique publique.'
        }
        secondarySaveLabel="Enregistrer brouillon"
        onSecondarySave={(e) => saveProduct(e, false)}
        tertiarySaveLabel={!editingProduct ? 'Brouillon & Suivant' : undefined}
        onTertiarySave={!editingProduct ? (e) => saveProduct(e, false, true) : undefined}
        saveLabel={editingProduct ? 'Enregistrer & Publier' : 'Créer & Publier'}
        onSave={(e) => saveProduct(e, true)}
        icon={<SectionIcon size={18} />}
      >
        <form onSubmit={(e) => saveProduct(e)} className="max-w-3xl mx-auto space-y-6">
          {/* Visibilité Boutique */}
          <div className={CATALOG_SECTION_CARD_CLASS}>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                Visibilité sur la Boutique
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                  formData.published === false
                    ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border-indigo-400/30'
                    : 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/30'
                }`}
              >
                {formData.published === false ? (
                  <>
                    <EyeOff size={11} />
                    <span>Brouillon · Masqué</span>
                  </>
                ) : (
                  <>
                    <Eye size={11} />
                    <span>Publié · En ligne</span>
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, published: false })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  formData.published === false
                    ? 'bg-indigo-500/[0.1] border-indigo-500/50 ring-1 ring-indigo-500/30'
                    : 'bg-slate-50/70 dark:bg-[#0c101b] border-slate-200/80 dark:border-white/10 hover:border-indigo-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-600 dark:text-indigo-300">
                    <EyeOff size={14} />
                    <span>Brouillon (Masqué)</span>
                  </span>
                  {formData.published === false && (
                    <span className="w-4 h-4 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Invisible pour les clients. Idéal pour préparer un lot et publier en même temps.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, published: true })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  formData.published !== false
                    ? 'bg-sky-500/[0.1] border-[#0ea5e9] ring-1 ring-sky-500/30'
                    : 'bg-slate-50/70 dark:bg-[#0c101b] border-slate-200/80 dark:border-white/10 hover:border-sky-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8]">
                    <Eye size={14} />
                    <span>Publié en direct</span>
                  </span>
                  {formData.published !== false && (
                    <span className="w-4 h-4 rounded-full bg-[#0ea5e9] text-white flex items-center justify-center">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Visible et commandable immédiatement par vos clients sur la boutique publique.
                </p>
              </button>
            </div>
          </div>

          {/* Informations Générales */}
          <div className={CATALOG_SECTION_CARD_CLASS}>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3 uppercase tracking-wider">
              Informations Générales
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Nom du parfum
                </label>
                <input
                  required
                  type="text"
                  className={CATALOG_INPUT_CLASS}
                  value={formData.name || ''}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setFormData((prev: any) => ({
                      ...prev,
                      name: nextName,
                      slug:
                        !editingProduct && !slugTouched
                          ? slugifyForSection(nextName, meta.slugSuffix)
                          : prev.slug,
                    }));
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Slug (URL)
                </label>
                <input
                  required
                  type="text"
                  className={CATALOG_INPUT_CLASS}
                  value={formData.slug || ''}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setFormData({ ...formData, slug: e.target.value });
                  }}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  SKU / Numéro de Série
                </label>
                <input
                  type="text"
                  className={`${CATALOG_INPUT_CLASS} font-mono`}
                  value={formData.sku || ''}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="Ex: NAY-001"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Tagline (Accroche)
                </label>
                <input
                  type="text"
                  className={CATALOG_INPUT_CLASS}
                  value={formData.tagline || ''}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  placeholder="Ex: Le sillage des légendes."
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Marque
                </label>
                <select
                  className={CATALOG_INPUT_CLASS}
                  value={formData.brand || ''}
                  onChange={(e) => {
                    const selectedBrand = brands.find((b) => b.slug === e.target.value);
                    setFormData({
                      ...formData,
                      brand: e.target.value,
                      brandLabel: selectedBrand ? selectedBrand.label || selectedBrand.name : '',
                    });
                  }}
                >
                  <option value="">Sélectionnez une marque</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Genre
                </label>
                <select
                  className={CATALOG_INPUT_CLASS}
                  value={formData.gender || 'unisex'}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                >
                  <option value="women">Femme</option>
                  <option value="men">Homme</option>
                  <option value="unisex">Unisex</option>
                </select>
              </div>
            </div>
          </div>

          {/* Marketing & Pyramide Olfactive */}
          <div className={CATALOG_SECTION_CARD_CLASS}>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3 uppercase tracking-wider">
              Marketing &amp; Pyramide Olfactive
            </h3>
            <div className="space-y-5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Famille olfactive
                </label>
                <select
                  className={`${CATALOG_INPUT_CLASS} font-medium cursor-pointer`}
                  value={formData.subcategoryLabel || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, subcategoryLabel: e.target.value })
                  }
                >
                  {formData.subcategoryLabel &&
                    isRealOlfactiveFamily(formData.subcategoryLabel) &&
                    !ALL_OLFACTIVE_OPTIONS.includes(formData.subcategoryLabel) &&
                    !(
                      section === 'coffrets' &&
                      ['Coffrets Cadeaux', 'Coffrets Découverte', 'Éditions Limitées'].includes(
                        formData.subcategoryLabel
                      )
                    ) && (
                      <optgroup label="Famille actuelle du parfum">
                        <option value={formData.subcategoryLabel}>
                          {formData.subcategoryLabel}
                        </option>
                      </optgroup>
                    )}
                  {section === 'coffrets' && (
                    <optgroup label="Types de Coffrets">
                      <option value="Coffrets Cadeaux">Coffrets Cadeaux</option>
                      <option value="Coffrets Découverte">Coffrets Découverte</option>
                      <option value="Éditions Limitées">Éditions Limitées</option>
                    </optgroup>
                  )}
                  {OLFACTIVE_FAMILIES.map((group) => (
                    <optgroup key={group.group} label={group.group}>
                      {group.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/10">
                <SeasonSelector
                  value={formData.perfectSeason || ''}
                  onChange={(val) => setFormData({ ...formData, perfectSeason: val })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-[#0c101b] rounded-xl border border-slate-200/80 dark:border-white/10">
                {(['top', 'heart', 'base'] as const).map((tier) => (
                  <div key={tier}>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">
                      {tier === 'top' ? 'Tête' : tier === 'heart' ? 'Cœur' : 'Fond'}
                    </label>
                    <textarea
                      className="w-full bg-white dark:bg-[#131826] border border-slate-200 dark:border-white/10 rounded-lg p-2 text-xs min-h-[68px] focus:outline-none focus:border-[#0ea5e9]"
                      placeholder="Séparées par virgules..."
                      value={(formData.notes?.[tier] || []).join(', ')}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          notes: {
                            ...formData.notes,
                            [tier]: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Description Complète
                </label>
                <textarea
                  className={`${CATALOG_INPUT_CLASS} leading-relaxed min-h-[120px] p-3`}
                  value={formData.longDescription || ''}
                  onChange={(e) => setFormData({ ...formData, longDescription: e.target.value })}
                  placeholder="Rédigez l'histoire et les émotions de ce parfum..."
                />
              </div>
            </div>
          </div>

          {/* Prix & Stock */}
          <div className={CATALOG_SECTION_CARD_CLASS}>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3 uppercase tracking-wider">
              Prix &amp; Stock
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Prix de Vente (MAD)
                </label>
                <input
                  required
                  type="number"
                  className={`${CATALOG_INPUT_CLASS} font-bold font-mono`}
                  value={formData.price || 0}
                  onChange={(e) => {
                    const newPrice = Number(e.target.value);
                    const newSizes = formData.sizes ? [...formData.sizes] : [];
                    if (newSizes.length > 0) newSizes[0].price = newPrice;
                    setFormData({ ...formData, price: newPrice, sizes: newSizes });
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Ancien Prix (Barré)
                </label>
                <input
                  type="number"
                  className={`${CATALOG_INPUT_CLASS} text-rose-500 font-bold font-mono`}
                  value={formData.originalPrice || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      originalPrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="Optionnel"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1.5">
                  Stock (Unités)
                </label>
                <input
                  type="number"
                  min={0}
                  className={`${CATALOG_INPUT_CLASS} font-bold font-mono`}
                  value={formData.stock !== undefined ? formData.stock : meta.defaultStock}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setFormData({ ...formData, stock: val, inStock: val > 0 });
                  }}
                />
              </div>
            </div>

            {section !== 'coffrets' && (
              <div className="pt-2">
                <CatalogSectionsCard
                  currentProductId={editingProduct ? Number(editingProduct.id) : undefined}
                  currentProductName={formData.name || ''}
                  currentBrand={formData.brand || ''}
                  currentSection={
                    section === 'tester'
                      ? 'tester'
                      : section === 'original'
                      ? 'original'
                      : 'master-copier'
                  }
                  currentPrice={formData.price || 0}
                  currentStock={formData.stock !== undefined ? formData.stock : meta.defaultStock}
                  pendingSections={pendingSections}
                  setPendingSections={setPendingSections}
                  onSiblingCreated={fetchCatalog}
                />
              </div>
            )}

            {/* Sizes */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-4">
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold uppercase tracking-wider">
                  Tailles &amp; Déclinaisons
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev: any) => ({
                      ...prev,
                      sizes: [...(prev.sizes || []), { label: '', price: prev.price || 0 }],
                    }))
                  }
                  className="text-[#0284c7] dark:text-[#38bdf8] text-xs font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} /> Nouvelle taille
                </button>
              </div>
              <div className="space-y-2">
                {formData.sizes?.map((size: any, idx: number) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Ex: 50ml, 100ml"
                      className="flex-1 bg-slate-50 dark:bg-[#0c101b] border border-slate-200 dark:border-white/10 rounded-lg p-2 text-xs"
                      value={size.label}
                      onChange={(e) => {
                        const next = [...formData.sizes];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setFormData({ ...formData, sizes: next });
                      }}
                    />
                    <input
                      type="number"
                      placeholder="Prix"
                      className="flex-1 bg-slate-50 dark:bg-[#0c101b] border border-slate-200 dark:border-white/10 rounded-lg p-2 text-xs font-mono"
                      value={size.price}
                      onChange={(e) => {
                        const next = [...formData.sizes];
                        next[idx] = { ...next[idx], price: Number(e.target.value) };
                        setFormData({ ...formData, sizes: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          sizes: formData.sizes.filter((_: any, i: number) => i !== idx),
                        })
                      }
                      className="text-rose-500 p-2 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Médias */}
          <div className={CATALOG_SECTION_CARD_CLASS}>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3 uppercase tracking-wider">
              Médias &amp; Images
            </h3>
            <div className="flex gap-3 flex-wrap">
              {formData.images?.map((img: string, idx: number) => (
                <div
                  key={idx}
                  className="relative w-20 h-20 border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden group bg-white dark:bg-[#0c101b]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState({
                        images: formData.images || [img],
                        initialIndex: idx,
                        productName: formData.name || 'Aperçu Produit',
                        brandLabel: formData.brandLabel || formData.brand,
                        priceLabel: formData.price ? `${formData.price} MAD` : undefined,
                      })
                    }
                    title="Cliquer pour agrandir"
                    aria-label={`Agrandir la photo ${idx + 1}`}
                    className="relative w-full h-full cursor-zoom-in block"
                  >
                    <Image src={img} alt="Preview" fill className="object-contain p-1" />
                    <span className="absolute inset-0 bg-slate-950/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 size={14} />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFormData((prev: any) => ({
                        ...prev,
                        images: prev.images.filter((_: any, i: number) => i !== idx),
                      }));
                    }}
                    title="Supprimer cette photo"
                    aria-label={`Supprimer la photo ${idx + 1}`}
                    className="absolute top-1 right-1 z-10 w-5 h-5 rounded-md bg-rose-600/90 hover:bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
              <label className="w-20 h-20 border-2 border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0c101b] rounded-xl flex items-center justify-center text-slate-400 hover:text-[#0ea5e9] hover:border-[#0ea5e9] cursor-pointer transition-colors">
                {isUploading ? (
                  <div className="w-5 h-5 border-2 border-slate-300 border-t-[#0ea5e9] rounded-full animate-spin" />
                ) : (
                  <Upload size={20} />
                )}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isUploading}
                />
              </label>
            </div>
          </div>
          <div className="h-6" />
        </form>
      </CatalogSlideOverDrawer>

      {/* 10. UNIVERSAL BULK IMPORT STUDIO */}
      <CatalogBulkImportModal
        isOpen={showBulkImportModal}
        onClose={() => setShowBulkImportModal(false)}
        sectionType={section}
        sectionTitle={meta.shortLabel}
        brands={brands}
        onBrandCreated={(newBrand) => {
          setBrands((prev) =>
            prev.some((b) => b.slug === newBrand.slug) ? prev : [newBrand, ...prev]
          );
          showToast(`Nouvelle marque « ${newBrand.name} » créée et liée automatiquement !`, 'emerald');
        }}
        onImported={(count, published) => {
          fetchCatalog();
          showToast(
            published
              ? `${count} ${meta.shortLabel} créé${count > 1 ? 's' : ''} et publié${count > 1 ? 's' : ''} en ligne !`
              : `${count} brouillon${count > 1 ? 's' : ''} ${meta.shortLabel} créé${count > 1 ? 's' : ''} · Prêt${count > 1 ? 's' : ''} dans la Salle de Lancement !`,
            published ? 'emerald' : 'indigo'
          );
        }}
      />

      {/* 11. AI VISUAL PHOTO DISPATCHER STUDIO (EXISTING CATALOG PRODUCTS) */}
      <AiPhotoDispatcherModal
        isOpen={showPhotoDispatcherModal}
        onClose={() => setShowPhotoDispatcherModal(false)}
        sectionTitle={meta.shortLabel}
        sectionType={section}
        products={products}
        onApplied={(updatedCount) => {
          fetchCatalog();
          showToast(
            `${updatedCount} produit${updatedCount > 1 ? 's' : ''} mis à jour avec leurs visuels.`,
            'emerald'
          );
        }}
      />
      {/* 12. FULLSCREEN PRODUCT IMAGE LIGHTBOX */}
      {lightboxState && (
        <ProductImageLightbox
          isOpen={!!lightboxState}
          onClose={() => setLightboxState(null)}
          images={lightboxState.images}
          initialIndex={lightboxState.initialIndex}
          productName={lightboxState.productName}
          brandLabel={lightboxState.brandLabel}
          subtitle={lightboxState.subtitle}
          priceLabel={lightboxState.priceLabel}
        />
      )}
    </div>
  );
}
