'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import { VESSEL_COLORS, getVesselById } from '@/data/vesselMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';
import BloodFlowParticles from './BloodFlowParticles';
import { cardiacPhase, heartScaleDelta } from '@/lib/cardiacCycle';

/**
 * ANATOMICA — Cardiovascular System (Phase 3)
 *
 * Renders the heart and major vessels by loading three regional GLBs:
 *   /models/circulatory/heart.glb     — chambers, valves, papillary muscles,
 *                                       coronary arteries + sinus
 *   /models/circulatory/arteries.glb  — systemic + pulmonary arterial tree
 *   /models/circulatory/veins.glb     — systemic + pulmonary venous tree
 *
 * Source: Z-Anatomy `CardioVascular41.fbx` (PC-Version branch, CC BY-SA 4.0).
 * Same metre-scale Y-up coord frame as the existing Z-Anatomy muscle GLBs,
 * so we apply the same `AT_SCALE` / `AT_ROTATION` / `AT_POSITION` transforms
 * and the heart drops naturally inside the rib cage.
 *
 * Group-name convention used in the preprocessed GLBs:
 *   "Heart - heart" / "Coronary - heart"     → classified as "heart"
 *   "Systemic - arteries" / "Pulmonary - arteries" → "artery"
 *   "Systemic - veins"   / "Pulmonary - veins"   → "vein"
 *
 * All three GLBs ship both `.r` and `.l` meshes natively (no mirror pass
 * needed — unlike upper-limb / lower-limb).
 */

// ─── MATERIALS ──────────────────────────────────────────────────────
//
// Three categories × {base, hover, selected, xray, xrayHover, xraySelected}.
// Cached at module scope so material swaps cost a reference change, not a
// GPU upload.

type VesselKind = 'heart' | 'artery' | 'vein';

// `wet` decides how aggressively we lean on transmission/clearcoat to fake the
// glistening tissue look. The heart and arteries get more "wet" tissue
// reflection; veins are kept slightly less reflective so the venous network
// reads as the more matte, returning side of the circuit. `subsurface`
// drives a faint emissive tint that mimics light being scattered through
// thin vascular tissue without needing a real subsurface-scattering pass.
function makeBase(
  color: string,
  opts: { wet?: number; subsurface?: string } = {},
): THREE.MeshPhysicalMaterial {
  const wet = opts.wet ?? 0.4;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.5,
    metalness: 0.05,
    clearcoat: 0.4 + wet * 0.4,           // 0.4–0.8
    clearcoatRoughness: 0.35 - wet * 0.2, // 0.35→0.15
    side: THREE.FrontSide,
    envMapIntensity: 0.55 + wet * 0.25,
    sheen: 0.25,
    sheenRoughness: 0.6,
  });
  if (opts.subsurface) {
    mat.emissive = new THREE.Color(opts.subsurface);
    mat.emissiveIntensity = 0.08;
  }
  return mat;
}

function makeHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.4,
    side: THREE.FrontSide,
    envMapIntensity: 0.65,
  });
}

function makeSelected(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.6,
    side: THREE.FrontSide,
    envMapIntensity: 0.75,
  });
}

function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.35,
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

