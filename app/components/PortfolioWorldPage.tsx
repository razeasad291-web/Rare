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
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import type { Project } from '../data/studio';
import ChromeStudioEnv from './ChromeStudioEnv';
import { createBrushedChromeRoughnessMap, detectSoftwareGl } from './chromeGlyphs';
import {
  buildExhibitionMediaCatalog,
  cleanProjectTitle,
  getSavedWorldCameraState,
  saveWorldCameraState,
  type ExhibitionMediaItem,
} from './portfolioWorldMedia';

/* -------------------------------------------------------------------------- */
/* Error Boundary & Shared Module-Level Math Helpers (zero per-frame GC)      */
/* -------------------------------------------------------------------------- */

class ExhibitionBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Graceful WebGL fallback rendered automatically.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _toScreen = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();

const ROTUNDA_RADIUS = 12.6;
const MAX_WALK_RADIUS = 8.85;
const EYE_HEIGHT = 3.95;
const MAX_PITCH = THREE.MathUtils.degToRad(66);
const MIN_PITCH = THREE.MathUtils.degToRad(-56);
const DRAG_CLICK_THRESHOLD_PX = 8;

/* -------------------------------------------------------------------------- */
/* Geometry Helpers — True Curved Screens with Non-Mirrored Inward UVs        */
/* -------------------------------------------------------------------------- */

function createCurvedArcScreenGeometry(
  radius: number,
  arcAngle: number,
  height: number,
  segments = 20
): THREE.CylinderGeometry {
  // Centered around theta=0 facing +Z locally; positioned on rotunda inward via parent angle
  const geo = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    segments,
    1,
    true,
    Math.PI - arcAngle / 2,
    arcAngle
  );
  // Flip X UVs so inward-facing video reads left-to-right naturally (never mirrored!)
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rewrites plane/cylinder UVs for exact cover-fit aspect ratio so neither
 * portrait reels nor widescreen films ever stretch or squash on curved walls.
 */
function applyCoverUVs(
  geo: THREE.BufferGeometry,
  srcAspect: number,
  dstAspect: number
) {
  const baseUv = geo.userData.__baseUv as Float32Array | undefined;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const source = baseUv ?? new Float32Array(uv.array);
  if (!baseUv) geo.userData.__baseUv = source;

  let sx = 1;
  let sy = 1;
  if (srcAspect > dstAspect) {
    sx = dstAspect / srcAspect;
  } else if (srcAspect > 0 && dstAspect > 0) {
    sy = srcAspect / dstAspect;
  }
  const ox = (1 - sx) * 0.5;
  const oy = (1 - sy) * 0.5;

  for (let i = 0; i < uv.count; i++) {
    const u0 = source[i * 2];
    const v0 = source[i * 2 + 1];
    uv.setXY(i, ox + u0 * sx, oy + v0 * sy);
  }
  uv.needsUpdate = true;
}

