'use client';

import { useCallback, useId, useState } from 'react';
import './newyear.css';

/* ---------------------------------------------------------------
   Hand-drawn glass ornaments: lit from the top-left, with a cast
   shadow on the wall behind, a metal cap, a hanging thread and a
   gentle pendulum swing. Hovering one gives it a small nudge.
   --------------------------------------------------------------- */

type Kind = 'red' | 'sky' | 'snow' | 'gold' | 'midnight' | 'ice' | 'pearl' | 'star' | 'flacon';

export type OrnamentSpec = {
  kind: Kind;
  /** Horizontal position inside the container, in %. */
  x: number;
  /** Thread length in px. */
  drop: number;
  /** Ornament radius / scale in px. */
  size: number;
  dur?: number;
  delay?: number;
  amp?: number;
};

type GlassKind = 'red' | 'sky' | 'snow' | 'gold' | 'midnight' | 'ice' | 'pearl';
const GLASS: Record<GlassKind, [string, string, string, string]> = {
  // highlight, light, base, rim — Fêtes NAY palette first (cardinal red, brand sky, snow white)
  red: ['#FFD9DE', '#E8445C', '#B5122F', '#5E0716'],
  sky: ['#FFFFFF', '#9BDBFA', '#0EA5E9', '#075985'],
  snow: ['#FFFFFF', '#FFFFFF', '#E4ECF3', '#9DB0C2'],
  gold: ['#FFF8E8', '#EAD7B0', '#B8996A', '#6E5634'],
  midnight: ['#8EA3C8', '#2C3B5C', '#0E1628', '#04070E'],
  ice: ['#FFFFFF', '#CDEBFA', '#5EB8E6', '#0B5E8C'],
  pearl: ['#FFFFFF', '#F4F2EE', '#D9D3C8', '#9C9384'],
};

function Cap({ y, w }: { y: number; w: number }) {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="#7D8A99" />
          <stop offset=".35" stopColor="#FFFFFF" />
          <stop offset=".6" stopColor="#C9D3DD" />
          <stop offset="1" stopColor="#6B7785" />
        </linearGradient>
      </defs>
      <circle cx="0" cy={y - 3.5} r="2.6" fill="none" stroke="#A9B4C0" strokeWidth="1.1" />
      <rect x={-w / 2} y={y} width={w} height="6" rx="1.2" fill={`url(#${id})`} />
      <rect x={-w / 2} y={y + 4.6} width={w} height="1.4" fill="#000" opacity=".18" />
    </g>
  );
}

function Bauble({ kind, r }: { kind: GlassKind; r: number }) {
  const id = useId();
  const [hi, light, base, rim] = GLASS[kind];
  return (
    <g>
      <defs>
        <radialGradient id={`${id}g`} cx="38%" cy="32%" r="72%">
          <stop offset="0" stopColor={hi} />
          <stop offset=".28" stopColor={light} />
          <stop offset=".72" stopColor={base} />
          <stop offset="1" stopColor={rim} />
        </radialGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <Cap y={-r - 4} w={r * 0.55} />
      <circle cx="0" cy="0" r={r} fill={`url(#${id}g)`} />
      {/* bounce light along the lower rim */}
      <path d={`M ${-r * 0.78} ${r * 0.35} A ${r} ${r} 0 0 0 ${r * 0.78} ${r * 0.35}`} fill="none" stroke={`url(#${id}b)`} strokeWidth={r * 0.12} strokeLinecap="round" />
      {/* specular highlight */}
      <ellipse cx={-r * 0.36} cy={-r * 0.4} rx={r * 0.26} ry={r * 0.15} fill="#fff" opacity=".78" transform={`rotate(-32 ${-r * 0.36} ${-r * 0.4})`} />
      <circle cx={r * 0.32} cy={-r * 0.52} r={r * 0.05} fill="#fff" opacity=".8" />
      {kind === 'red' && (
        // fine white frost band, like a hand-painted glass ornament
        <g opacity=".85">
          <ellipse cx="0" cy={r * 0.06} rx={r * 0.99} ry={r * 0.2} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth=".9" />
          <ellipse cx="0" cy={r * 0.06} rx={r * 0.99} ry={r * 0.32} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".6" strokeDasharray="1.2 2.4" />
        </g>
      )}
      {kind === 'sky' && (
        <path d={`M ${-r * 0.92} ${-r * 0.1} Q 0 ${r * 0.35} ${r * 0.92} ${-r * 0.1}`} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth=".9" />
      )}
      {kind === 'midnight' && (
        // thin champagne band, like an engraved glass ornament
        <ellipse cx="0" cy="0" rx={r} ry={r * 0.22} fill="none" stroke="#C9B79C" strokeOpacity=".55" strokeWidth=".9" />
      )}
    </g>
  );
}

