'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react';
import { formatMAD, isProductInStock, type Product } from '@/lib/products';
import { useCart } from '@/context/CartContext';
import { discountOf } from './NoelPieces';
import SoldBar from './SoldBar';

/*
 * The drop of the day, laid out for computers (lg and up): the best deal of the day as a large
 * feature, the other perfumes as wide rows beside it. Phones keep the product-card grid.
 */

const COPY = {
  fr: { pick: 'Le coup de cœur du jour', add: 'Ajouter au panier', addShort: 'Ajouter', added: 'Ajouté', view: 'Voir le parfum', save: 'Économisez', out: 'Épuisé', fetes: 'Prix des Fêtes' },
  en: { pick: 'Pick of the day', add: 'Add to bag', addShort: 'Add', added: 'Added', view: 'View the perfume', save: 'Save', out: 'Sold out', fetes: 'Fêtes price' },
  ar: { pick: 'اختيار اليوم', add: 'أضف إلى السلة', addShort: 'أضف', added: 'تمت الإضافة', view: 'شاهد العطر', save: 'وفّر', out: 'نفدت الكمية', fetes: 'سعر الأعياد' },
} as const;
type Copy = (typeof COPY)[keyof typeof COPY];

function defaultSize(p: Product): string | undefined {
  const sizes: unknown = p.sizes;
  if (Array.isArray(sizes) && sizes.length) return (sizes[0] as { label?: string }).label;
  if (typeof sizes === 'string') {
    try {
      const parsed = JSON.parse(sizes);
      if (Array.isArray(parsed) && parsed.length) return parsed[0].label;
    } catch {}
  }
  return undefined;
}

function useAdd(p: Product) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const inStock = isProductInStock(p);
  const add = () => {
    if (!inStock) return;
    addToCart(p, 1, defaultSize(p));
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };
  return { add, added, inStock };
}

