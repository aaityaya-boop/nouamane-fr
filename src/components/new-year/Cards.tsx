import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { EditItem } from './catalog';
import { copy } from './copy';
import { formatMAD } from '@/lib/products';

export function Cards({ items, locale }: { items: EditItem[]; locale: string }) {
  const t = copy(locale);
  return <div className="ny-grid">{items.map(product => {
    const href = `/${locale}/product/${encodeURIComponent(product.slug)}`;
    // Use only concentration terms explicitly present in the catalog record.
    const concentration = product.slug.replaceAll('-', ' ').match(/\b(eau de parfum|eau de toilette|extrait de parfum|edp|edt)\b/i)?.[0];
    const attributes = [concentration, product.family, product.volume].filter(Boolean).join(' · ');
    return <Link key={product.slug} href={href} prefetch={false} className="ny-card">
      <div className="ny-bottle">
        <img src={product.image} alt={product.name} loading="lazy"/>
        <span className="ny-stamp">{locale === 'ar' ? 'إصدار' : locale === 'en' ? 'Edit' : 'Édition'} 2027</span>
        <span className="ny-circle"><ArrowUpRight size={17}/></span>
      </div>
      <div className="ny-caption">
        <small dir="auto">{product.brand}</small>
        <h3 dir="auto">{product.name}</h3>
        <p dir="auto">{attributes}</p>
        {product.price !== undefined && <div className="ny-price">
          <strong>{formatMAD(product.price)}</strong>{' '}
          {product.previous && <>
            <del>{formatMAD(product.previous)}</del>
            <span>{t.savings} {formatMAD(product.previous - product.price)}</span>
          </>}
        </div>}
      </div>
    </Link>;
  })}</div>;
}
