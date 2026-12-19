'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import { RESPIRATORY_COLORS, getRespiratoryById } from '@/data/respiratoryMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';
import { respiratoryPhase, tidalScaleDelta } from '@/lib/respiratoryCycle';

/**
 * ANATOMICA — Respiratory System (Phase 4)
 *
 * Renders the airways, lungs, pleural sac and diaphragm by loading three
 * regional GLBs:
 *   /models/respiratory/upper.glb  — nose, nasal cavity, paranasal
 *                                    sinuses, pharynx, larynx, laryngeal
 *                                    cartilages
 *   /models/respiratory/lower.glb  — trachea + bronchial tree
 *                                    (lobar / segmental / subsegmental)
 *   /models/respiratory/lungs.glb  — lung lobes (R upper / middle /
 *                                    lower, L upper / lower), pleural
 *                                    sac, diaphragm
 *
 * Source: Z-Anatomy `VisceralSystem100.fbx` (PC-Version branch,
 * CC BY-SA 4.0). Z-Anatomy bundles the respiratory tree inside the
 * visceral catalogue — there is no standalone Respiratory FBX — so the
 * preprocessor extracts only the respiratory groups and drops the
 * digestive / urinary / genital systems on the floor. Same metre-scale
 * Y-up coord frame as the existing Z-Anatomy GLBs, so we apply the same
 * `AT_SCALE` / `AT_ROTATION` / `AT_POSITION` transforms and the chest
 * contents drop naturally inside the rib cage.
 *
 * Group-name convention used in the preprocessed GLBs:
 *   "Nose - upper" / "Nasal - upper" / "Pharynx - upper" / "Larynx - upper"
 *       → classified as one of the upper-airway kinds via
 *         resolveUpperKind() (mucosal vs cartilage).
 *   "Trachea - lower" / "Bronchi - lower"  → "trachea" / "bronchus"
 *   "Right - lungs" / "Left - lungs"       → "lung"
 *   "Pleura - lungs"                       → "pleura"
 *   "Diaphragm - lungs"                    → "diaphragm"
 */

// ─── MATERIALS ──────────────────────────────────────────────────────
//
// Five kinds × {base, hover, selected, xray, xrayHover, xraySelected}.
// Cached at module scope so material swaps cost a reference change, not
// a GPU upload.

type RespiratoryKind =
  | 'mucosa'      // nasal cavity, pharynx, mucosal lining of upper airway
  | 'cartilage'   // thyroid, cricoid, epiglottis, tracheal rings
  | 'trachea'     // tracheal tube (mostly mucosa with cartilage rings — kept
                  //                separate so the largest tube reads clearly)
  | 'bronchus'    // bronchial tree, including bronchioles
  | 'lung'        // lung parenchyma (lobes)
  | 'pleura'      // pleural sac (visceral + parietal)
  | 'diaphragm';  // skeletal muscle of inspiration

