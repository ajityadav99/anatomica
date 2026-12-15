// ─── ANATOMICA — Lymphatic Vessels (Phase 7 supplement) ──────────────────────
//
// Generates lymphatic vessel geometry as procedural swept tubes, because no
// open-source 3-D model of lymphatic vessels exists in the Z-Anatomy coordinate
// frame (or any CC-licensed frame that can be puzzle-fit without reprojection).
//
// Vessels generated:
//   1. Cisterna chyli          — sac-like reservoir at L1–L2
//   2. Thoracic duct           — cisterna chyli → left venous angle (T12 → C7)
//   3. Right lymphatic duct    — right jugular/subclavian trunks → right venous angle
//   4. Left jugular trunk      — left cervical nodes → thoracic duct terminus
//   5. Right jugular trunk     — right cervical nodes → right lymphatic duct
//   6. Left subclavian trunk   — left axillary nodes → thoracic duct terminus
//   7. Right subclavian trunk  — right axillary nodes → right lymphatic duct
//   8. Left bronchomediastinal trunk  — mediastinal nodes → thoracic duct
//   9. Right bronchomediastinal trunk — mediastinal nodes → right lymphatic duct
//  10. Intestinal trunk        — mesenteric nodes → cisterna chyli
//  11. Left lumbar trunk       — left iliac/inguinal nodes → cisterna chyli
//  12. Right lumbar trunk      — right iliac/inguinal nodes → cisterna chyli
//
// Coordinate frame: Z-Anatomy metres, Y-up, patient right = −X, patient
// left = +X (same as every other Anatomica asset: e.g. the left subclavian
// vein in circulatory/veins.glb sits at x ≈ +0.05 m).  AT_POSITION = [0, −92.3, 0] cm in the render frame,
// so render-cm Y = (ZAnat_Y − 0.923) × 100.
//
// Anatomical reference for waypoints (gross anatomy texts + Z-Anatomy node bbox):
//   Cisterna chyli:  Z-Anatomy Y ≈ 0.94–0.98 m  (L1–L2, ~1–5 cm right of midline)
//   Diaphragm (T12): Z-Anatomy Y ≈ 1.02 m
//   T8 level:        Z-Anatomy Y ≈ 1.12 m
//   T4 (carina):     Z-Anatomy Y ≈ 1.24 m
//   T1/C7 (thoracic duct terminus): Z-Anatomy Y ≈ 1.38–1.40 m
//   Right venous angle: Z-Anatomy Y ≈ 1.38–1.40 m  (X ≈ −0.025 m)
//   Left venous angle:  Z-Anatomy Y ≈ 1.38–1.40 m  (X ≈ +0.025 m)
//
// Output: public/models/lymphatic/vessels.glb  (Draco-compressed)
//
// Usage:  node tools/preprocess-lymphatic-vessels.mjs

import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const OUT_DIR = resolve('public/models/lymphatic');
mkdirSync(OUT_DIR, { recursive: true });

// ─── GEOMETRY HELPERS ────────────────────────────────────────────────────────

function _sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function _norm(a) { const L = Math.hypot(a[0],a[1],a[2]) || 1; return [a[0]/L, a[1]/L, a[2]/L]; }
function _cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function _dot(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }

/**
 * Generate a swept-tube mesh from a centerline polyline.
 * @param {Array<[number,number,number]>} centerline  Array of 3-D points (Z-Anatomy metres).
 * @param {number[]} radii                            Radius (metres) at each centerline point.
 * @param {number} segments                           Circumferential polygon count.
 * @param {boolean} capEnds                           Close both ends with flat caps.
 */
