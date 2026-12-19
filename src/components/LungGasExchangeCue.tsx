'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { respiratoryPhase, o2Uptake, co2Release } from '@/lib/respiratoryCycle';

/**
 * ANATOMICA — Lung gas-exchange cue (Phase 17, physiology)
 *
 * The subtle, whole-body counterpart to AlveolarExchangeInset: a soft shimmer
 * of O₂ (red) and CO₂ (teal) specks over each lung in the main scene, so the
 * gas exchange reads at body scale even without opening the magnified inset.
 * Brightness pulses with the breath (O₂ on inhalation, CO₂ on exhalation).
 *
 * Anchored to the lung-lobe centroids (GLB metre frame) and rendered inside
 * the shared AT_SCALE/ROTATION/POSITION group, so the specks sit on the lungs.
 * Gated on the respiratory system being enabled AND `oxygenExchangeEnabled`.
 */

// Lung-lobe centroids (metres, GLB frame) — averaged from lungs.glb.
const LUNG_CENTERS: [number, number, number][] = [
  [-0.0647, 1.29, 0.0055], // right lung
  [0.072, 1.285, 0.0016], // left lung
];
const PER_LUNG = 12; // half O₂, half CO₂
const SHELL_R = 0.04; // metres — spread around the lung centre
const SPECK_R = 0.004; // metres — speck radius

const O2_COLOR = '#ff2436';
const CO2_COLOR = '#23c9c9';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Speck {
  base: THREE.Vector3;
  dir: THREE.Vector3; // radial direction for the breath drift
  isO2: boolean;
  twinkle: number; // phase offset
}

export default function LungGasExchangeCue() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'respiratory')?.enabled ?? false,
  );
  const exchangeEnabled = useAnatomyStore((s) => s.oxygenExchangeEnabled);

  const specks = useMemo<Speck[]>(() => {
    const rnd = mulberry32(0x5eed);
    const out: Speck[] = [];
    for (const c of LUNG_CENTERS) {
      const center = new THREE.Vector3(c[0], c[1], c[2]);
      for (let i = 0; i < PER_LUNG; i++) {
        // random point on a shell around the lung centre
        const u = rnd() * 2 - 1;
        const theta = rnd() * Math.PI * 2;
        const r = SHELL_R * (0.5 + rnd() * 0.5);
        const s = Math.sqrt(1 - u * u);
        const dir = new THREE.Vector3(s * Math.cos(theta), u, s * Math.sin(theta));
        out.push({
          base: center.clone().addScaledVector(dir, r),
          dir,
          isO2: i % 2 === 0,
          twinkle: rnd() * Math.PI * 2,
        });
      }
    }
    return out;
  }, []);

  const geometry = useMemo(() => new THREE.SphereGeometry(SPECK_R, 6, 5), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.85 }),
    [],
  );
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colO2 = useMemo(() => new THREE.Color(O2_COLOR), []);
  const colCO2 = useMemo(() => new THREE.Color(CO2_COLOR), []);

  // Seed per-speck colours once (constant; only scale animates).
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < specks.length; i++) {
      mesh.setColorAt(i, specks[i].isO2 ? colO2 : colCO2);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [specks, colO2, colCO2]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    // Hidden in the explode view, where the lungs aren't in their normal place
    const show = enabled && exchangeEnabled && !useAnatomyStore.getState().explodeMode;
    if (!show) {
      if (mesh.visible) mesh.visible = false;
      return;
    }
    if (!mesh.visible) mesh.visible = true;

    const time = state.clock.elapsedTime;
    const phase = respiratoryPhase(Date.now() * 0.001);
    const o2Rate = o2Uptake(phase);
    const co2Rate = co2Release(phase);

    for (let i = 0; i < specks.length; i++) {
      const sp = specks[i];
      // O₂ specks drift slightly inward as the rate rises (uptake); CO₂ drift
      // outward (release). Tiny amplitude — this is a cue, not a focal point.
      const rate = sp.isO2 ? o2Rate : co2Rate;
      const drift = sp.isO2 ? -0.012 * rate : 0.012 * rate;
      dummy.position.copy(sp.base).addScaledVector(sp.dir, drift);
      const twinkle = 0.6 + 0.4 * Math.sin(time * 2 + sp.twinkle);
      dummy.scale.setScalar((0.35 + rate * 0.9) * twinkle);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!enabled) return null;

  return (
    <group
      name="lung-gas-exchange-cue"
      scale={AT_SCALE}
      rotation={AT_ROTATION}
      position={AT_POSITION}
    >
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, specks.length]}
        frustumCulled={false}
      />
    </group>
  );
}
