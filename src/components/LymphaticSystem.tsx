'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import {
  LYMPHATIC_COLORS,
  getLymphaticById,
  prettifyLymphaticName,
  type LymphaticKind,
} from '@/data/lymphaticMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Lymphatic System (Phase 7)
 *
 * Renders the complete lymphatic system from three Draco-compressed GLBs:
 *
 *   /models/lymphatic/organs.glb  — spleen, thymus, palatine tonsils
 *                                   (source: Z-Anatomy LymphoidOrgans100.fbx)
 *   /models/lymphatic/nodes.glb   — all 7 regional lymph-node groups
 *                                   (source: Z-Anatomy LymphoidOrgans100.fbx)
 *   /models/lymphatic/vessels.glb — thoracic duct, right lymphatic duct,
 *                                   cisterna chyli, and 9 major trunks
 *                                   (procedurally generated, anatomically
 *                                   verified waypoints in Z-Anatomy frame)
 *
 * Primary/secondary classification is carried in lymphaticMetadata.ts via
 * the `tier` field ('primary' | 'secondary' | 'vessel').
 *
 * Group classifier: each top-level group in every GLB is named
 * `<Label> - organs`, `<Label> - nodes`, or `<Label> - vessels`.
 * Kind is resolved from a prefix-match table against the mesh name.
 */

// ─── MATERIAL HELPERS ────────────────────────────────────────────────

function makeBase(color: string, opts: { wet?: number } = {}): THREE.MeshPhysicalMaterial {
  const wet = opts.wet ?? 0.3;
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.55 - wet * 0.1,
    metalness: 0.03,
    clearcoat: 0.3 + wet * 0.3,
    clearcoatRoughness: 0.4 - wet * 0.15,
    side: THREE.FrontSide,
    envMapIntensity: 0.45 + wet * 0.2,
    sheen: 0.15,
    sheenRoughness: 0.65,
  });
}

function makeHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.4,
    metalness: 0.04,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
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
    clearcoatRoughness: 0.18,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.55,
    side: THREE.FrontSide,
    envMapIntensity: 0.65,
  });
}

function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.35,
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
    opacity: 0.52,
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
    opacity: 0.68,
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

// Build a material set for every kind defined in LYMPHATIC_COLORS.
const MATERIALS: Record<LymphaticKind, MaterialSet> = {} as Record<LymphaticKind, MaterialSet>;

// Helper: shift a hex colour towards white for hover/selected states.
function lighten(hex: string, t: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), t);
  return `#${c.getHexString()}`;
}

(Object.keys(LYMPHATIC_COLORS) as LymphaticKind[]).forEach((kind) => {
  const base = LYMPHATIC_COLORS[kind];
  const h1 = lighten(base, 0.25);
  const h2 = lighten(base, 0.45);
  MATERIALS[kind] = {
    base:        makeBase(base, { wet: kind === 'spleen' ? 0.55 : (kind as string) === 'duct' ? 0.15 : 0.3 }),
    hover:       makeHover(h1, h1),
    selected:    makeSelected(h2, h2),
    xray:        makeXray(lighten(base, 0.3)),
    xrayHover:   makeXrayHover(lighten(base, 0.35), h1),
    xraySelected: makeXraySelected(lighten(base, 0.4), h2),
  };
});

