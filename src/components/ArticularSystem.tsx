'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import {
  ARTICULAR_COLORS,
  classifyArticularRegion,
  classifyArticularKind,
  getArticularById,
  prettifyArticularName,
  type ArticularKind,
  type ArticularRegion,
} from '@/data/articularMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Articular System (Phase 13)
 *
 * Renders the body's joint apparatus from two Draco-compressed GLBs:
 *
 *   /models/articular/upper.glb — 110 articular meshes (shoulder, elbow,
 *                                  wrist, hand): capsules, ligaments,
 *                                  bursae, labra, retinacula, synovials
 *   /models/articular/lower.glb — 141 articular meshes (pelvis, hip,
 *                                  knee, ankle, foot): capsules, cruciate
 *                                  ligaments, menisci, collateral ligs,
 *                                  retinacula, bursae
 *
 * Source: Open3Dmodel by AnatomyTOOL / LUMC — CC BY-SA 4.0
 * (https://anatomytool.org/open3dmodel-create). Preprocessed by
 * tools/preprocess-articular.mjs.
 *
 * Each leaf carries its raw mesh name; runtime classification assigns
 * a region (shoulder/elbow/.../foot) and a kind (capsule/ligament/
 * bursa/...). Visibility is then gated by both the region toggle and
 * the kind toggle, so the user can hide e.g. all bursae across the
 * whole body, or hide all ligaments in just the knee.
 *
 * Coordinate frame: identical to Z-Anatomy (meters, Y-up, sacrum at
 * Y ≈ 0.92 m), so AT_SCALE / AT_ROTATION / AT_POSITION applies as-is.
 */

// ─── MATERIAL HELPERS ────────────────────────────────────────────────

function makeBase(color: string, doubleSided: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.5,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.5,
    sheen: 0.2,
    sheenRoughness: 0.6,
  });
}

function makeHover(color: string, emissive: string, doubleSided: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.36,
    metalness: 0.03,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.35,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.58,
  });
}

function makeSelected(color: string, emissive: string, doubleSided: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.55,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.7,
  });
}

function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.34,
    roughness: 0.22,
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

// ─── MATERIAL TABLE ──────────────────────────────────────────────────

interface MaterialSet {
  base: THREE.Material;
  hover: THREE.Material;
  selected: THREE.Material;
  xray: THREE.Material;
  xrayHover: THREE.Material;
  xraySelected: THREE.Material;
}

// Hollow joint capsules + bursae + synovial membranes are single-sided
// shells in the source; render with DoubleSide so the "missing back
// wall" doesn't read as a hole. Ligaments and cartilages are closed.
const DOUBLE_SIDED: Record<ArticularKind, boolean> = {
  capsule:     true,
  cartilage:   false,
  labrum_disc: false,
  meniscus:    false,
  ligament:    false,
  bursa:       true,
  synovial:    true,
  retinaculum: true,
};

function lighten(hex: string, t: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), t);
  return `#${c.getHexString()}`;
}

const MATERIALS: Record<ArticularKind, MaterialSet> = {} as Record<ArticularKind, MaterialSet>;
(Object.keys(ARTICULAR_COLORS) as ArticularKind[]).forEach((kind) => {
  const base = ARTICULAR_COLORS[kind];
  const ds = DOUBLE_SIDED[kind];
  const h1 = lighten(base, 0.25);
  const h2 = lighten(base, 0.42);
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
  kind: ArticularKind,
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

// ─── SLUG HELPERS ─────────────────────────────────────────────────────
//
// The Open3Dmodel names use `Name.r` / `Name.l` / `Name` (no suffix for
// midline). slugifyName mirrors what the metadata file's lookup expects.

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
    .replace(/[()']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return side === 'left' ? `${slug}_l` : side === 'right' ? `${slug}_r` : slug;
}

// ─── REGIONAL RENDERER ───────────────────────────────────────────────

interface RegionalProps {
  url: string;
  sourceLabel: 'upper' | 'lower';
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  visibleRegions: ArticularRegion[];
  visibleKinds: ArticularKind[];
  xrayMode: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalArticularRenderer({
  url,
  sourceLabel,
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  visibleRegions,
  visibleKinds,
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
        console.error(`[ArticularSystem:${sourceLabel}] failed to load ${url}:`, err);
        setLoadError(String(err));
      },
    );
    return () => { cancelled = true; };
  }, [url, sourceLabel]);

  const { processedScene, meshMap, kindMap, regionMap } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        meshMap: new Map<string, THREE.Mesh>(),
        kindMap: new Map<THREE.Mesh, ArticularKind>(),
        regionMap: new Map<THREE.Mesh, ArticularRegion | null>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, ArticularKind>();
    const regionMap = new Map<THREE.Mesh, ArticularRegion | null>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyArticularKind(raw);
      const region = classifyArticularRegion(raw);
      child.userData.articularId = id;
      child.userData.articularKind = kind;
      child.userData.articularRegion = region;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      if (!meshMap.has(id)) meshMap.set(id, child);
      kindMap.set(child, kind);
      regionMap.set(child, region);
    });

    cloned.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) node.visible = true;
    });

    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(
        `[ArticularSystem:${sourceLabel}] loaded ${url.split('/').pop()} — ${meshMap.size} leaves`,
      );
    }
    return { processedScene: cloned, meshMap, kindMap, regionMap };
  }, [gltf, url, sourceLabel]);

  // Visibility: isolate > hidden > region/kind filter.
  useEffect(() => {
    meshMap.forEach((mesh, id) => {
      if (isolatedId !== null) {
        mesh.visible = id === isolatedId;
        return;
      }
      if (hiddenIds.includes(id)) {
        mesh.visible = false;
        return;
      }
      const region = regionMap.get(mesh);
      const kind = kindMap.get(mesh);
      const regionOk = !region || visibleRegions.includes(region);
      const kindOk = !kind || visibleKinds.includes(kind);
      mesh.visible = regionOk && kindOk;
    });
  }, [meshMap, hiddenIds, isolatedId, visibleRegions, visibleKinds, regionMap, kindMap]);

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
      const s = 1 + Math.sin(Date.now() * 0.003) * 0.012 * bodyMotion();
      selectedMeshRef.current.scale.setScalar(s);
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.articularId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.articularId as string | undefined;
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

  // Suppress unused-import warning for the helper used by downstream
  // info-panel modules.
  void getArticularById;
  void prettifyArticularName;

  if (loadError || !processedScene) return null;

  return (
    <group name={`articular-source-${sourceLabel}`}>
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

const SOURCES: Array<{ url: string; label: 'upper' | 'lower' }> = [
  { url: '/models/articular/upper.glb', label: 'upper' },
  { url: '/models/articular/lower.glb', label: 'lower' },
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function ArticularSystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'articular')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleArticularRegions);
  const visibleKinds = useAnatomyStore((s) => s.visibleArticularKinds);
  const selectedId = useAnatomyStore((s) => s.selectedArticularId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedArticularId);
  const hoveredId = useAnatomyStore((s) => s.hoveredArticularId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredArticularId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenArticularIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedArticularId);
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
    <group name="articular-system">
      {SOURCES.map((s) => (
        <RegionalArticularRenderer
          key={s.url}
          url={s.url}
          sourceLabel={s.label}
          selectedId={selectedId}
          hoveredId={hoveredId}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          visibleRegions={visibleRegions}
          visibleKinds={visibleKinds}
          xrayMode={xrayMode}
          onSelect={handleSelect}
          onHoverStart={handleHoverStart}
          onHoverEnd={handleHoverEnd}
        />
      ))}
    </group>
  );
}
