'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useReducer,
  useCallback,
} from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { AT_SCALE, AT_ROTATION, AT_POSITION } from './anatomicaTransforms';
import {
  BOLUS_PATH,
  PHASE_COLORS,
  PHASE_SPREAD,
  BOLUS_BEADS,
  BOLUS_RADIUS,
  INTRO_DESCEND_SECONDS,
  INTRO_CHEW_SECONDS,
  TRANSIT_SECONDS,
  EXCRETION_SECONDS,
  TOTAL_CYCLE_SECONDS,
  INTRO_DESCEND_HEIGHT_M,
  EXCRETION_DROP_M,
  SECRETIONS,
  SECRETION_POOL_SIZE,
  type BolusPhase,
  type SecretionConfig,
} from '@/data/bolusPath';

/**
 * ANATOMICA — Food-bolus particle journey (Phase 5b, functional digestive
 * physiology). Reconstructed 2026-05-28 after the previous source file was
 * lost in a disk-pressure incident; behaviour is driven entirely by the
 * declarative spec in src/data/bolusPath.ts so the rebuild stays in sync
 * with whatever tuning lives in that file.
 *
 * WHAT THIS RENDERS
 *   A tiny play in five acts, played on a loop:
 *
 *     ACT 1  DESCEND  — the food particle falls from above the head into
 *                       the mouth (gravity-eased y² fall).
 *     ACT 2  CHEW     — bolus jitters in the mouth; salivary glands fire
 *                       (per SECRETIONS in bolusPath.ts).
 *     ACT 3  JOURNEY  — bolus traverses the alimentary canal along a
 *                       Catmull-Rom curve through every waypoint resolved
 *                       from BOLUS_PATH, dwell-weighted so the stomach and
 *                       small bowel get more screen time. Gastric acid,
 *                       bile and pancreatic juice fire on station entry.
 *     ACT 4  EXCRETE  — bolus drops vertically below the LAST resolved
 *                       waypoint (lowest colon slice) by EXCRETION_DROP_M
 *                       and fades to zero alpha. The rectum + anal canal
 *                       are intentionally NOT in the procedural path (see
 *                       bolusPath.ts header for the why).
 *     ACT 5  IDLE     — short pause, bolus hidden, before the cycle restarts.
 *
 * COORDINATE FRAME
 *   All waypoint positions are GLB-local metres (Y-up, patient-left = +X)
 *   in the same frame as the alimentary GLB. Rendering inside the shared
 *   AT_SCALE / AT_ROTATION / AT_POSITION group puts the particles on the
 *   actual gut geometry.
 *
 * GATING
 *   Renders only when:
 *     • the 'digestive' OrganSystem is enabled
 *     • bolusEnabled is true (separate toggle so users can hide the bolus
 *       while keeping the gut walls peristalsing)
 *   The cycle clock pauses when peristalsisEnabled is false — physiologically
 *   correct: no peristalsis ⇒ no propulsion ⇒ bolus freezes mid-tract.
 *
 * THE "GIANT WHITE SPHERE" GOTCHA
 *   Both InstancedMeshes use a UNIT-RADIUS base sphere with per-instance
 *   scaling. Before any effect or frame can push real matrices, React's
 *   normal ref pattern renders the mesh once with every instance at the
 *   identity matrix — which inside AT_SCALE×100 becomes a 1-metre white
 *   orb covering the abdomen. The fix is a CALLBACK REF that synchronously
 *   zeroes every instance's matrix and parks it 10 km below the scene the
 *   moment the mesh exists, before any render frame can happen. See
 *   initInstanced + bolusRefCb / secretionRefCb below.
 */

// ─── CONSTANTS ──────────────────────────────────────────────────────────

const ANCHORS_URL = '/models/digestive/bolus-anchors.json';

// Park-far-below position for hidden / inactive instances. Far enough that
// it lands outside any reasonable camera frustum even at extreme zoom-outs.
const HIDE_POS = new THREE.Vector3(0, -10000, 0);

// Secretion material opacity — droplets are semi-transparent so they read
// as liquid sprays rather than solid pellets. Per-droplet fade is done via
// scale in the back half of each droplet's life.
const SECRETION_OPACITY = 0.85;

// Parabolic arc height for secretion droplets (metres, GLB-local). At
// f = 0.5 of life, the droplet's Y is target.y + arcUp. Randomised slightly
// per droplet so the spray doesn't look like a synchronised wave.
const SECRETION_ARC_MIN = 0.01;
const SECRETION_ARC_RAND = 0.015;

