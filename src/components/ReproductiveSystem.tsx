'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import {
  REPRODUCTIVE_COLORS,
  getReproductiveById,
  prettifyReproductiveName,
  type ReproductiveKind,
} from '@/data/reproductiveMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Reproductive System (Phase 9)
 *
 * Renders the (male) reproductive system from three Draco-compressed GLBs:
 *
 *   /models/reproductive/gonads.glb   — Testis L/R + Epididymis L/R
 *   /models/reproductive/ducts.glb    — Ductus deferens L/R, Seminal gland
 *                                       L/R, Prostate, Ejaculatory duct L/R
 *   /models/reproductive/external.glb — Glans penis, Corpus cavernosum,
 *                                       Corpus spongiosum
 *
 * (source: Z-Anatomy VisceralSystem100.fbx → tools/.cache/visceral.glb,
 *  baked by tools/preprocess-reproductive.mjs)
 *
 * GENDER GATING: the Z-Anatomy visceral conversion contains ONLY the male
 * genital system. This component therefore renders nothing unless the
 * store's `gender` flag is 'male'. When the gender toggle is set to
 * 'female' the reproductive system is simply absent — female anatomy will
 * need a separate Z-Anatomy source before a FemaleReproductiveSystem can
 * be built.
 *
 * Kind classifier: each leaf mesh is classified into a ReproductiveKind
 * from its raw Z-Anatomy name, which drives the material colour. Every
 * reproductive leaf in this dataset is a solid organ or a closed tube, so
 * none need THREE.DoubleSide (unlike the hollow urinary / digestive
 * shells).
 *
 * No system-specific animation flag — there is no obvious always-on
 * physiological motion to suggest (unlike the heartbeat / breathing /
 * peristalsis pulses of the other systems). Only the shared
 * selection-pulse runs, on the currently-selected mesh.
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

// Every reproductive leaf in this dataset is a solid organ (testis,
// epididymis, seminal gland, prostate, erectile bodies, glans) or a
// closed muscular tube (ductus deferens, ejaculatory duct) — none are
// the hollow single-sided shells that need THREE.DoubleSide. Kept as an
// explicit table so a future hollow leaf (if one is ever added) has an
// obvious place to flip.
const DOUBLE_SIDED: Record<ReproductiveKind, boolean> = {
  testis:            false,
  epididymis:        false,
  ductus_deferens:   false,
  seminal_gland:     false,
  prostate:          false,
  ejaculatory_duct:  false,
  corpus_cavernosum: false,
  corpus_spongiosum: false,
  glans:             false,
  uterus:            false,
  cervix:            false,
  fallopian_tube:    false,
  fimbriae:          false,
  ovary:             false,
  ovarian_ligament:  false,
  vagina:            false,
  clitoris:          false,
  bartholin:         false,
  vestibular_bulb:   false,
};

const MATERIALS: Record<ReproductiveKind, MaterialSet> = {} as Record<ReproductiveKind, MaterialSet>;

// Shift a hex colour towards white for hover/selected states.
function lighten(hex: string, t: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), t);
  return `#${c.getHexString()}`;
}

