'use client';

import { useMemo, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { nervousKind, nervousSubregion } from '@/lib/nervousKinds';
import { partId, partName } from '@/lib/partNames';
import { useParts } from '@/lib/useParts';
import type { NervousSubregion } from '@/store/useAnatomyStore';
import { NERVOUS_COLORS, getNervousById, type NervousRegion, type NervousType } from '@/data/nervousMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Nervous System (Phase 6)
 *
 * Renders the brain, spinal cord, cranial + peripheral nerves, autonomic
 * chain and special-sense organs by loading four regional GLBs:
 *   /models/nervous/central.glb     — brain (cerebrum / cerebellum /
 *                                     brainstem), spinal cord, meninges,
 *                                     ventricular ependyma
 *   /models/nervous/cranial.glb     — 12 cranial-nerve pairs
 *   /models/nervous/peripheral.glb  — spinal nerves, brachial / lumbar /
 *                                     sacral plexuses, autonomic chain,
 *                                     ganglia, nerve roots
 *   /models/nervous/sense.glb       — eyeball + lacrimal apparatus,
 *                                     external / middle / internal ear
 *
 * Source: Z-Anatomy `NervousSystem100.fbx` (PC-Version branch,
 * CC BY-SA 4.0). Same metre-scale Y-up world frame as the existing
 * Z-Anatomy GLBs (skeletal, muscular, visceral, cardiovascular,
 * respiratory, digestive), so we apply the same `AT_SCALE` /
 * `AT_ROTATION` / `AT_POSITION` transforms and the brain drops
 * naturally inside the cranial vault, the cord lies inside the vertebral
 * canal, the cranial nerves emerge through the correct foramina, and
 * the peripheral nerves run alongside the existing arteries.
 *
 * Group-name convention used in the preprocessed GLBs:
 *   "Cerebrum - central"        → brain (cortical surfaces, lobes)
 *   "Cerebellum - central"      → cerebellum
 *   "Brainstem - central"       → brainstem
 *   "Spinal cord - central"     → spinal_cord
 *   "Meninges - central"        → meninges (DoubleSide)
 *   "Ependyma - central"        → ventricle (DoubleSide)
 *   "Cranial nerves - cranial"  → cranial_nerve
 *   "Spinal nerves - peripheral" → spinal_nerve / plexus / peripheral_nerve
 *                                  (refined by leaf-name keywords)
 *   "Autonomic - peripheral"    → autonomic
 *   "Roots - peripheral"        → spinal_nerve
 *   "Ganglia - peripheral"      → ganglion
 *   "Eyeball - sense"           → eye
 *   "Accessory visual - sense"  → eye
 *   "External/Middle/Internal ear - sense" → ear
 */

// ─── MATERIALS ──────────────────────────────────────────────────────
//
// Fourteen kinds × {base, hover, selected, xray, xrayHover, xraySelected}.
// Cached at module scope so material swaps cost a reference change, not
// a GPU upload.

// Helpers — same shape as RespiratorySystem.tsx but tuned for the nervous
// palette. `wet` drives clearcoat (brain has a slight glisten from CSF
// surface, nerves are dull, cornea is highest); `subsurface` adds a
// faint emissive that simulates light scattering through thin tissue
// without a real SSS pass.
function makeBase(
  color: string,
  opts: { wet?: number; subsurface?: string; metal?: number; doubleSide?: boolean } = {},
): THREE.MeshPhysicalMaterial {
  const wet = opts.wet ?? 0.3;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.55,
    metalness: opts.metal ?? 0.04,
    clearcoat: 0.25 + wet * 0.5,
    clearcoatRoughness: 0.4 - wet * 0.25,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.5 + wet * 0.25,
    sheen: 0.15,
    sheenRoughness: 0.65,
  });
  if (opts.subsurface) {
    mat.emissive = new THREE.Color(opts.subsurface);
    mat.emissiveIntensity = 0.06;
  }
  return mat;
}

function makeHover(color: string, emissive: string, doubleSide = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.4,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.65,
  });
}

function makeSelected(color: string, emissive: string, doubleSide = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.6,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.75,
  });
}

function makeXray(color: string, opacity = 0.32): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.2,
    transmission: 0.3,
    thickness: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.3,
  });
}

function makeXrayHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.55,
    roughness: 0.18,
    metalness: 0.0,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.5,
  });
}

