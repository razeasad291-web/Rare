'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';

interface StoryToken {
  text: string;
  accent?: boolean;
  strong?: boolean;
  serif?: boolean;
}

const STORY_PARAGRAPHS: StoryToken[][] = [
  [
    { text: "We’re" },
    { text: 'Rare', accent: true, strong: true },
    { text: 'Build.', accent: true, strong: true },
  ],
  [
    { text: 'We' },
    { text: 'connect' },
    { text: 'brands,', strong: true },
    { text: 'ideas', strong: true },
    { text: 'and' },
    { text: 'ambition,', strong: true },
    { text: 'and' },
    { text: 'build' },
    { text: 'the' },
    { text: 'digital', accent: true, strong: true },
    { text: 'experiences', accent: true, strong: true },
    { text: 'they' },
    { text: 'deserve.' },
  ],
];

/**
 * Authentic official brand logo SVG files stored locally in /public/logos/.
 * Optically balanced heights keep every wordmark & emblem aligned on one
 * calm, minimal baseline with zero hover animation gimmicks.
 */
const ECOSYSTEM_MARKS = [
  { id: 'apple', label: 'Apple', src: '/logos/apple.svg', height: 28 },
  { id: 'google', label: 'Google', src: '/logos/google.svg', height: 27 },
  { id: 'nvidia', label: 'NVIDIA', src: '/logos/nvidia.svg', height: 22 },
  { id: 'microsoft', label: 'Microsoft', src: '/logos/microsoft.svg', height: 23 },
  { id: 'meta', label: 'Meta', src: '/logos/meta.svg', height: 20 },
  { id: 'tesla', label: 'Tesla', src: '/logos/tesla.svg', height: 26 },
  { id: 'stripe', label: 'Stripe', src: '/logos/stripe.svg', height: 26 },
  { id: 'sony', label: 'Sony', src: '/logos/sony.svg', height: 17 },
  { id: 'netflix', label: 'Netflix', src: '/logos/netflix.svg', height: 25 },
  { id: 'dyson', label: 'Dyson', src: '/logos/dyson.svg', height: 24 },
  { id: 'cartier', label: 'Cartier', src: '/logos/cartier.svg', height: 26 },
  { id: 'tiffany', label: 'Tiffany & Co.', src: '/logos/tiffany.svg', height: 17 },
  { id: 'gucci', label: 'Gucci', src: '/logos/gucci.svg', height: 19 },
  { id: 'prada', label: 'Prada', src: '/logos/prada.svg', height: 18 },
  { id: 'chanel', label: 'Chanel', src: '/logos/chanel.svg', height: 28 },
] as const;

function RealBrandLogo({
  src,
  label,
  height,
}: {
  src: string;
  label: string;
  height: number;
}) {
  return (
    <img
      src={src}
      alt={label}
      loading="eager"
      decoding="async"
      draggable={false}
      style={{
        height,
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
        userSelect: 'none',
      }}
    />
  );
}

interface WorldStorySectionProps {
  onSeeWork: () => void;
  reducedMotion?: boolean;
}

