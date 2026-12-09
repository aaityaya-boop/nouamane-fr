import React from 'react';

export const metadata = {
  title: 'Référencement SEO — Maison NAY Parfums',
  description: 'Référencement naturel et audit SEO Maison NAY Parfums Maroc.',
};

export default function AiVisibilityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full pb-12 font-sans text-slate-900">
      {children}
    </div>
  );
}
