'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import { groupKind, isFootMuscle, isHandMuscle } from '@/lib/muscleNames';
import { partId, partName, partSide } from '@/lib/partNames';
import { useParts } from '@/lib/useParts';
import {
  ALL_MUSCLES,
  MuscleData,
  MuscleRegion,
  MUSCLE_COLORS,
} from '@/data/muscleMetadata';
import {
  getNeetMuscleByMeshId,
  getMeshIdsForCatalogId,
} from '@/data/muscleNeetCatalog';
import {
  AT_SCALE,
  AT_ROTATION,
  detectDistalRegionFromUrl,
  distalRegionPosition,
} from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Muscular System (Phase 2)
 *
 * Renders muscles by loading regional GLBs straight from AnatomyTOOL's
 * Open3DModel dataset, then filtering the scene graph so only nodes belonging
 * to a "Muscles" group remain visible. Bones, cartilages, nerves, and vessels
 * from these files are hidden to avoid overlap with Anatomica's existing
 * skeleton. For regions AnatomyTOOL does not ship (trunk, head/neck), we fall
 * back to the procedural capsule proxies from `muscleMetadata.ts`.
 *
 * Key properties:
 *   - Per-mesh hover + click selection via R3F pointer events (the raycaster
 *     hits individual child meshes even through a shared parent <primitive>).
 *   - Material swap for selected / hovered / xray states without rebuilding
 *     the scene (updates are driven by an imperative `useEffect` on state).
 *   - Region visibility comes from `visibleMuscleRegions` in the store; each
 *     RegionalMuscleRenderer opts out when its region is disabled.
 */

// ─── MATERIALS ──────────────────────────────────────────────────────

function createMuscleMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(MUSCLE_COLORS.surface),
    roughness: 0.72,
    metalness: 0.03,
    clearcoat: 0.15,
    clearcoatRoughness: 0.5,
    side: THREE.FrontSide,
    envMapIntensity: 0.45,
  });
}

function createMuscleHoverMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff6b6b'),
    roughness: 0.5,
    metalness: 0.05,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
    emissive: new THREE.Color('#8a1a1a'),
    emissiveIntensity: 0.35,
    side: THREE.FrontSide,
    envMapIntensity: 0.6,
  });
}

function createMuscleSelectedMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffa07a'),
    roughness: 0.35,
    metalness: 0.08,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color('#c0392b'),
    emissiveIntensity: 0.55,
    side: THREE.FrontSide,
    envMapIntensity: 0.7,
  });
}

function createMuscleXrayMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e8a8a8'),
    transparent: true,
    opacity: 0.4,
    roughness: 0.15,
    metalness: 0.0,
    clearcoat: 0.2,
    transmission: 0.35,
    thickness: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.3,
  });
}

function createMuscleXrayHoverMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff9b9b'),
    transparent: true,
    opacity: 0.6,
    roughness: 0.15,
    metalness: 0.0,
    emissive: new THREE.Color('#c0392b'),
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.5,
  });
}

function createMuscleXraySelectedMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffa07a'),
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
    metalness: 0.05,
    emissive: new THREE.Color('#c0392b'),
    emissiveIntensity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.6,
  });
}

function createMuscleOutlineMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffb86b'),
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
}

// Cached materials — all muscle meshes share these instances so a material
// swap is effectively free (no new GPU uploads, just a reference change).
const MATERIALS = {
  muscle: createMuscleMaterial(),
  hover: createMuscleHoverMaterial(),
  selected: createMuscleSelectedMaterial(),
  xray: createMuscleXrayMaterial(),
  xrayHover: createMuscleXrayHoverMaterial(),
  xraySelected: createMuscleXraySelectedMaterial(),
  outline: createMuscleOutlineMaterial(),
};

function resolveMaterial(
  _kind: 'muscle',
  isSelected: boolean,
  isHovered: boolean,
  xrayMode: boolean,
): THREE.Material {
  if (xrayMode) {
    if (isSelected) return MATERIALS.xraySelected;
    if (isHovered) return MATERIALS.xrayHover;
    return MATERIALS.xray;
  }
  if (isSelected) return MATERIALS.selected;
  if (isHovered) return MATERIALS.hover;
  return MATERIALS.muscle;
}

// ─── DRACO LOADER ───────────────────────────────────────────────────
// Anatomica GLBs (regional muscles, distal bones) are Draco-compressed.
// We keep a fresh GLTFLoader per regional load (it stores per-load state
// and is effectively free to construct) and attach the module-level
// shared DRACOLoader from `./dracoLoader` so the WorkerPool serialises
// decode work across concurrent loads without spawning competing worker
// pools that thrash the main thread on initial page load. Centralising
// the DRACOLoader instance in `dracoLoader.ts` also lets SkeletalSystem
// reuse it for hand-bones.glb / foot-bones.glb.
function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  return loader;
}

