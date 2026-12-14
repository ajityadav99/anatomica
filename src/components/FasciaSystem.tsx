'use client';

import { useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  FASCIA_COLORS,
  type FasciaKind,
} from '@/data/fasciaMetadata';

/**
 * ANATOMICA — Fascia System (Phase 15, procedural)
 *
 * Like the integumentary system, fascia is microscopically layered tissue
 * unreadable at body scale. This component renders a magnified LIMB
 * CROSS-SECTION beside the body, showing every layer of connective-tissue
 * investment from skin down through superficial fascia, deep (investing)
 * fascia, intermuscular septa, and the three muscle-sheath layers
 * (epimysium, perimysium, endomysium).
 *
 * The cross-section is a circular slice (radial layout):
 *
 *     ╭─ skin overlay (translucent outer ring) ─╮
 *     │  ╭─ superficial fascia + fat lobules ─╮ │
 *     │  │  ╭─ deep (investing) fascia ─╮     │ │
 *     │  │  │ ┌─ ant. compartment   ┐   │     │ │
 *     │  │  │ │ (with epi/peri/endo)│   │     │ │
 *     │  │  │ ├──── intermuscular ──┤   │     │ │
 *     │  │  │ │   septum (top+bot)  │   │     │ │
 *     │  │  │ │ post. compartment   │   │     │ │
 *     │  │  │ └─────────────────────┘   │     │ │
 *     │  │  ╰── (encircling bone core)──╯     │ │
 *     │  ╰────────────────────────────────────╯ │
 *     ╰─────────────────────────────────────────╯
 *
 * Placement: world-space (BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y, 0), to the
 * right of the body and just below the chest. A drei <Html> label hovers
 * above the block naming the sample limb (arm / thigh / leg).
 *
 * Interactivity: every visible layer is a clickable mesh whose
 * `userData.fasciaId` matches a slug in fasciaMetadata.ts.
 */

// ─── PLACEMENT CONSTANTS ────────────────────────────────────────────

const BLOCK_ORIGIN_X = 72;
const BLOCK_ORIGIN_Y = -25; // below the integumentary block, in the thigh-ish height
const BLOCK_ORIGIN_Z = 0;

// Cross-section radii (cm, magnified). Inner → outer.
// Adjusted per limb at render time via SAMPLE_PROFILE.
interface FasciaProfile {
  label: string;
  bodyExample: string;
  boneRadius: number;
  endomysiumOffset: number; // additional layer thickness
  perimysiumOffset: number;
  epimysiumOffset: number;
  deepFasciaOffset: number;
  superficialFasciaOffset: number;
  skinOverlayOffset: number;
}

const SAMPLE_PROFILES: Record<'arm' | 'thigh' | 'leg', FasciaProfile> = {
  arm: {
    label: 'Mid-arm cross-section',
    bodyExample: 'Humerus level',
    boneRadius: 1.8,
    endomysiumOffset: 0.4,
    perimysiumOffset: 0.7,
    epimysiumOffset: 1.0,
    deepFasciaOffset: 0.7,
    superficialFasciaOffset: 1.2,
    skinOverlayOffset: 0.4,
  },
  thigh: {
    label: 'Mid-thigh cross-section',
    bodyExample: 'Femur level',
    boneRadius: 2.4,
    endomysiumOffset: 0.5,
    perimysiumOffset: 0.9,
    epimysiumOffset: 1.4,
    deepFasciaOffset: 0.9,
    superficialFasciaOffset: 1.8,
    skinOverlayOffset: 0.5,
  },
  leg: {
    label: 'Mid-leg cross-section',
    bodyExample: 'Tibia + fibula level',
    boneRadius: 1.6,
    endomysiumOffset: 0.4,
    perimysiumOffset: 0.6,
    epimysiumOffset: 0.9,
    deepFasciaOffset: 0.7,
    superficialFasciaOffset: 1.0,
    skinOverlayOffset: 0.4,
  },
};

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

