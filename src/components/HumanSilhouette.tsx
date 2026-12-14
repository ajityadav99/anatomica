'use client';

import { useMemo, useRef, useEffect, useState, Suspense } from 'react';
import * as THREE from 'three';
import { useLoader, useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { attachDracoLoader } from './dracoLoader';
import { AT_SCALE, AT_POSITION } from './anatomicaTransforms';

/**
 * ANATOMICA — Human Body Skin Layer (v4 — High-Quality GLB)
 *
 * Renders the body as a translucent "skin" envelope around the skeleton.
 * Uses the high-quality VH_M/F_Skin.glb models with optimised non-uniform
 * scaling to align with the BP3D skeleton in Anatomica coordinate space.
 *
 * MATERIAL
 * ────────
 * Cool grey/white matte with subtle edge shadows — matching BioDigital
 * Human reference style.  NO warm peach tones.
 *
 * OPACITY
 * ───────
 * The toolbar slider drives skinOpacity in the store (0 → 1).
 *   0 %  = fully invisible  (opacity 0, group hidden)
 *   100% = fully opaque      (opacity 1, solid body, no transmission)
 *
 * ALIGNMENT
 * ─────────
 * MALE (v5): /models/skin/male.glb is built by tools/preprocess-skin.mjs
 * from Z-Anatomy's "Regions of human body" surface — the same cadaver as
 * the skeleton and muscles — so it uses the shared AT transform and fits
 * exactly. It carries three meshes: `skin`, `genitals` and `underwear`.
 * Modesty mode (store.modestyMode, on by default) shows the underwear and
 * hides the genital skin.
 *
 * FEMALE (legacy): VH_F_Skin.glb is in a normalised ≈±1 coordinate space.
 * To align with the Anatomica skeleton (cm, Y-up, pelvis at Y≈0):
 *   scaleX = 78.6  (arms slightly compressed to match skeleton pose)
 *   scaleY = 92.5  (height-matched with 3% padding)
 *   scaleZ = 101.7 (depth expanded for rib-cage coverage)
 *   offset = [0.1, −4.6, 0.7]  (centre-aligns with skeleton)
 *
 * Depth integration:
 *   - Internal systems: renderOrder 0, depthWrite true
 *   - Skin edge glow:   renderOrder 9, depthWrite false
 *   - Skin glass:       renderOrder 10, depthWrite false
 */

// ─── RENDER ORDER CONSTANTS ─────────────────────────────────────────
export const RENDER_ORDER = {
  INTERNAL: 0,
  SKIN_EDGE: 9,
  SKIN_GLASS: 10,
} as const;

// ─── SKIN MODEL URLS ────────────────────────────────────────────────
const SKIN_URLS = {
  male: '/models/skin/male.glb',
  female: '/models/VH_F_Skin.glb',
} as const;

// ─── ALIGNMENT PARAMETERS ───────────────────────────────────────────
// Derived from bounding-box analysis of VH_M/F_Skin.glb vs skeleton.
interface SkinTransform {
  scale: [number, number, number];
  offset: [number, number, number];
}

const SKIN_TRANSFORM: Record<'male' | 'female', SkinTransform> = {
  male: {
    // Z-Anatomy surface in metres — same transform as every other system.
    scale: AT_SCALE,
    offset: AT_POSITION,
  },
  female: {
    // VH_F_Skin normalised bounds: X[−0.490,0.478] Y[−0.795,0.872] Z[−0.223,0.107]
    // Shorter, narrower, deeper pelvis offset
    scale: [86.3, 101.5, 111.7],
    offset: [0.6, -8.5, 6.9],
  },
};

// ─── SKIN MATERIALS (Grey / White — BioDigital Human style) ─────────

function createSkinMaterials() {
  // Cool grey/white matte — subtle edge shadows, anatomical reference look
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0.78, 0.80, 0.82),   // light cool grey
    transparent: true,
    opacity: 0.18,
    roughness: 0.7,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    transmission: 0.35,
    thickness: 3.5,
    ior: 1.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: true,
    envMapIntensity: 0.2,
    attenuationColor: new THREE.Color(0.7, 0.72, 0.75),
    attenuationDistance: 10.0,
  });

  const edge = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0.55, 0.58, 0.62),    // darker cool grey for edge
    transparent: true,
    opacity: 0.06,
    roughness: 0.6,
    metalness: 0.0,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
  });

  return { glass, edge };
}

