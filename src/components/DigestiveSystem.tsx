'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { bodyMotion } from '@/lib/bodyMotion';
import { DIGESTIVE_COLORS, getDigestiveById } from '@/data/digestiveMetadata';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Digestive System (Phase 5)
 *
 * Renders the alimentary canal and accessory hepatobiliary / pancreatic
 * organs by loading three regional GLBs:
 *   /models/digestive/alimentary.glb     — mouth, palate, tongue, salivary
 *                                          glands, esophagus, stomach,
 *                                          small intestine, large intestine,
 *                                          rectum, anal canal.
 *   /models/digestive/hepatobiliary.glb  — liver (lobes), gallbladder,
 *                                          common hepatic / cystic /
 *                                          common bile ducts.
 *   /models/digestive/pancreas.glb       — pancreas (head/body/tail) +
 *                                          main pancreatic duct.
 *
 * Source: Z-Anatomy `VisceralSystem100.fbx` (PC-Version branch,
 * CC BY-SA 4.0). Z-Anatomy bundles the digestive tract inside the same
 * visceral catalogue used for the respiratory tree — there is no
 * standalone Digestive FBX. The preprocessor (`tools/preprocess-
 * digestive.mjs`) extracts only the digestive groups and drops the
 * respiratory / urinary / genital systems on the floor. Same metre-scale
 * Y-up frame as the existing GLBs, so we apply the same `AT_SCALE` /
 * `AT_ROTATION` / `AT_POSITION` transforms and the abdominal contents
 * drop naturally inside the rib cage and pelvis — puzzle-fit with the
 * skeletal and muscular systems.
 *
 * Group-name convention used in the preprocessed GLBs (set by the
 * preprocessor's per-organ rename step):
 *   "Mouth - alimentary" / "Tongue - alimentary" / "Stomach - alimentary"
 *   "Small intestine - alimentary" / "Large intestine - alimentary"
 *   "Liver - hepatobiliary" / "Gallbladder - hepatobiliary"
 *   "Pancreas - pancreas"
 * The dash-suffix word identifies the region; the prefix carries the
 * organ subgroup, which we use to refine the render kind.
 */

// ─── MATERIALS ──────────────────────────────────────────────────────
//
// Twelve render kinds × {base, hover, selected, xray, xrayHover,
// xraySelected}. Cached at module scope so material swaps cost a
// reference change, not a GPU upload. Same shape as Respiratory- and
// CirculatorySystem so the visual language stays consistent.

type DigestiveKind =
  | 'oral'             // lips, cheeks, palate mucosa
  | 'tongue'           // muscular tongue body
  | 'salivary'         // parotid / submandibular / sublingual glands
  | 'tooth'            // dental enamel — pulled from skeletal source
  | 'pharynx'          // oropharynx + laryngopharynx (shared w/ respiratory)
  | 'esophagus'        // muscular tube
  | 'stomach'          // gastric reservoir
  | 'small_intestine'  // duodenum + jejunum + ileum
  | 'large_intestine'  // cecum + colon segments
  | 'rectum'           // rectum + anal canal
  | 'liver'            // hepatic parenchyma (lobes)
  | 'gallbladder'      // bile-storage sac
  | 'duct'             // bile / pancreatic ducts
  | 'pancreas';        // pancreas parenchyma

function makeBase(
  color: string,
  opts: { wet?: number; subsurface?: string; metal?: number; side?: THREE.Side } = {},
): THREE.MeshPhysicalMaterial {
  const wet = opts.wet ?? 0.4;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.55,
    metalness: opts.metal ?? 0.04,
    clearcoat: 0.3 + wet * 0.5,            // 0.3–0.8
    clearcoatRoughness: 0.4 - wet * 0.25,  // 0.4→0.15
    side: opts.side ?? THREE.FrontSide,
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

function makeHover(
  color: string,
  emissive: string,
  side: THREE.Side = THREE.FrontSide,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.4,
    side,
    envMapIntensity: 0.65,
  });
}