(Object.keys(REPRODUCTIVE_COLORS) as ReproductiveKind[]).forEach((kind) => {
  const base = REPRODUCTIVE_COLORS[kind];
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
  kind: ReproductiveKind,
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

// Each leaf carries its raw Z-Anatomy mesh name (e.g. "Testis.l",
// "Ductus deferens.r", "Prostate", "Glans penis"). We classify the
// ReproductiveKind from that name so the right material colour is
// applied. Order matters — more specific patterns first.
const KIND_PREFIXES: Array<[RegExp, ReproductiveKind]> = [
  [/ejaculatory/i,                 'ejaculatory_duct'],
  [/ductus\s*deferens|vas\s*deferens/i, 'ductus_deferens'],
  [/seminal/i,                     'seminal_gland'],
  [/prostate/i,                    'prostate'],
  [/epididymis/i,                  'epididymis'],
  [/glans/i,                       'glans'],
  [/corpus\s*cavernosum/i,         'corpus_cavernosum'],
  [/corpus\s*spongiosum/i,         'corpus_spongiosum'],
  [/testis|testicle/i,             'testis'],
];

function classifyKind(name: string): ReproductiveKind {
  for (const [re, kind] of KIND_PREFIXES) {
    if (re.test(name)) return kind;
  }
  // Fallback — unclassified leaves render as gonadal tissue.
  return 'testis';
}

// ─── SLUG HELPERS ─────────────────────────────────────────────────────

function getNodeName(node: THREE.Object3D): string {
  const u = node.userData?.name;
  return typeof u === 'string' && u.length > 0 ? u : node.name ?? '';
}

function sideFromName(n: string): 'left' | 'right' | 'center' {
  if (/\.r\s*$/i.test(n)) return 'right';
  if (/\.l\s*$/i.test(n)) return 'left';
  return 'center';
}

function slugifyName(raw: string): string {
  const side = sideFromName(raw);
  const base = raw.replace(/\.(r|l)\s*$/i, '').trim();
  const slug = base
    .toLowerCase()
    .replace(/​/g, '')
    .replace(/[()']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return side === 'left' ? `${slug}_l` : side === 'right' ? `${slug}_r` : slug;
}

// ─── REGIONAL RENDERER ─────────────────────────────────────────────────

interface RegionalReproductiveRendererProps {
  url: string;
  region: 'gonads' | 'ducts' | 'external';
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  xrayMode: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalReproductiveRenderer({
  url,
  region,
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  xrayMode,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalReproductiveRendererProps) {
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
        console.error(`[ReproductiveSystem:${region}] failed to load ${url}:`, err);
        setLoadError(String(err));
      },
    );
    return () => { cancelled = true; };
  }, [url, region]);

  const { processedScene, meshMap, kindMap } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        meshMap: new Map<string, THREE.Mesh>(),
        kindMap: new Map<THREE.Mesh, ReproductiveKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, ReproductiveKind>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyKind(raw);
      child.userData.reproductiveId = id;
      child.userData.reproductiveKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      if (!meshMap.has(id)) meshMap.set(id, child);
      kindMap.set(child, kind);
    });

    // Force all non-mesh ancestors visible.
    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) node.visible = true;
    });

    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(
        `[ReproductiveSystem:${region}] loaded ${url.split('/').pop()} — ${meshMap.size} leaves`,
      );
    }
    return { processedScene: cloned, meshMap, kindMap };
  }, [gltf, url, region]);

  // Visibility: isolate > hidden > normal.
  useEffect(() => {
    meshMap.forEach((mesh, id) => {
      if (isolatedId !== null) {
        mesh.visible = id === isolatedId;
      } else {
        mesh.visible = !hiddenIds.includes(id);
      }
    });
  }, [meshMap, hiddenIds, isolatedId]);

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
      const id = (e.object as THREE.Mesh).userData?.reproductiveId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.reproductiveId as string | undefined;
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
  void getReproductiveById;
  void prettifyReproductiveName;

  if (loadError || !processedScene) return null;

  return (
    <group name={`reproductive-region-${region}`}>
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

const REGIONAL_SOURCES: Array<{ url: string; region: 'gonads' | 'ducts' | 'external' }> = [
  { url: '/models/reproductive/gonads.glb', region: 'gonads' },
  { url: '/models/reproductive/ducts.glb', region: 'ducts' },
  { url: '/models/reproductive/external.glb', region: 'external' },
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function ReproductiveSystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'reproductive')?.enabled ?? false,
  );
  const gender = useAnatomyStore((s) => s.gender);
  const visibleRegions = useAnatomyStore((s) => s.visibleReproductiveRegions);
  const selectedId = useAnatomyStore((s) => s.selectedReproductiveId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedReproductiveId);
  const hoveredId = useAnatomyStore((s) => s.hoveredReproductiveId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredReproductiveId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenReproductiveIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedReproductiveId);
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

  // The Z-Anatomy source only carries male genital anatomy, so the
  // reproductive system is present only when the model is showing a male
  // body. When the gender toggle is 'female' this component renders
  // nothing (no female GLBs exist yet).
  if (!enabled || gender !== 'male') return null;

  return (
    <group name="reproductive-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map((s) => (
        <RegionalReproductiveRenderer
          key={s.url}
          url={s.url}
          region={s.region}
          selectedId={selectedId}
          hoveredId={hoveredId}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          xrayMode={xrayMode}
          onSelect={handleSelect}
          onHoverStart={handleHoverStart}
          onHoverEnd={handleHoverEnd}
        />
      ))}
    </group>
  );
}