function makeBase(color: string, transparent = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.55,
    metalness: 0.03,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    side: THREE.DoubleSide,
    transparent,
    opacity: transparent ? 0.55 : 1,
    envMapIntensity: 0.5,
    sheen: 0.15,
    sheenRoughness: 0.65,
  });
}

function makeHover(color: string, emissive: string, transparent = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.4,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
    transparent,
    opacity: transparent ? 0.7 : 1,
    envMapIntensity: 0.58,
  });
}

function makeSelected(color: string, emissive: string, transparent = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.3,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.6,
    side: THREE.DoubleSide,
    transparent,
    opacity: transparent ? 0.85 : 1,
    envMapIntensity: 0.7,
  });
}

function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.4,
    roughness: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.3,
  });
}

const MATERIALS = {} as Record<FasciaKind, MaterialSet>;
(Object.keys(FASCIA_COLORS) as FasciaKind[]).forEach((kind) => {
  const base = FASCIA_COLORS[kind];
  const t = kind === 'skin_overlay';
  const h1 = lighten(base, 0.25);
  const h2 = lighten(base, 0.42);
  MATERIALS[kind] = {
    base:         makeBase(base, t),
    hover:        makeHover(h1, h1, t),
    selected:     makeSelected(h2, h2, t),
    xray:         makeXray(lighten(base, 0.3)),
    xrayHover:    makeHover(lighten(base, 0.35), h1, true),
    xraySelected: makeSelected(lighten(base, 0.4), h2, true),
  };
});