function makeSelected(
  color: string,
  emissive: string,
  side: THREE.Side = THREE.FrontSide,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.6,
    side,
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

const MATERIALS: Record<DigestiveKind, MaterialSet> = {
  oral: {
    // Oral mucosa: warm pink, slightly wet (saliva film).
    base: makeBase(DIGESTIVE_COLORS.oral, { wet: 0.6, subsurface: '#5a1818' }),
    hover: makeHover('#ffc0c0', '#7a2424'),
    selected: makeSelected('#ffd5b8', '#a02020'),
    xray: makeXray('#f0c8c8'),
    xrayHover: makeXrayHover('#ffc0c0', '#a02020'),
    xraySelected: makeXraySelected('#ffd5b8', '#c0392b'),
  },
  tongue: {
    // Tongue: muscular, slightly drier than the mucosal lining around
    // it so the muscular hydrostat reads as a distinct mass.
    base: makeBase(DIGESTIVE_COLORS.tongue, { wet: 0.4, subsurface: '#400808' }),
    hover: makeHover('#e09494', '#601818'),
    selected: makeSelected('#ffa494', '#852020'),
    xray: makeXray('#cf9494'),
    xrayHover: makeXrayHover('#e09494', '#852020'),
    xraySelected: makeXraySelected('#ffa494', '#a83030'),
  },
  salivary: {
    // Salivary glands: pale tan parenchyma, soft sheen — they read as
    // small lobulated masses tucked beside the mandible.
    base: makeBase(DIGESTIVE_COLORS.salivary, { wet: 0.3 }),
    hover: makeHover('#f0d9c0', '#806040'),
    selected: makeSelected('#fae6cc', '#a07840'),
    xray: makeXray('#e6cdb6', 0.3),
    xrayHover: makeXrayHover('#f0d9c0', '#a07840'),
    xraySelected: makeXraySelected('#fae6cc', '#c0883a'),
  },
  tooth: {
    // Tooth enamel: cream-white, glossy. Highest clearcoat to read as a
    // hard mineralised surface.
    base: makeBase(DIGESTIVE_COLORS.tooth, { wet: 0.1, metal: 0.02 }),
    hover: makeHover('#ffffe6', '#d4c8a0'),
    selected: makeSelected('#fff5d0', '#b89870'),
    xray: makeXray('#f5f0d8', 0.4),
    xrayHover: makeXrayHover('#ffffe6', '#b89870'),
    xraySelected: makeXraySelected('#fff5d0', '#d4a060'),
  },
  pharynx: {
    // Pharynx (oropharynx + laryngopharynx): shared with the respiratory
    // system. Z-Anatomy ships this as a hollow shell, so render
    // DoubleSide for the same reason as the stomach. Hue is mucosal
    // pink — slightly redder than the oral cavity to read as the
    // continuous mucosal sleeve from soft palate down to the cardia.
    base: makeBase(DIGESTIVE_COLORS.pharynx, {
      wet: 0.55,
      subsurface: '#4a1818',
      side: THREE.DoubleSide,
    }),
    hover: makeHover('#f0a8a8', '#7a2424', THREE.DoubleSide),
    selected: makeSelected('#ffc0a8', '#902828', THREE.DoubleSide),
    xray: makeXray('#e0a0a0', 0.32),
    xrayHover: makeXrayHover('#f0a8a8', '#902828'),
    xraySelected: makeXraySelected('#ffc0a8', '#b03838'),
  },
  esophagus: {
    // Esophagus: similar tubal mucosa, slightly cooler than the stomach
    // so the foregut reads as a separate tube.
    base: makeBase(DIGESTIVE_COLORS.esophagus, { wet: 0.5, subsurface: '#4a1414' }),
    hover: makeHover('#ffb0b0', '#6a1818'),
    selected: makeSelected('#ffc8a8', '#902020'),
    xray: makeXray('#e8b8b8'),
    xrayHover: makeXrayHover('#ffb0b0', '#902020'),
    xraySelected: makeXraySelected('#ffc8a8', '#b03030'),
  },
  stomach: {
    // Stomach: muscular reservoir — slightly redder than the small bowel
    // so the J-curve under the diaphragm reads at a glance. Z-Anatomy
    // ships the gastric wall as a hollow single-sided shell, so we render
    // it DoubleSide — otherwise the user can see straight through the
    // anterior wall into the (invisible back-face) lumen.
    base: makeBase(DIGESTIVE_COLORS.stomach, {
      wet: 0.45,
      subsurface: '#3a1010',
      side: THREE.DoubleSide,
    }),
    hover: makeHover('#e09090', '#601818', THREE.DoubleSide),
    selected: makeSelected('#ffa890', '#852020', THREE.DoubleSide),
    xray: makeXray('#d4a0a0'),
    xrayHover: makeXrayHover('#e09090', '#852020'),
    xraySelected: makeXraySelected('#ffa890', '#a83030'),
  },
  small_intestine: {
    // Small intestine: warm peach. The convoluted loops fill the
    // central abdomen; this base picks up the pink-orange of perfused
    // gut wall in a fresh anatomical specimen. DoubleSide for the same
    // hollow-shell reason as the stomach.
    base: makeBase(DIGESTIVE_COLORS.small_intestine, {
      wet: 0.5,
      subsurface: '#4a1810',
      side: THREE.DoubleSide,
    }),
    hover: makeHover('#f0b298', '#7a2818', THREE.DoubleSide),
    selected: makeSelected('#ffc8a8', '#a03828', THREE.DoubleSide),
    xray: makeXray('#e0b09a', 0.32),
    xrayHover: makeXrayHover('#f0b298', '#a03828'),
    xraySelected: makeXraySelected('#ffc8a8', '#c04830'),
  },
  large_intestine: {
    // Large intestine: muted brown-orange. Slightly cooler than the
    // small bowel so cecum / colon reads as the framing structure
    // rather than the central loops. DoubleSide for the same
    // hollow-shell reason as the stomach.
    base: makeBase(DIGESTIVE_COLORS.large_intestine, {
      wet: 0.4,
      subsurface: '#3a1810',
      side: THREE.DoubleSide,
    }),
    hover: makeHover('#dca890', '#6a2818', THREE.DoubleSide),
    selected: makeSelected('#f5c0a0', '#85382a', THREE.DoubleSide),
    xray: makeXray('#cda690', 0.32),
    xrayHover: makeXrayHover('#dca890', '#85382a'),
    xraySelected: makeXraySelected('#f5c0a0', '#a8483a'),
  },
  rectum: {
    // Rectum / anal canal: returns toward mucosal pink — terminal
    // bowel reads as the wet mucosal sleeve again.
    base: makeBase(DIGESTIVE_COLORS.rectum, { wet: 0.5, subsurface: '#4a1414' }),
    hover: makeHover('#d68888', '#602020'),
    selected: makeSelected('#f0a088', '#852828'),
    xray: makeXray('#c89090'),
    xrayHover: makeXrayHover('#d68888', '#852828'),
    xraySelected: makeXraySelected('#f0a088', '#a83838'),
  },
  liver: {
    // Liver: deep maroon parenchyma. The largest solid organ —
    // sub-surface emissive lifts the otherwise dark mass off the
    // background under flat lighting.
    base: makeBase(DIGESTIVE_COLORS.liver, { wet: 0.35, subsurface: '#2a0606' }),
    hover: makeHover('#a04040', '#601010'),
    selected: makeSelected('#c05848', '#852020'),
    xray: makeXray('#8a3838', 0.34),
    xrayHover: makeXrayHover('#a04040', '#852020'),
    xraySelected: makeXraySelected('#c05848', '#a83030'),
  },
  gallbladder: {
    // Gallbladder: bile-tinted teal-green, with a glistening serosa.
    // High wet so the storage sac reads as a fluid-filled bladder
    // rather than a parenchymal lump.
    base: makeBase(DIGESTIVE_COLORS.gallbladder, { wet: 0.7, subsurface: '#1a3a2a' }),
    hover: makeHover('#80c098', '#1a4a30'),
    selected: makeSelected('#a0d8b0', '#2a6040'),
    xray: makeXray('#80b890', 0.3),
    xrayHover: makeXrayHover('#80c098', '#2a6040'),
    xraySelected: makeXraySelected('#a0d8b0', '#3a8050'),
  },
  duct: {
    // Bile + pancreatic ducts: yellow-olive, slightly metallic — they
    // read as glistening tubular glands, distinct from the surrounding
    // serous tissue.
    base: makeBase(DIGESTIVE_COLORS.duct, { wet: 0.5, metal: 0.06 }),
    hover: makeHover('#a0a858', '#404010'),
    selected: makeSelected('#c0c870', '#606020'),
    xray: makeXray('#9aa860', 0.4),
    xrayHover: makeXrayHover('#a0a858', '#606020'),
    xraySelected: makeXraySelected('#c0c870', '#808030'),
  },
  pancreas: {
    // Pancreas: pale buttery yellow lobulated parenchyma — its true
    // anatomical colour comes from fat infiltration around the acini,
    // giving the gland its characteristic cream-yellow hue (distinct
    // from the redder stomach and maroon liver around it).
    base: makeBase(DIGESTIVE_COLORS.pancreas, { wet: 0.35, subsurface: '#5a4818' }),
    hover: makeHover('#f5e2a0', '#8a7028'),
    selected: makeSelected('#fff0b8', '#b08838'),
    xray: makeXray('#ecdca0', 0.32),
    xrayHover: makeXrayHover('#f5e2a0', '#b08838'),
    xraySelected: makeXraySelected('#fff0b8', '#c89c40'),
  },
};

function resolveMaterial(
  kind: DigestiveKind,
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
// Walk the parent chain and find the nearest ancestor whose name ends
// with `- alimentary` / `- hepatobiliary` / `- pancreas`. The dash
// prefix identifies the organ subgroup (Mouth / Tongue / Stomach /
// Liver / Pancreas / …), which we map to one of the twelve render
// kinds.

const DASH_RE = /^(.+?)\s*-\s*(alimentary|hepatobiliary|pancreas)\s*$/i;

function getNodeName(node: THREE.Object3D): string {
  const original = node.userData?.name;
  if (typeof original === 'string' && original.length > 0) return original;
  return node.name ?? '';
}

// Refine kind by leaf-mesh keywords. Catches cases where the dash-
// suffix subgroup is too coarse — e.g. a duct mesh sitting under the
// "Liver" subgroup should render as `duct`, not `liver`.
function refineKindFromLeafName(rawName: string, fallback: DigestiveKind): DigestiveKind {
  const n = rawName.toLowerCase();
  if (/(tooth|teeth|enamel|incisor|canine|molar|premolar)/.test(n)) return 'tooth';
  if (/tongue|lingual papilla/.test(n)) return 'tongue';
  if (/parotid|submandibular|sublingual|salivary/.test(n)) return 'salivary';
  if (/(palate|lip|cheek|vestibule|oral|mouth|gingiva)/.test(n)) return 'oral';
  if (/(esophagus|oesophagus)/.test(n)) return 'esophagus';
  if (/(stomach|gastric|fundus|pylor|antrum|cardia)/.test(n)) return 'stomach';
  if (/(duoden|jejun|ileum)/.test(n)) return 'small_intestine';
  if (/(cecum|caecum|colon|appendix|sigmoid|haustr|tenia|taenia)/.test(n)) return 'large_intestine';
  if (/(rectum|anal|anus)/.test(n)) return 'rectum';
  if (/(gallbladder|gall bladder|cholecyst)/.test(n)) return 'gallbladder';
  if (/(bile duct|cystic duct|hepatic duct|pancreatic duct|ampulla|biliary)/.test(n)) return 'duct';
  if (/(liver|hepat|caudate|quadrate|porta hepatis)/.test(n)) return 'liver';
  if (/pancreas|pancreatic|uncinate/.test(n)) return 'pancreas';
  return fallback;
}

function classifyDigestiveKind(mesh: THREE.Object3D): DigestiveKind | null {
  let node: THREE.Object3D | null = mesh.parent;
  let region: 'alimentary' | 'hepatobiliary' | 'pancreas' | null = null;
  let subgroup = '';
  while (node) {
    const m = getNodeName(node).match(DASH_RE);
    if (m) {
      subgroup = m[1].trim().toLowerCase();
      const r = m[2].toLowerCase();
      region =
        r === 'alimentary' ? 'alimentary' :
        r === 'hepatobiliary' ? 'hepatobiliary' :
        'pancreas';
      break;
    }
    node = node.parent;
  }
  if (!region) return null;

  // Region + subgroup → default kind.
  let fallback: DigestiveKind;
  if (region === 'hepatobiliary') {
    if (/gall ?bladder|cholecyst/.test(subgroup)) fallback = 'gallbladder';
    else if (/duct|biliary/.test(subgroup)) fallback = 'duct';
    else fallback = 'liver';
  } else if (region === 'pancreas') {
    fallback = /duct/.test(subgroup) ? 'duct' : 'pancreas';
  } else {
    // alimentary
    if (/mouth|palate|lip|cheek|oral/.test(subgroup)) fallback = 'oral';
    else if (/tongue/.test(subgroup)) fallback = 'tongue';
    else if (/parotid|submandibular|sublingual|salivary/.test(subgroup)) fallback = 'salivary';
    else if (/tooth|teeth/.test(subgroup)) fallback = 'tooth';
    else if (/pharynx|oropharynx|laryngopharynx|fauces/.test(subgroup)) fallback = 'pharynx';
    else if (/esophagus|oesophagus/.test(subgroup)) fallback = 'esophagus';
    else if (/stomach/.test(subgroup)) fallback = 'stomach';
    else if (/small intestine|duodenum|jejunum|ileum/.test(subgroup)) fallback = 'small_intestine';
    else if (/large intestine|colon|cecum|caecum|appendix/.test(subgroup)) fallback = 'large_intestine';
    else if (/rectum|anal/.test(subgroup)) fallback = 'rectum';
    else fallback = 'oral'; // safe default for the alimentary region
  }

  // Final refinement by leaf-name keywords.
  return refineKindFromLeafName(getNodeName(mesh), fallback);
}

// Slug conversion — mirrors MuscularSystem.tsx's slugifyName so the ids
// in `digestiveMetadata.ts` line up with what the runtime produces from
// raw mesh names.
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

// ─── REGIONAL DIGESTIVE RENDERER ────────────────────────────────────

interface RegionalDigestiveRendererProps {
  url: string;
  region: 'alimentary' | 'hepatobiliary' | 'pancreas';
  selectedId: string | null;
  hoveredId: string | null;
  xrayMode: boolean;
  /** When true and `region === 'alimentary'`, runs a slow peristaltic wave. */
  peristalsisEnabled: boolean;
  /** Mesh slugs the user has hidden via the InfoPanel eye-toggle. */
  hiddenIds: ReadonlyArray<string>;
  /**
   * If non-null, only the mesh whose slug equals this id stays visible
   * — everything else (including in other regions) is hidden.
   */
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: () => void;
}

function RegionalDigestiveRenderer({
  url,
  region,
  selectedId,
  hoveredId,
  xrayMode,
  peristalsisEnabled,
  hiddenIds,
  isolatedId,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: RegionalDigestiveRendererProps) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGltf(null);
    setLoadError(null);

    const tryLoad = async () => {
      // HEAD probe first. When the preprocessor hasn't been run yet the
      // GLB 404s — we short-circuit cleanly with one info-level message
      // instead of letting GLTFLoader spew console errors.
      try {
        const head = await fetch(url, { method: 'HEAD' });
        if (cancelled) return;
        if (!head.ok) {
          if (typeof window !== 'undefined') {
            // eslint-disable-next-line no-console
            console.info(
              `[DigestiveSystem:${region}] ${url} not built yet — run \`node tools/preprocess-digestive.mjs\` (after FBX2glTF on Z-Anatomy VisceralSystem100.fbx) to generate it.`,
            );
          }
          setLoadError('asset-missing');
          return;
        }
      } catch {
        // Network / CORS / offline — fall through and let the loader
        // surface the real error.
      }

      const loader = createGltfLoader();
      if (typeof window !== 'undefined') {
        // eslint-disable-next-line no-console
        console.warn(`[DigestiveSystem:${region}] loading ${url} …`);
      }
      loader.load(
        url,
        (result) => {
          if (cancelled) return;
          if (typeof window !== 'undefined') {
            // eslint-disable-next-line no-console
            console.warn(
              `[DigestiveSystem:${region}] loaded — ${result.scene.children.length} top-level groups`,
            );
          }
          setGltf(result);
        },
        undefined,
        (err) => {
          if (cancelled) return;
          // eslint-disable-next-line no-console
          console.error(`[DigestiveSystem:${region}] failed to load ${url}:`, err);
          setLoadError(String(err));
        },
      );
    };

    void tryLoad();
    return () => { cancelled = true; };
  }, [url, region]);

  // Classify + tag every mesh. We clone first because GLTFLoader caches
  // the parsed scene and reusing it across mounts (e.g. toggling region
  // visibility) would cross-contaminate userData / materials.
  const { processedScene, partMeshes, kindByMesh } = useMemo(() => {
    if (!gltf) {
      return {
        processedScene: null as THREE.Object3D | null,
        partMeshes: new Map<string, THREE.Mesh>(),
        kindByMesh: new Map<THREE.Mesh, DigestiveKind>(),
      };
    }
    const cloned = gltf.scene.clone(true);
    const partMeshes = new Map<string, THREE.Mesh>();
    const kindByMesh = new Map<THREE.Mesh, DigestiveKind>();
    let unclassified = 0;

    cloned.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const kind = classifyDigestiveKind(child);
      if (!kind) {
        child.visible = false;
        unclassified++;
        return;
      }
      const raw = getNodeName(child);
      const id = slugifyName(raw);
      child.userData.digestiveId = id;
      child.userData.digestiveKind = kind;
      child.material = MATERIALS[kind].base;
      child.castShadow = true;
      child.receiveShadow = true;
      child.visible = true;
      // ── PER-ORGAN GEOMETRIC NUDGES ──
      // Source-frame measurements (visceral.glb, metres) confirm the
      // oesophagus already overlaps both the laryngopharynx (2 cm of
      // overlap at top) and the stomach cardia (3.5 cm of overlap at
      // bottom) — so no per-organ shift is needed once we render
      // Pharynx.g. Earlier renders added a -0.025 Y / -0.010 Z nudge to
      // bury the open ring inside the stomach; that double-shifted the
      // tube and created a visible gap between mouth and esophagus.
      // Removed: the natural mouth → pharynx → oesophagus → stomach
      // chain reads cleanly without any artificial offset.
      // First-wins ID resolution — the dash-suffix renamer in the
      // preprocessor partitions by region, so collisions are rare.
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
        `[DigestiveSystem:${region}] classified ${url.split('/').pop()} — ` +
          `${partMeshes.size} parts, ${unclassified} unclassified · ` +
          `bbox x[${min.x.toFixed(2)}..${max.x.toFixed(2)}] ` +
          `y[${min.y.toFixed(2)}..${max.y.toFixed(2)}] ` +
          `z[${min.z.toFixed(2)}..${max.z.toFixed(2)}]`,
      );
    }

    return { processedScene: cloned, partMeshes, kindByMesh };
  }, [gltf, region, url]);

  // Material swap when selection / hover / xray changes. Same pass
  // drives per-mesh visibility so we never traverse twice.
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

  // Selected-mesh pulse — subtle scale wobble.
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current =
      selectedId ? (partMeshes.get(selectedId) ?? null) : null;
  }, [partMeshes, selectedId]);

  // Peristalsis group ref — only the alimentary region pulses. The
  // intestinal wave is a slow, gentle breathing-style scale change
  // (≤ 0.8 % amplitude) that suggests luminal motility without
  // distorting the gut loops or punching them through the abdominal
  // wall. Frequency is ~6 cycles per minute — a typical resting MMC
  // (migrating motor complex) cadence.
  const peristalsisGroupRef = useRef<THREE.Group | null>(null);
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
    if (peristalsisGroupRef.current && region === 'alimentary' && peristalsisEnabled) {
      // 6 cycles per minute = 0.1 Hz, period 10 s. Gentle ramp using
      // pure sine — the alimentary canal has no I:E ratio to mimic, so
      // a symmetric wave works well. Peak amplitude 0.8 % keeps loops
      // safely inside the abdominal cavity.
      const t = Date.now() * 0.001;
      const wave = Math.sin(t * Math.PI * 0.2) * 0.008;
      peristalsisGroupRef.current.scale.setScalar(1 + wave * bodyMotion());
    } else if (
      peristalsisGroupRef.current && peristalsisGroupRef.current.scale.x !== 1
    ) {
      peristalsisGroupRef.current.scale.setScalar(1);
    }
  });

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.digestiveId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      onSelect(id);
    },
    [onSelect],
  );

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.digestiveId as string | undefined;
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
    <group name={`digestive-region-${region}`}>
      <group
        scale={AT_SCALE}
        rotation={AT_ROTATION}
        position={AT_POSITION}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* Peristalsis group — only the alimentary region's wrapper
            actually animates (see useFrame above); for hepatobiliary /
            pancreas this group stays at unit scale and adds no
            overhead. Keeping it in the tree for all regions means the
            JSX stays uniform. */}
        <group ref={peristalsisGroupRef}>
          <primitive object={processedScene} />
        </group>
      </group>
    </group>
  );
}

