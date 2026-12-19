'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import {
  ENDOCRINE_COLORS,
  getEndocrineById,
  prettifyEndocrineName,
  type EndocrineKind,
} from '@/data/endocrineMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Endocrine System (Phase 10)
 *
 * Renders all endocrine glands from four Draco-compressed regional GLBs:
 *
 *   /models/endocrine/cranial.glb   — Hypothalamus, Adenohypophysis,
 *                                     Neurohypophysis, Pineal gland       (4)
 *   /models/endocrine/cervical.glb  — Thyroid + Superior/Inferior
 *                                     parathyroid L/R                     (5)
 *   /models/endocrine/thoracic.glb  — Left + Right lobe of thymus         (2)
 *   /models/endocrine/abdominal.glb — Suprarenal L/R, Pancreas, Testis L/R (5)
 *
 * The endocrine system's glands are scattered across THREE Z-Anatomy
 * source files (visceral, nervous, lymphatic) — see
 * tools/preprocess-endocrine.mjs for the pipeline. All three sources
 * share the same metre-scale Y-up frame so the four GLBs co-register
 * with every other system by construction.
 *
 * GENDER GATING — the endocrine system itself is gender-NEUTRAL (thyroid,
 * adrenals, pituitary etc. are not gender-specific). However the TESTIS
 * leaves in abdominal.glb are male-only geometry; they are hidden at
 * runtime when the store's `gender` flag is 'female'. The female gonad
 * (ovary) carries a catalogue entry (`modeled: false`) but no mesh; it
 * gains geometry when the female reproductive source lands.
 *
 * SHARED ORGANS — Thymus (lymphatic), Pancreas (digestive), and Testes
 * (reproductive) each render in two systems when both are enabled. They
 * overlap perfectly (same source verts, same frame), which is
 * pedagogically correct — these organs genuinely belong to both.
 *
 * No system-specific animation flag — like reproductive, there is no
 * obvious always-on physiological motion to suggest. Only the shared
 * selection-pulse runs on the currently-selected leaf.
 */

// ─── MATERIAL HELPERS ────────────────────────────────────────────────

function makeBase(color: string, doubleSided: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.5,
    metalness: 0.03,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.5,
    sheen: 0.18,
    sheenRoughness: 0.6,
  });
}

function makeHover(color: string, emissive: string, doubleSided: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.35,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.58,
  });
}

function makeSelected(color: string, emissive: string, doubleSided: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.3,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.55,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.68,
  });
}

function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.34,
    roughness: 0.2,
    metalness: 0.0,
    clearcoat: 0.2,
    transmission: 0.3,
    thickness: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.25,
  });
}

function makeXrayHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.5,
    roughness: 0.2,
    metalness: 0.0,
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
    opacity: 0.66,
    roughness: 0.2,
    metalness: 0.04,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.5,
  });
}

// ─── MATERIAL TABLE ──────────────────────────────────────────────────

interface MaterialSet {
  base: THREE.Material;
  hover: THREE.Material;
  selected: THREE.Material;
  xray: THREE.Material;
  xrayHover: THREE.Material;
  xraySelected: THREE.Material;
}

// Every endocrine leaf in the modelled set is a solid organ — no hollow
// shells need THREE.DoubleSide (unlike the urinary bladder or stomach).
// Kept as an explicit table so a future hollow leaf has an obvious place
// to flip. The `ovary` entry is present so the kind map is complete, even
// though no mesh uses it yet.
const DOUBLE_SIDED: Record<EndocrineKind, boolean> = {
  hypothalamus:     false,
  adenohypophysis:  false,
  neurohypophysis:  false,
  pineal:           false,
  thyroid:          false,
  parathyroid:      false,
  thymus:           false,
  adrenal:          false,
  pancreatic_islet: false,
  testis:           false,
  ovary:            false,
};

const MATERIALS: Record<EndocrineKind, MaterialSet> = {} as Record<EndocrineKind, MaterialSet>;

// Shift a hex colour towards white for hover/selected states.
function lighten(hex: string, t: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), t);
  return `#${c.getHexString()}`;
}

