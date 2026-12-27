'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Play } from 'lucide-react';
import * as THREE from 'three';
import type { Project } from '../data/studio';
import ChromeStudioEnv from './ChromeStudioEnv';
import { detectSoftwareGl } from './chromeGlyphs';

class TransitionBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful non-WebGL fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface ChromeTransitionRigProps {
  /** Progress array for each transition slot between consecutive projects (0..1) */
  transitionProgressRef: React.MutableRefObject<number[]>;
  transitionCount: number;
  isMobile: boolean;
  reducedMotion: boolean;
}

/**
 * Single lightweight WebGL stage rendering all five distinct mirror-chrome
 * transition sculptures. Zero React re-renders per frame; each sculpture activates
 * only while its corresponding scroll gap intersects the camera (0 < p < 1).
 */
function ChromeTransitionStage({
  transitionProgressRef,
  transitionCount,
  isMobile,
  reducedMotion,
}: ChromeTransitionRigProps) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const orbitalARefs = useRef<(THREE.Mesh | null)[]>([]);
  const orbitalBRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Shared optimized procedural geometries (lower tessellation on mobile for silky fps)
  const geos = useMemo(() => {
    const tubular = isMobile ? 48 : 88;
    const radial = isMobile ? 14 : 24;

    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.6, 3.2, -0.5),
      new THREE.Vector3(1.4, 1.6, 0.9),
      new THREE.Vector3(-1.3, 0.0, 1.25),
      new THREE.Vector3(1.6, -1.7, 0.6),
      new THREE.Vector3(-2.4, -3.4, -0.6),
    ]);

    return {
      ribbon: new THREE.TubeGeometry(ribbonCurve, tubular, isMobile ? 0.28 : 0.36, radial, false),
      ring: new THREE.TorusGeometry(isMobile ? 1.55 : 2.15, isMobile ? 0.2 : 0.28, radial, isMobile ? 56 : 112),
      sculpture: new THREE.TorusKnotGeometry(isMobile ? 1.05 : 1.42, isMobile ? 0.2 : 0.28, isMobile ? 72 : 128, radial, 2, 3),
      sphere: new THREE.SphereGeometry(isMobile ? 1.15 : 1.55, isMobile ? 32 : 56, isMobile ? 32 : 56),
      sphereRing: new THREE.TorusGeometry(isMobile ? 1.75 : 2.32, 0.045, 14, isMobile ? 52 : 96),
      orbitOuter: new THREE.TorusGeometry(isMobile ? 1.7 : 2.45, 0.085, 16, isMobile ? 56 : 108),
      orbitInner: new THREE.TorusGeometry(isMobile ? 1.15 : 1.68, 0.055, 14, isMobile ? 48 : 96),
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const arr = transitionProgressRef.current;

    for (let i = 0; i < transitionCount; i++) {
      const grp = groupRefs.current[i];
      if (!grp) continue;

      const rawP = arr[i] ?? 0;
      const active = rawP > 0.002 && rawP < 0.998;
      grp.visible = active;
      if (!active) continue;

      const p = rawP; // 0 = below entering, 0.5 = crossing lens, 1 = exited
      const arch = Math.sin(p * Math.PI); // 0 -> 1 -> 0 smooth crest
      const kind = i % 5;
      const spreadX = isMobile ? 0.7 : 1.15;

      if (kind === 0) {
        // 1. Liquid-metal ribbon sweeping vertically across the view
        grp.position.x = Math.sin(p * Math.PI * 2) * 0.55 * spreadX;
        grp.position.y = (0.5 - p) * 9.2;
        grp.position.z = arch * 1.4 - 0.8;
        grp.rotation.z = THREE.MathUtils.damp(grp.rotation.z, (p - 0.5) * 1.1, 14, dt);
        grp.rotation.y = (p - 0.5) * 1.4;
        grp.scale.setScalar(0.8 + arch * 0.42);
      } else if (kind === 1) {
        // 2. Monumental polished chrome ring rotating dramatically past camera
        grp.position.x = (p - 0.5) * 2.1 * spreadX;
        grp.position.y = (0.5 - p) * 7.8;
        grp.position.z = arch * 2.0 - 0.9;
        grp.rotation.x = 0.5 + p * Math.PI * 1.25;
        grp.rotation.y = p * Math.PI * 1.8;
        grp.scale.setScalar(0.75 + arch * 0.6);
      } else if (kind === 2) {
        // 3. Diagonal metallic twisted sculpture cutting across view
        grp.position.x = (0.5 - p) * 8.6 * spreadX;
        grp.position.y = (0.5 - p) * 6.4;
        grp.position.z = arch * 1.6 - 0.8;
        grp.rotation.x = p * Math.PI * 1.6;
        grp.rotation.y = p * Math.PI * 2.1;
        grp.rotation.z = -0.45;
        grp.scale.setScalar(0.72 + arch * 0.52);
      } else if (kind === 3) {
        // 4. Reflective mirror-chrome sphere sweeping with trailing ring
        grp.position.x = Math.sin((p - 0.5) * Math.PI) * 3.1 * spreadX;
        grp.position.y = (0.5 - p) * 8.2;
        grp.position.z = arch * 1.5 - 1.0;
        grp.rotation.z = p * Math.PI;
        grp.rotation.x = 0.4 + p * 1.1;
        grp.scale.setScalar(0.7 + arch * 0.55);
      } else {
        // 5. Opening orbital chrome structure parting to reveal next project
        grp.position.x = 0;
        grp.position.y = (0.5 - p) * 5.8;
        grp.position.z = arch * 1.5 - 0.8;
        grp.scale.setScalar(0.65 + arch * 0.72);
        const outer = orbitalARefs.current[i];
        const inner = orbitalBRefs.current[i];
        if (outer) {
          outer.rotation.x = 0.35 + p * Math.PI * 1.4;
          outer.rotation.y = p * Math.PI;
          outer.position.x = reducedMotion ? 0 : arch * -1.45 * spreadX;
        }
        if (inner) {
          inner.rotation.x = -0.45 - p * Math.PI * 1.7;
          inner.rotation.z = p * Math.PI * 1.3;
          inner.position.x = reducedMotion ? 0 : arch * 1.45 * spreadX;
        }
      }
    }
  });

  const chromeMat = (
    <meshPhysicalMaterial
      color="#cfd4dc"
      metalness={1.0}
      roughness={0.045}
      clearcoat={1.0}
      clearcoatRoughness={0.025}
      reflectivity={1.0}
      envMapIntensity={1.62}
    />
  );

  const darkChromeMat = (
    <meshPhysicalMaterial
      color="#7a8088"
      metalness={1.0}
      roughness={0.16}
      clearcoat={0.9}
      clearcoatRoughness={0.06}
      envMapIntensity={1.38}
    />
  );

  return (
    <>
      {Array.from({ length: transitionCount }).map((_, i) => {
        const kind = i % 5;
        return (
          <group
            key={`tx-${i}`}
            ref={(el) => {
              groupRefs.current[i] = el;
            }}
            visible={false}
          >
            {kind === 0 && (
              <mesh geometry={geos.ribbon}>
                {chromeMat}
              </mesh>
            )}
            {kind === 1 && (
              <mesh geometry={geos.ring}>
                {chromeMat}
              </mesh>
            )}
            {kind === 2 && (
              <mesh geometry={geos.sculpture}>
                {chromeMat}
              </mesh>
            )}
            {kind === 3 && (
              <>
                <mesh geometry={geos.sphere}>
                  {chromeMat}
                </mesh>
                <mesh geometry={geos.sphereRing} rotation={[1.15, 0.35, 0.2]}>
                  {darkChromeMat}
                </mesh>
              </>
            )}
            {kind === 4 && (
              <>
                <mesh
                  ref={(el) => {
                    orbitalARefs.current[i] = el;
                  }}
                  geometry={geos.orbitOuter}
                >
                  {chromeMat}
                </mesh>
                <mesh
                  ref={(el) => {
                    orbitalBRefs.current[i] = el;
                  }}
                  geometry={geos.orbitInner}
                >
                  {darkChromeMat}
                </mesh>
              </>
            )}
          </group>
        );
      })}
    </>
  );
}

