'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { getNoelCopy } from './noelCopy';
import { useSeason } from './seasonalStore';

const WinterAmbience = dynamic(() => import('./WinterAmbience'), { ssr: false });

const COPY = {
  fr: {
    title: 'Commande confirmée',
    thanks: (n: string) => (n ? `Merci ${n} !` : 'Merci pour votre commande !'),
    line: 'Votre cadeau est entre de bonnes mains. Livraison 24/48h, paiement à la livraison.',
    order: 'N° de commande',
    cta: 'Voir ma commande',
    skip: 'Passer',
  },
  en: {
    title: 'Order confirmed',
    thanks: (n: string) => (n ? `Thank you, ${n}!` : 'Thank you for your order!'),
    line: 'Your gift is in good hands. Delivery in 24/48h, cash on delivery.',
    order: 'Order number',
    cta: 'View my order',
    skip: 'Skip',
  },
  ar: {
    title: 'تم تأكيد طلبك',
    thanks: (n: string) => (n ? `شكراً ${n}!` : 'شكراً على طلبك!'),
    line: 'هديتك في أيدٍ أمينة. التوصيل خلال 24/48 ساعة والدفع عند الاستلام.',
    order: 'رقم الطلب',
    cta: 'عرض طلبي',
    skip: 'تخطي',
  },
} as const;

/** 0 waiting · 1 the box falls · 2 ribbons untie · 3 lid wobbles · 4 lid flies, snow bursts · 5 ticket rises · 6 ticket settles */
type Phase = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const TIMELINE: [Phase, number][] = [
  [1, 150],
  [2, 1050],
  [3, 1550],
  [4, 2000],
  [5, 2150],
  [6, 3050],
];

type Flake = { x: number; y: number; fall: number; rot: number; size: number; delay: number; crystal: boolean };

function makeFlakes(n: number): Flake[] {
  return Array.from({ length: n }, (_, k) => {
    const a = (-90 + (Math.random() - 0.5) * 150) * (Math.PI / 180);
    const dist = 110 + Math.random() * 170;
    const crystal = k % 3 !== 0;
    return {
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist,
      fall: 90 + Math.random() * 120,
      rot: (Math.random() - 0.5) * 540,
      size: crystal ? 11 + Math.random() * 11 : 5 + Math.random() * 4,
      delay: Math.random() * 0.15,
      crystal,
    };
  });
}

const FLAKE = (
  <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
    <path d="M12 5.5l-2-2M12 5.5l2-2M12 18.5l-2 2M12 18.5l2 2M6.4 8.8l-2.7-.6M6.4 8.8l-.8 2.6M17.6 15.2l2.7.6M17.6 15.2l.8-2.6M6.4 15.2l-.8-2.6M6.4 15.2l-2.7.6M17.6 8.8l.8 2.6M17.6 8.8l2.7-.6" />
  </svg>
);

const EASE = [0.22, 1, 0.36, 1] as const;
/** How far the ticket comes down once the box is gone, to sit in the middle of the stage (see .ny-reveal-slot). */
const REST_Y = 110;

/**
 * "Les Fêtes NAY": when an order is confirmed during the event, a gift wrapped like the event
 * page falls into the snow, its satin ribbons untie, the lid flies off in a burst of snow and the
 * order ticket rises out of the box. Plays once per order; skippable; calm with reduced motion.
 */
