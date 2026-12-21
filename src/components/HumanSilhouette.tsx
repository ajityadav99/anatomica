'use client';

import { useMemo, useRef, useEffect, useState, Suspense } from 'react';
import * as THREE from 'three';
import { useLoader, useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore, SKIN_MAX_OPACITY } from '@/store/useAnatomyStore';
import { currentLook } from '@/lib/backgrounds';
import { SKIN_GROUP } from '@/lib/bodyParts';
import { attachDracoLoader } from './dracoLoader';
import { AT_SCALE, AT_POSITION } from './anatomicaTransforms';

/**
 * ANATOMICA — Human Body Skin Layer (v5 — Z-Anatomy fitted skin)
 *
 * Renders the body as a translucent "skin" envelope around the skeleton.
 *
 * MATERIAL
 * ────────
 * Cool grey/white matte with subtle edge shadows — matching BioDigital
 * Human reference style.  NO warm peach tones.
 *
 * OPACITY
 * ───────
 * The toolbar slider drives skinOpacity in the store (0 → 1, shown as
 * 0–100 %). The skin is drawn at skinOpacity × SKIN_MAX_OPACITY, so it is
 * never more than half-opaque and the anatomy underneath always shows.
 *   0 %   = fully invisible (opacity 0, group hidden)
 *   100 % = half-opaque     (opacity 0.5)
 *
 * ALIGNMENT
 * ─────────
 * Both skins (v5) are built by tools/preprocess-skin.mjs from Z-Anatomy's
 * "Regions of human body" surface — the same cadaver as the skeleton and
 * muscles — so they use the shared AT transform and fit exactly. The female
 * skin is the same surface with smooth outward shaping (breasts, hips) and a
 * simplified genital surface. Each GLB carries three meshes: `skin`,
 * `genitals` and `underwear` (sports-style garments). Modesty mode (store.modestyMode, off by
 * default) shows the underwear and hides the genital skin.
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
  female: '/models/skin/female.glb',
} as const;

// ─── ALIGNMENT PARAMETERS ───────────────────────────────────────────
// Z-Anatomy surfaces in metres — same transform as every other system.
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
    scale: AT_SCALE,
    offset: AT_POSITION,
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

// Sports-style underwear: see-through navy fabric (the anatomy underneath
// stays visible), a wide light elastic band with two accent stripes, folded
// hems with contrast stitching and a flatlock pouch seam on the boxers.
// The pattern comes from the mesh's `_garment` attribute, baked by
// tools/preprocess-skin.mjs: x = distance into the band, y = distance to the
// nearest other opening, z = position across the seam strip (−w..w; 30 on
// plain fabric), w = band width (all cm). Drawing it per pixel from those
// values keeps every line crisp. The far side of a garment (its back faces)
// is drawn fainter, so it doesn't clutter the view through the fabric.
const GARMENT_COLORS = {
  fabric: new THREE.Color('#2f4f8f'),
  band: new THREE.Color('#e9eef5'),
  accent: new THREE.Color('#22d3ee'),
  stitch: new THREE.Color('#c9d6ec'),
};

function createUnderwearMaterial() {
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.75,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFabric = { value: GARMENT_COLORS.fabric };
    shader.uniforms.uBand = { value: GARMENT_COLORS.band };
    shader.uniforms.uAccent = { value: GARMENT_COLORS.accent };
    shader.uniforms.uStitch = { value: GARMENT_COLORS.stitch };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 _garment;\nvarying vec4 vGarment;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGarment = _garment;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec4 vGarment;
uniform vec3 uFabric;
uniform vec3 uBand;
uniform vec3 uAccent;
uniform vec3 uStitch;
// 1 where d < edge, anti-aliased over one pixel
float gInside(float d, float edge) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(edge - w, edge + w, d); }
// 1 on a line of half-width hw centred at distance at
float gLine(float d, float at, float hw) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(hw - w, hw + w, abs(d - at)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  float band = vGarment.x;
  float hem = vGarment.y;
  float seam = abs(vGarment.z);
  float strip = step(seam, 1.0); // 1 on the seam strip mesh, 0 on the fabric
  float bandWidth = vGarment.w;
  vec3 col = uFabric;
  float a = 0.55 * (1.0 - strip);
  // Folded hem: a denser 1 cm strip with a contrast stitch line
  float h = gInside(hem, 1.0);
  col = mix(col, uFabric * 0.7, h);
  a = mix(a, 0.75, h);
  float st = gLine(hem, 0.6, 0.05);
  col = mix(col, uStitch, st);
  a = mix(a, 0.9, st);
  // Flatlock seam: a dark seam with stitching on both sides
  float sm = gInside(seam, 0.3) * strip;
  col = mix(col, uFabric * 0.55, sm);
  a = mix(a, 0.8, sm);
  float ss = gLine(seam, 0.22, 0.035) * strip;
  col = mix(col, uStitch, ss);
  a = mix(a, 0.9, ss);
  // Elastic band (waistband / bra underband) with two accent stripes
  float b = gInside(band, bandWidth);
  col = mix(col, uBand, b);
  a = mix(a, 0.93, b);
  float stripes = clamp(gLine(band, 0.6, 0.14) + gLine(band, bandWidth - 0.6, 0.14), 0.0, 1.0) * b;
  col = mix(col, uAccent, stripes);
  // Far side of the garment: fainter and darker
  if (!gl_FrontFacing) { a *= 0.45; col *= 0.8; }
  diffuseColor = vec4(col, a * opacity);
}`,
      );
  };
  material.customProgramCacheKey = () => 'anatomica-garment-v2';
  return material;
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
          child.renderOrder = RENDER_ORDER.SKIN_GLASS + 1; // drawn over the skin glass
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

  // ── Dynamic opacity from store (0 → 1 maps to invisible → half-opaque) ──
  useFrame(() => {
    const { skinOpacity, modestyMode, explodeMode } = useAnatomyStore.getState();
    for (const m of underwearRef.current) m.visible = modestyMode;
    for (const m of genitalRef.current) m.visible = !modestyMode;
    const glass = glassMaterialRef.current;
    const edge = edgeMaterialRef.current;
    if (!glass || !edge || !groupRef.current) return;

    // Hide completely when opacity is essentially zero, or while the parts of
    // the body are spread out of it
    groupRef.current.visible = visible && skinOpacity > 0.005 && !explodeMode;

    // ── GLASS MATERIAL: smooth ramp from ghost to half-opaque ──
    // t = 0:   invisible (slider 0 %)
    // t = 0.3: the default (slider 60 %), anatomy clearly visible
    // t = 0.5: the most opaque the skin gets (slider 100 %)
    const t = skinOpacity * SKIN_MAX_OPACITY;

    glass.opacity = t;

    // Transmission: high when transparent, lower as it gets more opaque
    glass.transmission = Math.max(0, 0.35 * (1 - t));

    // Thickness: thinner when more opaque (less internal refraction)
    glass.thickness = 3.5 * Math.max(0.1, 1 - t * 0.8);

    // The colour suits the background, and gets slightly warmer at high opacity
    const [r, g, b] = currentLook(useAnatomyStore.getState()).skin;
    glass.color.setRGB(
      r + t * 0.04,   // very subtle warm shift
      g + t * 0.02,
      b - t * 0.02,
    );

    glass.roughness = 0.7 + t * 0.15;
    glass.clearcoat = 0.08 * (1 - t * 0.7);
    glass.envMapIntensity = 0.2 + t * 0.1;
    glass.needsUpdate = true;

    // Edge: subtle at low opacity, fades out at high opacity
    edge.opacity = t < 0.5 ? t * 0.15 : Math.max(0, 0.08 * (1 - (t - 0.5) * 2));
    edge.needsUpdate = true;
  });

  return <group ref={groupRef} name={SKIN_GROUP} visible={visible} />;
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
    const { skinOpacity, explodeMode } = useAnatomyStore.getState();
    const mat = materialRef.current;
    if (!mat || !groupRef.current) return;
    groupRef.current.visible = skinOpacity > 0.005 && !explodeMode;
    const t = skinOpacity * SKIN_MAX_OPACITY;
    mat.opacity = t;
    mat.transmission = Math.max(0, 0.35 * (1 - t));
    mat.needsUpdate = true;
  });

  return (
    <group ref={groupRef} name={SKIN_GROUP}>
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
  const explodeMode = useAnatomyStore((s) => s.explodeMode);
  const { floor } = useAnatomyStore(currentLook);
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

      {/* Ground grid (the parts spread down through it in the explode view) */}
      <gridHelper
        args={[200, 20, ...floor]}
        position={[0, feetY, 0]}
        visible={!explodeMode}
      />
    </group>
  );
}
