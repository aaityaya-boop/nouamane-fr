'use client';

import { useState } from 'react';
import type { EditItem } from './catalog';
import { copy } from './copy';
import { Cards } from './Cards';

export default function Duo({ items, locale }: { items: EditItem[]; locale: string }) {
  const [first, setFirst] = useState(items[0]?.slug || '');
  const [second, setSecond] = useState(items[1]?.slug || '');
  if (items.length < 2) return null;
  const pair = items.filter(item => item.slug === first || item.slug === second);
  return <details className="ny-duo">
    <summary>{copy(locale).duo}</summary>
    <div className="ny-fields">{[first, second].map((slug, i) =>
      <label key={i}>{locale === 'ar' ? 'عطر' : locale === 'en' ? 'Fragrance' : 'Parfum'} {i + 1}
        <select value={slug} onChange={e => (i === 0 ? setFirst : setSecond)(e.target.value)}>
          {items.filter(p => p.slug !== (i === 0 ? second : first)).map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </label>)}</div>
    <Cards locale={locale} items={pair}/>
  </details>;
}