function generateSweptTube(centerline, radii, segments = 16, capEnds = true) {
  const N = centerline.length;
  const M = segments;
  const ringVerts = N * M;
  const capCount  = capEnds ? 2 : 0;
  const positions = new Float32Array((ringVerts + capCount) * 3);
  const normals   = new Float32Array((ringVerts + capCount) * 3);
  const triCount  = (N - 1) * M * 2 + (capEnds ? M * 2 : 0);
  const indices   = new Uint32Array(triCount * 3);

  // Build ring vertices.
  for (let i = 0; i < N; i++) {
    const c = centerline[i];
    const tRaw = i < N - 1
      ? _sub(centerline[i + 1], c)
      : _sub(c, centerline[i - 1]);
    const t  = _norm(tRaw);
    let up   = [0, 1, 0];
    if (Math.abs(_dot(up, t)) > 0.95) up = [1, 0, 0];
    const bv = _norm(_cross(up, t));
    const nv = _norm(_cross(t, bv));
    const r  = radii[i];
    for (let j = 0; j < M; j++) {
      const ang = (j / M) * Math.PI * 2;
      const cs  = Math.cos(ang), sn = Math.sin(ang);
      const dx  = cs * bv[0] + sn * nv[0];
      const dy  = cs * bv[1] + sn * nv[1];
      const dz  = cs * bv[2] + sn * nv[2];
      const idx = (i * M + j) * 3;
      positions[idx]     = c[0] + r * dx;
      positions[idx + 1] = c[1] + r * dy;
      positions[idx + 2] = c[2] + r * dz;
      normals[idx]       = dx;
      normals[idx + 1]   = dy;
      normals[idx + 2]   = dz;
    }
  }

  // Side quads. Every triangle (caps included) is wound counter-clockwise
  // seen from outside, so its face normal agrees with the outward vertex
  // normals above (the ring angle runs from bv toward nv, and bv × nv = t,
  // so (a, d, c) faces outward).
  let w = 0;
  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * M + j,          b = i * M + ((j + 1) % M);
      const c = (i + 1) * M + j,    d = (i + 1) * M + ((j + 1) % M);
      indices[w++] = a; indices[w++] = d; indices[w++] = c;
      indices[w++] = a; indices[w++] = b; indices[w++] = d;
    }
  }

  // End caps (flat discs).
  if (capEnds) {
    // Top cap — at centerline[0], normal pointing away from centerline[1].
    const tTop   = _norm(_sub(centerline[0], centerline[1]));
    const topIdx = ringVerts;
    positions[topIdx * 3]     = centerline[0][0];
    positions[topIdx * 3 + 1] = centerline[0][1];
    positions[topIdx * 3 + 2] = centerline[0][2];
    normals[topIdx * 3]       = tTop[0];
    normals[topIdx * 3 + 1]   = tTop[1];
    normals[topIdx * 3 + 2]   = tTop[2];
    for (let j = 0; j < M; j++) {
      const a = j, b = (j + 1) % M;
      indices[w++] = topIdx; indices[w++] = b; indices[w++] = a;
    }

    // Bottom cap — at centerline[N-1], normal pointing away from centerline[N-2].
    const tBot   = _norm(_sub(centerline[N - 1], centerline[N - 2]));
    const botIdx = ringVerts + 1;
    positions[botIdx * 3]     = centerline[N - 1][0];
    positions[botIdx * 3 + 1] = centerline[N - 1][1];
    positions[botIdx * 3 + 2] = centerline[N - 1][2];
    normals[botIdx * 3]       = tBot[0];
    normals[botIdx * 3 + 1]   = tBot[1];
    normals[botIdx * 3 + 2]   = tBot[2];
    const lastRing = (N - 1) * M;
    for (let j = 0; j < M; j++) {
      const a = lastRing + j, b = lastRing + ((j + 1) % M);
      indices[w++] = botIdx; indices[w++] = a; indices[w++] = b;
    }
  }

  return { positions, normals, indices };
}

/**
 * Catmull-Rom subdivision — smooth a coarse polyline into `steps` intermediate
 * points per segment so the tube bends gracefully.
 */
