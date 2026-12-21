'use client';

import { useAnatomyStore } from '@/store/useAnatomyStore';
import { currentLook } from '@/lib/backgrounds';

/**
 * Medical studio-style PBR lighting setup.
 * Three directional lights + ambient for even, professional illumination.
 */
export default function SceneLighting() {
  const { ambient } = useAnatomyStore(currentLook);
  return (
    <>
      {/* Ambient fill light */}
      <ambientLight intensity={ambient} color="#b8c9e0" />

      {/* Key light (front-right, slightly above) */}
      <directionalLight
        position={[100, 150, 100]}
        intensity={1.0}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={500}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={200}
        shadow-camera-bottom={-100}
      />

      {/* Fill light (front-left) */}
      <directionalLight
        position={[-80, 100, 80]}
        intensity={0.6}
        color="#e0e8ff"
      />

      {/* Back/rim light */}
      <directionalLight
        position={[0, 80, -120]}
        intensity={0.4}
        color="#a0b0d0"
      />

      {/* Top light for even coverage */}
      <directionalLight
        position={[0, 200, 0]}
        intensity={0.3}
        color="#ffffff"
      />
    </>
  );
}