// ─── PROCEDURAL FALLBACK (for regions AnatomyTOOL doesn't provide) ──
//
// Dispatches on `muscle.architecture` rather than `muscle.shape` so that
// trunk / head-neck muscles render with anatomically appropriate silhouettes
// instead of generic capsules. The geometry still honours the bounding box
// implied by `scale` (sx wide, sy long, sz thick) so the author-placed
// position/rotation from muscleMetadata.ts does not need to change.
//
// Architecture → geometry strategy:
//   fusiform   — LatheGeometry with a sin-profile spindle (biceps, digastric)
//   pennate    — LatheGeometry with a bulgier ellipsoid + late-bulge bias
//                (temporalis, pterygoids, masseter)
//   parallel   — elongated CapsuleGeometry (rectus abdominis, SCM, sartorius)
//   flat       — subdivided PlaneGeometry with parabolic bulge along Z
//                (trapezius, lat, pec major, serratus, obliques, diaphragm)
//   convergent — ExtrudeGeometry of a fan-shaped 2D outline w/ bevel
//                (pec minor, serratus anterior, temporalis fan)
//   circular   — TorusGeometry (orbicularis oris / oculi)

function createMuscleGeometry(muscle: MuscleData): THREE.BufferGeometry {
  const [sx, sy, sz] = muscle.scale;

  // A few rich-catalogue entries explicitly choose a primitive `shape` that
  // overrides the architecture default (e.g. `torus` for orbicularis). Respect
  // those before falling back to architecture dispatch.
  if (muscle.shape === 'sphere') {
    return new THREE.SphereGeometry(Math.max(sx, sy, sz) * 0.5, 18, 14);
  }
  if (muscle.shape === 'torus') {
    const major = Math.max(sx, sy) * 0.5;
    const tube = Math.max(Math.min(sx, sy) * 0.18, 0.25);
    return new THREE.TorusGeometry(major, tube, 10, 24);
  }

  switch (muscle.architecture) {
    case 'fusiform': {
      // Spindle: lathe a sin(πt) profile around the Y axis.
      const halfHeight = sy * 0.5;
      const maxRadius = Math.max(sx, sz) * 0.5;
      const segments = 12;
      const points: THREE.Vector2[] = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y = -halfHeight + t * sy;
        // Small residual radius at ends gives a rounded tendon cap instead of
        // a razor point.
        const r = maxRadius * Math.sin(Math.PI * t) + 0.12;
        points.push(new THREE.Vector2(r, y));
      }
      const geom = new THREE.LatheGeometry(points, 18);
      if (sz !== sx) geom.scale(1, 1, sz / Math.max(sx, 0.0001));
      return geom;
    }

    case 'pennate': {
      // Pennate: ellipsoid with a late-bulge bias to suggest the asymmetry
      // between the tendon end and the muscle belly.
      const halfHeight = sy * 0.5;
      const maxRadius = Math.max(sx, sz) * 0.5;
      const segments = 14;
      const points: THREE.Vector2[] = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y = -halfHeight + t * sy;
        // Skew the bulge toward t=0.55 so one end is noticeably narrower.
        const skewed = Math.sin(Math.PI * Math.pow(t, 0.82));
        const r = maxRadius * skewed + 0.15;
        points.push(new THREE.Vector2(r, y));
      }
      const geom = new THREE.LatheGeometry(points, 18);
      if (sz !== sx) geom.scale(1, 1, sz / Math.max(sx, 0.0001));
      return geom;
    }

    case 'parallel': {
      // Strap / quadrangular: a long capsule. Radius is the smaller cross-
      // sectional dimension so sx/sz anisotropy still reads correctly.
      const radius = Math.min(sx, sz) * 0.5;
      const len = Math.max(sy - radius * 2, sy * 0.6);
      const geom = new THREE.CapsuleGeometry(radius, len, 10, 18);
      if (sz !== sx) {
        // Flatten cross-section along Z when the author specified a thinner
        // depth than width (e.g. a ribbon-like strap).
        geom.scale(1, 1, sz / Math.max(sx, 0.0001));
      }
      return geom;
    }

    case 'flat': {
      // Broad sheet curved outward: subdivided plane with a parabolic bulge
      // along its normal. Keeps the plane double-sided-looking via front face
      // only (the shader already renders FrontSide) but the curvature gives
      // enough depth cue to feel like a wrapped muscle.
      const geom = new THREE.PlaneGeometry(sx, sy, 20, 20);
      const pos = geom.attributes.position;
      const bulge = Math.max(sz, 0.5) * 0.5;
      const halfX = sx * 0.5;
      const halfY = sy * 0.5;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const u = halfX === 0 ? 0 : x / halfX; // -1..1
        const v = halfY === 0 ? 0 : y / halfY;
        // Dome: product of two parabolas, stronger along the short axis.
        const z = bulge * (1 - u * u) * 0.55 + bulge * (1 - v * v) * 0.45;
        pos.setZ(i, z);
      }
      pos.needsUpdate = true;
      geom.computeVertexNormals();
      return geom;
    }

    case 'convergent': {
      // Fan: a triangle-ish 2D outline extruded with a small bevel so the
      // silhouette reads as fan-shaped (pec minor, serratus) rather than a
      // slab. Apex at -Y, wide edge at +Y.
      const halfWidth = Math.max(sx, 0.4) * 0.5;
      const halfLen = Math.max(sy, 0.4) * 0.5;
      const shape = new THREE.Shape();
      shape.moveTo(0, -halfLen);
      shape.quadraticCurveTo(halfWidth * 0.75, 0, halfWidth, halfLen);
      shape.quadraticCurveTo(0, halfLen + halfWidth * 0.15, -halfWidth, halfLen);
      shape.quadraticCurveTo(-halfWidth * 0.75, 0, 0, -halfLen);
      const depth = Math.max(sz, 0.4);
      const bevel = Math.min(depth * 0.25, 0.3);
      const geom = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 10,
      });
      // Centre the extrusion on the origin so `position` in metadata still
      // points at the muscle centroid.
      geom.translate(0, 0, -depth * 0.5);
      geom.computeVertexNormals();
      return geom;
    }

    case 'circular': {
      // Sphincter ring.
      const major = Math.max(sx, sy) * 0.5;
      const tube = Math.max(Math.min(sx, sy) * 0.18, 0.25);
      return new THREE.TorusGeometry(major, tube, 10, 24);
    }

    default:
      return new THREE.CapsuleGeometry(sx * 0.5, sy, 8, 14);
  }
}

