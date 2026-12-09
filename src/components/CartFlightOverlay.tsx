'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ShoppingBag, Truck, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatMAD } from '@/lib/products';

const FREE_DELIVERY_THRESHOLD = 800;

export interface FlyToCartDetail {
  id: number;
  name: string;
  image?: string;
  price?: number;
  quantity?: number;
  size?: string;
  previousSubtotal?: number;
  newSubtotal?: number;
}

interface ActiveFlight {
  uid: number;
  name: string;
  image: string;
  quantity: number;
  previousSubtotal: number;
  newSubtotal: number;
  startX: number;
  startY: number;
  controlX: number;
  controlY: number;
  targetX: number;
  targetY: number;
  targetElementId: string | null;
  usesFloatingOrb: boolean;
}

interface ImpactEffect {
  uid: number;
  x: number;
  y: number;
  quantity: number;
}

interface ToastPayload {
  uid: number;
  name: string;
  image: string;
  quantity: number;
  size?: string;
  previousSubtotal: number;
  newSubtotal: number;
}

const FALLBACK_FLACON = '/images/flacon_dior_homme_intense.png';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function evalQuadBezier(
  t: number,
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number
) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0x + 2 * mt * t * p1x + t * t * p2x,
    y: mt * mt * p0y + 2 * mt * t * p1y + t * t * p2y,
  };
}