// Helpers — same shape as CirculatorySystem but tuned for the
// respiratory palette. `wet` drives clearcoat (mucosal sheen for upper
// airway, slight glisten for lung surface, dull for cartilage and
// diaphragm). `subsurface` gives a faint emissive that simulates light
// scattering through thin tissue without a real SSS pass.
function makeBase(
  color: string,
  opts: { wet?: number; subsurface?: string; metal?: number } = {},
): THREE.MeshPhysicalMaterial {
  const wet = opts.wet ?? 0.4;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.55,
    metalness: opts.metal ?? 0.04,
    clearcoat: 0.3 + wet * 0.5,            // 0.3–0.8
    clearcoatRoughness: 0.4 - wet * 0.25,  // 0.4→0.15
    side: THREE.FrontSide,
    envMapIntensity: 0.5 + wet * 0.25,
    sheen: 0.2,
    sheenRoughness: 0.65,
  });
  if (opts.subsurface) {
    mat.emissive = new THREE.Color(opts.subsurface);
    mat.emissiveIntensity = 0.06;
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

function makeXray(color: string, opacity = 0.32): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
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

const MATERIALS: Record<RespiratoryKind, MaterialSet> = {
  mucosa: {
    // Mucosal lining: warm pink, the highest "wet" sheen because mucosa
    // is the moistest tissue we render here.
    base: makeBase(RESPIRATORY_COLORS.upper, { wet: 0.7, subsurface: '#5a1818' }),
    hover: makeHover('#ffb5b5', '#7a2424'),
    selected: makeSelected('#ffd0a8', '#a02020'),
    xray: makeXray('#f0c8c8'),
    xrayHover: makeXrayHover('#ffb5b5', '#a02020'),
    xraySelected: makeXraySelected('#ffd0a8', '#c0392b'),
  },
  cartilage: {
    // Cartilage is matte and pearly — low wetness, slightly cooler tint
    // so the laryngeal cartilages read as scaffolding rather than mucosa.
    base: makeBase('#d4ccc0', { wet: 0.15 }),
    hover: makeHover('#f5e8d8', '#806040'),
    selected: makeSelected('#fff0d8', '#a07840'),
    xray: makeXray('#e8d8c8', 0.25),
    xrayHover: makeXrayHover('#f5e8d8', '#a07840'),
    xraySelected: makeXraySelected('#fff0d8', '#c0883a'),
  },
  trachea: {
    // Trachea: close to mucosa but with a touch more wetness to catch
    // the env light and read clearly as the central airway tube.
    base: makeBase(RESPIRATORY_COLORS.lower, { wet: 0.6, subsurface: '#4a1414' }),
    hover: makeHover('#ffa5a5', '#6a1818'),
    selected: makeSelected('#ffc0a0', '#902020'),
    xray: makeXray('#e8b8b8'),
    xrayHover: makeXrayHover('#ffa5a5', '#902020'),
    xraySelected: makeXraySelected('#ffc0a0', '#b03030'),
  },
  bronchus: {
    // Bronchial tree: same family as trachea, slightly cooler so the
    // distal generations read as a separate branch from the central tube.
    base: makeBase('#c87878', { wet: 0.5, subsurface: '#3a1010' }),
    hover: makeHover('#ff9a9a', '#601818'),
    selected: makeSelected('#ffb090', '#852020'),
    xray: makeXray('#dca8a8'),
    xrayHover: makeXrayHover('#ff9a9a', '#852020'),
    xraySelected: makeXraySelected('#ffb090', '#a83030'),
  },
  lung: {
    // Lung parenchyma: deeper red, less reflective. Pulmonary tissue
    // reads as a soft mass rather than a glistening surface.
    base: makeBase(RESPIRATORY_COLORS.lung, { wet: 0.25, subsurface: '#3a0a0a' }),
    hover: makeHover('#e88080', '#601818'),
    selected: makeSelected('#ffa080', '#852020'),
    xray: makeXray('#d4a0a0', 0.30),
    xrayHover: makeXrayHover('#e89090', '#852020'),
    xraySelected: makeXraySelected('#ffa080', '#a83030'),
  },
  pleura: {
    // Pleura: translucent lung-pink serosa. We match the lung-lobe
    // family so the visceral layer reads as a glistening film stretched
    // over the parenchyma rather than a grey cap. Wet=0.6 gives a real
    // serous-fluid sheen; the warm subsurface picks up scattered light
    // from the underlying lung tissue.
    base: makeBase(RESPIRATORY_COLORS.pleura, { wet: 0.6, subsurface: '#5a1818' }),
    hover: makeHover('#f5c4c0', '#8a3030'),
    selected: makeSelected('#ffd5cc', '#a83a3a'),
    xray: makeXray('#e9b6b0', 0.22),
    xrayHover: makeXrayHover('#f5c4c0', '#a83a3a'),
    xraySelected: makeXraySelected('#ffd5cc', '#c04848'),
  },
  diaphragm: {
    // Diaphragm: skeletal-muscle red. Slightly less wet than mucosa, with
    // a warm subsurface that nods to its dense muscular architecture.
    base: makeBase(RESPIRATORY_COLORS.diaphragm, { wet: 0.4, subsurface: '#3a0808' }),
    hover: makeHover('#d86060', '#601010'),
    selected: makeSelected('#ff8060', '#852020'),
    xray: makeXray('#c08080'),
    xrayHover: makeXrayHover('#d86060', '#852020'),
    xraySelected: makeXraySelected('#ff8060', '#a83030'),
  },
};

function resolveMaterial(
  kind: RespiratoryKind,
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
// `- upper` / `- lower` / `- lungs`. The dash-prefix word identifies the
// sub-category (Nose / Larynx / Trachea / Bronchi / Right / Left /
// Pleura / Diaphragm), which we then map to one of the seven render
// kinds. `getNodeName` reads `userData.name` first because three.js's
// GLTFLoader sanitises spaces → underscores and strips `.r`/`.l` from
// `node.name`.

const DASH_RE = /^(.+?)\s*-\s*(upper|lower|lungs)\s*$/i;

function getNodeName(node: THREE.Object3D): string {
  const original = node.userData?.name;
  if (typeof original === 'string' && original.length > 0) return original;
  return node.name ?? '';
}

// Convert mesh leaf name to a kind hint — used to refine cartilage vs
// mucosa within the upper airway (e.g. "Thyroid cartilage" vs
// "Nasal cavity"). Conservative: defaults to the regional fallback if
// no keyword matches.
function refineKindFromLeafName(rawName: string, fallback: RespiratoryKind): RespiratoryKind {
  const n = rawName.toLowerCase();
  if (/(cartilage|epiglottis|cricoid|thyroid|arytenoid|corniculate|cuneiform|tracheal ring)/.test(n)) {
    return 'cartilage';
  }
  if (/diaphragm/.test(n)) return 'diaphragm';
  if (/pleura/.test(n)) return 'pleura';
  if (/bronchiole|bronch(?:us|i)/.test(n)) return 'bronchus';
  if (/trachea/.test(n)) return 'trachea';
  if (/lung|lobe|lingula/.test(n)) return 'lung';
  return fallback;
}

function classifyRespiratoryKind(mesh: THREE.Object3D): RespiratoryKind | null {
  // Walk ancestors to find the dash-suffix region & subgroup name.
  let node: THREE.Object3D | null = mesh.parent;
  let region: 'upper' | 'lower' | 'lungs' | null = null;
  let subgroup = '';
  while (node) {
    const m = getNodeName(node).match(DASH_RE);
    if (m) {
      subgroup = m[1].trim().toLowerCase();
      const r = m[2].toLowerCase();
      region = r === 'upper' ? 'upper' : r === 'lower' ? 'lower' : 'lungs';
      break;
    }
    node = node.parent;
  }
  if (!region) return null;

  // Region → default kind, then refine by subgroup and leaf name.
  let fallback: RespiratoryKind;
  if (region === 'upper') {
    fallback =
      subgroup === 'larynx' || subgroup === 'sinuses'
        ? 'mucosa'
        : 'mucosa';
  } else if (region === 'lower') {
    fallback = subgroup === 'trachea' ? 'trachea' : 'bronchus';
  } else {
    // lungs region: distinguish lung lobes from pleura/diaphragm by
    // the subgroup name first.
    if (subgroup === 'pleura') fallback = 'pleura';
    else if (subgroup === 'diaphragm') fallback = 'diaphragm';
    else fallback = 'lung';
  }

  // Final refinement by leaf-name keywords (catches mis-grouped cartilages
  // sitting under a mucosal subgroup, etc.).
  return refineKindFromLeafName(getNodeName(mesh), fallback);
}

// Slug conversion — mirrors MuscularSystem.tsx's slugifyName so the ids
// in `respiratoryMetadata.ts` line up with what the runtime produces
// from raw mesh names (e.g. "Right main bronchus" →
// "right_main_bronchus").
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

// ─── PER-REGION FIT TRANSFORM ───────────────────────────────────────
//
// After preprocessing, the lung outer surface sits ~0.132 m off the
// midline (x) and 0.104 m forward (+z) in the source-metre frame. The
// surrounding muscular chest wall (intercostals, pectoralis) sits at
// ~0.127 m forward, and the bony rib cage envelope sits a touch wider
// still. That leaves a few-millimetre clearance everywhere — enough to
// avoid coincident surfaces but tight enough that any per-pixel
// rendering error reads as a "poke through".
//
// To make the chest read as a clean puzzle fit (and to honour the
// user's preference: "Reposition / scale the lungs to clear muscle
// volume") we apply a small uniform scale-about-pivot to the lungs
// region only. 1.5 % inward shrink at the lung-bbox centre keeps the
// lungs visually centred in the cavity while pulling the outer
// surfaces ~2 mm clear of the chest wall.
//
// Pivot is the lung-bbox centre in the source-metre frame:
//   x: (-0.132 + 0.131)/2 ≈ 0
//   y: ( 1.168 + 1.432)/2 = 1.300
//   z: (-0.084 + 0.104)/2 = 0.010
// The trick:  position = pivot · (1 − s); scale = s.
//
// The static fit group sits *inside* the breathing-animation group so
// the tidal pulse (≈1.2 % amplitude) composes cleanly on top of it.

const LUNGS_FIT_SCALE = 0.985;
const LUNGS_FIT_PIVOT: [number, number, number] = [0, 1.300, 0.010];
const LUNGS_FIT_OFFSET: [number, number, number] = [
  LUNGS_FIT_PIVOT[0] * (1 - LUNGS_FIT_SCALE),
  LUNGS_FIT_PIVOT[1] * (1 - LUNGS_FIT_SCALE),
  LUNGS_FIT_PIVOT[2] * (1 - LUNGS_FIT_SCALE),
];

// ─── REGIONAL RESPIRATORY RENDERER ──────────────────────────────────

interface RegionalRespiratoryRendererProps {
  url: string;
  region: 'upper' | 'lower' | 'lungs';
  selectedId: string | null;
  hoveredId: string | null;
  xrayMode: boolean;
  /** When true and `region === 'lungs'`, runs the tidal-breathing pulse. */
  breathingEnabled: boolean;
  /** Mesh slugs the user has hidden via the InfoPanel eye-toggle. */
  hiddenIds: ReadonlyArray<string>;
  /**
   * If non-null, only the mesh whose slug equals this id stays visible —
   * everything else (including in other regions) is hidden. Mirrors the
   * muscular system's catalog-isolate but at slug granularity since
   * respiratory parts are 1:1 with their meshes.
   */
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalRespiratoryRenderer({
  url,
  region,
  selectedId,
  hoveredId,
  xrayMode,
  breathingEnabled,
  hiddenIds,
  isolatedId,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalRespiratoryRendererProps) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGltf(null);
    setLoadError(null);

    const tryLoad = async () => {
      // HEAD probe first. When the preprocessor hasn't been run yet the
      // GLB 404s, GLTFLoader emits a console.error per region, and
      // next.js prints its own 404 line for each fetch — a wall of red
      // for what is really just "asset not generated yet". Probing with
      // HEAD lets us short-circuit cleanly with one info-level message.
      try {
        const head = await fetch(url, { method: 'HEAD' });
        if (cancelled) return;
        if (!head.ok) {
          if (typeof window !== 'undefined') {
            // eslint-disable-next-line no-console
            console.info(
              `[RespiratorySystem:${region}] ${url} not built yet — run \`node tools/preprocess-respiratory.mjs\` (after FBX2glTF on Z-Anatomy VisceralSystem100.fbx) to generate it.`,
            );
          }
          setLoadError('asset-missing');
          return;
        }
      } catch {
        // Network / CORS / offline — fall through and let the loader
        // path surface the real error.
      }

      const loader = createGltfLoader();
      if (typeof window !== 'undefined') {
        // eslint-disable-next-line no-console
        console.warn(`[RespiratorySystem:${region}] loading ${url} …`);
      }
      loader.load(
        url,
        (result) => {
          if (cancelled) return;
          if (typeof window !== 'undefined') {
            // eslint-disable-next-line no-console
            console.warn(
              `[RespiratorySystem:${region}] loaded — ${result.scene.children.length} top-level groups`,
            );
          }
          setGltf(result);
        },
        undefined,
        (err) => {
          if (cancelled) return;
          // eslint-disable-next-line no-console
          console.error(`[RespiratorySystem:${region}] failed to load ${url}:`, err);
          setLoadError(String(err));
        },
      );
    };

    void tryLoad();
    return () => { cancelled = true; };
  }, [url, region]);

  // Classify + tag every mesh in the loaded scene. We clone first because
  // GLTFLoader caches the parsed scene and reusing it across mounts (e.g.
  // toggling region visibility) would cross-contaminate userData /
  // materials.
  const { processedScene, partMeshes, kindByMesh } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        partMeshes: new Map<string, THREE.Mesh>(),
        kindByMesh: new Map<THREE.Mesh, RespiratoryKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const partMeshes = new Map<string, THREE.Mesh>();
    const kindByMesh = new Map<THREE.Mesh, RespiratoryKind>();
    let unclassified = 0;

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const kind = classifyRespiratoryKind(child);
      if (!kind) {
        child.visible = false;
        unclassified++;
        return;
      }
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      child.userData.respiratoryId = id;
      child.userData.respiratoryKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      // First-wins ID resolution (mirrors CirculatorySystem). The same id
      // can in theory appear in multiple regions if a mesh straddles
      // groups, but this is rare — the dash-suffix renamer in the
      // preprocessor partitions by region.
      if (!partMeshes.has(id)) partMeshes.set(id, child);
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
        `[RespiratorySystem:${region}] classified ${url.split('/').pop()} — ` +
          `${partMeshes.size} parts, ${unclassified} unclassified · ` +
          `bbox x[${min.x.toFixed(2)}..${max.x.toFixed(2)}] ` +
          `y[${min.y.toFixed(2)}..${max.y.toFixed(2)}] ` +
          `z[${min.z.toFixed(2)}..${max.z.toFixed(2)}]`,
      );
    }

    return { processedScene: cloned, partMeshes, kindByMesh };
  }, [gltf, region, url]);

  // Material swap when selection / hover / xray changes. O(n) — fine
  // even for the largest GLB. Same pass also drives per-mesh visibility
  // so we never traverse twice: when `isolatedId` is set we hide every
  // mesh whose slug ≠ isolatedId; otherwise we hide any mesh whose slug
  // is in `hiddenIds`. Restoring `mesh.visible = true` on the way out is
  // important — a previously hidden / isolated state may have left the
  // mesh invisible when isolate is cleared or the slug is unhidden.
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);
  useEffect(() => {
    partMeshes.forEach((mesh, id) => {
      const kind = kindByMesh.get(mesh);
      if (!kind) return;
      const isSelected = id === selectedId;
      const isHovered = id === hoveredId;
      mesh.material = resolveMaterial(kind, isSelected, isHovered, xrayMode);
      if (isolatedId !== null) {
        mesh.visible = id === isolatedId;
      } else {
        mesh.visible = !hiddenSet.has(id);
      }
    });
  }, [partMeshes, kindByMesh, selectedId, hoveredId, xrayMode, hiddenSet, isolatedId]);

  // Selected-mesh pulse — subtle scale wobble, identical pattern to
  // MuscularSystem and CirculatorySystem.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current =
      selectedId ? (partMeshes.get(selectedId) ?? null) : null;
  }, [partMeshes, selectedId]);

  // Breathing group ref — only the lungs region pulses. Animating the
  // outer group means every lobe / pleura / diaphragm mesh shares one
  // transform update per frame, and it composes cleanly with the
  // per-mesh selection pulse below (the two scales multiply through the
  // matrix chain). At ~12 breaths/min we run at 0.2 Hz; the inspiration
  // is faster than the expiration to mimic real tidal breathing rather
  // than a metronome.
  const breathingGroupRef = useRef<THREE.Group | null>(null);
  useFrame(() => {
    partMeshes.forEach((mesh) => {
      if (mesh !== selectedMeshRef.current && mesh.scale.x !== 1) {
        mesh.scale.setScalar(1);
      }
    });
    if (selectedMeshRef.current) {
      const t = Date.now() * 0.003;
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(t) * 0.015 * bodyMotion());
    }
    if (breathingGroupRef.current && region === 'lungs' && breathingEnabled) {
      // Tidal inflation (faster inspiration, slower expiration). The exact
      // curve now lives in lib/respiratoryCycle.ts so the alveolar gas-
      // exchange animation can lock to the same breath. Date.now keeps the
      // lungs and the exchange particles on one shared clock.
      const phase = respiratoryPhase(Date.now() * 0.001);
      breathingGroupRef.current.scale.setScalar(1 + tidalScaleDelta(phase) * bodyMotion());
    } else if (
      breathingGroupRef.current && breathingGroupRef.current.scale.x !== 1
    ) {
      breathingGroupRef.current.scale.setScalar(1);
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.respiratoryId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.respiratoryId as string | undefined;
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
    <group name={`respiratory-region-${region}`}>
      <group
        scale={AT_SCALE}
        rotation={AT_ROTATION}
        position={AT_POSITION}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* Breathing group — only the lungs region's wrapper actually
            animates (see useFrame above); for upper/lower this group
            stays at unit scale and adds no overhead. Keeping it in the
            tree for all regions means the JSX stays uniform. */}
        <group ref={breathingGroupRef}>
          {region === 'lungs' ? (
            // Static fit transform — see LUNGS_FIT_* notes above.
            <group position={LUNGS_FIT_OFFSET} scale={LUNGS_FIT_SCALE}>
              <primitive object={processedScene} />
            </group>
          ) : (
            <primitive object={processedScene} />
          )}
        </group>
      </group>
    </group>
  );
}