// ─── TYPES ──────────────────────────────────────────────────────────────

type AnchorMap = Record<string, [number, number, number]>;

interface Waypoint {
  pos: THREE.Vector3;
  stationIndex: number;
  stationLabel: string;
  phase: BolusPhase;
}

interface Droplet {
  active: boolean;
  startTime: number; // wall clock seconds when the droplet was spawned
  lifetime: number;
  origin: THREE.Vector3;
  target: THREE.Vector3; // captured at spawn (bolus position at trigger)
  arcUp: number;
  color: THREE.Color;
  radius: number;
}

// ─── PATH RESOLUTION ────────────────────────────────────────────────────

// Slugs that subdivide a region carry a "_slice_N" suffix in
// bolus-anchors.json. We sort numerically by N so the curve threads through
// loops in anatomical order instead of the lexicographic "10 < 2" mistake.
function sliceOrder(slug: string): number {
  const m = slug.match(/_slice_(\d+)$/);
  return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
}

/** Resolve BOLUS_PATH stations to a flat ordered Waypoint[] using the anchors map. */
function resolveWaypoints(anchors: AnchorMap): Waypoint[] {
  const waypoints: Waypoint[] = [];
  BOLUS_PATH.forEach((station, stationIndex) => {
    // `slugs` — first match wins (single-mesh regions).
    if (station.slugs) {
      for (const slug of station.slugs) {
        if (anchors[slug]) {
          const a = anchors[slug];
          waypoints.push({
            pos: new THREE.Vector3(a[0], a[1], a[2]),
            stationIndex,
            stationLabel: station.label,
            phase: station.phase,
          });
          break;
        }
      }
    }
    // `slugPattern` — ALL matches in slice order (subdivided regions).
    if (station.slugPattern) {
      const matches = Object.keys(anchors)
        .filter((k) => station.slugPattern!.test(k))
        .sort((a, b) => {
          const na = sliceOrder(a);
          const nb = sliceOrder(b);
          if (na !== nb) return na - nb;
          return a.localeCompare(b);
        });
      for (const slug of matches) {
        const a = anchors[slug];
        waypoints.push({
          pos: new THREE.Vector3(a[0], a[1], a[2]),
          stationIndex,
          stationLabel: station.label,
          phase: station.phase,
        });
      }
    }
  });
  return waypoints;
}

/**
 * Compute cumulative dwell-weighted t for each waypoint:
 *   dwellT[0] = 0, dwellT[N-1] = 1.
 * A station's `dwell` is split evenly across its waypoints, so a multi-slice
 * stomach (5 slices, dwell 4.0) contributes the same total time as a
 * single-mesh stomach with dwell 4.0 — only the granularity differs.
 */
function computeDwellT(waypoints: Waypoint[]): Float32Array {
  const N = waypoints.length;
  const dwellT = new Float32Array(N);
  if (N < 2) return dwellT;

  // How many waypoints fall in each station — used to split that station's
  // dwell budget evenly.
  const perStation: Record<number, number> = {};
  for (const w of waypoints) {
    perStation[w.stationIndex] = (perStation[w.stationIndex] ?? 0) + 1;
  }

  // Per-step dwell share. step[i] is the dwell budget consumed BETWEEN
  // waypoint i-1 and waypoint i (so step[0] is unused).
  const step: number[] = new Array(N).fill(0);
  let total = 0;
  for (let i = 1; i < N; i++) {
    const w = waypoints[i];
    const share = BOLUS_PATH[w.stationIndex].dwell / perStation[w.stationIndex];
    step[i] = share;
    total += share;
  }

  let acc = 0;
  for (let i = 1; i < N; i++) {
    acc += step[i];
    dwellT[i] = total > 0 ? acc / total : i / (N - 1);
  }
  dwellT[N - 1] = 1; // pin the endpoint exactly so wrap-around is clean
  return dwellT;
}

/**
 * Map journey progress jt ∈ [0,1] → natural curve u ∈ [0,1] using the
 * dwell-weighted bracket. Linear within each waypoint segment — the visual
 * smoothing is handled by the Catmull-Rom curve itself.
 */
