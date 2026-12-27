'use client';

import { useEffect, useRef } from 'react';

interface MarqueeSegment {
  text: string;
  style: 'sans' | 'serif' | 'outline-dark' | 'outline-light';
}

interface MarqueeRow {
  segments: MarqueeSegment[];
  baseSpeed: number; // px per second
  direction: 1 | -1; // 1 = left->right, -1 = right->left
  theme: 'dark' | 'light';
}

const ROWS: MarqueeRow[] = [
  {
    theme: 'dark',
    baseSpeed: 42,
    direction: 1,
    segments: [
      { text: 'Built to be different.', style: 'serif' },
      { text: 'Precision.', style: 'sans' },
      { text: 'Orbital Motion.', style: 'outline-dark' },
      { text: 'Reflection.', style: 'serif' },
      { text: 'Digital Craft.', style: 'sans' },
    ],
  },
  {
    theme: 'light',
    baseSpeed: 54,
    direction: -1,
    segments: [
      { text: 'Infinite Dimensions.', style: 'sans' },
      { text: 'Real Experiences.', style: 'serif' },
      { text: 'Beyond Ordinary.', style: 'outline-light' },
      { text: 'Precision.', style: 'sans' },
      { text: 'Reflection.', style: 'outline-light' },
    ],
  },
  {
    theme: 'dark',
    baseSpeed: 36,
    direction: 1,
    segments: [
      { text: 'Orbital Motion.', style: 'outline-dark' },
      { text: 'Digital Craft.', style: 'serif' },
      { text: 'Built to be different.', style: 'sans' },
      { text: 'Infinite Dimensions.', style: 'outline-dark' },
      { text: 'Beyond Ordinary.', style: 'serif' },
    ],
  },
];

function renderSegment(seg: MarqueeSegment, key: string, isDark: boolean) {
  const cls =
    seg.style === 'serif'
      ? 'rb-serif'
      : seg.style === 'outline-dark'
        ? 'rb-outline-dark'
        : seg.style === 'outline-light'
          ? 'rb-outline-light'
          : '';

  const fontWeight = seg.style === 'serif' ? 400 : seg.style === 'sans' ? 600 : 500;
  const letterSpacing = seg.style === 'serif' ? '-0.015em' : '-0.048em';
  const fontSize = seg.style === 'serif' ? '1.08em' : '1em';

  return (
    <span
      key={key}
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: '0.42em',
        paddingRight: '0.42em',
      }}
    >
      <span
        className={cls}
        style={{
          fontWeight,
          letterSpacing,
          fontSize,
        }}
      >
        {seg.text}
      </span>
      <span
        aria-hidden="true"
        style={{
          display: 'inline-block',
          width: 'clamp(5px, 0.55vw, 8px)',
          height: 'clamp(5px, 0.55vw, 8px)',
          borderRadius: 999,
          background: isDark ? 'rgba(216, 216, 216, 0.28)' : 'rgba(10, 10, 10, 0.22)',
          transform: 'translateY(-0.22em)',
          flexShrink: 0,
        }}
      />
    </span>
  );
}

/**
 * Luxury editorial horizontal marquee alternating solid sans, thin silver outline,
 * and italic serif across alternating obsidian and soft-white architectural bands.
 * Smooth continuous drift with restrained scroll-velocity parallax.
 */
export default function KineticMarquee({ reducedMotion }: { reducedMotion: boolean }) {
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const offsetsRef = useRef<number[]>([0, 0, 0]);
  const lastScrollY = useRef(0);
  const velocityRef = useRef(0);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let lastTime = performance.now();
    lastScrollY.current = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;
      const dy = Math.abs(y - lastScrollY.current);
      lastScrollY.current = y;
      velocityRef.current = Math.min(260, velocityRef.current + dy * 1.1);
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Controlled exponential settling of scroll velocity boost
      velocityRef.current *= Math.exp(-4.2 * dt);
      const boost = velocityRef.current;

      ROWS.forEach((row, idx) => {
        const el = trackRefs.current[idx];
        if (!el) return;
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth <= 0) return;

        const speed = row.baseSpeed + boost * (0.28 + idx * 0.08);
        offsetsRef.current[idx] += speed * dt * row.direction;

        if (offsetsRef.current[idx] >= halfWidth) {
          offsetsRef.current[idx] -= halfWidth;
        } else if (offsetsRef.current[idx] <= -halfWidth) {
          offsetsRef.current[idx] += halfWidth;
        }

        const x =
          row.direction === 1
            ? offsetsRef.current[idx] - halfWidth
            : offsetsRef.current[idx];

        el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div
      aria-label="Editorial philosophy marquee"
      style={{
        width: '100%',
        background: '#050505',
        overflow: 'hidden',
        borderTop: '1px solid rgba(244, 244, 242, 0.09)',
        borderBottom: '1px solid rgba(244, 244, 242, 0.09)',
      }}
    >
      {ROWS.map((row, rowIdx) => {
        const isDark = row.theme === 'dark';
        return (
          <div
            key={`row-${rowIdx}`}
            style={{
              background: isDark ? (rowIdx === 0 ? '#050505' : '#090909') : '#f4f4f2',
              color: isDark ? '#f4f4f2' : '#0a0a0a',
              borderTop:
                rowIdx === 0
                  ? 'none'
                  : isDark
                    ? '1px solid rgba(244, 244, 242, 0.09)'
                    : '1px solid rgba(10, 10, 10, 0.1)',
              padding: 'clamp(18px, 2.6vw, 34px) 0',
              overflow: 'hidden',
            }}
          >
            <div
              ref={(el) => {
                trackRefs.current[rowIdx] = el;
              }}
              style={{
                display: 'flex',
                width: 'max-content',
                whiteSpace: 'nowrap',
                willChange: 'transform',
                transform: row.direction === 1 ? 'translate3d(-50%, 0, 0)' : 'translate3d(0, 0, 0)',
                fontSize: 'clamp(2.1rem, 6.2vw, 5.8rem)',
                lineHeight: 0.96,
              }}
            >
              {[0, 1].map((dup) => (
                <div
                  key={`dup-${dup}`}
                  style={{ display: 'inline-flex', alignItems: 'baseline', flexShrink: 0 }}
                >
                  {row.segments.map((seg, si) => renderSegment(seg, `${dup}-${si}`, isDark))}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
