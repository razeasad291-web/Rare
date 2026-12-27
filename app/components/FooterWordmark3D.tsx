'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import ChromeStudioEnv from './ChromeStudioEnv';
import {
  CHROME_PALETTE,
  createBrushedChromeRoughnessMap,
  createChromeGlyphGeometry,
  detectSoftwareGl,
  GLYPH_ADVANCE,
  type GlyphLetter,
} from './chromeGlyphs';

class WordmarkBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful typographic fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function measureWordWidth(word: string, tracking: number): number {
  const letters = word.split('') as GlyphLetter[];
  return letters.reduce((acc, ch, i) => acc + GLYPH_ADVANCE[ch] + (i < letters.length - 1 ? tracking : 0), 0);
}

function layoutWord(word: string, tracking = 0.08): { letter: GlyphLetter; x: number }[] {
  const letters = word.split('') as GlyphLetter[];
  const total = measureWordWidth(word, tracking);
  let cursor = -total / 2;
  return letters.map((letter) => {
    const adv = GLYPH_ADVANCE[letter];
    const x = cursor + adv / 2;
    cursor += adv + tracking;
    return { letter, x };
  });
}

/* -------------------------------------------------------------------------- */
/* Crisp pin-sharp circular star sprite + delicate 4-point diffraction flare  */
/* -------------------------------------------------------------------------- */
function createStarPointSprite(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.14, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.32, 'rgba(220,230,248,0.28)');
    g.addColorStop(0.65, 'rgba(180,196,225,0.05)');
    g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStarFlareSprite(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c * 0.42);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.22, 'rgba(238,244,252,0.72)');
    g.addColorStop(0.6, 'rgba(196,208,228,0.12)');
    g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const hx = ctx.createLinearGradient(0, c, size, c);
    hx.addColorStop(0.0, 'rgba(255,255,255,0)');
    hx.addColorStop(0.38, 'rgba(220,230,248,0.18)');
    hx.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    hx.addColorStop(0.62, 'rgba(220,230,248,0.18)');
    hx.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = hx;
    ctx.fillRect(0, c - 1.2, size, 2.4);

    const vy = ctx.createLinearGradient(c, 0, c, size);
    vy.addColorStop(0.0, 'rgba(255,255,255,0)');
    vy.addColorStop(0.38, 'rgba(220,230,248,0.18)');
    vy.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    vy.addColorStop(0.62, 'rgba(220,230,248,0.18)');
    vy.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = vy;
    ctx.fillRect(c - 1.2, 0, 2.4, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  varying vec3 vColor;
  varying float vTwinkle;
  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vColor = color;
    float wave = sin(uTime * aSpeed + aPhase);
    float pulse = 0.42 + 0.58 * (wave * wave);
    vTwinkle = pulse;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (15.5 / max(1.0, -mvPosition.z)) * (0.8 + 0.35 * pulse);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec4 tex = texture2D(uTexture, gl_PointCoord);
    float alpha = tex.a * uOpacity * vTwinkle;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor * tex.rgb, alpha);
  }
