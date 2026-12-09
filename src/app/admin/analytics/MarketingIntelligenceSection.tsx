'use client';

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2, Calculator, Link2, Copy, Check, ExternalLink, Megaphone
} from 'lucide-react';
import { formatMAD } from '@/lib/products';
import { MarketingInsight } from './types';

interface MarketingIntelligenceSectionProps {
  insights: MarketingInsight[];
  aov: number;
  conversionRate: number;
  deliveryRate?: number;
  activeCartsValue: number;
  marketingFinancials?: {
    totalAdSpend: number;
    roas: number;
    netProfitEst: number;
    adExpensesList: any[];
  };
}

const DESTINATION_OPTIONS = [
  { label: 'Collection Master Qualité', path: '/fr/master-quality' },
  { label: 'Testeurs Authentiques', path: '/fr/testeurs' },
  { label: 'Parfums Originaux Scellés', path: '/fr/parfums-originaux' },
  { label: 'Coffrets Cadeaux', path: '/fr/coffrets' },
  { label: 'Boutique Complète', path: '/fr/shop' },
  { label: 'Packs Découverte', path: '/fr/decouverte' },
];

const CHANNEL_PRESETS = [
  { id: 'meta', label: 'Meta Ads (IG/FB)', source: 'facebook', medium: 'paid_social' },
  { id: 'tiktok', label: 'TikTok Ads', source: 'tiktok', medium: 'paid_social' },
  { id: 'snapchat', label: 'Snapchat Ads', source: 'snapchat', medium: 'paid_social' },
  { id: 'whatsapp', label: 'WhatsApp Broadcast', source: 'whatsapp', medium: 'crm' },
  { id: 'ig_bio', label: 'Instagram Bio', source: 'instagram', medium: 'organic' },
  { id: 'influencer', label: 'Influenceur', source: 'influencer', medium: 'collab' },
];