// ─── ANATOMYTOOL → ANATOMICA COORDINATE TRANSFORM ─────────────────
// AnatomyTOOL GLBs are Y-up, meters, floor-referenced (sacrum ≈ y=0.92 m).
// Anatomica is cm, Y-up, pelvis-at-origin (head ≈ y=+85, feet ≈ y=-90).
// Scale ×100 (m→cm), shift Y by -92.3 so sacrum sits at ≈ y=0.
// Right-side bones are already at negative X in AnatomyTOOL, matching
// Anatomica's convention — no X flip needed.
//
// AT_SCALE / AT_ROTATION / AT_POSITION are defined in
// `./anatomicaTransforms` (imported above) so SkeletalSystem and
// MuscularSystem agree on the world frame — essential for the hand/foot
// muscle-bone puzzle fit. Distal hand and foot GLBs additionally pick up
// a small per-region Y offset via distalRegionPosition() to close the
// proportions gap between BP3D's radius/tibia and Z-Anatomy's
// carpals/talus.

// ─── NODE CLASSIFICATION ────────────────────────────────────────────
// AnatomyTOOL organizes scene children into named groups:
//   upper-limb.glb: "Arm - muscles", "Pectoral girdle - nerves", ...
//   lower-limb.glb / hand.glb: bare group names "Muscles", "Bones", ...
// This recognises both styles and returns the group "type" (lowercased,
// singular) for a given mesh by walking up to the nearest labelled ancestor.

function getGroupType(mesh: THREE.Object3D): string | null {
  for (let node = mesh.parent; node; node = node.parent) {
    const kind = groupKind(partName(node));
    if (kind) return kind;
  }
  return null;
}

// Groups that overlap the Anatomica skeletal system — hide them entirely so
// the user doesn't see duplicated bones.
const HIDDEN_GROUPS = new Set(['bone', 'cartilage']);
// Groups that aren't muscles but aren't bones either — keep hidden for MVP
// to focus the viewport on muscles. Future work can expose toggles.
const NON_MUSCLE_HIDDEN = new Set([
  'bone', 'cartilage',
  'artery', 'vein', 'nerve',
  'bursae', 'synovia', 'overlay',
]);

// ─── REGIONAL MUSCLE RENDERER ───────────────────────────────────────

