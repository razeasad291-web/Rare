'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import ChromeStudioEnv from './ChromeStudioEnv';
import { detectSoftwareGl } from './chromeGlyphs';
import PortfolioCylinder3D from './PortfolioCylinder3D';
import type { Project } from '../data/studio';

class BridgeBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/**
 * ONE monumental liquid-chrome monolith sculpture descending smoothly from
 * Section 3 into Section 4, rotating as it falls, expanding until its mirror
 * surface fills the viewport, then parting away to unveil the 360° gallery.
 */
function ChromeDropSculpture({
  dropProgressRef,
  isMobile,
}: {
  dropProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
}) {
  const sculptRef = useRef<THREE.Mesh>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);

  // One substantial sculpted metallic torus-knot prism (zero clutter / circles)
  const geo = useMemo(() => {
    const tubular = isMobile ? 52 : 92;
    const radial = isMobile ? 14 : 24;
    return new THREE.TorusKnotGeometry(1.15, 0.36, tubular, radial, 2, 3);
  }, [isMobile]);

  useEffect(() => {
    return () => geo.dispose();
  }, [geo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = dropProgressRef.current; // 0..1 spanning Section 3 -> Section 4 reveal
    const mesh = sculptRef.current;
    if (!mesh) return;

    // Travelling studio highlight across polished bevels
    if (keyRef.current) {
      keyRef.current.position.set(
        Math.sin(p * Math.PI * 2) * 8,
        6 - p * 4,
        7
      );
    }

    // Phase 1 (0..0.55): descend from above & rotate with weighty metallic poise
    // Phase 2 (0.55..0.88): expand across lens so reflective chrome fills viewport
    // Phase 3 (0.88..1.0): fly past camera revealing the dark 360° studio behind
    const descendP = Math.min(1, p / 0.58);
    const expandP = Math.max(0, Math.min(1, (p - 0.52) / 0.42));
    const easedExpand = expandP * expandP * (3 - 2 * expandP);

    const targetY = 3.8 * (1 - descendP) - easedExpand * 0.4;
    const targetZ = -1.6 + descendP * 1.9 + easedExpand * 5.8;
    const targetScale = 0.72 + descendP * 0.58 + easedExpand * 3.1;

    mesh.position.y = THREE.MathUtils.damp(mesh.position.y, targetY, 10.5, dt);
    mesh.position.z = THREE.MathUtils.damp(mesh.position.z, targetZ, 10.5, dt);
    mesh.scale.setScalar(THREE.MathUtils.damp(mesh.scale.x, targetScale, 10.5, dt));
    mesh.rotation.x = THREE.MathUtils.damp(mesh.rotation.x, p * Math.PI * 1.65 + 0.3, 9.2, dt);
    mesh.rotation.y = THREE.MathUtils.damp(mesh.rotation.y, p * Math.PI * 2.25 + state.clock.elapsedTime * 0.14, 9.2, dt);

    // Subtle camera tracking downward into the 360° studio
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, (0.5 - descendP) * 0.7, 8, dt);
    state.camera.lookAt(0, -easedExpand * 0.25, 0);
  });

  return (
    <>
      <directionalLight ref={keyRef} position={[6, 6, 7]} intensity={2.2} color="#f4f4f2" />
      <directionalLight position={[-7, -2, 4]} intensity={1.1} color="#b8bec8" />
      <directionalLight position={[0, 3, -8]} intensity={2.1} color="#e8ebef" />

      <mesh ref={sculptRef} geometry={geo} position={[0, 3.8, -1.6]}>
        <meshPhysicalMaterial
          color="#cfd4dc"
          metalness={1.0}
          roughness={0.048}
          clearcoat={1.0}
          clearcoatRoughness={0.028}
          reflectivity={1.0}
          envMapIntensity={1.65}
        />
      </mesh>
    </>
  );
}

interface ChromeDropBridgeProps {
  projects: Project[];
  cylinderScrollRef: React.MutableRefObject<number>;
  onSelectProject: (slug: string) => void;
  reducedMotion: boolean;
}

/**
 * Connected Section 3 -> Section 4 bridge:
 * Single mirror-chrome sculpture descends from "Start. Join it today."
 * expands to fill the screen with chrome, then reveals the interactive 360° gallery.
 */
