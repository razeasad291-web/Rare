'use client';

import { useEffect, useRef } from 'react';

/**
 * Persistent site-wide orbital line architecture spanning every chapter.
 * Uses mix-blend-mode: difference so ultra-fine hairlines remain razor-sharp
 * across white, silver, blush-pink, and deep obsidian sections without neon glow.
 */
export default function PersistentOrbitalBackdrop({ reducedMotion }: { reducedMotion: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<SVGGElement>(null);
  const midRef = useRef<SVGGElement>(null);
  const innerRef = useRef<SVGGElement>(null);
  const arcRef = useRef<SVGGElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const vh = Math.max(1, window.innerHeight);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const p = window.scrollY / maxScroll;

      // Completely invisible during the pure black RARE hero; fades in gracefully after exiting
      if (wrapRef.current) {
        const heroFade = Math.max(0, Math.min(1, (window.scrollY - vh * 0.62) / (vh * 0.38)));
        wrapRef.current.style.opacity = String(heroFade * 0.24);
      }

      if (!reducedMotion) {
        if (outerRef.current) {
          outerRef.current.style.transform = `rotate(${p * 140}deg)`;
        }
        if (midRef.current) {
          midRef.current.style.transform = `rotate(${-p * 195}deg) scale(${1 + Math.sin(p * Math.PI) * 0.14})`;
        }
        if (innerRef.current) {
          innerRef.current.style.transform = `rotate(${p * 260}deg)`;
        }
        if (arcRef.current) {
          arcRef.current.style.transform = `translate3d(0, ${(p - 0.5) * -90}px, 0)`;
        }
      }
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 45,
        overflow: 'hidden',
        mixBlendMode: 'difference',
        opacity: 0,
        transition: 'opacity 180ms linear',
      }}
    >
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%' }}>
        {/* Persistent outer vertical axis & architectural grid rails */}
        <line x1="72" y1="0" x2="72" y2="900" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.45" />
        <line x1="1368" y1="0" x2="1368" y2="900" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.45" />
        <line x1="720" y1="0" x2="720" y2="900" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.22" strokeDasharray="3 10" />
        <line x1="0" y1="450" x2="1440" y2="450" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.22" strokeDasharray="3 10" />

        {/* Sweeping spatial arcs connecting sections */}
        <g ref={arcRef}>
          <path d="M -120 760 Q 720 120 1560 760" fill="none" stroke="#ffffff" strokeWidth="0.65" strokeOpacity="0.42" />
          <path d="M -120 140 Q 720 780 1560 140" fill="none" stroke="#ffffff" strokeWidth="0.65" strokeOpacity="0.28" />
        </g>

        {/* Central rotating orbital technical system */}
        <g ref={outerRef} style={{ transformOrigin: '720px 450px' }}>
          <circle cx="720" cy="450" r="390" fill="none" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.48" />
          <circle cx="1110" cy="450" r="3.2" fill="#ffffff" />
          <circle cx="330" cy="450" r="2.6" fill="#ffffff" />
        </g>

        <g ref={midRef} style={{ transformOrigin: '720px 450px' }}>
          <ellipse cx="720" cy="450" rx="520" ry="185" fill="none" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.42" transform="rotate(-18 720 450)" />
          <circle cx="1214" cy="290" r="3.5" fill="#ffffff" />
          <circle cx="226" cy="610" r="7" fill="none" stroke="#ffffff" strokeWidth="0.8" />
        </g>

        <g ref={innerRef} style={{ transformOrigin: '720px 450px' }}>
          <ellipse cx="720" cy="450" rx="340" ry="118" fill="none" stroke="#ffffff" strokeWidth="0.55" strokeOpacity="0.34" transform="rotate(34 720 450)" />
          <circle cx="1002" cy="640" r="2.8" fill="#ffffff" />
        </g>

        {/* Subtle corner crosshair marks */}
        <g stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.65">
          <path d="M 64 84 H 80 M 72 76 V 92" />
          <path d="M 1360 84 H 1376 M 1368 76 V 92" />
          <path d="M 64 816 H 80 M 72 808 V 824" />
          <path d="M 1360 816 H 1376 M 1368 808 V 824" />
        </g>
      </svg>
    </div>
  );
}
