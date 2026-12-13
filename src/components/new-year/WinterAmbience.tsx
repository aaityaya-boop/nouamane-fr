'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion, useSnowPreference } from './snowPreference';

/** 0 dust (far) · 1 soft flake · 2 crystal · 3 out-of-focus bokeh (closest). */
type Kind = 0 | 1 | 2 | 3;

type Flake = {
  kind: Kind;
  x: number;
  y: number;
  size: number; // drawn diameter, px
  vy: number; // fall speed, px/s
  vx: number; // push from the cursor, decays
  depth: number; // 0 far → 1 near: wind and parallax strength
  sway: number;
  freq: number;
  phase: number;
  alpha: number;
  rot: number;
  spin: number;
};

interface WinterAmbienceProps {
  /**
   * 'page': fixed over the whole viewport, fades as the visitor scrolls into the catalogue.
   * 'contained': fills its positioned parent (e.g. a hero), always full strength.
   */
  mode?: 'page' | 'contained';
  /** Flake density multiplier. */
  density?: number;
  /** Draw a soft winter light at the top of the viewport (page mode only). */
  frost?: boolean;
  /** Flake colour: 'light' for white/pale backgrounds, 'dark' for red or dark ones. */
  tone?: 'light' | 'dark';
  /**
   * Which depth layers to draw. 'back' = dust, flakes and crystals (put it behind content),
   * 'front' = a few large out-of-focus flakes and crystals (put it over content for depth),
   * 'all' = everything on one canvas.
   */
  layer?: 'all' | 'back' | 'front';
  /** Flakes drift away from the cursor. */
  interactive?: boolean;
  className?: string;
}

const COLORS = {
  dark: { core: [255, 255, 255], halo: [206, 230, 250] },
  light: { core: [150, 186, 222], halo: [186, 212, 238] },
} as const;

const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function sprite(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  draw(c, size);
  return cv;
}

/**
 * Layered snowfall on a canvas: fine far-away dust, soft flakes, slowly turning six-armed
 * crystals that catch the light, and large out-of-focus flakes drifting close to the
 * "lens". A changing breeze moves the near layers more than the far ones, and flakes drift
 * away from the cursor. No pointer events, paused when hidden or off screen, off for
 * visitors who ask for reduced motion or switch the snow off.
 */
