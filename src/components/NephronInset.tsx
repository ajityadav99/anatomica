'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  NEPHRON_COLORS,
  getNephronById,
  prettifyNephronName,
  type NephronKind,
} from '@/data/nephronMetadata';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Nephron Inset (Phase 16, first histology block)
 *
 * Like the Integumentary "skin block", this is a **magnified inset**, not
 * body-scale tissue. A nephron is ~5 mm tall in life — invisible at body
 * scale. So we render it as a labeled column floating to the right of the
 * body, swappable on/off via `nephronInsetVisible` on the urinary store.
 *
 *  ─────── PLACEMENT ───────────────────────────────────────────────────
 *
 *      ┌── Body (Z-Anatomy frame)
 *      │
 *      │     ┌── Nephron inset (BLOCK_ORIGIN, magnified 30 cm tall)
 *      │     │
 *      │     │  ▲  Glomerulus + Bowman's capsule (top)
 *      │     │  │  Proximal convoluted tubule
 *      │     │  │  Descending loop of Henle (thin)
 *      │     │  │  Ascending loop of Henle (thick)
 *      │     │  │  Distal convoluted tubule
 *      │     │  ▼  Collecting duct (bottom)
 *      │     │
 *      │     └── (floating label hovers above)
 *      │
 *      └────────────────────────────────────────────────────────────►
 *
 * Toggle off → the inset and its label vanish.
 * Toggle on  → loads /models/urinary/nephron.glb, centers + scales it to
 *              fit a ~30 cm column at world coordinates BLOCK_ORIGIN, and
 *              wires hover / click / hide / isolate the same way the
 *              urinary system does.
 *
 *  ─────── INTERACTION ─────────────────────────────────────────────────
 *
 * Every clickable leaf carries `userData.nephronId` (the slug) and
 * `userData.nephronKind` (the colour-class). Hover lights the mesh and
 * pops a floating tooltip beside it; click toggles the InfoPanel.
 *
 *  ─────── MAGNIFICATION ANIMATION ─────────────────────────────────────
 *
 * On enable, the inset scales from 0 to 1 over 600 ms with an ease-out
 * cubic curve, plus a gentle Y-bob settling animation. On disable, it
 * scales back to 0 over 280 ms. The animation is driven from useFrame so
 * it doesn't fight the camera or other tweens.
 */

// ─── PLACEMENT CONSTANTS ─────────────────────────────────────────────

// World-space origin of the inset. The body lives roughly at x = [-25, 25],
// so BLOCK_ORIGIN_X = 95 places the inset clearly to the right of the body
// (between the skin block at x = 72 and any future histology blocks).
// Y is mid-trunk so it reads as a "callout" from the kidney area.
const BLOCK_ORIGIN_X = 95;
const BLOCK_ORIGIN_Y = 70;
const BLOCK_ORIGIN_Z = 0;

// Target Y-extent of the inset (cm in world frame). The skin block is
// roughly 12 cm tall; the nephron is more linear, so 30 cm gives the
// internal segments enough room to read individually.
const TARGET_HEIGHT_CM = 30;

// Magnification animation timings (seconds).
const ENTER_DURATION = 0.6;
const EXIT_DURATION  = 0.28;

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

// Bowman's capsule is a hollow shell — needs DoubleSide so the back of
// the cup doesn't read as a hole when the camera circles the inset.
const DOUBLE_SIDED: Record<NephronKind, boolean> = {
  arteriole:       false,
  glomerulus:      false,
  bowmans_capsule: true,
  proximal_tubule: false,
  loop_descending: false,
  loop_ascending:  false,
  distal_tubule:   false,
  collecting_duct: false,
  vein:            false,
};

function makeBase(color: string, ds: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.45,
    metalness: 0.03,
    clearcoat: 0.4,
    clearcoatRoughness: 0.28,
    side: ds ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.5,
    sheen: 0.2,
    sheenRoughness: 0.55,
  });
}
function makeHover(color: string, emissive: string, ds: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.35, metalness: 0.04,
    clearcoat: 0.5, clearcoatRoughness: 0.2,
    emissive: new THREE.Color(emissive), emissiveIntensity: 0.4,
    side: ds ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.6,
  });
}
function makeSelected(color: string, emissive: string, ds: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.28, metalness: 0.05,
    clearcoat: 0.6, clearcoatRoughness: 0.15,
    emissive: new THREE.Color(emissive), emissiveIntensity: 0.6,
    side: ds ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 0.7,
  });
}
function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true, opacity: 0.36, roughness: 0.22, metalness: 0,
    transmission: 0.3, thickness: 0.6,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.25,
  });
}
function makeXrayHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true, opacity: 0.55, roughness: 0.2,
    emissive: new THREE.Color(emissive), emissiveIntensity: 0.42,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.4,
  });
}
function makeXraySelected(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true, opacity: 0.7, roughness: 0.18, metalness: 0.04,
    emissive: new THREE.Color(emissive), emissiveIntensity: 0.6,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.5,
  });
}