function makeXraySelected(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.7,
    roughness: 0.18,
    metalness: 0.05,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.6,
  });
}

interface MaterialSet {
  base: THREE.Material;
  hover: THREE.Material;
  selected: THREE.Material;
  xray: THREE.Material;
  xrayHover: THREE.Material;
  xraySelected: THREE.Material;
}

const MATERIALS: Record<NervousType, MaterialSet> = {
  // Cortex + spinal cord — warm cream-pink, slight CSF-glisten.
  brain: {
    base: makeBase(NERVOUS_COLORS.brain, { wet: 0.4, subsurface: '#7a3a30' }),
    hover: makeHover('#fad8c8', '#a04a3a'),
    selected: makeSelected('#fbe5d4', '#c05a44'),
    xray: makeXray('#e9c8b6'),
    xrayHover: makeXrayHover('#fad8c8', '#c05a44'),
    xraySelected: makeXraySelected('#fbe5d4', '#d8654a'),
  },
  cerebellum: {
    // Slightly more vascular — pinker tint than the cortex.
    base: makeBase(NERVOUS_COLORS.cerebellum, { wet: 0.4, subsurface: '#7a3030' }),
    hover: makeHover('#f0c2b0', '#9a3a30'),
    selected: makeSelected('#f8d2bc', '#b8453a'),
    xray: makeXray('#dfb8a4'),
    xrayHover: makeXrayHover('#f0c2b0', '#b8453a'),
    xraySelected: makeXraySelected('#f8d2bc', '#cf524a'),
  },
  brainstem: {
    // Warmer tan — transition zone.
    base: makeBase(NERVOUS_COLORS.brainstem, { wet: 0.35, subsurface: '#5a2818' }),
    hover: makeHover('#e8b89a', '#7a3a20'),
    selected: makeSelected('#f0c8a8', '#9a4a28'),
    xray: makeXray('#d4a888'),
    xrayHover: makeXrayHover('#e8b89a', '#9a4a28'),
    xraySelected: makeXraySelected('#f0c8a8', '#b85a30'),
  },
  spinal_cord: {
    // Same parenchyma family as brain.
    base: makeBase(NERVOUS_COLORS.spinal_cord, { wet: 0.35, subsurface: '#5a2820' }),
    hover: makeHover('#fad0c0', '#9a3828'),
    selected: makeSelected('#fbdcc8', '#b8443a'),
    xray: makeXray('#e9c8b6'),
    xrayHover: makeXrayHover('#fad0c0', '#b8443a'),
    xraySelected: makeXraySelected('#fbdcc8', '#cf5848'),
  },
  meninges: {
    // Translucent dura-cream. Always DoubleSide — meninges in this asset
    // are shells with no inner geometry; single-sided rendering would
    // produce visible "back-wall" holes. Same rule as the digestive
    // system's hollow-organ shells.
    base: makeBase(NERVOUS_COLORS.meninges, { wet: 0.5, subsurface: '#a89070', doubleSide: true }),
    hover: makeHover('#f7eddc', '#a89070', true),
    selected: makeSelected('#fff5e0', '#c0a080', true),
    xray: makeXray('#f3e6d8', 0.20),
    xrayHover: makeXrayHover('#f7eddc', '#c0a080'),
    xraySelected: makeXraySelected('#fff5e0', '#d0b090'),
  },
  ventricle: {
    // Watery cyan-grey to evoke CSF. DoubleSide for the same reason as
    // meninges — the ependymal lining is a thin shell.
    base: makeBase(NERVOUS_COLORS.ventricle, { wet: 0.7, subsurface: '#205060', doubleSide: true }),
    hover: makeHover('#c4dce4', '#3a708a', true),
    selected: makeSelected('#d4e4ec', '#4a90b0', true),
    xray: makeXray('#a8c4ce', 0.28),
    xrayHover: makeXrayHover('#c4dce4', '#4a90b0'),
    xraySelected: makeXraySelected('#d4e4ec', '#5aa0c0'),
  },
  // ── Nerves ──────────────────────────────────────────────────────
  cranial_nerve: {
    // Bright nerve-yellow. No subsurface — nerves render as solid
    // chamois cords, not translucent tissue.
    base: makeBase(NERVOUS_COLORS.cranial_nerve, { wet: 0.15 }),
    hover: makeHover('#fbe8a0', '#806020'),
    selected: makeSelected('#fff0b8', '#a07820'),
    xray: makeXray('#f0d780'),
    xrayHover: makeXrayHover('#fbe8a0', '#a07820'),
    xraySelected: makeXraySelected('#fff0b8', '#b88a30'),
  },
  spinal_nerve: {
    // Slightly dustier yellow than cranial — they sit alongside the
    // brighter plexus meshes and we want the plexus to pop.
    base: makeBase(NERVOUS_COLORS.spinal_nerve, { wet: 0.15 }),
    hover: makeHover('#f7e090', '#705a18'),
    selected: makeSelected('#ffeeb0', '#907018'),
    xray: makeXray('#e8c870'),
    xrayHover: makeXrayHover('#f7e090', '#907018'),
    xraySelected: makeXraySelected('#ffeeb0', '#a88420'),
  },
  plexus: {
    // Saturated ochre — the "highlight" colour of the nerve family.
    base: makeBase(NERVOUS_COLORS.plexus, { wet: 0.18 }),
    hover: makeHover('#fad08a', '#806020'),
    selected: makeSelected('#ffe0a0', '#a07820'),
    xray: makeXray('#f0c050'),
    xrayHover: makeXrayHover('#fad08a', '#a07820'),
    xraySelected: makeXraySelected('#ffe0a0', '#b88a30'),
  },
  peripheral_nerve: {
    // Deeper yellow — the named distal nerves (median, ulnar, sciatic).
    base: makeBase(NERVOUS_COLORS.peripheral_nerve, { wet: 0.15 }),
    hover: makeHover('#f0d488', '#705820'),
    selected: makeSelected('#ffe898', '#907020'),
    xray: makeXray('#e0bc60'),
    xrayHover: makeXrayHover('#f0d488', '#907020'),
    xraySelected: makeXraySelected('#ffe898', '#a88030'),
  },
  ganglion: {
    // Dusty rose — nerve-bundle cell bodies are pinker than nerves.
    base: makeBase(NERVOUS_COLORS.ganglion, { wet: 0.25, subsurface: '#5a2828' }),
    hover: makeHover('#e8aca0', '#7a382a'),
    selected: makeSelected('#f0bcaa', '#9a482a'),
    xray: makeXray('#d4948c'),
    xrayHover: makeXrayHover('#e8aca0', '#9a482a'),
    xraySelected: makeXraySelected('#f0bcaa', '#b8583a'),
  },
  autonomic: {
    // Sympathetic-chain yellow — slightly warmer than spinal_nerve so
    // the chain reads as a coherent vertical column even when overlapping
    // segmental nerves.
    base: makeBase(NERVOUS_COLORS.autonomic, { wet: 0.18 }),
    hover: makeHover('#f0d484', '#806020'),
    selected: makeSelected('#fae098', '#a07820'),
    xray: makeXray('#e8c87a'),
    xrayHover: makeXrayHover('#f0d484', '#a07820'),
    xraySelected: makeXraySelected('#fae098', '#b88a30'),
  },
  // ── Sense organs ────────────────────────────────────────────────
  eye: {
    // Cool sclera blue-grey. The cornea + lens use the same kind but
    // their existing `wet` from makeBase plus the surrounding env light
    // makes them read as glistening surfaces.
    base: makeBase(NERVOUS_COLORS.eye, { wet: 0.6, subsurface: '#304050' }),
    hover: makeHover('#cad4dc', '#4a6480'),
    selected: makeSelected('#dae0e8', '#5a78a0'),
    xray: makeXray('#aab4c0'),
    xrayHover: makeXrayHover('#cad4dc', '#5a78a0'),
    xraySelected: makeXraySelected('#dae0e8', '#6a88b8'),
  },
  ear: {
    // Ivory cartilage — softens the cochlea's bony reading without
    // rendering it as bare white.
    base: makeBase(NERVOUS_COLORS.ear, { wet: 0.25 }),
    hover: makeHover('#f4e8d0', '#80684a'),
    selected: makeSelected('#fcf0d8', '#a07c50'),
    xray: makeXray('#e8d8c0'),
    xrayHover: makeXrayHover('#f4e8d0', '#a07c50'),
    xraySelected: makeXraySelected('#fcf0d8', '#b88a58'),
  },
};

