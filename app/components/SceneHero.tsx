'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { STUDIO_TEXTURES } from '../data/studio';
import ChromeStudioEnv from './ChromeStudioEnv';

const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful sculptural texture fallback.
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface UniverseProps {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgress: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

function ChromeUniverseRig({ pointer, scrollProgress, reducedMotion }: UniverseProps) {
  const rootRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const satGroupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const pinsRef = useRef<THREE.InstancedMesh>(null);
  const haloRef = useRef<THREE.LineSegments>(null);

  const pinCount = 24;

  const haloGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(2.55, 1);
    const e = new THREE.EdgesGeometry(g, 1);
    g.dispose();
    return e;
  }, []);

  useEffect(() => {
    return () => haloGeo.dispose();
  }, [haloGeo]);

  useEffect(() => {
    if (!pinsRef.current) return;
    for (let i = 0; i < pinCount; i++) {
      const a = (i / pinCount) * Math.PI * 2;
      const r = 1.98;
      _dummy.position.set(Math.cos(a) * r, Math.sin(a) * 0.16, Math.sin(a) * r);
      _dummy.lookAt(0, 0, 0);
      _dummy.scale.set(0.032, 0.032, 0.16);
      _dummy.updateMatrix();
      pinsRef.current.setMatrixAt(i, _dummy.matrix);
    }
    pinsRef.current.instanceMatrix.needsUpdate = true;
    pinsRef.current.computeBoundingSphere();
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const sp = scrollProgress.current;
    const m = reducedMotion ? 0 : 1;

    if (rootRef.current) {
      const tx = -pointer.current.y * 0.24 + (sp - 0.5) * 0.35;
      const ty = pointer.current.x * 0.42 + sp * Math.PI * 0.9;
      rootRef.current.rotation.x = THREE.MathUtils.damp(rootRef.current.rotation.x, tx, 3.4, dt);
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, ty, 3.4, dt);
      rootRef.current.position.y = THREE.MathUtils.damp(rootRef.current.position.y, 0.18 + Math.sin(t * 0.65) * 0.08 * m, 3.5, dt);
    }

    if (ring1Ref.current) {
      if (m) ring1Ref.current.rotation.z += dt * 0.22;
      ring1Ref.current.scale.setScalar(THREE.MathUtils.damp(ring1Ref.current.scale.x, 1 + sp * 0.18, 4, dt));
    }

    if (ring2Ref.current) {
      if (m) {
        ring2Ref.current.rotation.x += dt * 0.18;
        ring2Ref.current.rotation.y -= dt * 0.14;
      }
      ring2Ref.current.scale.setScalar(THREE.MathUtils.damp(ring2Ref.current.scale.x, 1 + sp * 0.26, 4, dt));
    }

    if (ring3Ref.current) {
      if (m) ring3Ref.current.rotation.y += dt * 0.2;
      ring3Ref.current.scale.setScalar(THREE.MathUtils.damp(ring3Ref.current.scale.x, 1 + sp * 0.12, 4, dt));
    }

    if (satGroupRef.current && m) {
      satGroupRef.current.rotation.y -= dt * 0.28;
      satGroupRef.current.rotation.z = Math.sin(t * 0.35) * 0.18;
    }

    if (coreRef.current && m) {
      coreRef.current.rotation.y += dt * 0.12;
    }

    if (haloRef.current && m) {
      haloRef.current.rotation.y -= dt * 0.05;
    }
  });

  return (
    <group ref={rootRef} position={[0, 0.18, 0]}>
      {/* 1. Primary mirror-chrome core sphere */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.72, 64, 64]} />
        <meshPhysicalMaterial color="#eef0f3" metalness={0.98} roughness={0.08} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>

      {/* 2. Brushed titanium equatorial collar */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.92, 0.045, 24, 96]} />
        <meshStandardMaterial color="#1f2023" metalness={0.82} roughness={0.44} />
      </mesh>

      {/* 3. Sculptural thick polished chrome ring A */}
      <mesh ref={ring1Ref} rotation={[0.42, 0.18, 0]}>
        <torusGeometry args={[1.55, 0.14, 36, 128]} />
        <meshPhysicalMaterial color="#e5e8ec" metalness={0.98} roughness={0.11} clearcoat={0.8} clearcoatRoughness={0.1} />
      </mesh>

      {/* 4. Satin brushed steel intersecting ring B */}
      <mesh ref={ring2Ref} rotation={[-0.78, 0.92, 0.35]}>
        <torusGeometry args={[1.92, 0.075, 28, 128]} />
        <meshStandardMaterial color="#b4b8bf" metalness={0.92} roughness={0.36} />
      </mesh>

      {/* 5. Outer fine graphite precision ring C */}
      <mesh ref={ring3Ref} rotation={[1.18, -0.35, 0.55]}>
        <torusGeometry args={[2.28, 0.022, 16, 128]} />
        <meshStandardMaterial color="#18181a" metalness={0.86} roughness={0.42} />
      </mesh>

      {/* 6. Instanced machined radial ticks */}
      <instancedMesh ref={pinsRef} args={[undefined, undefined, pinCount]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#252629" metalness={0.85} roughness={0.4} />
      </instancedMesh>

      {/* 7. Orbiting satellite spheres (chrome + subtle matte blush-pink accent!) */}
      <group ref={satGroupRef}>
        <mesh position={[1.95, 0.72, 0.4]}>
          <sphereGeometry args={[0.24, 48, 48]} />
          <meshPhysicalMaterial color="#f0f2f5" metalness={0.98} roughness={0.07} />
        </mesh>
        <mesh position={[-1.78, -0.45, 0.85]}>
          <sphereGeometry args={[0.17, 48, 48]} />
          <meshStandardMaterial color="#f39db7" metalness={0.12} roughness={0.42} />
        </mesh>
        <mesh position={[0.4, -1.55, -1.1]}>
          <sphereGeometry args={[0.13, 36, 36]} />
          <meshStandardMaterial color="#232427" metalness={0.84} roughness={0.38} />
        </mesh>
      </group>

      {/* 8. Fine architectural wireframe geodesic envelope */}
      <lineSegments ref={haloRef} geometry={haloGeo}>
        <lineBasicMaterial color="#0a0a0a" transparent opacity={0.12} />
      </lineSegments>
    </group>
  );
}

