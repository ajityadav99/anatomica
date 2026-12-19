'use client';

import { useEffect, useMemo, useRef, useReducer } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import {
  FLOW_PATHS,
  BLOOD_OXYGENATED,
  BLOOD_DEOXYGENATED,
  BLOOD_CAPILLARY,
  type FlowPath,
} from '@/data/bloodFlowPaths';
import { cardiacPhase, arterialSurge } from '@/lib/cardiacCycle';

/**
 * ANATOMICA — Blood-flow particle traces (Phase 17, functional physiology)
 *
 * Streams colour-coded particles along the major arterial → capillary → venous
 * circuit and the (inverted) pulmonary loop. Oxygenated blood is red, venous
 * blood is blue, and the colour morphs across each capillary bed — see
 * src/data/bloodFlowPaths.ts for the routing + physiology notes.
 *
 * Technique (matches the action-potential idiom in NeuronSynapseInset.tsx,
 * scaled up): each path becomes a CatmullRomCurve3; particles are a single
 * InstancedMesh whose per-instance matrix + colour are advanced every frame
 * via curve.getPointAt(t). One draw call for the whole circulation.
 *
 * Refinements (Phase 17b):
 *   • VARIABLE PHYSIOLOGICAL SPEED — each particle integrates its own t with a
 *     velocity that is fast in the arteries, dips sharply through the capillary
 *     bed, and is moderate in the veins. Because slow zones advance t less per
 *     frame, particles naturally BUNCH UP at the capillaries — exactly what
 *     real blood does as it slows for gas exchange.
 *   • CAPILLARY TRANSITION ZONES — a small static cluster of violet beads sits
 *     at each path's oxy-flip point, so the gas-exchange site reads as a place,
 *     not just a colour change. They share the same InstancedMesh.
 *
 * Anchoring: control points come from /models/circulatory/bloodflow-anchors.json
 * (real vessel-mesh centroids, metres, GLB-local frame). Rendering inside the
 * shared AT_SCALE/AT_ROTATION/AT_POSITION group lands the traces on the real
 * arteries/veins. A handful of waypoints are synthesised (heart chambers share
 * one geometry; the pulmonary arteries share one geometry; there is no lung
 * mesh) — see buildVirtualPoints below.
 */

const ANCHORS_URL = '/models/circulatory/bloodflow-anchors.json';

// Bead radius in GLB metres (×100 by AT_SCALE → cm on screen).
const PARTICLE_RADIUS = 0.0045;
// Base linear speed along a curve, in metres / second of arc length. The
// per-region multiplier below scales this. Tuned so blood visibly streams.
const BASE_SPEED = 0.2;
// Capillary cluster tuning.
const CAP_BEADS = 11; // static violet beads per capillary bed
const CAP_JITTER = 0.013; // metres — spread of the cluster around the flip point
const CAP_SCALE = 0.52; // capillary beads are smaller than flowing cells

// Caliber tapering: flow beads near the heart termini (large vessels — aorta,
// venae cavae) are biggest; they shrink toward the capillary bed. CALIBER_MIN
// is the bead scale at the capillary, CALIBER_MAX near the heart.
const CALIBER_MIN = 0.55;
const CALIBER_MAX = 1.55;

// Depth fog: deeper-from-camera beads dim toward FOG_FLOOR brightness. Range
// is normalised by the camera's distance to the body centre so it stays
// stable across zoom; FOG_DEPTH_CM is the front-to-back span over which the
// dim ramps in.
const FOG_FLOOR = 0.5;
const FOG_DEPTH_CM = 42;

type AnchorMap = Record<string, [number, number, number]>;

interface PreparedPath {
  curve: THREE.CatmullRomCurve3;
  /** oxy value at each control point, index-aligned to the curve points. */
  oxys: number[];
  /** total arc length (metres) — converts linear speed → param speed. */
  length: number;
  /** arc-length fraction (0..1) of the capillary bed (the oxy flip). */
  tCap: number;
  /** world point of the capillary bed (GLB-local frame). */
  capPoint: THREE.Vector3;
  particles: number;
}

