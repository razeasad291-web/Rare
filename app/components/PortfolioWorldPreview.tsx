'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Project } from '../data/studio';
import {
  buildExhibitionMediaCatalog,
  buildPreviewVideoWall,
  isLightweightPreviewVideo,
} from './portfolioWorldMedia';

interface PortfolioWorldPreviewProps {
  projects: Project[];
  reducedMotion?: boolean;
  onEnter: () => void;
}

const PREVIEW_COLS = 5;
const PREVIEW_ROWS = 3;

interface PreviewScreenTileProps {
  media: ReturnType<typeof buildPreviewVideoWall>[number]['media'];
  transform: string;
  width: number;
  height: number;
  shouldPlay: boolean;
}

function PreviewScreenTile({ media, transform, width, height, shouldPlay }: PreviewScreenTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  const hasVideo = Boolean(media.videoUrl && !failed);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !hasVideo) return;
    v.muted = true;
    v.defaultMuted = true;
    if (shouldPlay) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      v.pause();
    }
  }, [shouldPlay, hasVideo]);

  return (
    <div
      className={`rb-pw-preview-tile is-${media.tone}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        marginLeft: `${-width / 2}px`,
        marginTop: `${-height / 2}px`,
        transform,
      }}
    >
      {!hasVideo && media.posterUrl && (
        <img
          src={media.posterUrl}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="rb-pw-tile-img"
        />
      )}

      {hasVideo && (
        <video
          ref={videoRef}
          src={media.videoUrl}
          muted
          loop
          playsInline
          autoPlay={shouldPlay}
          preload="metadata"
          onCanPlay={(e) => {
            if (shouldPlay && e.currentTarget.paused) {
              e.currentTarget.muted = true;
              e.currentTarget.play().catch(() => {});
            }
          }}
          onError={() => setFailed(true)}
          aria-hidden="true"
          className="rb-pw-tile-video is-ready"
        />
      )}

      <div aria-hidden="true" className="rb-pw-tile-grade" />
    </div>
  );
}

export default function PortfolioWorldPreview({
  projects,
  reducedMotion = false,
  onEnter,
}: PortfolioWorldPreviewProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const targetRef = useRef({ yaw: 0, tilt: 0, zoom: 0 });
  const currentRef = useRef({ yaw: 0, tilt: 0, zoom: 0 });
  const swipeRef = useRef<{ active: boolean; startX: number; startYaw: number; moved: number }>({
    active: false,
    startX: 0,
    startYaw: 0,
    moved: 0,
  });

  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [entering, setEntering] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { rootMargin: '260px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const catalog = useMemo(() => buildExhibitionMediaCatalog(projects), [projects]);
  const fastCatalog = useMemo(() => {
    const fast = catalog.filter((item) => isLightweightPreviewVideo(item.videoUrl));
    return fast.length > 0 ? fast : catalog;
  }, [catalog]);
  const tiles = useMemo(
    () => buildPreviewVideoWall(fastCatalog, isMobile ? 3 : PREVIEW_COLS, PREVIEW_ROWS),
    [fastCatalog, isMobile]
  );

  // Curved panoramic aperture dimensions
  const geo = useMemo(() => {
    if (isMobile) {
      return {
        perspective: 600,
        radius: 460,
        cameraZ: 280,
        tileW: 136,
        tileH: 90,
        rowGap: 10,
        stepDeg: 20.5,
      };
    }
    return {
      perspective: 920,
      radius: 760,
      cameraZ: 495,
      tileW: 214,
      tileH: 130,
      rowGap: 12,
      stepDeg: 18.2,
    };
  }, [isMobile]);

  useEffect(() => {
    if (reducedMotion) {
      if (rigRef.current) {
        rigRef.current.style.transform = `translateZ(${geo.cameraZ}px) rotateX(0deg) rotateY(0deg)`;
      }
      return;
    }

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const damp = 1 - Math.exp(-dt * (entering ? 5.2 : 6.4));
      currentRef.current.yaw += (targetRef.current.yaw - currentRef.current.yaw) * damp;
      currentRef.current.tilt += (targetRef.current.tilt - currentRef.current.tilt) * damp;
      currentRef.current.zoom += (targetRef.current.zoom - currentRef.current.zoom) * damp;

      if (rigRef.current) {
        const z = geo.cameraZ + currentRef.current.zoom;
        rigRef.current.style.transform = `translateZ(${z.toFixed(2)}px) rotateX(${currentRef.current.tilt.toFixed(3)}deg) rotateY(${currentRef.current.yaw.toFixed(3)}deg)`;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [geo.cameraZ, entering, reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || entering) return;
    if (e.pointerType === 'mouse') {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      targetRef.current.yaw = nx * -7;
      targetRef.current.tilt = ny * 2.5;
      return;
    }

    if (swipeRef.current.active) {
      const dx = e.clientX - swipeRef.current.startX;
      swipeRef.current.moved = Math.max(swipeRef.current.moved, Math.abs(dx));
      targetRef.current.yaw = Math.max(-22, Math.min(22, swipeRef.current.startYaw - dx * 0.09));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    swipeRef.current = {
      active: true,
      startX: e.clientX,
      startYaw: targetRef.current.yaw,
      moved: 0,
    };
  };

  const handlePointerUp = () => {
    if (!swipeRef.current.active) return;
    swipeRef.current.active = false;
    window.setTimeout(() => {
      swipeRef.current.moved = 0;
    }, 120);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    swipeRef.current.active = false;
    if (!entering) {
      targetRef.current.yaw = 0;
      targetRef.current.tilt = 0;
    }
  };

  const handleActivate = () => {
    if (swipeRef.current.moved > 10 || entering) return;
    if (reducedMotion) {
      onEnter();
      return;
    }
    setEntering(true);
    targetRef.current.zoom = isMobile ? 220 : 380;
    targetRef.current.yaw = 0;
    targetRef.current.tilt = 0;
    window.setTimeout(() => {
      onEnter();
      window.setTimeout(() => {
        setEntering(false);
        targetRef.current.zoom = 0;
        currentRef.current.zoom = 0;
      }, 180);
    }, 260);
  };

  const halfCols = (PREVIEW_COLS - 1) / 2;
  const halfRows = (PREVIEW_ROWS - 1) / 2;
  const rowPitch = geo.tileH + geo.rowGap;

  return (
    <section
      ref={sectionRef}
      id="portfolio-world-preview"
      data-tone="dark"
      className={`rb-pw-preview-section ${entering ? 'is-entering' : ''}`}
      aria-label="Rare Build 360-degree Portfolio World preview"
    >
      <div className="rb-pw-preview-inner">
        <div className="rb-pw-preview-header">
          <div>
            <p className="rb-kicker rb-pw-preview-eyebrow">RARE / PORTFOLIO WORLD</p>
            <h2 className="rb-pw-preview-title">
              Enter our <span className="rb-serif rb-pw-preview-serif">world.</span>
            </h2>
          </div>

          <div className="rb-pw-preview-side">
            <p className="rb-pw-preview-copy">A different perspective on our work.</p>
            <button
              type="button"
              onClick={handleActivate}
              className="rb-pw-preview-cta"
              data-cursor="ENTER"
            >
              <span>Explore 360°</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Live curved panoramic video installation preview */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Enter 360-degree curved video Portfolio World"
          data-cursor="360°"
          className={`rb-pw-preview-frame ${hovered ? 'is-hovered' : ''} ${entering ? 'is-entering' : ''}`}
          onClick={handleActivate}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleActivate();
            }
          }}
          onPointerEnter={() => setHovered(true)}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
        >
          <div aria-hidden="true" className="rb-pw-preview-sheen" />

          <div
            className="rb-pw-preview-viewport"
            style={{ perspective: `${geo.perspective}px` }}
          >
            <div
              ref={rigRef}
              className="rb-pw-preview-rig"
              style={{
                transform: `translateZ(${geo.cameraZ}px) rotateX(0deg) rotateY(0deg)`,
              }}
            >
              {tiles.map((item) => {
                const cols = isMobile ? 3 : PREVIEW_COLS;
                const activeHalfCols = (cols - 1) / 2;
                const thetaDeg = (item.col - activeHalfCols) * geo.stepDeg;
                const y = (item.row - halfRows) * rowPitch;
                const isHeroTile = isMobile
                  ? item.row === 1
                  : item.col >= 1 && item.col <= cols - 2 && item.row === 1;
                const shouldPlay = inView && !reducedMotion && isHeroTile;

                return (
                  <PreviewScreenTile
                    key={item.id}
                    media={item.media}
                    width={geo.tileW}
                    height={geo.tileH}
                    shouldPlay={shouldPlay}
                    transform={`translateY(${y}px) rotateY(${-thetaDeg}deg) translateZ(${-geo.radius}px)`}
                  />
                );
              })}
            </div>
          </div>

          <div aria-hidden="true" className="rb-pw-preview-vignette" />

          <div aria-hidden="true" className="rb-pw-preview-hud">
            <span className="rb-mono rb-pw-preview-indicator">
              {isMobile ? 'TAP TO ENTER 360°' : 'ENTER 360° EXHIBITION'}
              <ArrowUpRight size={11} />
            </span>
            <span className="rb-mono rb-pw-preview-count">
              {String(catalog.length).padStart(2, '0')} FILMS · {String(projects.length).padStart(2, '0')} WORKS
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
