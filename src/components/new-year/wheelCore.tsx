'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { WHEEL_PRIZES, prizeLines } from '@/lib/luckyWheelPrizes';

/* Shared pieces of "La roue des Fêtes": the dial, its spin animation and the win effect. */

export const N = WHEEL_PRIZES.length;
const SEG = 360 / N;
const R = 146;
const FILL = ['url(#nw-red)', 'url(#nw-pearl)', 'url(#nw-wine)'];
const INK = ['#ffffff', '#a50f2b', '#ffffff'];

function point(angleFromTop: number, r: number): [number, number] {
  const a = ((angleFromTop - 90) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
}

function wedge(i: number, r = R): string {
  const [x0, y0] = point(i * SEG, r);
  const [x1, y1] = point((i + 1) * SEG, r);
  return `M0 0 L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

/** Rotation that puts prize i under the pointer. */
export const restAngle = (i: number) => 360 - (i * SEG + SEG / 2);

/** The rotating face: a fine-watch dial in red lacquer, ivory and wine, set in a white bezel. */
export function WheelFace({ locale, winner }: { locale: string; winner: number | null }) {
  return (
    <svg viewBox="-170 -170 340 340" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="nw-red" cx="0" cy="0" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.25" stopColor="#d7193f" />
          <stop offset="0.7" stopColor="#ad102d" />
          <stop offset="1" stopColor="#860b22" />
        </radialGradient>
        <radialGradient id="nw-pearl" cx="0" cy="0" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.25" stopColor="#ffffff" />
          <stop offset="0.75" stopColor="#f8f5f1" />
          <stop offset="1" stopColor="#ebe4dc" />
        </radialGradient>
        <radialGradient id="nw-wine" cx="0" cy="0" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.25" stopColor="#7a0c22" />
          <stop offset="0.7" stopColor="#550617" />
          <stop offset="1" stopColor="#38030e" />
        </radialGradient>
        <linearGradient id="nw-bezel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#f6f2ee" />
          <stop offset="0.7" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e2dad2" />
        </linearGradient>
        <linearGradient id="nw-band" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8122f" />
          <stop offset="1" stopColor="#6e0a1d" />
        </linearGradient>
      </defs>

      {/* white bezel and a plain red band */}
      <circle r="167" fill="url(#nw-bezel)" />
      <circle r="167" fill="none" stroke="#3a020c" strokeOpacity="0.18" strokeWidth="1" />
      <circle r="157" fill="url(#nw-band)" />

      {WHEEL_PRIZES.map((p, i) => {
        const c = i % 3;
        const lines = prizeLines(p, locale);
        const words = p.kind === 'free_shipping';
        return (
          <g key={p.id}>
            <path d={wedge(i)} fill={FILL[c]} />
            <g transform={`rotate(${i * SEG + SEG / 2})`} fill={INK[c]} textAnchor="middle" style={{ fontFamily: 'var(--font-sans)' }}>
              {words ? (
                <>
                  <text y="-112" fontSize="9.5" fontWeight={800} letterSpacing="1.1">{lines[0]}</text>
                  <text y="-99" fontSize="9.5" fontWeight={800} letterSpacing="1.1">{lines[1]}</text>
                </>
              ) : (
                <>
                  <text y="-104" fontSize="23" fontWeight={800} letterSpacing="-1" direction="ltr">{lines[0]}</text>
                  {lines[1] && <text y="-89" fontSize="8.5" fontWeight={700} letterSpacing="2" opacity="0.8">{lines[1]}</text>}
                </>
              )}
            </g>
          </g>
        );
      })}

      {/* white dividers and a white rim around the dial */}
      {WHEEL_PRIZES.map((p, i) => {
        const [x0, y0] = point(i * SEG, 46);
        const [x1, y1] = point(i * SEG, R);
        return <line key={p.id} x1={x0.toFixed(2)} y1={y0.toFixed(2)} x2={x1.toFixed(2)} y2={y1.toFixed(2)} stroke="#ffffff" strokeWidth="1.8" />;
      })}
      <circle r={R + 0.6} fill="none" stroke="#ffffff" strokeWidth="2.4" />

      {/* the winning slice stays lit, the others dim */}
      {winner !== null && (
        <g className="noel-wheel-win">
          {WHEEL_PRIZES.map((p, i) => (i === winner ? null : <path key={p.id} d={wedge(i)} fill="#14000a" opacity="0.45" />))}
          <path d={wedge(winner, R - 1)} fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

export function useCountdown(to: string | null): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!to) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [to]);
  if (!to) return '';
  const left = Math.max(0, Date.parse(to) - now);
  const h = Math.floor(left / 3.6e6);
  const m = Math.floor((left % 3.6e6) / 6e4);
  const s = Math.floor((left % 6e4) / 1000);
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Snow bursting out of the wheel when it stops. */
export function burstSnow(layer: HTMLDivElement | null) {
  if (!layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ring = document.createElement('span');
  ring.className = 'noel-wheel-ring';
  layer.appendChild(ring);
  ring.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.25)', opacity: 0.9 },
      { transform: 'translate(-50%, -50%) scale(1.35)', opacity: 0 },
    ],
    { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  ).onfinish = () => ring.remove();

  for (let k = 0; k < 34; k++) {
    const bit = document.createElement('span');
    const crystal = k % 3 === 0;
    bit.className = crystal ? 'noel-wheel-flake noel-wheel-flake--crystal' : 'noel-wheel-flake';
    const size = crystal ? 10 + Math.random() * 8 : 3 + Math.random() * 5;
    bit.style.width = `${size}px`;
    bit.style.height = `${size}px`;
    layer.appendChild(bit);
    const angle = (k / 34) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 120 + Math.random() * 150;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    bit.animate(
      [
        { transform: 'translate(-50%, -50%) translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${Math.random() * 240}deg)`, opacity: 0.95, offset: 0.55 },
        { transform: `translate(-50%, -50%) translate(${dx * 1.1}px, ${dy * 1.1 + 90}px) rotate(${Math.random() * 360}deg)`, opacity: 0 },
      ],
      { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
    ).onfinish = () => bit.remove();
  }
}


