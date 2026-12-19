'use client';

import { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  NEURON_COLORS,
  getNeuronById,
  type NeuronKind,
} from '@/data/neuronMetadata';
import { getDracoLoader } from './dracoLoader';

/**
 * ANATOMICA — Neuron + Synapse Inset (Phase 16, second histology block)
 *
 * Mixed pattern: PROCEDURAL neuron with optional GLB overlay, plus a
 * second procedural callout that magnifies the synaptic cleft.
 *
 *  ─── NEURON BLOCK ─────────────────────────────────────────────────────
 *
 *      ┌── dendrites ──┐
 *      │  (5 branches)  │
 *      ├── soma + nucleus
 *      │
 *      ├── axon hillock (cone)
 *      │
 *      ├── axon (cylindrical trunk)
 *      │     ├── myelin segments + nodes of Ranvier
 *      │     └── ...
 *      │
 *      └── axon terminals (boutons)
 *           └── one bouton sends a "callout line" to the SYNAPSE block.
 *
 *  ─── SYNAPSE BLOCK (callout) ──────────────────────────────────────────
 *
 *      ┌─ Presynaptic terminal (magnified bouton)
 *      │   └─ Synaptic vesicles (yellow spheres in a cluster)
 *      │
 *      ┌─ Synaptic cleft (translucent disc gap)
 *      │   └─ Floating neurotransmitter dots drifting across
 *      │
 *      └─ Postsynaptic membrane (target cell patch)
 *           └─ Postsynaptic receptors (magenta dots)
 *
 *  ─── ANIMATION ────────────────────────────────────────────────────────
 *
 * `actionPotentialEnabled` (default ON) runs a 1 Hz emission of a bright
 * pulse from the axon hillock that travels along the axon (jumping at
 * each node of Ranvier for visible saltatory conduction), reaches the
 * axon terminal, triggers a vesicle-cluster expansion in the synapse
 * block, and finally lights up the postsynaptic receptors. Toggling it
 * off freezes every part in its rest state so screenshots are clean.
 */

// ─── PLACEMENT ───────────────────────────────────────────────────────

// World-space origin of the neuron block (to the right of the body but
// further out than the nephron block so they don't overlap when both
// are open).
const NEURON_ORIGIN_X = 95;
const NEURON_ORIGIN_Y = 30;
const NEURON_ORIGIN_Z = 0;

// World-space origin of the synapse callout (further right of the
// neuron — keeps the two blocks visually separable).
const SYNAPSE_ORIGIN_X = 140;
const SYNAPSE_ORIGIN_Y = 30;
const SYNAPSE_ORIGIN_Z = 0;

// Block-internal layout — everything below is in "neuron-local" units;
// the outer group transform places the block in world space and the
// magnification scale tweens 0→1.
const NEURON_HEIGHT = 36;
const SOMA_RADIUS   = 3.6;
const DENDRITE_LEN  = 11;
const AXON_LENGTH   = 26;
const AXON_RADIUS   = 0.6;
const MYELIN_COUNT  = 6;
const MYELIN_RADIUS = 1.2;

// Synapse block geometry (local).
const SYN_PRE_RADIUS  = 3.0;
const SYN_CLEFT_GAP   = 1.6;
const SYN_POST_HEIGHT = 1.2;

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