export default function WinterAmbience({
  mode = 'page',
  density = 1,
  frost = true,
  tone,
  layer = 'all',
  interactive = true,
  className = '',
}: WinterAmbienceProps) {
  const flakeTone = tone ?? (mode === 'page' ? 'light' : 'dark');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [snowOn] = useSnowPreference();
  const active = snowOn && !reduced;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const col = COLORS[flakeTone];

    // ---- sprites -------------------------------------------------------------------
    const dot = sprite(64, (c, S) => {
      const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, rgba(col.core, 1));
      g.addColorStop(0.32, rgba(col.core, 0.9));
      g.addColorStop(0.62, rgba(col.halo, 0.32));
      g.addColorStop(1, rgba(col.halo, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, S, S);
    });
    // Out-of-focus flake: soft disc with a slightly brighter rim, like a lens bokeh.
    const bokeh = sprite(128, (c, S) => {
      const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, rgba(col.core, 0.55));
      g.addColorStop(0.7, rgba(col.core, 0.42));
      g.addColorStop(0.86, rgba(col.core, 0.62));
      g.addColorStop(0.94, rgba(col.halo, 0.22));
      g.addColorStop(1, rgba(col.halo, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, S, S);
    });
    // Six-armed crystal with side branches and a faint glow.
    const crystal = sprite(112, (c, S) => {
      c.translate(S / 2, S / 2);
      c.strokeStyle = rgba(col.core, 1);
      c.fillStyle = rgba(col.core, 1);
      c.lineCap = 'round';
      c.shadowColor = rgba(col.halo, 0.9);
      c.shadowBlur = 7;
      const arm = S * 0.38;
      for (let k = 0; k < 6; k++) {
        c.rotate(Math.PI / 3);
        c.lineWidth = S * 0.032;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -arm);
        c.stroke();
        c.lineWidth = S * 0.024;
        for (const [at, len] of [
          [0.42, 0.24],
          [0.7, 0.17],
        ] as const) {
          const y = -arm * at;
          const l = arm * len;
          c.beginPath();
          c.moveTo(0, y);
          c.lineTo(-l * 0.8, y - l);
          c.moveTo(0, y);
          c.lineTo(l * 0.8, y - l);
          c.stroke();
        }
      }
      c.beginPath();
      c.arc(0, 0, S * 0.05, 0, Math.PI * 2);
      c.fill();
    });

    // ---- state ---------------------------------------------------------------------
    let width = 0;
    let height = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = performance.now();
    let running = false;
    const pointer = { x: -9999, y: -9999, active: false };

    const pickKind = (): Kind => {
      const r = Math.random();
      if (layer === 'front') return r < 0.72 ? 3 : 2;
      if (layer === 'back') return r < 0.5 ? 0 : r < 0.9 ? 1 : 2;
      return r < 0.46 ? 0 : r < 0.84 ? 1 : r < 0.94 ? 2 : 3;
    };

    const makeFlake = (anywhere: boolean, kind: Kind = pickKind()): Flake => {
      const rnd = Math.random;
      const spec =
        kind === 0
          ? { size: 2 + rnd() * 2.2, vy: 10 + rnd() * 8, depth: 0.3, alpha: 0.35 + rnd() * 0.3 }
          : kind === 1
            ? { size: 5 + rnd() * 4.5, vy: 18 + rnd() * 12, depth: 0.6, alpha: 0.6 + rnd() * 0.3 }
            : kind === 2
              ? { size: 11 + rnd() * 9, vy: 22 + rnd() * 14, depth: 0.85, alpha: 0.55 + rnd() * 0.35 }
              : { size: 26 + rnd() * 30, vy: 32 + rnd() * 18, depth: 1, alpha: 0.07 + rnd() * 0.11 };
      return {
        kind,
        x: rnd() * width,
        y: anywhere ? rnd() * height : -spec.size - rnd() * 60,
        size: spec.size,
        vy: spec.vy,
        vx: 0,
        depth: spec.depth,
        sway: 5 + rnd() * 16 * spec.depth,
        freq: 0.2 + rnd() * 0.45,
        phase: rnd() * Math.PI * 2,
        alpha: spec.alpha,
        rot: rnd() * Math.PI * 2,
        spin: (rnd() - 0.5) * 0.8,
      };
    };

    const resize = () => {
      const rect = mode === 'page' ? { width: window.innerWidth, height: window.innerHeight } : wrap.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      const base = layer === 'front' ? (width * height) / 90000 : (width * height) / 10500;
      const target = Math.round(Math.min(layer === 'front' ? 18 : 150, Math.max(layer === 'front' ? 5 : 32, base)) * density);
      if (flakes.length > target) flakes.length = target;
      while (flakes.length < target) flakes.push(makeFlake(true));
      // Far layers first so near flakes are drawn on top; a respawn keeps its kind.
      flakes.sort((a, b) => a.kind - b.kind);
    };

    const applyScrollFade = () => {
      if (mode !== 'page') return;
      const vh = window.innerHeight || 800;
      const o = Math.max(0.28, 1 - window.scrollY / (vh * 1.6));
      wrap.style.opacity = o.toFixed(3);
    };

    // A breeze that rises and falls, built from a few slow waves.
    const wind = (t: number) => 9 * Math.sin(t * 0.11) + 6 * Math.sin(t * 0.29 + 1.3) + 3 * Math.sin(t * 0.71 + 0.4);

    const R = 130; // cursor influence radius, px

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const w = wind(t);
      const decay = Math.exp(-2.4 * dt);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (pointer.active && f.kind !== 0) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R && d2 > 1) {
            const d = Math.sqrt(d2);
            const push = (1 - d / R) * 420 * f.depth * dt;
            f.vx += (dx / d) * push;
            f.y += (dy / d) * push * 0.25;
          }
        }
        f.vx *= decay;
        f.x += (w * f.depth + f.vx) * dt;
        f.y += f.vy * dt;
        f.rot += f.spin * dt;

        if (f.y - f.size > height) {
          flakes[i] = makeFlake(false, f.kind);
          continue;
        }
        if (f.x < -60) f.x += width + 120;
        else if (f.x > width + 60) f.x -= width + 120;

        const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
        const s = f.size;
        if (f.kind === 2) {
          // Crystals turn slowly and catch the light now and then.
          ctx.globalAlpha = f.alpha * (0.72 + 0.28 * Math.sin(t * 1.7 + f.phase));
          const c = Math.cos(f.rot) * dpr;
          const sn = Math.sin(f.rot) * dpr;
          ctx.setTransform(c, sn, -sn, c, x * dpr, f.y * dpr);
          ctx.drawImage(crystal, -s / 2, -s / 2, s, s);
        } else {
          ctx.globalAlpha = f.alpha;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(f.kind === 3 ? bokeh : dot, x - s / 2, f.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    // Run only while the tab is visible and (contained mode) the block is on screen.
    let inView = mode === 'page';
    const refresh = () => {
      const shouldRun = !document.hidden && inView;
      if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (shouldRun && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const io =
      mode === 'contained'
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting && entry.boundingClientRect.width > 0;
            refresh();
          })
        : null;
    io?.observe(wrap);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = mode === 'page' ? { left: 0, top: 0 } : wrap.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    resize();
    applyScrollFade();
    refresh();

    const ro = mode === 'contained' ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', applyScrollFade, { passive: true });
    document.addEventListener('visibilitychange', refresh);
    if (interactive) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', applyScrollFade);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [active, mode, density, flakeTone, layer, interactive]);

  if (!active) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={
        (mode === 'page'
          ? 'pointer-events-none fixed inset-0 z-[35] print:hidden transition-opacity duration-300'
          : 'pointer-events-none absolute inset-0 z-[1] overflow-hidden') + (className ? ` ${className}` : '')
      }
    >
      {mode === 'page' && frost && (
        <div
          className="absolute inset-x-0 top-0 h-[38vh]"
          style={{
            background:
              'radial-gradient(120% 100% at 50% 0%, rgba(206,224,240,0.32) 0%, rgba(206,224,240,0.10) 45%, rgba(206,224,240,0) 75%)',
          }}
        />
      )}
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