export default function OrderGiftReveal({ locale, orderNumber, name }: { locale: string; orderNumber: string; name?: string }) {
  const season = useSeason();
  const reduce = useReducedMotion();
  const lang = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const c = COPY[lang];
  const t = getNoelCopy(locale, season);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>(0);
  const [flakes, setFlakes] = useState<Flake[]>([]);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const firstName = (name || '').trim().split(/\s+/)[0] || '';

  // Decide once the season is known: only during the event, only once per order.
  useEffect(() => {
    if (!season.active || !orderNumber) return;
    const key = `nay-fetes-reveal-${orderNumber}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* private mode: still play it */
    }
    const timers: number[] = [];
    timers.push(
      window.setTimeout(() => {
        setFlakes(reduce ? [] : makeFlakes(26));
        setOpen(true);
        if (reduce) setPhase(6);
      }, 0),
    );
    if (!reduce) TIMELINE.forEach(([p, at]) => timers.push(window.setTimeout(() => setPhase(p), at)));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [season.active, orderNumber, reduce]);

  const close = useCallback(() => setOpen(false), []);

  // Lock the page behind, close with Escape, focus the button once the ticket is out.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  useEffect(() => {
    if (phase === 6) ctaRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const untied = phase >= 2;
  const boxGone = phase >= 6;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="reveal"
          role="dialog"
          aria-modal="true"
          aria-label={c.title}
          className="ny-reveal fixed inset-0 z-[300] overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
          transition={{ duration: 0.35 }}
        >
          <WinterAmbience mode="contained" tone="dark" density={0.9} layer="back" />
          <span className="ny-reveal-ground" aria-hidden="true" />

          <button
            type="button"
            onClick={close}
            className="absolute top-4 end-4 z-[5] h-9 rounded-full bg-white/12 px-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/85 hover:bg-white/20 transition-colors cursor-pointer"
          >
            {c.skip}
          </button>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="ny-reveal-stage relative">
              {/* light from inside the box */}
              <motion.span
                className="ny-reveal-glow"
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.3 }}
                animate={phase >= 4 ? { opacity: [0, 0.95, 0], scale: [0.3, 1.35, 1.8] } : { opacity: 0, scale: 0.3 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
              />

              {/* the gift */}
              <motion.div
                className="ny-reveal-box"
                initial={{ y: reduce ? 0 : -640, rotate: reduce ? 0 : -7, opacity: reduce ? 0 : 1 }}
                animate={
                  boxGone
                    ? { y: 150, rotate: 0, opacity: 0, transition: { duration: 0.55, ease: [0.5, 0, 0.75, 0] } }
                    : phase >= 1
                      ? { y: 0, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 230, damping: 17, mass: 1.1 } }
                      : undefined
                }
              >
                {/* snow kicked up where it lands */}
                <motion.span
                  className="ny-reveal-puff"
                  aria-hidden="true"
                  initial={{ opacity: 0, scaleX: 0.3 }}
                  animate={phase >= 1 && !reduce ? { opacity: [0, 0.9, 0], scaleX: [0.3, 1.15, 1.5] } : undefined}
                  transition={{ duration: 0.8, delay: 0.42, ease: 'easeOut' }}
                />
                <div className="ny-reveal-body">
                  <motion.span
                    className="ny-reveal-rib ny-reveal-rib--v"
                    style={{ transformOrigin: '50% 100%' }}
                    animate={{ scaleY: untied ? 0 : 1 }}
                    transition={{ duration: 0.45, ease: [0.6, 0, 0.8, 0.4], delay: 0.08 }}
                  />
                  <motion.span
                    className="ny-reveal-rib ny-reveal-rib--h ny-reveal-rib--hl"
                    style={{ transformOrigin: '0% 50%' }}
                    animate={{ scaleX: untied ? 0 : 1 }}
                    transition={{ duration: 0.45, ease: [0.6, 0, 0.8, 0.4] }}
                  />
                  <motion.span
                    className="ny-reveal-rib ny-reveal-rib--h ny-reveal-rib--hr"
                    style={{ transformOrigin: '100% 50%' }}
                    animate={{ scaleX: untied ? 0 : 1 }}
                    transition={{ duration: 0.45, ease: [0.6, 0, 0.8, 0.4] }}
                  />
                </div>
                <motion.div
                  className="ny-reveal-lid"
                  animate={
                    phase >= 4
                      ? { y: -340, x: 110, rotate: 32, opacity: 0, transition: { duration: 0.85, ease: [0.25, 0.6, 0.35, 1] } }
                      : phase === 3
                        ? { y: [0, -12, 0, -7, 0], rotate: [0, -3, 2.5, -1.5, 0], transition: { duration: 0.45 } }
                        : { y: 0 }
                  }
                >
                  <motion.span
                    className="ny-reveal-rib ny-reveal-rib--v ny-reveal-rib--lid"
                    style={{ transformOrigin: '50% 0%' }}
                    animate={{ scaleY: untied ? 0 : 1 }}
                    transition={{ duration: 0.35, ease: [0.6, 0, 0.8, 0.4] }}
                  />
                </motion.div>
              </motion.div>

              {/* snow bursting out of the box */}
              {phase >= 4 && (
                <div className="ny-reveal-burst" aria-hidden="true">
                  {flakes.map((f, k) => (
                    <motion.span
                      key={k}
                      className={f.crystal ? 'ny-reveal-flake ny-reveal-flake--crystal' : 'ny-reveal-flake'}
                      style={{ width: f.size, height: f.size, marginLeft: -f.size / 2, marginTop: -f.size / 2 }}
                      initial={{ x: 0, y: 0, rotate: 0, scale: 0.3, opacity: 1 }}
                      animate={{
                        x: [0, f.x, f.x * 1.2],
                        y: [0, f.y, f.y + f.fall],
                        rotate: [0, f.rot * 0.6, f.rot],
                        scale: [0.3, 1, 0.8],
                        opacity: [1, 1, 0],
                      }}
                      transition={{ duration: 1.7, delay: f.delay, times: [0, 0.4, 1], ease: 'easeOut' }}
                    >
                      {f.crystal ? FLAKE : null}
                    </motion.span>
                  ))}
                </div>
              )}

              {/* the order ticket, rising out of the box */}
              <div className={`ny-reveal-slot ${boxGone ? 'is-free' : ''}`}>
                <motion.div
                  className="ny-reveal-card"
                  initial={reduce ? { y: REST_Y, scale: 1, opacity: 0 } : { y: 430, scale: 0.62, opacity: 1 }}
                  animate={
                    boxGone
                      ? { y: REST_Y, scale: 1, opacity: 1, transition: { duration: reduce ? 0.3 : 0.75, ease: EASE } }
                      : phase >= 5
                        ? { y: -8, scale: 0.66, opacity: 1, transition: { duration: 0.9, ease: EASE } }
                        : undefined
                  }
                >
                  <span className="noel-coupon-snow" aria-hidden="true" />
                  <div className="ny-reveal-top px-6 pt-7 pb-6 text-center">
                    <div className="mx-auto w-14 h-14 rounded-full bg-[#b5122f] flex items-center justify-center shadow-[0_10px_22px_-10px_rgba(120,8,30,0.9)]">
                      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <motion.path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          initial={{ pathLength: reduce ? 1 : 0 }}
                          animate={{ pathLength: boxGone ? 1 : 0 }}
                          transition={{ duration: 0.5, delay: reduce ? 0 : 0.45, ease: 'easeOut' }}
                        />
                      </svg>
                    </div>
                    <p className="mt-4 text-[10.5px] font-extrabold uppercase tracking-[0.24em] text-[#b5122f]">{t.eventName}</p>
                    <p className="mt-1.5 text-[25px] sm:text-[28px] font-extrabold uppercase leading-[1.02] tracking-[-0.03em] text-[#1c0a10]">{c.title}</p>
                    <p className="mt-2.5 text-[15px] font-bold text-[#1c0a10]">{c.thanks(firstName)}</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">{c.line}</p>
                  </div>
                  <div className="ny-reveal-stub px-6 pt-5 pb-6 text-center">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-white/70">{c.order}</p>
                    <p className="mt-1 text-[20px] font-extrabold tracking-[0.02em] text-white tabular-nums" dir="ltr">
                      {orderNumber}
                    </p>
                    <button
                      ref={ctaRef}
                      type="button"
                      onClick={close}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 h-12 rounded-full bg-[#ffffff] text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#a50f2b] hover:bg-[#fdf1f3] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#a50f2b]"
                    >
                      {c.cta}
                      <ArrowRight size={15} className="rtl:rotate-180" />
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