// Plain matte fabric for the modesty underwear.
function createUnderwearMaterial() {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2b3a55'),
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

// ─── SKIN MODEL COMPONENT ───────────────────────────────────────────

function SkinModel({
  url,
  visible,
  transform,
}: {
  url: string;
  visible: boolean;
  transform: SkinTransform;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const glassMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const edgeMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  // Load failures are handled by the ModelErrorBoundary in Viewport3D.
  // (useLoader's 4th argument is an onProgress callback, not onError.)
  const gltf = useLoader(GLTFLoader, url, attachDracoLoader);
  const underwearMaterial = useMemo(() => createUnderwearMaterial(), []);
  // Meshes toggled by modesty mode (only present in the male Z-Anatomy skin).
  const underwearRef = useRef<THREE.Object3D[]>([]);
  const genitalRef = useRef<THREE.Object3D[]>([]);

  const { glassMaterial, edgeMaterial } = useMemo(() => {
    const { glass, edge } = createSkinMaterials();
    glassMaterialRef.current = glass;
    edgeMaterialRef.current = edge;
    return { glassMaterial: glass, edgeMaterial: edge };
  }, []);

  useEffect(() => {
    if (!gltf || !groupRef.current) return;

    const scene = gltf.scene.clone(true);

    // Apply non-uniform scale + offset to align with skeleton
    const [sx, sy, sz] = transform.scale;
    const [ox, oy, oz] = transform.offset;
    scene.scale.set(sx, sy, sz);
    scene.position.set(ox, oy, oz);

    underwearRef.current = [];
    genitalRef.current = [];
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = false;
        child.receiveShadow = false;
        if (child.name === 'underwear') {
          child.material = underwearMaterial;
          child.renderOrder = RENDER_ORDER.SKIN_EDGE - 1;
          underwearRef.current.push(child);
        } else {
          child.material = glassMaterial;
          child.renderOrder = RENDER_ORDER.SKIN_GLASS;
          if (child.name === 'genitals') genitalRef.current.push(child);
        }
      }
    });

    // Edge glow shell — slightly larger, back-face only (no underwear)
    const edgeScene = scene.clone(true);
    const edgeUnderwear: THREE.Object3D[] = [];
    edgeScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.name === 'underwear') { edgeUnderwear.push(child); return; }
        child.material = edgeMaterial;
        child.renderOrder = RENDER_ORDER.SKIN_EDGE;
        if (child.name === 'genitals') genitalRef.current.push(child);
      }
    });
    edgeUnderwear.forEach((m) => m.removeFromParent());
    edgeScene.scale.set(sx * 1.003, sy * 1.003, sz * 1.003);

    // Replace children
    while (groupRef.current.children.length > 0) {
      groupRef.current.remove(groupRef.current.children[0]);
    }
    groupRef.current.add(scene);
    groupRef.current.add(edgeScene);
  }, [gltf, glassMaterial, edgeMaterial, underwearMaterial, transform]);

  // ── Dynamic opacity from store (0 → 1 maps to fully invisible → fully opaque) ──
  useFrame(() => {
    const { skinOpacity, modestyMode } = useAnatomyStore.getState();
    for (const m of underwearRef.current) m.visible = modestyMode;
    for (const m of genitalRef.current) m.visible = !modestyMode;
    const glass = glassMaterialRef.current;
    const edge = edgeMaterialRef.current;
    if (!glass || !edge || !groupRef.current) return;

    // Hide completely when opacity is essentially zero
    groupRef.current.visible = visible && skinOpacity > 0.005;

    // ── GLASS MATERIAL: smooth ramp from ghost to solid ──
    // t = 0: invisible
    // t ≈ 0.18: default semi-transparent (bones clearly visible)
    // t = 0.5: translucent (bones faintly visible)
    // t = 1.0: fully opaque solid skin
    const t = skinOpacity;

    // Opacity: linear ramp 0→1
    glass.opacity = t;

    // Transmission: high when transparent, zero when opaque
    glass.transmission = Math.max(0, 0.35 * (1 - t));

    // Thickness: thinner when more opaque (less internal refraction)
    glass.thickness = 3.5 * Math.max(0.1, 1 - t * 0.8);

    // At full opacity, switch to solid rendering
    if (t > 0.95) {
      glass.transparent = true; // keep true to avoid render order issues
      glass.depthWrite = true;  // solid objects write to depth
    } else {
      glass.transparent = true;
      glass.depthWrite = false;
    }

    // Colour stays cool grey throughout, just slightly warmer at high opacity
    glass.color.setRGB(
      0.78 + t * 0.04,   // very subtle warm shift
      0.80 + t * 0.02,
      0.82 - t * 0.02,
    );

    glass.roughness = 0.7 + t * 0.15;
    glass.clearcoat = 0.08 * (1 - t * 0.7);
    glass.envMapIntensity = 0.2 + t * 0.1;
    glass.needsUpdate = true;

    // Edge: subtle at low opacity, fades out at high opacity
    edge.opacity = t < 0.5 ? t * 0.15 : Math.max(0, 0.08 * (1 - (t - 0.5) * 2));
    edge.needsUpdate = true;
  });

  return <group ref={groupRef} visible={visible} />;
}

// ─── FALLBACK PROCEDURAL SILHOUETTE (capsules) ──────────────────────