/** Individual centered exhibition artwork frame with strict visible-only video playback */
function ArtworkFrame({
  project,
  onSelect,
  onExpandVideo,
}: {
  project: Project;
  onSelect: () => void;
  onExpandVideo: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [naturalAspect, setNaturalAspect] = useState<string | null>(null);

  const hasVideo = Boolean(project.heroVideoUrl && project.heroVideoUrl.trim().length > 0 && !videoFailed);
  const isPink = project.layoutStyle === 'pink-split';

  useEffect(() => {
    setVideoReady(false);
    setVideoFailed(false);
    setNaturalAspect(null);
  }, [project.heroVideoUrl]);

  useEffect(() => {
    if (!hasVideo) return;
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setHasEntered(true);
          setInView(true);
        } else {
          setInView(false);
        }
      },
      { rootMargin: '460px 0px', threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasVideo]);

  useEffect(() => {
    if (!hasVideo) return;
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    if (inView && hasEntered) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else if (!inView) {
      v.pause();
    }
  }, [inView, hasEntered, hasVideo, project.heroVideoUrl]);

  const resolvedAspect = naturalAspect ?? (project.orientation === 'portrait' ? '4 / 5' : '16 / 10');
  const maxWidth = project.orientation === 'portrait' ? 500 : 780;

  return (
    <article
      className="rb-journey-card"
      style={{
        position: 'relative',
        zIndex: 4,
        width: '100%',
        maxWidth: 920,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'clamp(16px, 2.4vw, 24px)',
      }}
    >
      {/* Centered, moderately sized rounded artwork viewport (locked aspect prevents layout shift) */}
      <div
        ref={frameRef}
        className="rb-work-frame"
        role="button"
        tabIndex={0}
        data-cursor="OPEN"
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth,
          aspectRatio: resolvedAspect,
          borderRadius: 16,
          overflow: 'hidden',
          background: isPink ? '#1b1417' : '#0d0d0f',
          border: '1px solid rgba(216,216,216,0.16)',
          boxShadow: '0 28px 90px rgba(0,0,0,0.78)',
          cursor: 'pointer',
        }}
      >
        {hasVideo ? (
          <>
            {project.heroImageUrl && !videoReady && (
              <img
                src={project.heroImageUrl}
                alt=""
                aria-hidden="true"
                className="rb-work-media"
                referrerPolicy="no-referrer"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            )}
            <video
              ref={videoRef}
              className="rb-work-media"
              src={hasEntered ? project.heroVideoUrl : undefined}
              poster={project.heroImageUrl}
              muted
              loop
              playsInline
              autoPlay={inView}
              preload={inView ? 'metadata' : 'none'}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (v.videoWidth > 0 && v.videoHeight > 0) {
                  setNaturalAspect(`${v.videoWidth} / ${v.videoHeight}`);
                }
              }}
              onLoadedData={() => setVideoReady(true)}
              onCanPlay={(e) => {
                setVideoReady(true);
                if (inView && e.currentTarget.paused) {
                  e.currentTarget.muted = true;
                  e.currentTarget.play().catch(() => {});
                }
              }}
              onPlaying={() => setVideoReady(true)}
              onError={() => {
                setVideoFailed(true);
                setVideoReady(false);
              }}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                opacity: videoReady ? 1 : 0,
                transition: 'opacity 280ms ease',
                transform: 'translateZ(0)',
              }}
            />
          </>
        ) : project.heroImageUrl ? (
          <img
            src={project.heroImageUrl}
            alt={project.title}
            className="rb-work-media"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              background: 'radial-gradient(circle at 50% 42%, #24252a 0%, #0a0a0c 72%)',
            }}
          >
            <svg viewBox="0 0 320 200" style={{ width: '68%', height: 'auto', opacity: 0.48 }} fill="none" aria-hidden="true">
              <circle cx="160" cy="100" r="68" stroke="#f5f5f2" strokeWidth="0.9" />
              <ellipse cx="160" cy="100" rx="108" ry="38" stroke="#f5f5f2" strokeWidth="0.9" transform="rotate(-18 160 100)" />
              <circle cx="160" cy="100" r="8" fill="#f5f5f2" />
            </svg>
          </div>
        )}

        {/* Subtle corner scrim + optional cinema expand button */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, rgba(4,4,6,0.52) 0%, transparent 45%, rgba(4,4,6,0.28) 100%)',
            pointerEvents: 'none',
          }}
        />

        <span
          className="rb-mono"
          style={{
            position: 'absolute',
            top: 14,
            left: 16,
            fontSize: 10,
            letterSpacing: '0.1em',
            color: 'rgba(245,245,242,0.88)',
          }}
        >
          RB / {project.index}
        </span>

        {hasVideo && (
          <span
            className="rb-mono"
            style={{
              position: 'absolute',
              top: 14,
              right: 16,
              fontSize: 10,
              letterSpacing: '0.1em',
              color: 'rgba(245,245,242,0.82)',
            }}
          >
            LOOP · REEL
          </span>
        )}

        {hasVideo && (
          <button
            type="button"
            aria-label={`Play fullscreen preview for ${project.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onExpandVideo();
            }}
            style={{
              position: 'absolute',
              bottom: 14,
              right: 14,
              width: 38,
              height: 38,
              borderRadius: 999,
              border: '1px solid rgba(245,245,242,0.34)',
              background: 'rgba(6,6,8,0.82)',
              color: '#f5f5f2',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Play size={14} fill="currentColor" />
          </button>
        )}
      </div>

      {/* Minimal, art-directed caption row directly beneath the frame */}
      <div
        style={{
          width: '100%',
          maxWidth,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          padding: '0 4px',
        }}
      >
        <div>
          <div className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.09em', color: '#9c9c97', marginBottom: 6 }}>
            {project.index} · {project.category}
            {hasVideo ? ' · Motion Reel' : project.isPlaceholder ? ' · Template Slot' : ` · ${project.client}`}
          </div>
          <h3
            style={{
              fontSize: 'clamp(1.35rem, 2.5vw, 2.15rem)',
              fontWeight: 600,
              letterSpacing: '-0.035em',
              lineHeight: 1.08,
              margin: 0,
              color: '#f5f5f2',
            }}
          >
            {project.title.replace(/^Placeholder \d+ — /, '')}
          </h3>
        </div>

        <button
          type="button"
          onClick={onSelect}
          className="rb-link-underline"
          style={{
            fontSize: 12,
            color: '#f4f4f2',
            borderBottomColor: 'rgba(216,216,216,0.4)',
          }}
        >
          Open project <ArrowUpRight size={14} />
        </button>
      </div>
    </article>
  );
}

interface CinematicProjectJourneyProps {
  projects: Project[];
  onSelectProject: (slug: string) => void;
  onExpandVideo: (project: Project) => void;
  onOpenCms: () => void;
  reducedMotion: boolean;
}

const TRANSITION_LABELS = [
  'Liquid-metal ribbon',
  'Mirror chrome ring',
  'Sculptural torsion',
  'Reflective sphere',
  'Orbital aperture',
];

export default function CinematicProjectJourney({
  projects,
  onSelectProject,
  onExpandVideo,
  onOpenCms,
  reducedMotion,
}: CinematicProjectJourneyProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const transitionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const transitionProgressRef = useRef<number[]>([]);
  const [mountWebgl, setMountWebgl] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const transitionCount = Math.max(0, projects.length - 1);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const [canvasActive, setCanvasActive] = useState(false);

  // Lazy-mount the single shared WebGL transition canvas and pause when off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) setMountWebgl(true);
        setCanvasActive(visible);
      },
      { rootMargin: '1200px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Crisp, bidirectional GSAP ScrollTrigger choreography (zero long pins!)
  useEffect(() => {
    if (!sectionRef.current) return;
    gsap.registerPlugin(ScrollTrigger);
    transitionProgressRef.current = new Array(transitionCount).fill(0);

    const ctx = gsap.context(() => {
      // Gentle enter/exit motion on each centered artwork frame (GPU transform + opacity only)
      gsap.utils.toArray<HTMLElement>('.rb-journey-card').forEach((card) => {
        if (reducedMotion) return;
        gsap.fromTo(
          card,
          { y: 42, scale: 0.94, opacity: 0.25 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'center 52%',
              scrub: 0.25,
            },
          }
        );
      });

      // Drive each unique 3D chrome transition sculpture strictly from its gap's scroll position
      transitionRefs.current.slice(0, transitionCount).forEach((gap, idx) => {
        if (!gap) return;
        ScrollTrigger.create({
          trigger: gap,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            transitionProgressRef.current[idx] = self.progress;
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [projects.length, transitionCount, reducedMotion]);

  return (
    <div ref={sectionRef} style={{ position: 'relative', background: '#050505', color: '#f4f4f2' }}>
      {/* Editorial Header */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          maxWidth: 1440,
          margin: '0 auto',
          padding: 'clamp(64px, 9vw, 112px) var(--rb-pad-x) clamp(32px, 5vw, 56px)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div>
          <p className="rb-kicker" style={{ marginBottom: 12, color: '#9c9c97' }}>
            05 — Exhibition journey
          </p>
          <h2 className="rb-h2" style={{ color: '#f5f5f2', margin: 0 }}>
            Selected <span className="rb-serif">works.</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenCms}
          className="rb-mono"
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            fontSize: 11,
            color: '#c8c8c3',
            textDecoration: 'underline',
          }}
        >
          Manage projects &amp; attach real videos
        </button>
      </div>

      {/* Journey Viewport Wrapper with ONE shared sticky WebGL chrome layer */}
      <div style={{ position: 'relative' }}>
        {mountWebgl && !contextLost && transitionCount > 0 && (
          <div
            aria-hidden="true"
            style={{
              position: 'sticky',
              top: 0,
              height: '100svh',
              marginBottom: '-100svh',
              width: '100%',
              pointerEvents: 'none',
              zIndex: 6,
              overflow: 'hidden',
            }}
          >
            <TransitionBoundary fallback={null}>
              <Canvas
                frameloop={canvasActive ? 'always' : 'demand'}
                camera={{ position: [0, 0, isMobile ? 7.8 : 6.4], fov: isMobile ? 46 : 42 }}
                dpr={isSoftwareGl || isMobile ? 1 : [1, 1.5]}
                gl={{
                  alpha: true,
                  antialias: !isSoftwareGl && !isMobile,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.15,
                }}
                onCreated={({ gl }) => {
                  const dom = gl.domElement;
                  dom.addEventListener('webglcontextlost', (e) => {
                    e.preventDefault();
                    setContextLost(true);
                  });
                  dom.addEventListener('webglcontextrestored', () => setContextLost(false));
                }}
              >
                <ambientLight intensity={0.07} />
                <directionalLight position={[6, 8, 7]} intensity={2.1} color="#f4f4f2" />
                <directionalLight position={[-6, -3, 4]} intensity={1.0} color="#c8cdd6" />
                <directionalLight position={[0, 4, -8]} intensity={2.0} color="#f4f4f2" />

                <ChromeTransitionStage
                  transitionProgressRef={transitionProgressRef}
                  transitionCount={transitionCount}
                  isMobile={isMobile}
                  reducedMotion={reducedMotion}
                />

                <ChromeStudioEnv resolution={isMobile ? 64 : 128} variant="obsidian" />
              </Canvas>
            </TransitionBoundary>
          </div>
        )}

        {/* Continuous centered vertical exhibition sequence */}
        <div style={{ padding: isMobile ? '0 var(--rb-pad-x) 48px' : '0 var(--rb-pad-x) clamp(68px, 9vw, 120px)' }}>
          {projects.map((project, idx) => {
            const isLast = idx === projects.length - 1;
            return (
              <div key={project.id}>
                <div
                  style={{
                    minHeight: isMobile ? 'auto' : isLast ? 'clamp(360px, 58svh, 620px)' : 'clamp(460px, 76svh, 760px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: isMobile ? (isLast ? '22px 0 18px' : '22px 0') : 'clamp(28px, 4vw, 48px) 0',
                  }}
                >
                  <ArtworkFrame
                    project={project}
                    onSelect={() => onSelectProject(project.slug)}
                    onExpandVideo={() => onExpandVideo(project)}
                  />
                </div>

                {/* Dedicated chrome transition zone between every consecutive project pair */}
                {!isLast && (
                  <div
                    ref={(el) => {
                      transitionRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    style={{
                      position: 'relative',
                      height: isMobile ? 'clamp(140px, 24svh, 210px)' : 'clamp(240px, 40svh, 390px)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                  {/* Subtle fine orbital tick line connecting consecutive artworks */}
                  <div
                    style={{
                      width: 1,
                      height: '72%',
                      background: 'linear-gradient(to bottom, transparent, rgba(216,216,216,0.2), transparent)',
                    }}
                  />
                    <span
                      className="rb-mono"
                      style={{
                        position: 'absolute',
                        right: 'max(0px, 4%)',
                        fontSize: 9,
                        letterSpacing: '0.16em',
                        color: 'rgba(244,244,242,0.36)',
                        textTransform: 'uppercase',
                      }}
                    >
                      {TRANSITION_LABELS[idx % TRANSITION_LABELS.length]}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
