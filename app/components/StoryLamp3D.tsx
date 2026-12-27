'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import ChromeStudioEnv from './ChromeStudioEnv';
import { useInViewport } from './useInViewport';
import { detectSoftwareGl } from './chromeGlyphs';

class LampBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful lighting fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function rangeProgress(elapsed: number, start: number, end: number): number {
  return Math.max(0, Math.min(1, (elapsed - start) / Math.max(0.001, end - start)));
}

/**
 * Generates high-resolution procedural Rolls-Royce coachbuilt dark walnut /
 * burled mahogany veneer PBR maps (albedo + roughness + fine pore bump).
 * Purely deterministic canvas synthesis — zero external image dependencies.
 */
function createLuxuryWalnutMaps(size = 512): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;

  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!cCtx || !rCtx || !bCtx) return null;

  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };

  const smoothNoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  const fbm = (x: number, y: number) => {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < 4; i++) {
      val += smoothNoise(x * freq, y * freq) * amp;
      freq *= 2.02;
      amp *= 0.5;
    }
    return val;
  };

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;

      // Swirling cathedral walnut figure + tight straight vertical grain
      const warp = fbm(nx * 4.2 + 1.3, ny * 2.4 + 0.7) * 1.45;
      const swirl = fbm(nx * 9.5 + warp * 0.9, ny * 3.1 - warp * 0.45);
      const ringVal = Math.sin((nx * 14.0 + warp * 5.2 + swirl * 1.4) * Math.PI * 2) * 0.5 + 0.5;
      const cathedral = Math.pow(ringVal, 0.72);

      // Fine organic wood pores running longitudinally
      const pore = smoothNoise(nx * 140.0 + warp * 6.0, ny * 18.0);
      const poreDip = pore < 0.22 ? (0.22 - pore) * 2.8 : 0;

      // Subtle warm heartwood luster variation
      const figure = fbm(nx * 2.6 + 5.1, ny * 5.2 + 2.3);
      const tone = THREE.MathUtils.clamp(0.18 + cathedral * 0.62 + (figure - 0.5) * 0.26 - poreDip * 0.24, 0, 1);

      // Rich bespoke Rolls-Royce dark espresso-walnut / cognac-mahogany palette
      // Darkest grain: deep roasted espresso (#170a05)
      // Mid figure: rich oiled walnut (#4a2312)
      // Warm highlight: amber-chestnut satin (#7b3f20)
      let r: number;
      let g: number;
      let b: number;
      if (tone < 0.48) {
        const k = tone / 0.48;
        r = THREE.MathUtils.lerp(24, 76, k);
        g = THREE.MathUtils.lerp(11, 36, k);
        b = THREE.MathUtils.lerp(6, 17, k);
      } else {
        const k = (tone - 0.48) / 0.52;
        r = THREE.MathUtils.lerp(76, 134, k);
        g = THREE.MathUtils.lerp(36, 70, k);
        b = THREE.MathUtils.lerp(17, 36, k);
      }

      // Lacquer micro-sheen: pores slightly rougher, heartwood glossy mirror-varnish
      const rough = THREE.MathUtils.clamp(0.16 + poreDip * 0.34 + (1 - cathedral) * 0.08, 0.12, 0.55);
      const bump = THREE.MathUtils.clamp(0.58 + cathedral * 0.24 - poreDip * 0.52, 0, 1);

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(r);
      cImg.data[idx + 1] = Math.round(g);
      cImg.data[idx + 2] = Math.round(b);
      cImg.data[idx + 3] = 255;

      const rv = Math.round(rough * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;

      const bv = Math.round(bump * 255);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { colorMap, roughnessMap, bumpMap };
}

/**
 * Custom GLSL volumetric light cone emerging physically from the lamp's
 * walnut cone shade — warm 2800K alabaster-champagne gallery illumination.
 */
const VOLUMETRIC_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const VOLUMETRIC_FRAGMENT = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float axial = pow(smoothstep(0.0, 0.96, vUv.y), 1.95);
    float topSoft = smoothstep(1.0, 0.9, vUv.y);
    float edgeFade = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.0);
    float shimmer = 0.97 + 0.03 * sin(uTime * 0.55 + vUv.y * 2.2);

    vec3 coreWarm = vec3(1.0, 0.945, 0.855);
    vec3 edgeChampagne = vec3(0.78, 0.65, 0.49);
    vec3 col = mix(edgeChampagne, coreWarm, smoothstep(0.18, 0.9, vUv.y));

    float alpha = axial * topSoft * edgeFade * uIntensity * shimmer * 0.30;
    gl_FragColor = vec4(col, alpha);
  }