const MATERIALS: Record<VesselKind, MaterialSet> = {
  heart: {
    // Heart: muscular tissue with the highest "wet" sheen + a faint warm
    // emissive that simulates blood-suffused myocardium. Slightly darker
    // than the artery red so the chamber walls read as cardiac muscle
    // rather than just another vessel segment.
    base: makeBase(VESSEL_COLORS.heart, { wet: 0.7, subsurface: '#5a0f0f' }),
    hover: makeHover('#ff6b6b', '#7a1818'),
    selected: makeSelected('#ffa07a', '#a02020'),
    xray: makeXray('#e8a8a8'),
    xrayHover: makeXrayHover('#ff9b9b', '#a02020'),
    xraySelected: makeXraySelected('#ffa07a', '#c0392b'),
  },
  artery: {
    // Arteries: slightly "wetter" than veins, with a subtle warm glow so
    // the largest trunks (aorta, pulmonary trunk) catch the env light
    // and read as oxygenated flow.
    base: makeBase(VESSEL_COLORS.artery, { wet: 0.55, subsurface: '#3a0a0a' }),
    hover: makeHover('#ff7676', '#7a1818'),
    selected: makeSelected('#ffa07a', '#a02020'),
    xray: makeXray('#e8a8a8'),
    xrayHover: makeXrayHover('#ff9b9b', '#a02020'),
    xraySelected: makeXraySelected('#ffa07a', '#c0392b'),
  },
  vein: {
    // Veins: less reflective and slightly cooler — venous return should
    // visually recede behind the brighter arterial tree when both are on.
    base: makeBase(VESSEL_COLORS.vein, { wet: 0.3, subsurface: '#0a1238' }),
    hover: makeHover('#7a9aff', '#1a2a7a'),
    selected: makeSelected('#a0b8ff', '#2a3aa0'),
    xray: makeXray('#a8b8e8'),
    xrayHover: makeXrayHover('#9aaaff', '#2a3aa0'),
    xraySelected: makeXraySelected('#b0c0ff', '#2a3aa0'),
  },
};

