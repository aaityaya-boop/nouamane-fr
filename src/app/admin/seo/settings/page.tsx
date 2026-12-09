import prisma from "@/lib/prisma";
import Link from "next/link";
import {
  Globe2,
  Settings2,
  CheckCircle2,
  ShieldCheck,
  ArrowUpRight,
  FileCode2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SeoSettingsPage() {
  let settings = await prisma.seoSettings.findFirst();
  if (!settings) {
    settings = await prisma.seoSettings.create({ data: {} });
  }

  const integrations = [
    {
      label: "Google Tag Manager (GTM)",
      configured: Boolean(process.env.NEXT_PUBLIC_GTM_ID),
      detail: process.env.NEXT_PUBLIC_GTM_ID ? "Conteneur actif en production" : "Variable NEXT_PUBLIC_GTM_ID absente",
    },
    {
      label: "Google Analytics 4 (GA4)",
      configured: Boolean(process.env.NEXT_PUBLIC_GA4_ID),
      detail: process.env.NEXT_PUBLIC_GA4_ID ? "Mesure d'audience active" : "Variable NEXT_PUBLIC_GA4_ID absente",
    },
    {
      label: "Google Search Console",
      configured: Boolean(settings.googleSearchConsoleConnected),
      detail: settings.googleSearchConsoleConnected ? "Propriété connectée" : "Synchronisation manuelle via sitemap.xml",
    },
    {
      label: "Meta Pixel & Conversions",
      configured: Boolean(process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID),
      detail: process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID ? "Suivi événements catalogue actif" : "Variable NEXT_PUBLIC_FACEBOOK_PIXEL_ID absente",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Configuration SEO &amp; Indexation
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Paramètres d&apos;indexation Google.ma, données structurées Schema.org et intégrations de mesure.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-white/10 pb-4">
            <Globe2 className="w-4 h-4 text-[#0ea5e9]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Indexation &amp; Données Structurées
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-white/10">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">Zone &amp; Langue cible</div>
                <div className="text-[11px] text-slate-500">Balises hreflang et ciblage régional</div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-white/10 font-mono font-semibold text-slate-700 dark:text-slate-200">
                fr-MA • en-MA • ar-MA
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-white/10">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">Plan du site XML</div>
                <div className="text-[11px] text-slate-500">Mis à jour dynamiquement avec le catalogue</div>
              </div>
              <Link
                href="/sitemap.xml"
                target="_blank"
                className="inline-flex items-center gap-1 font-semibold text-[#0284c7] hover:underline"
              >
                <span>/sitemap.xml</span>
                <ArrowUpRight size={12} />
              </Link>
            </div>

            <div className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-white/10">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">Directives Robots</div>
                <div className="text-[11px] text-slate-500">Exclusion automatique des routes /admin et /api</div>
              </div>
              <Link
                href="/robots.txt"
                target="_blank"
                className="inline-flex items-center gap-1 font-semibold text-[#0284c7] hover:underline"
              >
                <span>/robots.txt</span>
                <ArrowUpRight size={12} />
              </Link>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  Validation éditoriale humaine obligatoire
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Aucune balise SEO de production n&apos;est modifiée sans validation explicite d&apos;un administrateur Maison NAY.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-white/10 pb-4">
            <Settings2 className="w-4 h-4 text-[#0ea5e9]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Mesure d&apos;Audience &amp; Intégrations
            </h3>
          </div>

          <div className="space-y-2.5">
            {integrations.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 py-2.5 border-b last:border-b-0 border-slate-100 dark:border-white/10"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{item.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.detail}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md border shrink-0 ${
                    item.configured
                      ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                      : "bg-slate-50 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10"
                  }`}
                >
                  {item.configured && <CheckCircle2 size={11} />}
                  <span>{item.configured ? "Connecté" : "Non configuré"}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <FileCode2 size={13} className="text-slate-400" />
              JSON-LD Product, Organization &amp; Breadcrumb actifs
            </span>
            <Link href="/admin/seo/technical" className="font-semibold text-[#0284c7] hover:underline">
              Audit technique →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
