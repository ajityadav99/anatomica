'use client';

import { useEffect, useMemo, useRef, useReducer } from 'react';
import type { CSSProperties } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  respiratoryPhase,
  o2Uptake,
  co2Release,
  lungFullness,
  isInhaling,
} from '@/lib/respiratoryCycle';

/**
 * ANATOMICA — Alveolar–capillary gas-exchange inset (Phase 17, physiology)
 *
 * A magnified, procedural micro-view of the respiratory membrane, sitting to
 * the LEFT of the body (the Nephron + Neuron insets occupy the right). Mirrors
 * those insets: grows in on a magScale ref, gates on the system being enabled
 * AND `alveolarInsetVisible`, and uses drei <Html> labels.
 *
 * What it shows:
 *   • An alveolus (translucent air sac) that gently inflates with the breath.
 *   • A pulmonary capillary with red blood cells flowing through it. Each RBC
 *     enters DEOXYGENATED (bluish) and leaves OXYGENATED (red) — the colour
 *     shift IS the gas exchange.
 *   • O₂ particles (red) diffusing DOWN from the alveolar air into the blood.
 *   • CO₂ particles (teal) diffusing UP from the blood into the alveolus to be
 *     exhaled.
 *
 * Everything is paced by lib/respiratoryCycle.ts on the same clock as the
 * lungs' tidal motion, so O₂ uptake surges on inhalation and CO₂ release on
 * exhalation. The O₂/CO₂ swap is gated on `oxygenExchangeEnabled`; when off,
 * the static anatomy still shows.
 */

// ─── INSET PLACEMENT (left of body, chest height) ───────────────────
const ORIGIN_X = -105;
const ORIGIN_Y = 40;
const ORIGIN_Z = 0;

// ─── GEOMETRY LAYOUT (inset-local units, ~cm) ───────────────────────
const ALV_CENTER = new THREE.Vector3(0, 11, 0);
const ALV_RADIUS = 14;
const CAP_Y = -7; // capillary centreline height
const CAP_Z = 2;
const CAP_X0 = -19;
const CAP_X1 = 19;
const CAP_RADIUS = 3.4;

const O2_COUNT = 18;
const CO2_COUNT = 16;
const RBC_COUNT = 5;

const O2_COLOR = '#ff2436';
const CO2_COLOR = '#23c9c9';
const RBC_DEOXY = '#5a63c8';
const RBC_OXY = '#ff2436';

interface Crossing {
  start: THREE.Vector3;
  end: THREE.Vector3;
  phase: number; // initial progress 0..1
  speed: number; // per-second base rate
}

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