function resolveMaterial(
  kind: NervousType,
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

// ─── DRACO-AWARE LOADER ─────────────────────────────────────────────
function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  return loader;
}

// ─── NODE CLASSIFICATION ────────────────────────────────────────────
//
// Walk parent chain and find the nearest ancestor whose name ends with
// `- central` / `- cranial` / `- peripheral` / `- sense`. The dash-prefix
// word identifies the sub-category, which lib/nervousKinds.ts then maps to
// one of the fourteen render kinds.

const DASH_RE = /^(.+?)\s*-\s*(central|cranial|peripheral|sense)\s*$/i;

function classifyNervousKind(mesh: THREE.Object3D): NervousType | null {
  for (let node = mesh.parent; node; node = node.parent) {
    const m = partName(node).match(DASH_RE);
    if (m) return nervousKind(m[2].toLowerCase() as NervousRegion, m[1].trim(), partName(mesh));
  }
  return null;
}

// ─── REGIONAL NERVOUS RENDERER ──────────────────────────────────────

interface RegionalNervousRendererProps {
  url: string;
  region: 'central' | 'cranial' | 'peripheral' | 'sense';
  selectedId: string | null;
  hoveredId: string | null;
  xrayMode: boolean;
  /** Mesh slugs the user has hidden via the InfoPanel eye-toggle. */
  hiddenIds: ReadonlyArray<string>;
  /**
   * Currently-visible sub-region toggles. A mesh whose classified
   * sub-region key is NOT in this set is hidden from the viewport.
   * Meshes that don't map to any sub-region (cranial nerves) are
   * unaffected.
   */
  visibleSubregions: ReadonlyArray<NervousSubregion>;
  /**
   * If non-null, only the mesh whose slug equals this id stays visible —
   * everything else (including in other regions) is hidden. Mirrors the
   * respiratory system's catalog-isolate.
   */
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalNervousRenderer({
  url,
  region,
  selectedId,
  hoveredId,
  xrayMode,
  hiddenIds,
  visibleSubregions,
  isolatedId,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalNervousRendererProps) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGltf(null);
    setLoadError(null);

    const tryLoad = async () => {
      // HEAD probe first — when the preprocessor hasn't been run yet
      // the GLB 404s; one info-level message is friendlier than a wall
      // of red GLTFLoader / next.js errors.
      try {
        const head = await fetch(url, { method: 'HEAD' });
        if (cancelled) return;
        if (!head.ok) {
          if (typeof window !== 'undefined') {
            // eslint-disable-next-line no-console
            console.info(
              `[NervousSystem:${region}] ${url} not built yet — run \`node tools/preprocess-nervous.mjs\` (after FBX2glTF on Z-Anatomy NervousSystem100.fbx) to generate it.`,
            );
          }
          setLoadError('asset-missing');
          return;
        }
      } catch {
        // Network / CORS / offline — fall through and let the loader
        // path surface the real error.
      }

      const loader = createGltfLoader();
      if (typeof window !== 'undefined') {
        // eslint-disable-next-line no-console
        console.warn(`[NervousSystem:${region}] loading ${url} …`);
      }
      loader.load(
        url,
        (result) => {
          if (cancelled) return;
          if (typeof window !== 'undefined') {
            // eslint-disable-next-line no-console
            console.warn(
              `[NervousSystem:${region}] loaded — ${result.scene.children.length} top-level groups`,
            );
          }
          setGltf(result);
        },
        undefined,
        (err) => {
          if (cancelled) return;
          // eslint-disable-next-line no-console
          console.error(`[NervousSystem:${region}] failed to load ${url}:`, err);
          setLoadError(String(err));
        },
      );
    };

    void tryLoad();
    return () => { cancelled = true; };
  }, [url, region]);

  // Classify + tag every mesh in the loaded scene. Clone first because
  // GLTFLoader caches the parsed scene and reusing it across mounts
  // would cross-contaminate userData / materials.
  const { processedScene, kindByMesh } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        kindByMesh: new Map<THREE.Mesh, NervousType>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const kindByMesh = new Map<THREE.Mesh, NervousType>();
    let unclassified = 0;

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const kind = classifyNervousKind(child);
      if (!kind) {
        child.visible = false;
        unclassified++;
        return;
      }
      child.userData.nervousId = partId(partName(child));
      child.userData.nervousKind = kind;
      child.userData.nervousSubregion = nervousSubregion(region, kind);
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      kindByMesh.set(child, kind);
    });

    // Defensive: force every non-mesh ancestor visible.
    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) node.visible = true;
    });

    if (typeof window !== 'undefined') {
      const bbox = new THREE.Box3();
      cloned.traverse((node) => {
        if (node instanceof THREE.Mesh && node.visible) {
          node.geometry.computeBoundingBox();
          if (node.geometry.boundingBox) bbox.union(node.geometry.boundingBox);
        }
      });
      const min = bbox.min;
      const max = bbox.max;
      // eslint-disable-next-line no-console
      console.warn(
        `[NervousSystem:${region}] classified ${url.split('/').pop()} — ` +
          `${kindByMesh.size} meshes, ${unclassified} unclassified · ` +
          `bbox x[${min.x.toFixed(2)}..${max.x.toFixed(2)}] ` +
          `y[${min.y.toFixed(2)}..${max.y.toFixed(2)}] ` +
          `z[${min.z.toFixed(2)}..${max.z.toFixed(2)}]`,
      );
    }

    return { processedScene: cloned, kindByMesh };
  }, [gltf, region, url]);

  // Parts outside every sub-region, such as the cranial nerves, only follow
  // the switch of their region.
  const isOn = useCallback((mesh: THREE.Mesh) => {
    const subregion = mesh.userData.nervousSubregion as NervousSubregion | null;
    return !subregion || visibleSubregions.includes(subregion);
  }, [visibleSubregions]);
  useParts('nervous', kindByMesh, { selectedId, hoveredId, isolatedId, hiddenIds, xrayMode }, resolveMaterial, isOn);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.nervousId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.nervousId as string | undefined;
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

  if (loadError || !processedScene) return null;

  return (
    <group name={`nervous-region-${region}`}>
      <group
        scale={AT_SCALE}
        rotation={AT_ROTATION}
        position={AT_POSITION}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <primitive object={processedScene} />
      </group>
    </group>
  );
}

