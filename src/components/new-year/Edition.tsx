import Link from 'next/link';
import { ArrowRight, Package, Truck, Banknote } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import FAQ from '@/components/FAQ';
import { Cards } from './Cards';
import Filter from './Filter';
import Duo from './Duo';
import { copy } from './copy';
import type { EditItem } from './catalog';
import './edition.css';

export default function Edition({locale,items,landing=false,category}:{locale:string;items:EditItem[];landing?:boolean;category?:string}) {
  const t=copy(locale), root=`/${locale}`, path=root+'/nouvel-an-2027';
  const best=items.filter(p=>p.bestseller).sort((a,b)=>Number(b.image.startsWith('/'))-Number(a.image.startsWith('/'))), offers=items.filter(p=>p.offer);
  const winter=items.filter(p=>p.winter);
  return <><Header/><main className="ny" dir={locale==='ar'?'rtl':'ltr'}>
    <Link className="ny-news" href={landing?root+'?edition=2027':path}>{t.announcement}<i/>2027 <ArrowRight size={13}/></Link>
    <section className={'ny-hero'+(landing?' ny-landing':'')}><div className="ny-story">
      <div className="ny-kicker"><i/> NAY PARFUM <b>/</b> {t.edit}</div>
      <h1>{landing?t.landing:<>{t.title}<br/><em>{t.signature}</em></>}</h1>
      <p>{landing?t.landingIntro:t.intro}</p>
      <Link className="ny-cta" href={landing?'#selection':path}>{landing?t.see:t.explore}<ArrowRight size={18}/></Link>
      <div className="ny-folio"><span>NAY PARFUM</span><i/>{t.january} 2027</div>
    </div><figure className="ny-plate"><img src="/images/hero_dior_travertine_clean.jpg" alt={t.photo} fetchPriority="high"/><figcaption dir="ltr">DIOR <i/> HOMME INTENSE</figcaption></figure></section>
    {landing?<Filter locale={locale} items={items} initial={category}/>:<>
      <nav className="ny-index">{[[t.women,'women'],[t.men,'men'],[t.gifts,'gifts'],[t.offers,'offers']].map(([name,id])=><Link href={path+'?category='+id} key={id}>{name}<ArrowRight size={15}/></Link>)}</nav>
      <section className="ny-section"><div className="ny-heading"><div><small>{t.maison}</small><h2>{t.selected}</h2></div><Link href={path}>{t.all} <ArrowRight size={15}/></Link></div><Cards items={items.slice(0,4)} locale={locale}/></section>
      <nav className="ny-collections">{(['women','men'] as const).map(gender=>{
        const item=items.find(p=>p.gender===gender);
        return item && <Link key={gender} href={path+'?category='+gender}><div><small>{t.maison}</small><h2>{t[gender]}</h2><span>{t.see} <ArrowRight size={16}/></span></div><img src={item.image} alt={item.name} loading="lazy"/></Link>;
      })}</nav>
      <section className="ny-offers ny-section"><small>{t.edit} · 2027</small><h2>{t.offers}</h2>{offers.length?<Cards items={offers.slice(0,4)} locale={locale}/>:<p>{t.noOffers}</p>}</section>
      {best.length>0&&<section className="ny-section"><h2>{t.best}</h2><Cards items={best.slice(0,4)} locale={locale}/></section>}
      {winter.length>0&&<section className="ny-section ny-winter"><div><small>{t.editorial}</small><h2>{t.winter}</h2><p>{t.winterBody}</p></div><Cards items={winter.slice(0,2)} locale={locale}/></section>}
    </>}
    <section className="ny-gift"><img src="/images/hero_cluster.png" alt="" loading="lazy"/><div><small>NAY PARFUM · 2027</small><h2>{t.gifts}</h2><p>{t.giftBody}</p><Link className="ny-textlink" href={root+'/coffrets'}>{t.giftLink} <ArrowRight size={16}/></Link><Duo items={items} locale={locale}/></div></section>
    <nav className="ny-service"><Link href={root+'/faq'}><Truck/>{t.shipping}</Link><Link href={root+'/faq'}><Banknote/>{t.payment}</Link><Link href={root+'/suivi-commande'}><Package/>{t.tracking}</Link></nav>
    <section className="ny-end"><small>{t.edit} · 2027</small><h2>{t.close}</h2><Link className="ny-cta" href={root+'/shop'}>{t.shop}<ArrowRight size={16}/></Link><Link className="ny-classic" href={root+'?classic=1'}>{t.store}</Link></section>
    </main>{!landing&&<FAQ/>}<Footer/><CartDrawer/></>;
}


