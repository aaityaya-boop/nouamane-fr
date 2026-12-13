'use client';
import {useState} from 'react';
import { SlidersHorizontal, Monitor, Smartphone } from 'lucide-react';
import type { EditItem } from './catalog';
import './edition.css';

export default function Studio({items}:{items:EditItem[]}) {
  const [active,setActive]=useState(false),[start,setStart]=useState('2027-01-01'),[end,setEnd]=useState('2027-01-31');
  const [selected,setSelected]=useState<string[]>([]),[mode,setMode]=useState('Aucune'),[amount,setAmount]=useState('');
  const [bundle,setBundle]=useState(''),[device,setDevice]=useState<'desktop'|'mobile'>('desktop');
  const [banners,setBanners]=useState({desktop:'/images/hero_dior_travertine_clean.jpg',mobile:'/images/hero_dior_travertine_clean.jpg'});
  const [pair,setPair]=useState<string[]>(['','']);
  const invalidDates=end<start, invalidDiscount=mode!=='Aucune'&&(!amount||Number(amount)<=0||(mode==='Pourcentage'&&Number(amount)>100));
  async function upload(file:File|undefined,target:'desktop'|'mobile') {
    if(!file || !file.type.startsWith('image/'))return;
    const reader=new FileReader();reader.onload=()=>setBanners(prev=>({...prev,[target]:String(reader.result)}));reader.readAsDataURL(file);
  }
  return <main className="ny-studio"><header><small>NAY PARFUM / MARKETING</small><h1>Atelier de campagne</h1><p>Édition du Nouvel An 2027 · Simulation locale en mémoire.</p></header>
    <div className="ny-work"><div className="ny-controls"><h2><SlidersHorizontal size={18}/> Configuration</h2>
    <label className="ny-check"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/> Activer dans l’aperçu</label>
    <div className="ny-pair"><label>Début<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><label>Fin<input type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label></div>
    {invalidDates&&<p role="alert">La fin doit suivre le début.</p>}
    <fieldset><legend>Produits éligibles</legend>{items.map(p=><label className="ny-check" key={p.slug}><input type="checkbox" checked={selected.includes(p.slug)} onChange={e=>setSelected(e.target.checked?[...selected,p.slug]:selected.filter(id=>id!==p.slug))}/>{p.name}</label>)}</fieldset>
    <div className="ny-pair"><label>Remise simulée<select value={mode} onChange={e=>setMode(e.target.value)}>{['Aucune','Pourcentage','Montant MAD'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Valeur<input type="number" min="0" max={mode==='Pourcentage'?100:undefined} disabled={mode==='Aucune'} value={amount} onChange={e=>setAmount(e.target.value)}/></label></div>
    {invalidDiscount&&<p role="alert">Saisissez une remise valide.</p>}
    <label>Nom du duo<input value={bundle} onChange={e=>setBundle(e.target.value)} placeholder="Duo de janvier"/></label>
    <div className="ny-pair">{pair.map((id,index)=><label key={index}>Parfum {index+1}<select value={id} onChange={e=>setPair(pair.map((v,i)=>index===i?e.target.value:v))}><option value="">Choisir</option>{items.filter(p=>p.slug!==pair[1-index]).map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>)}</div>
    <fieldset><legend>Bannières</legend>{(['desktop','mobile'] as const).map(target=><label key={target}>{target==='desktop'?'Ordinateur':'Mobile'}<input type="file" accept="image/*" onChange={e=>upload(e.target.files?.[0],target)}/></label>)}</fieldset></div>
    <aside><div className="ny-preview-head"><h2>Aperçu</h2><div>{(['desktop','mobile'] as const).map(target=><button key={target} aria-label={target==='desktop'?'Ordinateur':'Mobile'} aria-pressed={device===target} onClick={()=>setDevice(target)}>{target==='desktop'?<Monitor size={18}/>:<Smartphone size={18}/>}</button>)}</div></div>
    <div className={'ny-proof '+device}><img src={banners[device]} alt="Bannière de campagne"/><div><small>NAY PARFUM · 2027</small><h3>Une nouvelle signature.</h3></div></div>
    <p aria-live="polite">{active&&!invalidDates&&!invalidDiscount?'Active en simulation':'Brouillon'} · {start} — {end}</p><p>{selected.length} produit(s) éligible(s){mode!=='Aucune'&&!invalidDiscount?' · '+amount+(mode==='Pourcentage'?' %':' MAD'):''}</p>
    {bundle&&<p>{bundle} · {pair.map(id=>items.find(p=>p.slug===id)?.name).filter(Boolean).join(' + ')}</p>}</aside></div></main>;
}