// ─── REGIONAL SOURCES ───────────────────────────────────────────────

const REGIONAL_SOURCES: Array<{
  url: string;
  region: 'upper' | 'lower' | 'lungs';
}> = [
  { url: '/models/respiratory/upper.glb', region: 'upper' },
  { url: '/models/respiratory/lower.glb', region: 'lower' },
  { url: '/models/respiratory/lungs.glb', region: 'lungs' },
];

// ─── MAIN COMPONENT ─────────────────────────────────────────────────

export default function RespiratorySystem() {
  const respiratoryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'respiratory')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleRespiratoryRegions);
  const selectedId = useAnatomyStore((s) => s.selectedRespiratoryId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedRespiratoryId);
  const hoveredId = useAnatomyStore((s) => s.hoveredRespiratoryId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredRespiratoryId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const breathingEnabled = useAnatomyStore((s) => s.breathingEnabled);
  const hiddenIds = useAnatomyStore((s) => s.hiddenRespiratoryIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedRespiratoryId);

  const handleSelect = useCallback(
    (id: string) => {
      // Toggle: clicking the already-selected part clears the selection.
      if (selectedId === id) {
        setSelectedId(null);
        return;
      }
      setSelectedId(id);
    },
    [selectedId, setSelectedId],
  );

  const handleHoverStart = useCallback(
    (id: string) => setHoveredId(id),
    [setHoveredId],
  );
  const handleHoverEnd = useCallback(
    () => setHoveredId(null),
    [setHoveredId],
  );

  // Suppress lint warning: getRespiratoryById is re-exported here so the
  // info panel and tooltip components can import a stable runtime helper
  // from a single module. Keeping the import inside this file prevents
  // tree-shaking from dropping respiratoryMetadata when the panel isn't
  // rendered yet.
  void getRespiratoryById;

  if (!respiratoryEnabled) return null;

  return (
    <group name="respiratory-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map(
        (s) => (
          <RegionalRespiratoryRenderer
            key={s.url}
            url={s.url}
            region={s.region}
            selectedId={selectedId}
            hoveredId={hoveredId}
            xrayMode={xrayMode}
            breathingEnabled={breathingEnabled}
            hiddenIds={hiddenIds}
            isolatedId={isolatedId}
            onSelect={handleSelect}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
          />
        ),
      )}
    </group>
  );
}