function FallbackSilhouette({ gender }: { gender: 'male' | 'female' }) {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const mesh = useMemo(() => {
    const m = gender === 'male';
    const group = new THREE.Group();
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0.78, 0.80, 0.82),
      transparent: true,
      opacity: 0.18,
      roughness: 0.7,
      metalness: 0.0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.5,
      transmission: 0.35,
      thickness: 3.5,
      ior: 1.38,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: true,
      envMapIntensity: 0.2,
    });
    materialRef.current = material;

    const add = (geo: THREE.BufferGeometry, y: number, x = 0, z = 0) => {
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y, z);
      mesh.renderOrder = RENDER_ORDER.SKIN_GLASS;
      group.add(mesh);
    };

    add(new THREE.CapsuleGeometry(m ? 16 : 14, m ? 40 : 35, 16, 32), 25);
    const headGeo = new THREE.SphereGeometry(m ? 9 : 8.5, 32, 32);
    headGeo.scale(1, 1.15, 1.05);
    add(headGeo, 68);
    add(new THREE.CylinderGeometry(m ? 5.5 : 4.5, m ? 6 : 5, 8, 16), 56);

    for (const side of [-1, 1]) {
      add(new THREE.CapsuleGeometry(m ? 4.5 : 3.5, 24, 8, 16), 33, side * (m ? 22 : 18));
      add(new THREE.CapsuleGeometry(m ? 3.5 : 2.8, 22, 8, 16), 5, side * (m ? 23 : 19), 1);
      const handGeo = new THREE.BoxGeometry(m ? 5 : 4, m ? 10 : 9, m ? 2.5 : 2);
      handGeo.translate(0, -5, 0);
      add(handGeo, -10, side * (m ? 23.5 : 19.5), 2);
      add(new THREE.CapsuleGeometry(m ? 8 : 8.5, 32, 8, 16), -25, side * (m ? 9 : 10));
      add(new THREE.CapsuleGeometry(m ? 5 : 4.5, 30, 8, 16), -62, side * (m ? 9 : 10));
      const footGeo = new THREE.BoxGeometry(m ? 7 : 6, 4, m ? 18 : 16);
      footGeo.translate(0, 0, 4);
      add(footGeo, -82, side * (m ? 9 : 10));
    }

    return group;
  }, [gender]);

  useFrame(() => {
    const skinOpacity = useAnatomyStore.getState().skinOpacity;
    const mat = materialRef.current;
    if (!mat || !groupRef.current) return;
    groupRef.current.visible = skinOpacity > 0.005;
    mat.opacity = skinOpacity;
    mat.transmission = Math.max(0, 0.35 * (1 - skinOpacity));
    if (skinOpacity > 0.95) {
      mat.depthWrite = true;
    } else {
      mat.depthWrite = false;
    }
    mat.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      <primitive object={mesh} />
    </group>
  );
}

// ─── LOADING INDICATOR ──────────────────────────────────────────────

function LoadingIndicator() {
  return (
    <mesh position={[0, 40, 0]}>
      <ringGeometry args={[8, 10, 32]} />
      <meshBasicMaterial color="#4a9eff" transparent opacity={0.3} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ─── MODEL AVAILABILITY CHECK ───────────────────────────────────────

type ModelStatus = 'loading' | 'available' | 'fallback';

function useModelStatus(gender: 'male' | 'female'): ModelStatus {
  const [status, setStatus] = useState<ModelStatus>('loading');

  useEffect(() => {
    let cancelled = false;

    async function probe() {
      try {
        const res = await fetch(SKIN_URLS[gender], { method: 'HEAD' });
        if (!cancelled && res.ok) {
          setStatus('available');
          return;
        }
      } catch { /* continue */ }

      if (!cancelled) setStatus('fallback');
    }

    probe();
    return () => { cancelled = true; };
  }, [gender]);

  return status;
}

// ─── MAIN COMPONENT ─────────────────────────────────────────────────

export default function HumanSilhouette() {
  const gender = useAnatomyStore((s) => s.gender);
  const maleStatus = useModelStatus('male');
  const femaleStatus = useModelStatus('female');

  const feetY = AT_POSITION[1]; // Z-Anatomy soles sit at y = 0 before the AT offset

  return (
    <group>
      {/* Male skin */}
      {maleStatus === 'loading' && gender === 'male' && <LoadingIndicator />}
      {maleStatus === 'available' && (
        <Suspense fallback={<LoadingIndicator />}>
          <SkinModel
            url={SKIN_URLS.male}
            visible={gender === 'male'}
            transform={SKIN_TRANSFORM.male}
          />
        </Suspense>
      )}
      {maleStatus === 'fallback' && gender === 'male' && (
        <FallbackSilhouette gender="male" />
      )}

      {/* Female skin */}
      {femaleStatus === 'loading' && gender === 'female' && <LoadingIndicator />}
      {femaleStatus === 'available' && (
        <Suspense fallback={<LoadingIndicator />}>
          <SkinModel
            url={SKIN_URLS.female}
            visible={gender === 'female'}
            transform={SKIN_TRANSFORM.female}
          />
        </Suspense>
      )}
      {femaleStatus === 'fallback' && gender === 'female' && (
        <FallbackSilhouette gender="female" />
      )}

      {/* Ground grid */}
      <gridHelper
        args={[200, 20, '#1a3a5c', '#0d1f33']}
        position={[0, feetY, 0]}
      />
    </group>
  );
}
