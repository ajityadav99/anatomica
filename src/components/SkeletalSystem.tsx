'use client';

import { useMemo, useRef, useState, useCallback, useEffect, Suspense } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import { ALL_BONES, BoneData, BONE_COLORS } from '@/data/boneMetadata';
import {
  AT_SCALE,
  AT_ROTATION,
  AT_POSITION,
} from './anatomicaTransforms';
import { attachDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Skeletal System (Phase 1)
 *
 * Renders all ~206 bones. For each bone:
 *   1. Try loading GLB from /models/bones/bone_{id}.glb
 *   2. If not found, fall back to procedural geometry
 *
 * Features:
 *   - Per-bone hover highlighting, click selection, pulse animation
 *   - X-ray mode toggle (translucent blue materials)
 *   - Region-based visibility filtering
 *   - PBR cortical bone material
 */

// ─── MATERIALS ──────────────────────────────────────────────────────

function createBoneMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(BONE_COLORS.cortical),
    roughness: 0.65,
    metalness: 0.02,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    side: THREE.FrontSide,
    envMapIntensity: 0.5,
  });
}

function createBoneHoverMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#a8d8ea'),
    roughness: 0.4,
    metalness: 0.05,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    emissive: new THREE.Color('#1a6b8a'),
    emissiveIntensity: 0.3,
    side: THREE.FrontSide,
    envMapIntensity: 0.7,
  });
}

function createBoneSelectedMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#4ecdc4'),
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color('#0d9488'),
    emissiveIntensity: 0.5,
    side: THREE.FrontSide,
    envMapIntensity: 0.8,
  });
}

function createXrayMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c8e6f0'),
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
    metalness: 0.0,
    clearcoat: 0.2,
    transmission: 0.4,
    thickness: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.3,
  });
}

function createXrayHoverMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#80d4ff'),
    transparent: true,
    opacity: 0.55,
    roughness: 0.1,
    metalness: 0.0,
    emissive: new THREE.Color('#2196f3'),
    emissiveIntensity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.5,
  });
}

function createXraySelectedMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#4ecdc4'),
    transparent: true,
    opacity: 0.7,
    roughness: 0.1,
    metalness: 0.05,
    emissive: new THREE.Color('#0d9488'),
    emissiveIntensity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.6,
  });
}

function createOutlineMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color('#4ecdc4'),
    wireframe: true,
    transparent: true,
    opacity: 0.4,
  });
}

// Cached materials
const MATERIALS = {
  bone: createBoneMaterial(),
  hover: createBoneHoverMaterial(),
  selected: createBoneSelectedMaterial(),
  xray: createXrayMaterial(),
  xrayHover: createXrayHoverMaterial(),
  xraySelected: createXraySelectedMaterial(),
  outline: createOutlineMaterial(),
};

// ─── GEOMETRY FACTORY ───────────────────────────────────────────────

function createBoneGeometry(bone: BoneData): THREE.BufferGeometry {
  const [sx, sy, sz] = bone.scale;
  switch (bone.shape) {
    case 'sphere':
      return new THREE.SphereGeometry(sx, 16, 12);
    case 'capsule':
      return new THREE.CapsuleGeometry(sx * 0.5, sy, 8, 12);
    case 'cylinder':
      return new THREE.CylinderGeometry(sx * 0.5, sx * 0.55, sy, 12);
    case 'box':
      return new THREE.BoxGeometry(sx, sy, sz);
    case 'cone':
      return new THREE.ConeGeometry(sx * 0.5, sy, 12);
    case 'torus':
      return new THREE.TorusGeometry(sx, sy * 0.3, 8, 16);
    default:
      return new THREE.SphereGeometry(sx, 12, 8);
  }
}

