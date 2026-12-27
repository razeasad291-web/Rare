'use client';

import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ChromeStudioEnv from './ChromeStudioEnv';
import {
  CHROME_PALETTE,
  createBrushedChromeRoughnessMap,
  createChromeGlyphGeometry,
  detectSoftwareGl,
} from './chromeGlyphs';
import type { DisciplineSculptureType, StudioDiscipline } from '../data/infiniteStudio';

interface InfiniteStudio3DProps {
  disciplines: StudioDiscipline[];
  reducedMotion?: boolean;
}

class GlassErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/* Optical glass rounded-rect ExtrudeGeometry                                 */
/* -------------------------------------------------------------------------- */
function createBeveledGlassGeometry(w: number, h: number, depth: number, radius = 0.08) {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw * 0.25, hh * 0.25);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.044,
    bevelSize: 0.032,
    bevelSegments: 5,
    curveSegments: 12,
    steps: 1,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* Custom GLSL Light-Through-Glass Optical Beam + Caustic Shader              */
/* -------------------------------------------------------------------------- */
const GLASS_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLASS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform float uActive;
  uniform vec2 uPointer;
  uniform float uSeed;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    vec2 p = uv - 0.5;

    // Subtle drifting internal optical smoke depth
    float smoke1 = sin(uv.x * 5.2 + uTime * 0.24 + uSeed * 4.0) * cos(uv.y * 4.4 - uTime * 0.19);
    float smoke2 = sin((uv.x + uv.y) * 7.8 - uTime * 0.31 + uSeed * 2.0);
    float smoke = smoothstep(-0.85, 1.1, smoke1 * 0.55 + smoke2 * 0.45) * 0.075;

    // Concentrated slanted white light beam tracking cursor UV
    vec2 target = mix(vec2(0.0, 0.08), uPointer, clamp(uHover + uActive, 0.0, 1.0));
    float diag = (uv.x - 0.5) * 0.85 + (uv.y - 0.5) * 0.52;
    float beamPos = target.x * 0.65 + target.y * 0.35 + sin(uTime * 0.42 + uSeed) * 0.06 * (1.0 - uHover);
    float beamWidth = mix(0.26, 0.16, uHover);
    float beam = exp(-pow((diag - beamPos) / beamWidth, 2.0));

    // Soft caustic internal refraction ripple
    float causticWave = sin(uv.y * 22.0 - uTime * 1.1 + uv.x * 9.0 + uSeed * 6.0);
    float caustic = pow(max(0.0, causticWave * 0.5 + 0.5), 4.0) * beam * 0.14;

    // Cursor luminous pool
    float distCursor = length((uv - 0.5 - target * 0.48) * vec2(1.0, 1.35));
    float pool = exp(-distCursor * distCursor * 7.5) * (0.14 + uHover * 0.34 + uActive * 0.22);

    // Optical edge illumination from within
    float edgeX = smoothstep(0.42, 0.5, abs(p.x));
    float edgeY = smoothstep(0.43, 0.5, abs(p.y));
    float edgeGlow = max(edgeX, edgeY) * (0.14 + uHover * 0.38 + uActive * 0.62);

    // Light smoked glass tint when zoomed so typography pops while keeping the 3D sculpture vividly visible behind the card
    float bodyShade = mix(0.05, 0.12, smoothstep(-0.5, 0.5, p.y)) + uActive * 0.12;

    float alpha = clamp(bodyShade + smoke + beam * (0.12 + uHover * 0.24 + uActive * 0.2) + caustic + pool + edgeGlow, 0.0, 0.72);

    vec3 col = vec3(0.045, 0.045, 0.047) * uActive * 0.35
             + vec3(0.93, 0.93, 0.92) * (smoke + edgeGlow * 1.05)
             + vec3(1.0, 1.0, 1.0) * (beam * (0.26 + uHover * 0.44 + uActive * 0.28) + caustic + pool * 0.78);

    gl_FragColor = vec4(col, alpha);
  }
