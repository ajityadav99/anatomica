'use client';

import { useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  INTEGUMENTARY_COLORS,
  SKIN_SAMPLE_PROFILES,
  type IntegumentaryKind,
  type IntegumentaryRegion,
} from '@/data/integumentaryMetadata';

/**
 * ANATOMICA — Integumentary System (Phase 11)
 *
 * Unlike every other system in Anatomica, the integumentary system has no
 * Z-Anatomy GLB source — skin is millimetres thick at body scale and
 * cannot be inspected meaningfully if rendered at true size. Instead this
 * component builds a **magnified cross-section "skin block"** procedurally
 * from Three.js primitives and places it beside the body.
 *
 *  ─────── BLOCK LAYOUT ────────────────────────────────────────────────
 *
 *   Y (up)
 *    │
 *    │ ┌─── Hair shaft (above the surface) ────┐
 *    │ │                                         │
 *    │ ├─ Epidermis (5 sub-slabs, top → bottom) ┤  ← clickable layers
 *    │ ├─ Papillary dermis (with capillary loops + Meissner)
 *    │ ├─ Reticular dermis (with sebaceous, sweat coil, follicle bulb,
 *    │ │                     arrector pili, Ruffini, arteriole, venule)
 *    │ ├─ Hypodermis (subcutaneous fat lobules + Pacinian corpuscle +
 *    │ │              deep cutaneous plexus)
 *    │ │
 *    └────────────────────────────────────────────────────────────────►
 *                                                                X (right)
 *
 *  ─────── PLACEMENT ───────────────────────────────────────────────────
 *
 * The block lives at world-space (BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y, 0),
 * which puts it to the right of the body in the Anatomica frame (cm,
 * Y-up, pelvis at Y = 0). A floating "Skin sample · <site>" label hovers
 * above it so the user knows the block is the magnified inset, not part
 * of the body geometry.
 *
 *  ─────── INTERACTION ─────────────────────────────────────────────────
 *
 * Every clickable structure is a Three.js Mesh whose `userData.integumentaryId`
 * holds a slug matching an entry in `integumentaryMetadata.ts`. Click /
 * hover wire the existing store slices (selected/hovered/hidden/isolated)
 * exactly the way the kidney/heart/lung renderers do — so the InfoPanel,
 * hover tooltip, eye-toggles and isolate button "just work".
 *
 *  ─────── PROFILES ────────────────────────────────────────────────────
 *
 * `skinSampleSite` ∈ {'thick', 'thin', 'scalp'} swaps layer thicknesses
 * and the appendage / receptor set so the user can compare thick palm
 * skin to thin trunk skin to follicular scalp skin from the same toolbar.
 * Profile constants live in `SKIN_SAMPLE_PROFILES`.
 */

// ─── PLACEMENT CONSTANTS ─────────────────────────────────────────────

// World-space origin of the skin block (centre of its top-X-Z face).
// X = right-of-body, Y = sub-chest height, Z = 0 keeps it on the screen
// plane so default front-camera view fits both body + block.
const BLOCK_ORIGIN_X = 72;
const BLOCK_ORIGIN_Y = 10;
const BLOCK_ORIGIN_Z = 0;

// Block footprint (X × Z) — width × depth. Total Y height is the sum of
// the three layer thicknesses from the chosen profile.
const BLOCK_WIDTH = 30;
const BLOCK_DEPTH = 18;

// ─── MATERIAL FACTORY ───────────────────────────────────────────────

interface MaterialSet {
  base: THREE.Material;
  hover: THREE.Material;
  selected: THREE.Material;
  xray: THREE.Material;
  xrayHover: THREE.Material;
  xraySelected: THREE.Material;
}

function lighten(hex: string, t: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), t);
  return `#${c.getHexString()}`;
}