function resolveMaterial(
  kind: VesselKind,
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
// `- heart` / `- arteries` / `- veins`. Returns the singularised kind.
// `getNodeName` reads `userData.name` first because three.js GLTFLoader
// sanitises spaces → underscores and strips `.r`/`.l` from `node.name`.

const DASH_RE = /-\s*(heart|arteries|veins)\s*$/i;

function getNodeName(node: THREE.Object3D): string {
  const original = node.userData?.name;
  if (typeof original === 'string' && original.length > 0) return original;
  return node.name ?? '';
}

function classifyVesselKind(mesh: THREE.Object3D): VesselKind | null {
  let node: THREE.Object3D | null = mesh.parent;
  while (node) {
    const m = getNodeName(node).match(DASH_RE);
    if (m) {
      const t = m[1].toLowerCase();
      if (t === 'heart') return 'heart';
      if (t === 'arteries') return 'artery';
      if (t === 'veins') return 'vein';
    }
    node = node.parent;
  }
  return null;
}

// Slug conversion — mirrors MuscularSystem.tsx's slugifyName so the ids in
// `vesselMetadata.ts` line up with what the runtime produces from raw mesh
// names (e.g. "Right common carotid artery" → "right_common_carotid_artery").
function sideFromName(n: string): 'left' | 'right' | 'center' {
  if (/\.r\s*$/.test(n)) return 'right';
  if (/\.l\s*$/.test(n)) return 'left';
  return 'center';
}

function slugifyName(raw: string): string {
  const side = sideFromName(raw);
  const base = raw.replace(/\.(r|l)\s*$/, '').trim();
  const slug = base
    .toLowerCase()
    .replace(/\u200b/g, '')
    .replace(/[()']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return side === 'left' ? `${slug}_l` : side === 'right' ? `${slug}_r` : slug;
}

// ─── REGIONAL VESSEL RENDERER ───────────────────────────────────────

interface RegionalVesselRendererProps {
  url: string;
  region: 'heart' | 'arteries' | 'veins';
  selectedVesselId: string | null;
  hoveredVesselId: string | null;
  xrayMode: boolean;
  /** When true and `region === 'heart'`, runs the systolic/diastolic pulse. */
  heartbeatEnabled: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalVesselRenderer({
  url,
  region,
  selectedVesselId,
  hoveredVesselId,
  xrayMode,
  heartbeatEnabled,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalVesselRendererProps) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGltf(null);
    setLoadError(null);
    const loader = createGltfLoader();
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(`[CirculatorySystem:${region}] loading ${url} …`);
    }
    loader.load(
      url,
      (result) => {
        if (cancelled) return;
        if (typeof window !== 'undefined') {
          // eslint-disable-next-line no-console
          console.warn(
            `[CirculatorySystem:${region}] loaded — ${result.scene.children.length} top-level groups`,
          );
        }
        setGltf(result);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.error(`[CirculatorySystem:${region}] failed to load ${url}:`, err);
        setLoadError(String(err));
      },
    );
    return () => { cancelled = true; };
  }, [url, region]);

  // Classify + tag every mesh in the loaded scene. We clone first because
  // GLTFLoader caches the parsed scene and reusing it across mounts (e.g.
  // toggling region visibility) would cross-contaminate userData / materials.
  const { processedScene, vesselMeshes, kindByMesh } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        vesselMeshes: new Map<string, THREE.Mesh>(),
        kindByMesh: new Map<THREE.Mesh, VesselKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const vesselMeshes = new Map<string, THREE.Mesh>();
    const kindByMesh = new Map<THREE.Mesh, VesselKind>();
    let unclassified = 0;

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const kind = classifyVesselKind(child);
      if (!kind) {
        child.visible = false;
        unclassified++;
        return;
      }
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      child.userData.vesselId = id;
      child.userData.vesselKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      // The same id can appear in both heart.glb (e.g. coronary arteries)
      // and arteries.glb if a mesh straddles regions; keep the first wins.
      if (!vesselMeshes.has(id)) vesselMeshes.set(id, child);
      kindByMesh.set(child, kind);
    });

    // Defensive: force every non-mesh ancestor visible — a single
    // visible=false up the chain hides everything below it.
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
        `[CirculatorySystem:${region}] classified ${url.split('/').pop()} — ` +
          `${vesselMeshes.size} vessels, ${unclassified} unclassified · ` +
          `bbox x[${min.x.toFixed(2)}..${max.x.toFixed(2)}] ` +
          `y[${min.y.toFixed(2)}..${max.y.toFixed(2)}] ` +
          `z[${min.z.toFixed(2)}..${max.z.toFixed(2)}]`,
      );
    }

    return { processedScene: cloned, vesselMeshes, kindByMesh };
  }, [gltf, region, url]);

  // Material swap when selection / hover / xray changes. O(n) over vessel
  // count — fine for the largest GLB (arteries, ~420 meshes).
  useEffect(() => {
    vesselMeshes.forEach((mesh, id) => {
      const kind = kindByMesh.get(mesh);
      if (!kind) return;
      const isSelected = id === selectedVesselId;
      const isHovered = id === hoveredVesselId;
      mesh.material = resolveMaterial(kind, isSelected, isHovered, xrayMode);
    });
  }, [vesselMeshes, kindByMesh, selectedVesselId, hoveredVesselId, xrayMode]);

  // Selected-mesh pulse — subtle scale wobble, identical pattern to
  // MuscularSystem so the two systems feel consistent.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current =
      selectedVesselId ? (vesselMeshes.get(selectedVesselId) ?? null) : null;
  }, [vesselMeshes, selectedVesselId]);

  // Heartbeat group ref — only the heart region pulses. Animating the outer
  // group means every chamber/valve/papillary mesh shares one transform
  // update per frame (cheap), and it composes cleanly with the per-mesh
  // selection pulse below (the two scales multiply through the matrix
  // chain). At ~70 bpm we run at 1.17 Hz with a tiny 0.6 % amplitude — the
  // motion should feel alive without distracting from anatomy reading.
  const heartbeatGroupRef = useRef<THREE.Group | null>(null);
  useFrame(() => {
    vesselMeshes.forEach((mesh) => {
      if (mesh !== selectedMeshRef.current && mesh.scale.x !== 1) {
        mesh.scale.setScalar(1);
      }
    });
    if (selectedMeshRef.current) {
      const t = Date.now() * 0.003;
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(t) * 0.015 * bodyMotion());
    }
    if (heartbeatGroupRef.current && region === 'heart' && heartbeatEnabled) {
      // Systolic contraction → diastolic relaxation, shaped so the contraction
      // is faster than the relaxation (reads as a real heartbeat, not a
      // metronome). The exact curve now lives in lib/cardiacCycle.ts so the
      // arterial blood-flow surge can lock to the same beat. Date.now keeps
      // the heart and the flow particles on one shared clock.
      const phase = cardiacPhase(Date.now() * 0.001);
      heartbeatGroupRef.current.scale.setScalar(1 + heartScaleDelta(phase) * bodyMotion());
    } else if (heartbeatGroupRef.current && heartbeatGroupRef.current.scale.x !== 1) {
      heartbeatGroupRef.current.scale.setScalar(1);
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.vesselId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.vesselId as string | undefined;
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
    <group name={`vessel-region-${region}`}>
      <group
        scale={AT_SCALE}
        rotation={AT_ROTATION}
        position={AT_POSITION}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* Heartbeat group — only the heart region's wrapper actually
            animates (see useFrame above); for arteries/veins this group
            stays at unit scale and adds no overhead. Keeping it in the
            tree for all regions means the JSX stays uniform. */}
        <group ref={heartbeatGroupRef}>
          <primitive object={processedScene} />
        </group>
      </group>
    </group>
  );
}