const MATERIALS: Record<NephronKind, MaterialSet> = {} as Record<NephronKind, MaterialSet>;
(Object.keys(NEPHRON_COLORS) as NephronKind[]).forEach((kind) => {
  const base = NEPHRON_COLORS[kind];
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
  kind: NephronKind,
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
// The preprocessor renames Sketchfab's raw mesh names into canonical
// slugs (see tools/preprocess-nephron.mjs MESH_NAME_MAP). At runtime we
// just classify the slug into a kind so we can pick a material colour.

const SLUG_KIND_RULES: Array<[RegExp, NephronKind]> = [
  [/afferent_arteriole/,                'arteriole'],
  [/efferent_arteriole/,                'arteriole'],
  [/peritubular_vein|vein|venule/,      'vein'],
  [/bowman/,                            'bowmans_capsule'],
  [/glomerul/,                          'glomerulus'],
  [/proximal/,                          'proximal_tubule'],
  [/(loop.*(thin|descend))|descending/, 'loop_descending'],
  [/(loop.*(thick|ascend))|ascending/,  'loop_ascending'],
  [/distal/,                            'distal_tubule'],
  [/collect/,                           'collecting_duct'],
  [/loop|henle/,                        'loop_descending'],
];

function classifyKind(slug: string): NephronKind {
  for (const [re, kind] of SLUG_KIND_RULES) {
    if (re.test(slug)) return kind;
  }
  // Last-resort.
  return 'proximal_tubule';
}

function slugifyName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[()'']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getNodeName(node: THREE.Object3D): string {
  const u = node.userData?.name;
  return typeof u === 'string' && u.length > 0 ? u : node.name ?? '';
}

// ─── LOADER ──────────────────────────────────────────────────────────

function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  return loader;
}

// ─── COMPONENT ───────────────────────────────────────────────────────

export default function NephronInset() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'urinary')?.enabled ?? false,
  );
  // Toggle for the histology inset itself (in addition to the urinary
  // system being on). Lives on the urinary slice.
  const insetVisible = useAnatomyStore((s) => s.nephronInsetVisible ?? false);
  const selectedId = useAnatomyStore((s) => s.selectedNephronId ?? null);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedNephronId ?? noop);
  const hoveredId = useAnatomyStore((s) => s.hoveredNephronId ?? null);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredNephronId ?? noop);
  const hiddenIds = useAnatomyStore((s) => s.hiddenNephronIds ?? EMPTY_ARRAY);
  const isolatedId = useAnatomyStore((s) => s.isolatedNephronId ?? null);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);

  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Magnification animation. `magScale` is the current scale factor
  // applied on top of the model's own normalisation scale. Animates
  // from 0 → 1 on enable and 1 → 0 on disable.
  const magScaleRef = useRef(insetVisible ? 1 : 0);
  const magTargetRef = useRef(insetVisible ? 1 : 0);
  const insetGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    magTargetRef.current = enabled && insetVisible ? 1 : 0;
  }, [enabled, insetVisible]);

  // Lazy-load the GLB only when we actually need to render the inset.
  useEffect(() => {
    if (!enabled || !insetVisible || gltf) return;
    let cancelled = false;
    setLoadError(null);
    const loader = createGltfLoader();
    loader.load(
      '/models/urinary/nephron.glb',
      (result) => {
        if (cancelled) return;
        setGltf(result);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.error('[NephronInset] failed to load nephron.glb — did you run `node tools/preprocess-nephron.mjs`?', err);
        setLoadError(String(err));
      },
    );
    return () => { cancelled = true; };
  }, [enabled, insetVisible, gltf]);

  // Build clickable scene + auto-fit to TARGET_HEIGHT_CM. The model is
  // normalised to a target Y-extent in world frame so the inset always
  // lands in the same place regardless of the source model's units.
  const { processedScene, meshMap, kindMap } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        meshMap: new Map<string, THREE.Mesh>(),
        kindMap: new Map<THREE.Mesh, NephronKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);

    // Auto-fit: measure the cloned scene's bounding box and scale so its
    // Y-extent equals TARGET_HEIGHT_CM. Then translate so the centroid
    // sits on origin (which will then be moved to BLOCK_ORIGIN by the
    // outer group transform).
    cloned.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(cloned);
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());
    const fitScale = size.y > 1e-6 ? TARGET_HEIGHT_CM / size.y : 1;
    cloned.scale.setScalar(fitScale);
    cloned.position.sub(center.multiplyScalar(fitScale));

    const meshMap = new Map<string, THREE.Mesh>();
    const kindMap = new Map<THREE.Mesh, NephronKind>();

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      const kind = classifyKind(id);
      child.userData.nephronId = id;
      child.userData.nephronKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      if (!meshMap.has(id)) meshMap.set(id, child);
      kindMap.set(child, kind);
    });

    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.warn(
        `[NephronInset] loaded nephron.glb — ${meshMap.size} clickable leaves, ` +
        `fit-scale ${fitScale.toFixed(3)}, source bbox ${size.x.toFixed(2)}×${size.y.toFixed(2)}×${size.z.toFixed(2)}`,
      );
    }
    return { processedScene: cloned, meshMap, kindMap };
  }, [gltf]);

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

  // Magnification animation + selection pulse driven from useFrame.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current = selectedId ? (meshMap.get(selectedId) ?? null) : null;
  }, [meshMap, selectedId]);

  useFrame((_, delta) => {
    const group = insetGroupRef.current;
    if (!group) return;
    // Magnification animation — separate ease-out cubic per direction.
    const target = magTargetRef.current;
    const current = magScaleRef.current;
    if (current !== target) {
      const duration = target > current ? ENTER_DURATION : EXIT_DURATION;
      const step = Math.min(1, delta / duration);
      // Cubic ease-out toward target.
      const eased = current + (target - current) * (1 - Math.pow(1 - step, 3));
      magScaleRef.current = Math.abs(eased - target) < 1e-3 ? target : eased;
      group.scale.setScalar(magScaleRef.current);
      group.visible = magScaleRef.current > 1e-3;
    }
    // Subtle Y-bob on the inset group while visible — gives the
    // "magnified callout" feel without distracting from the body.
    if (magScaleRef.current > 0.95) {
      const t = performance.now() * 0.001;
      group.position.y = BLOCK_ORIGIN_Y + Math.sin(t * 0.7) * 0.4;
    }
    // Selection pulse — same gentle 0.5 Hz heartbeat as urinary.
    if (selectedMeshRef.current) {
      const t = Date.now();
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(t * 0.003) * 0.025);
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.nephronId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      setSelectedId(selectedId === id ? null : id);
    },
    [selectedId, setSelectedId],
  );
  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.nephronId as string | undefined;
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

  // ─── Floating tooltip (matches IntegumentaryHoverTooltip pattern) ────
  const hoveredInfo = hoveredId ? getNephronById(hoveredId) : undefined;

  // Suppress unused-import warnings — getNephronById/prettifyNephronName
  // are also imported by the InfoPanel; bundling here keeps a single
  // module surface.
  void prettifyNephronName;

  if (!enabled) return null;
  if (loadError) return null;

  return (
    <group
      ref={insetGroupRef}
      name="nephron-inset"
      position={[BLOCK_ORIGIN_X, BLOCK_ORIGIN_Y, BLOCK_ORIGIN_Z]}
      scale={magScaleRef.current}
      visible={magScaleRef.current > 1e-3}
    >
      {processedScene && (
        <group
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <primitive object={processedScene} />
        </group>
      )}

      {/* Floating label above the inset. */}
      {insetVisible && (
        <Html
          position={[0, TARGET_HEIGHT_CM * 0.6, 0]}
          center
          distanceFactor={60}
          zIndexRange={[40, 0]}
        >
          <div
            style={{
              padding: '4px 10px',
              background: 'rgba(8, 14, 24, 0.78)',
              border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: 6,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: 11,
              fontWeight: 600,
              color: '#e9eef6',
              whiteSpace: 'nowrap',
              letterSpacing: 0.4,
              textTransform: 'uppercase',
              pointerEvents: 'none',
            }}
          >
            Nephron · magnified inset
          </div>
        </Html>
      )}

      {/* Hover tooltip — beside the cursor, in scene-space so it tracks
          the inset rather than the body. */}
      {hoveredInfo && (
        <Html position={[TARGET_HEIGHT_CM * 0.35, 0, 0]} distanceFactor={50} zIndexRange={[50, 0]}>
          <div
            style={{
              padding: '8px 12px',
              minWidth: 180,
              maxWidth: 280,
              background: 'rgba(8, 14, 24, 0.92)',
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 8,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              color: '#e9eef6',
              boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 2 }}>{hoveredInfo.name}</div>
            <div style={{ fontSize: 10, opacity: 0.65, textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {hoveredInfo.zone}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

// ─── Lookup-safe fallbacks ───────────────────────────────────────────
//
// Until the consumer wires the dedicated nephron slice into the store
// (see HISTOLOGY_BUILD_HANDOFF.md), these no-ops let the component
// mount harmlessly. As soon as the real setters appear in the store,
// the `?? noop` fallbacks short-circuit and the real wiring takes over.

const EMPTY_ARRAY: readonly string[] = [] as const;
function noop(_x?: unknown): void {
  // Intentional no-op while the store slice is being wired in.
}