`;

interface LampAssemblyProps {
  active: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgressRef?: React.MutableRefObject<number>;
  onGlowUpdate: (glow: number) => void;
}

/**
 * Bespoke coachbuilt modern luxury cantilever lamp:
 * High-gloss lacquered dark walnut wood veneer paired with brushed
 * warm champagne-brass hardware, slender architectural silhouette,
 * and warm 2800K recessed alabaster opal diffuser.
 */
function ArticulatedDesignerLamp({
  active,
  reducedMotion,
  isMobile,
  pointerRef,
  scrollProgressRef,
  onGlowUpdate,
}: LampAssemblyProps) {
  const lampRootRef = useRef<THREE.Group>(null);
  const lowerArmRef = useRef<THREE.Group>(null);
  const upperArmRef = useRef<THREE.Group>(null);
  const shadeGroupRef = useRef<THREE.Group>(null);
  const diffuserMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const innerShadeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bulbPointRef = useRef<THREE.PointLight>(null);
  const spotTargetObj = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, -4.4, 0);
    return obj;
  }, []);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const elapsedRef = useRef(reducedMotion ? 6 : 0);
  const wasActiveRef = useRef(active);
  const lastGlowSentRef = useRef(-1);

  useEffect(() => {
    if (reducedMotion) {
      elapsedRef.current = 6.0;
      return;
    }
    if (active && !wasActiveRef.current) {
      elapsedRef.current = 0;
      lastGlowSentRef.current = -1;
    } else if (!active && wasActiveRef.current) {
      elapsedRef.current = 0;
      lastGlowSentRef.current = -1;
      onGlowUpdate(0);
    }
    wasActiveRef.current = active;
  }, [active, reducedMotion, onGlowUpdate]);

  const walnutMaps = useMemo(() => createLuxuryWalnutMaps(isMobile ? 384 : 512), [isMobile]);

  useEffect(() => {
    return () => {
      walnutMaps?.colorMap.dispose();
      walnutMaps?.roughnessMap.dispose();
      walnutMaps?.bumpMap.dispose();
    };
  }, [walnutMaps]);

  const {
    outerShadeGeo,
    innerShadeGeo,
    rimLipGeo,
    coneGeo,
    boomGeo,
    baseCollarGeo,
    mastGeo,
    counterBatonGeo,
  } = useMemo(() => {
    // Lean, sculptural elongated trumpet/cone profile
    const outerPts: THREE.Vector2[] = [
      new THREE.Vector2(0.056, 0.34),
      new THREE.Vector2(0.072, 0.28),
      new THREE.Vector2(0.118, 0.16),
      new THREE.Vector2(0.195, 0.0),
      new THREE.Vector2(0.282, -0.15),
      new THREE.Vector2(0.358, -0.265),
      new THREE.Vector2(0.405, -0.335),
      new THREE.Vector2(0.418, -0.358),
    ];
    const outer = new THREE.LatheGeometry(outerPts, 80);
    outer.computeVertexNormals();

    const innerPts: THREE.Vector2[] = outerPts
      .slice()
      .reverse()
      .map((p) => new THREE.Vector2(Math.max(0.044, p.x - 0.012), p.y - 0.005));
    const inner = new THREE.LatheGeometry(innerPts, 80);
    inner.computeVertexNormals();

    // Precision rolled brushed-champagne edge halo
    const lip = new THREE.TorusGeometry(0.412, 0.009, 20, 96);
    lip.rotateX(Math.PI / 2);
    lip.translate(0, -0.358, 0);

    // Optical volumetric beam cone matching the lean shade mouth
    const cone = new THREE.CylinderGeometry(0.37, 2.38, 6.2, 56, 22, true);
    cone.translate(0, -3.45, 0);

    // Sleek sweeping cantilevered arched boom
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.76, 0.34, 0),
      new THREE.Vector3(-1.62, 0.44, 0),
      new THREE.Vector3(-2.46, 0.22, 0),
    ]);
    const boom = new THREE.TubeGeometry(curve, 52, 0.023, 20, false);

    // Seamless sculpted conical collar flowing from ultra-slim walnut plinth into mast
    const collarPts = [
      new THREE.Vector2(0.032, 0.22),
      new THREE.Vector2(0.036, 0.14),
      new THREE.Vector2(0.06, 0.065),
      new THREE.Vector2(0.118, 0.025),
      new THREE.Vector2(0.245, 0.0),
    ];
    const baseCollar = new THREE.LatheGeometry(collarPts, 64);
    baseCollar.computeVertexNormals();

    // Single slender tapered architectural walnut column
    const mast = new THREE.CylinderGeometry(0.024, 0.032, 2.02, 32);

    // Coachbuilt turned walnut counterweight baton
    const batonPts = [
      new THREE.Vector2(0.0, -0.145),
      new THREE.Vector2(0.036, -0.132),
      new THREE.Vector2(0.048, -0.105),
      new THREE.Vector2(0.05, 0.105),
      new THREE.Vector2(0.036, 0.132),
      new THREE.Vector2(0.0, 0.145),
    ];
    const counterBaton = new THREE.LatheGeometry(batonPts, 44);
    counterBaton.computeVertexNormals();

    return {
      outerShadeGeo: outer,
      innerShadeGeo: inner,
      rimLipGeo: lip,
      coneGeo: cone,
      boomGeo: boom,
      baseCollarGeo: baseCollar,
      mastGeo: mast,
      counterBatonGeo: counterBaton,
    };
  }, []);

  const volumetricMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uIntensity: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: VOLUMETRIC_VERTEX,
        fragmentShader: VOLUMETRIC_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      outerShadeGeo.dispose();
      innerShadeGeo.dispose();
      rimLipGeo.dispose();
      coneGeo.dispose();
      boomGeo.dispose();
      baseCollarGeo.dispose();
      mastGeo.dispose();
      counterBatonGeo.dispose();
      volumetricMat.dispose();
    };
  }, [
    outerShadeGeo,
    innerShadeGeo,
    rimLipGeo,
    coneGeo,
    boomGeo,
    baseCollarGeo,
    mastGeo,
    counterBatonGeo,
    volumetricMat,
  ]);

  useEffect(() => {
    if (spotLightRef.current) {
      spotLightRef.current.target = spotTargetObj;
    }
  }, [spotTargetObj]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const baseY = isMobile ? -0.74 : -1.56;
    const riseOffset = isMobile ? 1.15 : 1.35;
    const scrollP = scrollProgressRef ? scrollProgressRef.current : 0.5;
    const centeredScroll = scrollP - 0.5; // -0.5 entering bottom -> +0.5 exiting top

    if (reducedMotion) {
      elapsedRef.current = 6.0;
    } else if (active) {
      elapsedRef.current += dt;
    } else {
      elapsedRef.current = 0;
    }

    const e = elapsedRef.current;

    const appearP = easeOutCubic(rangeProgress(e, 0.0, 0.85));
    const lowerP = easeInOutCubic(rangeProgress(e, 0.16, 1.12));
    const upperP = easeInOutCubic(rangeProgress(e, 0.36, 1.38));
    const shadeP = easeInOutCubic(rangeProgress(e, 0.82, 1.62));

    const rawBulb = easeOutCubic(rangeProgress(e, 1.15, 2.02));
    const ballastDip =
      e > 1.28 && e < 1.44 ? 1 - 0.14 * Math.sin(((e - 1.28) / 0.16) * Math.PI) : 1;
    const breathe = e > 2.4 && !reducedMotion ? 0.968 + 0.032 * Math.sin(t * 0.8) : 1;
    const bulbGlow = Math.max(0, rawBulb * ballastDip * breathe);
    const envGlow = Math.max(0, easeOutCubic(rangeProgress(e, 1.32, 2.5)) * breathe);

    const hoverX = reducedMotion ? 0 : pointerRef.current.x * 0.04;
    const hoverY = reducedMotion ? 0 : pointerRef.current.y * 0.03;
    const scrollLift = reducedMotion ? 0 : -centeredScroll * (isMobile ? 0.16 : 0.22);
    const scrollLean = reducedMotion ? 0 : centeredScroll * 0.07;

    if (lampRootRef.current) {
      const targetY = baseY - riseOffset * (1 - appearP) + scrollLift * appearP;
      if (!active && !reducedMotion) {
        lampRootRef.current.position.y = baseY - riseOffset;
        lampRootRef.current.rotation.y = isMobile ? -0.14 : -0.24;
        lampRootRef.current.rotation.x = 0;
      } else {
        lampRootRef.current.position.y = THREE.MathUtils.damp(
          lampRootRef.current.position.y,
          targetY,
          7.0,
          dt
        );
        lampRootRef.current.rotation.y = THREE.MathUtils.damp(
          lampRootRef.current.rotation.y,
          (isMobile ? -0.14 : -0.24) + hoverX + scrollLean * 0.55,
          3.4,
          dt
        );
        lampRootRef.current.rotation.x = THREE.MathUtils.damp(
          lampRootRef.current.rotation.x,
          hoverY * 0.35 + scrollLean * 0.28,
          3.4,
          dt
        );
      }
    }

    if (lowerArmRef.current) {
      lowerArmRef.current.rotation.z =
        THREE.MathUtils.lerp(-0.46, -0.18, lowerP) + scrollLean * 0.45 * lowerP;
    }
    if (upperArmRef.current) {
      upperArmRef.current.rotation.z =
        THREE.MathUtils.lerp(-1.32, -0.02, upperP) - scrollLean * 0.55 * upperP;
    }
    if (shadeGroupRef.current) {
      shadeGroupRef.current.rotation.z =
        THREE.MathUtils.lerp(0.95, -0.28, shadeP) + scrollLean * 0.32 * shadeP;
      shadeGroupRef.current.rotation.x = THREE.MathUtils.lerp(0.04, 0.1, shadeP);
    }

    if (diffuserMatRef.current) {
      diffuserMatRef.current.emissiveIntensity = bulbGlow * 3.2;
    }
    if (innerShadeMatRef.current) {
      innerShadeMatRef.current.emissiveIntensity = bulbGlow * 1.3;
    }
    if (bulbPointRef.current) {
      bulbPointRef.current.intensity = bulbGlow * 9.5;
    }
    if (spotLightRef.current) {
      spotLightRef.current.intensity = envGlow * 28.0;
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 0.5 + appearP * 1.7 + envGlow * 0.78;
    }

    volumetricMat.uniforms.uIntensity.value = envGlow;
    volumetricMat.uniforms.uTime.value = t;

    if (Math.abs(envGlow - lastGlowSentRef.current) > 0.004) {
      lastGlowSentRef.current = envGlow;
      onGlowUpdate(envGlow);
    }
  });

  // Integrated editorial framing: arches across the upper section cleanly above text & story circles
  const rootPos: [number, number, number] = isMobile ? [1.46, -1.89, 0.0] : [2.42, -2.91, 0.15];
  const rootScale = isMobile ? 0.96 : 1.05;

  // Shared Rolls-Royce coachbuilt material props
  const walnutProps = {
    color: walnutMaps ? '#ffffff' : '#4a2312',
    map: walnutMaps?.colorMap,
    roughnessMap: walnutMaps?.roughnessMap,
    bumpMap: walnutMaps?.bumpMap,
    bumpScale: 0.0045,
    metalness: 0.08,
    roughness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.92,
    envMapIntensity: 1.35,
  };

  const champagneProps = {
    color: '#d9c2a2',
    metalness: 1.0,
    roughness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.55,
  };

  const polishedBrassProps = {
    color: '#e6d1b0',
    metalness: 1.0,
    roughness: 0.055,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.72,
  };

  const darkBronzeProps = {
    color: '#211812',
    metalness: 0.84,
    roughness: 0.34,
    envMapIntensity: 1.15,
  };

  return (
    <>
      {/* Tailored warm-key + cool-rim studio lighting so gloss walnut wood grain gleams richly */}
      <directionalLight ref={rimLightRef} position={[-5, 6, 4.5]} intensity={0.6} color="#ffeed6" />
      <directionalLight position={[6, 3.2, 4.2]} intensity={1.15} color="#fff6ea" />
      <directionalLight position={[0, 4, -4]} intensity={0.75} color="#d8dde8" />
      <ambientLight intensity={0.14} color="#f5e7d2" />

      <group ref={lampRootRef} position={rootPos} scale={rootScale}>
        {/* 1. COACHBUILT HIGH-GLOSS WALNUT DISC BASE + BRUSHED CHAMPAGNE BEZEL */}
        <group position={[0, 0, 0]}>
          {/* Razor-slim lacquered walnut disc plinth */}
          <mesh position={[0, 0.024, 0]}>
            <cylinderGeometry args={[0.535, 0.565, 0.048, 72]} />
            <meshPhysicalMaterial {...walnutProps} />
          </mesh>
          {/* Flush brushed-champagne outer bezel ring */}
          <mesh position={[0, 0.046, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.535, 0.0075, 18, 96]} />
            <meshPhysicalMaterial {...polishedBrassProps} />
          </mesh>
          {/* Seamless sculpted champagne-metal rising collar */}
          <mesh geometry={baseCollarGeo} position={[0, 0.048, 0]}>
            <meshPhysicalMaterial {...champagneProps} />
          </mesh>
          {/* Lower dark-bronze precision micro-joint */}
          <mesh position={[0, 0.285, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.054, 0.054, 0.078, 36]} />
            <meshPhysicalMaterial {...darkBronzeProps} />
          </mesh>
          <mesh position={[0, 0.285, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.04, 0.0055, 14, 48]} />
            <meshPhysicalMaterial {...polishedBrassProps} />
          </mesh>
          <mesh position={[0, 0.285, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.04, 0.0055, 14, 48]} />
            <meshPhysicalMaterial {...polishedBrassProps} />
          </mesh>
        </group>

        {/* 2. SLENDER LACQUERED WALNUT COLUMN MAST */}
        <group ref={lowerArmRef} position={[0, 0.285, 0]}>
          {/* Single precision tapered gloss walnut mast */}
          <mesh geometry={mastGeo} position={[0, 1.01, 0]}>
            <meshPhysicalMaterial {...walnutProps} />
          </mesh>
          {/* Precision brushed-champagne transition ferrules */}
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.034, 0.035, 0.052, 32]} />
            <meshPhysicalMaterial {...champagneProps} />
          </mesh>
          <mesh position={[0, 1.01, 0]}>
            <cylinderGeometry args={[0.0295, 0.0295, 0.024, 32]} />
            <meshPhysicalMaterial {...polishedBrassProps} />
          </mesh>
          <mesh position={[0, 1.88, 0]}>
            <cylinderGeometry args={[0.027, 0.028, 0.05, 32]} />
            <meshPhysicalMaterial {...champagneProps} />
          </mesh>

          {/* 3. PRECISION MICRO ELBOW JOINT */}
          <group position={[0, 2.02, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.064, 0.064, 0.072, 40]} />
              <meshPhysicalMaterial {...darkBronzeProps} clearcoat={0.8} />
            </mesh>
            {/* Flush polished champagne bezel caps */}
            <mesh position={[0, 0, 0.037]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.048, 0.006, 16, 48]} />
              <meshPhysicalMaterial {...polishedBrassProps} />
            </mesh>
            <mesh position={[0, 0, -0.037]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.048, 0.006, 16, 48]} />
              <meshPhysicalMaterial {...polishedBrassProps} />
            </mesh>

            {/* 4. SLEEK CANTILEVERED CHAMPAGNE-METALLIC ARCHED BOOM */}
            <group ref={upperArmRef}>
              <mesh geometry={boomGeo}>
                <meshPhysicalMaterial {...champagneProps} roughness={0.11} />
              </mesh>

              {/* Rear slim tension rod + coachbuilt turned walnut counterweight baton */}
              <mesh position={[0.31, -0.065, 0]} rotation={[0, 0, Math.PI / 2 + 0.2]}>
                <cylinderGeometry args={[0.015, 0.016, 0.64, 24]} />
                <meshPhysicalMaterial {...champagneProps} />
              </mesh>
              <group position={[0.62, -0.128, 0]} rotation={[0, 0, Math.PI / 2 + 0.2]}>
                <mesh geometry={counterBatonGeo}>
                  <meshPhysicalMaterial {...walnutProps} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.0505, 0.005, 14, 48]} />
                  <meshPhysicalMaterial {...polishedBrassProps} />
                </mesh>
                <mesh position={[0, 0.115, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.044, 0.0038, 12, 48]} />
                  <meshPhysicalMaterial {...polishedBrassProps} />
                </mesh>
              </group>

              {/* 5. MICRO-GIMBAL & HIGH-GLOSS WALNUT CONE SHADE */}
              <group position={[-2.46, 0.22, 0]}>
                <mesh>
                  <sphereGeometry args={[0.048, 32, 32]} />
                  <meshPhysicalMaterial {...polishedBrassProps} />
                </mesh>

                <group ref={shadeGroupRef} position={[0, -0.045, 0]}>
                  {/* Slim brushed-bronze neck & champagne trim collar */}
                  <mesh position={[0, -0.055, 0]}>
                    <cylinderGeometry args={[0.029, 0.037, 0.13, 32]} />
                    <meshPhysicalMaterial {...darkBronzeProps} />
                  </mesh>
                  <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.056, 0.0055, 14, 48]} />
                    <meshPhysicalMaterial {...polishedBrassProps} />
                  </mesh>

                  {/* Outer high-gloss book-matched dark walnut architectural cone */}
                  <mesh geometry={outerShadeGeo} position={[0, -0.45, 0]}>
                    <meshPhysicalMaterial {...walnutProps} side={THREE.FrontSide} />
                  </mesh>

                  {/* Brushed warm champagne-satin inner reflector */}
                  <mesh geometry={innerShadeGeo} position={[0, -0.45, 0]}>
                    <meshStandardMaterial
                      ref={innerShadeMatRef}
                      color="#d8be9a"
                      emissive="#ffebd0"
                      emissiveIntensity={0}
                      metalness={0.42}
                      roughness={0.42}
                      side={THREE.FrontSide}
                    />
                  </mesh>

                  {/* Precision rolled polished champagne-brass rim lip */}
                  <mesh geometry={rimLipGeo} position={[0, -0.45, 0]}>
                    <meshPhysicalMaterial {...polishedBrassProps} />
                  </mesh>

                  {/* Flush recessed alabaster opal LED diffuser disc */}
                  <mesh position={[0, -0.765, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.258, 48]} />
                    <meshPhysicalMaterial
                      ref={diffuserMatRef}
                      color="#fff6e6"
                      emissive="#ffedd2"
                      emissiveIntensity={0}
                      roughness={0.22}
                      metalness={0}
                      side={THREE.DoubleSide}
                      toneMapped={false}
                    />
                  </mesh>

                  {/* Real warm 2800K internal optical lighting */}
                  <pointLight
                    ref={bulbPointRef}
                    position={[0, -0.82, 0]}
                    intensity={0}
                    distance={10}
                    decay={1.8}
                    color="#ffe8c4"
                  />
                  <primitive object={spotTargetObj} />
                  <spotLight
                    ref={spotLightRef}
                    position={[0, -0.78, 0]}
                    angle={0.72}
                    penumbra={0.92}
                    intensity={0}
                    distance={16}
                    decay={1.6}
                    color="#ffefd6"
                  />

                  {/* Silky warm volumetric cone emerging from the brass rim */}
                  <mesh geometry={coneGeo} material={volumetricMat} position={[0, -0.45, 0]} />
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </>
  );
}

function LampFallback() {
  return null;
}

interface StoryLamp3DProps {
  active: boolean;
  reducedMotion?: boolean;
  isMobile?: boolean;
  scrollProgressRef?: React.MutableRefObject<number>;
  onGlowUpdate: (glow: number) => void;
}

export default function StoryLamp3D({
  active,
  reducedMotion = false,
  isMobile = false,
  scrollProgressRef,
  onGlowUpdate,
}: StoryLamp3DProps) {
  const { ref: wrapRef, inView } = useInViewport<HTMLDivElement>('300px 0px', false);
  const [contextLost, setContextLost] = useState(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerRef.current.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerRef.current.y = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    if (contextLost) {
      onGlowUpdate(active ? 1 : 0);
    }
  }, [contextLost, active, onGlowUpdate]);

  if (contextLost) return <LampFallback />;

  return (
    <LampBoundary fallback={<LampFallback />}>
      <div
        ref={wrapRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          camera={{
            position: isMobile ? [0.0, 0.56, 6.8] : [0.05, 0.14, 6.0],
            fov: isMobile ? 42 : 37,
          }}
          dpr={isSoftwareGl ? 1 : [1, 1.6]}
          gl={{
            alpha: true,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
          onCreated={({ gl }) => {
            const dom = gl.domElement;
            dom.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            dom.addEventListener('webglcontextrestored', () => setContextLost(false));
          }}
        >
          <ArticulatedDesignerLamp
            active={active}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            pointerRef={pointerRef}
            scrollProgressRef={scrollProgressRef}
            onGlowUpdate={onGlowUpdate}
          />
          <ChromeStudioEnv resolution={isMobile ? 128 : 256} variant="obsidian" />
        </Canvas>
      </div>
    </LampBoundary>
  );
}