function dwellTtoCurveU(
  jt: number,
  dwellT: Float32Array,
): { u: number; segIdx: number; segFrac: number } {
  const N = dwellT.length;
  if (N < 2) return { u: 0, segIdx: 0, segFrac: 0 };
  let i = 0;
  while (i < N - 2 && dwellT[i + 1] < jt) i++;
  const lo = dwellT[i];
  const hi = dwellT[i + 1];
  const segFrac = hi > lo ? (jt - lo) / (hi - lo) : 0;
  const u = (i + segFrac) / (N - 1);
  return { u: Math.min(Math.max(u, 0), 1), segIdx: i, segFrac };
}

// ─── BEAD JITTER (stable across frames) ─────────────────────────────────

// Tiny seeded PRNG so the bolus cluster pattern doesn't shimmer randomly.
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

// Unit-sphere-distributed offsets, length ≤ 1, multiplied by phase spread at
// frame time so the cluster grows/shrinks as food → chyme → feces.
function buildBolusJitter(): THREE.Vector3[] {
  const rnd = mulberry32(1234);
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < BOLUS_BEADS; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let len = 2;
    while (len > 1 || len < 0.001) {
      x = rnd() * 2 - 1;
      y = rnd() * 2 - 1;
      z = rnd() * 2 - 1;
      len = x * x + y * y + z * z;
    }
    out.push(new THREE.Vector3(x, y, z));
  }
  return out;
}

// ─── COMPONENT ──────────────────────────────────────────────────────────