interface RegionalMuscleRendererProps {
  url: string;
  region: MuscleRegion;
  /**
   * If true, render a second, X-mirrored copy of the scene so the opposite
   * body side is filled in. AnatomyTOOL's upper-limb, lower-limb, and trunk
   * GLBs ship right-side (`.r`) meshes only; mirroring paints the left side
   * at runtime without bloating the GLB on disk. Midline muscles (no `.r`/
   * `.l` suffix — e.g. diaphragm, linea alba) are excluded from the mirror
   * so they don't self-overlap.
   */
  mirrorX?: boolean;
  selectedMuscleId: string | null;
  hoveredMuscleId: string | null;
  xrayMode: boolean;
  /**
   * When non-null, only meshes whose catalog id matches this are visible;
   * everything else in the region is hidden. Cleared by the panel's "Show
   * all muscles" button. This runs AFTER classification-based visibility, so
   * non-muscle meshes that classification hid stay hidden either way.
   */
  isolatedMuscleCatalogId: string | null;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

// Flip the side token at the end of a muscle id, e.g. `biceps_brachii_r` →
// `biceps_brachii_l`. Midline ids (no `_r`/`_l` suffix) are returned unchanged
// and callers must decide whether to skip them.
function flipSideSuffix(id: string): string {
  if (id.endsWith('_r')) return id.slice(0, -2) + '_l';
  if (id.endsWith('_l')) return id.slice(0, -2) + '_r';
  return id;
}

function RegionalMuscleRenderer({
  url,
  region,
  mirrorX = false,
  selectedMuscleId,
  hoveredMuscleId,
  xrayMode,
  isolatedMuscleCatalogId,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalMuscleRendererProps) {
  // Load each regional GLB explicitly with an imperative GLTFLoader instead
  // of `useLoader`. useLoader throws a suspense promise and — critically —
  // shares cache entries across components: if two sibling regions suspend
  // simultaneously, a single errored DRACO init can starve the siblings
  // and leave entire regions stuck on the loading fallback. Turbopack + HMR
  // exacerbated this in practice (only lower-limb ended up rendering). The
  // explicit effect below avoids Suspense entirely, returns null until the
  // GLB is ready, and logs every state transition so regressions show up in
  // the dev terminal.
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Mount probe — fires on EVERY render, not just initial mount. If a
  // region is missing from the viewport, grep the dev terminal for
  // `[MuscularSystem:<region>] render` to see if the component is
  // rendering at all (vs. being filtered out upstream).
  if (typeof window !== 'undefined') {
    // eslint-disable-next-line no-console
    console.warn(
      `[MuscularSystem:${region}] render — gltf:${gltf ? 'loaded' : 'null'} err:${loadError ?? 'none'}`,
    );
  }

  // Log once on mount / unmount so we can see the lifecycle for each
  // region independently — if a region "mounts" but never "unmounts"
  // while also never producing a classified bbox log, it's stuck.
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(`[MuscularSystem:${region}] MOUNT`);
    }
    return () => {
      if (typeof window !== 'undefined') {
        // eslint-disable-next-line no-console
        console.warn(`[MuscularSystem:${region}] UNMOUNT`);
      }
    };
  }, [region]);

  useEffect(() => {
    let cancelled = false;
    setGltf(null);
    setLoadError(null);
    const loader = createGltfLoader();
    if (typeof window !== 'undefined') {
      // console.warn is the lowest level Next dev relays to the terminal,
      // so every region reports its load state there regardless of dev-tools
      // filter settings.
      // eslint-disable-next-line no-console
      console.warn(`[MuscularSystem:${region}] loading ${url} …`);
    }
    loader.load(
      url,
      (result) => {
        if (cancelled) return;
        if (typeof window !== 'undefined') {
          // eslint-disable-next-line no-console
          console.warn(
            `[MuscularSystem:${region}] loaded — ${result.scene.children.length} top-level groups`,
          );
        }
        setGltf(result);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.error(`[MuscularSystem:${region}] failed to load ${url}:`, err);
        setLoadError(String(err));
      },
    );
    return () => { cancelled = true; };
  }, [url, region]);

  // Process the scene once per GLB load: clone it (the loader caches the
  // original and sharing across components would cause transform + material
  // cross-contamination), mark each mesh with its group type, hide non-muscle
  // meshes, and list the muscles for fast material swaps. When
  // `mirrorX` is set we also produce a second, X-flipped clone that reuses
  // the same GPU geometry but gets opposite-side muscle ids — these meshes
  // live inside a wrapping group with scale=[-1,1,1] in the JSX below so
  // three.js mirrors their world transform and flips face winding
  // automatically.
  //
  // V3 design note: AnatomyTOOL hand/foot muscles are HIDDEN here (see
  // isHandMuscle / isFootMuscle) because we render those distal
  // extremities from a separate Z-Anatomy-sourced GLB (hand.glb / foot.glb)
  // that fits the Z-Anatomy bone skeleton by construction. The previous
  // bbox-fitting V2 calibration is gone.
  const { processedScene, mirroredScene, muscles } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        mirroredScene: null as THREE.Object3D | null,
        muscles: new Map<THREE.Mesh, 'muscle'>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const muscles = new Map<THREE.Mesh, 'muscle'>();
    // Only muscles whose name carries a `.r`/`.l` suffix are eligible for the
    // mirror pass. Midline muscles stay put in the primary scene; duplicating
    // them would produce overlap / z-fighting at X=0.
    let hasSides = false;
    let hiddenCount = 0;
    let distalHiddenCount = 0;

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const groupType = getGroupType(child);

      if (!groupType) {
        // Unclassified — hide to be safe.
        child.visible = false;
        hiddenCount++;
        return;
      }

      if (groupType === 'muscle') {
        const raw = partName(child);

        // V3: hide AnatomyTOOL distal-extremity muscles in the upper-limb /
        // lower-limb GLBs. The Z-Anatomy hand.glb / foot.glb GLBs cover
        // these regions with belly/tendon-separated meshes that fit the
        // skeleton. Skip the hide if this very GLB IS the Z-Anatomy distal
        // source (its url path includes `hand` or `foot`).
        const isDistalSourceGlb =
          /\/(hand|foot)\.glb$/i.test(url) ||
          /\/(hand|foot)-/i.test(url);
        if (!isDistalSourceGlb) {
          if (region === 'upper_limb' && isHandMuscle(raw)) {
            child.visible = false;
            distalHiddenCount++;
            return;
          }
          if (region === 'lower_limb' && isFootMuscle(raw)) {
            child.visible = false;
            distalHiddenCount++;
            return;
          }
        }

        child.userData.muscleId = partId(raw);
        child.material = MATERIALS.muscle;
        child.castShadow = true;
        child.receiveShadow = true;
        // The head and neck file comes without normals. All muscles share one
        // material, so depending on which file loads first, the face would be
        // almost black or the other muscles would be drawn with flat facets.
        if (!child.geometry.attributes.normal) child.geometry.computeVertexNormals();
        // Defensive: some source GLBs (especially Z-Anatomy derivatives) can
        // author root nodes with visible=false. Force every muscle mesh
        // visible so classification is the sole source of truth.
        child.visible = true;
        muscles.set(child, 'muscle');
        if (partSide(raw)) hasSides = true;
        return;
      }

      if (NON_MUSCLE_HIDDEN.has(groupType) || HIDDEN_GROUPS.has(groupType)) {
        child.visible = false;
        hiddenCount++;
        return;
      }

      // Fascia, ligaments, etc. — keep visible but non-interactive, dimmed.
      // (Future: toggle per category.)
      child.visible = false;
      hiddenCount++;
    });

    // Walk parent groups too and force them visible — a single `visible=false`
    // anywhere up the chain is enough to hide every descendant regardless of
    // the per-mesh visibility flag we just set.
    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) node.visible = true;
    });

    // Build the mirrored clone if requested. We clone AFTER the primary pass
    // has set userData/muscleId on every mesh, so the mirror starts from a
    // fully-tagged tree and we only need to flip ids. Geometry is shared by reference (THREE.Object3D.clone(true) does
    // NOT deep-clone buffers) — so the mirror adds ~zero memory.
    let mirroredScene: THREE.Object3D | null = null;
    let mirrorCount = 0;
    if (mirrorX && hasSides) {
      mirroredScene = cloned.clone(true);
      mirroredScene.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) {
          child.visible = true;
          return;
        }
        const origId = child.userData?.muscleId as string | undefined;
        if (!origId) { child.visible = false; return; }
        // Skip midline (foo — no _r/_l): would self-overlap at X=0.
        if (!origId.endsWith('_r') && !origId.endsWith('_l')) {
          child.visible = false;
          return;
        }
        child.userData.muscleId = flipSideSuffix(origId);
        child.material = MATERIALS.muscle;
        child.castShadow = true;
        child.receiveShadow = true;
        child.visible = true;
        muscles.set(child, 'muscle');
        mirrorCount++;
      });
    }

    if (typeof window !== 'undefined') {
      // Compute post-classification bounding box so we can prove the muscle
      // meshes are actually located in the viewport after AT_SCALE/AT_POSITION
      // (logged in LOCAL coords here; the wrapping <group> applies the
      // centimetre scale + floor offset).
      const bbox = new THREE.Box3();
      let meshCount = 0;
      cloned.traverse((node) => {
        if (node instanceof THREE.Mesh && node.visible) {
          node.geometry.computeBoundingBox();
          if (node.geometry.boundingBox) {
            bbox.union(node.geometry.boundingBox);
            meshCount++;
          }
        }
      });
      const min = bbox.min;
      const max = bbox.max;
      // eslint-disable-next-line no-console
      console.warn(
        `[MuscularSystem:${region}] classified ${url.split('/').pop()} — ` +
          `${muscles.size - mirrorCount} primary + ${mirrorCount} mirrored = ${muscles.size} meshes, ` +
          `${hiddenCount} hidden, ${distalHiddenCount} distal-hidden · bbox(${meshCount} visible meshes) ` +
          `x[${min.x.toFixed(2)}..${max.x.toFixed(2)}] ` +
          `y[${min.y.toFixed(2)}..${max.y.toFixed(2)}] ` +
          `z[${min.z.toFixed(2)}..${max.z.toFixed(2)}]`,
      );
    }

    return { processedScene: cloned, mirroredScene, muscles };
  }, [gltf, mirrorX, region, url]);

  useParts('muscular', muscles, {
    selectedId: selectedMuscleId, hoveredId: hoveredMuscleId, isolatedId: isolatedMuscleCatalogId, xrayMode,
  }, resolveMaterial);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.muscleId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.muscleId as string | undefined;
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

  // ─── DEBUG MARKERS ───────────────────────────────────────────────
  // Each region renders a bright color-coded marker sphere at a fixed
  // world-space offset. Markers bypass the GLB loader and classification
  // pipeline entirely, so their visibility proves that the component
  // mounted and that its coordinate frame ended up in the camera view.
  // If a marker is missing from the viewport, that region's component
  // never rendered at all (store filter, React key mismatch, parent gate).
  //
  // Colors + offsets are chosen to be visually unambiguous:
  //   upper_limb → RED    at x=+40
  //   lower_limb → BLUE   at x=-40
  //   trunk      → GREEN  at x=0, y=+30
  //   head_neck  → YELLOW at x=0, y=+80
  // (World coords, in centimetres — AT_SCALE already applied by viewport.)
  // The bug was in getGroupType: three.js sanitizes node names (spaces →
  // underscores) and we were matching against the sanitized form. Fixed by
  // reading `userData.name` (the pre-sanitization original). Leaving the
  // marker scaffolding in place but disabled for fast re-enable.
  const DEBUG_MARKERS = false;
  const markerSpec = (() => {
    switch (region) {
      case 'upper_limb': return { color: '#ff2020', pos: [40, 120, 0] as const };
      case 'lower_limb': return { color: '#2060ff', pos: [-40, 40, 0] as const };
      case 'trunk':      return { color: '#20c040', pos: [0, 140, 20] as const };
      case 'head_neck':  return { color: '#ffd000', pos: [0, 180, 0] as const };
      default:           return { color: '#ffffff', pos: [0, 100, 0] as const };
    }
  })();

  return (
    <group name={`muscle-region-${region}`}>
      {DEBUG_MARKERS && (
        <mesh position={markerSpec.pos} renderOrder={999}>
          <sphereGeometry args={[5, 20, 16]} />
          <meshBasicMaterial color={markerSpec.color} depthTest={false} />
        </mesh>
      )}
      {processedScene && !loadError && (
        <group
          scale={AT_SCALE}
          rotation={AT_ROTATION}
          position={distalRegionPosition(detectDistalRegionFromUrl(url))}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <primitive object={processedScene} />
          {mirroredScene && (
            // scale=[-1,1,1] mirrors across the YZ plane. three.js
            // recognises the negative determinant on matrixWorld and flips
            // GL face culling accordingly, so lighting + visibility behave
            // correctly without touching individual material `side` flags.
            <group scale={[-1, 1, 1]}>
              <primitive object={mirroredScene} />
            </group>
          )}
        </group>
      )}
    </group>
  );
}

