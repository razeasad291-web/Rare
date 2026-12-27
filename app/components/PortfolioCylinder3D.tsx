'use client';

import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ArrowUpRight } from 'lucide-react';
import * as THREE from 'three';
import type { Project } from '../data/studio';
import ChromeStudioEnv from './ChromeStudioEnv';
import { detectSoftwareGl } from './chromeGlyphs';

class GalleryBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful gallery fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/** Module-level reusable color instances for zero-GC per-frame interpolation */
const COLOR_WHITE = new THREE.Color('#ffffff');
const COLOR_IDLE = new THREE.Color('#f4f4f2');
const COLOR_DIM = new THREE.Color('#9a9aa0');

/** Build a curved rectangular screen matching the inner wall of a cylinder (non-mirrored UVs) */
function createCurvedPanelGeometry(radius: number, arcAngle: number, height: number): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 20, 1, true, -arcAngle / 2, arcAngle);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
  }
  uv.needsUpdate = true;
  return geo;
}

/** Render high-contrast exhibition poster texture (updated in-place when cover photo loads) */
function drawPosterCanvas(
  canvas: HTMLCanvasElement,
  project: Project,
  slotIndex: number,
  loadedImg?: HTMLImageElement | null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const isPink = project.layoutStyle === 'pink-split';
  const bg = isPink ? '#f39db7' : project.previewVariant === 'monolith' ? '#e8e8e2' : '#111114';
  const fg = isPink || (!loadedImg && project.previewVariant === 'monolith') ? '#0a0a0a' : '#f5f5f2';
  const muted =
    isPink || (!loadedImg && project.previewVariant === 'monolith')
      ? 'rgba(10,10,10,0.68)'
      : 'rgba(245,245,242,0.72)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (loadedImg) {
    const imgRatio = loadedImg.width / Math.max(1, loadedImg.height);
    const canvasRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = loadedImg.width;
    let sh = loadedImg.height;
    if (imgRatio > canvasRatio) {
      sw = loadedImg.height * canvasRatio;
      sx = (loadedImg.width - sw) / 2;
    } else {
      sh = loadedImg.width / canvasRatio;
      sy = (loadedImg.height - sh) / 2;
    }
    ctx.drawImage(loadedImg, sx, sy, sw, sh, 0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(5,5,5,0.58)');
    grad.addColorStop(0.42, 'rgba(5,5,5,0.12)');
    grad.addColorStop(1, 'rgba(5,5,5,0.84)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.strokeStyle = isPink ? 'rgba(10,10,10,0.18)' : 'rgba(245,245,242,0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.46, w * 0.14 * i * 0.65, h * 0.14 * i * 0.55, (slotIndex % 3) * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = isPink ? '#0a0a0a' : '#f5f5f2';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.46, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Razor-thin screen border
  ctx.strokeStyle = loadedImg ? 'rgba(245,245,242,0.36)' : isPink ? 'rgba(10,10,10,0.32)' : 'rgba(245,245,242,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  // Top metadata row
  ctx.fillStyle = loadedImg ? '#f5f5f2' : muted;
  ctx.font = '500 17px "DM Mono", monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(`RB / ${project.index}`, 26, 22);
  ctx.textAlign = 'right';
  ctx.fillText(project.category.toUpperCase(), w - 26, 22);

  // Bottom title block
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = loadedImg ? '#f5f5f2' : fg;
  ctx.font = '600 30px "Manrope", sans-serif';
  const shortTitle = project.title.replace(/^Placeholder \d+ — /, '');
  ctx.fillText(shortTitle, 26, h - 52);

  ctx.fillStyle = loadedImg ? 'rgba(245,245,242,0.78)' : muted;
  ctx.font = '400 15px "DM Mono", monospace';
  ctx.fillText(
    project.heroVideoUrl ? `${project.industry} · Motion Reel` : project.isPlaceholder ? `${project.industry} · Temp Slot` : `${project.client} · ${project.year}`,
    26,
    h - 24
  );
}

interface PanelSlot {
  id: string;
  project: Project;
  angle: number;
  y: number;
  slotIndex: number;
}

interface LazyVideoEntry {
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  loaded: boolean;
  bound: boolean;
  failed: boolean;
  playPending: boolean;
  cleanup: () => void;
}

interface CylinderInnerProps {
  projects: Project[];
  scrollProgress: React.MutableRefObject<number>;
  dragYaw: React.MutableRefObject<number>;
  dragVel: React.MutableRefObject<number>;
  isDragging: React.MutableRefObject<boolean>;
  dragDist: React.MutableRefObject<number>;
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  hoveredIdRef: React.MutableRefObject<string | null>;
  onHoverProject: (project: Project | null) => void;
  onRequestSelect: (slug: string, panelAngle: number, panelY: number) => void;
  selectionZoomRef: React.MutableRefObject<{ active: boolean; progress: number; yaw: number; y: number; slug: string }>;
  isGalleryVisible: React.MutableRefObject<boolean>;
  galleryActive: boolean;
  reducedMotion: boolean;
  isPortrait: boolean;
}

function CylinderWorld({
  projects,
  scrollProgress,
  dragYaw,
  dragVel,
  isDragging,
  dragDist,
  pointer,
  hoveredIdRef,
  onHoverProject,
  onRequestSelect,
  selectionZoomRef,
  isGalleryVisible,
  galleryActive,
  reducedMotion,
  isPortrait,
}: CylinderInnerProps) {
  const ringRef = useRef<THREE.Group>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const panelRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const matRefs = useRef<Record<string, THREE.MeshBasicMaterial | null>>({});
  const lastVideoCheckRef = useRef(0);
  const activeFrontIdxRef = useRef(0);
  const { camera } = useThree();

  const cols = Math.max(projects.length, 1);
  const baseRadius = isPortrait ? 5.25 : 6.1;
  const panelHeight = isPortrait ? 2.55 : 3.05;
  const arcAngle = Math.min(((Math.PI * 2) / cols) * (isPortrait ? 0.74 : 0.78), 0.92);
  const panelAspect = (baseRadius * arcAngle) / panelHeight;

  const panelGeo = useMemo(
    () => createCurvedPanelGeometry(baseRadius, arcAngle, panelHeight),
    [baseRadius, arcAngle, panelHeight]
  );

  useEffect(() => {
    return () => panelGeo.dispose();
  }, [panelGeo]);

  // Single non-repeating 360-degree panoramic ring: exactly ONE panel per unique project
  const slots = useMemo<PanelSlot[]>(() => {
    return projects.map((project, idx) => {
      // Start index 0 directly in front of the -Z camera (CylinderGeometry theta=0 is +Z)
      const angle = Math.PI + (idx / cols) * Math.PI * 2;
      const y = (idx % 2 === 0 ? 1 : -1) * (isPortrait ? 0.12 : 0.16);
      return {
        id: `slot-${project.id}`,
        project,
        angle,
        y,
        slotIndex: idx,
      };
    });
  }, [projects, cols, isPortrait]);

  // Shared poster CanvasTextures immediately ready; VideoTextures lazily instantiated ONLY when facing viewer & in viewport
  const mediaPool = useMemo(() => {
    const posters = new Map<string, THREE.CanvasTexture>();
    const videos = new Map<string, LazyVideoEntry>();
    const projectUrlMap = new Map<string, string>();

    projects.forEach((project, idx) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 400;
      drawPosterCanvas(canvas, project, idx, null);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = isPortrait ? 1 : 4;
      posters.set(project.id, tex);

      if (project.heroVideoUrl && project.heroVideoUrl.trim().length > 0) {
        projectUrlMap.set(project.id, project.heroVideoUrl.trim());
      }

      if (project.heroImageUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
          drawPosterCanvas(canvas, project, idx, img);
          tex.needsUpdate = true;
        };
        img.src = project.heroImageUrl;
      }
    });

    return { posters, videos, projectUrlMap };
  }, [projects, isPortrait]);

  // Clean GPU & video element teardown
  useEffect(() => {
    return () => {
      mediaPool.posters.forEach((t) => t.dispose());
      mediaPool.videos.forEach((entry) => {
        entry.cleanup();
        entry.video.pause();
        entry.video.removeAttribute('src');
        entry.video.load();
        entry.texture.dispose();
      });
      mediaPool.videos.clear();
    };
  }, [mediaPool]);

  // Immediately pause/resume videos when gallery enters or leaves viewport
  useEffect(() => {
    if (!galleryActive) {
      mediaPool.videos.forEach((entry) => {
        if (!entry.video.paused) entry.video.pause();
      });
    } else {
      lastVideoCheckRef.current = 0;
    }
  }, [galleryActive, mediaPool]);

  // Bind initial poster texture directly onto mesh materials
  useEffect(() => {
    slots.forEach((slot) => {
      const mat = matRefs.current[slot.id];
      const tex = mediaPool.posters.get(slot.project.id);
      if (mat && tex && mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
    });
  }, [slots, mediaPool]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const m = reducedMotion ? 0 : 1;
    const galleryVisible = isGalleryVisible.current;

    // Crisp, short-decay drag inertia (snappy, never floaty or delayed)
    if (!isDragging.current) {
      dragYaw.current += dragVel.current * dt;
      dragVel.current *= Math.exp(-8.0 * dt);
      if (Math.abs(dragVel.current) < 0.001) dragVel.current = 0;
    }

    // Smooth scroll-to-rotation synchronization + gentle continuous panoramic drift
    const targetYaw = scrollProgress.current * Math.PI * 1.85 + dragYaw.current + (m ? t * 0.055 : 0);
    const grp = ringRef.current;
    let currentYaw = 0;
    if (grp) {
      grp.rotation.y = THREE.MathUtils.damp(grp.rotation.y, targetYaw, 9.0, dt);
      currentYaw = grp.rotation.y;
    }

    // Track which unique project faces the viewer so the bottom bar stays synced without render churn
    if (!hoveredIdRef.current && slots.length > 0) {
      let bestIdx = activeFrontIdxRef.current;
      let bestDot = -Infinity;
      for (let i = 0; i < slots.length; i++) {
        const worldAngle = slots[i].angle + currentYaw;
        // Camera looks toward -Z, so the panel nearest (0, 0, -R) minimizes cos(worldAngle)
        const dot = -Math.cos(worldAngle);
        if (dot > bestDot) {
          bestDot = dot;
          bestIdx = i;
        }
      }
      if (bestIdx !== activeFrontIdxRef.current) {
        activeFrontIdxRef.current = bestIdx;
        onHoverProject(slots[bestIdx].project);
      }
    }

    // Smooth interior camera parallax + click-to-open zoom toward exact selected panel
    const sel = selectionZoomRef.current;
    if (sel.active) {
      sel.progress = Math.min(1, sel.progress + dt * 3.8);
      const ease = 1 - Math.pow(1 - sel.progress, 3);
      const dirX = Math.sin(sel.yaw);
      const dirZ = Math.cos(sel.yaw);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, dirX * 2.1 * ease, 14, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, sel.y * 0.65 * ease, 14, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, dirZ * 2.1 * ease, 14, dt);
      camera.lookAt(dirX * baseRadius, sel.y, dirZ * baseRadius);
    } else {
      const targetZ = isPortrait ? 0.35 : 0.15;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.current.x * 0.4, 8.0, dt);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        -pointer.current.y * 0.24 + (scrollProgress.current - 0.5) * 0.22,
        8.0,
        dt
      );
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 8.0, dt);
      camera.lookAt(pointer.current.x * 0.85, -pointer.current.y * 0.38, -baseRadius);
    }

    // Subtle counter-rotation for orbital chrome rails
    if (ringsRef.current && m) {
      ringsRef.current.rotation.y -= dt * 0.06;
    }

    // Zero-GC hover pop-forward & prominence highlighting
    const currentHovered = hoveredIdRef.current;
    const anyHovered = currentHovered !== null;

    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const mesh = panelRefs.current[s.id];
      const mat = matRefs.current[s.id];
      if (!mesh) continue;

      const isHov = currentHovered === s.id;
      const targetScale = isHov ? 0.94 : 1.0;
      mesh.scale.x = THREE.MathUtils.damp(mesh.scale.x, targetScale, 12.0, dt);
      mesh.scale.y = THREE.MathUtils.damp(mesh.scale.y, isHov ? 1.055 : 1.0, 12.0, dt);
      mesh.scale.z = THREE.MathUtils.damp(mesh.scale.z, targetScale, 12.0, dt);

      if (mat) {
        const targetColor = isHov ? COLOR_WHITE : anyHovered ? COLOR_DIM : COLOR_IDLE;
        mat.color.lerp(targetColor, Math.min(1, dt * 12));
      }
    }

    // Smart priority video loader: only decode & play the front-facing panels so
    // the 360° archive loads near-instantly on mobile without decoder stalls or flickers.
    if (galleryVisible && t - lastVideoCheckRef.current > 0.16 && mediaPool.projectUrlMap.size > 0) {
      lastVideoCheckRef.current = t;
      const maxActive = isPortrait ? 3 : 5;

      const ranked = slots
        .map((s) => ({
          projectId: s.project.id,
          url: mediaPool.projectUrlMap.get(s.project.id) ?? '',
          facing: -Math.cos(s.angle + currentYaw),
        }))
        .filter((item) => item.url.length > 0)
        .sort((a, b) => b.facing - a.facing);

      const activeSet = new Set(ranked.slice(0, maxActive).map((r) => r.projectId));

      // Pause any off-angle video immediately to free hardware decoders on mobile
      mediaPool.videos.forEach((entry, projectId) => {
        if (!activeSet.has(projectId) && !entry.video.paused) {
          entry.video.pause();
        }
      });

      ranked.slice(0, maxActive).forEach(({ projectId, url }, rankIdx) => {
        let entry = mediaPool.videos.get(projectId);
        if (!entry) {
          const video = document.createElement('video');
          video.crossOrigin = 'anonymous';
          video.muted = true;
          video.defaultMuted = true;
          video.loop = true;
          video.playsInline = true;
          video.preload = rankIdx < 2 ? 'auto' : 'metadata';
          video.src = url;
          video.load();

          const texture = new THREE.VideoTexture(video);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.minFilter = THREE.LinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.anisotropy = isPortrait ? 1 : 4;
          texture.generateMipmaps = false;
          texture.wrapS = THREE.ClampToEdgeWrapping;
          texture.wrapT = THREE.ClampToEdgeWrapping;

          const applyCoverCrop = () => {
            if (video.videoWidth > 0 && video.videoHeight > 0) {
              const videoAspect = video.videoWidth / video.videoHeight;
              if (videoAspect > panelAspect) {
                const scaleX = panelAspect / videoAspect;
                texture.repeat.set(scaleX, 1);
                texture.offset.set((1 - scaleX) / 2, 0);
              } else {
                const scaleY = videoAspect / panelAspect;
                texture.repeat.set(1, scaleY);
                texture.offset.set(0, (1 - scaleY) / 2);
              }
              texture.needsUpdate = true;
            }
          };

          const attachTextureOnce = () => {
            const target = mediaPool.videos.get(projectId);
            if (!target || target.bound || target.failed) return;
            if (video.readyState < 2 || video.videoWidth <= 0) return;
            target.bound = true;
            target.loaded = true;
            applyCoverCrop();
            const slotId = `slot-${projectId}`;
            const mat = matRefs.current[slotId];
            if (mat && mat.map !== target.texture) {
              mat.map = target.texture;
              mat.needsUpdate = true;
            }
            video.removeEventListener('loadeddata', attachTextureOnce);
            video.removeEventListener('canplay', attachTextureOnce);
            video.removeEventListener('playing', attachTextureOnce);
            video.removeEventListener('timeupdate', attachTextureOnce);
          };

          const onError = () => {
            const target = mediaPool.videos.get(projectId);
            if (target) {
              target.failed = true;
              target.playPending = false;
            }
          };

          const cleanup = () => {
            video.removeEventListener('loadedmetadata', applyCoverCrop);
            video.removeEventListener('loadeddata', attachTextureOnce);
            video.removeEventListener('canplay', attachTextureOnce);
            video.removeEventListener('playing', attachTextureOnce);
            video.removeEventListener('timeupdate', attachTextureOnce);
            video.removeEventListener('error', onError);
          };

          entry = { video, texture, loaded: false, bound: false, failed: false, playPending: false, cleanup };
          mediaPool.videos.set(projectId, entry);

          video.addEventListener('loadedmetadata', applyCoverCrop);
          video.addEventListener('loadeddata', attachTextureOnce);
          video.addEventListener('canplay', attachTextureOnce);
          video.addEventListener('playing', attachTextureOnce);
          video.addEventListener('timeupdate', attachTextureOnce);
          video.addEventListener('error', onError);
        } else if (rankIdx < 2 && entry.video.preload !== 'auto') {
          entry.video.preload = 'auto';
        }

        if (entry.video.paused && !entry.failed && !entry.playPending) {
          entry.video.muted = true;
          entry.playPending = true;
          const currentEntry = entry;
          entry.video.play()
            .then(() => {
              currentEntry.playPending = false;
            })
            .catch(() => {
              currentEntry.playPending = false;
            });
        }
      });
    }
  });

  const railY = panelHeight * 0.5 + (isPortrait ? 0.52 : 0.62);

  return (
    <group>
      {/* Clean orbital chrome rails spaced well clear of the film panels */}
      <group ref={ringsRef}>
        <mesh position={[0, railY, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={0}>
          <torusGeometry args={[baseRadius + 0.36, 0.028, 12, isPortrait ? 64 : 96]} />
          <meshStandardMaterial color="#cfd4dc" metalness={0.96} roughness={0.14} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[0, -railY, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={0}>
          <torusGeometry args={[baseRadius + 0.36, 0.028, 12, isPortrait ? 64 : 96]} />
          <meshStandardMaterial color="#cfd4dc" metalness={0.96} roughness={0.14} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0.14, 0]} renderOrder={0}>
          <torusGeometry args={[baseRadius + 0.68, 0.013, 10, isPortrait ? 64 : 96]} />
          <meshStandardMaterial color="#828790" metalness={0.95} roughness={0.2} envMapIntensity={1.2} />
        </mesh>
      </group>

      {/* Single non-repeating 360° panoramic ring — 1 unique film per project */}
      <group ref={ringRef}>
        {slots.map((slot) => (
          <mesh
            key={slot.id}
            ref={(el) => {
              panelRefs.current[slot.id] = el;
            }}
            geometry={panelGeo}
            position={[0, slot.y, 0]}
            rotation={[0, slot.angle, 0]}
            renderOrder={1}
            onPointerOver={(e) => {
              e.stopPropagation();
              hoveredIdRef.current = slot.id;
              document.body.style.cursor = 'pointer';
              onHoverProject(slot.project);
            }}
            onPointerOut={() => {
              if (hoveredIdRef.current === slot.id) {
                hoveredIdRef.current = null;
                document.body.style.cursor = '';
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (dragDist.current < 10) {
                const currentRingYaw = ringRef.current?.rotation.y ?? 0;
                onRequestSelect(slot.project.slug, slot.angle + currentRingYaw, slot.y);
              }
            }}
          >
            <meshBasicMaterial
              ref={(el) => {
                matRefs.current[slot.id] = el;
              }}
              side={THREE.BackSide}
              color="#f4f4f2"
              toneMapped={false}
              depthWrite={true}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

interface PortfolioCylinder3DProps {
  projects: Project[];
  scrollProgress: React.MutableRefObject<number>;
  onSelectProject: (slug: string) => void;
  reducedMotion: boolean;
}

export default function PortfolioCylinder3D({
  projects,
  scrollProgress,
  onSelectProject,
  reducedMotion,
}: PortfolioCylinder3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const dragYaw = useRef(0);
  const dragVel = useRef(0);
  const isDragging = useRef(false);
  const dragDist = useRef(0);
  const lastX = useRef(0);
  const hoveredIdRef = useRef<string | null>(null);
  const isGalleryVisible = useRef(false);
  const selectTimerRef = useRef<number | null>(null);
  const selectionZoomRef = useRef({ active: false, progress: 0, yaw: 0, y: 0, slug: '' });

  const [galleryActive, setGalleryActive] = useState(false);
  const [focusedProject, setFocusedProject] = useState<Project>(projects[0]);
  const [contextLost, setContextLost] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    setFocusedProject((prev) => projects.find((p) => p.id === prev?.id) ?? projects[0]);
  }, [projects]);

  useEffect(() => {
    const check = () => setIsPortrait(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Track gallery viewport visibility so WebGL and HD video reels only run when nearby/visible
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        isGalleryVisible.current = visible;
        setGalleryActive(visible);
      },
      { rootMargin: '450px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (selectTimerRef.current) window.clearTimeout(selectTimerRef.current);
    };
  }, []);

  const handleHoverProject = useCallback((project: Project | null) => {
    if (!project) return;
    setFocusedProject((prev) => (prev?.id === project.id ? prev : project));
  }, []);

  const handleRequestSelect = useCallback(
    (slug: string, panelAngle: number, panelY: number) => {
      if (reducedMotion || selectionZoomRef.current.active) {
        onSelectProject(slug);
        return;
      }
      selectionZoomRef.current = { active: true, progress: 0, yaw: panelAngle, y: panelY, slug };
      selectTimerRef.current = window.setTimeout(() => {
        selectionZoomRef.current.active = false;
        selectionZoomRef.current.progress = 0;
        onSelectProject(slug);
      }, 240);
    },
    [onSelectProject, reducedMotion]
  );

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic/canceled pointer ids safely.
    }
    isDragging.current = true;
    dragDist.current = 0;
    lastX.current = e.clientX;
    dragVel.current = 0;
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointer.current.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    pointer.current.y = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    if (!isDragging.current) return;
    const dx = e.clientX - lastX.current;
    lastX.current = e.clientX;
    dragDist.current += Math.abs(dx);
    dragYaw.current += dx * 0.0068;
    dragVel.current = THREE.MathUtils.clamp(dx * 0.14, -3.2, 3.2);
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging.current) {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Pointer already released by browser.
      }
    }
    isDragging.current = false;
  }, []);

  const fallbackGrid = (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        padding: 24,
        height: '100%',
        alignContent: 'center',
      }}
    >
      {projects.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onSelectProject(p.slug)}
          style={{
            background: '#121215',
            border: '1px solid rgba(245,245,242,0.18)',
            color: '#f5f5f2',
            padding: 20,
            textAlign: 'left',
          }}
        >
          <div className="rb-mono" style={{ fontSize: 10, color: '#a4a49e', marginBottom: 8 }}>
            {p.index} · {p.category}
          </div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{p.title}</div>
        </button>
      ))}
    </div>
  );

  if (contextLost) return fallbackGrid;

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
      data-cursor="DRAG 360°"
      style={{
        position: 'relative',
        width: '100%',
        height: '100svh',
        minHeight: '100svh',
        background: '#050505',
        overflow: 'hidden',
        touchAction: 'pan-y',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      {/* Ultra-minimal top corner whisper */}
      <div
        style={{
          position: 'absolute',
          top: 'calc(env(safe-area-inset-top, 0px) + 78px)',
          left: 'var(--rb-pad-x)',
          right: 'var(--rb-pad-x)',
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          color: '#f5f5f2',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.16em', color: 'rgba(245,245,242,0.82)', textTransform: 'uppercase' }}>
          360° Archive · {String(projects.length).padStart(2, '0')} Unique Films
        </span>
        <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.5)', textTransform: 'uppercase' }}>
          Drag · Scroll · Tap
        </span>
      </div>

      <GalleryBoundary fallback={fallbackGrid}>
        <Canvas
          frameloop={galleryActive ? 'always' : 'demand'}
          camera={{ position: [0, 0, isPortrait ? 0.35 : 0.15], fov: isPortrait ? 72 : 64, near: 0.5, far: 40 }}
          dpr={isSoftwareGl ? 1 : [1, 1.5]}
          gl={{
            alpha: false,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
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
          <color attach="background" args={['#050505']} />
          <fog attach="fog" args={['#050505', 10, 22]} />
          <ambientLight intensity={0.2} />
          <directionalLight position={[4, 6, 4]} intensity={1.5} color="#f4f4f2" />

          <CylinderWorld
            projects={projects}
            scrollProgress={scrollProgress}
            dragYaw={dragYaw}
            dragVel={dragVel}
            isDragging={isDragging}
            dragDist={dragDist}
            pointer={pointer}
            hoveredIdRef={hoveredIdRef}
            onHoverProject={handleHoverProject}
            onRequestSelect={handleRequestSelect}
            selectionZoomRef={selectionZoomRef}
            isGalleryVisible={isGalleryVisible}
            galleryActive={galleryActive}
            reducedMotion={reducedMotion}
            isPortrait={isPortrait}
          />

          <ChromeStudioEnv resolution={128} variant="obsidian" />
        </Canvas>
      </GalleryBoundary>

      {/* Minimal floating focused-project bar */}
      {focusedProject && (
        <div
          style={{
            position: 'absolute',
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 22px)',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 12,
            width: 'min(560px, calc(100% - 28px))',
            background: 'rgba(9,9,9,0.88)',
            border: '1px solid rgba(216,216,216,0.2)',
            borderRadius: 999,
            padding: '10px 12px 10px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            color: '#f4f4f2',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div className="rb-mono" style={{ fontSize: 9, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.58)', textTransform: 'uppercase' }}>
              {focusedProject.index} · {focusedProject.category}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {focusedProject.title.replace(/^Placeholder \d+ — /, '')}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectProject(focusedProject.slug);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              borderRadius: 999,
              border: '1px solid #f5f5f2',
              background: '#f5f5f2',
              color: '#080808',
              fontSize: 11.5,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              flexShrink: 0,
              cursor: 'pointer',
            }}
          >
            Open film <ArrowUpRight size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
