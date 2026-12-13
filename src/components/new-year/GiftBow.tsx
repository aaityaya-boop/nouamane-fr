import { useId } from 'react';

const TONES = {
  // white satin (opening of the website)
  white: { s: ['#ffffff', '#f2f6fa', '#c9d7e4'], f: ['#d6e1eb', '#aebfd0'], t: ['#f4f8fb', '#d2dee9'], line: '#b9c9d8' },
} as const;

/**
 * Satin bow in white tied where two gift ribbons cross. The knot sits at 42.7 % of the
 * height, so place it with `translate(-50%, -42.7%)` on the crossing point.
 * Gradient ids are unique per bow, so several bows can live on one page.
 */
export default function GiftBow({ className, tone = 'white' }: { className?: string; tone?: keyof typeof TONES }) {
  const c = TONES[tone];
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const satin = `${id}-satin`;
  const fold = `${id}-fold`;
  const tail = `${id}-tail`;
  return (
    <svg viewBox="-100 -64 200 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={satin} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.s[0]} />
          <stop offset="0.55" stopColor={c.s[1]} />
          <stop offset="1" stopColor={c.s[2]} />
        </linearGradient>
        <linearGradient id={fold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.f[0]} />
          <stop offset="1" stopColor={c.f[1]} />
        </linearGradient>
        <linearGradient id={tail} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.t[0]} />
          <stop offset="1" stopColor={c.t[1]} />
        </linearGradient>
      </defs>
      <g stroke={c.line} strokeWidth="0.8" strokeLinejoin="round">
        {/* tails */}
        <path d="M-6,6 C-16,30 -30,56 -46,80 L-33,76 L-26,86 C-14,60 -4,34 4,10 Z" fill={`url(#${tail})`} />
        <path d="M6,6 C16,30 30,56 46,80 L33,76 L26,86 C14,60 4,34 -4,10 Z" fill={`url(#${tail})`} />
        {/* loops */}
        <path d="M0,0 C-22,-40 -86,-58 -88,-14 C-89,18 -36,16 0,0 Z" fill={`url(#${satin})`} />
        <path d="M0,0 C22,-40 86,-58 88,-14 C89,18 36,16 0,0 Z" fill={`url(#${satin})`} />
        {/* inner fold of the loops */}
        <path d="M-6,-2 C-26,-26 -66,-36 -70,-14 C-60,-22 -30,-16 -6,-2 Z" fill={`url(#${fold})`} stroke="none" opacity="0.85" />
        <path d="M6,-2 C26,-26 66,-36 70,-14 C60,-22 30,-16 6,-2 Z" fill={`url(#${fold})`} stroke="none" opacity="0.85" />
        {/* knot */}
        <rect x="-14" y="-13" width="28" height="26" rx="8" fill={`url(#${satin})`} />
      </g>
      <path d="M-8,-8 C-4,-10 4,-10 8,-8" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