function resolveMaterial(
  kind: FasciaKind,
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

// ─── REGION MAP ─────────────────────────────────────────────────────
//
// Drives the 5 store regions ('superficial' / 'deep' / 'septa' /
// 'sheaths' / 'context'). The context bucket toggles the bone + muscle
// reference geometry so the user can isolate the fascial layers alone.

const KIND_REGION: Record<
  FasciaKind,
  'superficial' | 'deep' | 'septa' | 'sheaths' | 'context'
> = {
  skin_overlay:         'superficial',
  subcutaneous_fat:     'superficial',
  superficial_fascia:   'superficial',
  deep_fascia:          'deep',
  intermuscular_septum: 'septa',
  epimysium:            'sheaths',
  perimysium:           'sheaths',
  endomysium:           'sheaths',
  compartment_muscle:   'context',
  bone_core:            'context',
};

// ─── SCENE BUILDER ──────────────────────────────────────────────────

interface BuiltMesh {
  mesh: THREE.Mesh;
  id: string;
  kind: FasciaKind;
  region: 'superficial' | 'deep' | 'septa' | 'sheaths' | 'context';
}

function buildFasciaScene(profile: FasciaProfile, limb: 'arm' | 'thigh' | 'leg'): BuiltMesh[] {
  const out: BuiltMesh[] = [];
  const depth = 0.6; // cross-section slab depth (Z dimension)
  void limb; // kept for future per-limb shape adjustments

  // Cumulative radii. Inner → outer.
  let r = profile.boneRadius;
  const rBone = r;
  const rEndo = r + profile.endomysiumOffset;
  const rPeri = rEndo + 0.15;
  const rMuscle = rEndo + profile.perimysiumOffset;
  const rEpi = rMuscle + 0.2;
  const rEpiOuter = rEpi + profile.epimysiumOffset * 0.4;
  const rDeepInner = rEpiOuter + 0.3;
  const rDeep = rDeepInner + profile.deepFasciaOffset;
  const rSubcutInner = rDeep + 0.05;
  const rSubcut = rSubcutInner + profile.superficialFasciaOffset;
  const rSkin = rSubcut + profile.skinOverlayOffset;

  function pushMesh(
    id: string,
    kind: FasciaKind,
    geometry: THREE.BufferGeometry,
    position: [number, number, number] = [0, 0, 0],
    rotation?: [number, number, number],
  ) {
    const region = KIND_REGION[kind];
    const mesh = new THREE.Mesh(geometry, MATERIALS[kind].base);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    mesh.userData.fasciaId = id;
    mesh.userData.fasciaKind = kind;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    out.push({ mesh, id, kind, region });
  }

  // ── BONE CORE — centre cylinder
  pushMesh(
    'bone_core',
    'bone_core',
    new THREE.CylinderGeometry(rBone, rBone, depth, 32),
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
  );

  // ── COMPARTMENT MUSCLES — split front (top half) and back (bottom)
  //   Both rendered as half-cylinder annuli around the bone.
  const muscleGeoFront = makeAnnularSegment(rEndo, rMuscle, depth, 0, Math.PI);
  pushMesh('anterior_compartment_muscle', 'compartment_muscle', muscleGeoFront);

  const muscleGeoBack = makeAnnularSegment(rEndo, rMuscle, depth, Math.PI, Math.PI * 2);
  pushMesh('posterior_compartment_muscle', 'compartment_muscle', muscleGeoBack);

  // ── ENDOMYSIUM — fine inner ring around the muscle layer (suggestive)
  pushMesh('endomysium', 'endomysium', makeAnnulus(rBone, rEndo, depth));

  // ── PERIMYSIUM — thin ring between endomysium and muscle bulk
  pushMesh('perimysium', 'perimysium', makeAnnulus(rEndo, rPeri, depth));

  // ── EPIMYSIUM — ring just outside the muscle bulk
  pushMesh('epimysium', 'epimysium', makeAnnulus(rEpi, rEpiOuter, depth));

  // ── INTERMUSCULAR SEPTA — two radial bars (top + bottom) from bone
  //    out to deep fascia, separating compartments.
  const septumThickness = 0.18;
  for (const [id, angle] of [
    ['intermuscular_septum_anterior', 0],
    ['intermuscular_septum_posterior', Math.PI],
  ] as const) {
    const septumLength = rDeep - rBone;
    const septum = new THREE.BoxGeometry(septumThickness, septumLength, depth);
    pushMesh(
      id,
      'intermuscular_septum',
      septum,
      [Math.cos(angle) * (rBone + septumLength / 2), Math.sin(angle) * (rBone + septumLength / 2), 0],
      [0, 0, angle - Math.PI / 2],
    );
  }

  // ── DEEP (INVESTING) FASCIA — dense ring around the whole limb
  pushMesh('deep_fascia', 'deep_fascia', makeAnnulus(rDeepInner, rDeep, depth));

  // ── SUPERFICIAL FASCIA + SUBCUT FAT — outer ring (loose CT + adipose)
  pushMesh('superficial_fascia', 'superficial_fascia', makeAnnulus(rSubcutInner, rSubcut, depth));

  // Decorative fat lobules embedded in the superficial fascia ring —
  // share the subcutaneous_fat slug.
  const lobuleCount = 14;
  const lobuleR = (rSubcut - rSubcutInner) * 0.4;
  for (let i = 0; i < lobuleCount; i++) {
    const a = (i / lobuleCount) * Math.PI * 2;
    const rr = (rSubcutInner + rSubcut) / 2;
    pushMesh(
      'subcutaneous_fat',
      'subcutaneous_fat',
      new THREE.SphereGeometry(lobuleR, 12, 8),
      [Math.cos(a) * rr, Math.sin(a) * rr, depth * 0.2],
    );
  }

  // ── SKIN OVERLAY — translucent outer ring
  pushMesh('skin_overlay', 'skin_overlay', makeAnnulus(rSubcut, rSkin, depth));

  return out;
}

// Helper — annulus (ring) geometry built from RingGeometry extruded along Z.
function makeAnnulus(rInner: number, rOuter: number, depth: number): THREE.BufferGeometry {
  return makeAnnularSegment(rInner, rOuter, depth, 0, Math.PI * 2);
}

// Helper — annular segment between two angles (radians).
function makeAnnularSegment(
  rInner: number,
  rOuter: number,
  depth: number,
  startAngle: number,
  endAngle: number,
): THREE.BufferGeometry {
  // Use ExtrudeGeometry from a shape with a hole so the result is a
  // true 3D slab annulus with depth (not a flat ring).
  const segments = 48;
  const shape = new THREE.Shape();
  // Outer arc
  shape.absarc(0, 0, rOuter, startAngle, endAngle, false);
  // Inner arc (reverse direction to make a hole)
  shape.lineTo(Math.cos(endAngle) * rInner, Math.sin(endAngle) * rInner);
  shape.absarc(0, 0, rInner, endAngle, startAngle, true);
  shape.lineTo(Math.cos(startAngle) * rOuter, Math.sin(startAngle) * rOuter);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
    curveSegments: segments,
  });
  // Centre along Z.
  geo.translate(0, 0, -depth / 2);
  return geo;
}