// ─── Z-ANATOMY → ANATOMICA COORDINATE TRANSFORM ───────────────────
//
// Per-bone GLBs under /models/bones/bone_{id}.glb are pre-baked into the
// Z-Anatomy world frame (meters, Y-up, sacrum at y≈0.923 m, patient's
// right at -X) by tools/preprocess-bones.mjs. They share the EXACT same
// frame as the Z-Anatomy muscle, viscera, and dental GLBs.
//
// Anatomica render frame: cm, Y-up, pelvis center at origin. So the
// transform is just AT_SCALE × 100 (m → cm) and a downward shift of
// AT_SACRUM_Y_CM = 92.3 cm to plant the sacrum on the origin. No axis
// flips are needed — Z-Anatomy already uses Anatomica's chirality.
//
// Verified end-to-end via tools/preprocess-bones.mjs's whole-skeleton
// bbox: x[-0.335..0.335] y[0.009..1.705] z[-0.113..0.137] in meters,
// which after AT_* maps to x[-33.5..33.5] cm, y[-91.4..78.2] cm,
// z[-11.3..13.7] cm — feet at the floor, top of skull at ~78 cm above
// pelvis, consistent with the BP3D-era proportions to within a couple
// of cm.

// ─── GLB BONE MESH ─────────────────────────────────────────────────

/** Loads a GLB model for a bone and applies the appropriate material */
function GlbBoneMesh({
  bone,
  url,
  material,
  isSelected,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: {
  bone: BoneData;
  url: string;
  material: THREE.Material;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  // Per-bone GLBs are Draco-compressed (KHRDracoMeshCompression set as
  // required at bake time in tools/preprocess-bones.mjs), so the
  // GLTFLoader needs a DRACOLoader attached or three.js throws at parse
  // time. attachDracoLoader wires the shared module-level DRACOLoader.
  const gltf = useLoader(GLTFLoader, url, attachDracoLoader);

  // Clone the scene and apply our material
  const clonedScene = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = material;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return scene;
  }, [gltf, material]);

  // Apply material changes on hover/select
  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = material;
      }
    });
  }, [material]);

  // Pulse animation when selected
  useFrame(() => {
    if (groupRef.current && isSelected) {
      const t = Date.now() * 0.003;
      const pulse = 1 + Math.sin(t) * 0.015 * bodyMotion();
      groupRef.current.scale.setScalar(pulse);
    } else if (groupRef.current) {
      groupRef.current.scale.setScalar(1);
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(bone.id); },
    [bone.id, onSelect]
  );
  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHoverStart(bone.id); document.body.style.cursor = 'pointer'; },
    [bone.id, onHoverStart]
  );
  const handlePointerOut = useCallback(
    () => { onHoverEnd(); document.body.style.cursor = 'default'; },
    [onHoverEnd]
  );

  return (
    <group
      ref={groupRef}
      userData={{ boneId: bone.id }}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Z-Anatomy → Anatomica coordinate transform (m Y-up → cm Y-up, pelvis at origin) */}
      <group scale={AT_SCALE} rotation={AT_ROTATION} position={AT_POSITION}>
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

// ─── PROCEDURAL BONE MESH ───────────────────────────────────────────

