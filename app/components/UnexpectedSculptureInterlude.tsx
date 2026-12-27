'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { detectSoftwareGl } from './chromeGlyphs';

class LiquidTransitionBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful CSS liquid-chrome fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/* GLSL Shader — Full-Screen Liquid Chromium Water Curtain Transition         */
/* Floods full screen past Built on Trust, then parts open to reveal Earth.   */
/* -------------------------------------------------------------------------- */

const LIQUID_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const LIQUID_FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uProgress;
  uniform float uAspect;
  uniform vec2 uPointer;

  varying vec2 vUv;

  // Smooth multi-octave molten mercury wave heightfield (zero blue cast)
  float waveHeight(vec2 p, float t) {
    float h = 0.0;
    h += sin(p.x * 2.3 + t * 0.95 + cos(p.y * 1.8 - t * 0.65)) * 0.44;
    h += sin(p.x * 4.7 - p.y * 3.0 + t * 1.25) * 0.24;
    h += cos(p.y * 6.0 + p.x * 2.1 - t * 1.05) * 0.16;
    h += sin(length(p - uPointer * 0.65) * 7.2 - t * 1.85) * 0.14;
    h += cos((p.x + p.y) * 9.2 + t * 0.72) * 0.06;
    return h;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) * 2.2;
    float t = uTime * 0.85;

    // Finite-difference normals for crisp molten chromium studio reflections
    float eps = 0.018;
    float h0 = waveHeight(p, t);
    float hx = waveHeight(p + vec2(eps, 0.0), t);
    float hy = waveHeight(p + vec2(0.0, eps), t);
    vec3 N = normalize(vec3((h0 - hx) * 3.5, (h0 - hy) * 3.5, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);

    // Three neutral architectural softbox banks
    vec3 L1 = normalize(vec3(-0.62, 0.58, 0.72));
    vec3 L2 = normalize(vec3(0.74, 0.24, 0.64));
    vec3 L3 = normalize(vec3(0.05, -0.78, 0.62));

    vec3 R = reflect(-V, N);
    float envStripe1 = smoothstep(0.18, 0.92, sin(R.y * 5.2 + R.x * 1.8 + t * 0.45) * 0.5 + 0.5);
    float envStripe2 = smoothstep(0.42, 0.98, cos(R.x * 4.4 - R.y * 2.6 - t * 0.3) * 0.5 + 0.5);
    float envDark = smoothstep(-0.32, 0.58, N.y);

    vec3 baseObsidian = vec3(0.022, 0.022, 0.025);
    vec3 brushedSilver = vec3(0.68, 0.68, 0.69);
    vec3 mirrorChrome = vec3(0.97, 0.97, 0.96);

    vec3 chrome = mix(baseObsidian, brushedSilver, envStripe1 * 0.74 * envDark + 0.15);
    chrome = mix(chrome, mirrorChrome, pow(envStripe2, 3.0) * 0.88);

    // Sharp liquid specular ribbons
    float spec1 = pow(max(0.0, dot(N, normalize(L1 + V))), 44.0);
    float spec2 = pow(max(0.0, dot(N, normalize(L2 + V))), 28.0);
    float spec3 = pow(max(0.0, dot(N, normalize(L3 + V))), 32.0);
    chrome += vec3(0.98, 0.98, 0.97) * (spec1 * 1.15 + spec2 * 0.48 + spec3 * 0.3);

    float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.8);
    chrome += vec3(0.84, 0.84, 0.85) * fresnel * 0.46;

    // Organic ripple edge for both pouring flood & center parting reveal
    float rippleEdge = sin(uv.x * 7.2 + t * 0.7) * 0.055 + cos(uv.x * 13.0 - t * 0.55) * 0.026 + h0 * 0.045;

    // Phase 1 (0.0 -> 0.44): Molten liquid chromium floods from top to completely COVER the screen
    float pourFront = mix(-0.18, 1.38, smoothstep(0.0, 0.44, uProgress));
    float enterMask = smoothstep(pourFront + 0.09, pourFront - 0.09, (1.0 - uv.y) + rippleEdge);

    // Phase 2 (0.44 -> 0.50): Full-screen molten chrome swell holding across 100% of viewport
    // Phase 3 (0.50 -> 0.90): Curtain parts open from center directly onto Creative work. Global impact. & Earth
    float exitWave = smoothstep(0.50, 0.90, uProgress);
    float partRadius = exitWave * 1.52;
    float aspectScale = max(0.75, min(1.35, uAspect * 0.62));
    float centerDist = length(vec2((uv.x - 0.5) * aspectScale, (uv.y - 0.5) * 1.05)) + rippleEdge * 0.72;
    float exitMask = smoothstep(partRadius - 0.16, partRadius + 0.12, centerDist);

    float alpha = enterMask * mix(1.0, exitMask, smoothstep(0.48, 0.56, uProgress));

    // Gleaming mercury meniscus crest right along the leading flood wave & parting aperture
    float frontCrest = exp(-pow(((1.0 - uv.y) + rippleEdge - pourFront) / 0.045, 2.0))
      * smoothstep(0.02, 0.12, uProgress)
      * (1.0 - smoothstep(0.40, 0.50, uProgress));
    float partCrest = exp(-pow((centerDist - partRadius) / 0.052, 2.0))
      * smoothstep(0.50, 0.58, uProgress)
      * (1.0 - smoothstep(0.86, 0.95, uProgress));

    chrome += vec3(0.98, 0.98, 0.97) * (frontCrest * 1.05 + partCrest * 0.95);

    // Subtle global fade at extreme ends so activation & completion have zero pop and clear cleanly on nav jump
    float globalEnv = smoothstep(0.0, 0.04, uProgress) * (1.0 - smoothstep(0.88, 0.95, uProgress));
    float outAlpha = clamp(alpha * globalEnv, 0.0, 1.0);

    if (outAlpha < 0.004) discard;
    gl_FragColor = vec4(chrome, outAlpha);
  }