// ─── REGIONAL SOURCES ───────────────────────────────────────────────

const REGIONAL_SOURCES: Array<{
  url: string;
  region: 'central' | 'cranial' | 'peripheral' | 'sense';
}> = [
  { url: '/models/nervous/central.glb',    region: 'central' },
  { url: '/models/nervous/cranial.glb',    region: 'cranial' },
  { url: '/models/nervous/peripheral.glb', region: 'peripheral' },
  { url: '/models/nervous/sense.glb',      region: 'sense' },
];

// ─── MAIN COMPONENT ─────────────────────────────────────────────────

export default function NervousSystem() {
  const nervousEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'nervous')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleNervousRegions);
  const visibleSubregions = useAnatomyStore((s) => s.visibleNervousSubregions);
  const selectedId = useAnatomyStore((s) => s.selectedNervousId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedNervousId);
  const hoveredId = useAnatomyStore((s) => s.hoveredNervousId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredNervousId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const hiddenIds = useAnatomyStore((s) => s.hiddenNervousIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedNervousId);

  const handleSelect = useCallback(
    (id: string) => {
      // Toggle: clicking the already-selected part clears the selection.
      if (selectedId === id) {
        setSelectedId(null);
        return;
      }
      setSelectedId(id);
    },
    [selectedId, setSelectedId],
  );

  const handleHoverStart = useCallback(
    (id: string) => setHoveredId(id),
    [setHoveredId],
  );
  const handleHoverEnd = useCallback(
    () => setHoveredId(null),
    [setHoveredId],
  );

  // Suppress lint warning: getNervousById is re-exported here so the
  // info-panel and tooltip components can import a stable runtime
  // helper from a single module. Keeping the import inside this file
  // prevents tree-shaking from dropping nervousMetadata when the panel
  // isn't rendered yet.
  void getNervousById;

  if (!nervousEnabled) return null;

  return (
    <group name="nervous-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map(
        (s) => (
          <RegionalNervousRenderer
            key={s.url}
            url={s.url}
            region={s.region}
            selectedId={selectedId}
            hoveredId={hoveredId}
            xrayMode={xrayMode}
            hiddenIds={hiddenIds}
            visibleSubregions={visibleSubregions}
            isolatedId={isolatedId}
            onSelect={handleSelect}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
          />
        ),
      )}
    </group>
  );
}