function makeBase(color: string, opts: { wet?: number; doubleSided?: boolean } = {}): THREE.MeshPhysicalMaterial {
  const wet = opts.wet ?? 0.3;
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.55 - wet * 0.1,
    metalness: 0.03,
    clearcoat: 0.3 + wet * 0.3,
    clearcoatRoughness: 0.4 - wet * 0.15,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.45 + wet * 0.2,
    sheen: 0.15,
    sheenRoughness: 0.65,
  });
}

function makeHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.35,
    side: THREE.FrontSide,
    envMapIntensity: 0.55,
  });
}

function makeSelected(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.3,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.6,
    side: THREE.FrontSide,
    envMapIntensity: 0.68,
  });
}

function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.36,
    roughness: 0.25,
    metalness: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.25,
  });
}

function makeXrayHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.55,
    roughness: 0.2,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.4,
  });
}

function makeXraySelected(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.7,
    roughness: 0.18,
    metalness: 0.04,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.5,
  });
}

const MATERIALS: Record<IntegumentaryKind, MaterialSet> = {} as Record<IntegumentaryKind, MaterialSet>;
(Object.keys(INTEGUMENTARY_COLORS) as IntegumentaryKind[]).forEach((kind) => {
  const base = INTEGUMENTARY_COLORS[kind];
  const h1 = lighten(base, 0.25);
  const h2 = lighten(base, 0.42);
  MATERIALS[kind] = {
    base:         makeBase(base, { wet: kind === 'hypodermis_fat' ? 0.5 : 0.3 }),
    hover:        makeHover(h1, h1),
    selected:     makeSelected(h2, h2),
    xray:         makeXray(lighten(base, 0.3)),
    xrayHover:    makeXrayHover(lighten(base, 0.35), h1),
    xraySelected: makeXraySelected(lighten(base, 0.4), h2),
  };
});

function resolveMaterial(
  kind: IntegumentaryKind,
  isSelected: boolean,
  isHovered: boolean,
  xrayMode: boolean,
): THREE.Material {
  const m = MATERIALS[kind];
  if (xrayMode) {
    if (isSelected) return m.xraySelected;
    if (isHovered) return m.xrayHover;
    return m.xray;
  }
  if (isSelected) return m.selected;
  if (isHovered) return m.hover;
  return m.base;
}

// ─── KIND → REGION MAP ──────────────────────────────────────────────
//
// Used at scene-build time to gate every mesh by the
// `visibleIntegumentaryRegions` store slice.

const KIND_REGION: Record<IntegumentaryKind, IntegumentaryRegion> = {
  stratum_corneum:    'epidermis',
  stratum_lucidum:    'epidermis',
  stratum_granulosum: 'epidermis',
  stratum_spinosum:   'epidermis',
  stratum_basale:     'epidermis',
  papillary_dermis:   'dermis',
  reticular_dermis:   'dermis',
  hypodermis_fat:     'hypodermis',
  hair_shaft:         'appendages',
  hair_follicle:      'appendages',
  arrector_pili:      'appendages',
  sebaceous_gland:    'appendages',
  eccrine_sweat_gland:'appendages',
  eccrine_sweat_duct: 'appendages',
  nail_plate:         'appendages',
  capillary_loop:     'appendages',
  arteriole:          'appendages',
  venule:             'appendages',
  meissner_corpuscle: 'sensory',
  pacinian_corpuscle: 'sensory',
  merkel_disc:        'sensory',
  ruffini_ending:     'sensory',
  free_nerve_ending:  'sensory',
  sensory_nerve:      'sensory',
};

// ─── BLOCK BUILD HELPERS ─────────────────────────────────────────────

interface BuiltMesh {
  mesh: THREE.Mesh;
  /** The slug used as both userData.integumentaryId AND the key into MATERIALS. */
  id: string;
  kind: IntegumentaryKind;
  region: IntegumentaryRegion;
}

interface BlockGeometry {
  meshes: BuiltMesh[];
  /** Total Y height of the layer stack, for placement of overlays. */
  totalHeight: number;
}

