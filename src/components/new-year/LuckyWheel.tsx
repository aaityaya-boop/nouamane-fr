'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { noelQs, useSeason } from './seasonalStore';

const LABEL = { fr: 'La roue des Fêtes', en: 'Holiday wheel', ar: 'عجلة الأعياد' } as const;

/**
 * "La roue des Fêtes" button. Homepage only (/fr, /en, /ar), during the event; it leads to
 * the wheel's own page, /[locale]/roue-des-fetes.
 */
export default function LuckyWheel() {
  const season = useSeason();
  const pathname = usePathname() || '';
  const first = pathname.split('/')[1];
  const locale = (first === 'en' || first === 'ar' ? first : 'fr') as keyof typeof LABEL;
  const isHome = /^\/(fr|en|ar)?\/?$/.test(pathname);
  if (!season.active || !isHome || season.wheelEnabled === false) return null;

  return (
    <Link
      href={`/${locale}/roue-des-fetes${noelQs()}`}
      className="noel-wheel-launcher fixed z-[60] start-4 bottom-[92px] lg:start-6 lg:bottom-[80px] inline-flex items-center gap-3 h-[54px] w-[54px] lg:w-auto justify-center lg:ps-1.5 lg:pe-5 rounded-full text-white cursor-pointer print:hidden"
      aria-label={LABEL[locale]}
    >
      <span className="noel-wheel-launcher-disc w-[42px] h-[42px] rounded-full flex items-center justify-center" aria-hidden="true">
        <svg viewBox="-20 -20 40 40" className="noel-wheel-launcher-icon w-[34px] h-[34px]">
          {Array.from({ length: 10 }).map((_, i) => {
            const a0 = (i * 36 - 90) * (Math.PI / 180);
            const a1 = ((i + 1) * 36 - 90) * (Math.PI / 180);
            return (
              <path
                key={i}
                d={`M0 0 L${18 * Math.cos(a0)} ${18 * Math.sin(a0)} A18 18 0 0 1 ${18 * Math.cos(a1)} ${18 * Math.sin(a1)} Z`}
                fill={['#b3122f', '#ffffff', '#560616'][i % 3]}
              />
            );
          })}
          <circle r="18.5" fill="none" stroke="#ffffff" strokeWidth="1.6" />
          <circle r="5" fill="#ffffff" stroke="#a50f2b" strokeWidth="1.6" />
        </svg>
      </span>
      <span className="hidden lg:inline text-[11px] font-extrabold uppercase tracking-[0.16em] whitespace-nowrap">{LABEL[locale]}</span>
    </Link>
  );
}
