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
  type ReproductiveKind,
} from '@/data/reproductiveMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Female Reproductive System (Phase 14b — GLB swap)
 *
 * Renders the female reproductive system from THREE Draco-compressed GLBs
 * preprocessed from the Maastricht 3D Female Pelvis (CC BY-NC-SA 4.0,
 * Hikspoors/Lamers/Wu/Mommen at MUMC+ — Visible Human histology):
 *
 *   /models/reproductive/female-uterine.glb        — uterus, round ligaments
 *   /models/reproductive/female-tubes_ovaries.glb  — fallopian tubes, ovaries
 *   /models/reproductive/female-vaginal.glb        — vagina, clitoris,
 *                                                    Bartholin's glands,
 *                                                    vestibular bulb
 *
 * Source files are partitioned to mirror the male reproductive system
 * layout. Coordinate frame is aligned by the preprocessor to Z-Anatomy
 * (meters, Y-up, sacrum at Y≈0.92m), so the existing AT_SCALE /
 * AT_ROTATION / AT_POSITION transform applies unchanged.
 *
 * GENDER GATING: renders only when `gender === 'female'`. The male
 * ReproductiveSystem is the converse. Both share the same store slice
 * (`selectedReproductiveId`, etc.), so the same InfoPanel handles either.
 *
 * LICENSE: CC BY-NC-SA 4.0 — the NonCommercial restriction applies to
 * the project as long as this asset is included. See
 * /public/models/reproductive/ATTRIBUTION_FEMALE.md for details.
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
    metalness: 0,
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

// Female kinds the GLB renderer cares about. Map each to a material set.
type FemaleKind =
  | 'uterus' | 'cervix' | 'fallopian_tube' | 'fimbriae'
  | 'ovary' | 'ovarian_ligament' | 'vagina'
  | 'clitoris' | 'bartholin' | 'vestibular_bulb';

// Hollow organs need DoubleSide so a cut-away view looks right; solid
// organs and ligaments stay FrontSide for crisper silhouettes.
const DOUBLE_SIDED: Record<FemaleKind, boolean> = {
  uterus: true,
  cervix: true,
  vagina: true,
  fallopian_tube: false,
  fimbriae: false,
  ovary: false,
  ovarian_ligament: false,
  clitoris: false,
  bartholin: false,
  vestibular_bulb: false,
};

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

const FEMALE_KINDS: FemaleKind[] = [
  'uterus', 'cervix', 'fallopian_tube', 'fimbriae',
  'ovary', 'ovarian_ligament', 'vagina',
  'clitoris', 'bartholin', 'vestibular_bulb',
];

const MATERIALS = {} as Record<FemaleKind, MaterialSet>;
for (const kind of FEMALE_KINDS) {
  // `REPRODUCTIVE_COLORS` is typed as Record<ReproductiveKind,string>, and
  // every FemaleKind value is a subset of ReproductiveKind, so this cast
  // is safe.
  const base = REPRODUCTIVE_COLORS[kind as ReproductiveKind];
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
}

function resolveMaterial(
  kind: FemaleKind,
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

// ─── CLASSIFICATION ──────────────────────────────────────────────────
//
// The preprocessor writes mesh node names equal to the slug already
// (uterus, fallopian_tube_l, ovary_r, etc.) — slug helpers stay simple.

const KIND_PATTERNS: Array<[RegExp, FemaleKind]> = [
  [/^uterus$/i,            'uterus'],
  [/^cervix/i,             'cervix'],
  [/^fallopian_tube/i,     'fallopian_tube'],
  [/^fimbriae/i,           'fimbriae'],
  [/^ovary/i,              'ovary'],
  [/^ovarian_ligament/i,   'ovarian_ligament'],
  [/^vagina$/i,            'vagina'],
  [/^clitoris/i,           'clitoris'],
  [/^bartholin/i,          'bartholin'],
  [/^vestibular_bulb/i,    'vestibular_bulb'],
];

function classifyKind(slug: string): FemaleKind {
  for (const [re, kind] of KIND_PATTERNS) {
    if (re.test(slug)) return kind;
  }
  return 'uterus';
}

function getNodeName(node: THREE.Object3D): string {
  const u = node.userData?.name;
  return typeof u === 'string' && u.length > 0 ? u : node.name ?? '';
}

// The Maastricht preprocessor writes nodes with the slug already as the
// node name (`uterus`, `fallopian_tube_l`, …), so slugify is identity
// after a light normalisation.
function slugifyName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/^_+|_+$/g, '');
}

// ─── LOADER ──────────────────────────────────────────────────────────

function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  return loader;
}

// ─── PARTITION RENDERER ──────────────────────────────────────────────

interface RegionalProps {
  url: string;
  region: 'uterine' | 'tubes_ovaries' | 'vaginal';
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  xrayMode: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function FemalePartitionRenderer({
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
}: RegionalProps) {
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
        console.error(`[FemaleReproductiveSystem:${region}] failed to load ${url}:`, err);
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
        kindMap: new Map<THREE.Mesh, FemaleKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, FemaleKind>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyKind(id);
      child.userData.reproductiveId = id;
      child.userData.reproductiveKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      if (!meshMap.has(id)) meshMap.set(id, child);
      kindMap.set(child, kind);
    });

    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) node.visible = true;
    });

    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(
        `[FemaleReproductiveSystem:${region}] loaded ${url.split('/').pop()} — ${meshMap.size} leaves`,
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

  // Selection pulse.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current = selectedId ? (meshMap.get(selectedId) ?? null) : null;
  }, [meshMap, selectedId]);

  useFrame(() => {
    if (selectedMeshRef.current) {
      const s = 1 + Math.sin(Date.now() * 0.003) * 0.015 * bodyMotion();
      selectedMeshRef.current.scale.setScalar(s);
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

  if (loadError || !processedScene) return null;

  return (
    <group name={`female-${region}`}>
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

const SOURCES: Array<{ url: string; region: 'uterine' | 'tubes_ovaries' | 'vaginal' }> = [
  { url: '/models/reproductive/female-uterine.glb',       region: 'uterine' },
  { url: '/models/reproductive/female-tubes_ovaries.glb', region: 'tubes_ovaries' },
  { url: '/models/reproductive/female-vaginal.glb',       region: 'vaginal' },
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function FemaleReproductiveSystem() {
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

  const handleHoverStart = useCallback((id: string) => setHoveredId(id), [setHoveredId]);
  const handleHoverEnd = useCallback(() => setHoveredId(null), [setHoveredId]);

  if (!enabled || gender !== 'female') return null;

  return (
    <group name="female-reproductive-system">
      {SOURCES.filter((s) => visibleRegions.includes(s.region)).map((s) => (
        <FemalePartitionRenderer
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