/**
 * Builds the procedural skin-block scene for the given sample profile.
 * Returns every clickable mesh tagged with its slug, kind, and region
 * — the caller wires materials and visibility from there.
 *
 * Coordinate convention inside the block:
 *   • Y = 0 at the *bottom of the hypodermis*.
 *   • Y increases upward through dermis → epidermis → above-skin.
 *   • X centred at 0 (block extends from -W/2 to +W/2).
 *   • Z centred at 0 (block extends from -D/2 to +D/2).
 *
 * The block group is offset to BLOCK_ORIGIN_(X|Y|Z) at render time by
 * the parent component.
 */
function buildSkinBlock(profile: typeof SKIN_SAMPLE_PROFILES[keyof typeof SKIN_SAMPLE_PROFILES]): BlockGeometry {
  const meshes: BuiltMesh[] = [];
  const W = BLOCK_WIDTH;
  const D = BLOCK_DEPTH;
  const hypoH = profile.hypodermisThickness;
  const derH = profile.dermisThickness;
  const epiH = profile.epidermisThickness;
  const totalH = hypoH + derH + epiH;

  // Within the block we lay out from Y=0 at the bottom of hypodermis,
  // upward through dermis and epidermis. Helper to push a slab.
  function pushSlab(
    id: string,
    kind: IntegumentaryKind,
    yCentre: number,
    height: number,
    widthScale = 1,
    depthScale = 1,
  ) {
    const geo = new THREE.BoxGeometry(W * widthScale, height, D * depthScale);
    const mesh = new THREE.Mesh(geo, MATERIALS[kind].base);
    mesh.position.set(0, yCentre, 0);
    mesh.userData.integumentaryId = id;
    mesh.userData.integumentaryKind = kind;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes.push({ mesh, id, kind, region: KIND_REGION[kind] });
  }

  // Generic helper for any non-slab geometry.
  function pushMesh(
    id: string,
    kind: IntegumentaryKind,
    geometry: THREE.BufferGeometry,
    position: [number, number, number],
    rotation?: [number, number, number],
    scale?: [number, number, number],
  ) {
    const mesh = new THREE.Mesh(geometry, MATERIALS[kind].base);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    if (scale) mesh.scale.set(...scale);
    mesh.userData.integumentaryId = id;
    mesh.userData.integumentaryKind = kind;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes.push({ mesh, id, kind, region: KIND_REGION[kind] });
  }

  // ── 1. HYPODERMIS (bottom) ──────────────────────────────────────
  pushSlab('hypodermis_fat', 'hypodermis_fat', hypoH / 2, hypoH, 1, 1);

  // Decorative adipose lobule "balls" — purely visual, share the
  // hypodermis_fat slug so clicking one selects the layer's catalogue
  // entry. They sit *inside* the slab so they're only seen in cross-
  // section (we slice the slab open on the +Z side by rendering them
  // slightly forward of centre).
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    const x = -W / 2 + W * t;
    const lobuleGeo = new THREE.SphereGeometry(hypoH * 0.32, 16, 12);
    pushMesh(
      'hypodermis_fat',
      'hypodermis_fat',
      lobuleGeo,
      [x, hypoH * 0.55, D * 0.32],
    );
  }

  // ── 2. RETICULAR DERMIS ─────────────────────────────────────────
  const retY = hypoH + derH * 0.5 - derH * 0.2; // lower 60 % of dermis
  pushSlab('reticular_dermis', 'reticular_dermis', retY, derH * 0.6, 1, 1);

  // ── 3. PAPILLARY DERMIS ─────────────────────────────────────────
  const papY = hypoH + derH - derH * 0.2; // upper 40 % of dermis
  pushSlab('papillary_dermis', 'papillary_dermis', papY, derH * 0.4, 1, 1);

  // Dermal papillae (small cones poking up into the epidermis).
  // We model 6 along the X axis at Z=0 — purely cosmetic, sharing the
  // papillary_dermis slug.
  const papillaTop = hypoH + derH;
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const x = -W / 2 + W * t;
    const coneGeo = new THREE.ConeGeometry(W * 0.04, derH * 0.15, 12);
    pushMesh(
      'papillary_dermis',
      'papillary_dermis',
      coneGeo,
      [x, papillaTop + derH * 0.07, 0],
    );
  }

  // ── 4. EPIDERMIS SUB-LAYERS ─────────────────────────────────────
  //
  // Stack from bottom to top: stratum basale → spinosum → granulosum →
  // (lucidum if thick) → corneum. Thickness proportions are textbook
  // values for the chosen sample site (approximate, magnified ≈ 50×).
  const epiStart = hypoH + derH;
  const epiParts: Array<{ slug: 'stratum_basale' | 'stratum_spinosum' | 'stratum_granulosum' | 'stratum_lucidum' | 'stratum_corneum'; frac: number }> = [
    { slug: 'stratum_basale',    frac: 0.10 },
    { slug: 'stratum_spinosum',  frac: 0.40 },
    { slug: 'stratum_granulosum',frac: 0.15 },
    ...(profile.hasLucidum ? [{ slug: 'stratum_lucidum' as const, frac: 0.10 }] : []),
    { slug: 'stratum_corneum',   frac: profile.hasLucidum ? 0.25 : 0.35 },
  ];

  let runningEpiY = epiStart;
  for (const p of epiParts) {
    const h = epiH * p.frac;
    pushSlab(p.slug, p.slug, runningEpiY + h / 2, h, 1, 1);
    runningEpiY += h;
  }

  const skinSurfaceY = runningEpiY; // top of the stratum corneum

  // ── 5. HAIR FOLLICLES + HAIR SHAFTS ─────────────────────────────
  //
  // Hair follicles dive obliquely from the surface down through the
  // epidermis and dermis, with bulbs sitting in the deep reticular
  // dermis (or upper hypodermis for terminal scalp hairs).
  if (profile.hasHairFollicles) {
    const isScalp = profile.label === 'Scalp';
    const bulbY = isScalp ? hypoH * 0.7 : hypoH + derH * 0.15;
    const folLen = skinSurfaceY - bulbY;
    const tilt = -Math.PI / 12; // ~15° from vertical

    for (let i = 0; i < profile.follicleCount; i++) {
      const t = (i + 0.5) / profile.follicleCount;
      const x = -W / 2 + W * t;
      const z = (i % 2 === 0 ? -1 : 1) * D * 0.15;

      // Follicle sheath — tapered cylinder, wider at the bulb.
      const folGeo = new THREE.CylinderGeometry(0.35, 0.6, folLen, 12);
      pushMesh(
        'hair_follicle',
        'hair_follicle',
        folGeo,
        [x, bulbY + folLen / 2, z],
        [0, 0, tilt],
      );

      // Hair shaft above the surface — protrudes a few cm.
      const shaftLen = isScalp ? 6 : 3;
      const shaftGeo = new THREE.CylinderGeometry(0.18, 0.22, shaftLen, 8);
      pushMesh(
        'hair_shaft',
        'hair_shaft',
        shaftGeo,
        [x + Math.tan(tilt) * (folLen / 2 + shaftLen / 2),
          skinSurfaceY + shaftLen / 2,
          z],
        [0, 0, tilt],
      );

      // Arrector pili — small smooth-muscle band from mid-follicle to
      // dermal-epidermal junction (where it inserts into the papillary
      // dermis). One per follicle. Shares slug across follicles.
      const apY = hypoH + derH * 0.55;
      const apLen = (skinSurfaceY - apY) * 0.7;
      const apGeo = new THREE.CylinderGeometry(0.18, 0.18, apLen, 8);
      pushMesh(
        'arrector_pili',
        'arrector_pili',
        apGeo,
        [x + 1.1, apY + apLen / 2, z],
        [0, 0, -Math.PI / 5], // attaches obliquely to the follicle
      );

      // Sebaceous gland — small lobulated ellipsoid attached to the
      // follicle in the mid dermis. One per follicle.
      const sebY = hypoH + derH * 0.65;
      const sebGeo = new THREE.SphereGeometry(0.8, 14, 10);
      pushMesh(
        'sebaceous_gland',
        'sebaceous_gland',
        sebGeo,
        [x + 0.9, sebY, z],
        undefined,
        [1.4, 1.0, 1.0],
      );
    }
  }

  // ── 6. ECCRINE SWEAT GLANDS + DUCTS ─────────────────────────────
  //
  // Coiled secretory body in the deep dermis / upper hypodermis,
  // with a duct that spirals up to the surface.
  for (let i = 0; i < profile.eccrineCount; i++) {
    const t = (i + 0.5) / profile.eccrineCount;
    const x = -W / 2 + W * t + (profile.hasHairFollicles ? -W * 0.05 : 0);
    const z = (i % 2 === 0 ? 1 : -1) * D * 0.22;

    // Secretory coil — flattened sphere with a few small "lumps" via
    // scale to suggest the coiled tubule.
    const glandY = hypoH + derH * 0.18;
    const coilGeo = new THREE.SphereGeometry(1.1, 14, 12);
    pushMesh(
      'eccrine_sweat_gland',
      'eccrine_sweat_gland',
      coilGeo,
      [x, glandY, z],
      undefined,
      [1.2, 0.9, 1.2],
    );

    // Ascending duct — a tube along a vertical curve, ending at the
    // skin surface. Modelled as a TubeGeometry along a CubicBezierCurve3
    // so the user sees the characteristic intra-epidermal corkscrew.
    const ductCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,        glandY + 0.6,                     z),
      new THREE.Vector3(x - 0.4,  glandY + derH * 0.35,             z + 0.2),
      new THREE.Vector3(x + 0.3,  hypoH + derH + epiH * 0.4,        z - 0.3),
      new THREE.Vector3(x - 0.2,  skinSurfaceY,                     z),
    ]);
    const ductGeo = new THREE.TubeGeometry(ductCurve, 24, 0.16, 8, false);
    pushMesh('eccrine_sweat_duct', 'eccrine_sweat_duct', ductGeo, [0, 0, 0]);
  }

  // ── 7. VASCULAR ─────────────────────────────────────────────────
  //
  // Subpapillary plexus → capillary loops climbing into 2-3 dermal
  // papillae; deep cutaneous arteriole and venule in the hypodermis-
  // dermis junction.

  // Arteriole — vertical small cylinder from deep cutaneous plexus
  // into upper dermis. Single instance for visual clarity.
  {
    const x = -W * 0.32;
    const aLen = derH + hypoH * 0.4;
    const aGeo = new THREE.CylinderGeometry(0.35, 0.4, aLen, 12);
    pushMesh(
      'arteriole',
      'arteriole',
      aGeo,
      [x, hypoH * 0.6 + aLen / 2 - 0.4, -D * 0.18],
    );
  }
  // Venule — paired with the arteriole, slightly larger and bluer.
  {
    const x = -W * 0.32 + 2.2;
    const vLen = derH + hypoH * 0.4;
    const vGeo = new THREE.CylinderGeometry(0.48, 0.55, vLen, 12);
    pushMesh(
      'venule',
      'venule',
      vGeo,
      [x, hypoH * 0.6 + vLen / 2 - 0.4, -D * 0.18],
    );
  }
  // Capillary loops — small hairpin curves rising into a couple of
  // dermal papillae. Modelled as TubeGeometry along a curve.
  for (let i = 0; i < 3; i++) {
    const t = (i + 0.5) / 3;
    const xc = -W / 2 + W * t;
    const baseY = hypoH + derH - derH * 0.05;
    const apexY = hypoH + derH + epiH * 0.05;
    const loop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xc - 0.4, baseY, 0),
      new THREE.Vector3(xc - 0.5, apexY - 0.4, 0.1),
      new THREE.Vector3(xc + 0.5, apexY - 0.4, 0.1),
      new THREE.Vector3(xc + 0.4, baseY, 0),
    ]);
    const loopGeo = new THREE.TubeGeometry(loop, 24, 0.12, 6, false);
    pushMesh('capillary_loop', 'capillary_loop', loopGeo, [0, 0, 0]);
  }

  // ── 8. SENSORY RECEPTORS ────────────────────────────────────────

  // Meissner — glabrous skin only. Small ovoid in a dermal papilla.
  if (profile.hasMeissner) {
    const meiGeo = new THREE.SphereGeometry(0.45, 14, 10);
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.5) / 3;
      const x = -W / 2 + W * t + 1.5;
      pushMesh(
        'meissner_corpuscle',
        'meissner_corpuscle',
        meiGeo,
        [x, hypoH + derH + epiH * 0.05, 0],
        undefined,
        [1.0, 1.5, 1.0],
      );
    }
  }

  // Pacinian — deep in hypodermis. Onion-like sphere (we approximate
  // with a single large sphere; the "lamellae" are conveyed by a glossy
  // material rather than nested geometry, for fps).
  if (profile.hasPacinian) {
    const pacGeo = new THREE.SphereGeometry(1.4, 18, 14);
    pushMesh(
      'pacinian_corpuscle',
      'pacinian_corpuscle',
      pacGeo,
      [W * 0.28, hypoH * 0.4, D * 0.1],
    );
  }

  // Merkel disc — small flat disc in the basal epidermis.
  {
    const merGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 14);
    pushMesh(
      'merkel_disc',
      'merkel_disc',
      merGeo,
      [-W * 0.18, hypoH + derH + epiH * 0.06, D * 0.12],
    );
  }

  // Ruffini ending — spindle in deep reticular dermis.
  {
    const rufGeo = new THREE.SphereGeometry(0.55, 14, 10);
    pushMesh(
      'ruffini_ending',
      'ruffini_ending',
      rufGeo,
      [W * 0.05, hypoH + derH * 0.2, D * 0.18],
      undefined,
      [2.4, 0.7, 0.7],
    );
  }

  // Free nerve endings — small tufts climbing into the epidermis.
  // Render as a few thin oblique cylinders sharing the same slug.
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4;
    const x = -W / 2 + W * t + 0.8;
    const len = epiH * 0.7 + derH * 0.1;
    const fnGeo = new THREE.CylinderGeometry(0.08, 0.08, len, 6);
    pushMesh(
      'free_nerve_ending',
      'free_nerve_ending',
      fnGeo,
      [x, hypoH + derH + epiH * 0.45, -D * 0.05],
      [Math.PI / 16, 0, Math.PI / 18],
    );
  }

  // Sensory nerve bundle — thicker cylinder descending from the deep
  // dermis into the hypodermis, gathering the receptor afferents.
  {
    const nLen = hypoH * 0.8 + derH * 0.4;
    const nGeo = new THREE.CylinderGeometry(0.55, 0.55, nLen, 12);
    pushMesh(
      'sensory_nerve',
      'sensory_nerve',
      nGeo,
      [W * 0.4, hypoH * 0.4 + 0.5, -D * 0.05],
    );
  }

  // ── 9. NAIL PLATE — only in the (not-yet-offered) nail profile.
  // Kept in the code path with `hasNail` flag so a future SkinSampleSite
  // can opt-in to render the dorsal-fingertip nail anatomy.
  if (profile.hasNail) {
    const nailGeo = new THREE.BoxGeometry(W * 0.35, 0.4, D * 0.5);
    pushMesh(
      'nail_plate',
      'nail_plate',
      nailGeo,
      [W * 0.3, skinSurfaceY + 0.5, 0],
    );
  }

  return { meshes, totalHeight: totalH };
}