export default function WorldStorySection({
  onSeeWork,
  reducedMotion = false,
}: WorldStorySectionProps) {
  const editorialRef = useRef<HTMLDivElement>(null);
  const headingFillRef = useRef<HTMLSpanElement>(null);
  const headingEdgeRef = useRef<HTMLSpanElement>(null);
  const paraFillRef = useRef<HTMLSpanElement>(null);
  const paraEdgeRef = useRef<HTMLSpanElement>(null);
  const [ctaHovered, setCtaHovered] = useState(false);

  // Genuine scroll-linked, reversible liquid pearl chrome fill (zero auto-play / zero timer)
  useEffect(() => {
    const el = editorialRef.current;
    if (!el) return;

    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

    const applyMaskAndSheen = (
      fillEl: HTMLSpanElement | null,
      edgeEl: HTMLSpanElement | null,
      localP: number,
      globalP: number,
      angleDeg: number,
      feather: number
    ) => {
      if (fillEl) {
        if (localP <= 0.001) {
          const emptyMask = `linear-gradient(${angleDeg}deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 100%)`;
          fillEl.style.webkitMaskImage = emptyMask;
          fillEl.style.maskImage = emptyMask;
        } else if (localP >= 0.999) {
          fillEl.style.webkitMaskImage = 'none';
          fillEl.style.maskImage = 'none';
        } else {
          const center = -feather + localP * (100 + feather * 2);
          const a = (center - feather).toFixed(2);
          const b = center.toFixed(2);
          const c = (center + feather).toFixed(2);
          const mask = `linear-gradient(${angleDeg}deg, rgba(0,0,0,1) 0%, rgba(0,0,0,1) ${a}%, rgba(0,0,0,0.48) ${b}%, rgba(0,0,0,0) ${c}%, rgba(0,0,0,0) 100%)`;
          fillEl.style.webkitMaskImage = mask;
          fillEl.style.maskImage = mask;
        }

        // Shift internal metallic reflections smoothly ONLY with scroll progress (never auto-animated)
        const s1 = (globalP * 115 - 20).toFixed(2);
        const r1x = (18 + globalP * 54).toFixed(2);
        const r1y = (34 + Math.sin(globalP * Math.PI) * 18).toFixed(2);
        const r2x = (82 - globalP * 48).toFixed(2);
        const r2y = (64 - Math.sin(globalP * Math.PI) * 16).toFixed(2);
        const iridX = (globalP * 92).toFixed(2);
        const baseY = (42 + globalP * 14).toFixed(2);
        fillEl.style.backgroundPosition = `${s1}% 50%, ${r1x}% ${r1y}%, ${r2x}% ${r2y}%, ${iridX}% 50%, 50% ${baseY}%`;
      }

      if (edgeEl) {
        if (localP <= 0.015 || localP >= 0.985) {
          edgeEl.style.opacity = '0';
        } else {
          const center = -feather + localP * (100 + feather * 2);
          const fade = Math.min(1, Math.min(localP / 0.09, (1 - localP) / 0.09));
          const a = (center - 5.5).toFixed(2);
          const b = (center - 1.6).toFixed(2);
          const c = center.toFixed(2);
          const d = (center + 1.8).toFixed(2);
          const e = (center + 5.5).toFixed(2);
          edgeEl.style.opacity = (fade * 0.92).toFixed(3);
          edgeEl.style.backgroundImage = `linear-gradient(${angleDeg}deg, rgba(245,243,239,0) ${a}%, rgba(164,205,212,0.45) ${b}%, rgba(255,254,252,0.98) ${c}%, rgba(182,160,220,0.42) ${d}%, rgba(245,243,239,0) ${e}%)`;
        }
      }
    };

    const applyProgress = (rawP: number) => {
      const p = clamp01(rawP);
      // Heading fills left-to-right across 0% -> 46%
      const headP = clamp01((p - 0.01) / 0.45);
      // Paragraph follows smoothly in reading order across 22% -> 98%
      const paraP = clamp01((p - 0.22) / 0.76);

      applyMaskAndSheen(headingFillRef.current, headingEdgeRef.current, headP, p, 102, 8.5);
      applyMaskAndSheen(paraFillRef.current, paraEdgeRef.current, paraP, p, 148, 9.0);
    };

    if (reducedMotion) {
      applyProgress(1);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    applyProgress(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 76%',
        end: 'bottom 42%',
        scrub: 0.55,
        onUpdate: (self) => applyProgress(self.progress),
      });
    }, editorialRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="statement"
      data-tone="dark"
      aria-label="About Rare Build"
      style={{
        position: 'relative',
        background: '#050505',
        color: '#f4f4f2',
        overflow: 'hidden',
      }}
    >
      {/* 1. OVERSIZED EDITORIAL STORYTELLING TEXT — SCROLL-DRIVEN LIQUID PEARL CHROME */}
      <div
        ref={editorialRef}
        className="rb-pearl-stage"
        style={{
          maxWidth: 1440,
          margin: '0 auto',
          padding: 'clamp(96px, 14vw, 184px) var(--rb-pad-x) clamp(72px, 10vw, 132px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'clamp(28px, 4.2vw, 52px)',
            maxWidth: 1240,
          }}
        >
          {/* MAIN HEADING: "We’re Rare Build." — continuous liquid chrome fill controlled by scroll */}
          <h2
            className="rb-pearl-heading"
            style={{
              fontSize: 'clamp(2.4rem, 6.2vw, 5.8rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.04em',
              fontWeight: 400,
              textWrap: 'pretty',
            }}
          >
            <span className="rb-pearl-line-wrap">
              {/* Layer 1: Dark graphite base text (real selectable HTML, completely stationary) */}
              <span className="rb-pearl-layer-base">
                <span style={{ fontWeight: 400 }}>We’re</span>{' '}
                <span style={{ fontWeight: 600 }}>Rare Build.</span>
              </span>

              {/* Layer 2 & 3: Continuous liquid pearl chrome fill clipped strictly inside letterforms */}
              <span
                ref={headingFillRef}
                className="rb-pearl-overlay rb-pearl-overlay-heading"
                aria-hidden="true"
              >
                <span style={{ fontWeight: 400 }}>We’re</span>{' '}
                <span style={{ fontWeight: 600 }}>Rare Build.</span>
              </span>

              {/* Layer 4: Delicate silver-white leading liquid edge highlight */}
              <span
                ref={headingEdgeRef}
                className="rb-pearl-leading-edge"
                aria-hidden="true"
              >
                <span style={{ fontWeight: 400 }}>We’re</span>{' '}
                <span style={{ fontWeight: 600 }}>Rare Build.</span>
              </span>
            </span>
          </h2>

          {/* SUPPORTING PARAGRAPH — continuous reading-order scroll fill */}
          <p
            className="rb-pearl-paragraph"
            style={{
              fontSize: 'clamp(1.8rem, 4.3vw, 4.1rem)',
              lineHeight: 1.14,
              letterSpacing: '-0.04em',
              fontWeight: 400,
              textWrap: 'pretty',
            }}
          >
            <span className="rb-pearl-line-wrap">
              {/* Layer 1: Dark graphite base text (real selectable HTML, completely stationary) */}
              <span className="rb-pearl-layer-base">
                {STORY_PARAGRAPHS[1].map((token, tIdx) => (
                  <span
                    key={`base-p2-${tIdx}`}
                    style={{ fontWeight: token.strong ? 600 : 400 }}
                  >
                    {token.text}
                    {tIdx < STORY_PARAGRAPHS[1].length - 1 ? ' ' : ''}
                  </span>
                ))}
              </span>

              {/* Layer 2 & 3: Continuous liquid pearl chrome fill across the entire paragraph */}
              <span
                ref={paraFillRef}
                className="rb-pearl-overlay rb-pearl-overlay-para"
                aria-hidden="true"
              >
                {STORY_PARAGRAPHS[1].map((token, tIdx) => (
                  <span
                    key={`fill-p2-${tIdx}`}
                    style={{ fontWeight: token.strong ? 600 : 400 }}
                  >
                    {token.text}
                    {tIdx < STORY_PARAGRAPHS[1].length - 1 ? ' ' : ''}
                  </span>
                ))}
              </span>

              {/* Layer 4: Delicate pearl-silver leading edge riding the diagonal reading-order wave */}
              <span
                ref={paraEdgeRef}
                className="rb-pearl-leading-edge"
                aria-hidden="true"
              >
                {STORY_PARAGRAPHS[1].map((token, tIdx) => (
                  <span
                    key={`edge-p2-${tIdx}`}
                    style={{ fontWeight: token.strong ? 600 : 400 }}
                  >
                    {token.text}
                    {tIdx < STORY_PARAGRAPHS[1].length - 1 ? ' ' : ''}
                  </span>
                ))}
              </span>
            </span>
          </p>
        </div>
      </div>

      {/* 2. REAL OFFICIAL BRAND LOGO MARQUEE + SEE THE WORK CTA */}
      <div
        style={{
          width: '100%',
          padding: 'clamp(48px, 6.5vw, 80px) 0 clamp(84px, 11vw, 152px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'clamp(40px, 6vw, 68px)',
          background: '#090909',
          borderTop: '1px solid rgba(244, 244, 242, 0.08)',
          borderBottom: '1px solid rgba(244, 244, 242, 0.08)',
        }}
      >
        <div className="rb-logo-marquee-shell" aria-label="Featured brand logos">
          <div className="rb-logo-marquee-track">
            {[...ECOSYSTEM_MARKS, ...ECOSYSTEM_MARKS, ...ECOSYSTEM_MARKS, ...ECOSYSTEM_MARKS].map(
              (mark, idx) => (
                <div key={`${mark.id}-${idx}`} className="rb-logo-mark">
                  <RealBrandLogo src={mark.src} label={mark.label} height={mark.height} />
                </div>
              )
            )}
          </div>

          {/* Subtle obsidian side edge fades */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 'clamp(40px, 9vw, 148px)',
              pointerEvents: 'none',
              background: 'linear-gradient(90deg, #090909 0%, transparent 100%)',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 0,
              width: 'clamp(40px, 9vw, 148px)',
              pointerEvents: 'none',
              background: 'linear-gradient(270deg, #090909 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Minimal centered SEE THE WORK CTA */}
        <button
          type="button"
          onClick={onSeeWork}
          onPointerEnter={() => setCtaHovered(true)}
          onPointerLeave={() => setCtaHovered(false)}
          className="rb-mono"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: 'clamp(13px, 1.5vw, 15px) clamp(28px, 3vw, 40px)',
            borderRadius: 999,
            border: ctaHovered
              ? '1px solid rgba(244, 244, 242, 0.78)'
              : '1px solid rgba(216, 216, 216, 0.28)',
            background: ctaHovered ? 'rgba(244, 244, 242, 0.065)' : 'transparent',
            color: ctaHovered ? '#ffffff' : '#f4f4f2',
            fontSize: 'clamp(10.5px, 0.95vw, 11.5px)',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition:
              'border-color 260ms cubic-bezier(0.16, 1, 0.3, 1), background-color 260ms cubic-bezier(0.16, 1, 0.3, 1), color 260ms ease',
          }}
        >
          <span>See the work</span>
          <ArrowRight
            size={14}
            style={{
              transform: ctaHovered ? 'translateX(4px)' : 'translateX(0)',
              transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </button>
      </div>
    </section>
  );
}