// ─── MAIN COMPONENT ─────────────────────────────────────────────────

export default function FasciaSystem() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'fascia')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleFasciaRegions);
  const selectedId = useAnatomyStore((s) => s.selectedFasciaId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedFasciaId);
  const hoveredId = useAnatomyStore((s) => s.hoveredFasciaId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredFasciaId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenFasciaIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedFasciaId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const sampleLimb = useAnatomyStore((s) => s.fasciaSampleLimb);

  const built = useMemo(
    () => buildFasciaScene(SAMPLE_PROFILES[sampleLimb], sampleLimb),
    [sampleLimb],
  );

  const meshIndex = useMemo(() => {
    const idToMeshes = new Map<string, THREE.Mesh[]>();
    const meshToKind = new Map<THREE.Mesh, FasciaKind>();
    const meshToRegion = new Map<THREE.Mesh, 'superficial' | 'deep' | 'septa' | 'sheaths' | 'context'>();
    for (const b of built) {
      const list = idToMeshes.get(b.id) ?? [];
      list.push(b.mesh);
      idToMeshes.set(b.id, list);
      meshToKind.set(b.mesh, b.kind);
      meshToRegion.set(b.mesh, b.region);
    }
    return { idToMeshes, meshToKind, meshToRegion };
  }, [built]);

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

  const selectedRef = useRef<THREE.Mesh[]>([]);
  useEffect(() => {
    selectedRef.current = selectedId ? (meshIndex.idToMeshes.get(selectedId) ?? []) : [];
  }, [selectedId, meshIndex]);

  useFrame(() => {
    if (selectedRef.current.length > 0) {
      const s = 1 + Math.sin(Date.now() * 0.003) * 0.015;
      selectedRef.current.forEach((m) => m.scale.setScalar(s));
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.fasciaId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      setSelectedId(selectedId === id ? null : id);
    },
    [setSelectedId, selectedId],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.fasciaId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      setHoveredId(id);
      document.body.style.cursor = 'pointer';
    },
    [setHoveredId],
  );

  const handlePointerOut = useCallback(() => {
    setHoveredId(null);
    document.body.style.cursor = 'default';
  }, [setHoveredId]);

  if (!enabled) return null;

  const profile = SAMPLE_PROFILES[sampleLimb];

  return (
    <group name="fascia-system">
      <Html
        position={[BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y + 10, BLOCK_ORIGIN_Z]}
        center
        distanceFactor={120}
        style={{ pointerEvents: 'none' }}
      >
        <div className="px-2 py-1 rounded bg-[#111827]/90 border border-amber-500/30 text-[10px] text-amber-200 whitespace-nowrap shadow-lg">
          {profile.label}
          <span className="text-amber-400/70 ml-1">({profile.bodyExample})</span>
        </div>
      </Html>

      <group
        position={[BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y, BLOCK_ORIGIN_Z]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {built.map((b, i) => (
          <primitive key={`${b.id}-${i}`} object={b.mesh} />
        ))}
      </group>
    </group>
  );
}