export type WheelSpinner = {
  faceRef: RefObject<HTMLDivElement | null>;
  pointerRef: RefObject<HTMLDivElement | null>;
  burstRef: RefObject<HTMLDivElement | null>;
  setAngle: (a: number, blur?: number) => void;
  spinTo: (index: number) => Promise<void>;
  burst: () => void;
};

/** Turns the dial: motion blur while it is fast, a flick of the pointer on every slice. */
export function useWheelSpinner(): WheelSpinner {
  const faceRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);

  const setAngle = useCallback((a: number, blur = 0) => {
    angleRef.current = a;
    if (faceRef.current) {
      faceRef.current.style.transform = `rotate(${a}deg)`;
      faceRef.current.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '';
    }
  }, []);

  const spinTo = useCallback(
    (index: number) =>
      new Promise<void>((resolve) => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const start = angleRef.current;
        const jitter = (Math.random() - 0.5) * SEG * 0.56;
        const goal = (((restAngle(index) + jitter) % 360) + 360) % 360;
        const end = start - (start % 360) + (reduce ? 360 : 360 * 8) + goal;
        const duration = reduce ? 700 : 6400;
        const t0 = performance.now();
        let prev = start;
        let lastTick = Math.floor(start / SEG);
        const frame = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          const a = start + (end - start) * (1 - Math.pow(1 - p, 4));
          const speed = Math.abs(a - prev);
          prev = a;
          setAngle(a, reduce ? 0 : Math.min(2.2, speed * 0.09));
          const tick = Math.floor(a / SEG);
          if (tick !== lastTick) {
            lastTick = tick;
            if (!reduce)
              pointerRef.current?.animate([{ transform: 'translateX(-50%) rotate(-24deg)' }, { transform: 'translateX(-50%) rotate(0deg)' }], {
                duration: 180,
                easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)',
              });
          }
          if (p < 1) requestAnimationFrame(frame);
          else {
            setAngle(end);
            resolve();
          }
        };
        requestAnimationFrame(frame);
      }),
    [setAngle]
  );

  const burst = useCallback(() => burstSnow(burstRef.current), []);
  return { faceRef, pointerRef, burstRef, setAngle, spinTo, burst };
}

/** The whole dial: turning face, fixed glass, NAY hub and pointer. Size it with className. */
export function WheelDial({
  faceRef,
  pointerRef,
  burstRef,
  locale,
  winner,
  className = '',
}: {
  faceRef: RefObject<HTMLDivElement | null>;
  pointerRef: RefObject<HTMLDivElement | null>;
  burstRef: RefObject<HTMLDivElement | null>;
  locale: string;
  winner: number | null;
  className?: string;
}) {
  return (
    <div className={`relative aspect-square ${className}`} dir="ltr">
      <div className="noel-wheel-shadow absolute inset-[3%] rounded-full" aria-hidden="true" />
      <div ref={faceRef} className="absolute inset-0 will-change-transform">
        <WheelFace locale={locale} winner={winner} />
      </div>
      <div className="noel-wheel-hub absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[25%] aspect-square rounded-full flex items-center justify-center" aria-hidden="true">
        <span
          className="block w-[64%] h-[30%] bg-[#a50f2b]"
          style={{
            maskImage: 'url("/images/nay/nay-logo-tight.png")',
            WebkitMaskImage: 'url("/images/nay/nay-logo-tight.png")',
            maskSize: 'contain',
            WebkitMaskSize: 'contain',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        />
      </div>
      <div ref={pointerRef} className="absolute left-1/2 -top-[5%] w-[12%] z-[2]" style={{ transform: 'translateX(-50%)', transformOrigin: '50% 30%' }} aria-hidden="true">
        <svg viewBox="0 0 44 60" className="w-full drop-shadow-[0_8px_10px_rgba(20,0,6,0.55)]">
                    <defs>
                      <linearGradient id="nw-pin" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#ffffff" />
                        <stop offset="0.6" stopColor="#f4efea" />
                        <stop offset="1" stopColor="#ddd4cb" />
                      </linearGradient>
                      <linearGradient id="nw-gem" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#e11d48" />
                        <stop offset="1" stopColor="#8a0b22" />
                      </linearGradient>
                    </defs>
                    <path d="M22 58 L5 21 Q3 4 22 3 Q41 4 39 21 Z" fill="url(#nw-pin)" stroke="#4a0614" strokeOpacity="0.35" strokeWidth="1" strokeLinejoin="round" />
                    <path d="M22 47 L13 23 Q13 14 22 13 Q31 14 31 23 Z" fill="url(#nw-gem)" />
                  </svg>
      </div>
      <div ref={burstRef} className="absolute left-1/2 top-1/2 w-0 h-0 z-[3] pointer-events-none" aria-hidden="true" />
    </div>
  );
}