// ─── REGIONAL SOURCES ───────────────────────────────────────────────

const REGIONAL_SOURCES: Array<{
  url: string;
  region: 'heart' | 'arteries' | 'veins';
}> = [
  { url: '/models/circulatory/heart.glb', region: 'heart' },
  { url: '/models/circulatory/arteries.glb', region: 'arteries' },
  { url: '/models/circulatory/veins.glb', region: 'veins' },
];

// ─── MAIN COMPONENT ─────────────────────────────────────────────────

export default function CirculatorySystem() {
  const cardiovascularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'cardiovascular')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleCardiovascularRegions);
  const selectedVesselId = useAnatomyStore((s) => s.selectedVesselId);
  const setSelectedVesselId = useAnatomyStore((s) => s.setSelectedVesselId);
  const hoveredVesselId = useAnatomyStore((s) => s.hoveredVesselId);
  const setHoveredVesselId = useAnatomyStore((s) => s.setHoveredVesselId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const heartbeatEnabled = useAnatomyStore((s) => s.heartbeatEnabled);

  const handleSelect = useCallback(
    (id: string) => {
      // Toggle: clicking the already-selected vessel clears the selection.
      if (selectedVesselId === id) {
        setSelectedVesselId(null);
        return;
      }
      // Only commit ids we have a curated entry for, OR commit anyway and
      // let the info panel show the raw name. We commit unconditionally so
      // hovering over a non-curated mesh still gives feedback in the UI.
      setSelectedVesselId(id);
    },
    [selectedVesselId, setSelectedVesselId],
  );

  const handleHoverStart = useCallback(
    (id: string) => setHoveredVesselId(id),
    [setHoveredVesselId],
  );
  const handleHoverEnd = useCallback(
    () => setHoveredVesselId(null),
    [setHoveredVesselId],
  );

  // Suppress lint warning: getVesselById is re-exported here so the info
  // panel and tooltip components can import a stable runtime helper from a
  // single module. Keeping the import inside this file prevents tree-shaking
  // from dropping vesselMetadata when the panel isn't rendered yet.
  void getVesselById;

  if (!cardiovascularEnabled) return null;

  return (
    <group name="circulatory-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map(
        (s) => (
          <RegionalVesselRenderer
            key={s.url}
            url={s.url}
            region={s.region}
            selectedVesselId={selectedVesselId}
            hoveredVesselId={hoveredVesselId}
            xrayMode={xrayMode}
            heartbeatEnabled={heartbeatEnabled}
            onSelect={handleSelect}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
          />
        ),
      )}
      {/* Functional-physiology layer: colour-coded blood-flow particle
          traces. Rendered independently of which vessel regions are
          visible — the circuit reads even with the venous tree hidden —
          and self-gates on the `bloodFlowEnabled` store flag. */}
      <BloodFlowParticles />
    </group>
  );
}