type Particle =
  | { kind: 'flow'; pathIndex: number }
  | {
      kind: 'cap';
      pos: THREE.Vector3;
      baseScale: number;
      pulse: number; // phase offset for the subtle exchange pulse
    };

// ─── VIRTUAL WAYPOINTS ──────────────────────────────────────────────
// Synthesised from real anchors + offsets (metres, patient-left = +X, Y up,
// +Z anterior). The heart chambers all share one centroid in the source GLB,
// so we fan the four flow termini out around it; the lung capillary beds sit
// lateral to the pulmonary trunk since there is no lung mesh here.
function buildVirtualPoints(a: AnchorMap): Record<string, THREE.Vector3> {
  const v = (s: string) =>
    a[s] ? new THREE.Vector3(a[s][0], a[s][1], a[s][2]) : null;
  const heart = v('left_ventricle') ?? new THREE.Vector3(-0.015, 1.298, 0.023);
  const trunk = v('pulmonary_trunk') ?? new THREE.Vector3(0.029, 1.337, 0.04);
  const off = (base: THREE.Vector3, dx: number, dy: number, dz: number) =>
    base.clone().add(new THREE.Vector3(dx, dy, dz));
  return {
    heart_lv: off(heart, 0.012, -0.014, 0.016),
    heart_rv: off(heart, -0.006, -0.014, 0.022),
    heart_ra: off(heart, -0.02, 0.012, 0.01),
    heart_la: off(heart, 0.018, 0.01, -0.016),
    lung_r: off(trunk, -0.105, 0.02, -0.03),
    lung_l: off(trunk, 0.075, 0.02, -0.03),
  };
}

function preparePath(
  path: FlowPath,
  anchors: AnchorMap,
  virtual: Record<string, THREE.Vector3>,
): PreparedPath | null {
  const points: THREE.Vector3[] = [];
  const oxys: number[] = [];
  for (const wp of path.waypoints) {
    let p: THREE.Vector3 | null = null;
    if (wp.anchor) {
      const a = anchors[wp.anchor];
      if (a) p = new THREE.Vector3(a[0], a[1], a[2]);
      else if (typeof window !== 'undefined')
        // eslint-disable-next-line no-console
        console.warn(`[BloodFlow:${path.id}] missing anchor "${wp.anchor}"`);
    } else if (wp.virtual) {
      p = virtual[wp.virtual] ?? null;
    }
    if (p) {
      points.push(p);
      oxys.push(wp.oxy);
    }
  }
  if (points.length < 2) return null;
  // Centripetal Catmull-Rom avoids the cusps/overshoot a uniform spline
  // produces when control points are unevenly spaced (which vessel centroids
  // very much are).
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const length = curve.getLength(); // builds + caches the arc-length LUT

  // Capillary bed = the control-point boundary where oxygenation flips hardest.
  let flipIdx = 0;
  let maxDelta = 0;
  for (let i = 0; i < oxys.length - 1; i++) {
    const d = Math.abs(oxys[i + 1] - oxys[i]);
    if (d > maxDelta) {
      maxDelta = d;
      flipIdx = i;
    }
  }
  // Midpoint between the two control points, in the equal-param approximation.
  const tCap = (flipIdx + 0.5) / (oxys.length - 1);
  const capPoint = curve.getPointAt(Math.min(Math.max(tCap, 0), 1));

  return { curve, oxys, length, tCap, capPoint, particles: path.particles };
}

// Oxygenation at arc-length fraction t (equal-param approximation). The
// segment where oxy flips reads as a short localized colour band = capillaries.
function oxyAt(oxys: number[], t: number): number {
  const n = oxys.length;
  if (n === 1) return oxys[0];
  const f = Math.min(Math.max(t, 0), 1) * (n - 1);
  const i = Math.floor(f);
  if (i >= n - 1) return oxys[n - 1];
  const frac = f - i;
  return oxys[i] * (1 - frac) + oxys[i + 1] * frac;
}

