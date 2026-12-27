'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import ChromeStudioEnv from './ChromeStudioEnv';
import { useInViewport } from './useInViewport';
import {
  CHROME_PALETTE,
  createBrushedChromeRoughnessMap,
  createChromeGlyphGeometry,
  detectSoftwareGl,
} from './chromeGlyphs';

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful sculptural fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface RigProps {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgress: React.MutableRefObject<number>;
  reducedMotion: boolean;
  isPortrait: boolean;
}

/**
 * Pure sculptural typography installation: four individually precision-engineered
 * mirror-polished obsidian-chrome letters R · A · R · E floating in a jet-black
 * automotive light studio. Controlled bevels, dark graphite reflections, and
 * a slow travelling platinum light sweep across the faces.
 */
function PureChromeRareRig({ pointer, scrollProgress, reducedMotion, isPortrait }: RigProps) {
  const { size, gl } = useThree();
  const clusterRef = useRef<THREE.Group>(null);
  const glyphsRef = useRef<(THREE.Mesh | null)[]>([]);
  const sweepKeyRef = useRef<THREE.DirectionalLight>(null);
  const sweepRimRef = useRef<THREE.DirectionalLight>(null);
  const accentStripRef = useRef<THREE.PointLight>(null);

  const geos = useMemo(() => {
    const opts: THREE.ExtrudeGeometryOptions = {
      depth: isPortrait ? 0.62 : 0.78,
      curveSegments: isPortrait ? 24 : 36,
      bevelEnabled: true,
      bevelSegments: isPortrait ? 8 : 14,
      steps: 1,
      bevelSize: 0.056,
      bevelThickness: 0.105,
    };
    return {
      R1: createChromeGlyphGeometry('R', opts),
      A: createChromeGlyphGeometry('A', opts),
      R2: createChromeGlyphGeometry('R', opts),
      E: createChromeGlyphGeometry('E', opts),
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
      geos.R1.dispose();
      geos.A.dispose();
      geos.R2.dispose();
      geos.E.dispose();
      brushedMap?.dispose();
    };
  }, [geos, brushedMap]);

  // Tightly aligned single-line RARE resting baseline + restrained entry & exit vectors
  const letters = useMemo(
    () =>
      isPortrait
        ? [
            {
              key: 'R1',
              geo: geos.R1,
              x: -1.36,
              y: 0,
              z: 0,
              rx: 0,
              ry: 0.055,
              rz: 0,
              s: 0.66,
              phase: 0.0,
              entryX: -2.8,
              entryY: 0.65,
              entryZ: 1.1,
              entryRotY: -0.45,
              exitX: -7.5,
              exitY: 2.6,
              exitZ: 2.8,
              exitRotY: -0.75,
            },
            {
              key: 'A',
              geo: geos.A,
              x: -0.45,
              y: 0,
              z: 0,
              rx: 0,
              ry: -0.025,
              rz: 0,
              s: 0.66,
              phase: 1.5,
              entryX: -1.2,
              entryY: -1.2,
              entryZ: -1.2,
              entryRotY: 0.35,
              exitX: -3.6,
              exitY: -6.2,
              exitZ: 3.4,
              exitRotY: 0.62,
            },
            {
              key: 'R2',
              geo: geos.R2,
              x: 0.48,
              y: 0,
              z: 0,
              rx: 0,
              ry: 0.025,
              rz: 0,
              s: 0.66,
              phase: 3.1,
              entryX: 1.25,
              entryY: 1.3,
              entryZ: -1.1,
              entryRotY: -0.34,
              exitX: 3.8,
              exitY: 6.4,
              exitZ: -2.6,
              exitRotY: -0.68,
            },
            {
              key: 'E',
              geo: geos.E,
              x: 1.34,
              y: 0,
              z: 0,
              rx: 0,
              ry: -0.055,
              rz: 0,
              s: 0.66,
              phase: 4.7,
              entryX: 2.8,
              entryY: -0.7,
              entryZ: 1.0,
              entryRotY: 0.46,
              exitX: 7.6,
              exitY: -2.8,
              exitZ: 2.6,
              exitRotY: 0.78,
            },
          ]
        : [
            {
              key: 'R1',
              geo: geos.R1,
              x: -2.06,
              y: 0,
              z: 0,
              rx: 0,
              ry: 0.06,
              rz: 0,
              s: 1.18,
              phase: 0.0,
              entryX: -4.6,
              entryY: 0.85,
              entryZ: 1.4,
              entryRotY: -0.42,
              exitX: -11.5,
              exitY: 3.6,
              exitZ: 3.4,
              exitRotY: -0.82,
            },
            {
              key: 'A',
              geo: geos.A,
              x: -0.68,
              y: 0,
              z: 0,
              rx: 0,
              ry: -0.025,
              rz: 0,
              s: 1.18,
              phase: 1.5,
              entryX: -1.85,
              entryY: -1.85,
              entryZ: -1.6,
              entryRotY: 0.34,
              exitX: -4.8,
              exitY: -8.6,
              exitZ: 4.2,
              exitRotY: 0.65,
            },
            {
              key: 'R2',
              geo: geos.R2,
              x: 0.72,
              y: 0,
              z: 0,
              rx: 0,
              ry: 0.025,
              rz: 0,
              s: 1.18,
              phase: 3.1,
              entryX: 1.95,
              entryY: 1.9,
              entryZ: -1.5,
              entryRotY: -0.35,
              exitX: 5.0,
              exitY: 8.8,
              exitZ: -3.2,
              exitRotY: -0.7,
            },
            {
              key: 'E',
              geo: geos.E,
              x: 2.04,
              y: 0,
              z: 0,
              rx: 0,
              ry: -0.06,
              rz: 0,
              s: 1.18,
              phase: 4.7,
              entryX: 4.6,
              entryY: -0.9,
              entryZ: 1.4,
              entryRotY: 0.44,
              exitX: 11.8,
              exitY: -3.8,
              exitZ: 3.2,
              exitRotY: 0.85,
            },
          ],
    [geos, isPortrait]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const sp = scrollProgress.current;
    const m = reducedMotion ? 0 : 1;

    // Restrained studio light-bank sweep across the four polished metal objects
    if (sweepKeyRef.current && m) {
      sweepKeyRef.current.position.set(
        Math.sin(t * 0.28) * 8.4,
        4.8 + Math.cos(t * 0.19) * 2.2,
        6.2 + Math.cos(t * 0.28) * 1.8
      );
    }
    if (sweepRimRef.current && m) {
      sweepRimRef.current.position.set(
        Math.cos(t * 0.21) * -8.5,
        2.4 + Math.sin(t * 0.29) * 2.4,
        -7.2
      );
    }
    if (accentStripRef.current && m) {
      // Slow sweeping soft reflection gliding smoothly from R -> A -> R -> E
      const sweepCycle = ((t * 0.16) % 1) * 2 - 1; // -1..1
      accentStripRef.current.position.set(sweepCycle * 5.6, 0.65, 3.15);
      const env = Math.sin(Math.min(1, Math.max(0, (t * 0.16) % 1)) * Math.PI);
      accentStripRef.current.intensity = 1.6 + env * 5.8;
    }

    // Subtle camera framing — keeps RARE crisp and anchored, gently responding to pointer & scroll
    const aspect = Math.max(0.38, size.width / Math.max(1, size.height));
    const portraitDist = THREE.MathUtils.clamp(
      (1.88 / 0.84) / (Math.tan(THREE.MathUtils.degToRad(20)) * aspect),
      9.4,
      17.2
    );
    const baseDist = isPortrait ? portraitDist : 8.2;
    const camDist = baseDist + sp * (isPortrait ? 1.2 : 0.8);
    const targetCamX = pointer.current.x * (isPortrait ? 0.28 : 0.48);
    const targetCamY = -pointer.current.y * (isPortrait ? 0.2 : 0.3);
    const targetCamZ = camDist;

    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetCamX, 4.6, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetCamY, 4.6, dt);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, targetCamZ, 4.6, dt);
    state.camera.lookAt(pointer.current.x * 0.08, 0, 0);

    if (clusterRef.current) {
      clusterRef.current.rotation.y = THREE.MathUtils.damp(
        clusterRef.current.rotation.y,
        pointer.current.x * 0.09,
        4.2,
        dt
      );
      clusterRef.current.rotation.x = THREE.MathUtils.damp(
        clusterRef.current.rotation.x,
        pointer.current.y * 0.045,
        4.2,
        dt
      );
    }

    // 1) Controlled opening convergence into locked RARE over ~1.15s
    const assembleRaw = reducedMotion ? 1 : Math.min(1, t / 1.15);
    const assembleOffset = Math.pow(1 - assembleRaw, 3);

    // 2) Smooth scroll scatter — locked responsively to scroll down & up at 60fps
    const exitEase = Math.pow(Math.min(1, Math.max(0, sp * 1.28)), 1.28);

    // Whisper-subtle poise breath once settled so typography stays sculptural and stable
    const settledBreathY = Math.sin(t * 0.48) * (isPortrait ? 0.022 : 0.032) * m * (1 - exitEase);
    const posDamp = sp > 0.01 ? 10.5 : 7.0;
    const rotDamp = sp > 0.01 ? 9.0 : 6.2;

    for (let i = 0; i < letters.length; i++) {
      const L = letters[i];
      const mesh = glyphsRef.current[i];
      if (!mesh) continue;

      const microY = Math.sin(t * 0.42 + L.phase) * 0.01 * m * (1 - exitEase);
      const microRotY = Math.sin(t * 0.34 + L.phase) * 0.018 * m * (1 - exitEase);

      const tx = L.x + L.entryX * assembleOffset + L.exitX * exitEase;
      const ty = L.y + settledBreathY + microY + L.entryY * assembleOffset + L.exitY * exitEase;
      const tz = L.z + L.entryZ * assembleOffset + L.exitZ * exitEase;

      const trx = L.rx + exitEase * (i % 2 === 0 ? 0.36 : -0.32);
      const tryRot = L.ry + microRotY + L.entryRotY * assembleOffset + L.exitRotY * exitEase;
      const trz = L.rz + exitEase * (i % 2 === 0 ? -0.18 : 0.16);

      mesh.position.x = THREE.MathUtils.damp(mesh.position.x, tx, posDamp, dt);
      mesh.position.y = THREE.MathUtils.damp(mesh.position.y, ty, posDamp, dt);
      mesh.position.z = THREE.MathUtils.damp(mesh.position.z, tz, posDamp, dt);
      mesh.rotation.x = THREE.MathUtils.damp(mesh.rotation.x, trx, rotDamp, dt);
      mesh.rotation.y = THREE.MathUtils.damp(mesh.rotation.y, tryRot, rotDamp, dt);
      mesh.rotation.z = THREE.MathUtils.damp(mesh.rotation.z, trz, rotDamp, dt);
    }
  });

  return (
    <>
      <directionalLight ref={sweepKeyRef} position={[5.5, 6.2, 6.8]} intensity={2.1} color="#f4f4f2" />
      <directionalLight ref={sweepRimRef} position={[-8, 3, -7]} intensity={2.35} color="#d8dde6" />
      <directionalLight position={[0, -5.5, 4.2]} intensity={0.48} color="#8a909a" />
      <pointLight
        ref={accentStripRef}
        position={[-4.5, 0.65, 3.15]}
        intensity={4.2}
        distance={7.5}
        decay={2}
        color="#f4f4f2"
      />

      <group ref={clusterRef}>
        {letters.map((L, idx) => (
          <mesh
            key={L.key}
            ref={(el) => {
              glyphsRef.current[idx] = el;
            }}
            geometry={L.geo}
            position={
              reducedMotion
                ? [L.x, L.y, L.z]
                : [L.x + L.entryX, L.y + L.entryY, L.z + L.entryZ]
            }
            rotation={reducedMotion ? [L.rx, L.ry, L.rz] : [L.rx, L.ry + L.entryRotY, L.rz]}
            scale={L.s}
          >
            <meshPhysicalMaterial
              color={CHROME_PALETTE.mirror}
              metalness={1.0}
              roughness={brushedMap ? 0.14 : 0.055}
              roughnessMap={brushedMap ?? undefined}
              bumpMap={brushedMap ?? undefined}
              bumpScale={0.0025}
              clearcoat={1.0}
              clearcoatRoughness={0.035}
              reflectivity={1.0}
              envMapIntensity={1.58}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

function OpeningFallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background: '#050505',
        userSelect: 'none',
      }}
    >
      <span
        style={{
          fontSize: 'clamp(4.5rem, 22vw, 18rem)',
          fontWeight: 600,
          letterSpacing: '-0.06em',
          lineHeight: 0.9,
          background:
            'linear-gradient(168deg, #f4f4f2 0%, #9b9fa6 22%, #1d1f23 48%, #5e636b 68%, #d8d8d8 88%, #151515 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        RARE
      </span>
    </div>
  );
}

interface Opening3DSceneProps {
  scrollProgress: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

export default function Opening3DScene({ scrollProgress, reducedMotion }: Opening3DSceneProps) {
  const { ref: wrapRef, inView } = useInViewport<HTMLDivElement>('600px 0px', true);
  const pointer = useRef({ x: 0, y: 0 });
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
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointer.current.y = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointercancel', onLeave, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointercancel', onLeave);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (contextLost) return <OpeningFallback />;

  return (
    <div ref={wrapRef} style={{ width: '100%', height: '100%' }}>
      <SceneBoundary fallback={<OpeningFallback />}>
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          camera={{ position: [0, 0, isPortrait ? 13.8 : 8.2], fov: isPortrait ? 40 : 38 }}
          dpr={isSoftwareGl || isPortrait ? 1 : [1, 1.75]}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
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
          <fog attach="fog" args={['#050505', isPortrait ? 20 : 12, isPortrait ? 38 : 26]} />

          <PureChromeRareRig
            pointer={pointer}
            scrollProgress={scrollProgress}
            reducedMotion={reducedMotion}
            isPortrait={isPortrait}
          />

          <ChromeStudioEnv resolution={isPortrait ? 128 : 256} variant="obsidian" />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