function resolveMaterial(
  kind: LymphaticKind,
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

// Each top-level group in the GLB carries a `- organs` or `- nodes` suffix;
// we don't need to read it at runtime (the region is already implied by which
// GLB we're loading). We DO need to classify the LymphaticKind from the mesh
// name so we can apply the right material colour.
// Classification based on verified Z-Anatomy LymphoidOrgans100 group names.
// The GLB subgroup parent is named e.g. "Thymus - organs", "Head nodes - nodes";
// we also match raw mesh names for finer-grained colouring.
const KIND_PREFIXES: Array<[RegExp, LymphaticKind]> = [
  // Organs region — match subgroup name OR individual mesh name
  [/spleen/i,               'spleen'],
  [/thymus|lobe.*thymus/i,  'thymus'],
  [/tonsil|pharyngeal.*ring/i, 'tonsil'],
  // Nodes region — match subgroup name patterns
  [/head.*node|node.*head/i,            'node_head_neck'],
  [/neck.*node|node.*neck/i,            'node_head_neck'],
  [/upper.*limb.*node|axillar/i,        'node_axillary'],
  [/thoracic.*node|node.*thoracic/i,    'node_mediastinal'],
  [/abdominal.*node|node.*abdominal/i,  'node_abdominal'],
  [/pelvic.*node|node.*pelvic/i,        'node_abdominal'],
  [/lower.*limb.*node|node.*lower/i,    'node_inguinal'],
  [/inguinal|popliteal/i,               'node_inguinal'],
  // Vessels region — ducts and trunks
  [/cisterna|thoracic.*duct|duct.*thoracic/i, 'duct'],
  [/right.*lymphatic.*duct|lymphatic.*duct.*right/i, 'duct'],
  [/jugular.*trunk|trunk.*jugular/i,     'duct'],
  [/subclavian.*trunk|trunk.*subclavian/i, 'duct'],
  [/bronchomediastinal|broncho/i,        'duct'],
  [/intestinal.*trunk|trunk.*intestinal/i, 'duct'],
  [/lumbar.*trunk|trunk.*lumbar/i,       'duct'],
  [/duct|trunk|vessel/i,                 'duct'],
];

function classifyKind(name: string): LymphaticKind {
  for (const [re, kind] of KIND_PREFIXES) {
    if (re.test(name)) return kind;
  }
  // Fallback: unclassified meshes render as a neutral pale-jade node colour.
  return 'node_abdominal';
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

interface RegionalLymphaticRendererProps {
  url: string;
  region: 'organs' | 'nodes' | 'vessels';
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  xrayMode: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalLymphaticRenderer({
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
}: RegionalLymphaticRendererProps) {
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
        console.error(`[LymphaticSystem:${region}] failed to load ${url}:`, err);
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
        kindMap: new Map<THREE.Mesh, LymphaticKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, LymphaticKind>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyKind(raw);
      child.userData.lymphId = id;
      child.userData.lymphKind = kind;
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
        `[LymphaticSystem:${region}] loaded ${url.split('/').pop()} — ${meshMap.size} leaves`,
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
    meshMap.forEach((mesh) => {
      if (mesh !== selectedMeshRef.current && mesh.scale.x !== 1) mesh.scale.setScalar(1);
    });
    if (selectedMeshRef.current) {
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(Date.now() * 0.003) * 0.015 * bodyMotion());
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.lymphId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.lymphId as string | undefined;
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

  // Suppress unused-import warning — getLymphaticById is re-exported so
  // downstream info-panel components can import from a single module.
  void getLymphaticById;
  void prettifyLymphaticName;

  if (loadError || !processedScene) return null;

  return (
    <group name={`lymphatic-region-${region}`}>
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

const REGIONAL_SOURCES: Array<{ url: string; region: 'organs' | 'nodes' | 'vessels' }> = [
  { url: '/models/lymphatic/organs.glb',  region: 'organs'  },
  { url: '/models/lymphatic/nodes.glb',   region: 'nodes'   },
  { url: '/models/lymphatic/vessels.glb', region: 'vessels' },
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function LymphaticSystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'lymphatic')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleLymphaticRegions);
  const selectedId = useAnatomyStore((s) => s.selectedLymphaticId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedLymphaticId);
  const hoveredId = useAnatomyStore((s) => s.hoveredLymphaticId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredLymphaticId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenLymphaticIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedLymphaticId);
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
    <group name="lymphatic-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map((s) => (
        <RegionalLymphaticRenderer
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