function ProceduralBoneMesh({
  bone,
  material,
  isSelected,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: {
  bone: BoneData;
  material: THREE.Material;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const outlineRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => createBoneGeometry(bone), [bone]);

  useFrame(() => {
    if (meshRef.current && isSelected) {
      const t = Date.now() * 0.003;
      meshRef.current.scale.setScalar(1 + Math.sin(t) * 0.015 * bodyMotion());
    } else if (meshRef.current) {
      meshRef.current.scale.setScalar(1);
    }
    if (outlineRef.current) {
      outlineRef.current.visible = isSelected;
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(bone.id); },
    [bone.id, onSelect]
  );
  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHoverStart(bone.id); document.body.style.cursor = 'pointer'; },
    [bone.id, onHoverStart]
  );
  const handlePointerOut = useCallback(
    () => { onHoverEnd(); document.body.style.cursor = 'default'; },
    [onHoverEnd]
  );

  return (
    <group position={bone.position} rotation={bone.rotation} userData={{ boneId: bone.id }}>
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

// ─── BONE WITH GLB AUTO-DETECT ──────────────────────────────────────

/**
 * Renders a single bone:
 *  - Checks if /models/bones/bone_{id}.glb exists
 *  - If yes: loads the GLB model
 *  - If no: renders a procedural shape at the metadata position
 */
function BoneWithAutoDetect({
  bone,
  isSelected,
  isHovered,
  xrayMode,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: {
  bone: BoneData;
  isSelected: boolean;
  isHovered: boolean;
  xrayMode: boolean;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}) {
  const [hasGlb, setHasGlb] = useState<boolean | null>(null);
  const glbUrl = `/models/bones/bone_${bone.id}.glb`;

  // Check if GLB file exists (once per bone)
  useEffect(() => {
    let cancelled = false;
    fetch(glbUrl, { method: 'HEAD' })
      .then((res) => { if (!cancelled) setHasGlb(res.ok); })
      .catch(() => { if (!cancelled) setHasGlb(false); });
    return () => { cancelled = true; };
  }, [glbUrl]);

  // Determine material based on state
  const material = useMemo(() => {
    if (xrayMode) {
      if (isSelected) return MATERIALS.xraySelected;
      if (isHovered) return MATERIALS.xrayHover;
      return MATERIALS.xray;
    }
    if (isSelected) return MATERIALS.selected;
    if (isHovered) return MATERIALS.hover;
    return MATERIALS.bone;
  }, [isSelected, isHovered, xrayMode]);

  // While checking, render procedural
  if (hasGlb === null || hasGlb === false) {
    return (
      <ProceduralBoneMesh
        bone={bone}
        material={material}
        isSelected={isSelected}
        onSelect={onSelect}
        onHoverStart={onHoverStart}
        onHoverEnd={onHoverEnd}
      />
    );
  }

  // GLB exists — load it
  return (
    <Suspense
      fallback={
        <ProceduralBoneMesh
          bone={bone}
          material={material}
          isSelected={isSelected}
          onSelect={onSelect}
          onHoverStart={onHoverStart}
          onHoverEnd={onHoverEnd}
        />
      }
    >
      <GlbBoneMesh
        bone={bone}
        url={glbUrl}
        material={material}
        isSelected={isSelected}
        onSelect={onSelect}
        onHoverStart={onHoverStart}
        onHoverEnd={onHoverEnd}
      />
    </Suspense>
  );
}

// ─── MAIN SKELETAL SYSTEM COMPONENT ─────────────────────────────────

export default function SkeletalSystem() {
  const skeletalEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'skeletal')?.enabled ?? false
  );
  const selectedBoneId = useAnatomyStore((s) => s.selectedBoneId);
  const setSelectedBoneId = useAnatomyStore((s) => s.setSelectedBoneId);
  const hoveredBoneId = useAnatomyStore((s) => s.hoveredBoneId);
  const setHoveredBoneId = useAnatomyStore((s) => s.setHoveredBoneId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const visibleRegions = useAnatomyStore((s) => s.visibleBoneRegions);

  const visibleBones = useMemo(() => {
    // Every bone in ALL_BONES has a per-bone Z-Anatomy GLB at
    // /models/bones/bone_{id}.glb (carpals, metacarpals, phalanges,
    // tarsals, metatarsals, toe phalanges included). The legacy regional
    // hand-bones.glb / foot-bones.glb code path was retired with the
    // BP3D-to-Z-Anatomy migration — see tools/preprocess-bones.mjs.
    return ALL_BONES.filter((b) => visibleRegions.includes(b.region));
  }, [visibleRegions]);

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedBoneId(selectedBoneId === id ? null : id);
    },
    [selectedBoneId, setSelectedBoneId]
  );

  const handleHoverStart = useCallback(
    (id: string) => setHoveredBoneId(id),
    [setHoveredBoneId]
  );

  const handleHoverEnd = useCallback(
    () => setHoveredBoneId(null),
    [setHoveredBoneId]
  );

  if (!skeletalEnabled) return null;

  return (
    <group name="skeletal-system">
      {visibleBones.map((bone) => (
        <BoneWithAutoDetect
          key={bone.id}
          bone={bone}
          isSelected={selectedBoneId === bone.id}
          isHovered={hoveredBoneId === bone.id}
          xrayMode={xrayMode}
          onSelect={handleSelect}
          onHoverStart={handleHoverStart}
          onHoverEnd={handleHoverEnd}
        />
      ))}
    </group>
  );
}