function Feature({ p, locale, t }: { p: Product; locale: string; t: Copy }) {
  const { add, added, inStock } = useAdd(p);
  const pct = discountOf(p);
  const saved = p.originalPrice && p.originalPrice > p.price ? p.originalPrice - p.price : 0;
  const href = `/${locale}/product/${p.slug}`;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-[#EFE7E1] bg-white shadow-[0_30px_60px_-42px_rgba(181,18,47,0.6)]">
      <Link href={href} className="noel-deal-stage relative block flex-1 min-h-[300px] overflow-hidden bg-[radial-gradient(70%_60%_at_50%_45%,#ffffff_0%,#eef4fa_70%,#e3edf7_100%)]">
        {p.images?.[0] && (
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            sizes="(min-width: 1024px) 460px, 90vw"
            className="object-contain p-[12%] mix-blend-multiply transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
          />
        )}
        <span className="absolute start-5 top-5 rounded-full bg-[#111827] px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-white">
          {t.pick}
        </span>
        {pct > 0 && (
          <span className="absolute end-5 top-5 rounded-[14px] bg-[#b5122f] px-3.5 py-2 text-center text-white shadow-[0_14px_28px_-14px_rgba(181,18,47,0.9)]">
            <span className="block text-[26px] font-extrabold leading-none tracking-[-0.03em] tabular-nums" dir="ltr">−{pct}%</span>
            <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-white/80">{t.fetes}</span>
          </span>
        )}
      </Link>
      <div className="p-6 pt-5">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#0284c7]">{p.brandLabel}</p>
        <Link href={href} className="mt-1.5 block">
          <h3 className="line-clamp-2 text-[22px] font-extrabold uppercase leading-[1.08] tracking-[-0.02em] text-[#111827]">{p.name}</h3>
        </Link>
        <div className="mt-4 flex items-end justify-between gap-4">
          <div className="leading-none" dir="ltr">
            <span className="text-[34px] font-extrabold tracking-[-0.03em] text-[#b5122f] tabular-nums">{formatMAD(p.price)}</span>
            {saved > 0 && p.originalPrice && (
              <span className="ms-2.5 text-[15px] font-semibold text-slate-400 line-through tabular-nums">{formatMAD(p.originalPrice)}</span>
            )}
          </div>
          {saved > 0 && (
            <span className="shrink-0 rounded-full bg-[#fdecef] px-3 py-1.5 text-[11.5px] font-extrabold text-[#b5122f]">
              {t.save} <span dir="ltr">{formatMAD(saved)}</span>
            </span>
          )}
        </div>
        <SoldBar productId={p.id} size="md" className="mt-4" />
        <div className="mt-5 grid grid-cols-[1.618fr_1fr] gap-2.5">
          <button
            type="button"
            onClick={add}
            disabled={!inStock}
            className={`inline-flex h-12 items-center justify-center gap-2 rounded-full text-[12px] font-extrabold uppercase tracking-[0.1em] text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              added ? 'bg-emerald-600' : 'bg-[#b5122f] hover:bg-[#930e26]'
            }`}
          >
            {added ? <Check size={16} strokeWidth={2.6} /> : <ShoppingBag size={16} strokeWidth={2.2} />}
            {!inStock ? t.out : added ? t.added : t.add}
          </button>
          <Link
            href={href}
            className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border-2 border-[#111827] text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[#111827] transition-colors hover:bg-[#111827] hover:text-white"
          >
            {t.view}
            <ArrowRight size={15} className="rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Row({ p, locale, t }: { p: Product; locale: string; t: Copy }) {
  const { add, added, inStock } = useAdd(p);
  const pct = discountOf(p);
  const href = `/${locale}/product/${p.slug}`;
  return (
    <article className="group relative flex items-stretch gap-4 rounded-[20px] border border-[#EFE7E1] bg-white p-3 pe-4 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-34px_rgba(181,18,47,0.7)]">
      <Link
        href={href}
        className="relative w-[112px] shrink-0 overflow-hidden rounded-[14px] bg-[radial-gradient(70%_60%_at_50%_45%,#ffffff_0%,#eef4fa_75%,#e3edf7_100%)]"
      >
        {p.images?.[0] && (
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            sizes="112px"
            className="object-contain p-2.5 mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.06]"
          />
        )}
        {pct > 0 && (
          <span className="absolute start-1.5 top-1.5 rounded-[8px] bg-[#b5122f] px-1.5 py-1 text-[11px] font-extrabold leading-none text-white tabular-nums" dir="ltr">
            −{pct}%
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
        <div className="min-w-0">
          <p className="truncate text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#0284c7]">{p.brandLabel}</p>
          <Link href={href} className="mt-1 block">
            <h3 className="line-clamp-2 text-[13.5px] font-extrabold uppercase leading-[1.15] tracking-[-0.01em] text-[#111827]">{p.name}</h3>
          </Link>
        </div>
        <div className="mt-2 flex items-end justify-between gap-3">
          <div className="min-w-0 leading-none" dir="ltr">
            <span className="block text-[19px] font-extrabold tracking-[-0.02em] text-[#b5122f] tabular-nums">{formatMAD(p.price)}</span>
            {pct > 0 && p.originalPrice && (
              <span className="mt-1 block text-[11.5px] text-slate-400 line-through tabular-nums">{formatMAD(p.originalPrice)}</span>
            )}
          </div>
          <button
            type="button"
            onClick={add}
            disabled={!inStock}
            aria-label={`${t.add} — ${p.name}`}
            title={inStock ? t.add : t.out}
            data-ny-keep
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              added ? 'bg-emerald-600' : 'bg-[#111827] hover:bg-[#b5122f]'
            }`}
          >
            {added ? <Check size={16} strokeWidth={2.6} /> : <ShoppingBag size={16} strokeWidth={2.2} />}
          </button>
        </div>
        <SoldBar productId={p.id} className="mt-2.5" />
      </div>
    </article>
  );
}

export default function DropDesktop({ products, locale }: { products: Product[]; locale: string }) {
  const t = COPY[(locale === 'ar' || locale === 'en' ? locale : 'fr') as keyof typeof COPY];
  if (!products.length) return null;
  // the best deal of the day leads; the others keep their order
  const lead = products.reduce((best, p) => (discountOf(p) > discountOf(best) ? p : best), products[0]);
  const rest = products.filter((p) => p !== lead);
  if (!rest.length) {
    return (
      <div className="mx-auto max-w-[520px]">
        <Feature p={lead} locale={locale} t={t} />
      </div>
    );
  }
  return (
    <div className="grid grid-cols-12 gap-5">
      <div className="col-span-5">
        <Feature p={lead} locale={locale} t={t} />
      </div>
      <div className={`col-span-7 grid gap-3 ${rest.length > 3 ? 'grid-cols-2' : 'grid-cols-1'} auto-rows-fr`}>
        {rest.map((p) => (
          <Row key={p.slug} p={p} locale={locale} t={t} />
        ))}
      </div>
    </div>
  );
}