(Object.keys(ENDOCRINE_COLORS) as EndocrineKind[]).forEach((kind) => {
  const base = ENDOCRINE_COLORS[kind];
  const ds = DOUBLE_SIDED[kind];
  const h1 = lighten(base, 0.25);
  const h2 = lighten(base, 0.45);
  MATERIALS[kind] = {
    base:         makeBase(base, ds),
    hover:        makeHover(h1, h1, ds),
    selected:     makeSelected(h2, h2, ds),
    xray:         makeXray(lighten(base, 0.3)),
    xrayHover:    makeXrayHover(lighten(base, 0.35), h1),
    xraySelected: makeXraySelected(lighten(base, 0.4), h2),
  };
});

function resolveMaterial(
  kind: EndocrineKind,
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

// ─── LOADER ──────────────────────────────────────────────────────────

function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  return loader;
}

// ─── CLASSIFICATION ──────────────────────────────────────────────────

// Each leaf carries its raw Z-Anatomy mesh name. We classify the
// EndocrineKind from that name so the right material colour is applied.
// Order matters — `parathyroid` MUST be tested before `thyroid`, and the
// specific pituitary lobes before any generic "hypophysis" rule.
const KIND_PREFIXES: Array<[RegExp, EndocrineKind]> = [
  [/hypothalamus/i,    'hypothalamus'],
  [/adenohypophysis/i, 'adenohypophysis'],
  [/neurohypophysis/i, 'neurohypophysis'],
  [/pineal/i,          'pineal'],
  [/parathyroid/i,     'parathyroid'],  // before thyroid!
  [/thyroid/i,         'thyroid'],
  [/thymus/i,          'thymus'],
  [/suprarenal|adrenal/i, 'adrenal'],
  [/pancrea|islet/i,   'pancreatic_islet'],
  [/testis|testicle/i, 'testis'],
  [/ovary|ovarian/i,   'ovary'],
];

function classifyKind(name: string): EndocrineKind {
  for (const [re, kind] of KIND_PREFIXES) {
    if (re.test(name)) return kind;
  }
  // Fallback — unclassified endocrine leaves render as thyroid tissue.
  return 'thyroid';
}

// ─── SLUG HELPERS ─────────────────────────────────────────────────────

function getNodeName(node: THREE.Object3D): string {
  const u = node.userData?.name;
  return typeof u === 'string' && u.length > 0 ? u : node.name ?? '';
}

function sideFromName(n: string): 'left' | 'right' | 'center' {
  // .r / .l suffix (Z-Anatomy convention).
  if (/\.r\s*$/i.test(n)) return 'right';
  if (/\.l\s*$/i.test(n)) return 'left';
  // "Left lobe of thymus" / "Right lobe of thymus" (Z-Anatomy lymphatic).
  if (/^left\b/i.test(n)) return 'left';
  if (/^right\b/i.test(n)) return 'right';
  return 'center';
}

