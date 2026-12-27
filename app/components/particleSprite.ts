import * as THREE from 'three';

/**
 * Shared metallic silver/white particle sprite texture used by both
 * UnexpectedSculptureInterlude and FooterWordmark3D so the sculpture's
 * dissolving particles match the footer particle universe identically.
 */
export function createMetallicParticleSprite(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const g = ctx.createRadialGradient(half, half, 0.5, half, half, half);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.22, 'rgba(232, 236, 245, 0.92)');
    g.addColorStop(0.52, 'rgba(154, 162, 178, 0.28)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