function catmullRom(pts, steps = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t  = s / steps;
      const t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2*p1[0]) + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
        0.5 * ((2*p1[1]) + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3),
        0.5 * ((2*p1[2]) + (-p0[2]+p2[2])*t + (2*p0[2]-5*p1[2]+4*p2[2]-p3[2])*t2 + (-p0[2]+3*p1[2]-3*p2[2]+p3[2])*t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Linearly interpolate radii to match a subdivided centerline length. */
function interpRadii(controlRadii, targetLen) {
  const src   = controlRadii;
  const N     = src.length;
  const out   = new Array(targetLen);
  for (let i = 0; i < targetLen; i++) {
    const t  = i / (targetLen - 1) * (N - 1);
    const lo = Math.min(Math.floor(t), N - 2);
    const f  = t - lo;
    out[i]   = src[lo] * (1 - f) + src[lo + 1] * f;
  }
  return out;
}

// ─── GLB WRITER ──────────────────────────────────────────────────────────────

function addTubeToScene({ doc, scene, buffer, name, classifier, centerline, radii, segments }) {
  const smoothLine = catmullRom(centerline, 10);
  const smoothRadii = interpRadii(radii, smoothLine.length);
  const geom = generateSweptTube(smoothLine, smoothRadii, segments, true);

  const mesh = doc.createMesh(`${name}.mesh`);
  const prim = doc.createPrimitive().setMode(4); // TRIANGLES
  prim.setAttribute('POSITION',
    doc.createAccessor().setType('VEC3').setArray(geom.positions).setBuffer(buffer));
  prim.setAttribute('NORMAL',
    doc.createAccessor().setType('VEC3').setArray(geom.normals).setBuffer(buffer));
  prim.setIndices(
    doc.createAccessor().setType('SCALAR').setArray(geom.indices).setBuffer(buffer));
  mesh.addPrimitive(prim);

  // GLB subgroup name format: "<Label> - <classifier>" so the runtime classifier
  // in LymphaticSystem.tsx can read the suffix and assign region='vessels'.
  const groupNode = doc
    .createNode(`${name} - ${classifier}`)
    .setMatrix(mat4.create());
  groupNode.setExtras({ ...groupNode.getExtras(), name: `${name} - ${classifier}` });
  scene.addChild(groupNode);

  const meshNode = doc.createNode(name).setMesh(mesh).setMatrix(mat4.create());
  meshNode.setExtras({ ...meshNode.getExtras(), name });
  groupNode.addChild(meshNode);

  console.log(
    `  + "${name} - ${classifier}": ` +
    `${(geom.positions.length / 3) | 0} verts, ${(geom.indices.length / 3) | 0} tris`,
  );
}

// ─── VESSEL DEFINITIONS ──────────────────────────────────────────────────────
//
// All coordinates in Z-Anatomy metres (Y-up, patient right = −X).
// Radii in metres.  Vessels are midline or slightly lateral per anatomy.
//
// Key Y levels (Z-Anatomy metres → render cm from pelvis):
//   0.923 m  →   0 cm  (pelvis / AT_POSITION reference)
//   0.95  m  →  +2.7 cm
//   1.00  m  →  +7.7 cm  (L1)
//   1.05  m  → +12.7 cm  (T12/diaphragm)
//   1.12  m  → +19.7 cm  (T8)
//   1.20  m  → +27.7 cm  (T5)
//   1.28  m  → +35.7 cm  (T2)
//   1.38  m  → +45.7 cm  (C7 — left/right venous angles)
//   1.42  m  → +49.7 cm  (C5 — jugular trunks' origin)

// Shared terminus points
const LEFT_VENOUS_ANGLE  = [ 0.025, 1.39, 0.015]; // left subclavian/jugular vein junction
const RIGHT_VENOUS_ANGLE = [-0.025, 1.39, 0.015]; // right subclavian/jugular vein junction

const VESSELS = [

  // ── 1. Cisterna chyli ─────────────────────────────────────────────────────
  // Sac-shaped → approximated as a short, fat cylinder just right of L1.
  {
    name: 'Cisterna chyli',
    classifier: 'vessels',
    segments: 20,
    control: [
      [-0.010, 0.930, 0.010],
      [-0.008, 0.950, 0.012],
      [-0.005, 0.970, 0.015],
      [-0.008, 0.990, 0.012],
      [-0.010, 1.005, 0.010],
    ],
    radii: [0.006, 0.010, 0.013, 0.010, 0.006],
  },

  // ── 2. Thoracic duct ──────────────────────────────────────────────────────
  // Longest lymphatic vessel: cisterna chyli (L1) → left venous angle (C7/T1).
  // Runs in posterior mediastinum, crosses midline to left at T5 level.
  {
    name: 'Thoracic duct',
    classifier: 'vessels',
    segments: 16,
    control: [
      [-0.008, 1.005, 0.012],   // exits cisterna chyli
      [-0.005, 1.025, 0.010],   // T12 — enters thoracic inlet through aortic hiatus
      [-0.003, 1.060, 0.005],   // T10
      [-0.002, 1.090, 0.002],   // T8  — still right of midline
      [ 0.000, 1.120, 0.000],   // T6  — crossing midline
      [ 0.005, 1.155, -0.002],  // T4/5 — now left of midline
      [ 0.012, 1.200, -0.005],  // T2/3
      [ 0.018, 1.250, -0.005],  // T1
      [ 0.022, 1.300, 0.000],   // C7 — arch begins
      [ 0.025, 1.350, 0.010],   // arching over left subclavian
      LEFT_VENOUS_ANGLE,        // terminus: left venous angle
    ],
    radii: [0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.003],
  },

  // ── 3. Right lymphatic duct ───────────────────────────────────────────────
  // Very short (~1 cm) — drains right upper body quadrant into right venous angle.
  {
    name: 'Right lymphatic duct',
    classifier: 'vessels',
    segments: 14,
    control: [
      [-0.020, 1.360, 0.005],   // confluence of right jugular + subclavian + broncho-med trunks
      [-0.022, 1.375, 0.010],
      RIGHT_VENOUS_ANGLE,
    ],
    radii: [0.003, 0.003, 0.003],
  },

  // ── 4. Left jugular trunk ─────────────────────────────────────────────────
  // Drains left cervical nodes into the thoracic duct near its terminus.
  {
    name: 'Left jugular trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [ 0.012, 1.430, 0.010],   // left deep cervical nodes (C3 level)
      [ 0.018, 1.400, 0.010],
      [ 0.023, 1.390, 0.012],
      LEFT_VENOUS_ANGLE,
    ],
    radii: [0.002, 0.002, 0.002, 0.002],
  },

  // ── 5. Right jugular trunk ────────────────────────────────────────────────
  {
    name: 'Right jugular trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [-0.012, 1.430, 0.010],    // right deep cervical nodes
      [-0.018, 1.400, 0.010],
      [-0.022, 1.375, 0.010],
      RIGHT_VENOUS_ANGLE,
    ],
    radii: [0.002, 0.002, 0.002, 0.002],
  },

  // ── 6. Left subclavian trunk ──────────────────────────────────────────────
  // Drains left axillary nodes.
  {
    name: 'Left subclavian trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [ 0.060, 1.380, 0.015],   // left axillary apex
      [ 0.045, 1.385, 0.012],
      [ 0.030, 1.390, 0.012],
      LEFT_VENOUS_ANGLE,
    ],
    radii: [0.002, 0.002, 0.0025, 0.002],
  },

  // ── 7. Right subclavian trunk ─────────────────────────────────────────────
  {
    name: 'Right subclavian trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [-0.060, 1.380, 0.015],    // right axillary apex
      [-0.045, 1.385, 0.012],
      [-0.030, 1.390, 0.012],
      RIGHT_VENOUS_ANGLE,
    ],
    radii: [0.002, 0.002, 0.0025, 0.002],
  },

  // ── 8. Left bronchomediastinal trunk ─────────────────────────────────────
  // Drains left lung, left mediastinal nodes.
  {
    name: 'Left bronchomediastinal trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [ 0.020, 1.200, -0.005],  // left hilar nodes (~T5)
      [ 0.020, 1.270, -0.003],
      [ 0.022, 1.330, 0.000],
      [ 0.024, 1.370, 0.008],
      LEFT_VENOUS_ANGLE,
    ],
    radii: [0.002, 0.002, 0.002, 0.002, 0.002],
  },

  // ── 9. Right bronchomediastinal trunk ────────────────────────────────────
  {
    name: 'Right bronchomediastinal trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [-0.020, 1.200, -0.005],   // right hilar nodes (~T5)
      [-0.020, 1.270, -0.003],
      [-0.020, 1.340, 0.003],
      [-0.020, 1.365, 0.008],
      RIGHT_VENOUS_ANGLE,
    ],
    radii: [0.002, 0.002, 0.002, 0.002, 0.002],
  },

  // ── 10. Intestinal trunk ──────────────────────────────────────────────────
  // Drains mesenteric nodes upward into the cisterna chyli.
  {
    name: 'Intestinal trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [0.005, 0.870, 0.020],    // superior mesenteric root (~L3)
      [0.002, 0.900, 0.018],
      [-0.002, 0.930, 0.015],
      [-0.008, 0.960, 0.012],
      [-0.008, 0.990, 0.012],   // into cisterna chyli
    ],
    radii: [0.002, 0.0025, 0.003, 0.003, 0.003],
  },

  // ── 11. Left lumbar trunk ─────────────────────────────────────────────────
  // Drains left iliac / inguinal nodes into cisterna chyli.
  {
    name: 'Left lumbar trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [ 0.025, 0.760, 0.005],   // left common iliac nodes (~L5)
      [ 0.018, 0.820, 0.008],
      [ 0.010, 0.870, 0.010],
      [-0.002, 0.920, 0.012],   // crosses behind the aorta
      [-0.008, 0.950, 0.012],   // cisterna chyli left entry
    ],
    radii: [0.002, 0.0025, 0.003, 0.003, 0.003],
  },

  // ── 12. Right lumbar trunk ────────────────────────────────────────────────
  {
    name: 'Right lumbar trunk',
    classifier: 'vessels',
    segments: 12,
    control: [
      [-0.025, 0.760, 0.005],   // right common iliac nodes (~L5)
      [-0.020, 0.820, 0.008],
      [-0.015, 0.870, 0.010],
      [-0.012, 0.920, 0.012],
      [-0.010, 0.950, 0.012],   // cisterna chyli right entry
    ],
    radii: [0.002, 0.0025, 0.003, 0.003, 0.003],
  },

];

// ─── BUILD + WRITE ───────────────────────────────────────────────────────────

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.encoder': dracoEnc, 'draco3d.decoder': dracoDec });

const doc    = new Document();
const buffer = doc.createBuffer();
const scene  = doc.createScene('Anatomica Lymphatic Vessels');
doc.getRoot().setDefaultScene(scene);

console.log('Building lymphatic vessel geometry...');

for (const v of VESSELS) {
  addTubeToScene({
    doc,
    scene,
    buffer,
    name:       v.name,
    classifier: v.classifier,
    centerline: v.control,
    radii:      v.radii,
    segments:   v.segments,
  });
}

await doc.transform(prune({ keepLeaves: false }), dedup());
doc.createExtension(KHRDracoMeshCompression).setRequired(true);

const outPath = `${OUT_DIR}/vessels.glb`;
await io.write(outPath, doc);
console.log(`\nWrote ${outPath}`);
console.log('Done.');
