'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { STUDIO_TEXTURES, type Project } from '../data/studio';
import SlideToStartControl from './SlideToStartControl';
import type { LaunchOrigin } from './ProjectApplication';
import {
  buildExhibitionMediaCatalog,
  cleanProjectTitle,
  isLightweightPreviewVideo,
  type ExhibitionMediaItem,
} from './portfolioWorldMedia';

interface CinematicFooterProps {
  projects: Project[];
  onSelectProject: (slug: string) => void;
  onStartProject?: (origin?: LaunchOrigin) => void;
  reducedMotion?: boolean;
}

interface CurvedTile {
  key: string;
  projectSlug: string;
  title: string;
  videoUrl: string;
  posterUrl: string;
}

interface CurvedRowConfig {
  id: string;
  direction: 1 | -1;
  speedDegPerSec: number;
  tiltXDeg: number;
  cols: number;
  aspect: string;
  offset: number;
  desktopOnly?: boolean;
}

const STUDIO_POSTER_FALLBACKS = [
  STUDIO_TEXTURES.chromeRings,
  STUDIO_TEXTURES.mistGallery,
  STUDIO_TEXTURES.pinkSculpture,
];

const ROW_CONFIGS: CurvedRowConfig[] = [
  {
    id: 'top-outer',
    direction: -1,
    speedDegPerSec: 3.1,
    tiltXDeg: 7.5,
    cols: 8,
    aspect: '16 / 10',
    offset: 0,
  },
  {
    id: 'top-inner',
    direction: 1,
    speedDegPerSec: 2.5,
    tiltXDeg: 3.5,
    cols: 8,
    aspect: '16 / 10',
    offset: 3,
  },
  {
    id: 'bot-inner',
    direction: -1,
    speedDegPerSec: 2.7,
    tiltXDeg: -3.5,
    cols: 8,
    aspect: '16 / 10',
    offset: 6,
  },
  {
    id: 'bot-outer',
    direction: 1,
    speedDegPerSec: 3.3,
    tiltXDeg: -7.5,
    cols: 8,
    aspect: '16 / 10',
    offset: 9,
  },
];

interface CurvedTileCardProps {
  tile: CurvedTile;
  active: boolean;
  aspect: string;
  reducedMotion: boolean;
  onSelectProject: (slug: string) => void;
  registerEl: (el: HTMLButtonElement | null) => void;
}

function CurvedTileCard({
  tile,
  active,
  allowVideo,
  aspect,
  reducedMotion,
  onSelectProject,
  registerEl,
}: CurvedTileCardProps & { allowVideo: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  const shouldRenderVideo = Boolean(allowVideo && active && tile.videoUrl && !videoFailed);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !shouldRenderVideo) return;
    vid.muted = true;
    vid.defaultMuted = true;
    if (active && !reducedMotion) {
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Silently wait until browser autoplay unlocks or codec buffers.
        });
      }
    } else {
      vid.pause();
    }
  }, [active, reducedMotion, shouldRenderVideo]);

  return (
    <button
      ref={registerEl}
      type="button"
      className="rb-curved-tile"
      style={{ aspectRatio: aspect }}
      onClick={() => onSelectProject(tile.projectSlug)}
      aria-label={`View ${tile.title}`}
      data-cursor="VIEW"
    >
      <div className="rb-curved-tile-inner">
        {!shouldRenderVideo && tile.posterUrl && (
          <img
            src={tile.posterUrl}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            draggable={false}
            className="rb-curved-img"
          />
        )}
        {shouldRenderVideo && (
          <video
            ref={videoRef}
            src={tile.videoUrl}
            autoPlay={active && !reducedMotion}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            onCanPlay={(e) => {
              if (active && !reducedMotion && e.currentTarget.paused) {
                e.currentTarget.muted = true;
                e.currentTarget.play().catch(() => {});
              }
            }}
            onError={() => setVideoFailed(true)}
            className="rb-curved-video is-ready"
          />
        )}
        <div className="rb-curved-tile-glass" aria-hidden="true" />
      </div>
    </button>
  );
}