function createRadialFloorTexture(size = 512): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, size * 0.02, cx, cy, size * 0.5);
  grad.addColorStop(0, '#1f232c');
  grad.addColorStop(0.28, '#101218');
  grad.addColorStop(0.65, '#090a0e');
  grad.addColorStop(1, '#040507');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate architectural radial hairlines
  ctx.strokeStyle = 'rgba(218, 224, 236, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.08, cy + Math.sin(a) * size * 0.08);
    ctx.lineTo(cx + Math.cos(a) * size * 0.49, cy + Math.sin(a) * size * 0.49);
    ctx.stroke();
  }

  // Concentric brushed seam rings
  for (const frac of [0.12, 0.24, 0.36, 0.45]) {
    ctx.beginPath();
    ctx.arc(cx, cy, size * frac, 0, Math.PI * 2);
    ctx.strokeStyle =
      frac === 0.36 ? 'rgba(228, 234, 246, 0.18)' : 'rgba(218, 224, 236, 0.09)';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* Scene Placement Blueprint — 3 Main Tiers + Elevated Clerestory Crown       */
/* -------------------------------------------------------------------------- */

interface ScreenSpec {
  id: string;
  tier: 'lower' | 'mid' | 'upper' | 'crown';
  theta: number;
  radius: number;
  arcAngle: number;
  height: number;
  y: number;
  media: ExhibitionMediaItem;
  worldX: number;
  worldZ: number;
  normalX: number;
  normalZ: number;
}

function buildExhibitionScreens(catalog: ExhibitionMediaItem[]): ScreenSpec[] {
  if (catalog.length === 0) return [];
  const total = catalog.length;
  const specs: ScreenSpec[] = [];

  const tiers = [
    {
      tier: 'lower' as const,
      cols: 16,
      y: 1.78,
      height: 2.52,
      radiusOffset: 0,
      arcFill: 0.85,
      shift: 0,
      phase: 0,
    },
    {
      tier: 'mid' as const,
      cols: 16,
      y: 4.78,
      height: 2.74,
      radiusOffset: -0.18,
      arcFill: 0.85,
      shift: Math.PI / 16,
      phase: 4,
    },
    {
      tier: 'upper' as const,
      cols: 16,
      y: 7.82,
      height: 2.48,
      radiusOffset: 0,
      arcFill: 0.85,
      shift: 0,
      phase: 7,
    },
    {
      tier: 'crown' as const,
      cols: 12,
      y: 10.35,
      height: 1.72,
      radiusOffset: -0.92,
      arcFill: 0.78,
      shift: Math.PI / 12,
      phase: 2,
    },
  ];

  for (const cfg of tiers) {
    const step = (Math.PI * 2) / cfg.cols;
    for (let col = 0; col < cfg.cols; col++) {
      let mediaIdx = (col + cfg.phase) % total;
      if (col === cfg.cols - 1 && total > 2 && mediaIdx === cfg.phase % total) {
        mediaIdx = (mediaIdx + 1) % total;
      }
      const media = catalog[mediaIdx];
      const theta = col * step + cfg.shift;
      const radius = ROTUNDA_RADIUS + cfg.radiusOffset;

      // In Three.js right-handed coords, theta=0 points down -Z
      const worldX = Math.sin(theta) * radius;
      const worldZ = -Math.cos(theta) * radius;
      specs.push({
        id: `scr-${cfg.tier}-${col}`,
        tier: cfg.tier,
        theta,
        radius,
        arcAngle: step * cfg.arcFill,
        height: cfg.height,
        y: cfg.y,
        media,
        worldX,
        worldZ,
        normalX: -Math.sin(theta),
        normalZ: Math.cos(theta),
      });
    }
  }

  return specs;
}

/* -------------------------------------------------------------------------- */
/* Individual Curved Video Screen Component                                   */
/* -------------------------------------------------------------------------- */

interface CurvedScreenMeshProps {
  spec: ScreenSpec;
  videoTex: THREE.VideoTexture | null;
  videoAspect: number | null;
  posterTex: THREE.Texture | null;
  isHovered: boolean;
  isFocused: boolean;
  onRegisterInteractive: (mesh: THREE.Mesh | null, spec: ScreenSpec) => void;
}

function CurvedScreenMesh({
  spec,
  videoTex,
  videoAspect,
  posterTex,
  isHovered,
  isFocused,
  onRegisterInteractive,
}: CurvedScreenMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const frameMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const arcLen = spec.radius * spec.arcAngle;
  const dstAspect = arcLen / spec.height;

  const { screenGeo, backGeo, topTrimGeo, botTrimGeo } = useMemo(() => {
    const scr = createCurvedArcScreenGeometry(spec.radius, spec.arcAngle, spec.height, 18);
    const back = createCurvedArcScreenGeometry(
      spec.radius + 0.08,
      spec.arcAngle + 0.008,
      spec.height + 0.08,
      12
    );
    const topT = createCurvedArcScreenGeometry(
      spec.radius - 0.015,
      spec.arcAngle + 0.008,
      0.036,
      14
    );
    const botT = createCurvedArcScreenGeometry(
      spec.radius - 0.015,
      spec.arcAngle + 0.008,
      0.036,
      14
    );
    return { screenGeo: scr, backGeo: back, topTrimGeo: topT, botTrimGeo: botT };
  }, [spec.radius, spec.arcAngle, spec.height]);

  useEffect(() => {
    return () => {
      screenGeo.dispose();
      backGeo.dispose();
      topTrimGeo.dispose();
      botTrimGeo.dispose();
    };
  }, [screenGeo, backGeo, topTrimGeo, botTrimGeo]);

  // Apply aspect-accurate cover UVs directly on this screen's curved geometry
  useEffect(() => {
    if (videoTex && videoAspect && videoAspect > 0) {
      applyCoverUVs(screenGeo, videoAspect, dstAspect);
    } else if (posterTex?.image) {
      const img = posterTex.image as { width?: number; height?: number };
      if (img.width && img.height) {
        applyCoverUVs(screenGeo, img.width / img.height, dstAspect);
      }
    }
  }, [screenGeo, videoTex, videoAspect, posterTex, dstAspect]);

  useEffect(() => {
    onRegisterInteractive(meshRef.current, spec);
    return () => onRegisterInteractive(null, spec);
  }, [onRegisterInteractive, spec]);

  const activeMap = videoTex ?? posterTex;
  const activeColor = isHovered || isFocused ? '#ffffff' : activeMap ? '#ececea' : '#141414';
  const trimColor = isFocused ? '#ffffff' : isHovered ? '#f0f0ee' : '#8a8a88';

  return (
    <group
      position={[0, spec.y, 0]}
      // Align local -Z screen to face inward at angle spec.theta
      rotation={[0, -spec.theta, 0]}
    >
      {/* Curved backing plate in brushed dark graphite */}
      <mesh geometry={backGeo}>
        <meshPhysicalMaterial
          color="#0e0e0f"
          metalness={0.86}
          roughness={0.34}
          side={THREE.BackSide}
          envMapIntensity={1.1}
        />
      </mesh>

      {/* Razor-thin platinum hairline top & bottom accent trims */}
      <mesh geometry={topTrimGeo} position={[0, spec.height / 2 + 0.024, 0]}>
        <meshPhysicalMaterial
          ref={frameMatRef}
          color={trimColor}
          emissive={isHovered || isFocused ? '#f4f4f2' : '#141414'}
          emissiveIntensity={isFocused ? 0.72 : isHovered ? 0.36 : 0.06}
          metalness={1.0}
          roughness={0.14}
          side={THREE.BackSide}
          envMapIntensity={1.4}
        />
      </mesh>
      <mesh geometry={botTrimGeo} position={[0, -spec.height / 2 - 0.024, 0]}>
        <meshPhysicalMaterial
          color={trimColor}
          emissive={isHovered || isFocused ? '#f4f4f2' : '#141414'}
          emissiveIntensity={isFocused ? 0.72 : isHovered ? 0.36 : 0.06}
          metalness={1.0}
          roughness={0.14}
          side={THREE.BackSide}
          envMapIntensity={1.4}
        />
      </mesh>

      {/* Primary curved video display mesh */}
      <mesh ref={meshRef} geometry={screenGeo} userData={{ screenId: spec.id }}>
        <meshBasicMaterial
          key={videoTex ? 'video' : posterTex ? 'poster' : 'empty'}
          map={activeMap ?? undefined}
          color={activeColor}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Complete 3D Rotunda Exhibition Scene                                       */
/* -------------------------------------------------------------------------- */

interface RotundaSceneProps {
  catalog: ExhibitionMediaItem[];
  reducedMotion: boolean;
  isMobile: boolean;
  isSoftwareGl: boolean;
  moveInputRef: React.MutableRefObject<{ forward: number; right: number }>;
  lookTargetRef: React.MutableRefObject<{
    yaw: number;
    pitch: number;
    x: number;
    z: number;
  }>;
  focusGoalRef: React.MutableRefObject<{
    active: boolean;
    x: number;
    z: number;
    yaw: number;
    pitch: number;
  } | null>;
  pointerScreenRef: React.MutableRefObject<{
    x: number;
    y: number;
    dragging: boolean;
    downMoved: number;
  }>;
  hoveredId: string | null;
  focusedId: string | null;
  onHoverChange: (spec: ScreenSpec | null) => void;
  onSelectScreen: (spec: ScreenSpec) => void;
  onLoadProgress: (loaded: number, total: number, ready: boolean) => void;
  onCameraReadout: (yawRad: number, x: number, z: number, pitchRad: number) => void;
}

function RotundaScene({
  catalog,
  reducedMotion,
  isMobile,
  isSoftwareGl,
  moveInputRef,
  lookTargetRef,
  focusGoalRef,
  pointerScreenRef,
  hoveredId,
  focusedId,
  onHoverChange,
  onSelectScreen,
  onLoadProgress,
  onCameraReadout,
}: RotundaSceneProps) {
  const { camera, gl } = useThree();

  const screens = useMemo(() => buildExhibitionScreens(catalog), [catalog]);

  // Shared live VideoTextures (1 decoder per unique real Shopify MP4 URL!)
  const [videoMap, setVideoMap] = useState<
    Record<string, { tex: THREE.VideoTexture; aspect: number; video: HTMLVideoElement }>
  >({});
  const [posterMap, setPosterMap] = useState<Record<string, THREE.Texture>>({});

  const interactiveMeshesRef = useRef<Map<THREE.Mesh, ScreenSpec>>(new Map());
  const raycasterRef = useRef(new THREE.Raycaster());
  const lastRaycastTimeRef = useRef(0);
  const lastVisCheckRef = useRef(0);
  const lastReadoutRef = useRef(0);
  const curPosRef = useRef({
    x: lookTargetRef.current.x,
    z: lookTargetRef.current.z,
    yaw: lookTargetRef.current.yaw,
    pitch: lookTargetRef.current.pitch,
  });

  const handleRegisterInteractive = useCallback(
    (mesh: THREE.Mesh | null, spec: ScreenSpec) => {
      if (mesh) {
        interactiveMeshesRef.current.set(mesh, spec);
      } else {
        for (const [m, s] of interactiveMeshesRef.current.entries()) {
          if (s.id === spec.id) interactiveMeshesRef.current.delete(m);
        }
      }
    },
    []
  );

  // Architectural procedural textures & instanced column ribs
  const floorTex = useMemo(() => createRadialFloorTexture(isMobile ? 384 : 512), [isMobile]);
  const brushedMap = useMemo(() => createBrushedChromeRoughnessMap(256, 0.2), []);
  const ribsRef = useRef<THREE.InstancedMesh>(null);
  const ceilingRibsRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    return () => {
      floorTex?.dispose();
      brushedMap?.dispose();
    };
  }, [floorTex, brushedMap]);

  // Position 16 slender vertical graphite-and-chrome architectural ribs around the rotunda
  useEffect(() => {
    const ribs = ribsRef.current;
    if (ribs) {
      const count = 16;
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        const r = ROTUNDA_RADIUS + 0.26;
        _dummy.position.set(Math.sin(theta) * r, 5.8, -Math.cos(theta) * r);
        _dummy.rotation.set(0, -theta, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        ribs.setMatrixAt(i, _dummy.matrix);
      }
      ribs.instanceMatrix.needsUpdate = true;
      ribs.computeBoundingSphere();
    }

    const cRibs = ceilingRibsRef.current;
    if (cRibs) {
      const count = 16;
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        const r = 7.6;
        _dummy.position.set(Math.sin(theta) * r, 11.75, -Math.cos(theta) * r);
        _dummy.rotation.set(0, -theta + Math.PI / 2, -0.14);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        cRibs.setMatrixAt(i, _dummy.matrix);
      }
      cRibs.instanceMatrix.needsUpdate = true;
      cRibs.computeBoundingSphere();
    }
  }, []);

  // Preload poster textures for instant zero-black-panel fallback
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    const urls = Array.from(new Set(catalog.map((c) => c.posterUrl).filter(Boolean)));
    const loadedTexes: THREE.Texture[] = [];

    urls.forEach((url) => {
      loader.load(url, (tex) => {
        if (!alive) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        loadedTexes.push(tex);
        setPosterMap((prev) => (prev[url] ? prev : { ...prev, [url]: tex }));
      });
    });

    return () => {
      alive = false;
      loadedTexes.forEach((t) => t.dispose());
    };
  }, [catalog, gl]);

  // Create ONE shared live VideoTexture per unique real Shopify MP4 URL
  useEffect(() => {
    let alive = true;
    const uniqueUrls = Array.from(new Set(catalog.map((c) => c.videoUrl).filter(Boolean)));
    const total = Math.max(1, uniqueUrls.length);
    const createdVideos: HTMLVideoElement[] = [];
    const createdTextures: THREE.VideoTexture[] = [];
    let readyCount = 0;
    let signaledReady = false;

    const signal = () => {
      if (!alive) return;
      const done = signaledReady || readyCount >= Math.min(2, total);
      if (done) signaledReady = true;
      onLoadProgress(readyCount, total, done);
    };

    // Never keep users trapped waiting on network
    const fallbackTimer = window.setTimeout(() => {
      if (!alive || signaledReady) return;
      signaledReady = true;
      onLoadProgress(Math.max(readyCount, 1), total, true);
    }, 1100);

    const pendingTimers: number[] = [];

    uniqueUrls.forEach((url, idx) => {
      const video = document.createElement('video');
      video.src = url;
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.preload = 'auto';

      const tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;

      createdVideos.push(video);
      createdTextures.push(tex);

      const handleReady = () => {
        if (!alive) return;
        const aspect =
          video.videoWidth && video.videoHeight
            ? video.videoWidth / video.videoHeight
            : 16 / 9;

        setVideoMap((prev) => {
          if (prev[url]) return prev;
          readyCount += 1;
          signal();
          return { ...prev, [url]: { tex, aspect, video } };
        });
      };

      const handleError = () => {
        if (!alive) return;
        readyCount += 1;
        signal();
      };

      video.addEventListener('loadeddata', handleReady, { once: true });
      video.addEventListener('canplay', handleReady, { once: true });
      video.addEventListener('error', handleError, { once: true });

      // Spin up all video decoders immediately on entry
      const delay = idx * 25;
      const timerId = window.setTimeout(() => {
        if (!alive) return;
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }, delay);
      pendingTimers.push(timerId);
    });

    signal();

    const onVisChange = () => {
      createdVideos.forEach((v) => {
        if (document.hidden) v.pause();
        else v.play().catch(() => {});
      });
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      alive = false;
      window.clearTimeout(fallbackTimer);
      pendingTimers.forEach((id) => window.clearTimeout(id));
      document.removeEventListener('visibilitychange', onVisChange);
      createdVideos.forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      createdTextures.forEach((t) => t.dispose());
    };
  }, [catalog, onLoadProgress]);

  // Set initial camera orientation immediately on mount (preserves return position!)
  useEffect(() => {
    camera.rotation.order = 'YXZ';
    const c = curPosRef.current;
    camera.position.set(c.x, EYE_HEIGHT, c.z);
    camera.rotation.set(c.pitch, c.yaw, 0);
  }, [camera]);

  // Click raycasting on screen meshes
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerUp = (e: PointerEvent) => {
      if (pointerScreenRef.current.downMoved > DRAG_CLICK_THRESHOLD_PX) return;
      if (focusGoalRef.current?.active) return;

      const rect = dom.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      raycasterRef.current.setFromCamera(
        new THREE.Vector2(ndcX, ndcY),
        camera
      );
      const meshes = Array.from(interactiveMeshesRef.current.keys());
      const hits = raycasterRef.current.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hitMesh = hits[0].object as THREE.Mesh;
        const spec = interactiveMeshesRef.current.get(hitMesh);
        if (spec) onSelectScreen(spec);
      }
    };

    dom.addEventListener('pointerup', onPointerUp);
    return () => dom.removeEventListener('pointerup', onPointerUp);
  }, [camera, focusGoalRef, gl, onSelectScreen, pointerScreenRef]);

  // Frame loop: smooth first-person movement, damping, visibility playback, throttled raycast
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const now = state.clock.elapsedTime;
    const cur = curPosRef.current;
    const target = lookTargetRef.current;

    // 1. Focus glide transition when visitor clicks a screen
    if (focusGoalRef.current?.active) {
      const g = focusGoalRef.current;
      const lambda = reducedMotion ? 100 : 6.2;
      cur.x = THREE.MathUtils.damp(cur.x, g.x, lambda, dt);
      cur.z = THREE.MathUtils.damp(cur.z, g.z, lambda, dt);
      cur.yaw = THREE.MathUtils.damp(cur.yaw, g.yaw, lambda, dt);
      cur.pitch = THREE.MathUtils.damp(cur.pitch, g.pitch, lambda, dt);
      target.x = cur.x;
      target.z = cur.z;
      target.yaw = cur.yaw;
      target.pitch = cur.pitch;
    } else {
      // 2. Smooth WASD / arrow / mobile-pad movement on XZ plane with circular collision clamp
      const fwd = moveInputRef.current.forward;
      const rgt = moveInputRef.current.right;
      if (Math.abs(fwd) > 0.001 || Math.abs(rgt) > 0.001) {
        const speed = isMobile ? 4.4 : 5.4;
        _camForward.set(-Math.sin(target.yaw), 0, -Math.cos(target.yaw)).normalize();
        _camRight.crossVectors(_camForward, _upAxis).normalize();
        _moveVec
          .set(0, 0, 0)
          .addScaledVector(_camForward, fwd)
          .addScaledVector(_camRight, rgt);
        if (_moveVec.lengthSq() > 1) _moveVec.normalize();

        let nx = target.x + _moveVec.x * speed * dt;
        let nz = target.z + _moveVec.z * speed * dt;
        const dist = Math.hypot(nx, nz);
        if (dist > MAX_WALK_RADIUS) {
          const s = MAX_WALK_RADIUS / dist;
          nx *= s;
          nz *= s;
        }
        target.x = nx;
        target.z = nz;
      }

      const posLambda = reducedMotion ? 100 : 9.0;
      const rotLambda = reducedMotion ? 100 : 10.5;
      cur.x = THREE.MathUtils.damp(cur.x, target.x, posLambda, dt);
      cur.z = THREE.MathUtils.damp(cur.z, target.z, posLambda, dt);
      cur.yaw = THREE.MathUtils.damp(cur.yaw, target.yaw, rotLambda, dt);
      cur.pitch = THREE.MathUtils.damp(cur.pitch, target.pitch, rotLambda, dt);
    }

    camera.position.set(cur.x, EYE_HEIGHT, cur.z);
    camera.rotation.set(cur.pitch, cur.yaw, 0);

    // 3. Save camera state periodically for HUD readout & seamless project return
    if (now - lastReadoutRef.current > 0.14) {
      lastReadoutRef.current = now;
      onCameraReadout(cur.yaw, cur.x, cur.z, cur.pitch);
    }

    // 4. Throttled hover raycast on desktop when not dragging
    if (!isMobile && !pointerScreenRef.current.dragging && !focusGoalRef.current?.active) {
      if (now - lastRaycastTimeRef.current > 0.05) {
        lastRaycastTimeRef.current = now;
        const dom = gl.domElement;
        const rect = dom.getBoundingClientRect();
        const ndcX = ((pointerScreenRef.current.x - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ndcY = -((pointerScreenRef.current.y - rect.top) / Math.max(1, rect.height)) * 2 + 1;

        if (ndcX >= -1 && ndcX <= 1 && ndcY >= -1 && ndcY <= 1) {
          raycasterRef.current.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
          const hits = raycasterRef.current.intersectObjects(
            Array.from(interactiveMeshesRef.current.keys()),
            false
          );
          if (hits.length > 0) {
            const spec = interactiveMeshesRef.current.get(hits[0].object as THREE.Mesh) ?? null;
            onHoverChange(spec);
          } else {
            onHoverChange(null);
          }
        }
      }
    }

    // 5. Visibility-prioritized playback: pause unseen unique videos far behind viewer
    if (now - lastVisCheckRef.current > 0.45 && Object.keys(videoMap).length > 0 && !document.hidden) {
      lastVisCheckRef.current = now;
      _camForward.set(-Math.sin(cur.yaw), Math.sin(cur.pitch) * 0.5, -Math.cos(cur.yaw)).normalize();

      const visibleUrls = new Set<string>();
      for (const s of screens) {
        if (!s.media.videoUrl) continue;
        _toScreen.set(s.worldX - cur.x, s.y - EYE_HEIGHT, s.worldZ - cur.z).normalize();
        if (_toScreen.dot(_camForward) > -0.22) {
          visibleUrls.add(s.media.videoUrl);
        }
      }

      for (const [url, entry] of Object.entries(videoMap)) {
        const shouldPlay = visibleUrls.has(url);
        if (shouldPlay && entry.video.paused) {
          entry.video.play().catch(() => {});
        } else if (!shouldPlay && !entry.video.paused) {
          entry.video.pause();
        }
      }
    }
  });

  const corniceYs = [0.42, 3.22, 6.32, 9.24, 11.42];

  return (
    <>
      <color attach="background" args={['#050608']} />
      <fog attach="fog" args={['#050608', 13, 32]} />

      <ChromeStudioEnv
        resolution={isMobile || isSoftwareGl ? 128 : 256}
        variant="obsidian"
      />

      {/* Balanced architectural warm/cool museum light rig */}
      <hemisphereLight args={['#d8e2f0', '#0c0e13', 0.85]} />
      <directionalLight position={[4, 13, 5]} intensity={1.55} color="#f6f7fa" />
      <directionalLight position={[-7, 8, -5]} intensity={0.75} color="#b7c6db" />
      <pointLight position={[0, 10.2, 0]} intensity={32} distance={28} decay={1.6} color="#eef2f8" />
      <pointLight position={[0, 3.6, 0]} intensity={9} distance={20} decay={1.7} color="#dce3ee" />

      {/* Outer enclosing brushed obsidian-graphite cylindrical shell */}
      <mesh position={[0, 6.0, 0]}>
        <cylinderGeometry args={[ROTUNDA_RADIUS + 0.42, ROTUNDA_RADIUS + 0.42, 12.6, 64, 1, true]} />
        <meshPhysicalMaterial
          color="#0a0c10"
          metalness={0.78}
          roughness={0.44}
          roughnessMap={brushedMap ?? undefined}
          side={THREE.BackSide}
          envMapIntensity={0.85}
        />
      </mesh>

      {/* Polished dark obsidian floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[ROTUNDA_RADIUS + 0.5, 64]} />
        <meshPhysicalMaterial
          color="#0d1016"
          map={floorTex ?? undefined}
          metalness={0.82}
          roughness={0.22}
          clearcoat={0.9}
          clearcoatRoughness={0.14}
          envMapIntensity={1.25}
        />
      </mesh>

      {/* Flush concentric polished-chrome floor inlay rings (collision cue + depth) */}
      {[2.5, MAX_WALK_RADIUS + 0.35, ROTUNDA_RADIUS - 0.3].map((r, i) => (
        <mesh
          key={`floor-ring-${r}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015 + i * 0.004, 0]}
        >
          <ringGeometry args={[r - 0.032, r + 0.032, 96]} />
          <meshPhysicalMaterial
            color={i === 1 ? '#b4bccb' : '#7c8494'}
            metalness={1.0}
            roughness={0.18}
            polygonOffset
            polygonOffsetFactor={-1}
            envMapIntensity={1.65}
          />
        </mesh>
      ))}

      {/* Sculpted curved ceiling dome & radiant central softbox oculus */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 12.15, 0]}>
        <ringGeometry args={[4.4, ROTUNDA_RADIUS + 0.5, 64]} />
        <meshPhysicalMaterial
          color="#0b0d12"
          metalness={0.76}
          roughness={0.38}
          envMapIntensity={0.95}
        />
      </mesh>
      {/* Overhead pearl-white gallery softbox oculus */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 12.18, 0]}>
        <circleGeometry args={[4.38, 64]} />
        <meshBasicMaterial color="#dfe5f0" toneMapped={false} />
      </mesh>
      {/* Thin floating chrome ring halo beneath the oculus */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 11.45, 0]}>
        <torusGeometry args={[4.45, 0.06, 16, 96]} />
        <meshPhysicalMaterial
          color="#d5dbe6"
          metalness={1.0}
          roughness={0.1}
          envMapIntensity={1.8}
        />
      </mesh>

      {/* Instanced vertical graphite structural ribs */}
      <instancedMesh ref={ribsRef} args={[undefined, undefined, 16]} frustumCulled={false}>
        <boxGeometry args={[0.14, 11.8, 0.24]} />
        <meshPhysicalMaterial
          color="#1e222b"
          metalness={0.88}
          roughness={0.28}
          envMapIntensity={1.35}
        />
      </instancedMesh>

      {/* Instanced radial ceiling beams framing the oculus */}
      <instancedMesh ref={ceilingRibsRef} args={[undefined, undefined, 16]} frustumCulled={false}>
        <boxGeometry args={[7.4, 0.16, 0.16]} />
        <meshPhysicalMaterial
          color="#282d38"
          metalness={0.92}
          roughness={0.22}
          envMapIntensity={1.45}
        />
      </instancedMesh>

      {/* Horizontal brushed-platinum cornice rings tying all 4 screen tiers together */}
      {corniceYs.map((y, idx) => {
        const ringR = idx === 4 ? ROTUNDA_RADIUS - 0.85 : ROTUNDA_RADIUS - 0.02;
        return (
          <group key={`cornice-${y}`} position={[0, y, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[ringR, idx === 0 || idx === 4 ? 0.07 : 0.036, 14, 128]} />
              <meshPhysicalMaterial
                color="#c8d0de"
                metalness={1.0}
                roughness={0.14}
                envMapIntensity={1.75}
              />
            </mesh>
            {/* Subtle recessed architectural light cove strip */}
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.055, 0]}>
              <torusGeometry args={[ringR + 0.06, 0.012, 8, 128]} />
              <meshBasicMaterial color="#aeb8c8" />
            </mesh>
          </group>
        );
      })}

      {/* 360° Curved Multi-Tier Video Exhibition Screens */}
      {screens.map((spec) => {
        const vEntry = spec.media.videoUrl ? videoMap[spec.media.videoUrl] : undefined;
        const pTex = spec.media.posterUrl ? posterMap[spec.media.posterUrl] ?? null : null;
        return (
          <CurvedScreenMesh
            key={spec.id}
            spec={spec}
            videoTex={vEntry?.tex ?? null}
            videoAspect={vEntry?.aspect ?? null}
            posterTex={pTex}
            isHovered={hoveredId === spec.id}
            isFocused={focusedId === spec.id}
            onRegisterInteractive={handleRegisterInteractive}
          />
        );
      })}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Accessible Non-WebGL Fallback Gallery                                      */
/* -------------------------------------------------------------------------- */

function FallbackGallery({
  catalog,
  onSelectProject,
  onClose,
}: {
  catalog: ExhibitionMediaItem[];
  onSelectProject: (slug: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="rb-pw-fallback">
      <div className="rb-pw-fallback-head">
        <div>
          <p className="rb-mono rb-pw-hud-label" style={{ justifySelf: 'start', marginBottom: 8 }}>
            RARE / PORTFOLIO WORLD
          </p>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', fontWeight: 500 }}>
            Exhibition Index
          </h1>
        </div>
        <button type="button" className="rb-pw-close-btn" onClick={onClose}>
          <X size={14} /> Close World
        </button>
      </div>
      <div className="rb-pw-fallback-grid">
        {catalog.map((item) => (
          <button
            key={item.id}
            type="button"
            className="rb-pw-fallback-card"
            onClick={() => onSelectProject(item.project.slug)}
          >
            <div className="rb-pw-fallback-media">
              {item.posterUrl && <img src={item.posterUrl} alt={item.title} />}
            </div>
            <div className="rb-pw-fallback-meta">
              <span className="rb-mono">{item.project.index} · {item.category}</span>
              <strong>{item.title}</strong>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Full-Screen 360° Portfolio World Page (/portfolio-world)              */
/* -------------------------------------------------------------------------- */

interface PortfolioWorldPageProps {
  projects: Project[];
  reducedMotion?: boolean;
  onClose: () => void;
  onSelectProject: (slug: string) => void;
}

export default function PortfolioWorldPage({
  projects,
  reducedMotion = false,
  onClose,
  onSelectProject,
}: PortfolioWorldPageProps) {
  const saved = useMemo(() => getSavedWorldCameraState(), []);
  const catalog = useMemo(() => buildExhibitionMediaCatalog(projects), [projects]);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const lookTargetRef = useRef({
    x: saved.x,
    z: saved.z,
    yaw: saved.yaw,
    pitch: saved.pitch,
  });
  const liveCameraRef = useRef({
    x: saved.x,
    z: saved.z,
    yaw: saved.yaw,
    pitch: saved.pitch,
  });
  const moveInputRef = useRef({ forward: 0, right: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const padMoveRef = useRef({ forward: 0, right: 0 });
  const focusGoalRef = useRef<{
    active: boolean;
    x: number;
    z: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  const pointerScreenRef = useRef({
    x: 0,
    y: 0,
    dragging: false,
    downMoved: 0,
  });
  const dragAnchorRef = useRef({ lastX: 0, lastY: 0, pointerId: -1 });
  const projectNavTimerRef = useRef<number | null>(null);
  const lastIdxRef = useRef<number>(saved.focusedProjectIndex);

  const [isMobile, setIsMobile] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [loadingState, setLoadingState] = useState({ loaded: 0, total: Math.max(1, catalog.length), ready: false });
  const [hoveredScreen, setHoveredScreen] = useState<ScreenSpec | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [activeProjectIdx, setActiveProjectIdx] = useState(
    Math.min(Math.max(0, saved.focusedProjectIndex), Math.max(0, projects.length - 1))
  );

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (projectNavTimerRef.current) window.clearTimeout(projectNavTimerRef.current);
      saveWorldCameraState({
        ...liveCameraRef.current,
        focusedProjectIndex: lastIdxRef.current,
      });
    };
  }, []);

  // Recompute unified move vector from keyboard + optional mobile pad
  const syncMoveVector = useCallback(() => {
    const keys = keysRef.current;
    let fwd = padMoveRef.current.forward;
    let rgt = padMoveRef.current.right;
    if (keys.has('w') || keys.has('arrowup')) fwd += 1;
    if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
    if (keys.has('d')) rgt += 1;
    if (keys.has('a')) rgt -= 1;
    moveInputRef.current.forward = Math.max(-1, Math.min(1, fwd));
    moveInputRef.current.right = Math.max(-1, Math.min(1, rgt));
  }, []);

  // ArrowLeft/Right smoothly rotate view; WASD & ArrowUp/Down move through space; Escape exits
  useEffect(() => {
    const rotRafRef = { id: 0, last: performance.now() };
    const tickTurn = (now: number) => {
      const dt = Math.min(0.05, (now - rotRafRef.last) / 1000);
      rotRafRef.last = now;
      if (!focusGoalRef.current?.active) {
        const turnSpeed = 1.45;
        if (keysRef.current.has('arrowleft')) lookTargetRef.current.yaw += turnSpeed * dt;
        if (keysRef.current.has('arrowright')) lookTargetRef.current.yaw -= turnSpeed * dt;
      }
      rotRafRef.id = window.requestAnimationFrame(tickTurn);
    };
    rotRafRef.id = window.requestAnimationFrame(tickTurn);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (indexOpen) {
          setIndexOpen(false);
          return;
        }
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
          return;
        }
        onClose();
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (k.startsWith('arrow')) e.preventDefault();
        keysRef.current.add(k);
        syncMoveVector();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.delete(k);
      syncMoveVector();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.cancelAnimationFrame(rotRafRef.id);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [indexOpen, onClose, syncMoveVector]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const handleResetView = () => {
    focusGoalRef.current = null;
    lookTargetRef.current = { x: 0, z: 0, yaw: 0, pitch: 0.04 };
  };

  const handleLoadProgress = useCallback((loaded: number, total: number, ready: boolean) => {
    setLoadingState((prev) =>
      prev.loaded === loaded && prev.total === total && prev.ready === ready
        ? prev
        : { loaded, total, ready }
    );
  }, []);

  const handleHoverChange = useCallback((spec: ScreenSpec | null) => {
    setHoveredScreen((prev) => (prev?.id === spec?.id ? prev : spec));
  }, []);

  const handleCameraReadout = useCallback(
    (yawRad: number, x: number, z: number, pitchRad: number) => {
      liveCameraRef.current = { x, z, yaw: yawRad, pitch: pitchRad };
      if (projects.length === 0) return;
      const norm = ((-yawRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const frac = norm / (Math.PI * 2);
      const idx = Math.floor(frac * projects.length) % projects.length;
      if (idx !== lastIdxRef.current) {
        lastIdxRef.current = idx;
        setActiveProjectIdx(idx);
      }
    },
    [projects.length]
  );

  // Focus camera gently toward the clicked screen, save state, and open its real CaseStudyPage
  const handleSelectScreen = useCallback(
    (spec: ScreenSpec) => {
      if (focusGoalRef.current?.active) return;

      const cur = liveCameraRef.current;
      saveWorldCameraState({
        x: cur.x,
        z: cur.z,
        yaw: cur.yaw,
        pitch: cur.pitch,
        focusedProjectIndex: spec.media.projectIndex,
      });

      setFocusedId(spec.id);
      setHoveredScreen(spec);

      // Compute gentle glide toward the clicked curved screen
      const targetX = spec.worldX * 0.42;
      const targetZ = spec.worldZ * 0.42;
      const dx = spec.worldX - targetX;
      const dz = spec.worldZ - targetZ;
      const desiredYaw = Math.atan2(-dx, -dz);
      // Shortest angular path from current yaw
      let deltaYaw = ((desiredYaw - cur.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const dy = spec.y - EYE_HEIGHT;
      const horiz = Math.max(0.001, Math.hypot(dx, dz));
      const desiredPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horiz)));

      focusGoalRef.current = {
        active: true,
        x: targetX,
        z: targetZ,
        yaw: cur.yaw + deltaYaw,
        pitch: desiredPitch,
      };

      const delay = reducedMotion ? 0 : 480;
      projectNavTimerRef.current = window.setTimeout(() => {
        onSelectProject(spec.media.project.slug);
      }, delay);
    },
    [onSelectProject, reducedMotion]
  );

  // Pointer look controls (full 360° horizontal + comfortable vertical pitch)
  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (focusGoalRef.current?.active) return;
    pointerScreenRef.current.dragging = true;
    pointerScreenRef.current.downMoved = 0;
    pointerScreenRef.current.x = e.clientX;
    pointerScreenRef.current.y = e.clientY;
    dragAnchorRef.current = { lastX: e.clientX, lastY: e.clientY, pointerId: e.pointerId };
    setIsDragging(true);
    setHoveredScreen(null);
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerScreenRef.current.x = e.clientX;
    pointerScreenRef.current.y = e.clientY;

    if (!pointerScreenRef.current.dragging || dragAnchorRef.current.pointerId !== e.pointerId) {
      return;
    }

    const dx = e.clientX - dragAnchorRef.current.lastX;
    const dy = e.clientY - dragAnchorRef.current.lastY;
    dragAnchorRef.current.lastX = e.clientX;
    dragAnchorRef.current.lastY = e.clientY;
    pointerScreenRef.current.downMoved += Math.hypot(dx, dy);

    const sensX = isMobile ? 0.0046 : 0.0036;
    const sensY = isMobile ? 0.0038 : 0.003;

    // Drag left -> look right (-yaw turns camera right? Wait: yaw=0 faces -Z;
    // positive yaw turns left (+sin/-cos? Let's verify: forward = (-sin(yaw), -cos(yaw))).
    // So decreasing yaw turns RIGHT (+X)! Dragging left (dx < 0) should reveal right -> yaw += dx * sensX!
    lookTargetRef.current.yaw += dx * sensX;
    lookTargetRef.current.pitch = Math.max(
      MIN_PITCH,
      Math.min(MAX_PITCH, lookTargetRef.current.pitch + dy * sensY)
    );
  };

  const endStageDrag = useCallback(() => {
    if (!pointerScreenRef.current.dragging) return;
    pointerScreenRef.current.dragging = false;
    dragAnchorRef.current.pointerId = -1;
    setIsDragging(false);
    window.setTimeout(() => {
      pointerScreenRef.current.downMoved = 0;
    }, 100);
  }, []);

  useEffect(() => {
    window.addEventListener('pointerup', endStageDrag);
    window.addEventListener('pointercancel', endStageDrag);
    return () => {
      window.removeEventListener('pointerup', endStageDrag);
      window.removeEventListener('pointercancel', endStageDrag);
    };
  }, [endStageDrag]);

  // Mouse wheel moves camera smoothly forward / backward inside the rotunda
  const onStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (focusGoalRef.current?.active || indexOpen) return;
    const step = -Math.sign(e.deltaY) * Math.min(1.6, Math.abs(e.deltaY) * 0.012);
    const yaw = lookTargetRef.current.yaw;
    let nx = lookTargetRef.current.x - Math.sin(yaw) * step;
    let nz = lookTargetRef.current.z - Math.cos(yaw) * step;
    const dist = Math.hypot(nx, nz);
    if (dist > MAX_WALK_RADIUS) {
      const s = MAX_WALK_RADIUS / dist;
      nx *= s;
      nz *= s;
    }
    lookTargetRef.current.x = nx;
    lookTargetRef.current.z = nz;
  };

  const bindPad = (forward: number, right: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      padMoveRef.current = { forward, right };
      syncMoveVector();
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      padMoveRef.current = { forward: 0, right: 0 };
      syncMoveVector();
    },
    onPointerLeave: () => {
      padMoveRef.current = { forward: 0, right: 0 };
      syncMoveVector();
    },
    onPointerCancel: () => {
      padMoveRef.current = { forward: 0, right: 0 };
      syncMoveVector();
    },
  });

  const counterCurrent = String(activeProjectIdx + 1).padStart(2, '0');
  const counterTotal = String(Math.max(1, projects.length)).padStart(2, '0');

  return (
    <motion.div
      role="region"
      aria-label="Rare Build 360-degree Curved Video Exhibition"
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="rb-pw-page"
    >
      {/* Full-viewport genuine 3D WebGL exhibition canvas */}
      <div
        className={`rb-pw-canvas-wrap ${isDragging ? 'is-dragging' : ''} ${hoveredScreen ? 'is-hovering' : ''}`}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={endStageDrag}
        onPointerCancel={endStageDrag}
        onWheel={onStageWheel}
      >
        {!contextLost ? (
          <ExhibitionBoundary
            fallback={
              <FallbackGallery
                catalog={catalog}
                onSelectProject={(slug) => onSelectProject(slug)}
                onClose={onClose}
              />
            }
          >
            <Canvas
              camera={{ fov: isMobile ? 72 : 62, near: 0.1, far: 80 }}
              dpr={isSoftwareGl ? 1 : isMobile ? [1, 1.4] : [1, 1.8]}
              gl={{
                antialias: !isSoftwareGl,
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
              <RotundaScene
                catalog={catalog}
                reducedMotion={reducedMotion}
                isMobile={isMobile}
                isSoftwareGl={isSoftwareGl}
                moveInputRef={moveInputRef}
                lookTargetRef={lookTargetRef}
                focusGoalRef={focusGoalRef}
                pointerScreenRef={pointerScreenRef}
                hoveredId={hoveredScreen?.id ?? null}
                focusedId={focusedId}
                onHoverChange={handleHoverChange}
                onSelectScreen={handleSelectScreen}
                onLoadProgress={handleLoadProgress}
                onCameraReadout={handleCameraReadout}
              />
            </Canvas>
          </ExhibitionBoundary>
        ) : (
          <FallbackGallery
            catalog={catalog}
            onSelectProject={(slug) => onSelectProject(slug)}
            onClose={onClose}
          />
        )}
      </div>

      {/* Minimal Top HUD (solid translucent rgba — zero backdrop-filter over WebGL!) */}
      <div className="rb-pw-hud-top">
        <button
          type="button"
          className="rb-pw-brand"
          aria-label="Rare Build Home"
          onClick={onClose}
        >
          <span className="rb-wordmark-top">
            <span className="rb-pw-brand-rare">RARE</span>
            <sup className="rb-pw-brand-reg">®</sup>
          </span>
          <span className="rb-pw-brand-build">BUILD</span>
        </button>

        <div className="rb-mono rb-pw-hud-label">RARE / PORTFOLIO WORLD</div>

        <button
          type="button"
          className="rb-pw-close-btn"
          aria-label="Close Portfolio World and return to homepage"
          onClick={onClose}
        >
          <span>Close World</span>
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      {/* Subtle hover caption near bottom-center when pointing at a curved video screen */}
      {hoveredScreen && !focusedId && (
        <div className="rb-pw-hover-card" role="status" aria-live="polite">
          <span className="rb-mono rb-pw-hover-kicker">RARE / SELECTED WORK</span>
          <span className="rb-pw-hover-title">{hoveredScreen.media.title}</span>
          <span className="rb-mono rb-pw-hover-sub">
            {hoveredScreen.media.subtitle} · View Project <ArrowUpRight size={10} style={{ display: 'inline', verticalAlign: 'middle' }} />
          </span>
        </div>
      )}

      {/* Minimal Bottom HUD */}
      <div className="rb-pw-hud-bottom">
        <div className="rb-pw-bottom-left">
          <button
            type="button"
            className="rb-pw-pill-btn rb-mono"
            onClick={handleResetView}
            aria-label="Reset camera view"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className="rb-pw-pill-btn rb-mono"
            onClick={() => setIndexOpen((v) => !v)}
            aria-label="Open project index"
            aria-expanded={indexOpen}
          >
            <List size={12} aria-hidden="true" />
            <span>Index</span>
          </button>
        </div>

        <div className="rb-pw-center-dock">
          {isMobile ? (
            <div className="rb-pw-mobile-pad" aria-label="Movement controls">
              <button type="button" className="rb-pw-pad-btn" aria-label="Move left" {...bindPad(0, -1)}>
                <ArrowLeft size={13} />
              </button>
              <button type="button" className="rb-pw-pad-btn" aria-label="Move forward" {...bindPad(1, 0)}>
                <ArrowUp size={13} />
              </button>
              <button type="button" className="rb-pw-pad-btn" aria-label="Move backward" {...bindPad(-1, 0)}>
                <ArrowDown size={13} />
              </button>
              <button type="button" className="rb-pw-pad-btn" aria-label="Move right" {...bindPad(0, 1)}>
                <ArrowRight size={13} />
              </button>
            </div>
          ) : (
            <div className="rb-pw-hint-box">
              <span className="rb-mono rb-pw-hint-top">360° EXPERIENCE</span>
              <span className="rb-mono rb-pw-hint-sub">Drag to look · WASD to move</span>
            </div>
          )}
        </div>

        <div className="rb-pw-bottom-right">
          {!isMobile && (
            <button
              type="button"
              className="rb-pw-icon-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
          <div className="rb-pw-counter rb-mono" aria-live="polite">
            {counterCurrent} <span className="rb-pw-counter-sep">/</span> {counterTotal}
          </div>
        </div>
      </div>

      {/* Accessible Slide-Up Project Index Drawer */}
      {indexOpen && (
        <div
          className="rb-pw-index-drawer"
          role="dialog"
          aria-label="Exhibition project directory"
        >
          <div className="rb-pw-index-head">
            <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#b4bccb' }}>
              EXHIBITION INDEX · {String(projects.length).padStart(2, '0')} WORKS
            </span>
            <button
              type="button"
              className="rb-pw-icon-btn"
              onClick={() => setIndexOpen(false)}
              aria-label="Close project index"
            >
              <X size={13} />
            </button>
          </div>
          <div className="rb-pw-index-list">
            {projects.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                className="rb-pw-index-row"
                onClick={() => {
                  setIndexOpen(false);
                  saveWorldCameraState({
                    ...liveCameraRef.current,
                    focusedProjectIndex: idx,
                  });
                  onSelectProject(p.slug);
                }}
              >
                <span className="rb-mono rb-pw-index-num">{p.index}</span>
                <span className="rb-pw-index-title">{cleanProjectTitle(p.title)}</span>
                <span className="rb-mono rb-pw-index-cat">{p.category}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