// ─── REGIONAL SOURCES ───────────────────────────────────────────────

const REGIONAL_SOURCES: Array<{
  url: string;
  region: 'alimentary' | 'hepatobiliary' | 'pancreas';
}> = [
  { url: '/models/digestive/alimentary.glb', region: 'alimentary' },
  // dental.glb is sourced from SkeletalSystem100 (Z-Anatomy bundles
  // teeth with the bones, not the visceral FBX) but its subgroups use
  // the `- alimentary` classifier suffix so the runtime classifier
  // maps them to kind `tooth` and the user sees them as part of the
  // alimentary canal — see tools/preprocess-dental.mjs.
  { url: '/models/digestive/dental.glb', region: 'alimentary' },
  { url: '/models/digestive/hepatobiliary.glb', region: 'hepatobiliary' },
  { url: '/models/digestive/pancreas.glb', region: 'pancreas' },
];

// ─── MAIN COMPONENT ─────────────────────────────────────────────────

export default function DigestiveSystem() {
  const digestiveEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'digestive')?.enabled ?? false,
  );
  const visibleRegions = useAnatomyStore((s) => s.visibleDigestiveRegions);
  const selectedId = useAnatomyStore((s) => s.selectedDigestiveId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedDigestiveId);
  const hoveredId = useAnatomyStore((s) => s.hoveredDigestiveId);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredDigestiveId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const peristalsisEnabled = useAnatomyStore((s) => s.peristalsisEnabled);
  const hiddenIds = useAnatomyStore((s) => s.hiddenDigestiveIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedDigestiveId);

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

  // Suppress lint warning: getDigestiveById is re-exported here so the
  // info panel and tooltip components import a stable runtime helper
  // from a single module. Keeping the import inside this file prevents
  // tree-shaking from dropping digestiveMetadata when the panel isn't
  // rendered yet.
  void getDigestiveById;

  if (!digestiveEnabled) return null;

  return (
    <group name="digestive-system">
      {REGIONAL_SOURCES.filter((s) => visibleRegions.includes(s.region)).map(
        (s) => (
          <RegionalDigestiveRenderer
            key={s.url}
            url={s.url}
            region={s.region}
            selectedId={selectedId}
            hoveredId={hoveredId}
            xrayMode={xrayMode}
            peristalsisEnabled={peristalsisEnabled}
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