export default function CinematicFooter({
  projects,
  onSelectProject,
  onStartProject,
  reducedMotion = false,
}: CinematicFooterProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const tileElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const hoveredRowRef = useRef<string | null>(null);
  const anglesRef = useRef<Record<string, number>>({});
  const pointerTiltRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  const [inView, setInView] = useState(false);
  const [entered, setEntered] = useState(reducedMotion);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (reducedMotion) setEntered(true);
  }, [reducedMotion]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        setInView(visible);
        if (visible) setEntered(true);
      },
      { rootMargin: '280px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Build fast-loading VIDEO pool using compact web-ready MP4s only (skip .mov & 15-19MB clips)
  const rows = useMemo(() => {
    const catalog: ExhibitionMediaItem[] = buildExhibitionMediaCatalog(projects);
    const fastOnly = catalog.filter((item) => isLightweightPreviewVideo(item.videoUrl));
    const sourcePool = fastOnly.length > 0 ? fastOnly : catalog.filter((item) => Boolean(item.videoUrl));
    const videoOnly: CurvedTile[] = sourcePool.map((item, idx) => ({
      key: `vid-${item.id}`,
      projectSlug: item.project.slug,
      title: cleanProjectTitle(item.title),
      videoUrl: item.videoUrl,
      posterUrl:
        item.posterUrl ||
        STUDIO_POSTER_FALLBACKS[idx % STUDIO_POSTER_FALLBACKS.length],
    }));

    if (videoOnly.length === 0) {
      return [] as Array<{ config: CurvedRowConfig; tiles: CurvedTile[] }>;
    }

    const activeConfigs = isMobile
      ? [
          { ...ROW_CONFIGS[0], cols: 6 },
          { ...ROW_CONFIGS[2], cols: 6 },
        ]
      : ROW_CONFIGS;

    return activeConfigs.map((config) => {
      const tiles: CurvedTile[] = [];
      for (let i = 0; i < config.cols; i++) {
        const base = videoOnly[(config.offset + i) % videoOnly.length];
        tiles.push({
          ...base,
          key: `${config.id}-${i}`,
        });
      }
      return { config, tiles };
    });
  }, [projects, isMobile]);

  // Smooth concave cylinder positioning loop (zero React re-renders per frame)
  useEffect(() => {
    if (!inView && !reducedMotion) return;

    let raf = 0;
    let last = performance.now();

    const updateLayout = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const stageEl = sectionRef.current;
      const stageW = stageEl?.clientWidth || window.innerWidth || 1280;
      const isNarrow = stageW < 768;

      const pt = pointerTiltRef.current;
      pt.cx += (pt.tx - pt.cx) * (1 - Math.exp(-dt * 4.5));
      pt.cy += (pt.ty - pt.cy) * (1 - Math.exp(-dt * 4.5));

      const radiusX = isNarrow ? Math.max(460, stageW * 1.15) : Math.max(920, stageW * 0.92);
      const maxAngleRad = isNarrow ? 0.98 : 1.08;
      const arcSpanDeg = 228;

      for (let r = 0; r < rows.length; r++) {
        const { config, tiles } = rows[r];
        const curAngle = anglesRef.current[config.id] ?? 0;
        const speed =
          reducedMotion || hoveredRowRef.current === config.id
            ? 0
            : config.speedDegPerSec * config.direction;
        const nextAngle = (curAngle + speed * dt) % arcSpanDeg;
        anglesRef.current[config.id] = nextAngle;

        const stepDeg = arcSpanDeg / tiles.length;
        const tiltX = config.tiltXDeg + pt.cy * 2.4;

        for (let i = 0; i < tiles.length; i++) {
          const tile = tiles[i];
          const el = tileElsRef.current[tile.key];
          if (!el) continue;

          let deg = ((i * stepDeg + nextAngle) % arcSpanDeg + arcSpanDeg) % arcSpanDeg;
          if (deg > arcSpanDeg / 2) deg -= arcSpanDeg;

          const rad = (deg * Math.PI) / 180 + pt.cx * 0.045;
          const absRad = Math.abs(rad);

          if (absRad > maxAngleRad + 0.16) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }

          const x = Math.sin(rad) * radiusX;
          const z = (1 - Math.cos(rad)) * radiusX * (isNarrow ? 0.56 : 0.62) - (isNarrow ? 110 : 185);
          const rotYDeg = (-rad * 180) / Math.PI;
          const edgeAlpha = 1 - Math.max(0, Math.min(1, (absRad - maxAngleRad * 0.68) / 0.42));
          const centerDepth = Math.cos(Math.min(Math.PI / 2, absRad * 1.1));

          el.style.opacity = Math.max(0, edgeAlpha).toFixed(3);
          el.style.pointerEvents = edgeAlpha > 0.25 ? 'auto' : 'none';
          el.style.zIndex = String(Math.round(10 + (1 - centerDepth) * 40));
          el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotYDeg.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg)`;
        }
      }

      if (!reducedMotion) {
        raf = window.requestAnimationFrame(updateLayout);
      }
    };

    raf = window.requestAnimationFrame(updateLayout);
    return () => window.cancelAnimationFrame(raf);
  }, [inView, reducedMotion, rows]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTiltRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerTiltRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
  };

  const handlePointerLeave = () => {
    pointerTiltRef.current.tx = 0;
    pointerTiltRef.current.ty = 0;
    hoveredRowRef.current = null;
  };

  const upperRows = rows.slice(0, Math.ceil(rows.length / 2));
  const lowerRows = rows.slice(Math.ceil(rows.length / 2));

  return (
    <div
      ref={sectionRef}
      className={`rb-curved-footer${entered ? ' is-entered' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="RARE BUILD curved video exhibition"
    >
      <div className="rb-curved-ambient" aria-hidden="true" />
      <div className="rb-curved-top-fade" aria-hidden="true" />

      <div className="rb-curved-viewport">
        <div className="rb-curved-band rb-curved-band--upper">
          {upperRows.map(({ config, tiles }) => (
            <div
              key={config.id}
              className="rb-curved-row"
              onMouseEnter={() => {
                hoveredRowRef.current = config.id;
              }}
              onMouseLeave={() => {
                if (hoveredRowRef.current === config.id) hoveredRowRef.current = null;
              }}
            >
              {tiles.map((tile, tileIdx) => (
                <CurvedTileCard
                  key={tile.key}
                  tile={tile}
                  active={inView && !reducedMotion}
                  allowVideo={isMobile ? tileIdx % 3 === 0 : tileIdx === 2 || tileIdx === 5}
                  aspect={config.aspect}
                  reducedMotion={reducedMotion}
                  onSelectProject={onSelectProject}
                  registerEl={(el) => {
                    tileElsRef.current[tile.key] = el;
                  }}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="rb-curved-wordmark-layer">
          <div className="rb-curved-wordmark-stack">
            <span className="rb-curved-word rb-curved-word--rare" aria-hidden="true">RARE</span>
            <span className="rb-curved-word rb-curved-word--build" aria-hidden="true">
              BUILD<sup className="rb-curved-reg">®</sup>
            </span>
            {onStartProject && (
              <SlideToStartControl
                variant="footer"
                onUnlock={onStartProject}
                reducedMotion={reducedMotion}
              />
            )}
          </div>
        </div>

        <div className="rb-curved-band rb-curved-band--lower">
          {lowerRows.map(({ config, tiles }) => (
            <div
              key={config.id}
              className="rb-curved-row"
              onMouseEnter={() => {
                hoveredRowRef.current = config.id;
              }}
              onMouseLeave={() => {
                if (hoveredRowRef.current === config.id) hoveredRowRef.current = null;
              }}
            >
              {tiles.map((tile, tileIdx) => (
                <CurvedTileCard
                  key={tile.key}
                  tile={tile}
                  active={inView && !reducedMotion}
                  allowVideo={isMobile ? tileIdx % 3 === 1 : tileIdx === 1 || tileIdx === 4}
                  aspect={config.aspect}
                  reducedMotion={reducedMotion}
                  onSelectProject={onSelectProject}
                  registerEl={(el) => {
                    tileElsRef.current[tile.key] = el;
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="rb-curved-vignette" aria-hidden="true" />
    </div>
  );
}