`;

/* -------------------------------------------------------------------------- */
/* Helper: wrap text onto canvas                                              */
/* -------------------------------------------------------------------------- */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/* -------------------------------------------------------------------------- */
/* Minimal REST state texture drawn directly inside each glass card           */
/* -------------------------------------------------------------------------- */
function createRestPlateTexture(discipline: StudioDiscipline): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 768, 1200);

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, 704, 1136);

    ctx.fillStyle = 'rgba(244,244,242,0.86)';
    ctx.font = '500 30px "DM Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(discipline.index, 66, 70);

    const fade = ctx.createLinearGradient(0, 820, 0, 1200);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(2,2,4,0.72)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 820, 768, 380);

    ctx.fillStyle = '#f4f4f2';
    ctx.textBaseline = 'bottom';
    ctx.font = '600 58px "Manrope", system-ui, sans-serif';
    const lines = wrapCanvasText(ctx, discipline.title, 636);
    lines.forEach((line, i) => {
      const y = 1068 - (lines.length - 1 - i) * 68;
      ctx.fillText(line, 66, y);
    });

    ctx.fillStyle = 'rgba(216,216,216,0.68)';
    ctx.font = '400 22px "DM Mono", ui-monospace, monospace';
    ctx.fillText('TAP TO INSPECT →', 66, 1126);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* EXPANDED mirror-glass detail texture rendered right ON the zoomed 3D card  */
/* -------------------------------------------------------------------------- */
function createDetailPlateTexture(discipline: StudioDiscipline): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 768, 1200);

    // Translucent smoked optical glass backing so the rotating 3D sculpture glows vividly behind the text
    const bg = ctx.createLinearGradient(0, 0, 768, 1200);
    bg.addColorStop(0, 'rgba(12, 13, 16, 0.56)');
    bg.addColorStop(0.5, 'rgba(6, 7, 9, 0.5)');
    bg.addColorStop(1, 'rgba(4, 4, 6, 0.72)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 1200);

    // Subtle slanted specular glass streak across the card surface
    const streak = ctx.createLinearGradient(0, 0, 620, 900);
    streak.addColorStop(0, 'rgba(255,255,255,0.14)');
    streak.addColorStop(0.32, 'rgba(255,255,255,0.03)');
    streak.addColorStop(0.6, 'rgba(255,255,255,0)');
    ctx.fillStyle = streak;
    ctx.fillRect(0, 0, 768, 1200);

    // Crisp silver mirror border
    ctx.strokeStyle = 'rgba(216,216,216,0.46)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 28, 712, 1144);

    // Soft text shadow so white typography stays razor crisp over the rotating chrome sculpture
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 2;

    // Header: Index + Close indicator
    ctx.fillStyle = 'rgba(244,244,242,0.88)';
    ctx.font = '500 23px "DM Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(`${discipline.index} — ${discipline.title}`, 64, 72);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(244,244,242,0.82)';
    ctx.fillText('× CLOSE', 704, 72);
    ctx.textAlign = 'left';

    // Hairline divider
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(216,216,216,0.28)';
    ctx.fillRect(64, 124, 640, 2);

    // Headline
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#f4f4f2';
    ctx.font = '600 66px "Manrope", system-ui, sans-serif';
    const headlineLines = wrapCanvasText(ctx, discipline.headline, 640);
    let y = 188;
    headlineLines.forEach((line) => {
      ctx.fillText(line, 64, y);
      y += 78;
    });

    // Concise description
    ctx.fillStyle = 'rgba(244,244,242,0.88)';
    ctx.font = '400 30px "Manrope", system-ui, sans-serif';
    const descLines = wrapCanvasText(ctx, discipline.description, 640);
    y += 30;
    descLines.forEach((line) => {
      ctx.fillText(line, 64, y);
      y += 45;
    });

    // Capabilities list suspended cleanly in the lower mirror zone
    let capY = 740;
    ctx.fillStyle = 'rgba(216,216,216,0.72)';
    ctx.font = '500 20px "DM Mono", ui-monospace, monospace';
    ctx.fillText('CAPABILITIES', 64, capY);
    capY += 44;

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(216,216,216,0.24)';
    ctx.fillRect(64, capY - 12, 640, 1.5);

    ctx.shadowBlur = 16;
    discipline.capabilities.forEach((cap, idx) => {
      ctx.fillStyle = 'rgba(216,216,216,0.68)';
      ctx.font = '500 22px "DM Mono", ui-monospace, monospace';
      ctx.fillText(`0${idx + 1}`, 64, capY + 18);

      ctx.fillStyle = '#f4f4f2';
      ctx.font = '500 34px "Manrope", system-ui, sans-serif';
      ctx.fillText(cap, 128, capY + 12);

      if (idx < discipline.capabilities.length - 1) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(216,216,216,0.16)';
        ctx.fillRect(64, capY + 70, 640, 1.5);
        ctx.shadowBlur = 16;
      }
      capY += 86;
    });
    ctx.shadowBlur = 0;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* Unique 3D sculptural objects suspended inside each optical glass slab      */
/* -------------------------------------------------------------------------- */
function InternalSculpture({
  type,
  activeAmountRef,
  isSelected,
  dimmed,
  reducedMotion,
  brushedMap,
}: {
  type: DisciplineSculptureType;
  activeAmountRef: React.MutableRefObject<number>;
  isSelected: boolean;
  dimmed: boolean;
  reducedMotion: boolean;
  brushedMap: THREE.CanvasTexture | null;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const layerRefs = useRef<(THREE.Object3D | null)[]>([]);
  const spinPhaseRef = useRef(0);

  const chessGeo = useMemo(() => {
    if (type !== 'strategy') return null;
    const pts = [
      new THREE.Vector2(0.001, -0.62),
      new THREE.Vector2(0.32, -0.62),
      new THREE.Vector2(0.31, -0.52),
      new THREE.Vector2(0.22, -0.44),
      new THREE.Vector2(0.16, -0.22),
      new THREE.Vector2(0.11, 0.1),
      new THREE.Vector2(0.21, 0.2),
      new THREE.Vector2(0.13, 0.25),
      new THREE.Vector2(0.24, 0.44),
      new THREE.Vector2(0.18, 0.5),
      new THREE.Vector2(0.05, 0.52),
      new THREE.Vector2(0.06, 0.62),
      new THREE.Vector2(0.001, 0.68),
    ];
    const g = new THREE.LatheGeometry(pts, 44);
    g.computeVertexNormals();
    return g;
  }, [type]);

  useEffect(() => {
    return () => {
      chessGeo?.dispose();
    };
  }, [chessGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const m = reducedMotion ? 0 : 1;
    const g = groupRef.current;
    if (!g) return;

    const targetScale = isSelected ? 1.24 : dimmed ? 0.66 : 0.88;
    const s = THREE.MathUtils.damp(g.scale.x, targetScale, 4.8, dt);
    g.scale.setScalar(s);

    // Push slightly behind the glass typography when selected for rich optical depth
    const targetZ = isSelected ? -0.22 : 0.02;
    g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 4.8, dt);

    // Smooth continuous spin that accelerates elegantly when the card is selected
    const rotSpeed = isSelected ? 0.92 : 0.3;
    spinPhaseRef.current += dt * rotSpeed * m;

    const activeAmount = activeAmountRef.current;
    if (type === 'strategy') {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, spinPhaseRef.current * 1.15, 5.2, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, isSelected ? 0.14 + Math.sin(t * 0.5 * m) * 0.08 : 0.04, 4.2, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, (isSelected ? 0.06 : 0.16) + Math.sin(t * 0.85 * m) * 0.06, 4.5, dt);
    } else if (type === 'identity') {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, spinPhaseRef.current * 0.9, 5.0, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, isSelected ? 0.12 : 0, 4.0, dt);
      layerRefs.current.forEach((obj, i) => {
        if (!obj) return;
        obj.position.z = THREE.MathUtils.damp(obj.position.z, (i - 1) * (0.14 + activeAmount * 0.22), 5, dt);
        obj.rotation.z = spinPhaseRef.current * (i % 2 === 0 ? 0.65 : -0.82);
        if (i === 1) obj.rotation.x = spinPhaseRef.current * 0.45;
      });
    } else if (type === 'experience') {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, isSelected ? spinPhaseRef.current * 0.65 : -0.22 + Math.sin(t * 0.35 * m) * 0.16, 4.6, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.14 + Math.cos(t * 0.42 * m) * (isSelected ? 0.12 : 0.06), 4.2, dt);
      layerRefs.current.forEach((obj, i) => {
        if (!obj) return;
        obj.position.z = THREE.MathUtils.damp(obj.position.z, (i - 1) * (0.09 + activeAmount * 0.28), 5, dt);
        obj.rotation.z = THREE.MathUtils.damp(obj.rotation.z, isSelected ? Math.sin(t * 0.6 * m + i) * 0.14 : 0, 4, dt);
      });
    } else if (type === 'development') {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, 0.34 + spinPhaseRef.current * 0.95, 5.0, dt);
      layerRefs.current.forEach((obj, i) => {
        if (!obj) return;
        const loose = (i - 2) * 0.24;
        const fan = (i - 2) * 0.19;
        obj.position.y = THREE.MathUtils.damp(obj.position.y, 0.08 + THREE.MathUtils.lerp(loose, fan, activeAmount), 5, dt);
        obj.rotation.y = isSelected ? Math.sin(t * 0.9 * m + i * 0.55) * 0.42 : 0;
        obj.position.x = THREE.MathUtils.damp(obj.position.x, (i % 2 === 0 ? 1 : -1) * (isSelected ? 0.09 : (1 - activeAmount) * 0.07), 5, dt);
      });
    } else if (type === 'growth') {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, isSelected ? spinPhaseRef.current * 0.85 : -0.28 + Math.sin(t * 0.3 * m) * 0.18, 4.8, dt);
      layerRefs.current.forEach((obj, i) => {
        if (!obj) return;
        const pulse = Math.sin(t * (isSelected ? 2.1 : 1.4) * m - i * 0.7) * (isSelected ? 0.14 : 0.05);
        obj.scale.y = THREE.MathUtils.damp(obj.scale.y, 0.85 + activeAmount * 0.28 + pulse, 5, dt);
      });
    }
  });

  const envI = isSelected ? 1.88 : 1.56;
  const chromeRough = brushedMap ? 0.14 : 0.055;

  return (
    <group ref={groupRef} scale={0.88} position={[0, 0.16, 0.02]}>
      {type === 'strategy' && chessGeo && (
        <mesh geometry={chessGeo}>
          <meshPhysicalMaterial
            color={CHROME_PALETTE.mirror}
            metalness={1.0}
            roughness={chromeRough}
            roughnessMap={brushedMap ?? undefined}
            bumpMap={brushedMap ?? undefined}
            bumpScale={0.0024}
            clearcoat={1.0}
            clearcoatRoughness={0.032}
            reflectivity={1.0}
            transparent
            opacity={dimmed ? 0.18 : 1}
            envMapIntensity={envI}
          />
        </mesh>
      )}

      {type === 'identity' && (
        <>
          <mesh
            ref={(el) => {
              layerRefs.current[0] = el;
            }}
            position={[-0.12, 0.14, -0.14]}
          >
            <boxGeometry args={[0.56, 0.56, 0.04]} />
            <meshPhysicalMaterial
              color={CHROME_PALETTE.smoked}
              metalness={1.0}
              roughness={brushedMap ? 0.18 : 0.07}
              roughnessMap={brushedMap ?? undefined}
              bumpMap={brushedMap ?? undefined}
              bumpScale={0.0025}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              reflectivity={1.0}
              envMapIntensity={envI * 0.96}
              transparent
              opacity={dimmed ? 0.18 : 1}
            />
          </mesh>
          <mesh
            ref={(el) => {
              layerRefs.current[1] = el;
            }}
            position={[0.14, -0.06, 0]}
          >
            <torusGeometry args={[0.28, 0.045, 24, 48]} />
            <meshPhysicalMaterial
              color={CHROME_PALETTE.mirror}
              metalness={1.0}
              roughness={chromeRough}
              roughnessMap={brushedMap ?? undefined}
              bumpMap={brushedMap ?? undefined}
              bumpScale={0.0022}
              clearcoat={1.0}
              clearcoatRoughness={0.03}
              reflectivity={1.0}
              envMapIntensity={envI}
              transparent
              opacity={dimmed ? 0.18 : 1}
            />
          </mesh>
          <mesh
            ref={(el) => {
              layerRefs.current[2] = el;
            }}
            position={[0.02, 0.04, 0.14]}
          >
            <octahedronGeometry args={[0.18, 0]} />
            <meshPhysicalMaterial
              color={CHROME_PALETTE.gunmetal}
              metalness={1.0}
              roughness={0.09}
              clearcoat={1.0}
              clearcoatRoughness={0.032}
              reflectivity={1.0}
              transparent
              opacity={dimmed ? 0.18 : 1}
              envMapIntensity={envI * 1.05}
            />
          </mesh>
        </>
      )}

      {type === 'experience' &&
        [0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              layerRefs.current[i] = el;
            }}
            position={[0, 0.08, (i - 1) * 0.1]}
          >
            <boxGeometry args={[0.88 - i * 0.1, 0.58 - i * 0.06, 0.024]} />
            <meshPhysicalMaterial
              color={i === 2 ? CHROME_PALETTE.mirror : i === 1 ? CHROME_PALETTE.smoked : CHROME_PALETTE.gunmetal}
              metalness={1.0}
              roughness={i === 2 ? chromeRough : 0.16}
              roughnessMap={brushedMap ?? undefined}
              bumpMap={brushedMap ?? undefined}
              bumpScale={0.0022}
              clearcoat={1.0}
              clearcoatRoughness={0.035}
              reflectivity={1.0}
              transparent
              opacity={dimmed ? 0.14 : i === 2 ? 0.62 : i === 1 ? 0.42 : 0.28}
              envMapIntensity={envI}
            />
          </mesh>
        ))}

      {type === 'development' &&
        [0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              layerRefs.current[i] = el;
            }}
            position={[0, 0.08 + (i - 2) * 0.2, 0]}
          >
            <boxGeometry args={[0.78 - Math.abs(i - 2) * 0.06, 0.068, 0.36 - Math.abs(i - 2) * 0.04]} />
            <meshPhysicalMaterial
              color={i === 2 ? CHROME_PALETTE.mirror : i % 2 === 0 ? CHROME_PALETTE.smoked : CHROME_PALETTE.gunmetal}
              metalness={1.0}
              roughness={chromeRough}
              roughnessMap={brushedMap ?? undefined}
              bumpMap={brushedMap ?? undefined}
              bumpScale={0.0024}
              clearcoat={1.0}
              clearcoatRoughness={0.032}
              reflectivity={1.0}
              transparent
              opacity={dimmed ? 0.18 : 1}
              envMapIntensity={envI}
            />
          </mesh>
        ))}

      {type === 'growth' &&
        [0, 1, 2, 3].map((i) => {
          const h = 0.28 + i * 0.2;
          return (
            <group
              key={i}
              ref={(el) => {
                layerRefs.current[i] = el;
              }}
              position={[-0.36 + i * 0.24, -0.34 + h / 2, 0]}
            >
              <mesh>
                <boxGeometry args={[0.13, h, 0.13]} />
                <meshPhysicalMaterial
                  color={i === 3 ? CHROME_PALETTE.mirror : i === 2 ? CHROME_PALETTE.smoked : CHROME_PALETTE.gunmetal}
                  metalness={1.0}
                  roughness={chromeRough}
                  roughnessMap={brushedMap ?? undefined}
                  bumpMap={brushedMap ?? undefined}
                  bumpScale={0.0024}
                  clearcoat={1.0}
                  clearcoatRoughness={0.032}
                  reflectivity={1.0}
                  transparent
                  opacity={dimmed ? 0.18 : 1}
                  envMapIntensity={envI}
                />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Horizontal exhibition slab placement                                       */
/* -------------------------------------------------------------------------- */
const EXHIBITION_LAYOUT = [
  { pos: [-4.52, -0.16, -0.62] as [number, number, number], rotY: 0.22 },
  { pos: [-2.26, -0.05, -0.2] as [number, number, number], rotY: 0.11 },
  { pos: [0.0, 0.02, 0.12] as [number, number, number], rotY: 0.0 },
  { pos: [2.26, -0.05, -0.2] as [number, number, number], rotY: -0.11 },
  { pos: [4.52, -0.16, -0.62] as [number, number, number], rotY: -0.22 },
];

const PANEL_W = 1.84;
const PANEL_H = 2.95;
const PANEL_DEPTH = 0.16;

function ExhibitionGlassPanel({
  discipline,
  index,
  totalCount,
  isDesktop,
  mobileOffsetRef,
  activeMobileIndex,
  isHovered,
  anyHovered,
  isSelected,
  anySelected,
  revealRef,
  reducedMotion,
  dragDistRef,
  brushedMap,
  onHover,
  onSelect,
  onFocusMobile,
}: {
  discipline: StudioDiscipline;
  index: number;
  totalCount: number;
  isDesktop: boolean;
  mobileOffsetRef: React.MutableRefObject<number>;
  activeMobileIndex: number;
  isHovered: boolean;
  anyHovered: boolean;
  isSelected: boolean;
  anySelected: boolean;
  revealRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  dragDistRef: React.MutableRefObject<number>;
  brushedMap: THREE.CanvasTexture | null;
  onHover: (idx: number | null) => void;
  onSelect: (idx: number) => void;
  onFocusMobile: (idx: number) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const pointerLocalRef = useRef(new THREE.Vector2(0, 0));
  const rimMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const glassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const restMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const detailMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const hoverAmountRef = useRef(0);

  const layout = EXHIBITION_LAYOUT[index] ?? EXHIBITION_LAYOUT[2];

  const slabGeo = useMemo(() => createBeveledGlassGeometry(PANEL_W, PANEL_H, PANEL_DEPTH, 0.08), []);
  const shaderGeo = useMemo(() => new THREE.PlaneGeometry(PANEL_W - 0.06, PANEL_H - 0.06), []);
  const labelGeo = useMemo(() => new THREE.PlaneGeometry(PANEL_W - 0.02, PANEL_H - 0.02), []);
  const edgeTopGeo = useMemo(() => new THREE.BoxGeometry(PANEL_W + 0.064, 0.026, PANEL_DEPTH + 0.086), []);
  const edgeSideGeo = useMemo(() => new THREE.BoxGeometry(0.026, PANEL_H + 0.064, PANEL_DEPTH + 0.086), []);
  const restTex = useMemo(() => createRestPlateTexture(discipline), [discipline]);
  const detailTex = useMemo(() => createDetailPlateTexture(discipline), [discipline]);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLASS_VERTEX,
        fragmentShader: GLASS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uHover: { value: 0 },
          uActive: { value: 0 },
          uPointer: { value: new THREE.Vector2(0, 0) },
          uSeed: { value: index * 1.37 + 0.5 },
        },
      }),
    [index]
  );

  useEffect(() => {
    return () => {
      slabGeo.dispose();
      shaderGeo.dispose();
      labelGeo.dispose();
      edgeTopGeo.dispose();
      edgeSideGeo.dispose();
      restTex.dispose();
      detailTex.dispose();
      shaderMat.dispose();
    };
  }, [slabGeo, shaderGeo, labelGeo, edgeTopGeo, edgeSideGeo, restTex, detailTex, shaderMat]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    const stagger = index * 0.09;
    const rawRev = (revealRef.current - stagger) / Math.max(0.25, 1 - stagger);
    const rev = reducedMotion || !isDesktop ? 1 : THREE.MathUtils.clamp(rawRev, 0, 1);
    const easedRev = 1 - Math.pow(1 - rev, 3);

    const floatY = reducedMotion ? 0 : Math.sin(t * 0.48 + index * 1.15) * (isDesktop ? 0.055 : 0.04);

    let tx = layout.pos[0];
    let ty = layout.pos[1] + floatY - (1 - easedRev) * 1.35;
    let tz = layout.pos[2] - (1 - easedRev) * 1.1;
    let tRotY = layout.rotY;
    let tRotX = 0;
    let tScale = 0.88 + 0.12 * easedRev;

    if (!isDesktop) {
      // Curved 3D panoramic arc carousel on mobile — exact same glass slabs & 3D sculptures!
      let diff = index - mobileOffsetRef.current;
      // Smoothly clamp so outer slabs fan gracefully behind
      const maxSpan = totalCount - 1;
      if (diff > maxSpan / 2 + 0.5) diff -= totalCount;
      if (diff < -(maxSpan / 2 + 0.5)) diff += totalCount;

      const absDiff = Math.abs(diff);
      const sign = diff === 0 ? 0 : diff > 0 ? 1 : -1;

      tx = sign * (absDiff <= 1 ? absDiff * 1.72 : 1.72 + (absDiff - 1) * 1.05);
      ty = floatY - Math.min(absDiff, 2) * 0.08;
      tz = 0.5 - Math.min(absDiff, 2.5) * 1.05;
      tRotY = -sign * Math.min(absDiff * 0.36, 0.56);
      tRotX = 0;
      tScale = THREE.MathUtils.clamp(1.04 - absDiff * 0.22, 0.62, 1.04);

      if (isSelected) {
        tx = 0;
        ty = 0.02;
        tz = 1.65;
        tRotY = reducedMotion ? 0 : Math.sin(t * 0.55) * 0.04;
        tRotX = reducedMotion ? 0 : Math.cos(t * 0.42) * 0.02;
        tScale = 0.98;
      } else if (anySelected) {
        tz -= 1.85;
        tScale *= 0.82;
      }
    } else if (isSelected) {
      tx = 0;
      ty = 0.04;
      tz = 3.55;
      tRotY = pointerLocalRef.current.x * 0.16 + (reducedMotion ? 0 : Math.sin(t * 0.55) * 0.055);
      tRotX = -pointerLocalRef.current.y * 0.1 + (reducedMotion ? 0 : Math.cos(t * 0.42) * 0.025);
      tScale = 1.09;
    } else if (anySelected) {
      tz -= 2.35;
      tScale *= 0.84;
    } else if (isHovered) {
      tz += 0.65;
      tRotY = layout.rotY * 0.35 + pointerLocalRef.current.x * 0.16;
      tRotX = -pointerLocalRef.current.y * 0.1;
      tScale = 1.05;
    } else if (anyHovered) {
      tz -= 0.3;
      tScale *= 0.96;
    }

    const dampK = isDesktop ? 5.6 : 7.8;
    g.position.x = THREE.MathUtils.damp(g.position.x, tx, dampK, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, ty, dampK, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, tz, dampK, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, tRotY, dampK, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, tRotX, dampK, dt);
    const s = THREE.MathUtils.damp(g.scale.x, tScale, dampK, dt);
    g.scale.setScalar(s);

    const isFocusedMobile = !isDesktop && activeMobileIndex === index;

    // Smoothly crossfade from rest engraved plate to full mirror-glass detail plate ON the same card
    if (restMatRef.current) {
      const targetRestOp = isSelected
        ? 0
        : anySelected
          ? 0.26
          : !isDesktop
            ? isFocusedMobile
              ? 1
              : 0.48
            : 1;
      restMatRef.current.opacity = THREE.MathUtils.damp(restMatRef.current.opacity, targetRestOp, 7.5, dt);
    }
    if (detailMatRef.current) {
      const targetDetailOp = isSelected ? 1 : 0;
      detailMatRef.current.opacity = THREE.MathUtils.damp(detailMatRef.current.opacity, targetDetailOp, 7.0, dt);
    }

    shaderMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    shaderMat.uniforms.uHover.value = THREE.MathUtils.damp(
      shaderMat.uniforms.uHover.value,
      (isHovered || isFocusedMobile) && !isSelected ? (isDesktop ? 1 : 0.65) : 0,
      6.0,
      dt
    );
    shaderMat.uniforms.uActive.value = THREE.MathUtils.damp(
      shaderMat.uniforms.uActive.value,
      isSelected ? 1 : 0,
      5.5,
      dt
    );
    shaderMat.uniforms.uPointer.value.x = THREE.MathUtils.damp(
      shaderMat.uniforms.uPointer.value.x,
      pointerLocalRef.current.x,
      7.0,
      dt
    );
    shaderMat.uniforms.uPointer.value.y = THREE.MathUtils.damp(
      shaderMat.uniforms.uPointer.value.y,
      pointerLocalRef.current.y,
      7.0,
      dt
    );

    // Zero React re-renders: store directly in mutable ref read by InternalSculpture
    hoverAmountRef.current = Math.max(shaderMat.uniforms.uHover.value, shaderMat.uniforms.uActive.value);

    if (rimMatRef.current) {
      const targetEnv = isSelected
        ? 2.15
        : isHovered || isFocusedMobile
          ? 1.85
          : anySelected || anyHovered
            ? 0.9
            : 1.52 * easedRev;
      rimMatRef.current.envMapIntensity = THREE.MathUtils.damp(rimMatRef.current.envMapIntensity, targetEnv, 6.0, dt);
    }
    if (glassMatRef.current) {
      const targetOp = isSelected ? 0.34 : anySelected ? 0.14 : isHovered || isFocusedMobile ? 0.32 : 0.24 * easedRev;
      glassMatRef.current.opacity = THREE.MathUtils.damp(glassMatRef.current.opacity, targetOp, 5.5, dt);
    }
  });

  return (
    <group
      ref={groupRef}
      position={[layout.pos[0], layout.pos[1], layout.pos[2]]}
      rotation={[0, layout.rotY, 0]}
      onPointerOver={(e) => {
        if (!isDesktop) return;
        e.stopPropagation();
        onHover(index);
      }}
      onPointerMove={(e) => {
        if (!isDesktop) return;
        if (e.uv) {
          pointerLocalRef.current.set(e.uv.x - 0.5, e.uv.y - 0.5);
        }
      }}
      onPointerOut={(e) => {
        if (!isDesktop) return;
        e.stopPropagation();
        pointerLocalRef.current.set(0, 0);
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (dragDistRef.current > 12) return;
        if (!isDesktop && activeMobileIndex !== index && !isSelected) {
          onFocusMobile(index);
          return;
        }
        onSelect(index);
      }}
    >
      {/* Internal light-through-glass caustic shader plane */}
      <mesh geometry={shaderGeo} material={shaderMat} position={[0, 0, -0.04]} renderOrder={0} />

      {/* Dedicated backlit stage light energizing the rotating sculpture when selected */}
      {isSelected && (
        <pointLight position={[0, 0.2, -1.25]} intensity={5.2} distance={6.5} decay={1.6} color="#f4f4f2" />
      )}

      {/* Unique floating 3D sculpture rotating vividly behind/inside each glass slab */}
      <InternalSculpture
        type={discipline.sculptureType}
        activeAmountRef={hoverAmountRef}
        isSelected={isSelected}
        dimmed={anySelected && !isSelected}
        reducedMotion={reducedMotion}
        brushedMap={brushedMap}
      />

      {/* Rest engraved index & title plate — clean Z separation eliminates flicker */}
      <mesh geometry={labelGeo} position={[0, 0, 0.132]} renderOrder={2}>
        <meshBasicMaterial ref={restMatRef} map={restTex} transparent depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Detail plate revealed directly ON the zoomed mirror-glass card */}
      <mesh geometry={labelGeo} position={[0, 0, 0.155]} renderOrder={3}>
        <meshBasicMaterial
          ref={detailMatRef}
          map={detailTex}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Thick extruded bevelled optical glass body — neutral crystal tint */}
      <mesh geometry={slabGeo} renderOrder={1}>
        <meshPhysicalMaterial
          ref={glassMatRef}
          color="#e8e8e6"
          metalness={0.14}
          roughness={0.045}
          clearcoat={1.0}
          clearcoatRoughness={0.02}
          ior={1.52}
          reflectivity={1.0}
          transparent
          opacity={0.22}
          envMapIntensity={1.58}
          depthWrite={false}
        />
      </mesh>

      {/* Brushed mirror-chrome bevel edge trims matching RARE hero finish */}
      <mesh geometry={edgeTopGeo} position={[0, PANEL_H / 2 + 0.032, 0]}>
        <meshPhysicalMaterial
          ref={rimMatRef}
          color={CHROME_PALETTE.mirror}
          metalness={1.0}
          roughness={brushedMap ? 0.14 : 0.055}
          roughnessMap={brushedMap ?? undefined}
          bumpMap={brushedMap ?? undefined}
          bumpScale={0.0022}
          clearcoat={1.0}
          clearcoatRoughness={0.032}
          reflectivity={1.0}
          envMapIntensity={1.62}
        />
      </mesh>
      <mesh geometry={edgeTopGeo} position={[0, -PANEL_H / 2 - 0.032, 0]}>
        <meshPhysicalMaterial
          color={CHROME_PALETTE.smoked}
          metalness={1.0}
          roughness={brushedMap ? 0.15 : 0.06}
          roughnessMap={brushedMap ?? undefined}
          bumpMap={brushedMap ?? undefined}
          bumpScale={0.0022}
          clearcoat={1.0}
          clearcoatRoughness={0.035}
          reflectivity={1.0}
          envMapIntensity={1.5}
        />
      </mesh>
      <mesh geometry={edgeSideGeo} position={[-PANEL_W / 2 - 0.032, 0, 0]}>
        <meshPhysicalMaterial
          color={CHROME_PALETTE.mirror}
          metalness={1.0}
          roughness={brushedMap ? 0.14 : 0.055}
          roughnessMap={brushedMap ?? undefined}
          bumpMap={brushedMap ?? undefined}
          bumpScale={0.0022}
          clearcoat={1.0}
          clearcoatRoughness={0.032}
          reflectivity={1.0}
          envMapIntensity={1.62}
        />
      </mesh>
      <mesh geometry={edgeSideGeo} position={[PANEL_W / 2 + 0.032, 0, 0]}>
        <meshPhysicalMaterial
          color={CHROME_PALETTE.smoked}
          metalness={1.0}
          roughness={brushedMap ? 0.15 : 0.06}
          roughnessMap={brushedMap ?? undefined}
          bumpMap={brushedMap ?? undefined}
          bumpScale={0.0022}
          clearcoat={1.0}
          clearcoatRoughness={0.035}
          reflectivity={1.0}
          envMapIntensity={1.5}
        />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Suspended monumental RARE chrome sculpture matching Opening3DScene exactly */
/* -------------------------------------------------------------------------- */
function HeroChromeRareSculpture({
  isDesktop,
  brushedMap,
}: {
  isDesktop: boolean;
  brushedMap: THREE.CanvasTexture | null;
}) {
  const { camera, size } = useThree();
  const geos = useMemo(() => {
    const opts: THREE.ExtrudeGeometryOptions = {
      depth: isDesktop ? 0.78 : 0.62,
      curveSegments: isDesktop ? 36 : 24,
      bevelEnabled: true,
      bevelSegments: isDesktop ? 14 : 8,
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
  }, [isDesktop]);

  useEffect(() => {
    return () => {
      geos.R1.dispose();
      geos.A.dispose();
      geos.R2.dispose();
      geos.E.dispose();
    };
  }, [geos]);

  const zDepth = isDesktop ? -1.78 : -1.92;
  const dist = Math.max(4, camera.position.z - zDepth);
  const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : isDesktop ? 36 : 42;
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const visW = visH * (size.width / Math.max(1, size.height));
  const wordWidth = 5.8;
  const scale = THREE.MathUtils.clamp((visW * (isDesktop ? 0.72 : 0.82)) / wordWidth, 0.56, isDesktop ? 1.48 : 0.96);

  const letters = useMemo(
    () => [
      { key: 'R1', geo: geos.R1, x: -2.18, ry: 0.055 },
      { key: 'A', geo: geos.A, x: -0.67, ry: -0.025 },
      { key: 'R2', geo: geos.R2, x: 0.84, ry: 0.02 },
      { key: 'E', geo: geos.E, x: 2.26, ry: -0.06 },
    ],
    [geos]
  );

  return (
    <group position={[0, 0.04, zDepth]} scale={scale}>
      {letters.map((L) => (
        <mesh key={L.key} geometry={L.geo} position={[L.x, 0, 0]} rotation={[0, L.ry, 0]}>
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
            envMapIntensity={1.62}
          />
        </mesh>
      ))}
    </group>
  );
}

function ExhibitionScene({
  disciplines,
  isDesktop,
  mobileOffsetRef,
  mobileTargetRef,
  activeMobileIndex,
  hoveredIndex,
  selectedIndex,
  revealRef,
  reducedMotion,
  isSoftwareGl,
  dragDistRef,
  onHover,
  onSelect,
  onFocusMobile,
}: {
  disciplines: StudioDiscipline[];
  isDesktop: boolean;
  mobileOffsetRef: React.MutableRefObject<number>;
  mobileTargetRef: React.MutableRefObject<number>;
  activeMobileIndex: number;
  hoveredIndex: number | null;
  selectedIndex: number | null;
  revealRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  isSoftwareGl: boolean;
  dragDistRef: React.MutableRefObject<number>;
  onHover: (idx: number | null) => void;
  onSelect: (idx: number) => void;
  onFocusMobile: (idx: number) => void;
}) {
  const { camera, gl } = useThree();
  const globalPtr = useRef({ x: 0, y: 0 });

  const brushedMap = useMemo(() => {
    const map = createBrushedChromeRoughnessMap(256, 0.15);
    if (map) {
      map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    }
    return map;
  }, [gl]);

  useEffect(() => {
    return () => {
      brushedMap?.dispose();
    };
  }, [brushedMap]);

  useEffect(() => {
    if (!isDesktop) return;
    const onMove = (e: PointerEvent) => {
      globalPtr.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      globalPtr.current.y = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [isDesktop]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    if (!isDesktop) {
      mobileOffsetRef.current = THREE.MathUtils.damp(mobileOffsetRef.current, mobileTargetRef.current, 9.2, dt);
      const targetZ = selectedIndex !== null ? 6.2 : 6.8;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.04, 5.0, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 5.2, dt);
      camera.lookAt(0, 0, 0);
      return;
    }

    const px = reducedMotion ? 0 : globalPtr.current.x;
    const py = reducedMotion ? 0 : globalPtr.current.y;

    // Gentle camera shift when a card zooms forward
    camera.position.x = THREE.MathUtils.damp(camera.position.x, selectedIndex !== null ? px * 0.14 : px * 0.4, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, selectedIndex !== null ? 0.06 + py * 0.08 : 0.1 + py * 0.18, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, selectedIndex !== null ? 8.35 : 9.4, 3.6, dt);
    camera.lookAt(0, -0.02, 0);
  });

  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 10.2, 22]} />

      <ChromeStudioEnv resolution={isSoftwareGl || !isDesktop ? 128 : 256} variant="obsidian" />

      {/* Neutral obsidian-studio cinematic lighting matched to Opening3DScene */}
      <directionalLight position={[5.5, 6.2, 6.8]} intensity={2.15} color="#f4f4f2" />
      <directionalLight position={[-8, 3, -7]} intensity={2.4} color="#e6e6e4" />
      <directionalLight position={[0, -5.5, 4.2]} intensity={0.5} color="#8c8c8e" />
      <pointLight position={[-1.4, 0.85, 2.2]} intensity={4.0} distance={10} decay={2} color="#ffffff" />

      {/* Signature hero RARE sculpted mirror-chrome centerpiece suspended in the dark studio */}
      <HeroChromeRareSculpture isDesktop={isDesktop} brushedMap={brushedMap} />

      {disciplines.slice(0, 5).map((disc, idx) => (
        <ExhibitionGlassPanel
          key={disc.id}
          discipline={disc}
          index={idx}
          totalCount={Math.min(5, disciplines.length)}
          isDesktop={isDesktop}
          mobileOffsetRef={mobileOffsetRef}
          activeMobileIndex={activeMobileIndex}
          isHovered={hoveredIndex === idx}
          anyHovered={hoveredIndex !== null}
          isSelected={selectedIndex === idx}
          anySelected={selectedIndex !== null}
          revealRef={revealRef}
          reducedMotion={reducedMotion}
          dragDistRef={dragDistRef}
          brushedMap={brushedMap}
          onHover={onHover}
          onSelect={onSelect}
          onFocusMobile={onFocusMobile}
        />
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Mobile / Fallback Swipeable Glass Rail — In-place card expand, NO modal!   */
/* -------------------------------------------------------------------------- */
function MobileGlassExhibition({
  disciplines,
  selectedIndex,
  onSelect,
}: {
  disciplines: StudioDiscipline[];
  selectedIndex: number | null;
  onSelect: (idx: number) => void;
}) {
  const [touchGlow, setTouchGlow] = useState<Record<string, { x: number; y: number }>>({});

  return (
    <div
      className="rb-glass-rail"
      style={{
        display: 'flex',
        overflowX: 'auto',
        scrollSnapType: 'x mandatory',
        gap: 16,
        padding: '8px var(--rb-pad-x) 24px',
        margin: '0 calc(var(--rb-pad-x) * -1)',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      {disciplines.map((d, idx) => {
        const g = touchGlow[d.id] ?? { x: 52, y: 24 };
        const expanded = selectedIndex === idx;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => onSelect(idx)}
            onTouchMove={(e) => {
              const t = e.touches[0];
              if (!t) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setTouchGlow((prev) => ({
                ...prev,
                [d.id]: {
                  x: ((t.clientX - rect.left) / Math.max(1, rect.width)) * 100,
                  y: ((t.clientY - rect.top) / Math.max(1, rect.height)) * 100,
                },
              }));
            }}
            style={{
              flex: '0 0 82vw',
              maxWidth: 340,
              minHeight: 420,
              scrollSnapAlign: 'center',
              position: 'relative',
              borderRadius: 24,
              padding: 26,
              border: expanded ? '1px solid rgba(255,255,255,0.48)' : '1px solid rgba(255,255,255,0.24)',
              background: expanded
                ? 'linear-gradient(155deg, rgba(24,24,26,0.92) 0%, rgba(7,7,8,0.96) 100%)'
                : `radial-gradient(circle at ${g.x}% ${g.y}%, rgba(255,255,255,0.2) 0%, rgba(220,220,218,0.06) 34%, rgba(6,6,7,0.88) 80%)`,
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1px 0 rgba(255,255,255,0.12), 0 32px 72px rgba(0,0,0,0.84)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textAlign: 'left',
              color: '#f5f5f2',
              overflow: 'hidden',
              cursor: 'pointer',
              transform: expanded ? 'scale(1.02)' : 'scale(1)',
              transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), border-color 240ms ease',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                background: `linear-gradient(118deg, transparent ${Math.max(0, g.x - 28)}%, rgba(255,255,255,0.12) ${g.x}%, transparent ${Math.min(100, g.x + 26)}%)`,
              }}
            />

            {/* Rotating metallic orbital centerpiece behind the expanded mobile glass card */}
            {expanded && (
              <div
                aria-hidden="true"
                className="rb-card-orbit-bg"
              >
                <div className="rb-card-orbit-ring is-outer" />
                <div className="rb-card-orbit-ring is-inner" />
                <div className="rb-card-orbit-core" />
              </div>
            )}

            <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="rb-mono" style={{ fontSize: 11, letterSpacing: '0.18em', color: 'rgba(245,245,242,0.72)' }}>
                {d.index} — {d.title}
              </span>
              <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.56)' }}>
                {expanded ? '× CLOSE' : 'TAP →'}
              </span>
            </div>

            {expanded ? (
              <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ margin: 0, fontSize: 26, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.06 }}>
                  {d.headline}
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, color: 'rgba(245,245,242,0.78)', lineHeight: 1.55 }}>
                  {d.description}
                </p>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {d.capabilities.map((cap, i) => (
                    <div key={cap} style={{ display: 'flex', alignItems: 'baseline', gap: 8, fontSize: 13, color: '#f5f5f2' }}>
                      <span className="rb-mono" style={{ fontSize: 9.5, color: 'rgba(245,245,242,0.48)' }}>0{i + 1}</span>
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ position: 'relative', zIndex: 2 }}>
                <h3 style={{ margin: 0, fontSize: 28, fontWeight: 600, letterSpacing: '-0.04em', lineHeight: 1.02 }}>
                  {d.title}
                </h3>
                <p style={{ margin: '10px 0 0', fontSize: 14, color: 'rgba(245,245,242,0.68)', lineHeight: 1.5 }}>
                  {d.headline}
                </p>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Export: InfiniteStudio3D (In-Place Zoom Mirror Glass Exhibition)      */
/* -------------------------------------------------------------------------- */
export default function InfiniteStudio3D({
  disciplines,
  reducedMotion = false,
}: InfiniteStudio3DProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef(0);
  const count = Math.min(5, disciplines.length);
  const initialCenter = Math.floor(count / 2);
  const mobileOffsetRef = useRef(initialCenter);
  const mobileTargetRef = useRef(initialCenter);
  const dragStartRef = useRef<{ x: number; y: number; startTarget: number } | null>(null);
  const dragDistRef = useRef(0);

  const [mounted, setMounted] = useState(false);
  const [canvasActive, setCanvasActive] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeMobileIndex, setActiveMobileIndex] = useState(initialCenter);

  useEffect(() => {
    setMounted(true);
    setIsSoftwareGl(detectSoftwareGl());
    const mq = window.matchMedia('(min-width: 900px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setCanvasActive(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setCanvasActive(entries.some((e) => e.isIntersecting)),
      { rootMargin: '320px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (reducedMotion) {
      revealRef.current = 1;
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 86%',
      end: 'center 55%',
      scrub: 0.45,
      onUpdate: (self) => {
        revealRef.current = self.progress;
      },
    });
    return () => st.kill();
  }, [reducedMotion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.cursor = hoveredIndex !== null ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredIndex]);

  const focusMobile = useCallback(
    (idx: number) => {
      const clamped = ((idx % count) + count) % count;
      setActiveMobileIndex(clamped);
      mobileTargetRef.current = clamped;
      setSelectedIndex(null);
    },
    [count]
  );

  const handleSelect = useCallback((idx: number) => {
    setSelectedIndex((prev) => (prev === idx ? null : idx));
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isDesktop) return;
      dragDistRef.current = 0;
      dragStartRef.current = { x: e.clientX, y: e.clientY, startTarget: mobileTargetRef.current };
    },
    [isDesktop]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isDesktop || !dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      dragDistRef.current = Math.max(dragDistRef.current, Math.hypot(dx, dy));
      if (selectedIndex !== null) return;
      if (Math.abs(dx) > Math.abs(dy) * 0.85) {
        const next = dragStartRef.current.startTarget - dx / 140;
        mobileTargetRef.current = THREE.MathUtils.clamp(next, -0.35, count - 0.65);
      }
    },
    [isDesktop, count, selectedIndex]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isDesktop || !dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      dragStartRef.current = null;
      // Ignore simple taps so the 3D slab's onClick handles tap-to-inspect cleanly
      if (dragDistRef.current <= 12 || selectedIndex !== null) return;

      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 0.9) {
        const step = dx < 0 ? 1 : -1;
        focusMobile(activeMobileIndex + step);
      } else {
        const snapped = THREE.MathUtils.clamp(Math.round(mobileTargetRef.current), 0, count - 1);
        focusMobile(snapped);
      }
    },
    [isDesktop, count, activeMobileIndex, focusMobile, selectedIndex]
  );

  const show3D = mounted && !contextLost;

  return (
    <div
      ref={sectionRef}
      style={{
        position: 'relative',
        minHeight: isDesktop ? '100svh' : 'auto',
        background:
          'radial-gradient(ellipse at 50% 44%, rgba(232,232,230,0.045) 0%, #050505 56%, #050505 100%)',
        color: '#f4f4f2',
        overflow: 'hidden',
        padding: isDesktop
          ? 'clamp(76px, 9.5vw, 114px) var(--rb-pad-x) clamp(52px, 6.5vw, 80px)'
          : 'clamp(56px, 10vw, 80px) var(--rb-pad-x) clamp(44px, 8vw, 64px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: isDesktop ? 'clamp(24px, 3.5vw, 42px)' : 18,
        borderTop: '1px solid rgba(244,244,242,0.08)',
      }}
    >
      {/* Centered minimal exhibition intro */}
      <header
        style={{
          position: 'relative',
          zIndex: 5,
          maxWidth: 920,
          margin: '0 auto',
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <h2
          className="rb-light-sweep-title"
          style={{
            margin: 0,
            fontSize: 'clamp(2.25rem, 5.4vw, 4.9rem)',
            fontWeight: 500,
            letterSpacing: '-0.048em',
            lineHeight: 0.94,
            textTransform: 'uppercase',
          }}
        >
          PRECISION CRAFT
          <br />
          <span className="rb-serif" style={{ fontWeight: 400, textTransform: 'none' }}>
            across every layer.
          </span>
        </h2>

        <p
          style={{
            margin: '16px auto 0',
            fontSize: 'clamp(14px, 1.25vw, 17px)',
            color: 'rgba(244,244,242,0.6)',
            letterSpacing: '-0.01em',
          }}
        >
          Five disciplines. One uncompromising standard.
        </p>
      </header>

      {/* Real 3D Optical Glass Exhibition on BOTH Desktop AND Mobile */}
      {show3D ? (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{
            position: 'relative',
            zIndex: 3,
            width: '100vw',
            marginLeft: 'calc(var(--rb-pad-x) * -1)',
            height: isDesktop ? 'clamp(460px, 64svh, 640px)' : 'clamp(420px, 60svh, 520px)',
            touchAction: isDesktop ? 'auto' : 'pan-y',
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
        >
          <GlassErrorBoundary
            fallback={
              <MobileGlassExhibition
                disciplines={disciplines}
                selectedIndex={selectedIndex}
                onSelect={handleSelect}
              />
            }
          >
            <Canvas
              frameloop={canvasActive ? 'always' : 'demand'}
              dpr={isSoftwareGl ? 1 : [1, 1.5]}
              camera={{ position: [0, 0.1, isDesktop ? 9.4 : 6.75], fov: isDesktop ? 36 : 42, near: 0.5, far: 30 }}
              gl={{
                antialias: !isSoftwareGl,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.12,
              }}
              onCreated={({ gl }) => {
                const canvas = gl.domElement;
                const onLost = (e: Event) => {
                  e.preventDefault();
                  setContextLost(true);
                };
                canvas.addEventListener('webglcontextlost', onLost, { once: true });
                canvas.addEventListener('webglcontextrestored', () => setContextLost(false));
              }}
              onPointerMissed={() => {
                if (dragDistRef.current > 12) return;
                setHoveredIndex(null);
                setSelectedIndex(null);
              }}
            >
              <ExhibitionScene
                disciplines={disciplines}
                isDesktop={isDesktop}
                mobileOffsetRef={mobileOffsetRef}
                mobileTargetRef={mobileTargetRef}
                activeMobileIndex={activeMobileIndex}
                hoveredIndex={hoveredIndex}
                selectedIndex={selectedIndex}
                revealRef={revealRef}
                reducedMotion={reducedMotion}
                isSoftwareGl={isSoftwareGl}
                dragDistRef={dragDistRef}
                onHover={setHoveredIndex}
                onSelect={handleSelect}
                onFocusMobile={focusMobile}
              />
            </Canvas>
          </GlassErrorBoundary>
        </div>
      ) : (
        <MobileGlassExhibition
          disciplines={disciplines}
          selectedIndex={selectedIndex}
          onSelect={handleSelect}
        />
      )}

      {/* Minimal footer hint + sleek mobile 3D selector dots */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        {!isDesktop && show3D && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              type="button"
              aria-label="Previous discipline"
              onClick={() => focusMobile(activeMobileIndex - 1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: '1px solid rgba(216,216,216,0.24)',
                background: 'rgba(12,12,14,0.85)',
                color: '#f4f4f2',
                fontSize: 16,
                lineHeight: 1,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              ‹
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {disciplines.slice(0, 5).map((d, idx) => {
                const active = activeMobileIndex === idx;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-label={`View ${d.title}`}
                    onClick={() => focusMobile(idx)}
                    style={{
                      width: active ? 22 : 7,
                      height: 7,
                      borderRadius: 999,
                      border: 'none',
                      padding: 0,
                      background: active ? '#f4f4f2' : 'rgba(216,216,216,0.32)',
                      transition: 'width 260ms cubic-bezier(0.16, 1, 0.3, 1), background-color 220ms ease',
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Next discipline"
              onClick={() => focusMobile(activeMobileIndex + 1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: '1px solid rgba(216,216,216,0.24)',
                background: 'rgba(12,12,14,0.85)',
                color: '#f4f4f2',
                fontSize: 16,
                lineHeight: 1,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              ›
            </button>
          </div>
        )}

        <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.22em', color: 'rgba(216,216,216,0.5)' }}>
          {selectedIndex !== null
            ? 'TAP CARD OR OUTSIDE TO RETURN'
            : isDesktop
              ? 'EXPLORE EACH LAYER'
              : 'SWIPE · TAP GLASS TO INSPECT'}
        </span>
      </div>
    </div>
  );
}
