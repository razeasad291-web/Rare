import * as THREE from 'three';

export type GlyphLetter = 'R' | 'A' | 'E' | 'B' | 'U' | 'I' | 'L' | 'D';

const DEFAULT_EXTRUDE: THREE.ExtrudeGeometryOptions = {
  depth: 0.46,
  curveSegments: 28,
  bevelEnabled: true,
  bevelSegments: 10,
  steps: 1,
  bevelSize: 0.048,
  bevelThickness: 0.082,
};

/**
 * Shared procedural architectural display glyphs with deep, multi-segment
 * bevels engineered to catch razor-sharp mirror-chrome specular highlights.
 * Zero external font JSON or GLB fetch dependencies.
 */
export function createChromeGlyphGeometry(
  letter: GlyphLetter,
  overrides?: Partial<THREE.ExtrudeGeometryOptions>
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();

  switch (letter) {
    case 'R': {
      shape.moveTo(-0.56, -0.78);
      shape.lineTo(-0.2, -0.78);
      shape.lineTo(-0.2, -0.14);
      shape.lineTo(0.06, -0.14);
      shape.lineTo(0.32, -0.78);
      shape.lineTo(0.7, -0.78);
      shape.lineTo(0.36, -0.04);
      shape.bezierCurveTo(0.6, 0.08, 0.66, 0.3, 0.64, 0.46);
      shape.bezierCurveTo(0.6, 0.69, 0.37, 0.78, 0.05, 0.78);
      shape.lineTo(-0.56, 0.78);
      shape.closePath();

      const hole = new THREE.Path();
      hole.moveTo(-0.2, 0.14);
      hole.lineTo(0.06, 0.14);
      hole.bezierCurveTo(0.24, 0.14, 0.3, 0.24, 0.3, 0.36);
      hole.bezierCurveTo(0.3, 0.47, 0.22, 0.51, 0.06, 0.51);
      hole.lineTo(-0.2, 0.51);
      hole.closePath();
      shape.holes.push(hole);
      break;
    }

    case 'A': {
      shape.moveTo(-0.68, -0.78);
      shape.lineTo(-0.33, -0.78);
      shape.lineTo(-0.2, -0.34);
      shape.lineTo(0.2, -0.34);
      shape.lineTo(0.33, -0.78);
      shape.lineTo(0.68, -0.78);
      shape.lineTo(0.19, 0.78);
      shape.lineTo(-0.19, 0.78);
      shape.closePath();

      const hole = new THREE.Path();
      hole.moveTo(-0.12, -0.06);
      hole.lineTo(0.12, -0.06);
      hole.lineTo(0, 0.39);
      hole.closePath();
      shape.holes.push(hole);
      break;
    }

    case 'E': {
      shape.moveTo(-0.52, -0.78);
      shape.lineTo(0.56, -0.78);
      shape.lineTo(0.56, -0.47);
      shape.lineTo(-0.16, -0.47);
      shape.lineTo(-0.16, -0.14);
      shape.lineTo(0.44, -0.14);
      shape.lineTo(0.44, 0.14);
      shape.lineTo(-0.16, 0.14);
      shape.lineTo(-0.16, 0.47);
      shape.lineTo(0.56, 0.47);
      shape.lineTo(0.56, 0.78);
      shape.lineTo(-0.52, 0.78);
      shape.closePath();
      break;
    }

    case 'B': {
      shape.moveTo(-0.56, -0.78);
      shape.lineTo(0.15, -0.78);
      shape.bezierCurveTo(0.5, -0.78, 0.67, -0.58, 0.67, -0.34);
      shape.bezierCurveTo(0.67, -0.14, 0.52, 0.01, 0.35, 0.05);
      shape.bezierCurveTo(0.51, 0.13, 0.6, 0.28, 0.6, 0.44);
      shape.bezierCurveTo(0.6, 0.66, 0.42, 0.78, 0.09, 0.78);
      shape.lineTo(-0.56, 0.78);
      shape.closePath();

      const h1 = new THREE.Path();
      h1.moveTo(-0.2, -0.51);
      h1.lineTo(0.1, -0.51);
      h1.bezierCurveTo(0.28, -0.51, 0.34, -0.43, 0.34, -0.32);
      h1.bezierCurveTo(0.34, -0.2, 0.26, -0.12, 0.1, -0.12);
      h1.lineTo(-0.2, -0.12);
      h1.closePath();

      const h2 = new THREE.Path();
      h2.moveTo(-0.2, 0.16);
      h2.lineTo(0.08, 0.16);
      h2.bezierCurveTo(0.22, 0.16, 0.28, 0.24, 0.28, 0.34);
      h2.bezierCurveTo(0.28, 0.44, 0.2, 0.51, 0.08, 0.51);
      h2.lineTo(-0.2, 0.51);
      h2.closePath();

      shape.holes.push(h1, h2);
      break;
    }

    case 'U': {
      shape.moveTo(-0.56, 0.78);
      shape.lineTo(-0.2, 0.78);
      shape.lineTo(-0.2, -0.18);
      shape.bezierCurveTo(-0.2, -0.4, -0.1, -0.49, 0, -0.49);
      shape.bezierCurveTo(0.1, -0.49, 0.2, -0.4, 0.2, -0.18);
      shape.lineTo(0.2, 0.78);
      shape.lineTo(0.56, 0.78);
      shape.lineTo(0.56, -0.16);
      shape.bezierCurveTo(0.56, -0.58, 0.32, -0.8, 0, -0.8);
      shape.bezierCurveTo(-0.32, -0.8, -0.56, -0.58, -0.56, -0.16);
      shape.closePath();
      break;
    }

    case 'I': {
      shape.moveTo(-0.19, -0.78);
      shape.lineTo(0.19, -0.78);
      shape.lineTo(0.19, 0.78);
      shape.lineTo(-0.19, 0.78);
      shape.closePath();
      break;
    }

    case 'L': {
      shape.moveTo(-0.48, -0.78);
      shape.lineTo(0.52, -0.78);
      shape.lineTo(0.52, -0.46);
      shape.lineTo(-0.12, -0.46);
      shape.lineTo(-0.12, 0.78);
      shape.lineTo(-0.48, 0.78);
      shape.closePath();
      break;
    }

    case 'D': {
      shape.moveTo(-0.58, -0.78);
      shape.lineTo(0.06, -0.78);
      shape.bezierCurveTo(0.49, -0.78, 0.68, -0.46, 0.68, 0);
      shape.bezierCurveTo(0.68, 0.46, 0.49, 0.78, 0.06, 0.78);
      shape.lineTo(-0.58, 0.78);
      shape.closePath();

      const hole = new THREE.Path();
      hole.moveTo(-0.22, -0.47);
      hole.lineTo(0.04, -0.47);
      hole.bezierCurveTo(0.26, -0.47, 0.33, -0.28, 0.33, 0);
      hole.bezierCurveTo(0.33, 0.28, 0.26, 0.47, 0.04, 0.47);
      hole.lineTo(-0.22, 0.47);
      hole.closePath();
      shape.holes.push(hole);
      break;
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, { ...DEFAULT_EXTRUDE, ...overrides });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Advance width helper for crisp optical kerning of extruded 3D words */
export const GLYPH_ADVANCE: Record<GlyphLetter, number> = {
  R: 1.44,
  A: 1.46,
  E: 1.28,
  B: 1.42,
  U: 1.34,
  I: 0.68,
  L: 1.16,
  D: 1.46,
};

/** Detect software WebGL renderers (SwiftShader / llvmpipe / WARP) for cost tuning only */
export function detectSoftwareGl(): boolean {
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

/**
 * Procedural fine horizontal brushed-metal roughness & bump texture (linear space).
 * Adds micro-scale tonal variation to mirror chrome so surfaces read as precision-
 * machined luxury metal rather than sterile flat CG silver.
 */
export function createBrushedChromeRoughnessMap(size = 256, contrast = 0.22): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const base = 24;
  ctx.fillStyle = `rgb(${base}, ${base}, ${base})`;
  ctx.fillRect(0, 0, size, size);

  // Fine directional machining striations
  for (let y = 0; y < size; y++) {
    const seed = Math.sin(y * 12.9898 + 78.233) * 43758.5453;
    const frac = seed - Math.floor(seed);
    const wave = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 10);
    const val = Math.round(base + (frac * 0.72 + wave * 0.28) * 255 * contrast);
    ctx.fillStyle = `rgb(${val}, ${val}, ${val})`;
    ctx.fillRect(0, y, size, 1);
  }

  // Subtle soft longitudinal gradient polish bands so speculars roll smoothly
  for (let i = 0; i < 18; i++) {
    const s = Math.sin(i * 41.3 + 3.1) * 43758.5453;
    const f = s - Math.floor(s);
    const y = f * size;
    const h = 4 + (i % 5) * 4;
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, `rgba(255,255,255,${(0.03 + (i % 3) * 0.015).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, size, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 1.8);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Shared monochromatic luxury automotive chrome palette tokens */
export const CHROME_PALETTE = {
  mirror: '#d2d6dc',
  smoked: '#9ca1aa',
  gunmetal: '#5b6068',
  graphite: '#1d1f23',
  obsidian: '#0b0b0d',
} as const;

