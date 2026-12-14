"use client";

import React, { useState } from "react";
import { Search, Package, CheckCircle2, SlidersHorizontal, FileText } from "lucide-react";

export default function AiAssistantClient({ keywords, products }: { keywords: any[]; products: any[] }) {
  const [activeTab, setActiveTab] = useState<"keyword" | "product">("keyword");
  const [selectedKeywordId, setSelectedKeywordId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applyStatus, setApplyStatus] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzeKeyword = async () => {
    if (!selectedKeywordId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/ai/analyze-keyword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywordId: selectedKeywordId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const optimizeProduct = async () => {
    if (!selectedProductId) return;
    setIsLoading(true);
    setError(null);
    setApplyStatus(null);
    try {
      const res = await fetch("/api/admin/seo/ai/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: Number(selectedProductId) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyToProduct = async () => {
    if (!selectedProductId || !result?.aiAnalysis) return;
    setIsApplying(true);
    setError(null);
    setApplyStatus(null);
    try {
      const res = await fetch("/api/admin/seo/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: Number(selectedProductId),
          seoTitle: result.aiAnalysis.seoTitle,
          metaDescription: result.aiAnalysis.metaDescription,
          focusKeyword: result.aiAnalysis.focusKeyword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Impossible d'appliquer les balises SEO");
      setApplyStatus("Balises SEO (Titre, Meta Description et mot-clé principal) enregistrées sur la fiche produit.");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Atelier d&apos;Optimisation Éditoriale SEO
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Étudiez les intentions de recherche au Maroc et préparez des balises propres pour vos fiches produits.
        </p>
      </div>

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => {
            setActiveTab("keyword");
            setResult(null);
          }}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "keyword"
              ? "border-slate-900 dark:border-[#0ea5e9] text-slate-900 dark:text-white"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Analyse de mots-clés</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("product");
            setResult(null);
          }}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "product"
              ? "border-slate-900 dark:border-[#0ea5e9] text-slate-900 dark:text-white"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Optimisation fiche produit</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10 p-6">
        {activeTab === "keyword" && (
          <div className="max-w-2xl space-y-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Sélectionner un mot-clé à analyser
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-medium text-slate-900 dark:text-white"
                value={selectedKeywordId}
                onChange={(e) => setSelectedKeywordId(e.target.value)}
              >
                <option value="">-- Choisir un mot-clé --</option>
                {keywords.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.keyword}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={analyzeKeyword}
                disabled={isLoading || !selectedKeywordId}
                className="bg-slate-900 dark:bg-[#0ea5e9] text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-800 dark:hover:bg-[#0284c7] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isLoading ? "Analyse en cours..." : "Analyser"}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "product" && (
          <div className="max-w-2xl space-y-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Sélectionner une fiche produit à optimiser
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-medium text-slate-900 dark:text-white"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
              >
                <option value="">-- Choisir un produit --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={optimizeProduct}
                disabled={isLoading || !selectedProductId}
                className="bg-slate-900 dark:bg-[#0ea5e9] text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-800 dark:hover:bg-[#0284c7] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isLoading ? "Préparation..." : "Préparer les balises"}</span>
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-5 p-3.5 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs rounded-xl border border-rose-200 dark:border-rose-500/30">
            {error}
          </div>
        )}

        {result && activeTab === "keyword" && (
          <div className="mt-7 border-t border-slate-100 dark:border-white/10 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Synthèse de l&apos;intention</h3>
              <div className="bg-slate-50 dark:bg-white/[0.04] p-4 rounded-xl border border-slate-200/80 dark:border-white/10 text-xs space-y-2.5">
                <div className="flex justify-between border-b border-slate-200/60 dark:border-white/10 pb-2">
                  <span className="text-slate-500">Intention détectée</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{result.aiAnalysis.intent.intent}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 dark:border-white/10 pb-2">
                  <span className="text-slate-500">Indice de fiabilité</span>
                  <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {Math.round(result.aiAnalysis.intent.confidence * 100)}%
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 dark:border-white/10 pb-2">
                  <span className="text-slate-500">Potentiel commercial</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {result.opportunityScore} / 100 ({result.impact})
                  </span>
                </div>
                <div className="pt-1">
                  <span className="block text-slate-500 mb-1">Analyse</span>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{result.aiAnalysis.intent.reason}</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Actions recommandées</h3>
              <ul className="space-y-2">
                {result.aiAnalysis.recommendedActions?.map((action: string, i: number) => (
                  <li
                    key={i}
                    className="flex gap-2 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-white/[0.04] p-3 rounded-xl border border-slate-200/80 dark:border-white/10"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0ea5e9] shrink-0 mt-0.5" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-slate-400">
                Enregistré dans la liste des opportunités en attente de validation.
              </p>
            </div>
          </div>
        )}

        {result && activeTab === "product" && (
          <div className="mt-7 border-t border-slate-100 dark:border-white/10 pt-6 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Proposition de balises SEO</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Balise Title proposée
                </label>
                <div className="p-3 bg-slate-50 dark:bg-white/[0.04] rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white">
                  {result.aiAnalysis.seoTitle}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Mot-clé principal
                </label>
                <div className="p-3 bg-slate-50 dark:bg-white/[0.04] rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white">
                  {result.aiAnalysis.focusKeyword}
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Meta Description proposée
                </label>
                <div className="p-3 bg-slate-50 dark:bg-white/[0.04] rounded-xl border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {result.aiAnalysis.metaDescription}
                </div>
              </div>
            </div>
            {applyStatus && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-medium">
                {applyStatus}
              </div>
            )}
            <div className="flex gap-2.5 justify-end pt-4 border-t border-slate-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setApplyStatus(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={isApplying}
                onClick={handleApplyToProduct}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-[#0ea5e9] rounded-xl hover:bg-slate-800 dark:hover:bg-[#0284c7] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isApplying ? "Enregistrement..." : "Appliquer à la fiche"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
