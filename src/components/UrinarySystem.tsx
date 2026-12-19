'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import {
  URINARY_COLORS,
  getUrinaryById,
  prettifyUrinaryName,
  type UrinaryKind,
} from '@/data/urinaryMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Urinary System (Phase 8)
 *
 * Renders the complete urinary system from three Draco-compressed GLBs:
 *
 *   /models/urinary/kidneys.glb — Kidney L/R + Renal pelvis L/R
 *   /models/urinary/ureters.glb — Ureter L/R
 *   /models/urinary/bladder.glb — Urinary bladder + Urethra
 *
 * (source: Z-Anatomy VisceralSystem100.fbx → tools/.cache/visceral.glb,
 *  baked by tools/preprocess-urinary.mjs)
 *
 * Kind classifier: each leaf mesh is classified into a UrinaryKind from
 * its raw Z-Anatomy name, which drives the material colour. Hollow shells
 * (bladder, renal pelvis) use THREE.DoubleSide so their "missing back
 * wall" doesn't read as a hole.
 *
 * Ureteric peristalsis: when `ureterPeristalsisEnabled` is set, ureter
 * meshes pulse with a slow ~3/min uniform-scale wave (≤ 0.8 % amplitude)
 * to suggest the pacemaker-driven peristalsis that moves urine from the
 * renal pelvis to the bladder. The selected mesh's selection-pulse takes
 * precedence over the peristalsis pulse.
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

// Hollow Z-Anatomy shells need DoubleSide so the open back wall doesn't
// read as a hole. The bladder and renal pelvis are thin-walled collecting
// structures; ureters and the urethra are closed tubes (FrontSide is fine).
const DOUBLE_SIDED: Record<UrinaryKind, boolean> = {
  kidney_parenchyma: false,
  renal_pelvis:      true,
  ureter:            false,
  bladder:           true,
  urethra:           false,
};

const MATERIALS: Record<UrinaryKind, MaterialSet> = {} as Record<UrinaryKind, MaterialSet>;

// Shift a hex colour towards white for hover/selected states.
function lighten(hex: string, t: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#ffffff'), t);
  return `#${c.getHexString()}`;
}

(Object.keys(URINARY_COLORS) as UrinaryKind[]).forEach((kind) => {
  const base = URINARY_COLORS[kind];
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
  kind: UrinaryKind,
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

// Each leaf carries its raw Z-Anatomy mesh name (e.g. "Kidney.l",
// "Renal pelvis.r", "Urinary bladder", "Urethra"). We classify the
// UrinaryKind from that name so the right material colour is applied.
// Order matters — more specific patterns first.
const KIND_PREFIXES: Array<[RegExp, UrinaryKind]> = [
  [/renal\s*pelvis/i, 'renal_pelvis'],
  [/ureter/i,         'ureter'],
  [/urethra/i,        'urethra'],
  [/bladder/i,        'bladder'],
  [/kidney/i,         'kidney_parenchyma'],
];

function classifyKind(name: string): UrinaryKind {
  for (const [re, kind] of KIND_PREFIXES) {
    if (re.test(name)) return kind;
  }
  // Fallback — unclassified leaves render as renal parenchyma (the
  // largest source group).
  return 'kidney_parenchyma';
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

interface RegionalUrinaryRendererProps {
  url: string;
  region: 'kidneys' | 'ureters' | 'bladder';
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: string[];
  isolatedId: string | null;
  xrayMode: boolean;
  peristalsis: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalUrinaryRenderer({
  url,
  region,
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  xrayMode,
  peristalsis,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalUrinaryRendererProps) {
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
        console.error(`[UrinarySystem:${region}] failed to load ${url}:`, err);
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
        kindMap: new Map<THREE.Mesh, UrinaryKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, UrinaryKind>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyKind(raw);
      child.userData.urinaryId = id;
      child.userData.urinaryKind = kind;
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
        `[UrinarySystem:${region}] loaded ${url.split('/').pop()} — ${meshMap.size} leaves`,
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

  // Selection pulse + ureteric peristalsis.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current = selectedId ? (meshMap.get(selectedId) ?? null) : null;
  }, [meshMap, selectedId]);

  useFrame(() => {
    const now = Date.now();
    // Ureteric peristalsis: a slow ~3/min wave (0.05 Hz) at ≤ 0.8 %
    // amplitude. Only applied in the ureters region; the selected mesh
    // is excluded so the selection pulse stays legible.
    const doPeristalsis = region === 'ureters' && peristalsis;
    // Left and right ureters are offset half a cycle so the pair doesn't
    // pulse in lockstep — reads as two independent pacemakers.
    let peristalsisPhase = 0;
    if (doPeristalsis) {
      peristalsisPhase = now * 0.0005 * Math.PI;
    }

    meshMap.forEach((mesh, id) => {
      if (mesh === selectedMeshRef.current) return;
      if (doPeristalsis) {
        const offset = id.endsWith('_r') ? Math.PI : 0;
        const s = 1 + Math.sin(peristalsisPhase + offset) * 0.008 * bodyMotion();
        mesh.scale.setScalar(s);
      } else if (mesh.scale.x !== 1) {
        mesh.scale.setScalar(1);
      }
    });

    if (selectedMeshRef.current) {
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(now * 0.003) * 0.015 * bodyMotion());
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.urinaryId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.urinaryId as string | undefined;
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
  void getUrinaryById;
  void prettifyUrinaryName;

  if (loadError || !processedScene) return null;

  return (
    <group name={`urinary-region-${region}`}>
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

const REGIONAL_SOURCES: Array<{ url: string; region: 'kidneys' | 'ureters' | 'bladder' }> = [
  { url: '/models/urinary/kidneys.glb', region: 'kidneys' },
  { url: '/models/urinary/ureters.glb', region: 'ureters' },
  { url: '/models/urinary/bladder.glb', region: 'bladder' },
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────

export default function UrinarySystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'urinary')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleUrinaryRegions);
  const selectedId = useAnatomyStore((s) => s.selectedUrinaryId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedUrinaryId);
  const hoveredId = useAnatomyStore((s) => s.hoveredUrinaryId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredUrinaryId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenUrinaryIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedUrinaryId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const peristalsis = useAnatomyStore((s) => s.ureterPeristalsisEnabled);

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
    <group name="urinary-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map((s) => (
        <RegionalUrinaryRenderer
          key={s.url}
          url={s.url}
          region={s.region}
          selectedId={selectedId}
          hoveredId={hoveredId}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          xrayMode={xrayMode}
          peristalsis={peristalsis}
          onSelect={handleSelect}
          onHoverStart={handleHoverStart}
          onHoverEnd={handleHoverEnd}
        />
      ))}
    </group>
  );
}