// ─── PROCEDURAL MUSCLE MESH (for trunk/head_neck regions) ───────────

function ProceduralMuscleMesh({
  muscle,
  material,
  isSelected,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: {
  muscle: MuscleData;
  material: THREE.Material;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const outlineRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => createMuscleGeometry(muscle), [muscle]);

  useFrame(() => {
    if (meshRef.current && isSelected) {
      const t = Date.now() * 0.003;
      meshRef.current.scale.setScalar(1 + Math.sin(t) * 0.015 * bodyMotion());
    } else if (meshRef.current) {
      meshRef.current.scale.setScalar(1);
    }
    if (outlineRef.current) outlineRef.current.visible = isSelected;
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(muscle.id); },
    [muscle.id, onSelect],
  );
  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHoverStart(muscle.id);
      document.body.style.cursor = 'pointer';
    },
    [muscle.id, onHoverStart],
  );
  const handlePointerOut = useCallback(
    () => { onHoverEnd(); document.body.style.cursor = 'default'; },
    [onHoverEnd],
  );

  return (
    <group position={muscle.position} rotation={muscle.rotation}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        material={material}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
      />
      <mesh
        ref={outlineRef}
        geometry={geometry}
        material={MATERIALS.outline}
        scale={1.05}
        visible={false}
      />
    </group>
  );
}