function makeBase(color: string, opts: { transparent?: boolean; opacity?: number } = {}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.45,
    metalness: 0.03,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: THREE.FrontSide,
    envMapIntensity: 0.5,
    sheen: 0.15,
  });
}
function makeHover(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), roughness: 0.35, metalness: 0.04,
    clearcoat: 0.45, clearcoatRoughness: 0.2,
    emissive: new THREE.Color(emissive), emissiveIntensity: 0.4,
    side: THREE.FrontSide, envMapIntensity: 0.55,
  });
}
function makeSelected(color: string, emissive: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), roughness: 0.28, metalness: 0.05,
    clearcoat: 0.55, clearcoatRoughness: 0.15,
    emissive: new THREE.Color(emissive), emissiveIntensity: 0.65,
    side: THREE.FrontSide, envMapIntensity: 0.68,
  });
}
function makeXray(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    transparent: true, opacity: 0.4, roughness: 0.22, metalness: 0,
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

const MATERIALS: Record<NeuronKind, MaterialSet> = {} as Record<NeuronKind, MaterialSet>;
(Object.keys(NEURON_COLORS) as NeuronKind[]).forEach((kind) => {
  const base = NEURON_COLORS[kind];
  const h1 = lighten(base, 0.25);
  const h2 = lighten(base, 0.45);
  // Synaptic cleft is intentionally translucent at rest so the gap reads
  // as "empty space" between the two membranes.
  const isTranslucent = kind === 'synaptic_cleft';
  MATERIALS[kind] = {
    base:         makeBase(base, isTranslucent ? { transparent: true, opacity: 0.35 } : {}),
    hover:        makeHover(h1, h1),
    selected:     makeSelected(h2, h2),
    xray:         makeXray(lighten(base, 0.3)),
    xrayHover:    makeXrayHover(lighten(base, 0.35), h1),
    xraySelected: makeXraySelected(lighten(base, 0.4), h2),
  };
});

function resolveMaterial(
  kind: NeuronKind,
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

// ─── PROCEDURAL NEURON ──────────────────────────────────────────────
//
// Built once via useMemo. Each part is a Three.js mesh whose
// `userData.neuronId` carries the slug from neuronMetadata.

interface BuiltPart {
  id: string;
  kind: NeuronKind;
  mesh: THREE.Mesh;
}

function buildNeuron(): BuiltPart[] {
  const parts: BuiltPart[] = [];

  // Soma — sphere centred at local origin.
  const somaGeo = new THREE.SphereGeometry(SOMA_RADIUS, 32, 24);
  const soma = new THREE.Mesh(somaGeo);
  soma.userData.neuronId = 'soma';
  soma.userData.neuronKind = 'soma';
  parts.push({ id: 'soma', kind: 'soma', mesh: soma });

  // Nucleus — small sphere inside the soma.
  const nucGeo = new THREE.SphereGeometry(SOMA_RADIUS * 0.45, 24, 18);
  const nucleus = new THREE.Mesh(nucGeo);
  nucleus.position.set(0, 0, 0);
  nucleus.userData.neuronId = 'nucleus';
  nucleus.userData.neuronKind = 'nucleus';
  parts.push({ id: 'nucleus', kind: 'nucleus', mesh: nucleus });

  // Dendrites — five tapered cylinders fanning upward from the soma.
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i - 2) * 0.45;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const len = DENDRITE_LEN * (0.85 + 0.15 * Math.sin(i * 1.3));
    // Tapered cylinder (cone with radial top).
    const geo = new THREE.CylinderGeometry(0.15, 0.7, len, 16, 1);
    const m = new THREE.Mesh(geo);
    // Cylinder is +Y by default. Rotate to align with (dx, dy) direction.
    const dir = new THREE.Vector3(dx, dy, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    m.quaternion.copy(quat);
    m.position.set(dx * (SOMA_RADIUS + len / 2), dy * (SOMA_RADIUS + len / 2), 0);
    m.userData.neuronId = `dendrite_${i + 1}`;
    m.userData.neuronKind = 'dendrite';
    parts.push({ id: `dendrite_${i + 1}`, kind: 'dendrite', mesh: m });
  }

  // Axon hillock — cone tapering down from soma to axon.
  const hillockGeo = new THREE.ConeGeometry(SOMA_RADIUS * 0.65, 2.2, 24);
  const hillock = new THREE.Mesh(hillockGeo);
  // Cone tip is +Y; we want it pointing down (away from dendrites).
  hillock.rotation.x = Math.PI;
  hillock.position.set(0, -(SOMA_RADIUS + 0.5), 0);
  hillock.userData.neuronId = 'axon_hillock';
  hillock.userData.neuronKind = 'axon_hillock';
  parts.push({ id: 'axon_hillock', kind: 'axon_hillock', mesh: hillock });

  // Axon trunk — long thin cylinder. We segment it visually with myelin
  // sheaths + nodes of Ranvier as separate meshes ON TOP of the trunk so
  // each is independently clickable.
  const axonStartY = -(SOMA_RADIUS + 1.6);
  const axonEndY   = axonStartY - AXON_LENGTH;
  const axonMidY   = (axonStartY + axonEndY) / 2;
  const axonGeo = new THREE.CylinderGeometry(AXON_RADIUS, AXON_RADIUS, AXON_LENGTH, 16, 1);
  const axon = new THREE.Mesh(axonGeo);
  axon.position.set(0, axonMidY, 0);
  axon.userData.neuronId = 'axon';
  axon.userData.neuronKind = 'axon';
  parts.push({ id: 'axon', kind: 'axon', mesh: axon });

  // Myelin segments + nodes of Ranvier — alternate along the axon.
  const segmentSpan = AXON_LENGTH / MYELIN_COUNT;
  for (let i = 0; i < MYELIN_COUNT; i++) {
    const segCentre = axonStartY - segmentSpan * (i + 0.5);
    const segLen = segmentSpan * 0.78;
    // Myelin wrap (thicker ellipsoid-like cylinder).
    const myGeo = new THREE.CylinderGeometry(MYELIN_RADIUS, MYELIN_RADIUS, segLen, 18, 1);
    const my = new THREE.Mesh(myGeo);
    my.position.set(0, segCentre, 0);
    my.userData.neuronId = `myelin_${i + 1}`;
    my.userData.neuronKind = 'myelin';
    parts.push({ id: `myelin_${i + 1}`, kind: 'myelin', mesh: my });
    // Node of Ranvier — thin tag at the bottom of this segment (except
    // after the last segment where the axon terminal sits).
    if (i < MYELIN_COUNT - 1) {
      const nodeY = segCentre - segLen / 2 - segmentSpan * 0.11;
      const nodeGeo = new THREE.CylinderGeometry(AXON_RADIUS * 1.4, AXON_RADIUS * 1.4, segmentSpan * 0.22, 18, 1);
      const node = new THREE.Mesh(nodeGeo);
      node.position.set(0, nodeY, 0);
      node.userData.neuronId = `node_${i + 1}`;
      node.userData.neuronKind = 'node_of_ranvier';
      parts.push({ id: `node_${i + 1}`, kind: 'node_of_ranvier', mesh: node });
    }
  }

  // Axon terminal — fanned bouton cluster at the bottom.
  const termGeo = new THREE.SphereGeometry(1.4, 24, 18);
  const term = new THREE.Mesh(termGeo);
  term.position.set(0, axonEndY - 1.2, 0);
  term.userData.neuronId = 'axon_terminal';
  term.userData.neuronKind = 'axon_terminal';
  parts.push({ id: 'axon_terminal', kind: 'axon_terminal', mesh: term });

  return parts;
}

function buildSynapse(): BuiltPart[] {
  const parts: BuiltPart[] = [];

  // Presynaptic terminal — a half-sphere "cup" pointing down toward the
  // postsynaptic membrane. Hemispheres aren't a primitive in three; use
  // a sphere with thetaLength to clip the bottom half.
  const preGeo = new THREE.SphereGeometry(SYN_PRE_RADIUS, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const pre = new THREE.Mesh(preGeo);
  pre.position.set(0, SYN_CLEFT_GAP / 2 + SYN_PRE_RADIUS * 0.5, 0);
  pre.userData.neuronId = 'presynaptic_terminal';
  pre.userData.neuronKind = 'presynaptic_terminal';
  parts.push({ id: 'presynaptic_terminal', kind: 'presynaptic_terminal', mesh: pre });

  // Synaptic vesicles — a small cluster of spheres inside the terminal.
  for (let i = 0; i < 8; i++) {
    const r = 0.35;
    const angle = (i / 8) * Math.PI * 2;
    const ring = i < 4 ? 0.9 : 1.5;
    const geo = new THREE.SphereGeometry(r, 12, 10);
    const m = new THREE.Mesh(geo);
    m.position.set(
      Math.cos(angle) * ring,
      SYN_CLEFT_GAP / 2 + SYN_PRE_RADIUS * 0.5 + (i % 2) * 0.6,
      Math.sin(angle) * ring,
    );
    m.userData.neuronId = `vesicle_${i + 1}`;
    m.userData.neuronKind = 'synaptic_vesicle';
    parts.push({ id: `vesicle_${i + 1}`, kind: 'synaptic_vesicle', mesh: m });
  }

  // Synaptic cleft — translucent disc spanning the gap.
  const cleftGeo = new THREE.CylinderGeometry(SYN_PRE_RADIUS * 1.05, SYN_PRE_RADIUS * 1.05, SYN_CLEFT_GAP, 32, 1, true);
  const cleft = new THREE.Mesh(cleftGeo);
  cleft.position.set(0, 0, 0);
  cleft.userData.neuronId = 'synaptic_cleft';
  cleft.userData.neuronKind = 'synaptic_cleft';
  parts.push({ id: 'synaptic_cleft', kind: 'synaptic_cleft', mesh: cleft });

  // Postsynaptic membrane — a flat disc below the cleft.
  const postGeo = new THREE.CylinderGeometry(SYN_PRE_RADIUS * 1.2, SYN_PRE_RADIUS * 1.2, SYN_POST_HEIGHT, 32, 1);
  const post = new THREE.Mesh(postGeo);
  post.position.set(0, -SYN_CLEFT_GAP / 2 - SYN_POST_HEIGHT / 2, 0);
  post.userData.neuronId = 'postsynaptic_membrane';
  post.userData.neuronKind = 'postsynaptic_membrane';
  parts.push({ id: 'postsynaptic_membrane', kind: 'postsynaptic_membrane', mesh: post });

  // Postsynaptic receptors — small magenta dots embedded in the membrane,
  // facing up toward the cleft.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const r = SYN_PRE_RADIUS * 0.7;
    const geo = new THREE.CylinderGeometry(0.32, 0.4, 0.55, 14, 1);
    const m = new THREE.Mesh(geo);
    m.position.set(Math.cos(angle) * r, -SYN_CLEFT_GAP / 2 - SYN_POST_HEIGHT / 2 + SYN_POST_HEIGHT / 2 - 0.1, Math.sin(angle) * r);
    m.userData.neuronId = `receptor_${i + 1}`;
    m.userData.neuronKind = 'postsynaptic_receptor';
    parts.push({ id: `receptor_${i + 1}`, kind: 'postsynaptic_receptor', mesh: m });
  }
  return parts;
}

// ─── LOADER ──────────────────────────────────────────────────────────

function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());
  return loader;
}