export default function AlveolarExchangeInset() {
  const enabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'respiratory')?.enabled ?? false,
  );
  const insetVisible = useAnatomyStore((s) => s.alveolarInsetVisible);
  const exchangeEnabled = useAnatomyStore((s) => s.oxygenExchangeEnabled);

  // Lightweight 4 Hz tick so the inhale/exhale status label tracks the breath
  // (the 3-D animation itself runs in useFrame; this only refreshes the text).
  const [, tick] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!enabled || !insetVisible) return;
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [enabled, insetVisible]);

  // Pulmonary capillary centreline — a genuine 3D path: it bows FORWARD (+Z)
  // and dips in the middle, with both ends rising and receding (−Z) behind the
  // alveolus. This gives the vessel (and the red cells that follow it) real
  // depth instead of lying flat in a single plane.
  const capCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(CAP_X0, CAP_Y + 3, -CAP_Z - 8),
          new THREE.Vector3(CAP_X0 * 0.5, CAP_Y - 3, CAP_Z),
          new THREE.Vector3(0, CAP_Y, CAP_Z + 4),
          new THREE.Vector3(CAP_X1 * 0.5, CAP_Y - 3, CAP_Z),
          new THREE.Vector3(CAP_X1, CAP_Y + 3, -CAP_Z - 8),
        ],
        false,
        'catmullrom',
        0.5,
      ),
    [],
  );

  // ── Crossing-path particle specs (stable across renders) ──────────
  // Each crossing is anchored to a point sampled on the 3D capillary in the
  // central exchange zone (u≈0.3–0.7), so O₂/CO₂ hop between the alveolus and
  // the vessel at the vessel's true depth — the diffusion reads in 3D.
  const { o2, co2 } = useMemo(() => {
    const rnd = mulberry32(20260524);
    const o2: Crossing[] = [];
    for (let i = 0; i < O2_COUNT; i++) {
      const cp = capCurve.getPointAt(0.3 + rnd() * 0.4);
      const bloodTop = new THREE.Vector3(cp.x, cp.y + CAP_RADIUS * 0.9, cp.z);
      o2.push({
        // start on the alveolus lower surface (above & behind the vessel point)
        start: new THREE.Vector3(
          cp.x * 0.7,
          ALV_CENTER.y - ALV_RADIUS * 0.55 - rnd() * 3,
          cp.z * 0.6,
        ),
        end: bloodTop,
        phase: rnd(),
        speed: 0.5 + rnd() * 0.3,
      });
    }
    const co2: Crossing[] = [];
    for (let i = 0; i < CO2_COUNT; i++) {
      const cp = capCurve.getPointAt(0.3 + rnd() * 0.4);
      const bloodTop = new THREE.Vector3(cp.x, cp.y + CAP_RADIUS * 0.9, cp.z);
      co2.push({
        // start on the capillary top, end high in / above the alveolus (exhaled)
        start: bloodTop,
        end: new THREE.Vector3(
          cp.x * 0.4,
          ALV_CENTER.y + ALV_RADIUS * 0.7 + rnd() * 6,
          cp.z * 0.4,
        ),
        phase: rnd(),
        speed: 0.45 + rnd() * 0.3,
      });
    }
    return { o2, co2 };
  }, [capCurve]);

  // RBC initial progress along the capillary (looping left→right).
  const rbcPhase = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < RBC_COUNT; i++) out.push(i / RBC_COUNT);
    return out;
  }, []);

  // Mutable progress arrays (advanced each frame).
  const o2U = useRef<Float32Array>(new Float32Array(O2_COUNT));
  const co2U = useRef<Float32Array>(new Float32Array(CO2_COUNT));
  const rbcU = useRef<Float32Array>(new Float32Array(RBC_COUNT));
  useEffect(() => {
    o2.forEach((p, i) => (o2U.current[i] = p.phase));
    co2.forEach((p, i) => (co2U.current[i] = p.phase));
    rbcPhase.forEach((p, i) => (rbcU.current[i] = p));
  }, [o2, co2, rbcPhase]);

  // ── Geometry + materials (cached) ─────────────────────────────────
  const alveolusGeo = useMemo(() => new THREE.SphereGeometry(ALV_RADIUS, 32, 24), []);
  const sacGeo = useMemo(() => new THREE.SphereGeometry(ALV_RADIUS * 0.5, 20, 16), []);
  const capGeo = useMemo(
    () => new THREE.TubeGeometry(capCurve, 64, CAP_RADIUS, 20, false),
    [capCurve],
  );
  const dotGeo = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  const rbcGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(2.4, 16, 12);
    g.scale(1, 0.42, 1); // biconcave-ish disc
    return g;
  }, []);

  const alveolusMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f6cccc'),
        transparent: true,
        opacity: 0.22,
        roughness: 0.4,
        transmission: 0.6,
        thickness: 2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [],
  );
  const capMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#c45b5b'),
        transparent: true,
        opacity: 0.32,
        roughness: 0.35,
        transmission: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [],
  );
  const o2Mat = useMemo(() => new THREE.MeshBasicMaterial({ color: O2_COLOR, toneMapped: false }), []);
  const co2Mat = useMemo(() => new THREE.MeshBasicMaterial({ color: CO2_COLOR, toneMapped: false }), []);
  const rbcMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);

  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const alveolusGroupRef = useRef<THREE.Group>(null);
  const o2Ref = useRef<THREE.InstancedMesh>(null);
  const co2Ref = useRef<THREE.InstancedMesh>(null);
  const rbcRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpV = useMemo(() => new THREE.Vector3(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const colDeoxy = useMemo(() => new THREE.Color(RBC_DEOXY), []);
  const colOxy = useMemo(() => new THREE.Color(RBC_OXY), []);

  // Grow-in scale (matches the neuron/nephron insets' feel).
  const magScale = useRef(0);

  // Seed RBC colours so instanceColor exists.
  useEffect(() => {
    const mesh = rbcRef.current;
    if (!mesh) return;
    for (let i = 0; i < RBC_COUNT; i++) mesh.setColorAt(i, colDeoxy);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [colDeoxy]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;

    // Animate the magnify-in / shrink-out.
    const target = enabled && insetVisible ? 1 : 0;
    magScale.current += (target - magScale.current) * Math.min(delta * 5, 1);
    g.scale.setScalar(magScale.current);
    g.visible = magScale.current > 0.01;
    if (!g.visible) return;

    const t = state.clock.elapsedTime;
    // Gentle turntable sway on the GEOMETRY (labels live outside this group, so
    // they stay put and readable). Rocking the scene reveals the forward-bowing
    // capillary and the tumbling discs as clearly three-dimensional.
    const spin = spinRef.current;
    if (spin) {
      spin.rotation.y = Math.sin(t * 0.4) * 0.5;
      spin.rotation.x = Math.sin(t * 0.27) * 0.12;
    }

    const dt = Math.min(delta, 0.05);
    const phase = respiratoryPhase(Date.now() * 0.001);
    const full = lungFullness(phase);
    const o2Rate = o2Uptake(phase);
    const co2Rate = co2Release(phase);

    // Alveolus inflates with the breath.
    if (alveolusGroupRef.current) {
      alveolusGroupRef.current.scale.setScalar(1 + full * 0.05);
    }

    // ── O₂: alveolus → blood, speed scaled by uptake ────────────────
    const o2Mesh = o2Ref.current;
    if (o2Mesh) {
      for (let i = 0; i < O2_COUNT; i++) {
        const spec = o2[i];
        let u = o2U.current[i];
        // freeze when exchange off
        if (exchangeEnabled) u = (u + spec.speed * o2Rate * dt) % 1;
        o2U.current[i] = u;
        tmpV.copy(spec.start).lerp(spec.end, u);
        dummy.position.copy(tmpV);
        // fade in/out at the membrane crossing (0 at ends, full mid-path)
        const s = exchangeEnabled ? Math.sin(u * Math.PI) * (0.5 + o2Rate * 0.6) : 0;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        o2Mesh.setMatrixAt(i, dummy.matrix);
      }
      o2Mesh.instanceMatrix.needsUpdate = true;
    }

    // ── CO₂: blood → alveolus, speed scaled by release ──────────────
    const co2Mesh = co2Ref.current;
    if (co2Mesh) {
      for (let i = 0; i < CO2_COUNT; i++) {
        const spec = co2[i];
        let u = co2U.current[i];
        if (exchangeEnabled) u = (u + spec.speed * co2Rate * dt) % 1;
        co2U.current[i] = u;
        tmpV.copy(spec.start).lerp(spec.end, u);
        dummy.position.copy(tmpV);
        const s = exchangeEnabled ? Math.sin(u * Math.PI) * (0.45 + co2Rate * 0.6) : 0;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        co2Mesh.setMatrixAt(i, dummy.matrix);
      }
      co2Mesh.instanceMatrix.needsUpdate = true;
    }

    // ── RBCs: flow along the 3D capillary, deoxy → oxy across the zone ──
    const rbcMesh = rbcRef.current;
    if (rbcMesh) {
      for (let i = 0; i < RBC_COUNT; i++) {
        let u = rbcU.current[i];
        u = (u + 0.12 * dt) % 1; // steady ~8 s transit
        rbcU.current[i] = u;
        // ride the capillary's true 3D centreline (depth varies along it)
        dummy.position.copy(capCurve.getPointAt(u));
        // gentle, per-cell tumble so the biconcave disc reads as a 3D body
        // rather than an edge-on line as it travels.
        dummy.rotation.set(t * 0.9 + i * 1.1, t * 0.7 + i * 2.3, t * 0.5 + i * 0.7);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        rbcMesh.setMatrixAt(i, dummy.matrix);
        // Oxygenation rises as the cell passes the exchange zone (u 0.3→0.7).
        const ox = Math.min(Math.max((u - 0.3) / 0.4, 0), 1);
        tmpColor.copy(colDeoxy).lerp(colOxy, ox);
        rbcMesh.setColorAt(i, tmpColor);
      }
      rbcMesh.instanceMatrix.needsUpdate = true;
      if (rbcMesh.instanceColor) rbcMesh.instanceColor.needsUpdate = true;
    }
  });

  if (!enabled) return null;

  const breathLabel = exchangeEnabled
    ? isInhaling(respiratoryPhase(Date.now() * 0.001))
      ? 'Inhaling — O₂ uptake high'
      : 'Exhaling — CO₂ release high'
    : 'Exchange paused';

  return (
    <group ref={groupRef} position={[ORIGIN_X, ORIGIN_Y, ORIGIN_Z]} scale={0}>
      {/* Turntable group — the 3D anatomy sways gently to reveal its depth.
          Labels are intentionally OUTSIDE this group so they stay anchored. */}
      <group ref={spinRef}>
        {/* Alveolus + accessory sacs (inflate with the breath) */}
        <group ref={alveolusGroupRef}>
          <mesh geometry={alveolusGeo} material={alveolusMat} position={ALV_CENTER.toArray()} />
          <mesh geometry={sacGeo} material={alveolusMat} position={[-ALV_RADIUS * 0.9, ALV_CENTER.y + 6, -3]} />
          <mesh geometry={sacGeo} material={alveolusMat} position={[ALV_RADIUS * 0.9, ALV_CENTER.y + 5, -2]} />
        </group>

        {/* Pulmonary capillary (3D weaving tube) */}
        <mesh geometry={capGeo} material={capMat} />

        {/* Particles + cells */}
        <instancedMesh ref={o2Ref} args={[dotGeo, o2Mat, O2_COUNT]} frustumCulled={false} />
        <instancedMesh ref={co2Ref} args={[dotGeo, co2Mat, CO2_COUNT]} frustumCulled={false} />
        <instancedMesh ref={rbcRef} args={[rbcGeo, rbcMat, RBC_COUNT]} frustumCulled={false} />
      </group>

      {/* Labels (anchored outside the turntable group so they stay readable) */}
      {insetVisible && (
        <>
          <Html position={[0, ALV_CENTER.y + ALV_RADIUS + 6, 0]} center distanceFactor={70}>
            <div style={labelStyle('#f6cccc')}>Alveolus (air sac)</div>
          </Html>
          <Html position={[CAP_X1 + 6, CAP_Y - 1, 0]} center distanceFactor={70}>
            <div style={labelStyle('#c45b5b')}>Pulmonary capillary</div>
          </Html>
          <Html position={[CAP_X0 - 8, CAP_Y + 4, 0]} center distanceFactor={70}>
            <div style={labelStyle('#ff8a93')}>Red blood cell</div>
          </Html>
          <Html position={[-9, 1, 0]} center distanceFactor={60}>
            <div style={chipStyle(O2_COLOR)}>O₂ in →</div>
          </Html>
          <Html position={[10, 4, 0]} center distanceFactor={60}>
            <div style={chipStyle(CO2_COLOR)}>← CO₂ out</div>
          </Html>
          <Html position={[0, CAP_Y - 10, 0]} center distanceFactor={80}>
            <div style={captionStyle}>
              <strong>Respiratory membrane</strong> — O₂ diffuses into the blood,
              CO₂ diffuses out. The red blood cell enters blue and leaves red.
              <br />
              <span style={{ color: '#9fb0c8' }}>{breathLabel}</span>
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

// ─── label styles ───────────────────────────────────────────────────
function labelStyle(accent: string): CSSProperties {
  return {
    padding: '2px 7px',
    borderRadius: 6,
    background: 'rgba(13,21,37,0.85)',
    border: `1px solid ${accent}55`,
    color: '#e6edf6',
    fontSize: 11,
    fontWeight: 600,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
  };
}
function chipStyle(accent: string): CSSProperties {
  return {
    padding: '1px 6px',
    borderRadius: 10,
    background: 'rgba(13,21,37,0.85)', // dark, so it reads on both backgrounds
    border: `1px solid ${accent}`,
    color: accent,
    fontSize: 10,
    fontWeight: 700,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
  };
}
const captionStyle: CSSProperties = {
  maxWidth: 220,
  textAlign: 'center',
  padding: '5px 9px',
  borderRadius: 8,
  background: 'rgba(13,21,37,0.88)',
  border: '1px solid #1e293b',
  color: '#cdd8e6',
  fontSize: 10,
  lineHeight: 1.4,
  pointerEvents: 'none',
};