export default function MarketingIntelligenceSection({
  insights,
  aov,
  conversionRate,
  deliveryRate = 82,
  marketingFinancials,
}: MarketingIntelligenceSectionProps) {
  // 1. COD Unit Economics & Break-Even ROAS Simulator
  const [adBudget, setAdBudget] = useState<number>(3000);
  const [cpcEstimate, setCpcEstimate] = useState<number>(1.2);
  const [targetConvRate, setTargetConvRate] = useState<number>(Math.max(1.4, conversionRate || 1.8));
  const [cogsPct, setCogsPct] = useState<number>(38);
  const [codDeliveryPct, setCodDeliveryPct] = useState<number>(Math.min(100, Math.max(50, deliveryRate || 82)));
  const [shippingCost, setShippingCost] = useState<number>(35);

  const effectiveAov = aov > 0 ? aov : 430;
  const estimatedClicks = Math.round(adBudget / Math.max(0.2, cpcEstimate));
  const estimatedOrders = Math.max(1, Math.round((estimatedClicks * targetConvRate) / 100));
  const deliveredOrders = Math.max(1, Math.round((estimatedOrders * codDeliveryPct) / 100));
  const grossRevenueEst = Math.round(estimatedOrders * effectiveAov);
  const netCollectedRevenue = Math.round(deliveredOrders * effectiveAov);
  const totalCogs = Math.round(deliveredOrders * effectiveAov * (cogsPct / 100));
  const totalShipping = Math.round(estimatedOrders * shippingCost); // shipping paid on dispatched COD orders
  const contributionBeforeAds = netCollectedRevenue - totalCogs - totalShipping;
  const projectedNetProfit = contributionBeforeAds - adBudget;
  const projectedRoas = adBudget > 0 ? Number((grossRevenueEst / adBudget).toFixed(2)) : 0;
  const effectiveCpa = estimatedOrders > 0 ? Math.round(adBudget / estimatedOrders) : 0;
  const maxProfitableCpa = estimatedOrders > 0 ? Math.max(0, Math.round(contributionBeforeAds / estimatedOrders)) : 0;
  const breakEvenRoas = contributionBeforeAds > 0 ? Number((grossRevenueEst / contributionBeforeAds).toFixed(2)) : 0;

  // 2. UTM Campaign Link Builder
  const [utmPath, setUtmPath] = useState<string>('/fr/master-quality');
  const [utmChannel, setUtmChannel] = useState<string>('meta');
  const [utmCampaign, setUtmCampaign] = useState<string>('lancement-master-qualite');
  const [utmContent, setUtmContent] = useState<string>('reel-flacon-01');
  const [copiedUtm, setCopiedUtm] = useState(false);

  const generatedUtmUrl = useMemo(() => {
    const preset = CHANNEL_PRESETS.find((c) => c.id === utmChannel) || CHANNEL_PRESETS[0];
    const cleanSlug = (val: string) =>
      val
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const params = new URLSearchParams();
    params.set('utm_source', preset.source);
    params.set('utm_medium', preset.medium);
    if (utmCampaign.trim()) params.set('utm_campaign', cleanSlug(utmCampaign));
    if (utmContent.trim()) params.set('utm_content', cleanSlug(utmContent));
    return `https://nayparfum.ma${utmPath}?${params.toString()}`;
  }, [utmPath, utmChannel, utmCampaign, utmContent]);

  // 3. Copyable Campaign Angles
  const [copiedHookIdx, setCopiedHookIdx] = useState<number | null>(null);
  const campaignAngles = [
    {
      title: 'Collection Master Qualité — Finition & Sillage',
      target: 'Hommes & Femmes 22–45 ans · Casablanca, Rabat, Tanger, Marrakech',
      hook: '« Flacon lourd, boîte scellée, sillage 12h+ à 350 DH au lieu de 1 800 DH. Ouvrez votre colis et vérifiez avant de payer au livreur. »',
      formats: 'Reels / TikTok unboxing flacon + boîte (plans macro 9:16)',
      perfumes: 'Amouage Guidance, Xerjoff Erba Pura, LV Imagination, Dior Sauvage Elixir',
      badge: 'Master Qualité',
    },
    {
      title: 'Testeurs Authentiques — Le Meilleur Rapport Qualité/Prix',
      target: 'Amateurs de parfumerie de luxe sensibles au prix',
      hook: '« Même jus original, même tenue, sans payer le packaging marketing. Nos testeurs authentiques démarrent à 299 DH avec livraison 24–48h. »',
      formats: 'Vidéo face-cam comparative prix boutique vs prix testeur NAY',
      perfumes: 'Dior Sauvage, YSL Libre Intense, Burberry Her, Boss Bottled',
      badge: 'Testeurs',
    },
    {
      title: 'Offre Triplette (-10% dès 3 Parfums)',
      target: 'Acheteurs cadeaux & clients multi-saisons (hausse AOV)',
      hook: '« Composez votre vestiaire olfactif : 1 parfum bureau, 1 soirée, 1 week-end. -10% immédiats avec le code PARFUM10 + livraison express offerte. »',
      formats: 'Carrousel 3 flacons + récapitulatif panier avec économie affichée',
      perfumes: 'Combinaisons libre choix 3 × 100ml',
      badge: 'Panier moyen +',
    },
    {
      title: 'Réassurance COD Maroc — Zéro Risque',
      target: 'Audiences froides hésitantes sur le premier achat en ligne',
      hook: '« Zéro carte bancaire requise : vous recevez votre commande en 24–48h partout au Maroc, vous vérifiez vos parfums et vous réglez à la livraison. »',
      formats: 'Story preuve sociale (avis clients + préparation colis atelier)',
      perfumes: 'Tout le catalogue en stock',
      badge: 'Conversion COD',
    },
  ];

  return (
    <div className="space-y-5">
      {/* ── 1. COD PROFITABILITY & BREAK-EVEN ROAS SIMULATOR ────────────────── */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calculator size={15} className="text-[#0ea5e9]" />
              <span>Rentabilité publicitaire &amp; seuil COD Maroc</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Calculez votre ROAS d&apos;équilibre, votre CPA maximum rentable et votre marge nette réelle après retours COD.
            </p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 rounded-lg border border-slate-200/80 dark:border-white/[0.08] tabular-nums">
            Panier moyen réel : {formatMAD(effectiveAov)}
          </span>
        </div>

        {/* Real Recorded Ad Spend Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.06] font-mono">
          <div className="p-3.5">
            <div className="text-[10px] uppercase text-slate-400">Dépenses Ads enregistrées</div>
            <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {marketingFinancials ? formatMAD(marketingFinancials.totalAdSpend) : '0 MAD'}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {marketingFinancials?.adExpensesList?.length || 0} dépense(s) sur la période
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[10px] uppercase text-slate-400">ROAS constaté</div>
            <div className="text-base font-bold text-[#0284c7] dark:text-[#38bdf8] mt-0.5 tabular-nums">
              {marketingFinancials && marketingFinancials.roas > 0 ? `${marketingFinancials.roas}×` : '—'}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">CA brut / dépenses média</div>
          </div>
          <div className="p-3.5">
            <div className="text-[10px] uppercase text-slate-400">Marge nette commerciale est.</div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {marketingFinancials ? formatMAD(marketingFinancials.netProfitEst) : '0 MAD'}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Après coût produit et média</div>
          </div>
        </div>

        {/* Interactive COD Sliders + Outputs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Controls (5 cols) */}
          <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-3.5 font-mono">
            {[
              { label: 'Budget publicitaire', value: `${adBudget.toLocaleString()} MAD`, min: 500, max: 25000, step: 500, current: adBudget, onChange: setAdBudget },
              { label: 'CPC moyen', value: `${cpcEstimate.toFixed(2)} MAD`, min: 0.4, max: 3.5, step: 0.1, current: cpcEstimate, onChange: setCpcEstimate },
              { label: 'Taux de conversion site', value: `${targetConvRate.toFixed(2)}%`, min: 0.6, max: 5.0, step: 0.1, current: targetConvRate, onChange: setTargetConvRate },
              { label: 'Taux de livraison COD', value: `${codDeliveryPct}%`, min: 50, max: 100, step: 2, current: codDeliveryPct, onChange: setCodDeliveryPct },
              { label: 'Coût produit (COGS)', value: `${cogsPct}%`, min: 20, max: 65, step: 2, current: cogsPct, onChange: setCogsPct },
              { label: 'Livraison / colis', value: `${shippingCost} MAD`, min: 20, max: 60, step: 5, current: shippingCost, onChange: setShippingCost },
            ].map((ctrl) => (
              <div key={ctrl.label} className="space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-600 dark:text-slate-300 font-sans font-medium">{ctrl.label}</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">{ctrl.value}</span>
                </div>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={ctrl.current}
                  onChange={(e) => ctrl.onChange(Number(e.target.value))}
                  className="w-full accent-[#0ea5e9] cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* Outputs (7 cols) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] font-mono">
              <span className="text-[10px] uppercase text-slate-400">ROAS d&apos;équilibre</span>
              <div className="text-xl font-extrabold text-[#0284c7] dark:text-[#38bdf8] mt-1 tabular-nums">
                {breakEvenRoas > 0 ? `${breakEvenRoas}×` : '—'}
              </div>
              <p className="text-[10.5px] font-sans text-slate-500 mt-1">Seuil minimum pour ne pas perdre</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] font-mono">
              <span className="text-[10px] uppercase text-slate-400">CPA max rentable</span>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {formatMAD(maxProfitableCpa)}
              </div>
              <p className="text-[10.5px] font-sans text-slate-500 mt-1">
                CPA simulé : <strong className={effectiveCpa <= maxProfitableCpa ? 'text-emerald-500' : 'text-rose-500'}>{formatMAD(effectiveCpa)}</strong>
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] font-mono">
              <span className="text-[10px] uppercase text-slate-400">ROAS projeté</span>
              <div className={`text-xl font-extrabold mt-1 tabular-nums ${projectedRoas >= breakEvenRoas ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                {projectedRoas}×
              </div>
              <p className="text-[10.5px] font-sans text-slate-500 mt-1">
                {projectedRoas >= breakEvenRoas ? 'Campagne rentable' : 'Sous le seuil COD'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] font-mono">
              <span className="text-[10px] uppercase text-slate-400">Commandes livrées</span>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {deliveredOrders} <span className="text-xs font-normal text-slate-400">/ {estimatedOrders}</span>
              </div>
              <p className="text-[10.5px] font-sans text-slate-500 mt-1">{estimatedClicks.toLocaleString()} clics estimés</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] font-mono">
              <span className="text-[10px] uppercase text-slate-400">CA encaissé net</span>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {formatMAD(netCollectedRevenue)}
              </div>
              <p className="text-[10.5px] font-sans text-slate-500 mt-1">Brut : {formatMAD(grossRevenueEst)}</p>
            </div>

            <div className={`p-4 rounded-xl border font-mono ${projectedNetProfit >= 0 ? 'bg-emerald-500/[0.07] border-emerald-500/25' : 'bg-rose-500/[0.07] border-rose-500/25'}`}>
              <span className="text-[10px] uppercase text-slate-400">Bénéfice net réel</span>
              <div className={`text-xl font-extrabold mt-1 tabular-nums ${projectedNetProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                {projectedNetProfit >= 0 ? '+' : ''}{formatMAD(projectedNetProfit)}
              </div>
              <p className="text-[10.5px] font-sans text-slate-500 mt-1">Après COGS, livr. &amp; ads</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. UTM CAMPAIGN LINK BUILDER ────────────────────────────────────── */}
      <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Link2 size={15} className="text-[#0ea5e9]" />
            <span>Générateur de liens de campagne (UTM)</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Créez des URLs trackées propres pour vos publicités Meta, TikTok, Influenceurs ou diffusions WhatsApp afin de mesurer chaque source dans l&apos;onglet Canaux.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Page de destination</label>
            <select
              value={utmPath}
              onChange={(e) => setUtmPath(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            >
              {DESTINATION_OPTIONS.map((opt) => (
                <option key={opt.path} value={opt.path}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Canal d&apos;acquisition</label>
            <select
              value={utmChannel}
              onChange={(e) => setUtmChannel(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            >
              {CHANNEL_PRESETS.map((ch) => (
                <option key={ch.id} value={ch.id}>{ch.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Nom de campagne</label>
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              placeholder="ex: lancement-master-qualite"
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Créatif / Variante</label>
            <input
              type="text"
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
              placeholder="ex: reel-flacon-01"
              className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#070a11] border border-slate-200 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <code className="text-[11.5px] font-mono text-[#0284c7] dark:text-[#38bdf8] break-all">
            {generatedUtmUrl}
          </code>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(generatedUtmUrl);
                setCopiedUtm(true);
                setTimeout(() => setCopiedUtm(false), 2000);
              }}
              className="h-8 px-3.5 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUtm ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedUtm ? 'URL copiée' : 'Copier le lien'}</span>
            </button>
            <a
              href={generatedUtmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.09] text-slate-600 dark:text-slate-300 text-xs font-medium inline-flex items-center gap-1"
            >
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>

      {/* ── 3. DATA-DRIVEN OBSERVATIONS & CREATIVE ANGLES ───────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Observations from Live Metrics */}
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-3.5">
          <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Synthèse opérationnelle de la période
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Signaux calculés directement depuis vos commandes, paniers et trafic.
            </p>
          </div>
          <div className="space-y-3">
            {insights.map((insight) => (
              <div
                key={insight.id}
                className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-white dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                    {insight.category}
                  </span>
                  {insight.metric && (
                    <span className="font-mono text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] shrink-0">
                      {insight.metric}
                    </span>
                  )}
                </div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                  {insight.title}
                </h4>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {insight.description}
                </p>
                <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.05] text-[11px] text-slate-700 dark:text-slate-300 flex items-start gap-1.5">
                  <CheckCircle2 size={12} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span>{insight.recommendation}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Creative Ad Angles Library */}
        <div className="rounded-2xl bg-white dark:bg-[#0b0f18] border border-slate-200/90 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] p-5 space-y-3.5">
          <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
              <Megaphone size={13} className="text-[#0ea5e9]" />
              <span>Bibliothèque d&apos;angles créatifs NAY</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Accroches prêtes à copier pour vos scripts Reels, TikTok et carrousels Meta.
            </p>
          </div>

          <div className="space-y-3">
            {campaignAngles.map((angle, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#070a11] border border-slate-200/80 dark:border-white/[0.07] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {angle.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/20 shrink-0">
                    {angle.badge}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
                  <div><strong className="text-slate-700 dark:text-slate-300">Cible :</strong> {angle.target}</div>
                  <div><strong className="text-slate-700 dark:text-slate-300">Format :</strong> {angle.formats}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#0b0f18] border border-slate-200/70 dark:border-white/[0.06] flex items-start justify-between gap-2">
                  <p className="text-[11px] text-slate-700 dark:text-slate-200 italic leading-relaxed">
                    {angle.hook}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(angle.hook);
                      setCopiedHookIdx(idx);
                      setTimeout(() => setCopiedHookIdx(null), 1800);
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-sky-500/15 text-slate-500 hover:text-[#0ea5e9] shrink-0 cursor-pointer"
                    title="Copier l'accroche"
                  >
                    {copiedHookIdx === idx ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