// ─── REGIONAL SOURCES CATALOGUE ─────────────────────────────────────
// Which GLBs ship muscles, and which region they fall under in our store.
//
// AnatomyTOOL's regional archives (upper-limb, lower-limb, trunk) ship
// RIGHT-SIDE meshes only — every muscle node is named with the `.r` suffix
// and positioned at negative X. The left side is expected to be mirrored by
// the client. We do that at runtime via `mirrorX: true`: the renderer
// clones each tagged mesh into a second <group scale={[-1,1,1]}> and
// rewrites its muscle id from `foo_r` to `foo_l`. Midline muscles (e.g.
// diaphragm, linea alba) are excluded from the mirror to avoid z-fighting
// at X=0.
//
// upper-limb.glb covers pectoral+arm+forearm+hand muscles
//   (88 .r + 1 midline → 176 after mirror).
// lower-limb.glb covers hip+thigh+leg+foot muscles
//   (70 .r + 1 midline → 140 after mirror).
// trunk.glb covers thorax+abdomen+back muscles (39 .r + 4 midline → 82
// after mirror) — derived from AnatomyTOOL's "Muscles of thorax, abdomen
// and back" model (CC BY-SA 4.0). Preprocessed by tools/preprocess-trunk.
// mjs: non-muscle groups (Bones, Fascia, Articular system) are stripped,
// and the 'Muscles of upper limb' duplicate is removed, leaving only
// Thorax / Abdomen / Back muscle groups renamed to the "X - muscles"
// convention that DASH_GROUP_RE expects.
//
// head-neck.glb already ships both sides (Z-Anatomy's
// MuscularSystem100.fbx has `.r` AND `.l` meshes), so it does NOT get
// mirrored (mirrorX: false). 131 muscles total across orbital, facial,
// masticatory, tongue, palate, neck, supra/infra-hyoid, pharyngeal, and
// laryngeal groups. Preprocessed by tools/preprocess-head-neck.mjs which
// extracts only head + cervical muscle groups from MuscularSystem100.fbx,
// flattens nested sub-groups, drops non-muscle support items (tarsi,
// tendinous rings, trochleas, aponeuroses), and renames groups to the
// "X - muscles" convention. Same metre-scale Y-up coord frame as
// AnatomyTOOL — no additional transform needed.
//
// V3 (Apr 2026): hand.glb / foot.glb come from the same Z-Anatomy
// MuscularSystem100.fbx (PC-Version branch) via tools/preprocess-hand-foot.
// mjs. We extract `Muscles of hand.g` (24 thenar / hypothenar / interossei
// / lumbrical / adductor pollicis nodes — 12 .r + 12 .l) and
// `Muscles of foot.g` (30 abductor / extensor brevis / interossei /
// lumbrical / quadratus / flexor & adductor hallucis nodes — 15 .r + 15 .l)
// with world transforms baked into vertex positions and normals, then
// re-parent them under "Hand - muscles" / "Foot - muscles" to match the
// DASH_GROUP_RE classifier. Both ship .r AND .l (mirrorX: false). The V3
// classification pass HIDES intrinsic-distal AnatomyTOOL meshes inside
// upper-limb.glb / lower-limb.glb (via isHandMuscle / isFootMuscle) so
// these Z-Anatomy distal meshes — which were sculpted to a Z-Anatomy bone
// skeleton — are the only render path for hand and foot intrinsics. The
// hand.glb / foot.glb URL pattern is detected by the renderer and bypasses
// the AT-distal hide so their own muscles render normally.
const REGIONAL_SOURCES: Array<{
  url: string;
  region: MuscleRegion;
  mirrorX?: boolean;
}> = [
  { url: '/models/regions/upper-limb.glb', region: 'upper_limb', mirrorX: true },
  { url: '/models/regions/lower-limb.glb', region: 'lower_limb', mirrorX: true },
  { url: '/models/regions/trunk.glb', region: 'trunk', mirrorX: true },
  { url: '/models/regions/head-neck.glb', region: 'head_neck', mirrorX: false },
  { url: '/models/regions/hand.glb', region: 'upper_limb', mirrorX: false },
  { url: '/models/regions/foot.glb', region: 'lower_limb', mirrorX: false },
];