// ─── COMPONENT ───────────────────────────────────────────────────────

export default function NeuronSynapseInset() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'nervous')?.enabled ?? false,
  );
  const insetVisible = useAnatomyStore((s) => s.neuronInsetVisible ?? false);
  const selectedId = useAnatomyStore((s) => s.selectedNeuronId ?? null);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedNeuronId ?? noop);
  const hoveredId = useAnatomyStore((s) => s.hoveredNeuronId ?? null);
  const setHoveredId = useAnatomyStore((s) => s.setHoveredNeuronId ?? noop);
  const hiddenIds = useAnatomyStore((s) => s.hiddenNeuronIds ?? EMPTY_ARRAY);
  const isolatedId = useAnatomyStore((s) => s.isolatedNeuronId ?? null);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const apEnabled = useAnatomyStore((s) => s.actionPotentialEnabled ?? true);

  // ── Build procedural geometry once ───────────────────────────────
  const neuronParts = useMemo(() => buildNeuron(), []);
  const synapseParts = useMemo(() => buildSynapse(), []);
  const allParts = useMemo(() => [...neuronParts, ...synapseParts], [neuronParts, synapseParts]);
  const meshMap = useMemo(() => {
    const m = new Map<string, THREE.Mesh>();
    for (const p of allParts) m.set(p.id, p.mesh);
    return m;
  }, [allParts]);

  // ── Optional GLB overlay ─────────────────────────────────────────
  const [overlay, setOverlay] = useState<GLTF | null>(null);
  useEffect(() => {
    if (!enabled || !insetVisible || overlay) return;
    let cancelled = false;
    const loader = createGltfLoader();
    loader.load(
      '/models/nervous/neuron.glb',
      (g) => { if (!cancelled) setOverlay(g); },
      undefined,
      () => {
        // Missing GLB is fine — the procedural neuron stands on its own.
        // eslint-disable-next-line no-console
        console.warn('[NeuronSynapseInset] no /models/nervous/neuron.glb overlay — using procedural geometry only.');
      },
    );
    return () => { cancelled = true; };
  }, [enabled, insetVisible, overlay]);

  // Auto-fit overlay GLB to the procedural soma so the two read as one.
  const overlayScene = useMemo(() => {
    if (!overlay) return null;
    const cloned = overlay.scene.clone(true);
    cloned.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(cloned);
    const size = bbox.getSize(new THREE.Vector3());
    const fit = size.y > 1e-6 ? NEURON_HEIGHT / size.y : 1;
    cloned.scale.setScalar(fit);
    const center = bbox.getCenter(new THREE.Vector3()).multiplyScalar(fit);
    cloned.position.sub(center);
    cloned.traverse((c) => {
      if (c instanceof THREE.Mesh) {
        c.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(NEURON_COLORS.soma),
          transparent: true, opacity: 0.18, roughness: 0.5,
          side: THREE.FrontSide, depthWrite: false,
        });
        // The overlay must not steal clicks from procedural geometry.
        c.raycast = () => {};
      }
    });
    return cloned;
  }, [overlay]);

  // ── Visibility & material updates ────────────────────────────────
  useEffect(() => {
    meshMap.forEach((mesh, id) => {
      if (isolatedId !== null) mesh.visible = id === isolatedId;
      else mesh.visible = !hiddenIds.includes(id);
    });
  }, [meshMap, hiddenIds, isolatedId]);

  useEffect(() => {
    for (const { mesh, kind, id } of allParts) {
      mesh.material = resolveMaterial(kind, id === selectedId, id === hoveredId, xrayMode);
    }
  }, [allParts, selectedId, hoveredId, xrayMode]);

  // ── Magnification + AP animation ─────────────────────────────────
  const insetGroupRef = useRef<THREE.Group | null>(null);
  const magScaleRef = useRef(insetVisible ? 1 : 0);
  const magTargetRef = useRef(insetVisible ? 1 : 0);
  // Traveling action-potential pulse. A single emissive sphere moves
  // down the axon — this avoids the shared-per-kind material problem
  // (all 5 nodes share one material instance, so we can't light them
  // independently by mutating material.emissiveIntensity). The sphere
  // snaps toward node Y-positions to read as saltatory conduction.
  const apPulseRef = useRef<THREE.Mesh | null>(null);
  // Axon span (must match buildNeuron's local layout).
  const AXON_START_Y = -(SOMA_RADIUS + 1.6);
  const AXON_END_Y = AXON_START_Y - AXON_LENGTH;
  // Node Y-positions (for saltatory snapping), matching buildNeuron.
  const NODE_YS = useMemo(() => {
    const span = AXON_LENGTH / MYELIN_COUNT;
    const ys: number[] = [];
    for (let i = 0; i < MYELIN_COUNT - 1; i++) {
      const segCentre = AXON_START_Y - span * (i + 0.5);
      ys.push(segCentre - (span * 0.78) / 2 - span * 0.11);
    }
    return ys;
  }, [AXON_START_Y]);
  // Tracks whether we've reset materials after AP was switched off, so
  // the reset runs exactly once rather than every frame.
  const apResetDoneRef = useRef(false);

  useEffect(() => {
    magTargetRef.current = enabled && insetVisible ? 1 : 0;
  }, [enabled, insetVisible]);

  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  useEffect(() => {
    selectedMeshRef.current = selectedId ? (meshMap.get(selectedId) ?? null) : null;
  }, [meshMap, selectedId]);

  useFrame((_, delta) => {
    const group = insetGroupRef.current;
    if (!group) return;
    // Magnification tween.
    const current = magScaleRef.current;
    const target = magTargetRef.current;
    if (current !== target) {
      const dur = target > current ? ENTER_DURATION : EXIT_DURATION;
      const step = Math.min(1, delta / dur);
      const eased = current + (target - current) * (1 - Math.pow(1 - step, 3));
      magScaleRef.current = Math.abs(eased - target) < 1e-3 ? target : eased;
      group.scale.setScalar(magScaleRef.current);
      group.visible = magScaleRef.current > 1e-3;
    }
    if (magScaleRef.current < 0.95) return;

    // ── Action-potential pulse ─────────────────────────────────────
    // One cycle = 1.2 s. Phase 0.0–0.1: hillock fires. 0.1–0.85: pulse
    // travels down the axon, snapping toward node Y-positions for a
    // saltatory feel. 0.85–1.0: terminal flashes. 1.0–1.2: synapse
    // (vesicles fuse → cleft brightens → receptors light up).
    //
    // The traveling pulse is a dedicated emissive sphere (apPulseRef),
    // NOT per-node material mutation — nodes share one material instance
    // so they can't be lit independently. Single-instance kinds
    // (hillock, terminal) and together-pulsing kinds (vesicles,
    // receptors, cleft) are safe to drive via their shared material.
    const pulse = apPulseRef.current;
    if (apEnabled) {
      apResetDoneRef.current = false;
      const t = performance.now() * 0.001;
      const phase = t % 1.2;

      // Hillock glow at AP onset. Base materials ship with a black
      // emissive, so we must set the emissive COLOR (not just intensity)
      // for the glow to render — intensity alone multiplies black = 0.
      const hillock = meshMap.get('axon_hillock');
      if (hillock && hillock.userData.neuronId !== selectedId && hillock.userData.neuronId !== hoveredId) {
        const mat = hillock.material as THREE.MeshPhysicalMaterial;
        mat.emissive.set('#9ff7ff');
        mat.emissiveIntensity = phase < 0.1 ? 1.2 * (1 - phase / 0.1) : 0;
      }

      // Traveling pulse sphere along the axon (phase 0.1 → 0.85).
      if (pulse) {
        if (phase >= 0.1 && phase <= 0.85) {
          const travel = (phase - 0.1) / 0.75; // 0..1 down the axon
          // Continuous Y, then snap toward the nearest node for the
          // characteristic node-to-node "leap".
          const contY = AXON_START_Y + (AXON_END_Y - AXON_START_Y) * travel;
          let snapY = contY;
          let nearest = Infinity;
          for (const ny of NODE_YS) {
            const d = Math.abs(ny - contY);
            if (d < nearest) { nearest = d; snapY = ny; }
          }
          // Blend continuous + snapped so the pulse "sticks" at nodes
          // but still glides between them.
          pulse.position.set(0, contY * 0.35 + snapY * 0.65, 0);
          pulse.visible = true;
          const mat = pulse.material as THREE.MeshBasicMaterial;
          // Brighten when sitting on a node.
          mat.opacity = nearest < 0.6 ? 1 : 0.6;
          const s = nearest < 0.6 ? 1.6 : 1.0;
          pulse.scale.setScalar(s);
        } else {
          pulse.visible = false;
        }
      }

      // Axon terminal flash at end of axon travel.
      const term = meshMap.get('axon_terminal');
      if (term && term.userData.neuronId !== selectedId && term.userData.neuronId !== hoveredId) {
        const mat = term.material as THREE.MeshPhysicalMaterial;
        mat.emissive.set('#ffb070');
        mat.emissiveIntensity = phase > 0.85 && phase < 1.0 ? 1.0 * Math.sin((phase - 0.85) * Math.PI / 0.15) : 0;
      }

      // Synapse: vesicles fuse → cleft brightens → receptors light up.
      const cleftPhase = phase > 1.0 ? (phase - 1.0) / 0.2 : -1;
      for (const p of synapseParts) {
        if (p.id === selectedId || p.id === hoveredId) continue;
        const mat = p.mesh.material as THREE.MeshPhysicalMaterial;
        if (cleftPhase >= 0 && cleftPhase <= 1) {
          if (p.kind === 'synaptic_vesicle') {
            mat.emissive.set('#fff0a0');
            mat.emissiveIntensity = 0.7 * (1 - cleftPhase);
          }
          if (p.kind === 'postsynaptic_receptor') {
            mat.emissive.set('#ff7ad6');
            mat.emissiveIntensity = 1.0 * cleftPhase;
          }
          if (p.kind === 'synaptic_cleft') mat.opacity = 0.35 + 0.45 * Math.sin(cleftPhase * Math.PI);
        } else {
          if (p.kind === 'synaptic_cleft') mat.opacity = 0.35;
          if (p.kind === 'synaptic_vesicle' || p.kind === 'postsynaptic_receptor') mat.emissiveIntensity = 0;
        }
      }
    } else if (!apResetDoneRef.current) {
      // AP just switched off — reset every animated material to rest
      // exactly once (preserving hover/selected glow on the active mesh).
      if (pulse) pulse.visible = false;
      const hillock = meshMap.get('axon_hillock');
      const term = meshMap.get('axon_terminal');
      for (const m of [hillock, term]) {
        if (m && m.userData.neuronId !== selectedId && m.userData.neuronId !== hoveredId) {
          (m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0;
        }
      }
      for (const p of synapseParts) {
        if (p.id === selectedId || p.id === hoveredId) continue;
        const mat = p.mesh.material as THREE.MeshPhysicalMaterial;
        if (p.kind === 'synaptic_cleft') mat.opacity = 0.35;
        if (p.kind === 'synaptic_vesicle' || p.kind === 'postsynaptic_receptor') mat.emissiveIntensity = 0;
      }
      apResetDoneRef.current = true;
    }

    // Selection pulse — gentle heartbeat on the selected mesh.
    if (selectedMeshRef.current) {
      const t = Date.now();
      selectedMeshRef.current.scale.setScalar(1 + Math.sin(t * 0.003) * 0.025);
    }
  });

  // ── Interaction handlers ─────────────────────────────────────────
  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.neuronId as string | undefined;
      if (!id) return;
      e.stopPropagation();
      setSelectedId(selectedId === id ? null : id);
    },
    [selectedId, setSelectedId],
  );
  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const id = (e.object as THREE.Mesh).userData?.neuronId as string | undefined;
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

  const hoveredInfo = hoveredId ? getNeuronById(hoveredId) : undefined;

  if (!enabled) return null;

  return (
    <group
      ref={insetGroupRef}
      name="neuron-synapse-inset"
      scale={magScaleRef.current}
      visible={magScaleRef.current > 1e-3}
    >
      {/* ─── Neuron block ─────────────────────────────────────────── */}
      <group
        name="neuron-block"
        position={[NEURON_ORIGIN_X, NEURON_ORIGIN_Y, NEURON_ORIGIN_Z]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {neuronParts.map((p) => (
          <primitive key={p.id} object={p.mesh} />
        ))}
        {overlayScene && <primitive object={overlayScene} />}

        {/* Traveling action-potential pulse — driven by apPulseRef in
            useFrame. Non-interactive (raycast disabled) so it never
            steals clicks from the axon segments beneath it. */}
        <mesh ref={apPulseRef} visible={false} raycast={() => {}}>
          <sphereGeometry args={[AXON_RADIUS * 2.2, 16, 12]} />
          <meshBasicMaterial color="#9ff7ff" transparent opacity={0.9} toneMapped={false} />
        </mesh>

        {insetVisible && (
          <Html position={[0, NEURON_HEIGHT / 2 + 4, 0]} center distanceFactor={60}>
            <div
              style={{
                padding: '4px 10px',
                background: 'rgba(8,14,24,0.78)',
                border: '1px solid rgba(255,255,255,0.18)',
                borderRadius: 6,
                fontFamily: 'system-ui, sans-serif',
                fontSize: 11, fontWeight: 600,
                color: '#e9eef6',
                whiteSpace: 'nowrap',
                letterSpacing: 0.4, textTransform: 'uppercase',
                pointerEvents: 'none',
              }}
            >
              Neuron · magnified inset
            </div>
          </Html>
        )}
      </group>

      {/* ─── Synapse callout ───────────────────────────────────────── */}
      <group
        name="synapse-block"
        position={[SYNAPSE_ORIGIN_X, SYNAPSE_ORIGIN_Y, SYNAPSE_ORIGIN_Z]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {synapseParts.map((p) => (
          <primitive key={p.id} object={p.mesh} />
        ))}

        {insetVisible && (
          <Html position={[0, SYN_PRE_RADIUS + 3, 0]} center distanceFactor={45}>
            <div
              style={{
                padding: '4px 10px',
                background: 'rgba(8,14,24,0.78)',
                border: '1px solid rgba(255,255,255,0.18)',
                borderRadius: 6,
                fontFamily: 'system-ui, sans-serif',
                fontSize: 11, fontWeight: 600,
                color: '#e9eef6',
                whiteSpace: 'nowrap',
                letterSpacing: 0.4, textTransform: 'uppercase',
                pointerEvents: 'none',
              }}
            >
              Synapse · magnified
            </div>
          </Html>
        )}
      </group>

      {/* Hover tooltip — anchored mid-way between neuron and synapse so
          it stays in view regardless of which block the cursor is over. */}
      {hoveredInfo && (
        <Html
          position={[(NEURON_ORIGIN_X + SYNAPSE_ORIGIN_X) / 2, NEURON_ORIGIN_Y - 25, 0]}
          center
          distanceFactor={50}
          zIndexRange={[50, 0]}
        >
          <div
            style={{
              padding: '8px 12px',
              minWidth: 180, maxWidth: 280,
              background: 'rgba(8,14,24,0.92)',
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 8,
              fontFamily: 'system-ui, sans-serif',
              color: '#e9eef6',
              boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 2 }}>{hoveredInfo.name}</div>
            <div style={{ fontSize: 10, opacity: 0.65, textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {hoveredInfo.zone.replace('_', ' ')}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

// ─── Fallbacks while store wiring is bring-up ────────────────────────
const EMPTY_ARRAY: readonly string[] = [] as const;
function noop(_x?: unknown): void {
  // intentional no-op
}
