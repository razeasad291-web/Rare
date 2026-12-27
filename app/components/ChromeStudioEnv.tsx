'use client';

import { Environment, Lightformer } from '@react-three/drei';

/**
 * Architectural automotive-grade studio environment tuned for luxury mirror chrome.
 * Wide obsidian negative-fill louvers interleaved with narrow cool-white softbox
 * strips create deep reflective black pools, controlled platinum gradients, and
 * razor-clean specular edge falloff rather than flat grey or blown-out white.
 */
export default function ChromeStudioEnv({
  resolution = 256,
  variant = 'gallery',
}: {
  resolution?: number;
  variant?: 'gallery' | 'obsidian';
}) {
  const isObsidian = variant === 'obsidian';

  return (
    <Environment resolution={resolution} frames={1}>
      {/* Deep enclosing obsidian negative-fill chamber for authentic dark reflections */}
      <Lightformer
        intensity={0.015}
        position={[0, 0, 12]}
        scale={[34, 24, 1]}
        rotation={[0, Math.PI, 0]}
        color="#030304"
      />
      <Lightformer
        intensity={0.015}
        position={[0, 0, -12]}
        scale={[34, 24, 1]}
        rotation={[0, 0, 0]}
        color="#030304"
      />
      <Lightformer
        intensity={0.02}
        position={[0, -9, 0]}
        scale={[32, 32, 1]}
        rotation={[-Math.PI / 2, 0, 0]}
        color={isObsidian ? '#09090b' : '#26282d'}
      />

      {/* Primary overhead automotive light bank — broad soft platinum diffuser */}
      <Lightformer
        intensity={isObsidian ? 4.4 : 4.8}
        position={[0, 9.2, 1.5]}
        scale={[24, 2.6, 1]}
        rotation={[Math.PI / 2, 0, 0]}
        color="#f4f4f2"
      />
      {/* Secondary forward key ribbon — smooth gradient shoulder highlight */}
      <Lightformer
        intensity={isObsidian ? 2.9 : 3.2}
        position={[0, 5.8, 7.6]}
        scale={[19, 1.15, 1]}
        rotation={[Math.PI / 2.7, 0, 0]}
        color="#e9edf2"
      />

      {/* Sharp dark louvered contrast bands directly across eye-line horizon */}
      <Lightformer
        intensity={0.01}
        position={[0, 2.1, 9.2]}
        scale={[28, 2.9, 1]}
        rotation={[0, Math.PI, 0]}
        color="#020202"
      />
      <Lightformer
        intensity={0.01}
        position={[0, -1.9, 9.2]}
        scale={[28, 3.6, 1]}
        rotation={[0, Math.PI, 0]}
        color="#020202"
      />

      {/* Mid-horizon silver gradient bounce strips wrapping left & right flanks */}
      <Lightformer
        intensity={isObsidian ? 4.2 : 4.0}
        position={[-10.5, 0.8, 1.2]}
        scale={[22, 1.45, 1]}
        rotation={[0, Math.PI / 2, 0]}
        color="#dfe3e9"
      />
      <Lightformer
        intensity={isObsidian ? 1.05 : 1.4}
        position={[-10.5, -1.8, 0.6]}
        scale={[20, 2.4, 1]}
        rotation={[0, Math.PI / 2, 0]}
        color="#565b63"
      />

      <Lightformer
        intensity={isObsidian ? 3.4 : 3.6}
        position={[10.5, 1.4, 0.8]}
        scale={[22, 1.2, 1]}
        rotation={[0, -Math.PI / 2, 0]}
        color="#f0f2f5"
      />
      <Lightformer
        intensity={isObsidian ? 0.9 : 1.2}
        position={[10.5, -2.1, 1.2]}
        scale={[20, 2.2, 1]}
        rotation={[0, -Math.PI / 2, 0]}
        color="#474c54"
      />

      {/* Surgical crisp rim strip behind subject so bevel edges separate cleanly from black */}
      <Lightformer
        intensity={isObsidian ? 5.6 : 4.6}
        position={[0, 1.2, -10.8]}
        scale={[26, 1.05, 1]}
        rotation={[0, 0, 0]}
        color="#ffffff"
      />
      <Lightformer
        intensity={isObsidian ? 1.4 : 1.5}
        position={[0, -2.6, -10.4]}
        scale={[24, 1.6, 1]}
        rotation={[0, 0, 0]}
        color="#6a707a"
      />

      {/* Angled softbox accents so chamfered faces carry continuous brushed-silver sheen */}
      <Lightformer
        intensity={isObsidian ? 2.5 : 2.3}
        position={[-6.8, 4.4, 6.2]}
        scale={[2.6, 11.5, 1]}
        rotation={[0, Math.PI / 4, 0.34]}
        color="#f4f4f2"
      />
      <Lightformer
        intensity={isObsidian ? 1.7 : 1.8}
        position={[7.2, -3.2, 5.4]}
        scale={[11.5, 1.6, 1]}
        rotation={[-Math.PI / 3.2, -Math.PI / 4, -0.22]}
        color="#b8bec7"
      />

      {/* Subtle platinum floor horizon card for lower bevel depth without washing shadows */}
      <Lightformer
        intensity={isObsidian ? 0.55 : 0.95}
        position={[0, -6.2, 3.8]}
        scale={[18, 2.6, 1]}
        rotation={[-Math.PI / 2.4, 0, 0]}
        color="#4e5259"
      />
    </Environment>
  );
}
