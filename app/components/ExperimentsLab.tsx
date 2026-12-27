'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import * as THREE from 'three';
import ChromeStudioEnv from './ChromeStudioEnv';

type ExperimentId = 'wave' | 'torus' | 'shell';

const EXPERIMENTS: { id: ExperimentId; index: string; title: string; subtitle: string }[] = [
  { id: 'wave', index: '01', title: 'Kinetic Wave Field', subtitle: 'Instanced architectural array reacting to harmonic frequency' },
  { id: 'torus', index: '02', title: 'Chrome Torus Matrix', subtitle: 'Counter-rotating precision rings under studio softbox lighting' },
  { id: 'shell', index: '03', title: 'Harmonic Particle Shell', subtitle: 'Fibonacci lattice geometry displaced by spherical harmonics' },
];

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

class LabErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful fallback.
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full grid place-items-center text-center px-6" style={{ color: '#9e9e99', fontSize: 13 }}>
          Interactive WebGL view is unavailable on this device. Switch experiments below to inspect metadata.
        </div>
      );
    }
    return this.props.children;
  }
}

function WaveField({ intensity, wireframe, playing }: { intensity: number; wireframe: boolean; playing: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const timeRef = useRef(0);
  const side = 16;
  const count = side * side;

  useFrame((_s, delta) => {
    if (!meshRef.current) return;
    if (playing) timeRef.current += Math.min(delta, 0.05) * (0.6 + intensity * 1.1);
    const t = timeRef.current;
    let i = 0;
    for (let x = 0; x < side; x++) {
      for (let z = 0; z < side; z++) {
        const px = (x - side / 2 + 0.5) * 0.34;
        const pz = (z - side / 2 + 0.5) * 0.34;
        const dist = Math.sqrt(px * px + pz * pz);
        const h = Math.max(0.18, 0.95 + Math.sin(dist * (2.2 + intensity * 1.2) - t * 2.1) * (0.52 + intensity * 0.38));
        _dummy.position.set(px, h * 0.5 - 0.55, pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.24, h, 0.24);
        _dummy.updateMatrix();
        meshRef.current.setMatrixAt(i++, _dummy.matrix);
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  useEffect(() => {
    meshRef.current?.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshPhysicalMaterial
        color="#d4d7dc"
        metalness={0.92}
        roughness={0.18}
        wireframe={wireframe}
        clearcoat={0.5}
      />
    </instancedMesh>
  );
}

function TorusMatrix({ intensity, wireframe, playing }: { intensity: number; wireframe: boolean; playing: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Mesh[]>([]);
  const timeRef = useRef(0);

  useFrame((_s, delta) => {
    const dt = Math.min(delta, 0.05);
    if (playing) timeRef.current += dt * (0.5 + intensity);
    const t = timeRef.current;
    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.25;
      groupRef.current.rotation.x = Math.sin(t * 0.4) * 0.3;
    }
    rings.current.forEach((m, idx) => {
      if (!m) return;
      m.rotation.x = t * (0.45 + idx * 0.14) * (idx % 2 === 0 ? 1 : -1);
      m.rotation.z = t * (0.28 + idx * 0.08);
    });
  });

  return (
    <group ref={groupRef}>
      {[0.75, 1.15, 1.55, 1.95, 2.35].map((radius, idx) => (
        <mesh
          key={radius}
          ref={(el) => {
            if (el) rings.current[idx] = el;
          }}
        >
          <torusGeometry args={[radius, idx % 2 === 0 ? 0.08 : 0.04, 24, 128]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#e3e5e8' : '#2a2b2f'}
            metalness={idx % 2 === 0 ? 0.96 : 0.78}
            roughness={idx % 2 === 0 ? 0.14 : 0.46}
            wireframe={wireframe}
          />
        </mesh>
      ))}
    </group>
  );
}

function ParticleShell({ intensity, wireframe, playing }: { intensity: number; wireframe: boolean; playing: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const timeRef = useRef(0);
  const count = 320;

  const baseDirs = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      out.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
    }
    return out;
  }, []);

  useFrame((_s, delta) => {
    if (!meshRef.current) return;
    if (playing) timeRef.current += Math.min(delta, 0.05) * (0.6 + intensity);
    const t = timeRef.current;
    meshRef.current.rotation.y = t * 0.22;
    for (let i = 0; i < count; i++) {
      const d = baseDirs[i];
      const ripple = Math.sin(d.y * 5 + t * 2) * Math.cos(d.x * 4 - t * 1.4);
      const radius = 1.9 + ripple * (0.25 + intensity * 0.35);
      _dummy.position.set(d.x * radius, d.y * radius, d.z * radius);
      _dummy.lookAt(0, 0, 0);
      _dummy.scale.setScalar(0.055 + Math.abs(ripple) * 0.045);
      _dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, _dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  useEffect(() => {
    meshRef.current?.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#e0e2e6" metalness={0.95} roughness={0.16} wireframe={wireframe} />
    </instancedMesh>
  );
}

export default function ExperimentsLab({ reducedMotion }: { reducedMotion: boolean }) {
  const [active, setActive] = useState<ExperimentId>('wave');
  const [intensity, setIntensity] = useState(0.55);
  const [wireframe, setWireframe] = useState(false);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [dockOpen, setDockOpen] = useState(true);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const current = EXPERIMENTS.find((e) => e.id === active) ?? EXPERIMENTS[0];

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'clamp(480px, 68vh, 720px)',
        background: '#080808',
        border: '1px solid rgba(245,245,242,0.14)',
        overflow: 'hidden',
      }}
    >
      {/* Top-left minimal label */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 24,
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <p className="rb-mono" style={{ fontSize: 11, color: '#9e9e99', margin: 0, letterSpacing: '0.08em' }}>
          Study {current.index} · Prototype
        </p>
        <h3 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.03em', margin: '6px 0 4px', color: '#f5f5f2' }}>
          {current.title}
        </h3>
        <p style={{ fontSize: 13, color: '#9e9e99', margin: 0, maxWidth: 340 }}>
          {current.subtitle}
        </p>
      </div>

      {/* Drag hint top-right */}
      <div
        className="rb-mono"
        style={{
          position: 'absolute',
          top: 24,
          right: 24,
          zIndex: 10,
          fontSize: 11,
          color: '#7c7c77',
          pointerEvents: 'none',
        }}
      >
        Drag to orbit
      </div>

      {/* Full unobstructed 3D Canvas */}
      <LabErrorBoundary>
        <Canvas
          camera={{ position: [4.8, 3.6, 5.2], fov: 36 }}
          dpr={isSoftwareGl ? 1 : [1, 1.6]}
          gl={{ antialias: !isSoftwareGl, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        >
          <ambientLight intensity={0.25} />
          <hemisphereLight args={['#f0f2f5', '#151517', 0.8]} />
          <directionalLight position={[6, 8, 6]} intensity={2.8} color="#ffffff" />
          <directionalLight position={[-5, 2, -4]} intensity={1.4} color="#c5ccd6" />

          {active === 'wave' && <WaveField intensity={intensity} wireframe={wireframe} playing={playing} />}
          {active === 'torus' && <TorusMatrix intensity={intensity} wireframe={wireframe} playing={playing} />}
          {active === 'shell' && <ParticleShell intensity={intensity} wireframe={wireframe} playing={playing} />}

          <ChromeStudioEnv resolution={192} />

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableDamping={!isSoftwareGl}
            dampingFactor={0.05}
            autoRotate={false}
          />
        </Canvas>
      </LabErrorBoundary>

      {/* Collapsible bottom dock — zero backdrop-filter over WebGL */}
      <div
        style={{
          position: 'absolute',
          bottom: 18,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 12,
          width: 'min(860px, calc(100% - 28px))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 14px',
            borderRadius: 999,
            border: '1px solid rgba(245,245,242,0.2)',
            background: 'rgba(12,12,12,0.92)',
            color: '#e5e5e0',
            fontSize: 11,
            fontFamily: 'var(--rb-mono)',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
          }}
        >
          {dockOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          {dockOpen ? 'Hide controls' : 'Show controls'}
        </button>

        {dockOpen && (
          <div
            style={{
              width: '100%',
              background: 'rgba(12,12,12,0.94)',
              border: '1px solid rgba(245,245,242,0.18)',
              padding: '12px 16px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            {/* Experiment switcher tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {EXPERIMENTS.map((exp) => {
                const isActive = exp.id === active;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setActive(exp.id)}
                    style={{
                      padding: '8px 12px',
                      border: `1px solid ${isActive ? '#f5f5f2' : 'rgba(245,245,242,0.16)'}`,
                      background: isActive ? '#f5f5f2' : 'transparent',
                      color: isActive ? '#060606' : '#c8c8c3',
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    {exp.index} · {exp.title}
                  </button>
                );
              })}
            </div>

            {/* Parameters */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#c8c8c3', whiteSpace: 'nowrap' }}>
                <span className="rb-mono" style={{ fontSize: 11 }}>Frequency</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={intensity}
                  onChange={(e) => setIntensity(parseFloat(e.target.value))}
                  style={{ width: 88, accentColor: '#f5f5f2' }}
                  aria-label="Motion frequency"
                />
              </label>

              <button
                type="button"
                onClick={() => setWireframe((w) => !w)}
                style={{
                  padding: '7px 12px',
                  border: `1px solid ${wireframe ? '#f5f5f2' : 'rgba(245,245,242,0.22)'}`,
                  background: wireframe ? 'rgba(245,245,242,0.14)' : 'transparent',
                  color: '#f5f5f2',
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                }}
              >
                {wireframe ? 'Wireframe' : 'Chrome'}
              </button>

              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause experiment' : 'Play experiment'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 12px',
                  border: '1px solid rgba(245,245,242,0.22)',
                  background: 'transparent',
                  color: '#f5f5f2',
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                }}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
                {playing ? 'Pause' : 'Play'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