export default function ChromeDropBridge({
  projects,
  cylinderScrollRef,
  onSelectProject,
  reducedMotion,
}: ChromeDropBridgeProps) {
  const bridgeRef = useRef<HTMLDivElement>(null);
  const dropSectionRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dropProgressRef = useRef(0);
  const [mountDrop, setMountDrop] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Eagerly pre-mount drop WebGL canvas on idle so it is instant when scrolling to "Start. Join it today."
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let timerId: number | undefined;
    let idleId: number | undefined;
    if (win.requestIdleCallback) {
      idleId = win.requestIdleCallback(() => setMountDrop(true), { timeout: 600 });
    } else {
      timerId = window.setTimeout(() => setMountDrop(true), 220);
    }
    return () => {
      if (idleId !== undefined && win.cancelIdleCallback) win.cancelIdleCallback(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, []);

  // Pause render loop cleanly when far off-screen
  useEffect(() => {
    const el = dropSectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) setMountDrop(true);
        setDropActive(visible);
      },
      { rootMargin: '1400px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!dropSectionRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: dropSectionRef.current,
        start: 'top bottom',
        end: 'bottom 15%',
        scrub: true,
        onUpdate: (self) => {
          dropProgressRef.current = self.progress;
          // Smooth flash fade out before the sculpture reaches the near plane
          if (overlayRef.current) {
            const fadeOut = self.progress > 0.72 ? 1 - (self.progress - 0.72) / 0.28 : 1;
            const eased = Math.max(0, Math.min(1, fadeOut));
            const op = eased * eased * (3 - 2 * eased);
            overlayRef.current.style.opacity = String(op);
            overlayRef.current.style.visibility = op <= 0.01 ? 'hidden' : 'visible';
          }
        },
      });
    }, bridgeRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={bridgeRef} style={{ position: 'relative', background: '#050505' }}>
      {/* SECTION 3 — START / JOIN IT TODAY */}
      <section
        id="universe"
        ref={dropSectionRef}
        data-tone="dark"
        style={{
          position: 'relative',
          minHeight: 'clamp(640px, 118svh, 1180px)',
          background: '#050505',
          color: '#f4f4f2',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 'clamp(56px, 8vw, 96px) var(--rb-pad-x)',
          overflow: 'hidden',
        }}
      >
        {/* Minimal top typography */}
        <div
          style={{
            position: 'relative',
            zIndex: 4,
            maxWidth: 1440,
            width: '100%',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 16,
            pointerEvents: 'none',
          }}
        >
          <div>
            <p className="rb-kicker" style={{ marginBottom: 10, color: '#9c9c97' }}>
              03 — Step inside
            </p>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3.6vw, 3.2rem)', fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.0, margin: 0, color: '#f5f5f2' }}>
              Start. <span className="rb-serif">Join it today.</span>
            </h2>
          </div>
          <span className="rb-mono" style={{ fontSize: 11, color: '#787873' }}>
            Scroll into the 360° studio
          </span>
        </div>

        {/* Connected mirror-chrome sculpture canvas seamlessly spanning Section 3 into Section 4 */}
        {mountDrop && !contextLost && (
          <div
            ref={overlayRef}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              pointerEvents: 'none',
              willChange: 'opacity',
            }}
          >
            <BridgeBoundary fallback={null}>
              <Canvas
                frameloop={dropActive ? 'always' : 'demand'}
                camera={{ position: [0, 0, isMobile ? 6.6 : 5.4], fov: isMobile ? 44 : 40, near: 0.5, far: 30 }}
                dpr={isSoftwareGl || isMobile ? 1 : [1, 1.5]}
                gl={{
                  alpha: true,
                  antialias: !isSoftwareGl && !isMobile,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.18,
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
                <ChromeDropSculpture dropProgressRef={dropProgressRef} isMobile={isMobile} />
                <ChromeStudioEnv resolution={isMobile ? 64 : 128} variant="obsidian" />
              </Canvas>
            </BridgeBoundary>
          </div>
        )}

        {/* Bottom chrome gradient veil easing cleanly into Section 4's obsidian studio */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '32%',
            zIndex: 3,
            pointerEvents: 'none',
            background: 'linear-gradient(to bottom, transparent 0%, rgba(5,5,6,0.92) 100%)',
          }}
        />

        <div
          style={{
            position: 'relative',
            zIndex: 4,
            maxWidth: 1440,
            width: '100%',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            pointerEvents: 'none',
          }}
        >
          <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.14em', color: '#8f8f8a', textTransform: 'uppercase' }}>
            Entering 360° panoramic environment ↓
          </span>
        </div>
      </section>

      {/* SECTION 4 — EXISTING INTERACTIVE 360-DEGREE STUDIO GALLERY */}
      <section id="gallery-360" data-tone="dark" className="rb-dark" style={{ position: 'relative' }}>
        <PortfolioCylinder3D
          projects={projects}
          scrollProgress={cylinderScrollRef}
          onSelectProject={onSelectProject}
          reducedMotion={reducedMotion}
        />
      </section>
    </div>
  );
}