`;

const STAR_TINTS: [number, number, number][] = [
  [1.0, 1.0, 1.0],
  [0.88, 0.92, 0.98],
  [0.94, 0.95, 0.98],
  [0.78, 0.84, 0.94],
  [0.98, 0.98, 1.0],
];

/* -------------------------------------------------------------------------- */
/* Multi-depth celestial Starfield strictly BEHIND the centered RARE BUILD    */
/* -------------------------------------------------------------------------- */
function FooterStarfield({
  pointer,
  isPortrait,
  isSoftwareGl,
  reducedMotion,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  isPortrait: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
}) {
  const deepRef = useRef<THREE.Points>(null);
  const midRef = useRef<THREE.Points>(null);
  const heroRef = useRef<THREE.Points>(null);

  const starSprite = useMemo(() => createStarPointSprite(64), []);
  const flareSprite = useMemo(() => createStarFlareSprite(128), []);

  const { deepGeo, midGeo, heroGeo } = useMemo(() => {
    const hash = (n: number) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };

    const makeStarLayer = (
      count: number,
      spreadX: number,
      spreadY: number,
      zMin: number,
      zMax: number,
      seedOffset: number,
      sizeMin: number,
      sizeMax: number,
      speedMin: number,
      speedMax: number,
      clearCenterBand: boolean
    ) => {
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const phases = new Float32Array(count);
      const speeds = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const idx = i + seedOffset;
        const r1 = hash(idx * 1.13);
        const r2 = hash(idx * 2.71);
        const r3 = hash(idx * 4.19);
        const r4 = hash(idx * 6.07);
        const r5 = hash(idx * 8.33);
        const i3 = i * 3;

        const px = (r1 - 0.5) * spreadX;
        let py = (r2 - 0.5) * spreadY;
        const pz = zMin + r3 * (zMax - zMin);

        // Gently keep large 4-point hero diffraction flares away from the center wordmark band
        if (clearCenterBand && Math.abs(px) < 7.2 && Math.abs(py) < 1.9) {
          py = py >= 0 ? py + 2.0 : py - 2.0;
        }

        pos[i3] = px;
        pos[i3 + 1] = py;
        pos[i3 + 2] = pz;

        const tint = STAR_TINTS[Math.floor(r4 * STAR_TINTS.length) % STAR_TINTS.length];
        const lum = 0.62 + r5 * 0.38;
        col[i3] = tint[0] * lum;
        col[i3 + 1] = tint[1] * lum;
        col[i3 + 2] = tint[2] * lum;

        sizes[i] = sizeMin + Math.pow(r4, 2.2) * (sizeMax - sizeMin);
        phases[i] = r5 * Math.PI * 2;
        speeds[i] = speedMin + r1 * (speedMax - speedMin);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
      return geo;
    };

    const scale = isPortrait || isSoftwareGl ? 0.48 : 1;
    return {
      deepGeo: makeStarLayer(Math.round(940 * scale), 30, 16, -15.5, -8.5, 17, 1.3, 3.2, 0.35, 1.05, false),
      midGeo: makeStarLayer(Math.round(280 * scale), 24, 13, -8.2, -3.8, 1201, 2.2, 5.4, 0.85, 2.1, false),
      heroGeo: makeStarLayer(Math.round(34 * scale), 22, 11.5, -6.8, -2.6, 4801, 8.5, 16.0, 0.6, 1.4, true),
    };
  }, [isPortrait, isSoftwareGl]);

  const { deepMat, midMat, heroMat } = useMemo(() => {
    const pr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const makeMat = (texture: THREE.CanvasTexture, baseOpacity: number) =>
      new THREE.ShaderMaterial({
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: baseOpacity },
          uPixelRatio: { value: pr },
          uTexture: { value: texture },
        },
      });
    return {
      deepMat: makeMat(starSprite, 0.68),
      midMat: makeMat(starSprite, 0.82),
      heroMat: makeMat(flareSprite, 0.78),
    };
  }, [starSprite, flareSprite]);

  useEffect(() => {
    return () => {
      deepGeo.dispose();
      midGeo.dispose();
      heroGeo.dispose();
      deepMat.dispose();
      midMat.dispose();
      heroMat.dispose();
      starSprite.dispose();
      flareSprite.dispose();
    };
  }, [deepGeo, midGeo, heroGeo, deepMat, midMat, heroMat, starSprite, flareSprite]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = reducedMotion ? 1.2 : state.clock.elapsedTime;
    const px = pointer.current.x;
    const py = pointer.current.y;

    deepMat.uniforms.uTime.value = t;
    midMat.uniforms.uTime.value = t;
    heroMat.uniforms.uTime.value = t;

    if (deepRef.current) {
      deepRef.current.position.x = THREE.MathUtils.damp(deepRef.current.position.x, px * -0.14, 2.5, dt);
      deepRef.current.position.y = THREE.MathUtils.damp(deepRef.current.position.y, py * -0.09, 2.5, dt);
      if (!reducedMotion) {
        deepRef.current.rotation.z = t * 0.004;
      }
    }
    if (midRef.current) {
      midRef.current.position.x = THREE.MathUtils.damp(midRef.current.position.x, px * -0.28, 2.8, dt);
      midRef.current.position.y = THREE.MathUtils.damp(midRef.current.position.y, py * -0.16, 2.8, dt);
      if (!reducedMotion) {
        midRef.current.rotation.z = t * 0.0065;
      }
    }
    if (heroRef.current) {
      heroRef.current.position.x = THREE.MathUtils.damp(heroRef.current.position.x, px * -0.44, 3.0, dt);
      heroRef.current.position.y = THREE.MathUtils.damp(heroRef.current.position.y, py * -0.24, 3.0, dt);
    }
  });

  return (
    <group>
      <points ref={deepRef} geometry={deepGeo} material={deepMat} renderOrder={0} />
      <points ref={midRef} geometry={midGeo} material={midMat} renderOrder={1} />
      <points ref={heroRef} geometry={heroGeo} material={heroMat} renderOrder={2} />
    </group>
  );
}

/**
 * Hero-grade luxury sculpted chromium RARE BUILD wordmark matching Opening3DScene:
 * deep multi-segment bevels, brushed metal roughness/bump maps, full-strength
 * obsidian-studio reflections, balanced 3-point key/rim/fill lighting + gliding
 * platinum face highlight, and viewport-aware framing so every letter stays
 * unmistakably sharp, bold, and 100% visible across every screen size.
 */
function LuxuryChromeRareBuildRig({
  pointer,
  reducedMotion,
  isPortrait,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  isPortrait: boolean;
}) {
  const { gl, viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const sweepKeyRef = useRef<THREE.DirectionalLight>(null);
  const sweepRimRef = useRef<THREE.DirectionalLight>(null);
  const accentStripRef = useRef<THREE.PointLight>(null);

  const geos = useMemo(() => {
    const opts: THREE.ExtrudeGeometryOptions = {
      depth: isPortrait ? 0.58 : 0.72,
      curveSegments: isPortrait ? 24 : 34,
      bevelEnabled: true,
      bevelSegments: isPortrait ? 8 : 14,
      steps: 1,
      bevelSize: 0.056,
      bevelThickness: 0.105,
    };
    return {
      R: createChromeGlyphGeometry('R', opts),
      A: createChromeGlyphGeometry('A', opts),
      E: createChromeGlyphGeometry('E', opts),
      B: createChromeGlyphGeometry('B', opts),
      U: createChromeGlyphGeometry('U', opts),
      I: createChromeGlyphGeometry('I', opts),
      L: createChromeGlyphGeometry('L', opts),
      D: createChromeGlyphGeometry('D', opts),
    };
  }, [isPortrait]);

  const brushedMap = useMemo(() => {
    const map = createBrushedChromeRoughnessMap(256, 0.15);
    if (map) {
      map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    }
    return map;
  }, [gl]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  useEffect(() => {
    return () => {
      brushedMap?.dispose();
    };
  }, [brushedMap]);

  const placement = useMemo(() => {
    if (isPortrait) {
      const rareW = measureWordWidth('RARE', 0.1);
      const buildW = measureWordWidth('BUILD', 0.09);
      const maxWordW = Math.max(rareW, buildW);
      const totalH = 3.55;
      const rare = layoutWord('RARE', 0.1).map((item) => ({ ...item, y: 0.96 }));
      const build = layoutWord('BUILD', 0.09).map((item) => ({ ...item, y: -0.96 }));
      return { items: [...rare, ...build], width: maxWordW, height: totalH };
    }

    const tracking = 0.11;
    const wordGap = 0.92;
    const rareW = measureWordWidth('RARE', tracking);
    const buildW = measureWordWidth('BUILD', tracking);
    const totalW = rareW + wordGap + buildW;
    const rareCenter = -totalW / 2 + rareW / 2;
    const buildCenter = totalW / 2 - buildW / 2;

    const rare = layoutWord('RARE', tracking).map((item) => ({ ...item, x: item.x + rareCenter, y: 0 }));
    const build = layoutWord('BUILD', tracking).map((item) => ({ ...item, x: item.x + buildCenter, y: 0 }));
    return { items: [...rare, ...build], width: totalW, height: 1.75 };
  }, [isPortrait]);

  // Fit seamlessly inside current viewport with generous luxury margins — never clipped!
  const fitScale = useMemo(() => {
    const scaleByWidth = (viewport.width * (isPortrait ? 0.86 : 0.84)) / placement.width;
    const scaleByHeight = (viewport.height * (isPortrait ? 0.56 : 0.44)) / placement.height;
    return THREE.MathUtils.clamp(Math.min(scaleByWidth, scaleByHeight), 0.3, isPortrait ? 0.92 : 0.96);
  }, [viewport.width, viewport.height, placement.width, placement.height, isPortrait]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const m = reducedMotion ? 0 : 1;

    // Exact automotive studio light-bank sweep matching Opening3DScene
    if (sweepKeyRef.current && m) {
      sweepKeyRef.current.position.set(
        Math.sin(t * 0.28) * 8.6,
        5.0 + Math.cos(t * 0.19) * 2.0,
        6.6 + Math.cos(t * 0.28) * 1.6
      );
    }
    if (sweepRimRef.current && m) {
      sweepRimRef.current.position.set(
        Math.cos(t * 0.21) * -8.5,
        2.6 + Math.sin(t * 0.29) * 2.2,
        -7.2
      );
    }
    if (accentStripRef.current && m) {
      // Smooth liquid-platinum highlight travelling continuously across RARE BUILD
      const halfSpan = (placement.width * fitScale) * 0.56;
      const cycle = ((t * 0.16) % 1) * 2 - 1;
      accentStripRef.current.position.set(cycle * halfSpan, 0.72, 3.25);
      const env = Math.sin(Math.min(1, Math.max(0, (t * 0.16) % 1)) * Math.PI);
      accentStripRef.current.intensity = 2.4 + env * 5.6;
    }

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        pointer.current.x * 0.095 + (m ? Math.sin(t * 0.24) * 0.032 : 0),
        3.4,
        dt
      );
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        pointer.current.y * 0.045 + (m ? Math.cos(t * 0.2) * 0.014 : 0),
        3.4,
        dt
      );
      groupRef.current.position.y = THREE.MathUtils.damp(
        groupRef.current.position.y,
        m ? Math.sin(t * 0.44) * 0.045 : 0,
        3.2,
        dt
      );
    }
  });

  return (
    <>
      {/* Hero-matched balanced luxury chrome studio lighting — ALWAYS crisp & legible */}
      <directionalLight ref={sweepKeyRef} position={[5.5, 6.2, 6.8]} intensity={2.4} color="#f4f4f2" />
      <directionalLight ref={sweepRimRef} position={[-8, 3, -7]} intensity={2.85} color="#e0e5ee" />
      <directionalLight position={[0, -5.5, 4.2]} intensity={0.72} color="#949ca8" />
      {/* Clean front platinum fill so every chrome face stays clearly readable */}
      <directionalLight position={[0, 1.4, 9.2]} intensity={0.78} color="#eef2f7" />
      <pointLight
        ref={accentStripRef}
        position={[-4.2, 0.72, 3.25]}
        intensity={4.8}
        distance={11}
        decay={2}
        color="#ffffff"
      />

      <group ref={groupRef} scale={fitScale} position={[0, 0, 0.4]}>
        {placement.items.map((item, idx) => (
          <mesh
            key={`${item.letter}-${idx}`}
            geometry={geos[item.letter]}
            position={[item.x, item.y, 0]}
            renderOrder={10}
          >
            <meshPhysicalMaterial
              color={CHROME_PALETTE.mirror}
              metalness={1.0}
              roughness={brushedMap ? 0.14 : 0.055}
              roughnessMap={brushedMap ?? undefined}
              bumpMap={brushedMap ?? undefined}
              bumpScale={0.0025}
              clearcoat={1.0}
              clearcoatRoughness={0.032}
              reflectivity={1.0}
              envMapIntensity={1.68}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

function WordmarkFallback() {
  return (
    <div
      style={{
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        padding: '0 24px',
        background:
          'radial-gradient(1px 1px at 14% 24%, rgba(255,255,255,0.9), transparent), radial-gradient(1.5px 1.5px at 28% 72%, rgba(220,232,255,0.85), transparent), radial-gradient(1px 1px at 42% 18%, rgba(255,255,255,0.75), transparent), radial-gradient(2px 2px at 66% 32%, rgba(240,245,255,0.9), transparent), radial-gradient(1px 1px at 78% 78%, rgba(215,228,255,0.8), transparent), radial-gradient(1.5px 1.5px at 88% 22%, rgba(255,255,255,0.85), transparent), #030305',
      }}
    >
      <span
        style={{
          fontSize: 'clamp(3rem, 11vw, 8.8rem)',
          fontWeight: 600,
          letterSpacing: '-0.06em',
          lineHeight: 0.9,
          textAlign: 'center',
          background:
            'linear-gradient(168deg, #f6f7f9 0%, #b4bac4 22%, #2a2d33 48%, #737984 68%, #e4e7ec 88%, #1e2024 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          userSelect: 'none',
        }}
      >
        RARE BUILD
      </span>
    </div>
  );
}

export default function FooterWordmark3D({ reducedMotion }: { reducedMotion: boolean }) {
  const pointer = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [activeInView, setActiveInView] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    const check = () => setIsPortrait(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        setActiveInView(visible);
        if (visible) {
          setInView(true);
        }
      },
      { threshold: 0.04, rootMargin: '280px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    pointer.current.y = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        pointer.current.x = 0;
        pointer.current.y = 0;
      }}
      aria-label="Rare Build 3D chrome signature wordmark"
      style={{
        position: 'relative',
        width: '100%',
        height: 'clamp(420px, 72svh, 740px)',
        background: '#030305',
        overflow: 'hidden',
      }}
    >
      {contextLost || !inView ? (
        <WordmarkFallback />
      ) : (
        <WordmarkBoundary fallback={<WordmarkFallback />}>
          <Canvas
            frameloop={activeInView ? 'always' : 'demand'}
            camera={{ position: [0, 0, isPortrait ? 9.6 : 8.4], fov: 36 }}
            dpr={isSoftwareGl || isPortrait ? 1 : [1, 1.75]}
            gl={{
              antialias: !isSoftwareGl && !isPortrait,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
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
            <color attach="background" args={['#030305']} />
            <fog attach="fog" args={['#030305', 14, 28]} />

            {/* Multi-depth twinkling starfield strictly behind RARE BUILD */}
            <FooterStarfield
              pointer={pointer}
              isPortrait={isPortrait}
              isSoftwareGl={isSoftwareGl}
              reducedMotion={reducedMotion}
            />

            <LuxuryChromeRareBuildRig
              pointer={pointer}
              reducedMotion={reducedMotion}
              isPortrait={isPortrait}
            />

            <ChromeStudioEnv resolution={isPortrait ? 128 : 256} variant="obsidian" />
          </Canvas>
        </WordmarkBoundary>
      )}

      {/* Subtle architectural vignette framing the chrome signature cleanly */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 68% 36% at 50% 50%, rgba(190,198,214,0.06) 0%, rgba(3,3,5,0) 72%), linear-gradient(180deg, rgba(5,5,7,0.55) 0%, rgba(3,3,5,0) 18%, rgba(3,3,5,0) 84%, rgba(3,3,5,0.65) 100%)',
        }}
      />
    </div>
  );
}
