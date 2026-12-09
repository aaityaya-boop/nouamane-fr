import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/adminAuth';
import AdminAppearanceStudio from '@/components/admin/AdminAppearanceStudio';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Apparence & Personnalisation | Admin NAY Parfums',
  description: 'Configurez votre propre style, disposition, typographie et couleurs pour votre console d\'administration.',
};

export default async function AdminAppearancePage() {
  const admin = await getAuthenticatedAdmin();

  if (!admin) {
    redirect('/admin/login');
  }

  return (
    <div className="space-y-5 max-w-[1640px] mx-auto pb-28">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>MAISON NAY · MOTEUR D&apos;INTERFACE EN TEMPS RÉEL</span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-950 dark:text-white mt-0.5">
            Moteur de Thème &amp; Sidebar Studio
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            24 matières de barre latérale, 10 géométries architecturales, 16 thèmes complets et tokens CSS en direct — synchronisés à votre compte.
          </p>
        </div>
      </div>

      <AdminAppearanceStudio />
    </div>
  );
}