function FlightCapsule({
  flight,
  onImpact,
}: {
  flight: ActiveFlight;
  onImpact: (flight: ActiveFlight) => void;
}) {
  const capsuleRef = useRef<HTMLDivElement | null>(null);
  const popRingRef = useRef<HTMLDivElement | null>(null);
  const trail0Ref = useRef<HTMLDivElement | null>(null);
  const trail1Ref = useRef<HTMLDivElement | null>(null);
  const trail2Ref = useRef<HTMLDivElement | null>(null);
  const onImpactRef = useRef(onImpact);
  useEffect(() => {
    onImpactRef.current = onImpact;
  }, [onImpact]);

  useEffect(() => {
    let rafId = 0;
    const totalDuration = 680; // ms: 165ms pop-up lift + 515ms parabolic arc throw
    const popPhaseEnd = 0.24;
    const startTime = performance.now();
    const tiltDirection = flight.targetX >= flight.startX ? 1 : -1;
    let completed = false;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / totalDuration);

      const capsule = capsuleRef.current;
      const popRing = popRingRef.current;
      const trails = [trail0Ref.current, trail1Ref.current, trail2Ref.current];

      if (rawProgress <= popPhaseEnd) {
        // PHASE 1: Pop-Up Lift & Fragrance Halo right at the button
        const p = rawProgress / popPhaseEnd;
        const scale = 0.35 + 0.8 * easeOutBack(p);
        const liftY = -28 * easeInOutCubic(p);
        const opacity = Math.min(1, p * 3.2);

        if (capsule) {
          capsule.style.transform = `translate3d(${flight.startX}px, ${
            flight.startY + liftY
          }px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${(
            -8 *
            tiltDirection *
            p
          ).toFixed(2)}deg)`;
          capsule.style.opacity = opacity.toFixed(3);
        }

        if (popRing) {
          const ringScale = 0.6 + 1.55 * p;
          const ringOpacity = Math.max(0, (1 - p) * 0.72);
          popRing.style.transform = `translate3d(${flight.startX}px, ${flight.startY}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(
            3
          )})`;
          popRing.style.opacity = ringOpacity.toFixed(3);
        }

        trails.forEach((tr) => {
          if (tr) tr.style.opacity = '0';
        });
      } else {
        // PHASE 2: Smooth Quadratic Bézier Parabolic Throw Into the Cart
        const arcRaw = (rawProgress - popPhaseEnd) / (1 - popPhaseEnd);
        const t = easeInOutCubic(arcRaw);

        const liftStartY = flight.startY - 28;
        const pos = evalQuadBezier(
          t,
          flight.startX,
          liftStartY,
          flight.controlX,
          flight.controlY,
          flight.targetX,
          flight.targetY
        );

        const scale = 1.15 - 0.87 * Math.pow(t, 1.15);
        const rotate = (-8 + 26 * t) * tiltDirection;
        const opacity = arcRaw > 0.88 ? Math.max(0, (1 - arcRaw) / 0.12) : 1;

        if (capsule) {
          capsule.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(
            1
          )}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(
            2
          )}deg)`;
          capsule.style.opacity = opacity.toFixed(3);
        }

        if (popRing) {
          popRing.style.opacity = '0';
        }

        // 3 Delicate Cerulean Mist Trail Droplets staggered behind the capsule
        const lags = [0.055, 0.115, 0.175];
        trails.forEach((tr, idx) => {
          if (!tr) return;
          const lagT = t - lags[idx];
          if (lagT <= 0.01 || lagT >= 0.96) {
            tr.style.opacity = '0';
            return;
          }
          const trailPos = evalQuadBezier(
            lagT,
            flight.startX,
            liftStartY,
            flight.controlX,
            flight.controlY,
            flight.targetX,
            flight.targetY
          );
          const trailScale = (1 - idx * 0.22) * (1 - lagT * 0.45);
          const trailOpacity =
            (0.62 - idx * 0.16) * Math.sin(Math.min(1, lagT) * Math.PI);
          tr.style.transform = `translate3d(${trailPos.x.toFixed(1)}px, ${trailPos.y.toFixed(
            1
          )}px, 0) translate(-50%, -50%) scale(${trailScale.toFixed(3)})`;
          tr.style.opacity = Math.max(0, trailOpacity).toFixed(3);
        });
      }

      if (rawProgress < 1) {
        rafId = requestAnimationFrame(animate);
      } else if (!completed) {
        completed = true;
        onImpactRef.current(flight);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [flight]);

  return (
    <>
      {/* Origin Fragrance Spritz Halo */}
      <div
        ref={popRingRef}
        className="fixed top-0 left-0 w-16 h-16 rounded-full border-2 border-[#0ea5e9]/70 bg-sky-400/10 pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />

      {/* 3 Staggered Cerulean Mist Trail Particles */}
      <div
        ref={trail0Ref}
        className="fixed top-0 left-0 w-3 h-3 rounded-full bg-[#38bdf8] shadow-[0_0_12px_rgba(14,165,233,0.75)] pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />
      <div
        ref={trail1Ref}
        className="fixed top-0 left-0 w-2.5 h-2.5 rounded-full bg-[#0ea5e9] shadow-[0_0_10px_rgba(14,165,233,0.6)] pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />
      <div
        ref={trail2Ref}
        className="fixed top-0 left-0 w-2 h-2 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.5)] pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />

      {/* Luxury Glass Flacon Pop-Up Capsule */}
      <div
        ref={capsuleRef}
        className="fixed top-0 left-0 w-[66px] h-[66px] rounded-2xl bg-white border-2 border-[#0ea5e9]/85 shadow-[0_14px_34px_-6px_rgba(2,132,199,0.45),0_4px_12px_rgba(15,23,42,0.12)] flex items-center justify-center p-1.5 pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      >
        <img
          src={flight.image || FALLBACK_FLACON}
          alt={flight.name}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_FLACON;
          }}
          className="w-full h-full object-contain mix-blend-multiply rounded-lg"
        />
        <span className="absolute -top-2 -right-2 min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-br from-[#38bdf8] to-[#0284c7] text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white tabular-nums">
          +{flight.quantity}
        </span>
      </div>
    </>
  );
}

export default function CartFlightOverlay() {
  const pathname = usePathname();
  const locale = pathname?.split('/')[1] || 'fr';
  const isAr = locale === 'ar';
  const isEn = locale === 'en';
  const { getItemCount, getSubtotal } = useCart();
  const cartCount = getItemCount();
  const currentSubtotalRef = useRef(0);

  useEffect(() => {
    currentSubtotalRef.current = getSubtotal();
  });

  const [flights, setFlights] = useState<ActiveFlight[]>([]);
  const [impacts, setImpacts] = useState<ImpactEffect[]>([]);
  const [floatingOrb, setFloatingOrb] = useState<{ x: number; y: number; bouncing: boolean } | null>(
    null
  );
  const [toast, setToast] = useState<ToastPayload | null>(null);

  const lastPointerRef = useRef<{ x: number; y: number; time: number }>({
    x: 0,
    y: 0,
    time: 0,
  });
  const uidCounterRef = useRef(1);
  const orbTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeFlightsCountRef = useRef(0);

  // Track exact tap/click coordinates across the entire storefront
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button, [role="button"], a') as HTMLElement | null;
      if (btn) {
        const rect = btn.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          lastPointerRef.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            time: performance.now(),
          };
          return;
        }
      }
      lastPointerRef.current = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
      };
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, []);

  // Dismiss toast automatically if CartDrawer opens so UI stays uncluttered
  useEffect(() => {
    const onOpenCart = () => {
      setToast(null);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
    window.addEventListener('openCart', onOpenCart);
    return () => window.removeEventListener('openCart', onOpenCart);
  }, []);

  // Listen for every addToCart event
  useEffect(() => {
    const findVisibleCartTarget = () => {
      const candidates = ['mobile-cart-icon', 'header-cart-icon'];
      for (const id of candidates) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const isVisible =
          rect.width > 0 &&
          rect.height > 0 &&
          rect.bottom > 0 &&
          rect.top < window.innerHeight &&
          rect.right > 0 &&
          rect.left < window.innerWidth;
        if (isVisible) {
          return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            elementId: id,
            usesFloatingOrb: false,
          };
        }
      }

      // On mobile product pages where MobileTaskbar & desktop header cart are hidden,
      // spawn a sleek temporary Cerulean Cart Catch-Orb near top-right (or top-left in RTL)
      const orbX = isAr ? 44 : window.innerWidth - 44;
      const orbY = 86;
      return {
        x: orbX,
        y: orbY,
        elementId: null,
        usesFloatingOrb: true,
      };
    };

    const resolveOrigin = () => {
      const now = performance.now();
      if (now - lastPointerRef.current.time < 1200 && lastPointerRef.current.x > 0) {
        return { x: lastPointerRef.current.x, y: lastPointerRef.current.y };
      }
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && activeEl !== document.body) {
        const rect = activeEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      }
      return { x: window.innerWidth / 2, y: window.innerHeight * 0.65 };
    };

    const handleFlyToCart = (event: Event) => {
      const customEvent = event as CustomEvent<FlyToCartDetail>;
      const detail = customEvent.detail;
      if (!detail) return;

      const uid = uidCounterRef.current++;
      const cleanImage =
        detail.image && detail.image.trim() !== '' && !detail.image.includes('placeholder')
          ? detail.image
          : FALLBACK_FLACON;

      const addedAmount = (Number(detail.price) || 0) * (detail.quantity || 1);
      const prevSub =
        typeof detail.previousSubtotal === 'number'
          ? detail.previousSubtotal
          : currentSubtotalRef.current;
      const nextSub =
        typeof detail.newSubtotal === 'number' ? detail.newSubtotal : prevSub + addedAmount;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const target = findVisibleCartTarget();

      if (reducedMotion) {
        if (target.elementId) {
          const el = document.getElementById(target.elementId);
          if (el) {
            el.classList.remove('nay-cart-catch');
            void el.offsetWidth;
            el.classList.add('nay-cart-catch');
          }
        }
        setToast({
          uid,
          name: detail.name,
          image: cleanImage,
          quantity: detail.quantity || 1,
          size: detail.size,
          previousSubtotal: prevSub,
          newSubtotal: nextSub,
        });
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setToast(null), 3800);
        return;
      }

      const origin = resolveOrigin();
      const dx = target.x - origin.x;
      const dy = target.y - origin.y;
      const dist = Math.hypot(dx, dy);

      // Compute graceful upward-arching quadratic Bézier control point
      const arcLift = Math.max(90, Math.min(185, dist * 0.3));
      const horizontalCurve =
        dx >= 0
          ? -Math.min(48, Math.abs(dx) * 0.14)
          : Math.min(48, Math.abs(dx) * 0.14);
      const controlX = (origin.x + target.x) / 2 + horizontalCurve;
      const controlY = Math.max(36, Math.min(origin.y, target.y) - arcLift);

      if (target.usesFloatingOrb) {
        if (orbTimerRef.current) clearTimeout(orbTimerRef.current);
        setFloatingOrb({ x: target.x, y: target.y, bouncing: false });
      }

      activeFlightsCountRef.current += 1;
      setFlights((prev) => [
        ...prev,
        {
          uid,
          name: detail.name,
          image: cleanImage,
          quantity: detail.quantity || 1,
          previousSubtotal: prevSub,
          newSubtotal: nextSub,
          startX: origin.x,
          startY: origin.y,
          controlX,
          controlY,
          targetX: target.x,
          targetY: target.y,
          targetElementId: target.elementId,
          usesFloatingOrb: target.usesFloatingOrb,
        },
      ]);
    };

    window.addEventListener('nay:flyToCart', handleFlyToCart);
    return () => {
      window.removeEventListener('nay:flyToCart', handleFlyToCart);
    };
  }, [isAr]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (orbTimerRef.current) clearTimeout(orbTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleFlightImpact = (flight: ActiveFlight) => {
    // 1. Remove finished flight capsule
    setFlights((prev) => prev.filter((f) => f.uid !== flight.uid));
    activeFlightsCountRef.current = Math.max(0, activeFlightsCountRef.current - 1);

    // 2. Physically bounce the Cart target icon
    if (flight.targetElementId) {
      const targetEl = document.getElementById(flight.targetElementId);
      if (targetEl) {
        targetEl.classList.remove('nay-cart-catch');
        void targetEl.offsetWidth;
        targetEl.classList.add('nay-cart-catch');
        setTimeout(() => targetEl.classList.remove('nay-cart-catch'), 520);
      }
    } else if (flight.usesFloatingOrb) {
      setFloatingOrb((prev) => (prev ? { ...prev, bouncing: true } : null));
      if (orbTimerRef.current) clearTimeout(orbTimerRef.current);
      orbTimerRef.current = setTimeout(() => {
        if (activeFlightsCountRef.current === 0) {
          setFloatingOrb(null);
        }
      }, 650);
    }

    // 3. Spawn Cerulean Impact Ripple + Floating +1 Counter at landing point
    setImpacts((prev) => [
      ...prev,
      {
        uid: flight.uid,
        x: flight.targetX,
        y: flight.targetY,
        quantity: flight.quantity,
      },
    ]);
    setTimeout(() => {
      setImpacts((prev) => prev.filter((imp) => imp.uid !== flight.uid));
    }, 600);

    // 4. Show sleek confirmation card with animated Free-Delivery Progress Gauge
    const isProductPage = pathname?.includes('/product/');
    if (!isProductPage) {
      setToast({
        uid: flight.uid,
        name: flight.name,
        image: flight.image,
        quantity: flight.quantity,
        previousSubtotal: flight.previousSubtotal,
        newSubtotal: flight.newSubtotal,
      });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 3800);
    }
  };

  const addedLabel = isAr ? 'أضيف إلى السلة' : isEn ? 'Added to cart' : 'Ajouté au panier';
  const viewCartLabel = isAr ? 'السلة' : isEn ? 'View' : 'Voir';

  // Free delivery calculations for active toast
  const toastPrevPct = toast
    ? Math.min(100, Math.round((toast.previousSubtotal / FREE_DELIVERY_THRESHOLD) * 100))
    : 0;
  const toastNextPct = toast
    ? Math.min(100, Math.round((toast.newSubtotal / FREE_DELIVERY_THRESHOLD) * 100))
    : 0;
  const toastRemaining = toast ? Math.max(0, FREE_DELIVERY_THRESHOLD - toast.newSubtotal) : 0;
  const isToastFreeUnlocked = toast ? toastRemaining === 0 : false;
  const justUnlockedFree =
    toast ? toast.previousSubtotal < FREE_DELIVERY_THRESHOLD && toast.newSubtotal >= FREE_DELIVERY_THRESHOLD : false;

  return (
    <div className="fixed inset-0 pointer-events-none z-[120] overflow-hidden print:hidden">
      {/* Temporary Floating Cerulean Catch-Orb (when neither navbar nor taskbar cart is visible) */}
      <AnimatePresence>
        {floatingOrb && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: -12 }}
            animate={{
              opacity: 1,
              scale: floatingOrb.bouncing ? [1, 1.24, 0.92, 1.05, 1] : 1,
              y: 0,
            }}
            exit={{ opacity: 0, scale: 0.65, y: -10 }}
            transition={{ duration: floatingOrb.bouncing ? 0.42 : 0.22, ease: 'easeOut' }}
            style={{
              left: floatingOrb.x,
              top: floatingOrb.y,
              transform: 'translate(-50%, -50%)',
            }}
            className="fixed -translate-x-1/2 -translate-y-1/2 w-[54px] h-[54px] rounded-full bg-gradient-to-tr from-[#0284c7] via-[#0ea5e9] to-[#38bdf8] text-white shadow-[0_12px_28px_-4px_rgba(2,132,199,0.55)] ring-[3px] ring-white flex items-center justify-center"
          >
            <ShoppingBag size={21} strokeWidth={2.2} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#111827] text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white tabular-nums">
                {cartCount > 9 ? '9+' : cartCount}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Flying Flacon Capsules */}
      {flights.map((flight) => (
        <FlightCapsule key={flight.uid} flight={flight} onImpact={handleFlightImpact} />
      ))}

      {/* Impact Ripple Rings & Floating +1 Counters */}
      {impacts.map((imp) => (
        <React.Fragment key={imp.uid}>
          <div
            className="fixed top-0 left-0 w-14 h-14 rounded-full border-2 border-[#0ea5e9] bg-sky-400/15 nay-cart-ripple pointer-events-none"
            style={{ left: imp.x, top: imp.y }}
          />
          <div
            className="fixed top-0 left-0 px-2 py-0.5 rounded-full bg-[#0ea5e9] text-white text-[11px] font-extrabold shadow-md nay-cart-float-plus pointer-events-none tabular-nums"
            style={{ left: imp.x, top: imp.y - 18 }}
          >
            +{imp.quantity}
          </div>
        </React.Fragment>
      ))}

      {/* Sleek Luxury Confirmation Card with Animated Free-Delivery Gauge */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.uid}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="pointer-events-auto fixed left-1/2 -translate-x-1/2 bottom-[88px] lg:bottom-auto lg:top-[84px] lg:left-auto lg:translate-x-0 lg:right-6 w-[calc(100%-28px)] max-w-[356px]"
          >
            <div className="bg-white/96 backdrop-blur-xl border border-[#E5E0D6] shadow-[0_18px_42px_-12px_rgba(15,23,42,0.2),0_0_0_1px_rgba(14,165,233,0.14)] rounded-2xl p-3 space-y-2.5">
              {/* Row 1: Added Perfume & View CTA */}
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F9F8F4] border border-[#ECE8DF] relative overflow-hidden shrink-0 p-1 flex items-center justify-center">
                    <img
                      src={toast.image}
                      alt={toast.name}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_FLACON;
                      }}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0284c7] leading-none">
                      <Check size={11} strokeWidth={3} className="shrink-0" />
                      <span>{addedLabel}</span>
                    </div>
                    <p className="text-[12.5px] font-bold text-[#111827] truncate mt-0.5">
                      {toast.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Link
                    href={`/${locale}/cart`}
                    onClick={() => setToast(null)}
                    className="h-8 px-3 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] hover:from-[#0284c7] hover:to-[#0369a1] text-white text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shadow-xs transition active:scale-95"
                  >
                    <span>{viewCartLabel}</span>
                    <ArrowRight size={12} className="rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    aria-label="Fermer"
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              {/* Row 2: Animated Free-Delivery Loading Gauge */}
              <div className="pt-2.5 border-t border-[#F0ECE3] space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isToastFreeUnlocked ? (
                      <motion.span
                        initial={justUnlockedFree ? { scale: 0.6 } : false}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                        className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs"
                      >
                        <Check size={10} strokeWidth={3} />
                      </motion.span>
                    ) : (
                      <Truck size={13} className="text-[#0ea5e9] shrink-0" />
                    )}

                    {isToastFreeUnlocked ? (
                      <span className="font-bold text-emerald-700 truncate">
                        {isAr
                          ? 'توصيل مجاني مفعل في كل المغرب!'
                          : isEn
                          ? 'Free delivery unlocked across Morocco!'
                          : 'Livraison gratuite débloquée !'}
                      </span>
                    ) : (
                      <span className="font-medium text-slate-600 truncate">
                        {isAr ? (
                          <>
                            أضف{' '}
                            <strong className="font-bold text-[#0284c7] tabular-nums">
                              {formatMAD(toastRemaining)}
                            </strong>{' '}
                            للتوصيل المجاني
                          </>
                        ) : isEn ? (
                          <>
                            Add{' '}
                            <strong className="font-bold text-[#0284c7] tabular-nums">
                              {formatMAD(toastRemaining)}
                            </strong>{' '}
                            for free delivery
                          </>
                        ) : (
                          <>
                            Plus que{' '}
                            <strong className="font-bold text-[#0284c7] tabular-nums">
                              {formatMAD(toastRemaining)}
                            </strong>{' '}
                            · Livraison offerte
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  {isToastFreeUnlocked ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] font-bold uppercase tracking-wider shrink-0 whitespace-nowrap">
                      {isAr ? 'مجاني' : isEn ? 'Free' : 'Offerte'}
                    </span>
                  ) : (
                    <span className="text-[10.5px] font-bold text-[#0284c7] tabular-nums shrink-0 whitespace-nowrap">
                      {toastNextPct}%
                    </span>
                  )}
                </div>

                {/* Animated Progress Track with Cerulean Shimmer & Gliding Tip */}
                <div className="relative w-full h-2 rounded-full bg-[#EFECE4] overflow-hidden">
                  <motion.div
                    key={`delivery-bar-${toast.uid}`}
                    initial={{ width: `${Math.max(4, toastPrevPct)}%` }}
                    animate={{ width: `${Math.max(6, toastNextPct)}%` }}
                    transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative h-full rounded-full overflow-hidden ${
                      isToastFreeUnlocked
                        ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400'
                        : 'bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-[#0284c7]'
                    }`}
                  >
                    {/* Crisp Light Sweep Shimmer */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent nay-progress-shimmer"
                    />
                  </motion.div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
