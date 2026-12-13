'use client';

import { useEffect } from 'react';

/** A six-armed snowflake, drawn small for the burst. */
const FLAKE_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M12 5.5l-2-2M12 5.5l2-2M12 18.5l-2 2M12 18.5l2 2M6.4 8.8l-2.7-.6M6.4 8.8l-.8 2.6M17.6 15.2l2.7.6M17.6 15.2l.8-2.6M6.4 15.2l-.8-2.6M6.4 15.2l-2.7.6M17.6 8.8l.8 2.6M17.6 8.8l2.7-.6"/></svg>';

/** Frost spreads across the button from the click point, then melts away. */
function freeze(btn: HTMLElement, x: number, y: number) {
  const r = btn.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'ny-frost';
  el.style.left = `${r.left}px`;
  el.style.top = `${r.top}px`;
  el.style.width = `${r.width}px`;
  el.style.height = `${r.height}px`;
  el.style.borderRadius = getComputedStyle(btn).borderRadius;
  el.style.setProperty('--x', `${x - r.left}px`);
  el.style.setProperty('--y', `${y - r.top}px`);
  document.body.appendChild(el);
  el.addEventListener('animationend', () => el.remove(), { once: true });
  window.setTimeout(() => el.remove(), 1600);
}

/** A ring of cold air and a burst of snowflakes that fly out and drift down. */
function burst(x: number, y: number) {
  const ring = document.createElement('span');
  ring.className = 'ny-snow-ring';
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  document.body.appendChild(ring);
  ring.addEventListener('animationend', () => ring.remove(), { once: true });
  window.setTimeout(() => ring.remove(), 1200);

  const n = 16;
  for (let k = 0; k < n; k++) {
    const p = document.createElement('span');
    const crystal = k % 3 !== 0;
    const size = crystal ? 9 + Math.random() * 9 : 4 + Math.random() * 3;
    p.className = crystal ? 'ny-snow-bit ny-snow-bit--crystal' : 'ny-snow-bit';
    p.style.left = `${x - size / 2}px`;
    p.style.top = `${y - size / 2}px`;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    if (crystal) p.innerHTML = FLAKE_SVG;
    document.body.appendChild(p);

    // Mostly upwards and outwards, then down with a little gravity.
    const a = (-90 + (Math.random() - 0.5) * 200) * (Math.PI / 180);
    const dist = 45 + Math.random() * 85;
    const dx = Math.cos(a) * dist;
    const dy = Math.sin(a) * dist;
    const rot = (Math.random() - 0.5) * 540;
    const fall = 40 + Math.random() * 50;
    const anim = p.animate(
      [
        { transform: 'translate(0,0) rotate(0deg) scale(0.3)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${rot * 0.6}deg) scale(1)`, opacity: 1, offset: 0.42 },
        { transform: `translate(${dx * 1.18}px,${dy + fall}px) rotate(${rot}deg) scale(0.75)`, opacity: 0 },
      ],
      { duration: 950 + Math.random() * 450, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
    );
    anim.onfinish = () => p.remove();
    window.setTimeout(() => p.remove(), 2000);
  }
}

/**
 * During the event, buttons marked data-ny-snowbtn (add to cart, buy now, checkout, the
 * hero's main button) freeze over and throw a little burst of snow when clicked.
 * Purely visual: the click itself goes through untouched.
 */
export default function SnowButtons() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const btn = target?.closest?.('[data-ny-snowbtn]') as HTMLElement | null;
      if (!btn || !document.documentElement.classList.contains('ny27-site')) return;
      if (btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true') return;
      const r = btn.getBoundingClientRect();
      // Keyboard clicks have no pointer position: start from the centre.
      const x = e.detail > 0 ? e.clientX : r.left + r.width / 2;
      const y = e.detail > 0 ? e.clientY : r.top + r.height / 2;
      freeze(btn, x, y);
      if (!reduce) burst(x, y);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
