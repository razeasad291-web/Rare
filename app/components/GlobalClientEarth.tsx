'use client';

import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { detectSoftwareGl } from './chromeGlyphs';

/**
 * Photorealistic local equirectangular Earth texture assets generated into
 * /src/assets/images/ (zero external CDN, zero 404, zero CORS taint).
 */
const EARTH_ASSETS = {
  day: '/src/assets/images/earth_day_albedo_1798337885018.jpg',
  clouds: '/src/assets/images/earth_clouds_map_1798337882910.jpg',
  night: '/src/assets/images/earth_night_lights_1798337885939.jpg',
  fallback: '/src/assets/images/earth_static_fallback_1798337884882.jpg',
} as const;

interface ClientBeacon {
  id: string;
  name: string;
  country: string;
  work: string;
  review: string;
  rating: number;
  latDeg: number;
  lonDeg: number;
  labelSide: 'left' | 'right';
}

const CLIENT_BEACONS: ClientBeacon[] = [
  {
    id: 'cb-vespera',
    name: 'Vespera',
    country: 'United Kingdom',
    work: 'Brand identity & digital flagship',
    review: 'Every frame feels intentional. Our launch conversion lifted the moment the new flagship went live.',
    rating: 5,
    latDeg: 51.5,
    lonDeg: -0.1,
    labelSide: 'right',
  },
  {
    id: 'cb-kinetik',
    name: 'Kinetik',
    country: 'India',
    work: 'Interactive 3D & WebGL',
    review: 'Rare precision in both motion direction and engineering speed. They elevated our entire brand presence.',
    rating: 5,
    latDeg: 20.6,
    lonDeg: 78.9,
    labelSide: 'right',
  },
  {
    id: 'cb-monolith',
    name: 'Monolith',
    country: 'United States',
    work: 'Digital product & design system',
    review: 'A studio that thinks like a creative director and ships like an elite product team.',
    rating: 5,
    latDeg: 39.8,
    lonDeg: -98.5,
    labelSide: 'left',
  },
  {
    id: 'cb-nordic',
    name: 'Nordic',
    country: 'Sweden',
    work: 'E-commerce experience',
    review: 'Minimal, cinematic, and remarkably fast. Our customers immediately noticed the shift in quality.',
    rating: 5,
    latDeg: 60.1,
    lonDeg: 18.6,
    labelSide: 'right',
  },
  {
    id: 'cb-solstice',
    name: 'Solstice',
    country: 'Australia',
    work: 'Creative campaign & launch film',
    review: 'They turned a complex product narrative into a visual experience people genuinely remember.',
    rating: 5,
    latDeg: -25.3,
    lonDeg: 133.8,
    labelSide: 'right',
  },
  {
    id: 'cb-aurelia',
    name: 'Aurelia',
    country: 'Brazil',
    work: 'Art direction & brand world',
    review: 'Exceptional taste from concept through final deployment. Every detail carries unmistakable craft.',
    rating: 5,
    latDeg: -14.2,
    lonDeg: -51.9,
    labelSide: 'left',
  },
  {
    id: 'cb-vanguard',
    name: 'Vanguard',
    country: 'Japan',
    work: 'Digital transformation & platform',
    review: 'Quiet sophistication paired with razor-sharp interaction design. Seamless collaboration across time zones.',
    rating: 5,
    latDeg: 36.2,
    lonDeg: 138.2,
    labelSide: 'right',
  },
  {
    id: 'cb-forma',
    name: 'Forma',
    country: 'France',
    work: 'Motion system & web development',
    review: 'Our digital flagship finally reflects the caliber of our physical work. Truly unforgettable craft.',
    rating: 5,
    latDeg: 46.2,
    lonDeg: 2.2,
    labelSide: 'left',
  },
];

/** Subtle curved connection arc pairs (indices into CLIENT_BEACONS) */
const ARC_PAIRS: Array<[number, number, number]> = [
  [0, 1, 0.24],
  [0, 2, 0.28],
  [1, 6, 0.22],
  [2, 5, 0.26],
  [0, 3, 0.16],
  [7, 1, 0.22],
  [6, 4, 0.24],
];

const EARTH_RADIUS = 1.62;
const FULL_ROTATION_SEC = 92; // smooth continuous cinematic orbit when idle
const SUN_DIR = new THREE.Vector3(-0.78, 0.42, 0.56).normalize();

// Reusable module-level math scratch objects (zero per-frame GC)
const _tmpVec = new THREE.Vector3();
const _tmpNormal = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _colorPearl = new THREE.Color('#eef6ff');
const _colorPinActive = new THREE.Color('#ffffff');
const _colorArcBase = new THREE.Color('#a9d0ff');
const _colorArcWhite = new THREE.Color('#ffffff');
const _colorRingBlueWhite = new THREE.Color('#cfe7ff');
const _zAxis = new THREE.Vector3(0, 0, 1);

function latLonToVec3(latDeg: number, lonDeg: number, radius: number, out = new THREE.Vector3()): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

function getTargetRotationForBeacon(b: ClientBeacon): { yaw: number; pitch: number } {
  const p = latLonToVec3(b.latDeg, b.lonDeg, 1);
  const yaw = Math.atan2(-p.x, p.z);
  const pitch = THREE.MathUtils.clamp(Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.7, 0.72);
  return { yaw, pitch };
}

function shortestAngleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

class EarthBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Graceful static Earth image fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/* GLSL Shaders — HDR Satellite Surface, Independent Clouds, Limb Atmosphere  */
/* -------------------------------------------------------------------------- */

