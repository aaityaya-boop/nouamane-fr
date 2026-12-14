import React from 'react';
import {
  Activity,
  Database,
  Link2,
  Search,
  Mail,
  MessageCircle,
  HardDrive,
  BarChart3,
  CheckCircle2,
  XCircle,
  CircleDashed,
  ShieldCheck,
} from 'lucide-react';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type ServiceState = 'OPERATIONAL' | 'CONFIGURED' | 'UNCONFIGURED' | 'ERROR';

async function checkDatabaseHealth(): Promise<{
  dbStatus: ServiceState;
  dbLatencyMs: number;
  productsCount: number;
  ordersCount: number;
}> {
  try {
    const startedAt = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const [productsCount, ordersCount] = await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
    ]);
    return { dbStatus: 'OPERATIONAL', dbLatencyMs, productsCount, ordersCount };
  } catch {
    return { dbStatus: 'ERROR', dbLatencyMs: 0, productsCount: 0, ordersCount: 0 };
  }
}

export default async function SystemHealthPage() {
  const { dbStatus, dbLatencyMs, productsCount, ordersCount } = await checkDatabaseHealth();

  const services: Array<{
    name: string;
    category: string;
    detail: string;
    status: ServiceState;
    icon: React.ReactNode;
  }> = [
    {
      name: 'Base de données PostgreSQL',
      category: 'Infrastructure',
      detail: dbStatus === 'OPERATIONAL' ? `Latence ${dbLatencyMs} ms · ${productsCount} produits · ${ordersCount} commandes` : 'Connexion interrompue',
      status: dbStatus,
      icon: <Database size={17} className="text-[#0ea5e9]" />,
    },
    {
      name: 'Stockage Médias (Vercel Blob)',
      category: 'Infrastructure',
      detail: process.env.BLOB_READ_WRITE_TOKEN ? 'CDN visuels produits & factures actif' : 'Jeton BLOB_READ_WRITE_TOKEN manquant',
      status: process.env.BLOB_READ_WRITE_TOKEN ? 'OPERATIONAL' : 'UNCONFIGURED',
      icon: <HardDrive size={17} className="text-slate-600 dark:text-slate-300" />,
    },
    {
      name: 'Expédition Emails (Resend)',
      category: 'Communication',
      detail: process.env.RESEND_API_KEY ? 'Notifications commandes & newsletters actives' : 'Clé RESEND_API_KEY non renseignée',
      status: process.env.RESEND_API_KEY ? 'CONFIGURED' : 'UNCONFIGURED',
      icon: <Mail size={17} className="text-emerald-600" />,
    },
    {
      name: 'WhatsApp Business',
      category: 'Communication',
      detail: process.env.WHATSAPP_API_KEY ? 'Passerelle API connectée' : 'Relais manuel via liens WhatsApp actifs',
      status: process.env.WHATSAPP_API_KEY ? 'CONFIGURED' : 'UNCONFIGURED',
      icon: <MessageCircle size={17} className="text-emerald-600" />,
    },
    {
      name: 'Meta Pixel & Conversions',
      category: 'Acquisition',
      detail: process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID ? 'Suivi événements boutique actif' : 'Identifiant Pixel non renseigné',
      status: process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID ? 'CONFIGURED' : 'UNCONFIGURED',
      icon: <Activity size={17} className="text-[#0ea5e9]" />,
    },
    {
      name: 'Google Analytics 4',
      category: 'Mesure',
      detail: process.env.NEXT_PUBLIC_GA4_ID ? 'Flux analytique connecté' : 'Identifiant GA4 non renseigné',
      status: process.env.NEXT_PUBLIC_GA4_ID ? 'CONFIGURED' : 'UNCONFIGURED',
      icon: <BarChart3 size={17} className="text-amber-600" />,
    },
    {
      name: 'Google Tag Manager',
      category: 'Mesure',
      detail: process.env.NEXT_PUBLIC_GTM_ID ? 'Conteneur GTM déployé' : 'Conteneur GTM non renseigné',
      status: process.env.NEXT_PUBLIC_GTM_ID ? 'CONFIGURED' : 'UNCONFIGURED',
      icon: <Link2 size={17} className="text-slate-600 dark:text-slate-300" />,
    },
    {
      name: 'Google Search Console',
      category: 'SEO',
      detail:
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
          ? 'Identifiants OAuth présents'
          : 'Synchronisation via sitemap.xml',
      status:
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
          ? 'CONFIGURED'
          : 'UNCONFIGURED',
      icon: <Search size={17} className="text-emerald-600" />,
    },
  ];

  const activeCount = services.filter((s) => s.status === 'OPERATIONAL' || s.status === 'CONFIGURED').length;

  const renderBadge = (status: ServiceState) => {
    if (status === 'OPERATIONAL' || status === 'CONFIGURED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
          <CheckCircle2 size={12} />
          <span>{status === 'OPERATIONAL' ? 'Opérationnel' : 'Configuré'}</span>
        </span>
      );
    }
    if (status === 'ERROR') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/25">
          <XCircle size={12} />
          <span>Erreur</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-50 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-white/10">
        <CircleDashed size={12} />
        <span>Non configuré</span>
      </span>
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            MAISON NAY • INFRASTRUCTURE &amp; SERVICES
          </span>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Santé Système &amp; Intégrations
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1">
            État en temps réel de la base PostgreSQL, du stockage médias et des passerelles marketing.
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs">
          <ShieldCheck size={15} className={dbStatus === 'OPERATIONAL' ? 'text-emerald-600' : 'text-rose-600'} />
          <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
            {activeCount} / {services.length} services actifs
          </span>
          {dbStatus === 'OPERATIONAL' && (
            <span className="text-slate-400 font-mono text-[11px]">• DB {dbLatencyMs} ms</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {services.map((service) => (
          <div
            key={service.name}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10 flex items-center justify-center shrink-0">
                  {service.icon}
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {service.category}
                </span>
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{service.name}</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {service.detail}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-white/10">
              {renderBadge(service.status)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