function TextureFallback() {
  return (
    <img
      src={STUDIO_TEXTURES.chromeRings}
      alt="Interlocking liquid chrome sculptural rings"
      referrerPolicy="no-referrer"
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
    />
  );
}

interface SceneHeroProps {
  scrollProgress: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

export default function SceneHero({ scrollProgress, reducedMotion }: SceneHeroProps) {
  const pointer = useRef({ x: 0, y: 0 });
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer.current.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointer.current.y = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  if (contextLost) return <TextureFallback />;

  return (
    <SceneBoundary fallback={<TextureFallback />}>
      <Canvas
        camera={{ position: [0, 0.35, 6.8], fov: 36 }}
        dpr={isSoftwareGl ? 1 : [1, 1.8]}
        gl={{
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
        <color attach="background" args={['#ecece7']} />
        <fog attach="fog" args={['#ecece7', 9, 18]} />

        <ambientLight intensity={0.4} />
        <hemisphereLight args={['#ffffff', '#b8b8b2', 1.1]} />
        <directionalLight position={[6, 8, 6]} intensity={2.4} color="#fffcf7" />
        <directionalLight position={[-6, 2, 4]} intensity={1.1} color="#dce2ea" />

        <ChromeUniverseRig pointer={pointer} scrollProgress={scrollProgress} reducedMotion={reducedMotion} />

        {!isSoftwareGl && (
          <ContactShadows position={[0, -2.35, 0]} opacity={0.32} scale={11} blur={2.4} far={5} color="#18181a" />
        )}

        <ChromeStudioEnv resolution={256} />
      </Canvas>
    </SceneBoundary>
  );
}