const EARTH_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_FRAG = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDir;
  uniform float uCloudOffset;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  vec3 sampleSeamless(sampler2D tex, vec2 uv) {
    vec3 c = texture2D(tex, uv).rgb;
    float edge = smoothstep(0.0, 0.045, min(uv.x, 1.0 - uv.x));
    vec3 cWrap = texture2D(tex, vec2(fract(uv.x + 0.5), uv.y)).rgb;
    return mix(mix(c, cWrap, 0.14), c, edge);
  }

  // Multi-directional flowing ocean wave heightfield (seamless around longitude)
  float oceanWave(vec2 uv, float t) {
    float lon = uv.x * 6.2831853;
    float lat = uv.y * 3.1415926;
    float w = 0.0;
    w += sin(lon * 28.0 + lat * 12.0 - t * 1.15) * 0.34;
    w += sin(lon * 44.0 - lat * 26.0 + t * 0.85) * 0.24;
    w += cos(lon * 68.0 + lat * 42.0 - t * 1.65) * 0.18;
    w += sin(lon * 96.0 - lat * 58.0 + t * 2.05) * 0.12;
    w += cos(lon * 132.0 + lat * 74.0 - t * 2.4) * 0.08;
    return w;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float ndl = dot(N, L);
    float ndv = max(0.0, dot(N, V));

    vec3 dayCol = sampleSeamless(uDayMap, vUv);
    vec3 nightCol = sampleSeamless(uNightMap, vUv);

    // Subtle procedural continental height relief using local albedo luminance derivatives
    vec2 dxUv = vec2(0.0012, 0.0);
    vec2 dyUv = vec2(0.0, 0.0012);
    float lumC = dot(dayCol, vec3(0.299, 0.587, 0.114));
    float lumX = dot(sampleSeamless(uDayMap, vec2(fract(vUv.x + dxUv.x), vUv.y)), vec3(0.299, 0.587, 0.114));
    float lumY = dot(sampleSeamless(uDayMap, vec2(vUv.x, clamp(vUv.y + dyUv.y, 0.0, 1.0))), vec3(0.299, 0.587, 0.114));

    vec2 cloudUv = vec2(fract(vUv.x + uCloudOffset), vUv.y);
    float cloudShadow = sampleSeamless(uCloudMap, cloudUv + vec2(-0.0045, 0.0032)).r;
    cloudShadow = smoothstep(0.2, 0.78, cloudShadow);

    // Accurate ocean mask (separates deep/coastal seas cleanly from continents & polar ice)
    float waterDiff = dayCol.b - max(dayCol.r * 1.05, dayCol.g * 0.94);
    float oceanMask = smoothstep(0.008, 0.14, waterDiff) * (1.0 - smoothstep(0.72, 0.92, lumC));
    float landMask = 1.0 - oceanMask;

    // Construct tangent frame on sphere for crisp wave & mountain normal perturbation
    vec3 upAxis = abs(N.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T = normalize(cross(upAxis, N));
    vec3 B = normalize(cross(N, T));

    // Flowing animated ocean surface normals
    float eps = 0.0016;
    float h0 = oceanWave(vUv, uTime);
    float hx = oceanWave(vUv + vec2(eps, 0.0), uTime);
    float hy = oceanWave(vUv + vec2(0.0, eps), uTime);
    vec3 oceanN = normalize(N + (T * (h0 - hx) + B * (h0 - hy)) * 0.24 * oceanMask);

    // Subtle crisp land relief normal for tactile HDR mountain shading
    vec3 landN = normalize(N + (T * (lumC - lumX) + B * (lumC - lumY)) * 1.15 * landMask);
    vec3 surfN = normalize(mix(landN, oceanN, oceanMask));

    float sNdl = dot(surfN, L);
    float sunFactor = smoothstep(-0.34, 0.44, ndl);
    float terminator = exp(-pow((ndl + 0.03) / 0.22, 2.0));

    // Balanced multi-angle studio fill so spinning never drops any hemisphere into blackness
    vec3 fillDir = normalize(vec3(0.72, 0.26, 0.72));
    vec3 rimDir = normalize(vec3(0.12, -0.45, -0.88));
    float ndf = max(0.0, dot(surfN, fillDir));
    float ndr = max(0.0, dot(surfN, rimDir));

    // Vivid HDR natural satellite color grading
    vec3 vividDay = clamp(mix(vec3(lumC), dayCol, 1.28), 0.0, 1.0);
    // Flowing translucent sapphire-turquoise ocean currents & caustics
    float flowCurrent = sin(vUv.x * 36.0 - uTime * 0.55 + sin(vUv.y * 22.0 + uTime * 0.35)) * 0.5 + 0.5;
    float shimmerBand = pow(max(0.0, h0 * 0.5 + 0.5), 3.0);
    vec3 oceanTint = mix(vec3(0.03, 0.14, 0.34), vec3(0.06, 0.32, 0.54), flowCurrent * 0.45 + shimmerBand * 0.35);
    vec3 enrichedOcean = mix(vividDay * 1.16, vividDay * 0.78 + oceanTint * 0.42, 0.48);
    vec3 richDay = mix(vividDay * 1.08, enrichedOcean, oceanMask);
    vec3 ambientShadow = richDay * (0.34 + 0.12 * ndv);

    float shadowMult = 1.0 - cloudShadow * 0.22 * sunFactor;
    vec3 litSurface = mix(ambientShadow, richDay * (0.56 + 0.84 * max(0.0, sNdl)), sunFactor) * shadowMult;

    // Gentle cool-white orbital fill so Earth stays crisp, luminous & never fades dark
    litSurface += richDay * vec3(0.24, 0.26, 0.3) * (0.32 + 0.68 * ndf);
    litSurface += richDay * vec3(0.1, 0.12, 0.16) * ndr * 0.35;
    litSurface += vec3(0.18, 0.16, 0.14) * terminator * 0.14 * (0.35 + 0.65 * landMask);

    // Living HDR sunlight glint & dual-lobe specular sparkles across flowing ocean waves
    vec3 H1 = normalize(L + V);
    vec3 H2 = normalize(fillDir + V);
    float specBroad = pow(max(0.0, dot(oceanN, H1)), 34.0) * oceanMask;
    float specSharp = pow(max(0.0, dot(oceanN, H1)), 128.0) * oceanMask;
    float specFill = pow(max(0.0, dot(oceanN, H2)), 48.0) * oceanMask;
    float oceanVis = (0.3 + 0.7 * sunFactor) * (1.0 - cloudShadow * 0.82);
    litSurface += vec3(0.86, 0.94, 1.0) * (specBroad * 0.34 + specFill * 0.16) * oceanVis;
    litSurface += vec3(1.0, 0.99, 0.97) * specSharp * 0.88 * oceanVis;
    litSurface += vec3(0.45, 0.78, 1.0) * shimmerBand * oceanMask * (0.04 + 0.08 * sunFactor) * (1.0 - cloudShadow * 0.6);

    // Crisp city lights on night side
    float nightMask = smoothstep(0.2, -0.32, ndl);
    float cityStrength = smoothstep(0.1, 0.85, max(nightCol.r, max(nightCol.g, nightCol.b)));
    vec3 cityGlow = nightCol * vec3(1.22, 1.1, 0.92) * cityStrength * nightMask * (1.0 - cloudShadow * 0.42) * 0.68;

    // NASA-style icy blue-white Rayleigh atmospheric limb scattering
    float fresnel = pow(1.0 - ndv, 3.1);
    float rimLight = smoothstep(-0.36, 0.78, ndl);
    vec3 innerAtmos = mix(vec3(0.48, 0.76, 1.0), vec3(0.95, 0.98, 1.0), fresnel * 0.68);
    vec3 atmosContrib = innerAtmos * fresnel * (0.2 + 0.56 * rimLight);

    // Subtle crisp tonemap clamp keeping whites luminous and details intact
    vec3 finalCol = litSurface + cityGlow + atmosContrib;
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const CLOUD_FRAG = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDir;
  uniform float uCloudOffset;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec2 uv1 = vec2(fract(vUv.x + uCloudOffset), vUv.y);
    vec2 uv2 = vec2(fract(vUv.x + uCloudOffset * 1.38 + 0.17), vUv.y);
    float c1 = texture2D(uCloudMap, uv1).r;
    float c2 = texture2D(uCloudMap, uv2).r;
    float rawCloud = mix(c1, c2, 0.24);

    float polarFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    float density = smoothstep(0.2, 0.8, rawCloud) * mix(0.4, 1.0, polarFade);

    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndl = dot(N, L);
    float sunFactor = smoothstep(-0.24, 0.36, ndl);
    float limb = pow(1.0 - max(0.0, dot(N, V)), 2.4);

    vec3 cloudDay = vec3(0.98, 0.99, 1.0);
    vec3 cloudNight = vec3(0.46, 0.5, 0.58);
    vec3 col = mix(cloudNight, cloudDay, sunFactor);
    col += vec3(0.84, 0.92, 1.0) * limb * 0.16;

    float alpha = density * (0.34 + 0.4 * sunFactor);
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

const ATMOS_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ATMOS_FRAG = /* glsl */ `
  uniform vec3 uSunDir;

  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float rim = max(0.0, dot(-N, V));
    float glow = pow(clamp(1.0 - rim, 0.0, 1.0), 3.2);
    float outerFade = pow(clamp(rim, 0.0, 1.0), 0.72);
    float sunSide = smoothstep(-0.36, 0.85, dot(N, normalize(uSunDir)));

    // Crisp orbital icy blue-white atmospheric halo
    vec3 col = mix(vec3(0.36, 0.68, 1.0), vec3(0.94, 0.98, 1.0), 0.35 + 0.55 * sunSide);
    float intensity = glow * outerFade * (0.24 + 0.68 * sunSide);
    gl_FragColor = vec4(col * intensity, intensity * 0.85);
  }
`;

/* -------------------------------------------------------------------------- */
/* Projected Beacon Overlay State passed via mutable refs (zero React churn)  */
/* -------------------------------------------------------------------------- */

interface ProjectedBeaconFrame {
  id: string;
  screenX: number;
  screenY: number;
  opacity: number;
  facing: number;
  visible: boolean;
  labelSide: 'left' | 'right';
}

interface GlobeControlState {
  yaw: number;
  pitch: number;
  velYaw: number;
  velPitch: number;
  dragging: boolean;
  lastInteractMs: number;
  focusTarget: { yaw: number; pitch: number; id: string } | null;
  pointerParallaxX: number;
  pointerParallaxY: number;
  curParallaxX: number;
  curParallaxY: number;
}

interface EarthSceneProps {
  revealRef: React.MutableRefObject<number>;
  exitFadeRef: React.MutableRefObject<number>;
  projectedRef: React.MutableRefObject<ProjectedBeaconFrame[]>;
  controlRef: React.MutableRefObject<GlobeControlState>;
  activeBeaconId: string | null;
  onAutoActiveChange: (id: string) => void;
  onTextureReady: () => void;
  reducedMotion: boolean;
  isMobile: boolean;
  isSoftwareGl: boolean;
}

function EarthScene({
  revealRef,
  exitFadeRef,
  projectedRef,
  controlRef,
  activeBeaconId,
  onAutoActiveChange,
  onTextureReady,
  reducedMotion,
  isMobile,
  isSoftwareGl,
}: EarthSceneProps) {
  const { gl, camera, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const cloudDriftRef = useRef(0);
  const activeIdRef = useRef<string | null>(activeBeaconId);
  const lastAutoReportedRef = useRef<string | null>(activeBeaconId);
  const dotRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);

  const onTextureReadyRef = useRef(onTextureReady);
  onTextureReadyRef.current = onTextureReady;

  useEffect(() => {
    activeIdRef.current = activeBeaconId;
  }, [activeBeaconId]);

  // Load Earth textures EXACTLY ONCE per WebGL context (never reload/dispose on click/drag!)
  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    let loaded = 0;
    const mark = () => {
      loaded += 1;
      if (loaded >= 2) onTextureReadyRef.current();
    };
    const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy());

    const day = loader.load(EARTH_ASSETS.day, mark, undefined, mark);
    day.colorSpace = THREE.SRGBColorSpace;
    day.wrapS = THREE.RepeatWrapping;
    day.wrapT = THREE.ClampToEdgeWrapping;
    day.anisotropy = maxAniso;

    const clouds = loader.load(EARTH_ASSETS.clouds, mark, undefined, mark);
    clouds.wrapS = THREE.RepeatWrapping;
    clouds.wrapT = THREE.ClampToEdgeWrapping;
    clouds.anisotropy = maxAniso;

    const night = loader.load(EARTH_ASSETS.night, undefined, undefined, undefined);
    night.colorSpace = THREE.SRGBColorSpace;
    night.wrapS = THREE.RepeatWrapping;
    night.wrapT = THREE.ClampToEdgeWrapping;
    night.anisotropy = maxAniso;

    return { day, clouds, night };
  }, [gl]);

  const segments = isMobile || isSoftwareGl ? 64 : 112;

  const {
    earthGeo,
    cloudGeo,
    atmosGeo,
    dotGeo,
    ringGeo,
    arcGeos,
    beaconLocalPositions,
    beaconQuaternions,
  } = useMemo(() => {
    const eGeo = new THREE.SphereGeometry(EARTH_RADIUS, segments, segments);
    const cGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.015, segments, segments);
    const aGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.155, 64, 64);
    const dGeo = new THREE.SphereGeometry(0.024, 14, 14);
    const rGeo = new THREE.RingGeometry(0.036, 0.056, 32);

    const localPositions = CLIENT_BEACONS.map((b) =>
      latLonToVec3(b.latDeg, b.lonDeg, EARTH_RADIUS * 1.022)
    );
    const quats = localPositions.map((p) => {
      const q = new THREE.Quaternion();
      q.setFromUnitVectors(_zAxis, p.clone().normalize());
      return q;
    });

    const arcs = ARC_PAIRS.map(([aIdx, bIdx, loft]) => {
      const pA = latLonToVec3(CLIENT_BEACONS[aIdx].latDeg, CLIENT_BEACONS[aIdx].lonDeg, EARTH_RADIUS * 1.024);
      const pB = latLonToVec3(CLIENT_BEACONS[bIdx].latDeg, CLIENT_BEACONS[bIdx].lonDeg, EARTH_RADIUS * 1.024);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      const midLen = Math.max(0.001, mid.length());
      mid.multiplyScalar((EARTH_RADIUS * (1.03 + loft)) / midLen);

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const pts = curve.getPoints(48);
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      return { geometry: g, pointCount: pts.length, aIdx, bIdx };
    });

    return {
      earthGeo: eGeo,
      cloudGeo: cGeo,
      atmosGeo: aGeo,
      dotGeo: dGeo,
      ringGeo: rGeo,
      arcGeos: arcs,
      beaconLocalPositions: localPositions,
      beaconQuaternions: quats,
    };
  }, [segments]);

  const earthMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uDayMap: { value: textures.day },
          uNightMap: { value: textures.night },
          uCloudMap: { value: textures.clouds },
          uSunDir: { value: SUN_DIR.clone() },
          uCloudOffset: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: EARTH_VERT,
        fragmentShader: EARTH_FRAG,
      }),
    [textures]
  );

  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uCloudMap: { value: textures.clouds },
          uSunDir: { value: SUN_DIR.clone() },
          uCloudOffset: { value: 0 },
        },
        vertexShader: EARTH_VERT,
        fragmentShader: CLOUD_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    [textures]
  );

  const atmosMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSunDir: { value: SUN_DIR.clone() },
        },
        vertexShader: ATMOS_VERT,
        fragmentShader: ATMOS_FRAG,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  const arcMaterials = useMemo(
    () =>
      ARC_PAIRS.map(
        () =>
          new THREE.LineBasicMaterial({
            color: '#c9e3ff',
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
      ),
    []
  );

  const arcLines = useMemo(
    () =>
      arcGeos.map((arc, idx) => {
        const line = new THREE.Line(arc.geometry, arcMaterials[idx]);
        line.renderOrder = 4;
        return line;
      }),
    [arcGeos, arcMaterials]
  );

  const dotMaterials = useMemo(
    () =>
      CLIENT_BEACONS.map(
        () =>
          new THREE.MeshBasicMaterial({
            color: '#f2f7ff',
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
          })
      ),
    []
  );

  const ringMaterials = useMemo(
    () =>
      CLIENT_BEACONS.map(
        () =>
          new THREE.MeshBasicMaterial({
            color: '#cfe7ff',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
      ),
    []
  );

  // Full GPU disposal on unmount
  useEffect(() => {
    return () => {
      textures.day.dispose();
      textures.clouds.dispose();
      textures.night.dispose();
      earthGeo.dispose();
      cloudGeo.dispose();
      atmosGeo.dispose();
      dotGeo.dispose();
      ringGeo.dispose();
      arcGeos.forEach((a) => a.geometry.dispose());
      earthMat.dispose();
      cloudMat.dispose();
      atmosMat.dispose();
      arcMaterials.forEach((m) => m.dispose());
      dotMaterials.forEach((m) => m.dispose());
      ringMaterials.forEach((m) => m.dispose());
    };
  }, [
    textures,
    earthGeo,
    cloudGeo,
    atmosGeo,
    dotGeo,
    ringGeo,
    arcGeos,
    earthMat,
    cloudMat,
    atmosMat,
    arcMaterials,
    dotMaterials,
    ringMaterials,
  ]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const nowMs = performance.now();
    const reveal = reducedMotion ? 1 : revealRef.current;
    const exitFade = exitFadeRef.current;
    const ctrl = controlRef.current;

    if (!reducedMotion) {
      cloudDriftRef.current = (cloudDriftRef.current + dt * 0.0024) % 1;
    }

    // Interactive orbit physics: drag inertia, click-to-focus glide, calm auto-drift when idle
    if (ctrl.focusTarget) {
      const dy = shortestAngleDiff(ctrl.yaw, ctrl.focusTarget.yaw);
      const dp = ctrl.focusTarget.pitch - ctrl.pitch;
      const glide = 1 - Math.exp(-dt * 4.8);
      ctrl.yaw += dy * glide;
      ctrl.pitch += dp * glide;
      ctrl.velYaw = 0;
      ctrl.velPitch = 0;
      if (Math.abs(dy) < 0.008 && Math.abs(dp) < 0.008) {
        ctrl.yaw = ctrl.focusTarget.yaw;
        ctrl.pitch = ctrl.focusTarget.pitch;
        ctrl.focusTarget = null;
      }
    } else if (!ctrl.dragging) {
      // Smoothly damp inertial spin
      const damp = Math.exp(-dt * 3.8);
      ctrl.yaw += ctrl.velYaw * dt;
      ctrl.pitch = THREE.MathUtils.clamp(ctrl.pitch + ctrl.velPitch * dt, -0.7, 0.72);
      ctrl.velYaw *= damp;
      ctrl.velPitch *= damp;

      // Resume gentle cinematic rotation after 2.8s of calm stillness
      const idleSec = (nowMs - ctrl.lastInteractMs) / 1000;
      if (!reducedMotion && idleSec > 2.8 && Math.abs(ctrl.velYaw) < 0.015) {
        ctrl.yaw += (dt * Math.PI * 2) / FULL_ROTATION_SEC;
        // Softly drift latitude back toward an elegant equatorial tilt
        ctrl.pitch += (0.28 - ctrl.pitch) * (1 - Math.exp(-dt * 0.45));
      }
    }

    // Gentle cursor-follow parallax around camera axis
    const pDamp = 1 - Math.exp(-dt * 5.0);
    ctrl.curParallaxX += (ctrl.pointerParallaxX - ctrl.curParallaxX) * pDamp;
    ctrl.curParallaxY += (ctrl.pointerParallaxY - ctrl.curParallaxY) * pDamp;

    camera.position.x = ctrl.curParallaxX * 0.24;
    camera.position.y = ctrl.curParallaxY * 0.16;
    camera.lookAt(0, 0, 0);

    earthMat.uniforms.uCloudOffset.value = cloudDriftRef.current;
    earthMat.uniforms.uTime.value = reducedMotion ? 0 : t;

    cloudMat.uniforms.uCloudOffset.value = cloudDriftRef.current;

    const grp = groupRef.current;
    if (!grp) return;

    grp.rotation.order = 'XYZ';
    grp.rotation.y = ctrl.yaw;
    grp.rotation.x = ctrl.pitch;
    grp.rotation.z = THREE.MathUtils.degToRad(-6.5);
    grp.scale.setScalar(1);
    grp.updateMatrixWorld(true);

    const activityReveal = 1;
    const activeId = activeIdRef.current;
    const activeIdx = CLIENT_BEACONS.findIndex((b) => b.id === activeId);

    // Luminous pure white & icy blue-white geodesic connection arcs
    for (let i = 0; i < arcGeos.length; i++) {
      const arc = arcGeos[i];
      const mat = arcMaterials[i];
      if (!mat) continue;

      const isLinked = activeIdx >= 0 && (arc.aIdx === activeIdx || arc.bIdx === activeIdx);
      mat.color.lerp(isLinked ? _colorArcWhite : _colorArcBase, 1 - Math.exp(-dt * 6));

      if (reducedMotion) {
        arc.geometry.setDrawRange(0, arc.pointCount);
        mat.opacity = (isLinked ? 0.85 : 0.36) * activityReveal;
        continue;
      }

      if (isLinked) {
        arc.geometry.setDrawRange(0, arc.pointCount);
        const shimmer = 0.72 + 0.24 * Math.sin(t * 2.4 + i);
        mat.opacity = shimmer * activityReveal;
      } else {
        const cycle = (t * 0.11 + i * 0.19) % 1;
        const drawFrac = THREE.MathUtils.smoothstep(cycle, 0.02, 0.48);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(cycle, 0.78, 0.99);
        const count = Math.max(2, Math.round(drawFrac * arc.pointCount));
        arc.geometry.setDrawRange(0, count);
        mat.opacity = (0.18 + 0.34 * drawFrac * fadeOut) * activityReveal;
      }
    }

    // Project all country beacons & auto-detect which country is facing front-center
    const camPos = camera.position;
    let bestFrontId: string | null = null;
    let bestFrontScore = 0.56;

    const frames: ProjectedBeaconFrame[] = [];

    for (let i = 0; i < CLIENT_BEACONS.length; i++) {
      const b = CLIENT_BEACONS[i];
      const isActive = b.id === activeId;

      _tmpVec.copy(beaconLocalPositions[i]).applyMatrix4(grp.matrixWorld);
      _tmpNormal.copy(_tmpVec).normalize();

      const vx = camPos.x - _tmpVec.x;
      const vy = camPos.y - _tmpVec.y;
      const vz = camPos.z - _tmpVec.z;
      const vLen = Math.hypot(vx, vy, vz) || 1;
      const facing = (_tmpNormal.x * vx + _tmpNormal.y * vy + _tmpNormal.z * vz) / vLen;

      if (facing > bestFrontScore) {
        bestFrontScore = facing;
        bestFrontId = b.id;
      }

      // 3D surface pin dot — luminous white/icy-blue when active
      const dotMesh = dotRefs.current[i];
      const dotMat = dotMaterials[i];
      const frontVis = THREE.MathUtils.smoothstep(facing, 0.06, 0.3);
      dotMat.opacity = (isActive ? 1.0 : 0.82) * frontVis * activityReveal;
      dotMat.color.lerp(isActive ? _colorPinActive : _colorPearl, 1 - Math.exp(-dt * 8));
      if (dotMesh) {
        const targetScale = isActive ? 1.5 + 0.14 * Math.sin(t * 4.0) : 0.94;
        dotMesh.scale.setScalar(THREE.MathUtils.lerp(dotMesh.scale.x, targetScale, 1 - Math.exp(-dt * 9)));
      }

      // Expanding icy blue-white pulse ring around active country pin
      const ringMesh = ringRefs.current[i];
      const ringMat = ringMaterials[i];
      if (ringMesh && ringMat) {
        ringMat.color.copy(_colorRingBlueWhite);
        if (isActive && frontVis > 0.1) {
          const pulse = reducedMotion ? 0.45 : (t * 0.72 + i * 0.13) % 1;
          ringMesh.scale.setScalar(1.0 + pulse * 2.6);
          ringMat.opacity = (1 - pulse) * 0.9 * frontVis * activityReveal;
        } else {
          ringMat.opacity = 0;
        }
      }

      _projVec.copy(_tmpVec).project(camera);
      const sx = (_projVec.x * 0.5 + 0.5) * size.width;
      const sy = (-_projVec.y * 0.5 + 0.5) * size.height;

      const side: 'left' | 'right' =
        sx < size.width * 0.48 ? 'left' : sx > size.width * 0.52 ? 'right' : b.labelSide;

      frames.push({
        id: b.id,
        screenX: sx,
        screenY: sy,
        opacity: frontVis * activityReveal,
        facing,
        visible: facing > 0.16 && activityReveal > 0.04,
        labelSide: side,
      });
    }

    projectedRef.current = frames;

    // Auto-switch active country when user drags or globe orbits a new country to front-center
    if (!ctrl.focusTarget && bestFrontId && bestFrontId !== lastAutoReportedRef.current) {
      const idleOrDragging = ctrl.dragging || (nowMs - ctrl.lastInteractMs > 300);
      if (idleOrDragging) {
        lastAutoReportedRef.current = bestFrontId;
        onAutoActiveChange(bestFrontId);
      }
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={earthGeo} material={earthMat} renderOrder={1} />
      <mesh geometry={cloudGeo} material={cloudMat} renderOrder={2} />
      <mesh geometry={atmosGeo} material={atmosMat} renderOrder={3} />

      {arcLines.map((line, idx) => (
        <primitive key={`arc-${idx}`} object={line} />
      ))}

      {CLIENT_BEACONS.map((b, idx) => (
        <group key={`pin-${b.id}`}>
          <mesh
            ref={(el) => {
              dotRefs.current[idx] = el;
            }}
            geometry={dotGeo}
            material={dotMaterials[idx]}
            position={beaconLocalPositions[idx]}
            renderOrder={5}
          />
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            geometry={ringGeo}
            material={ringMaterials[idx]}
            position={beaconLocalPositions[idx]}
            quaternion={beaconQuaternions[idx]}
            renderOrder={6}
          />
        </group>
      ))}
    </group>
  );
}

function EarthStarfield({ reducedMotion }: { reducedMotion: boolean }) {
  const ptsRef = useRef<THREE.Points>(null);

  const { geo, mat } = useMemo(() => {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    // Deterministic pseudo-random stars on a distant spherical shell (zero blue cast)
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const u = rand();
      const v = rand();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 10 + rand() * 8;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const lum = 0.42 + rand() * 0.56;
      colors[i * 3] = lum;
      colors[i * 3 + 1] = lum;
      colors[i * 3 + 2] = lum * 0.985;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const m = new THREE.PointsMaterial({
      size: 0.042,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      sizeAttenuation: true,
    });
    return { geo: g, mat: m };
  }, []);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  useFrame((_state, delta) => {
    if (!ptsRef.current || reducedMotion) return;
    ptsRef.current.rotation.y += Math.min(delta, 0.05) * 0.004;
  });

  return <points ref={ptsRef} geometry={geo} material={mat} renderOrder={0} />;
}

function StaticEarthFallback({ onReady }: { onReady?: () => void }) {
  return (
    <div className="rb-earth-fallback" aria-hidden="true">
      <img
        src={EARTH_ASSETS.fallback}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={onReady}
        referrerPolicy="no-referrer"
        className="rb-earth-fallback-img"
      />
    </div>
  );
}

interface GlobalClientEarthProps {
  reducedMotion?: boolean;
}

export default function GlobalClientEarth({ reducedMotion = false }: GlobalClientEarthProps) {
  const initialFocus = useMemo(() => getTargetRotationForBeacon(CLIENT_BEACONS[0]), []);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<number>(1);
  const exitFadeRef = useRef<number>(1);
  const targetRevealRef = useRef<number>(1);
  const targetExitFadeRef = useRef<number>(1);
  const projectedRef = useRef<ProjectedBeaconFrame[]>([]);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const reviewCardRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; yaw: number; pitch: number; lastX: number; lastY: number; lastT: number } | null>(null);

  const controlRef = useRef<GlobeControlState>({
    yaw: initialFocus.yaw,
    pitch: initialFocus.pitch,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastInteractMs: -10000,
    focusTarget: null,
    pointerParallaxX: 0,
    pointerParallaxY: 0,
    curParallaxX: 0,
    curParallaxY: 0,
  });

  const [activeId, setActiveId] = useState<string>(CLIENT_BEACONS[0].id);
  const activeIdStateRef = useRef<string>(CLIENT_BEACONS[0].id);
  const [, setHasInteracted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [mountWebgl, setMountWebgl] = useState(false);
  const [inView, setInView] = useState(false);
  const [texReady, setTexReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const handleTextureReady = useCallback(() => {
    setTexReady(true);
  }, []);

  useEffect(() => {
    activeIdStateRef.current = activeId;
  }, [activeId]);

  const activeBeacon = useMemo(
    () => CLIENT_BEACONS.find((b) => b.id === activeId) ?? CLIENT_BEACONS[0],
    [activeId]
  );

  const focusBeacon = useCallback((beacon: ClientBeacon, userInitiated = true) => {
    const target = getTargetRotationForBeacon(beacon);
    controlRef.current.focusTarget = { yaw: target.yaw, pitch: target.pitch, id: beacon.id };
    controlRef.current.lastInteractMs = performance.now();
    activeIdStateRef.current = beacon.id;
    setActiveId(beacon.id);
    if (userInitiated) setHasInteracted(true);
  }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMountWebgl(true);
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) setMountWebgl(true);
        setInView(visible);
      },
      { rootMargin: '550px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Keep Earth permanently at full brightness/opacity — never fade out to black
  useEffect(() => {
    revealRef.current = 1;
    targetRevealRef.current = 1;
    exitFadeRef.current = 1;
    targetExitFadeRef.current = 1;
  }, []);

  // Smooth DOM projection loop for interactive country pins & floating active review card
  // (reads activeIdStateRef instead of restarting the RAF loop on every click!)
  useEffect(() => {
    if (!inView && !reducedMotion) return;
    let raf = 0;

    const sync = () => {
      const stageW = stageRef.current?.clientWidth || 1;
      const stageH = stageRef.current?.clientHeight || 1;
      const frames = projectedRef.current;
      const curActiveId = activeIdStateRef.current;

      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        const btn = pinElsRef.current[f.id];
        if (btn) {
          const op = f.visible ? f.opacity : 0;
          btn.style.opacity = op.toFixed(3);
          btn.style.pointerEvents = op > 0.25 ? 'auto' : 'none';
          btn.style.transform = `translate3d(${f.screenX.toFixed(1)}px, ${f.screenY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }

      const cardEl = reviewCardRef.current;
      if (cardEl && !isMobile) {
        const activeFrame = frames.find((f) => f.id === curActiveId);
        if (activeFrame && activeFrame.visible) {
          const cardW = 300;
          const cardH = 148;
          const placeRight = activeFrame.screenX < stageW * 0.54;
          let x = placeRight ? activeFrame.screenX + 34 : activeFrame.screenX - cardW - 34;
          let y = activeFrame.screenY - cardH * 0.5;
          x = Math.max(18, Math.min(stageW - cardW - 18, x));
          y = Math.max(18, Math.min(stageH - cardH - 18, y));
          cardEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          cardEl.style.opacity = Math.min(1, activeFrame.opacity * 1.15).toFixed(3);
        } else {
          cardEl.style.opacity = '0';
        }
      } else if (cardEl && isMobile) {
        cardEl.style.opacity = '1';
      }

      raf = window.requestAnimationFrame(sync);
    };

    raf = window.requestAnimationFrame(sync);
    return () => window.cancelAnimationFrame(raf);
  }, [inView, reducedMotion, isMobile]);

  // Direct pointer drag interaction handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic/canceled pointer ids safely.
    }
    const ctrl = controlRef.current;
    ctrl.dragging = true;
    ctrl.focusTarget = null;
    ctrl.velYaw = 0;
    ctrl.velPitch = 0;
    ctrl.lastInteractMs = performance.now();
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: ctrl.yaw,
      pitch: ctrl.pitch,
      lastX: e.clientX,
      lastY: e.clientY,
      lastT: performance.now(),
    };
    setIsDragging(true);
    setHasInteracted(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ctrl = controlRef.current;

    if (rect.width > 0 && rect.height > 0) {
      ctrl.pointerParallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ctrl.pointerParallaxY = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
    }

    const origin = dragOriginRef.current;
    if (!ctrl.dragging || !origin) return;

    const now = performance.now();
    const dt = Math.max(0.008, (now - origin.lastT) / 1000);
    const sens = isMobile ? 0.0082 : 0.0062;

    const dxTotal = e.clientX - origin.x;
    const dyTotal = e.clientY - origin.y;
    const dxStep = e.clientX - origin.lastX;
    const dyStep = e.clientY - origin.lastY;

    ctrl.yaw = origin.yaw + dxTotal * sens;
    ctrl.pitch = THREE.MathUtils.clamp(origin.pitch + dyTotal * sens, -0.7, 0.72);
    ctrl.velYaw = (dxStep * sens) / dt;
    ctrl.velPitch = (dyStep * sens) / dt;
    ctrl.lastInteractMs = now;

    origin.lastX = e.clientX;
    origin.lastY = e.clientY;
    origin.lastT = now;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Pointer already released by browser.
    }
    controlRef.current.dragging = false;
    controlRef.current.lastInteractMs = performance.now();
    dragOriginRef.current = null;
    setIsDragging(false);
  };

  const handlePointerLeaveStage = () => {
    controlRef.current.pointerParallaxX = 0;
    controlRef.current.pointerParallaxY = 0;
  };

  const showCanvas = mountWebgl && !contextLost;

  return (
    <section
      ref={sectionRef}
      id="global-reach"
      data-tone="dark"
      aria-label="Interactive global client reach"
      className="rb-earth-section"
    >
      {/* Minimal editorial header above the Earth */}
      <div className="rb-earth-header">
        <p className="rb-kicker rb-earth-kicker">RARE / GLOBAL REACH</p>
        <h2 className="rb-earth-title">
          Creative work.{' '}
          <span className="rb-serif rb-earth-title-serif">Global impact.</span>
        </h2>
        <p className="rb-earth-subtitle">
          Drag to spin the globe or choose a country to reveal client reviews.
        </p>
      </div>

      {/* Interactive 3D Earth viewport */}
      <div
        ref={stageRef}
        className={`rb-earth-stage${isDragging ? ' is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={handlePointerLeaveStage}
        data-cursor="DRAG"
      >
        {/* High-res static space photograph shown cleanly until WebGL texture is ready */}
        <div
          aria-hidden="true"
          className="rb-earth-fallback-layer"
          style={{ opacity: showCanvas && texReady ? 0 : 1 }}
        >
          <StaticEarthFallback />
        </div>

        {showCanvas && (
          <div className="rb-earth-canvas-wrap">
            <EarthBoundary fallback={<StaticEarthFallback />}>
              <Canvas
                frameloop={texReady && !inView ? 'demand' : 'always'}
                camera={{ position: [0, 0, isMobile ? 5.15 : 4.45], fov: 42 }}
                dpr={isSoftwareGl ? 1 : isMobile ? [1, 1.5] : [1, 2]}
                gl={{
                  alpha: false,
                  antialias: !isSoftwareGl,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.14,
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
                <color attach="background" args={['#030408']} />
                <EarthStarfield reducedMotion={reducedMotion} />
                <EarthScene
                  revealRef={revealRef}
                  exitFadeRef={exitFadeRef}
                  projectedRef={projectedRef}
                  controlRef={controlRef}
                  activeBeaconId={activeId}
                  onAutoActiveChange={setActiveId}
                  onTextureReady={handleTextureReady}
                  reducedMotion={reducedMotion}
                  isMobile={isMobile}
                  isSoftwareGl={isSoftwareGl}
                />
              </Canvas>
            </EarthBoundary>
          </div>
        )}

        {/* Interactive country pins projected on the visible hemisphere */}
        <div className="rb-earth-pins-layer">
          {CLIENT_BEACONS.map((beacon) => {
            const isActive = beacon.id === activeId;
            return (
              <button
                key={beacon.id}
                ref={(el) => {
                  pinElsRef.current[beacon.id] = el;
                }}
                type="button"
                className={`rb-earth-pin${isActive ? ' is-active' : ''}`}
                style={{ opacity: 0 }}
                onClick={() => focusBeacon(beacon, true)}
                onMouseEnter={() => {
                  if (!controlRef.current.dragging) focusBeacon(beacon, false);
                }}
                aria-label={`${beacon.country} — ${beacon.name}`}
              >
                <span className="rb-earth-pin-dot" />
                <span className="rb-earth-pin-label">{beacon.country}</span>
              </button>
            );
          })}
        </div>

        {/* Active Country Review Card (stable ref node — never remounts or flashes at 0,0) */}
        <div
          ref={reviewCardRef}
          className={`rb-earth-review-card${isMobile ? ' is-mobile-dock' : ''}`}
          role="status"
          aria-live="polite"
        >
          <div className="rb-earth-review-head">
            <span className="rb-earth-review-live-dot" aria-hidden="true" />
            <span className="rb-earth-review-country rb-mono">{activeBeacon.country}</span>
            <span className="rb-earth-review-rating rb-mono">{activeBeacon.rating}.0</span>
          </div>

          <div className="rb-earth-review-stars" aria-label={`${activeBeacon.rating} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, idx) => (
              <span
                key={idx}
                className="rb-earth-green-star"
                style={{ animationDelay: `${idx * 65}ms` }}
              >
                ★
              </span>
            ))}
          </div>

          <p className="rb-earth-review-quote">“{activeBeacon.review}”</p>

          <div className="rb-earth-review-footer">
            <span className="rb-earth-review-brand">{activeBeacon.name}</span>
            <span className="rb-earth-review-work">{activeBeacon.work}</span>
          </div>
        </div>

        <div className="rb-earth-vignette" aria-hidden="true" />
      </div>
    </section>
  );
}