`;

function LiquidChromeWaveMesh({
  progressRef,
  pointerRef,
  reducedMotion,
}: {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const smoothedProgressRef = useRef(0);

  const geo = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: LIQUID_VERT,
        fragmentShader: LIQUID_FRAG,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uProgress: { value: 0 },
          uAspect: { value: 16 / 9 },
          uPointer: { value: new THREE.Vector2(0, 0) },
        },
        depthTest: false,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const shader = matRef.current ?? mat;
    const targetP = reducedMotion ? 0 : progressRef.current;
    smoothedProgressRef.current += (targetP - smoothedProgressRef.current) * (1 - Math.exp(-dt * 9.0));

    shader.uniforms.uTime.value = state.clock.elapsedTime;
    shader.uniforms.uProgress.value = smoothedProgressRef.current;
    shader.uniforms.uAspect.value = state.size.width / Math.max(1, state.size.height);
    shader.uniforms.uPointer.value.lerp(
      new THREE.Vector2(pointerRef.current.x, pointerRef.current.y),
      1 - Math.exp(-dt * 5.0)
    );
  });

  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

function LiquidChromeFallback() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse 90% 65% at 50% 50%, rgba(232,232,230,0.45) 0%, rgba(92,92,96,0.68) 48%, rgba(8,8,10,0.92) 100%)',
      }}
    />
  );
}

/**
 * Full-screen scroll-driven liquid-chromium transition between Built on Trust and Earth.
 * Floods the entire viewport past Built on Trust, displays "Unexpected by nature.",
 * then parts open from the center to reveal the live vivid 3D Earth underneath.
 */
export default function UnexpectedSculptureInterlude({
  reducedMotion = false,
}: {
  reducedMotion?: boolean;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  const [mounted, setMounted] = useState(false);
  const [overlayActive, setOverlayActive] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    setMounted(true);
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let activeState = false;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Seam sits right at the top of Global Client Earth (zero black spacer height!).
      // Floods full screen as Built on Trust leaves, peaks on "Unexpected by nature.",
      // and parts open directly onto "Creative work. Global impact." + 3D Earth,
      // clearing completely before the section locks under the fixed header.
      const raw = (vh * 1.06 - rect.top) / Math.max(1, vh * 1.02);
      const p = Math.max(0, Math.min(1, raw));
      progressRef.current = p;

      const shouldBeActive = p > 0.005 && p < 0.955;
      if (shouldBeActive !== activeState) {
        activeState = shouldBeActive;
        setOverlayActive(shouldBeActive);
      }

      if (overlayRef.current) {
        overlayRef.current.style.visibility = shouldBeActive ? 'visible' : 'hidden';
        overlayRef.current.style.opacity = shouldBeActive ? '1' : '0';
      }

      if (titleRef.current) {
        // Title rides cleanly across the full-screen molten chrome swell (0.20 -> 0.66)
        const fadeIn = Math.max(0, Math.min(1, (p - 0.20) / 0.14));
        const fadeOut = 1 - Math.max(0, Math.min(1, (p - 0.50) / 0.15));
        const op = fadeIn * fadeOut;
        const scale = 0.96 + Math.min(1, p * 1.15) * 0.08;
        const yShift = (0.44 - p) * 28;
        titleRef.current.style.opacity = op.toFixed(3);
        titleRef.current.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [reducedMotion]);

  const showPortal = mounted && !reducedMotion && !contextLost;

  return (
    <>
      {/* Zero-height seam anchor directly above Global Client Earth (eliminates empty black screen) */}
      <div
        id="unexpected-interlude"
        ref={sectionRef}
        aria-label="Liquid chrome transition"
        style={{
          position: 'relative',
          height: reducedMotion ? 'auto' : 0,
          padding: reducedMotion ? '48px 24px 0' : 0,
          width: '100%',
          background: reducedMotion ? '#030305' : 'transparent',
          color: '#f4f4f2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        {reducedMotion && (
          <h2
            style={{
              margin: 0,
              fontSize: 'clamp(1.8rem, 4.8vw, 4rem)',
              fontWeight: 500,
              letterSpacing: '-0.045em',
              color: '#f7f7f5',
            }}
          >
            Unexpected by{' '}
            <span className="rb-serif" style={{ fontWeight: 400 }}>
              nature.
            </span>
          </h2>
        )}
      </div>

      {/* Fixed full-screen liquid-chromium curtain covering 100vw x 100vh and parting into Earth */}
      {showPortal &&
        createPortal(
          <div
            ref={overlayRef}
            aria-hidden="true"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 42,
              pointerEvents: 'none',
              visibility: 'hidden',
              opacity: 0,
              overflow: 'hidden',
              transition: 'opacity 140ms ease',
            }}
          >
            <LiquidTransitionBoundary fallback={<LiquidChromeFallback />}>
              <Canvas
                frameloop={overlayActive ? 'always' : 'demand'}
                orthographic
                camera={{ position: [0, 0, 1], zoom: 1 }}
                dpr={isSoftwareGl || isMobile ? 1 : [1, 1.5]}
                gl={{
                  alpha: true,
                  antialias: false,
                  premultipliedAlpha: false,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.08,
                }}
                onCreated={({ gl }) => {
                  gl.setClearColor(0x000000, 0);
                  const dom = gl.domElement;
                  const onLost = (e: Event) => {
                    e.preventDefault();
                    setContextLost(true);
                  };
                  dom.addEventListener('webglcontextlost', onLost, { once: true });
                  dom.addEventListener('webglcontextrestored', () => setContextLost(false));
                }}
              >
                <LiquidChromeWaveMesh
                  progressRef={progressRef}
                  pointerRef={pointerRef}
                  reducedMotion={reducedMotion}
                />
              </Canvas>
            </LiquidTransitionBoundary>

            <div
              ref={titleRef}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '0 24px',
                opacity: 0,
                willChange: 'transform, opacity',
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: 'clamp(2.2rem, 6.2vw, 5.6rem)',
                  fontWeight: 500,
                  letterSpacing: '-0.045em',
                  lineHeight: 0.96,
                  color: '#f7f7f5',
                  textShadow: '0 16px 48px rgba(0, 0, 0, 0.78)',
                }}
              >
                Unexpected by{' '}
                <span className="rb-serif" style={{ fontWeight: 400 }}>
                  nature.
                </span>
              </h2>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
