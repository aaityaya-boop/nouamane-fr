'use client';
import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Cards } from './Cards';
import type { EditItem } from './catalog';
import { copy } from './copy';

export default function Filter({items,locale,initial}:{items:EditItem[];locale:string;initial?:string}) {
  const t=copy(locale);
  const categories={all:t.all,men:t.men,women:t.women,gifts:t.gifts,offers:t.offers};
  const [category,setCategory]=useState(initial && Object.hasOwn(categories,initial)?initial:'all');
  const [brand,setBrand]=useState(''),[family,setFamily]=useState(''),[max,setMax]=useState('');
  const prices=items.some(p=>p.price!==undefined);
  const matches=items.filter(p=>(category==='all'||p.gender===category||(category==='gifts'&&p.gift)||(category==='offers'&&p.offer))&&
    (!brand||p.brand===brand)&&(!family||p.family===family)&&(!max||(p.price!==undefined&&p.price<=Number(max))));
  function reset(){setBrand('');setFamily('');setMax('');setCategory('all');}
  return <section className="ny-section ny-catalog" id="selection"><div className="ny-tabs" aria-label={t.see}>{Object.entries(categories).map(([id,name])=><button key={id} aria-pressed={category===id} onClick={()=>setCategory(id)}>{name}</button>)}</div>
    <details className="ny-filters"><summary><SlidersHorizontal size={16}/>{t.filters}</summary><div className="ny-fields">
    {([{label:t.brand,key:'brand',value:brand,change:setBrand},{label:t.family,key:'family',value:family,change:setFamily}] as const).map(f=><label key={f.key}>{f.label}<select value={f.value} onChange={e=>f.change(e.target.value)}><option value="">{t.all}</option>{[...new Set(items.map(p=>p[f.key]))].filter(Boolean).sort().map(x=><option key={x}>{x}</option>)}</select></label>)}
    <label>{t.max}<input type="number" min="0" disabled={!prices} value={max} onChange={e=>setMax(e.target.value)}/></label>
    <button onClick={reset}>{t.reset}</button></div>{!prices&&<p>{t.priceHint}</p>}</details>
    <p className="ny-count" aria-live="polite">{matches.length} {t.products}</p>
    {matches.length?<Cards items={matches} locale={locale}/>:<div className="ny-empty">{category==='offers'?t.noOffers:t.empty} <button onClick={reset}>{t.reset}</button></div>}</section>;
}