// ─── BODY-SURFACE TINT (subtle skin-system "active" cue) ─────────────
//
// When integumentary is enabled we don't repaint the body envelope —
// the existing HumanSilhouette already shows it. Instead we add a thin
// "callout arrow" line from the body trunk to the magnified block so
// the user understands the block is a sample of the body's skin.

interface CalloutProps {
  blockTopY: number;
}
function SampleCallout({ blockTopY }: CalloutProps) {
  const geometry = useMemo(() => {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(20, 25, 8),                                // upper trunk
      new THREE.Vector3(45, 22, 4),
      new THREE.Vector3(BLOCK_ORIGIN_X - 12, BLOCK_ORIGIN_Y + blockTopY + 4, 0),
      new THREE.Vector3(BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y + blockTopY + 1, 0),
    ]);
    return new THREE.TubeGeometry(path, 48, 0.25, 6, false);
  }, [blockTopY]);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#7dd3fc', // sky-300, subtle UI accent
        transparent: true,
        opacity: 0.45,
      }),
    [],
  );
  return <mesh geometry={geometry} material={material} renderOrder={20} />;
}

// ─── SCENE WRAPPER ──────────────────────────────────────────────────

function SkinBlockScene({
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  visibleRegions,
  xrayMode,
  sweatPulse,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: {
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  visibleRegions: Array<'epidermis' | 'dermis' | 'hypodermis' | 'appendages' | 'sensory'>;
  xrayMode: boolean;
  sweatPulse: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const skinSampleSite = useAnatomyStore((s) => s.skinSampleSite);

  // Rebuild the block every time the sample site changes (rare — driven
  // by a 3-way segmented control). All click / hover state is wiped
  // alongside, since slugs persist across rebuilds.
  const { meshes, totalHeight } = useMemo(() => {
    const profile = SKIN_SAMPLE_PROFILES[skinSampleSite];
    return buildSkinBlock(profile);
  }, [skinSampleSite]);

  // Build an id → mesh map for the visibility / material / pulse passes.
  const meshIndex = useMemo(() => {
    const idToMeshes = new Map<string, THREE.Mesh[]>();
    const meshToKind = new Map<THREE.Mesh, IntegumentaryKind>();
    const meshToRegion = new Map<THREE.Mesh, IntegumentaryRegion>();
    for (const b of meshes) {
      const list = idToMeshes.get(b.id) ?? [];
      list.push(b.mesh);
      idToMeshes.set(b.id, list);
      meshToKind.set(b.mesh, b.kind);
      meshToRegion.set(b.mesh, b.region);
    }
    return { idToMeshes, meshToKind, meshToRegion };
  }, [meshes]);

  // Visibility — isolate > hidden > region.
  useEffect(() => {
    const { idToMeshes, meshToRegion } = meshIndex;
    idToMeshes.forEach((meshList, id) => {
      const region = meshToRegion.get(meshList[0]);
      const regionVisible = region ? visibleRegions.includes(region) : true;
      meshList.forEach((mesh) => {
        if (isolatedId !== null) {
          mesh.visible = id === isolatedId;
        } else if (!regionVisible) {
          mesh.visible = false;
        } else {
          mesh.visible = !hiddenIds.includes(id);
        }
      });
    });
  }, [meshIndex, hiddenIds, isolatedId, visibleRegions]);

  // Material swaps.
  useEffect(() => {
    const { idToMeshes, meshToKind } = meshIndex;
    idToMeshes.forEach((meshList, id) => {
      meshList.forEach((mesh) => {
        const kind = meshToKind.get(mesh);
        if (!kind) return;
        mesh.material = resolveMaterial(kind, id === selectedId, id === hoveredId, xrayMode);
      });
    });
  }, [meshIndex, selectedId, hoveredId, xrayMode]);

  // Track the currently-selected mesh group so the pulse can find it
  // without recomputing each frame. Declared BEFORE useFrame so the
  // closure captures a defined identifier (it would still work via TDZ
  // semantics because useFrame fires post-render, but explicit ordering
  // is clearer to read).
  const selectedMeshes = useRef<THREE.Mesh[]>([]);
  useEffect(() => {
    selectedMeshes.current = selectedId
      ? meshIndex.idToMeshes.get(selectedId) ?? []
      : [];
  }, [selectedId, meshIndex]);

  // Selection pulse + sweat-gland pulse.
  useFrame(() => {
    const now = Date.now();
    const { idToMeshes } = meshIndex;

    // Sweat gland subtle scale pulse — 0.4 Hz (~24 / min) at ≤ 2 %.
    if (sweatPulse) {
      const phase = now * 0.0025;
      const sweatMeshes = idToMeshes.get('eccrine_sweat_gland') ?? [];
      const ductMeshes  = idToMeshes.get('eccrine_sweat_duct')  ?? [];
      sweatMeshes.forEach((m, i) => {
        if (m === selectedMeshes.current[0]) return;
        const s = 1 + Math.sin(phase + i * 0.7) * 0.02;
        m.scale.setScalar(s);
      });
      ductMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshPhysicalMaterial;
        if ('emissiveIntensity' in mat) {
          mat.emissiveIntensity = 0.15 + (Math.sin(phase) + 1) * 0.07;
        }
      });
    }

    // Selection pulse — single mesh group, 0.5 Hz.
    const sel = selectedMeshes.current;
    if (sel.length > 0) {
      const s = 1 + Math.sin(now * 0.003) * 0.015;
      sel.forEach((m) => m.scale.setScalar(s));
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.integumentaryId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.integumentaryId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onHoverStart(id);
      document.body.style.cursor = 'pointer';
    },
    [onHoverStart],
  );

  const handlePointerOut = useCallback(() => {
    onHoverEnd();
    document.body.style.cursor = 'default';
  }, [onHoverEnd]);

  return (
    <group ref={groupRef} name="integumentary-skin-block-root">
      {/* Callout arrow connecting the body to the magnified block */}
      <SampleCallout blockTopY={totalHeight} />

      {/* Floating label above the block — names the sample site so the
          user knows what they're looking at. */}
      <Html
        position={[BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y + totalHeight + 8, BLOCK_ORIGIN_Z]}
        center
        distanceFactor={120}
        style={{ pointerEvents: 'none' }}
      >
        <div className="px-2 py-1 rounded bg-[#111827]/90 border border-sky-500/30 text-[10px] text-sky-200 whitespace-nowrap shadow-lg">
          Skin cross-section · {SKIN_SAMPLE_PROFILES[skinSampleSite].label}
          <span className="text-sky-400/70 ml-1">
            ({SKIN_SAMPLE_PROFILES[skinSampleSite].bodyExample})
          </span>
        </div>
      </Html>

      {/* The block itself — translated into world space */}
      <group
        position={[BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y, BLOCK_ORIGIN_Z]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {meshes.map((b, i) => (
          <primitive key={`${b.id}-${i}`} object={b.mesh} />
        ))}
      </group>
    </group>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function IntegumentarySystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'integumentary')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleIntegumentaryRegions);
  const selectedId = useAnatomyStore((s) => s.selectedIntegumentaryId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedIntegumentaryId);
  const hoveredId = useAnatomyStore((s) => s.hoveredIntegumentaryId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredIntegumentaryId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenIntegumentaryIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedIntegumentaryId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const sweatPulse = useAnatomyStore((s) => s.sweatPulseEnabled);

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedId(selectedId === id ? null : id);
    },
    [selectedId, setSelectedId],
  );

  const handleHoverStart = useCallback(
    (id: string) => setHoveredId(id),
    [setHoveredId],
  );
  const handleHoverEnd = useCallback(() => setHoveredId(null), [setHoveredId]);

  if (!enabled) return null;

  return (
    <group name="integumentary-system">
      <SkinBlockScene
        selectedId={selectedId}
        hoveredId={hoveredId}
        hiddenIds={hiddenIds}
        isolatedId={isolatedId}
        visibleRegions={visibleRegions}
        xrayMode={xrayMode}
        sweatPulse={sweatPulse}
        onSelect={handleSelect}
        onHoverStart={handleHoverStart}
        onHoverEnd={handleHoverEnd}
      />
    </group>
  );
}