function slugifyName(raw: string): string {
  // Strip the Z-Anatomy .l / .r suffix; "Left … / Right …" prefixes flow
  // through into the slug as `left_…` / `right_…` (which is how the
  // thymus lobes are named in the metadata catalogue).
  const side = /\.(r|l)\s*$/i.test(raw) ? sideFromName(raw) : 'center';
  const base = raw.replace(/\.(r|l)\s*$/i, '').trim();
  const slug = base
    .toLowerCase()
    .replace(/​/g, '')
    .replace(/[()']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return side === 'left' ? `${slug}_l` : side === 'right' ? `${slug}_r` : slug;
}

// Testis leaves are male-only geometry. Hide them when the gender toggle
// is set to female; show everything else regardless of gender.
function isMaleOnlyLeaf(rawName: string): boolean {
  return /testis|testicle/i.test(rawName);
}

// ─── REGIONAL RENDERER ─────────────────────────────────────────────────

type EndocrineRegionKey = 'cranial' | 'cervical' | 'thoracic' | 'abdominal';

interface RegionalEndocrineRendererProps {
  url: string;
  region: EndocrineRegionKey;
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  xrayMode: boolean;
  gender: 'male' | 'female';
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalEndocrineRenderer({
  url,
  region,
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  xrayMode,
  gender,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalEndocrineRendererProps) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGltf(null);
    setLoadError(null);
    const loader = createGltfLoader();
    loader.load(
      url,
      (result) => {
        if (cancelled) return;
        setGltf(result);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.error(`[EndocrineSystem:${region}] failed to load ${url}:`, err);
        setLoadError(String(err));
      },
    );
    return () => { cancelled = true; };
  }, [url, region]);

  const { processedScene, meshMap, kindMap, maleOnlyIds } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        meshMap: new Map<string, THREE.Mesh>(),
        kindMap: new Map<THREE.Mesh, EndocrineKind>(),
        maleOnlyIds: new Set<string>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, EndocrineKind>();
    const maleOnlyIds = new Set<string>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyKind(raw);
      child.userData.endocrineId = id;
      child.userData.endocrineKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      if (!meshMap.has(id)) meshMap.set(id, child);
      kindMap.set(child, kind);
      if (isMaleOnlyLeaf(raw)) maleOnlyIds.add(id);
    });

    // Force all non-mesh ancestors visible.
    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) node.visible = true;
    });

    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(
        `[EndocrineSystem:${region}] loaded ${url.split('/').pop()} — ${meshMap.size} leaves` +
        (maleOnlyIds.size > 0 ? ` (${maleOnlyIds.size} male-only)` : ''),
      );
    }
    return { processedScene: cloned, meshMap, kindMap, maleOnlyIds };
  }, [gltf, url, region]);

  // Visibility: isolate > male-only-gender-gate > hidden > normal.
  useEffect(() => {
    meshMap.forEach((mesh, id) => {
      if (isolatedId !== null) {
        mesh.visible = id === isolatedId;
      } else if (gender !== 'male' && maleOnlyIds.has(id)) {
        // Male-only leaves (testis L/R) hidden for a female body.
        mesh.visible = false;
      } else {
        mesh.visible = !hiddenIds.includes(id);
      }
    });
  }, [meshMap, hiddenIds, isolatedId, gender, maleOnlyIds]);

  // Material swaps.
  useEffect(() => {
    meshMap.forEach((mesh, id) => {
      const kind = kindMap.get(mesh);
      if (!kind) return;
      mesh.material = resolveMaterial(kind, id === selectedId, id === hoveredId, xrayMode);
    });
  }, [meshMap, kindMap, selectedId, hoveredId, xrayMode]);

  // Selection pulse — the only animation this system runs.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current = selectedId ? (meshMap.get(selectedId) ?? null) : null;
  }, [meshMap, selectedId]);

  useFrame(() => {
    const now = Date.now();
    meshMap.forEach((mesh) => {
      if (mesh === selectedMeshRef.current) return;
      if (mesh.scale.x !== 1) mesh.scale.setScalar(1);
    });
    if (selectedMeshRef.current) {
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(now * 0.003) * 0.015 * bodyMotion());
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.endocrineId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.endocrineId as string | undefined;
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

  // Suppress unused-import warnings — these are re-exported for downstream
  // info-panel components so they can import from a single module.
  void getEndocrineById;
  void prettifyEndocrineName;

  if (loadError || !processedScene) return null;

  return (
    <group name={`endocrine-region-${region}`}>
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

// ─── REGIONAL SOURCES ────────────────────────────────────────────────

const REGIONAL_SOURCES: Array<{ url: string; region: EndocrineRegionKey }> = [
  { url: '/models/endocrine/cranial.glb',   region: 'cranial' },
  { url: '/models/endocrine/cervical.glb',  region: 'cervical' },
  { url: '/models/endocrine/thoracic.glb',  region: 'thoracic' },
  { url: '/models/endocrine/abdominal.glb', region: 'abdominal' },
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function EndocrineSystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'endocrine')?.enabled ?? false,
  );
  const gender = useAnatomyStore((s) => s.gender);
  const visibleRegions = useAnatomyStore((s) => s.visibleEndocrineRegions);
  const selectedId = useAnatomyStore((s) => s.selectedEndocrineId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedEndocrineId);
  const hoveredId = useAnatomyStore((s) => s.hoveredEndocrineId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredEndocrineId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenEndocrineIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedEndocrineId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);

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
    <group name="endocrine-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map((s) => (
        <RegionalEndocrineRenderer
          key={s.url}
          url={s.url}
          region={s.region}
          selectedId={selectedId}
          hoveredId={hoveredId}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          xrayMode={xrayMode}
          gender={gender}
          onSelect={handleSelect}
          onHoverStart={handleHoverStart}
          onHoverEnd={handleHoverEnd}
        />
      ))}
    </group>
  );
}