// Velocity multiplier at fraction t: fast in arteries (before the capillary),
// a smooth deep dip through the capillary bed, moderate in the veins (after).
// Continuous (both sides reach `min` at tCap), so there is no visible snap.
function speedMul(t: number, tCap: number): number {
  const band = 0.16;
  const min = 0.28;
  const dt = t - tCap;
  const base = dt < 0 ? 1.8 : 1.05; // arterial fast vs venous moderate
  const a = Math.min(Math.abs(dt) / band, 1);
  const s = a * a * (3 - 2 * a); // smoothstep 0→1 out of the dip
  return min + (base - min) * s;
}

// Tiny seeded RNG so the capillary clusters are stable across re-renders.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Bead scale at fraction t: biggest at the heart termini (t→0 and t→1, where
// the aorta / venae cavae sit) and smallest at the capillary bed (t→tCap).
// `frac` is how far t is from the capillary as a share of the larger half, so
// it reaches 1 at whichever terminus is farther.
function caliberScale(t: number, tCap: number): number {
  const half = Math.max(tCap, 1 - tCap);
  const frac = half > 0 ? Math.min(Math.abs(t - tCap) / half, 1) : 1;
  return CALIBER_MIN + (CALIBER_MAX - CALIBER_MIN) * frac;
}

export default function BloodFlowParticles() {
  const bloodFlowEnabled = useAnatomyStore((s) => s.bloodFlowEnabled);
  const heartbeatEnabled = useAnatomyStore((s) => s.heartbeatEnabled);
  const bloodFlowSpeed = useAnatomyStore((s) => s.bloodFlowSpeed);
  const anchorsRef = useRef<AnchorMap | null>(null);
  const [version, bumpVersion] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    let cancelled = false;
    fetch(ANCHORS_URL)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        anchorsRef.current = (json.anchors ?? {}) as AnchorMap;
        bumpVersion();
      })
      .catch((err) => {
        // eslint-disable-next-line no-console
        console.error('[BloodFlow] failed to load anchors:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const prepared = useMemo<PreparedPath[]>(() => {
    const anchors = anchorsRef.current;
    if (!anchors) return [];
    const virtual = buildVirtualPoints(anchors);
    return FLOW_PATHS.map((p) => preparePath(p, anchors, virtual)).filter(
      (p): p is PreparedPath => p !== null,
    );
    // `version` flips from 0→1 exactly when anchorsRef is populated.
  }, [version]);

  // Flat particle list: flowing cells first (their live t lives in tArr,
  // index-aligned), then static capillary-cluster beads.
  const { particles, tArr } = useMemo(() => {
    const out: Particle[] = [];
    prepared.forEach((pp, pathIndex) => {
      for (let i = 0; i < pp.particles; i++) {
        out.push({ kind: 'flow', pathIndex });
      }
    });
    const flowCount = out.length;
    const t = new Float32Array(flowCount);
    // Seed flow particles evenly spaced along each path.
    let k = 0;
    prepared.forEach((pp) => {
      for (let i = 0; i < pp.particles; i++) t[k++] = i / pp.particles;
    });
    // Capillary clusters.
    prepared.forEach((pp, pathIndex) => {
      const rnd = mulberry32(1000 + pathIndex * 97);
      for (let i = 0; i < CAP_BEADS; i++) {
        const pos = pp.capPoint
          .clone()
          .add(
            new THREE.Vector3(
              (rnd() - 0.5) * 2 * CAP_JITTER,
              (rnd() - 0.5) * 2 * CAP_JITTER,
              (rnd() - 0.5) * 2 * CAP_JITTER,
            ),
          );
        out.push({
          kind: 'cap',
          pos,
          baseScale: CAP_SCALE * (0.7 + rnd() * 0.6),
          pulse: rnd() * Math.PI * 2,
        });
      }
    });
    return { particles: out, tArr: t };
  }, [prepared]);

  const geometry = useMemo(
    () => new THREE.SphereGeometry(PARTICLE_RADIUS, 8, 6),
    [],
  );
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ toneMapped: false }),
    [],
  );

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const worldVec = useMemo(() => new THREE.Vector3(), []);
  const centerVec = useMemo(() => new THREE.Vector3(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const colOxy = useMemo(() => new THREE.Color(BLOOD_OXYGENATED), []);
  const colDeoxy = useMemo(() => new THREE.Color(BLOOD_DEOXYGENATED), []);
  const colCap = useMemo(() => new THREE.Color(BLOOD_CAPILLARY), []);

  // Seed all instance colours once. Capillary beads keep this colour for the
  // lifetime of the mesh (only their scale pulses); flowing beads are
  // recoloured every frame.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || particles.length === 0) return;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      mesh.setColorAt(i, p.kind === 'cap' ? colCap : colOxy);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles, colCap, colOxy]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    // The dots follow the vessels' normal place, so hide them in the explode view
    if (!bloodFlowEnabled || useAnatomyStore.getState().explodeMode) {
      if (mesh.visible) mesh.visible = false;
      return;
    }
    if (!mesh.visible) mesh.visible = true;

    // delta can spike after a tab is backgrounded; clamp so particles don't
    // teleport across the capillary dip.
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    // Cardiac phase on the SAME clock the heart uses (Date.now), so the
    // arterial surge coincides with the visible systolic squeeze.
    const phase = cardiacPhase(Date.now() * 0.001);
    const surge = heartbeatEnabled ? arterialSurge(phase) : 1;

    // Depth-fog reference: view-space Z of the body centre, recomputed each
    // frame so fog tracks the orbiting camera. Beads behind this plane dim.
    const camMatInv = state.camera.matrixWorldInverse;
    const refZ = centerVec.set(0, 0, 0).applyMatrix4(camMatInv).z;

    let flowIdx = 0;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.kind === 'flow') {
        const pp = prepared[p.pathIndex];
        if (!pp) {
          flowIdx++;
          continue;
        }
        let t = tArr[flowIdx];
        // Arterial side (before the capillary flip) pulses with the heartbeat;
        // venous side stays steady — the pulse damps out at the capillaries.
        const pulse = t < pp.tCap ? surge : 1;
        const v = BASE_SPEED * bloodFlowSpeed * speedMul(t, pp.tCap) * pulse;
        t = (t + (v / pp.length) * dt) % 1;
        tArr[flowIdx] = t;
        flowIdx++;

        pp.curve.getPointAt(t, tmpPos);
        dummy.position.copy(tmpPos);
        dummy.scale.setScalar(caliberScale(t, pp.tCap));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        const oxy = oxyAt(pp.oxys, t);
        tmpColor.copy(colDeoxy).lerp(colOxy, oxy);
        applyFog(tmpColor, tmpPos);
        mesh.setColorAt(i, tmpColor);
      } else {
        // Static capillary bead — gentle "exchange" pulse on scale only.
        const s = p.baseScale * (1 + 0.22 * Math.sin(time * 2.2 + p.pulse));
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        tmpColor.copy(colCap);
        applyFog(tmpColor, p.pos);
        mesh.setColorAt(i, tmpColor);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // Dim a colour by camera-relative depth. `gltfPos` is in the GLB metre
    // frame; we lift it to world via the AT transform (rotation is identity,
    // so it's just scale + Y shift) before measuring view-space depth.
    function applyFog(color: THREE.Color, gltfPos: THREE.Vector3) {
      worldVec
        .set(
          gltfPos.x * AT_SCALE[0] + AT_POSITION[0],
          gltfPos.y * AT_SCALE[1] + AT_POSITION[1],
          gltfPos.z * AT_SCALE[2] + AT_POSITION[2],
        )
        .applyMatrix4(camMatInv);
      const depth = refZ - worldVec.z; // > 0 ⇒ behind centre ⇒ farther
      let dim = 1 - (Math.max(0, depth) / FOG_DEPTH_CM) * (1 - FOG_FLOOR);
      if (dim < FOG_FLOOR) dim = FOG_FLOOR;
      else if (dim > 1) dim = 1;
      color.multiplyScalar(dim);
    }
  });

  if (particles.length === 0) return null;

  return (
    <group
      name="blood-flow-particles"
      scale={AT_SCALE}
      rotation={AT_ROTATION}
      position={AT_POSITION}
    >
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, particles.length]}
        frustumCulled={false}
      />
    </group>
  );
}