function Star({ s }: { s: number }) {
  const id = useId();
  // four-point sparkle star with faceted shading
  const p = (k: number) => `0,${-s * k}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".5" stopColor="#DCEFFB" />
          <stop offset="1" stopColor="#5AA9D6" />
        </linearGradient>
      </defs>
      <circle cx="0" cy={-s - 3} r="2.2" fill="none" stroke="#A9B4C0" strokeWidth="1" />
      <path
        d={`M ${p(1)} C ${s * 0.12},${-s * 0.2} ${s * 0.2},${-s * 0.12} ${s},0 C ${s * 0.2},${s * 0.12} ${s * 0.12},${s * 0.2} 0,${s} C ${-s * 0.12},${s * 0.2} ${-s * 0.2},${s * 0.12} ${-s},0 C ${-s * 0.2},${-s * 0.12} ${-s * 0.12},${-s * 0.2} ${p(1)} Z`}
        fill={`url(#${id})`}
      />
      {/* facet: darker lower-right half */}
      <path d={`M 0,0 L ${s},0 C ${s * 0.2},${s * 0.12} ${s * 0.12},${s * 0.2} 0,${s} Z`} fill="#000" opacity=".14" />
      <path d={`M 0,0 L 0,${-s} C ${-s * 0.12},${-s * 0.2} ${-s * 0.2},${-s * 0.12} ${-s},0 Z`} fill="#fff" opacity=".28" />
    </g>
  );
}

/** A tiny glass perfume bottle: the Maison's signature ornament. */
function Flacon({ s }: { s: number }) {
  const id = useId();
  const w = s * 1.5;
  const h = s * 1.7;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="1">
          <stop offset="0" stopColor="#FF8A9A" />
          <stop offset=".2" stopColor="#E23A55" />
          <stop offset=".6" stopColor="#B5122F" />
          <stop offset="1" stopColor="#5E0716" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" stopColor="#6B7785" />
          <stop offset=".4" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#7D8A99" />
        </linearGradient>
      </defs>
      <circle cx="0" cy={-h / 2 - s * 0.62 - 3} r="2.4" fill="none" stroke="#A9B4C0" strokeWidth="1.1" />
      {/* cap */}
      <rect x={-s * 0.42} y={-h / 2 - s * 0.62} width={s * 0.84} height={s * 0.46} rx="1.6" fill={`url(#${id}c)`} />
      {/* neck */}
      <rect x={-s * 0.2} y={-h / 2 - s * 0.18} width={s * 0.4} height={s * 0.22} fill="#C9D3DD" />
      {/* body */}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={s * 0.22} fill={`url(#${id}g)`} />
      <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w * 0.16} height={h - 4} rx="1.5" fill="#fff" opacity=".42" />
      {/* label */}
      <rect x={-w * 0.3} y={-h * 0.08} width={w * 0.6} height={h * 0.3} rx="1" fill="#FFFFFF" opacity=".95" />
      <text x="0" y={h * 0.12} textAnchor="middle" fontSize={s * 0.34} fontFamily="Georgia, serif" letterSpacing=".6" fill="#B5122F" fontWeight="700">
        NAY
      </text>
    </g>
  );
}

