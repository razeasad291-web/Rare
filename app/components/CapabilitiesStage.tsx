'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

interface CraftPanel {
  id: string;
  index: string;
  title: string;
  tagline: string;
  detail: string;
  items: string[];
  span: string;
  height: number;
  tone: 'dark' | 'light' | 'silver' | 'pink';
  motif: 'compass' | 'monogram' | 'wave' | 'grid' | 'axis' | 'aperture';
}

const PANELS: CraftPanel[] = [
  {
    id: 'strategy',
    index: '01',
    title: 'Strategy',
    tagline: 'Clarity before aesthetics.',
    detail: 'Positioning, market architecture, and sharp narrative direction engineered to separate ambitious companies from category noise.',
    items: ['Brand positioning', 'Product discovery', 'Audience architecture', 'Go-to-market narrative'],
    span: 'span 7',
    height: 360,
    tone: 'dark',
    motif: 'compass',
  },
  {
    id: 'brand-identity',
    index: '02',
    title: 'Brand identity',
    tagline: 'Visual systems built to hold memory.',
    detail: 'Typography, sculptural art direction, design systems, and motion language cohesive across every screen and physical touchpoint.',
    items: ['Visual identity systems', 'Typography & grid rules', 'Art direction bible', 'Motion identity'],
    span: 'span 5',
    height: 360,
    tone: 'pink',
    motif: 'monogram',
  },
  {
    id: 'digital-experiences',
    index: '03',
    title: 'Digital experiences',
    tagline: 'Spatial web & kinetic craft.',
    detail: 'Editorial websites, interactive WebGL flagships, and scroll-choreographed journeys tuned for emotion and speed.',
    items: ['Interactive flagships', 'Three.js / WebGL scenes', 'Scroll choreography', 'Experimental UI'],
    span: 'span 5',
    height: 390,
    tone: 'silver',
    motif: 'wave',
  },
  {
    id: 'development',
    index: '04',
    title: 'Development',
    tagline: 'Engineered for zero compromise.',
    detail: 'Full-stack TypeScript platforms, custom web applications, and high-performance frontends architected for long-term scale.',
    items: ['Next.js & React systems', 'Custom web applications', 'Headless CMS pipelines', 'Performance engineering'],
    span: 'span 7',
    height: 390,
    tone: 'light',
    motif: 'grid',
  },
  {
    id: 'custom-conversion',
    index: '05',
    title: 'Custom conversion',
    tagline: 'Desire turned into revenue.',
    detail: 'Bespoke commerce storefronts, editorial merchandising, and frictionless funnels balancing brand authority with conversion rigor.',
    items: ['Headless commerce', 'Product story flows', 'Checkout optimization', 'Experimentation & CRO'],
    span: 'span 6',
    height: 320,
    tone: 'light',
    motif: 'axis',
  },
  {
    id: 'creative-production',
    index: '06',
    title: 'Creative production',
    tagline: 'Films, chrome & campaign worlds.',
    detail: 'Direction for widescreen launch films, 3D visual studies, editorial photography, and multi-format digital rollout assets.',
    items: ['Campaign concepting', '3D & motion direction', 'Launch film kits', 'Editorial content systems'],
    span: 'span 6',
    height: 320,
    tone: 'dark',
    motif: 'aperture',
  },
];