export default function FoodBolusParticles() {
  // Store gating. Digestive is an OrganSystem with .enabled; bolus + peristalsis
  // are top-level flags on the store.
  const digestiveEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'digestive')?.enabled ?? false,
  );
  const bolusEnabled = useAnatomyStore((s) => s.bolusEnabled);
  const peristalsisEnabled = useAnatomyStore((s) => s.peristalsisEnabled);

  // Anchors load. We mutate a ref + bump a version reducer to retrigger the
  // prepared-path useMemo without storing anchor data in React state (which
  // would force a deep equal each render).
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
        console.error('[FoodBolus] failed to load anchors:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Build the curve, waypoints, and dwell-weighted t map once per anchors load.
  const { waypoints, dwellT, curve, mouthPos, lastPos } = useMemo(() => {
    const anchors = anchorsRef.current;
    const empty = {
      waypoints: [] as Waypoint[],
      dwellT: new Float32Array(0),
      curve: null as THREE.CatmullRomCurve3 | null,
      mouthPos: null as THREE.Vector3 | null,
      lastPos: null as THREE.Vector3 | null,
    };
    if (!anchors) return empty;
    const wp = resolveWaypoints(anchors);
    if (wp.length < 2) {
      if (typeof window !== 'undefined') {
        // eslint-disable-next-line no-console
        console.warn(
          `[FoodBolus] only ${wp.length} waypoint(s) resolved — bolus disabled. ` +
            `Check that bolus-anchors.json has slugs for the BOLUS_PATH stations.`,
        );
      }
      return { ...empty, waypoints: wp };
    }
    return {
      waypoints: wp,
      dwellT: computeDwellT(wp),
      curve: new THREE.CatmullRomCurve3(
        wp.map((w) => w.pos),
        false,
        'centripetal',
      ),
      mouthPos: wp[0].pos.clone(),
      lastPos: wp[wp.length - 1].pos.clone(),
    };
  }, [version]);

  // Resolve each SecretionConfig's origin anchor once (first match wins).
  const secretionOrigins = useMemo<(THREE.Vector3 | null)[]>(() => {
    const anchors = anchorsRef.current;
    if (!anchors) return SECRETIONS.map(() => null);
    return SECRETIONS.map((cfg) => {
      for (const slug of cfg.originSlugs) {
        if (anchors[slug]) {
          const a = anchors[slug];
          return new THREE.Vector3(a[0], a[1], a[2]);
        }
      }
      return null;
    });
  }, [version]);

  // Bolus geometry: UNIT radius. Per-instance scaling sets the actual size to
  // BOLUS_RADIUS — keep this unit-radius pattern so the callback-ref init can
  // safely zero scale without changing geometry. (Non-unit base radius +
  // per-instance scaling = the giant-orb gotcha documented in the file header.)
  const bolusGeom = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const bolusMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 1,
      }),
    [],
  );
  const secretionGeom = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  const secretionMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: SECRETION_OPACITY,
      }),
    [],
  );

  // Per-bead jitter directions (length ≤ 1, scaled by phase spread per frame).
  const beadJitter = useMemo(() => buildBolusJitter(), []);

  // Droplet pool (ring buffer). dropletCursor wraps; oldest droplet is reused
  // when we run out of slots. SECRETION_POOL_SIZE is sized in bolusPath.ts to
  // 2× the sum of all secretion counts so overlapping triggers are handled.
  const droplets = useMemo<Droplet[]>(
    () =>
      Array.from({ length: SECRETION_POOL_SIZE }, () => ({
        active: false,
        startTime: 0,
        lifetime: 0,
        origin: new THREE.Vector3(),
        target: new THREE.Vector3(),
        arcUp: 0,
        color: new THREE.Color(),
        radius: 0,
      })),
    [],
  );
  const dropletCursor = useRef(0);

  // Mesh refs — populated by callback refs (see below).
  const bolusMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const secretionMeshRef = useRef<THREE.InstancedMesh | null>(null);

  // Synchronous instance init: zero every matrix, park far below, so the first
  // render frame can't display a giant unit-radius orb at the origin.
  const initInstanced = useCallback(
    (mesh: THREE.InstancedMesh | null, count: number) => {
      if (!mesh) return;
      const d = new THREE.Object3D();
      d.position.copy(HIDE_POS);
      d.scale.setScalar(0);
      d.updateMatrix();
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, d.matrix);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.count = count;
      mesh.frustumCulled = false;
    },
    [],
  );
  const bolusRefCb = useCallback(
    (mesh: THREE.InstancedMesh | null) => {
      bolusMeshRef.current = mesh;
      initInstanced(mesh, BOLUS_BEADS);
    },
    [initInstanced],
  );
  const secretionRefCb = useCallback(
    (mesh: THREE.InstancedMesh | null) => {
      secretionMeshRef.current = mesh;
      initInstanced(mesh, SECRETION_POOL_SIZE);
    },
    [initInstanced],
  );

  // Cycle clock — local time the cycle has been running. Pauses when
  // peristalsis is off. Wraps modulo TOTAL_CYCLE_SECONDS.
  const cycleClockRef = useRef(0);
  // Which station the bolus was last in (used to fire secretions exactly once
  // per station entry, including the saliva fire when entering CHEW).
  const lastStationIdxRef = useRef<number>(-1);

  // Reusable scratch objects — avoid per-frame allocation.
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);
  const tmpVec2 = useMemo(() => new THREE.Vector3(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);

  const fireSecretion = useCallback(
    (
      cfg: SecretionConfig,
      secIdx: number,
      bolusPos: THREE.Vector3,
      now: number,
    ) => {
      const origin = secretionOrigins[secIdx];
      if (!origin) return;
      const baseColor = new THREE.Color(cfg.color);
      for (let i = 0; i < cfg.count; i++) {
        const slot = dropletCursor.current;
        dropletCursor.current = (dropletCursor.current + 1) % SECRETION_POOL_SIZE;
        const d = droplets[slot];
        d.active = true;
        d.startTime = now;
        // Per-droplet life jitter — slight overlap on fade-out so the cluster
        // dissolves into the bolus rather than vanishing in lockstep.
        d.lifetime = cfg.lifetime * (0.85 + Math.random() * 0.3);
        // Origin jitter so the spray doesn't look like rays from a single
        // point. ±3 mm in GLB-local metres.
        d.origin
          .copy(origin)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.006,
              (Math.random() - 0.5) * 0.006,
              (Math.random() - 0.5) * 0.006,
            ),
          );
        d.target.copy(bolusPos);
        d.arcUp = SECRETION_ARC_MIN + Math.random() * SECRETION_ARC_RAND;
        d.color.copy(baseColor);
        d.radius = cfg.radius * (0.8 + Math.random() * 0.4);
      }
    },
    [secretionOrigins, droplets],
  );

  useFrame((state, delta) => {
    const bolusMesh = bolusMeshRef.current;
    const secretionMesh = secretionMeshRef.current;
    if (!bolusMesh || !secretionMesh) return;

    const ready =
      digestiveEnabled && bolusEnabled && curve && waypoints.length >= 2 &&
      !useAnatomyStore.getState().explodeMode; // the gut isn't in its normal place
    if (!ready) {
      if (bolusMesh.visible) bolusMesh.visible = false;
      if (secretionMesh.visible) secretionMesh.visible = false;
      return;
    }
    if (!bolusMesh.visible) bolusMesh.visible = true;
    if (!secretionMesh.visible) secretionMesh.visible = true;

    // Clamp delta — tab-switch / breakpoints can spike it. 0.1 s ≈ 10 fps cap
    // on the integration step so the bolus can't teleport across phase
    // boundaries and skip a secretion trigger.
    const dt = Math.min(delta, 0.1);

    // Advance the cycle clock only when peristalsis is enabled. When the
    // user pauses peristalsis, the bolus freezes wherever it is (no
    // propulsion ⇒ no advancement). Wrap modulo TOTAL_CYCLE_SECONDS.
    if (peristalsisEnabled) {
      cycleClockRef.current += dt;
      if (cycleClockRef.current >= TOTAL_CYCLE_SECONDS) {
        cycleClockRef.current -= TOTAL_CYCLE_SECONDS;
        // Reset the entry-station memory so secretions can fire again next cycle.
        lastStationIdxRef.current = -1;
      }
    }
    const cycleT = cycleClockRef.current;

    // Act boundaries (cumulative).
    const T1 = INTRO_DESCEND_SECONDS;
    const T2 = T1 + INTRO_CHEW_SECONDS;
    const T3 = T2 + TRANSIT_SECONDS;
    const T4 = T3 + EXCRETION_SECONDS;

    // Per-frame outputs — bolus centre (GLB-local metres), cluster spread,
    // phase colour, material opacity, current station index (for secretion
    // triggers; -1 means "no trigger this frame").
    const center = tmpVec.set(0, 0, 0);
    let spread = PHASE_SPREAD.food;
    tmpColor.set(PHASE_COLORS.food);
    let opacity = 1;
    let currentStationIdx = -1;

    if (cycleT < T1) {
      // ── ACT 1: DESCEND — food falls from above the head into the mouth ──
      const f = T1 > 0 ? cycleT / T1 : 1;
      const start = tmpVec2
        .copy(mouthPos!)
        .add(new THREE.Vector3(0, INTRO_DESCEND_HEIGHT_M, 0));
      // y² eases the fall — fast at impact, like real gravity-falling food.
      const ef = f * f;
      center.copy(start).lerp(mouthPos!, ef);
      spread = PHASE_SPREAD.food * 0.7;
      tmpColor.set(PHASE_COLORS.food);
      opacity = Math.min(1, f * 2); // quick fade-in to soften the spawn
    } else if (cycleT < T2) {
      // ── ACT 2: CHEW — bolus jitters in mouth, saliva fires ──
      center.copy(mouthPos!);
      // Tiny wobble so the mouth-bolus visibly vibrates (mastication).
      const wobble = 0.002 * Math.sin(state.clock.elapsedTime * 20);
      center.x += wobble;
      spread = PHASE_SPREAD.food;
      tmpColor.set(PHASE_COLORS.food);
      opacity = 1;
      currentStationIdx = 0; // Mouth — triggers saliva exactly once per cycle
    } else if (cycleT < T3) {
      // ── ACT 3: JOURNEY — Catmull-Rom traversal, dwell-weighted ──
      const jt = TRANSIT_SECONDS > 0 ? (cycleT - T2) / TRANSIT_SECONDS : 1;
      const { u, segIdx } = dwellTtoCurveU(jt, dwellT);
      curve!.getPointAt(u, center);

      // Blend phase colour + spread between this segment's endpoints. If both
      // endpoints share a phase, no blend; otherwise lerp by segment-local frac.
      const wpA = waypoints[segIdx];
      const wpB = waypoints[Math.min(segIdx + 1, waypoints.length - 1)];
      const lo = dwellT[segIdx];
      const hi = dwellT[Math.min(segIdx + 1, waypoints.length - 1)];
      const lf = hi > lo ? Math.min(Math.max((jt - lo) / (hi - lo), 0), 1) : 0;
      const blend = wpA.phase === wpB.phase ? 0 : lf;
      colorA.set(PHASE_COLORS[wpA.phase]);
      colorB.set(PHASE_COLORS[wpB.phase]);
      tmpColor.copy(colorA).lerp(colorB, blend);
      spread =
        PHASE_SPREAD[wpA.phase] * (1 - blend) + PHASE_SPREAD[wpB.phase] * blend;
      opacity = 1;
      // Trigger station: whichever endpoint we're CLOSER to. Crossing the
      // midpoint flips currentStationIdx, which fires the new station's
      // secretions if any are configured for it.
      currentStationIdx = (lf < 0.5 ? wpA : wpB).stationIndex;
    } else if (cycleT < T4) {
      // ── ACT 4: EXCRETE — vertical drop below the last waypoint, fade out ──
      const f = EXCRETION_SECONDS > 0 ? (cycleT - T3) / EXCRETION_SECONDS : 1;
      // Slightly super-linear so the drop visually accelerates.
      const drop = EXCRETION_DROP_M * Math.pow(f, 1.5);
      center.copy(lastPos!).add(new THREE.Vector3(0, -drop, 0));
      spread = PHASE_SPREAD.feces;
      tmpColor.set(PHASE_COLORS.feces);
      // Hold full alpha for the first half of the drop, then fade out.
      opacity = f < 0.5 ? 1 : Math.max(0, 1 - (f - 0.5) * 2);
    } else {
      // ── ACT 5: IDLE — hide the bolus during the brief inter-cycle pause ──
      center.copy(HIDE_POS);
      spread = 0;
      opacity = 0;
    }

    // ── Secretion trigger: fires when the bolus enters a new station. ──
    // Guarded on peristalsisEnabled (no propulsion ⇒ no chemistry advancing)
    // and on the CHEW/JOURNEY window. Saliva fires the first time
    // currentStationIdx flips from -1 to 0 (CHEW start); subsequent stations
    // fire on every transition into them.
    const now = state.clock.elapsedTime;
    if (
      peristalsisEnabled &&
      cycleT >= T1 &&
      cycleT < T3 &&
      currentStationIdx >= 0 &&
      currentStationIdx !== lastStationIdxRef.current
    ) {
      const stationLabel = BOLUS_PATH[currentStationIdx].label;
      for (let i = 0; i < SECRETIONS.length; i++) {
        if (SECRETIONS[i].triggerStationLabel === stationLabel) {
          fireSecretion(SECRETIONS[i], i, center, now);
        }
      }
      lastStationIdxRef.current = currentStationIdx;
    }

    // ── Write bolus instance matrices + colours. ──
    // Material opacity is shared across instances (one bolus mass).
    if (bolusMat.opacity !== opacity) bolusMat.opacity = opacity;
    const beadScale = opacity > 0 ? BOLUS_RADIUS : 0;
    for (let i = 0; i < BOLUS_BEADS; i++) {
      const j = beadJitter[i];
      dummy.position.set(
        center.x + j.x * spread,
        center.y + j.y * spread,
        center.z + j.z * spread,
      );
      dummy.scale.setScalar(beadScale);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bolusMesh.setMatrixAt(i, dummy.matrix);
      bolusMesh.setColorAt(i, tmpColor);
    }
    bolusMesh.instanceMatrix.needsUpdate = true;
    if (bolusMesh.instanceColor) bolusMesh.instanceColor.needsUpdate = true;

    // ── Update secretion droplets. ──
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      if (!d.active) {
        // Inactive slot — keep parked.
        dummy.position.copy(HIDE_POS);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        secretionMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const age = now - d.startTime;
      const f = age / d.lifetime;
      if (f >= 1) {
        d.active = false;
        dummy.position.copy(HIDE_POS);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        secretionMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      // Arc from origin → target with a parabolic lift on Y (peaks at f=0.5).
      tmpVec.copy(d.origin).lerp(d.target, f);
      tmpVec.y += 4 * f * (1 - f) * d.arcUp;
      // Scale tapers to 0 in the back 40% of life — droplet "absorbs" into bolus.
      const sf = f < 0.6 ? 1 : Math.max(0, 1 - (f - 0.6) / 0.4);
      dummy.position.copy(tmpVec);
      dummy.scale.setScalar(d.radius * sf);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      secretionMesh.setMatrixAt(i, dummy.matrix);
      secretionMesh.setColorAt(i, d.color);
    }
    secretionMesh.instanceMatrix.needsUpdate = true;
    if (secretionMesh.instanceColor) secretionMesh.instanceColor.needsUpdate = true;
  });

  if (!curve || waypoints.length < 2) return null;

  return (
    <group
      name="food-bolus-particles"
      scale={AT_SCALE}
      rotation={AT_ROTATION}
      position={AT_POSITION}
    >
      <instancedMesh
        ref={bolusRefCb}
        args={[bolusGeom, bolusMat, BOLUS_BEADS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={secretionRefCb}
        args={[secretionGeom, secretionMat, SECRETION_POOL_SIZE]}
        frustumCulled={false}
      />
    </group>
  );
}