function OrnamentGlyph({ kind, size }: { kind: Kind; size: number }) {
  if (kind === 'star') return <Star s={size} />;
  if (kind === 'flacon') return <Flacon s={size} />;
  return <Bauble kind={kind} r={size} />;
}

function Ornament({ spec, shadow }: { spec: OrnamentSpec; shadow: boolean }) {
  const [nudged, setNudged] = useState(false);
  const nudge = useCallback(() => {
    if (nudged) return;
    setNudged(true);
    window.setTimeout(() => setNudged(false), 2600);
  }, [nudged]);

  const pad = spec.size * 2.6;
  const width = pad * 2;
  const height = spec.drop + pad * 1.6;
  const cy = spec.drop + spec.size * (spec.kind === 'flacon' ? 1.3 : 1.1);

  return (
    <div
      className={`ny27-ornament ${nudged ? 'is-nudged' : ''}`}
      style={
        {
          left: `${spec.x}%`,
          width,
          height,
          marginLeft: -width / 2,
          '--dur': `${spec.dur ?? 6}s`,
          '--delay': `${spec.delay ?? 0}s`,
          '--amp': `${spec.amp ?? 2.2}deg`,
        } as React.CSSProperties
      }
    >
      <svg width={width} height={height} viewBox={`${-pad} 0 ${width} ${height}`} overflow="visible" aria-hidden="true">
        <line x1="0" y1="0" x2="0" y2={cy - spec.size - 6} stroke="#A9B4C0" strokeOpacity=".8" strokeWidth=".8" />
        {shadow && (
          // soft shadow cast on the wall behind, offset down-right
          <ellipse cx={spec.size * 0.7} cy={cy + spec.size * 1.1} rx={spec.size * 0.9} ry={spec.size * 0.34} fill="#0F172A" opacity=".07" style={{ filter: 'blur(4px)' }} />
        )}
        <g transform={`translate(0 ${cy})`}>
          <OrnamentGlyph kind={spec.kind} size={spec.size} />
        </g>
        {/* generous invisible hit area so the nudge is easy to trigger */}
        <rect
          x={-spec.size * 1.4}
          y={cy - spec.size * 1.6}
          width={spec.size * 2.8}
          height={spec.size * 3.2}
          fill="transparent"
          style={{ pointerEvents: 'all' }}
          onMouseEnter={nudge}
          onTouchStart={nudge}
        />
      </svg>
    </div>
  );
}

export default function NoelOrnaments({
  items,
  className = '',
  shadow = true,
}: {
  items: OrnamentSpec[];
  className?: string;
  shadow?: boolean;
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      {items.map((spec, i) => (
        <Ornament key={i} spec={spec} shadow={shadow} />
      ))}
    </div>
  );
}

/**
 * Hero composition, for a 240px-wide strip anchored to the product card's left edge and starting
 * 220px above the hero (threads run up behind the header). Left ornaments stay short so they
 * clear the headline; the long drops sit in the gap right next to the card.
 */
export const HERO_ORNAMENTS: OrnamentSpec[] = [
  { kind: 'red', x: 6, drop: 214, size: 14, dur: 6.4, amp: 2.4 },
  { kind: 'star', x: 26, drop: 196, size: 9, dur: 5.6, delay: -1, amp: 3 },
  { kind: 'sky', x: 44, drop: 238, size: 11, dur: 5.9, delay: -0.6, amp: 2.6 },
  { kind: 'flacon', x: 64, drop: 396, size: 14, dur: 7.2, delay: -2, amp: 1.6 },
  { kind: 'snow', x: 84, drop: 318, size: 18, dur: 6.8, delay: -3.4, amp: 1.8 },
];

/** Smaller trio for dark panels. */
export const PANEL_ORNAMENTS: OrnamentSpec[] = [
  { kind: 'snow', x: 18, drop: 110, size: 13, dur: 6.2, amp: 2.4 },
  { kind: 'star', x: 50, drop: 64, size: 9, dur: 5.4, delay: -1.2, amp: 3 },
  { kind: 'sky', x: 82, drop: 150, size: 15, dur: 6.9, delay: -2.6, amp: 2 },
];