function PanelMotif({ type, active, stroke }: { type: CraftPanel['motif']; active: boolean; stroke: string }) {
  const ease = [0.16, 1, 0.3, 1] as const;

  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
      style={{
        position: 'absolute',
        right: -18,
        bottom: -24,
        width: 'min(220px, 52%)',
        height: 'auto',
        opacity: active ? 0.88 : 0.34,
        transition: 'opacity 320ms cubic-bezier(0.16,1,0.3,1)',
        pointerEvents: 'none',
      }}
    >
      {type === 'compass' && (
        <motion.g animate={{ rotate: active ? 45 : 0 }} transition={{ duration: 0.7, ease }} style={{ transformOrigin: '110px 110px' }}>
          <circle cx="110" cy="110" r="82" stroke={stroke} strokeWidth="1" />
          <line x1="110" y1="16" x2="110" y2="204" stroke={stroke} strokeWidth="1" />
          <line x1="16" y1="110" x2="204" y2="110" stroke={stroke} strokeWidth="1" />
          <circle cx="110" cy="110" r="14" stroke={stroke} strokeWidth="1.4" />
        </motion.g>
      )}
      {type === 'monogram' && (
        <motion.g animate={{ scale: active ? 1.08 : 1 }} transition={{ duration: 0.6, ease }} style={{ transformOrigin: '110px 110px' }}>
          <rect x="38" y="38" width="144" height="144" stroke={stroke} strokeWidth="1.2" />
          <circle cx="110" cy="110" r="56" stroke={stroke} strokeWidth="1.2" />
          <rect x="86" y="86" width="48" height="48" fill={stroke} opacity={active ? 0.9 : 0.25} />
        </motion.g>
      )}
      {type === 'wave' && (
        <motion.g animate={{ x: active ? -12 : 0 }} transition={{ duration: 0.7, ease }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M 10 ${66 + i * 24} Q 65 ${34 + i * 24}, 110 ${66 + i * 24} T 210 ${66 + i * 24}`}
              stroke={stroke}
              strokeWidth={i === 2 ? 1.6 : 0.9}
            />
          ))}
        </motion.g>
      )}
      {type === 'grid' && (
        <motion.g animate={{ scale: active ? 1.06 : 1 }} transition={{ duration: 0.65, ease }} style={{ transformOrigin: '110px 110px' }}>
          {[36, 74, 112, 150, 188].map((v) => (
            <g key={v}>
              <line x1={v} y1="36" x2={v} y2="188" stroke={stroke} strokeWidth="0.8" />
              <line x1="36" y1={v} x2="188" y2={v} stroke={stroke} strokeWidth="0.8" />
            </g>
          ))}
          <rect x="74" y="74" width="38" height="38" fill={stroke} />
        </motion.g>
      )}
      {type === 'axis' && (
        <motion.g animate={{ y: active ? -8 : 0 }} transition={{ duration: 0.6, ease }}>
          <line x1="28" y1="184" x2="196" y2="38" stroke={stroke} strokeWidth="1.4" />
          {[46, 86, 126, 166].map((x, idx) => (
            <rect key={x} x={x} y={184 - (idx + 1) * 32} width="18" height={(idx + 1) * 32} stroke={stroke} strokeWidth="1" />
          ))}
        </motion.g>
      )}
      {type === 'aperture' && (
        <motion.g animate={{ rotate: active ? -36 : 0 }} transition={{ duration: 0.75, ease }} style={{ transformOrigin: '110px 110px' }}>
          <rect x="30" y="54" width="160" height="112" stroke={stroke} strokeWidth="1" />
          <circle cx="110" cy="110" r="44" stroke={stroke} strokeWidth="1.4" />
          <polygon points="102,94 130,110 102,126" fill={stroke} />
        </motion.g>
      )}
    </svg>
  );
}

/**
 * Experimental asymmetrical editorial grid with six distinct interactive panels:
 * Strategy, Brand identity, Digital experiences, Development, Custom conversion, Creative production.
 */
export default function CapabilitiesStage({ onStartProject }: { onStartProject: () => void }) {
  const [activeId, setActiveId] = useState<string>(PANELS[0].id);

  return (
    <div
      className="rb-craft-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
        gap: 16,
      }}
    >
      {PANELS.map((panel) => {
        const isActive = activeId === panel.id;
        const bg =
          panel.tone === 'dark'
            ? '#09090b'
            : panel.tone === 'pink'
              ? '#f39db7'
              : panel.tone === 'silver'
                ? '#e7e7e2'
                : '#f8f8f6';
        const fg = panel.tone === 'dark' ? '#f5f5f2' : '#0a0a0a';
        const muted = panel.tone === 'dark' ? 'rgba(245,245,242,0.68)' : 'rgba(10,10,10,0.62)';
        const border = panel.tone === 'dark' ? 'rgba(245,245,242,0.14)' : 'rgba(10,10,10,0.14)';
        const stroke = panel.tone === 'dark' ? '#f5f5f2' : '#0a0a0a';

        return (
          <motion.button
            key={panel.id}
            type="button"
            className="rb-craft-panel"
            onClick={() => setActiveId(panel.id)}
            onMouseEnter={() => setActiveId(panel.id)}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{
              gridColumn: panel.span,
              position: 'relative',
              minHeight: panel.height,
              background: bg,
              color: fg,
              border: `1px solid ${isActive ? fg : border}`,
              borderRadius: 18,
              padding: 'clamp(22px, 3vw, 34px)',
              textAlign: 'left',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 20,
              cursor: 'pointer',
              transition: 'border-color 240ms ease',
            }}
          >
            <PanelMotif type={panel.motif} active={isActive} stroke={stroke} />

            {/* Top index + arrow */}
            <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="rb-mono" style={{ fontSize: 11, color: muted, letterSpacing: '0.08em' }}>
                {panel.index}
              </span>
              <ArrowUpRight
                size={18}
                style={{
                  color: fg,
                  transform: isActive ? 'translate(2px, -2px)' : 'none',
                  opacity: isActive ? 1 : 0.48,
                  transition: 'transform 220ms ease, opacity 220ms ease',
                }}
              />
            </div>

            {/* Title + expandable preview content */}
            <div style={{ position: 'relative', zIndex: 2, maxWidth: '82%' }}>
              <h3 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.55rem)', fontWeight: 600, letterSpacing: '-0.04em', lineHeight: 1.0, margin: '0 0 8px' }}>
                {panel.title}
              </h3>
              <p style={{ fontSize: 14, color: muted, margin: 0, lineHeight: 1.5 }}>
                {panel.tagline}
              </p>

              <motion.div
                initial={false}
                animate={{
                  height: isActive ? 'auto' : 0,
                  opacity: isActive ? 1 : 0,
                  marginTop: isActive ? 16 : 0,
                }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                style={{ overflow: 'hidden' }}
              >
                <p style={{ fontSize: 13, lineHeight: 1.62, color: muted, margin: '0 0 14px', maxWidth: 420 }}>
                  {panel.detail}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginBottom: 14 }}>
                  {panel.items.map((item) => (
                    <span key={item} className="rb-mono" style={{ fontSize: 10, color: fg, opacity: 0.86 }}>
                      · {item}
                    </span>
                  ))}
                </div>
                <span
                  role="link"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartProject();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      onStartProject();
                    }
                  }}
                  className="rb-mono"
                  style={{ fontSize: 11, textDecoration: 'underline', color: fg }}
                >
                  Start a conversation →
                </span>
              </motion.div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