// ─── MAIN MUSCULAR SYSTEM COMPONENT ─────────────────────────────────

export default function MuscularSystem() {
  const muscularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'muscular')?.enabled ?? false,
  );
  const clickedMuscleId = useAnatomyStore((s) => s.selectedMuscleId);
  const setSelectedMuscleId = useAnatomyStore((s) => s.setSelectedMuscleId);
  const selectedMuscleCatalogId = useAnatomyStore((s) => s.selectedMuscleCatalogId);
  const hoveredMuscleId = useAnatomyStore((s) => s.hoveredMuscleId);
  const setHoveredMuscleId = useAnatomyStore((s) => s.setHoveredMuscleId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const visibleRegions = useAnatomyStore((s) => s.visibleMuscleRegions);
  const setSelectedMuscleCatalogId = useAnatomyStore(
    (s) => s.setSelectedMuscleCatalogId,
  );
  const isolatedMuscleCatalogId = useAnatomyStore(
    (s) => s.isolatedMuscleCatalogId,
  );

  // Light up the shape that was clicked. If the panel is about another muscle,
  // that one was picked by name, so light up all of it instead.
  const clickedEntry = clickedMuscleId ? getNeetMuscleByMeshId(clickedMuscleId) : undefined;
  const selectedMuscleId = (clickedEntry?.id ?? null) === selectedMuscleCatalogId ? clickedMuscleId : selectedMuscleCatalogId;

  // Procedural muscles fill the regions AnatomyTOOL doesn't ship (trunk,
  // head_neck). Rich curated entries from Phase 1 still render as capsules.
  const proceduralMuscles = useMemo(() => {
    const anatomyToolRegions = new Set(REGIONAL_SOURCES.map((s) => s.region));
    return ALL_MUSCLES.filter(
      (m) =>
        visibleRegions.includes(m.region) &&
        !anatomyToolRegions.has(m.region) &&
        m.source !== 'anatomytool',
    );
  }, [visibleRegions]);

  const handleSelect = useCallback(
    (id: string) => {
      // Toggle: clicking the already-selected mesh clears selection entirely.
      if (selectedMuscleId === id) {
        setSelectedMuscleId(null);
        setSelectedMuscleCatalogId(null);
        return;
      }
      setSelectedMuscleId(id);
      // Map the mesh slug to a NEET catalog entry if one exists. Many slugs
      // (e.g. both heads + both sides of biceps brachii) can map to a single
      // entry. Meshes without a catalog entry still select normally — the
      // panel just won't show up for them.
      const entry = getNeetMuscleByMeshId(id);
      setSelectedMuscleCatalogId(entry ? entry.id : null);
    },
    [selectedMuscleId, setSelectedMuscleId, setSelectedMuscleCatalogId],
  );
  const handleHoverStart = useCallback(
    (id: string) => setHoveredMuscleId(id),
    [setHoveredMuscleId],
  );
  const handleHoverEnd = useCallback(
    () => setHoveredMuscleId(null),
    [setHoveredMuscleId],
  );

  if (!muscularEnabled) return null;

  return (
    <group name="muscular-system">
      {/* Regional GLBs from AnatomyTOOL — loaded once each, filtered to only
          show muscle meshes. */}
      {REGIONAL_SOURCES.map(({ url, region, mirrorX }) =>
        visibleRegions.includes(region) ? (
          <RegionalMuscleRenderer
            key={url}
            url={url}
            region={region}
            mirrorX={mirrorX}
            selectedMuscleId={selectedMuscleId}
            hoveredMuscleId={hoveredMuscleId}
            xrayMode={xrayMode}
            isolatedMuscleCatalogId={isolatedMuscleCatalogId}
            onSelect={handleSelect}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
          />
        ) : null,
      )}

      {/* Procedural capsule proxies for trunk / head_neck muscles. When an
          isolate target is active, skip any procedural muscle whose id isn't
          in the isolated catalog entry's mesh-id set. */}
      {(() => {
        const isolatedSet = isolatedMuscleCatalogId
          ? getMeshIdsForCatalogId(isolatedMuscleCatalogId)
          : null;
        return proceduralMuscles.map((muscle) => {
          if (isolatedSet && !isolatedSet.has(muscle.id)) return null;
          const isSelected = selectedMuscleId === muscle.id;
          const isHovered = hoveredMuscleId === muscle.id;
          return (
            <ProceduralMuscleMesh
              key={muscle.id}
              muscle={muscle}
              material={resolveMaterial('muscle', isSelected, isHovered, xrayMode)}
              isSelected={isSelected}
              onSelect={handleSelect}
              onHoverStart={handleHoverStart}
              onHoverEnd={handleHoverEnd}
            />
          );
        });
      })()}
    </group>
  );
}

