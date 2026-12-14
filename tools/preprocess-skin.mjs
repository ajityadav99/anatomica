// Builds the male skin envelope (plus a modesty underwear shell) from
// Z-Anatomy's "Regions of human body" surface model, so the skin sits
// exactly on the same cadaver as the skeleton, muscles and organs.
//
// Source: "Regions of human body100.fbx" — Z-Anatomy PC-Version
//   https://github.com/LluisV/Z-Anatomy  (Resources/Models/FBX/)
//   License: CC BY-SA 4.0
// Download it to tools/.cache/RegionsOfHumanBody100.fbx before running.
//
// The FBX is read with three.js' FBXLoader (no FBX2glTF needed). FBXLoader
// returns centimetres in the same axes that FBX2glTF gives in metres, so
// positions are divided by 100 and the app's usual AT_SCALE / AT_POSITION
// transform places the skin, exactly like every other system.
//
// Output: public/models/skin/male.glb with three meshes
//   skin       — whole body surface (no hair, no label markers, no genitals)
//   genitals   — the urogenital region, hidden while modesty mode is on
//   underwear  — a simple brief: the hip/groin skin kept a few millimetres
//                outside the body; over the genital area the surface is
//                relaxed into a smooth membrane with a gentle pouch, so no
//                anatomical detail shows through
//
// Usage:  node tools/preprocess-skin.mjs

import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

globalThis.self ??= globalThis; // FBXLoader expects a browser-ish global

const INPUT = resolve('tools/.cache/RegionsOfHumanBody100.fbx');
const OUT_DIR = resolve('public/models/skin');
const OUT = `${OUT_DIR}/male.glb`;

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  process.exit(1);
}
mkdirSync(OUT_DIR, { recursive: true });

// ── Load ───────────────────────────────────────────────────────────────
const buf = readFileSync(INPUT);
const root = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
root.updateMatrixWorld(true);

// ── Classify meshes ────────────────────────────────────────────────────
const hasAncestor = (o, re) => { for (let p = o.parent; p; p = p.parent) if (re.test(p.name)) return true; return false; };
const isMarker = (o) => /j$/.test(o.name) || o.geometry.attributes.position.count <= 64; // Z-Anatomy label probes
const isHair = (o) => hasAncestor(o, /^Hairsg$/);
const isGenital = (o) => /^Urogenital_region[lr]$/.test(o.name);
// Only lower-body regions can become underwear (keeps the hanging hands out).
const underwearCandidate = (o) =>
  hasAncestor(o, /^Regions_of_(lower_limb|abdomen|perineum|back)g$/);

// World-space, position-only, non-indexed triangles (centimetres).
function bakedGeometry(o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', o.geometry.attributes.position.clone());
  g.applyMatrix4(o.matrixWorld);
  return g.index ? g.toNonIndexed() : g;
}

const skinParts = [], genitalParts = [], underwearParts = [];
let skipped = 0;
root.traverse((o) => {
  if (!o.isMesh) return;
  if (isMarker(o) || isHair(o) || /^Cross_Section/.test(o.name)) { skipped++; return; }
  const g = bakedGeometry(o);
  if (isGenital(o)) genitalParts.push(g); else skinParts.push(g);
  if (underwearCandidate(o) || isGenital(o) || /^Anal_region/.test(o.name)) {
    underwearParts.push({ g, forceInclude: isGenital(o) || /^Anal_region/.test(o.name) });
  }
});
console.log(`meshes: skin ${skinParts.length}, genitals ${genitalParts.length}, skipped ${skipped}`);

function weld(geometries) {
  const merged = mergeGeometries(geometries, false);
  const welded = mergeVertices(merged, 1e-3); // 0.01 mm, joins region seams
  welded.computeVertexNormals();
  return welded;
}

// ── Underwear: pick brief-shaped triangles from the lower-body skin ─────
// Centimetres, Z-Anatomy frame: feet at y=0, front = +z, navel ≈ y 101.
const WAIST_Y = 94.5;
function legLineY(ax, z) {
  // Front: high-cut leg opening rising from the crotch to the hip.
  // Back: covers the buttocks down to the gluteal fold.
  return z >= 0 ? 75.5 + Math.max(0, ax - 3) * 1.0 : 77 + Math.max(0, ax - 10) * 1.2;
}
function pickBrief(g, forceInclude) {
  const p = g.attributes.position;
  const out = [];
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (forceInclude || (cy <= WAIST_Y && cy >= legLineY(Math.abs(cx), cz))) {
      for (let k = 0; k < 3; k++) out.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
    }
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return tg;
}

function buildUnderwear() {
  const picked = underwearParts.map(({ g, forceInclude }) => pickBrief(g, forceInclude))
    .filter((g) => g.attributes.position.count > 0);
  const geo = weld(picked);
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const idx = geo.index.array;
  const n = pos.count;

  // Make sure normals point out of the body (away from the pelvis axis).
  let dot = 0;
  for (let i = 0; i < n; i++) dot += nrm.getX(i) * pos.getX(i) + nrm.getZ(i) * (pos.getZ(i) + 1.5);
  const outward = dot >= 0 ? 1 : -1;

  // Neighbour lists + boundary detection (edges used by only one triangle).
  const neighbours = Array.from({ length: n }, () => new Set());
  const edgeUse = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const a = idx[t + e], b = idx[t + ((e + 1) % 3)];
      neighbours[a].add(b); neighbours[b].add(a);
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      edgeUse.set(key, (edgeUse.get(key) || 0) + 1);
    }
  }
  const boundary = new Uint8Array(n);
  const hemNeighbours = Array.from({ length: n }, () => []);
  for (const [key, count] of edgeUse) {
    if (count !== 1) continue;
    const [a, b] = key.split('_').map(Number);
    boundary[a] = boundary[b] = 1;
    hemNeighbours[a].push(b); hemNeighbours[b].push(a);
  }

  // Vertices lying on the genital skin are "free": they are not held to the
  // body surface and relax into a smooth membrane spanning the groin.
  const key = (x, y, z) => `${Math.round(x * 100)}_${Math.round(y * 100)}_${Math.round(z * 100)}`;
  const genitalKeys = new Set();
  for (const g of genitalParts) {
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) genitalKeys.add(key(gp.getX(i), gp.getY(i), gp.getZ(i)));
  }
  const free = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (!boundary[i] && genitalKeys.has(key(pos.getX(i), pos.getY(i), pos.getZ(i)))) free[i] = 1;

  // Graph distance (in edges) from the nearest held vertex, for the pouch shape.
  const depth = new Float32Array(n).fill(Infinity);
  const queue = [];
  for (let i = 0; i < n; i++) if (!free[i]) { depth[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    for (const j of neighbours[i]) if (depth[j] === Infinity) { depth[j] = depth[i] + 1; queue.push(j); }
  }

  // Shrink-wrap: Laplacian smoothing fills the hollows, then every vertex is
  // pushed back out so it stays at least OFFSET cm outside the skin.
  const OFFSET = 0.45;
  const orig = Float32Array.from(pos.array);
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { N[i * 3] = nrm.getX(i) * outward; N[i * 3 + 1] = nrm.getY(i) * outward; N[i * 3 + 2] = nrm.getZ(i) * outward; }
  let cur = Float32Array.from(orig);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cur[i * 3 + k] += N[i * 3 + k] * OFFSET;
  const next = new Float32Array(n * 3);
  for (let iter = 0; iter < 400; iter++) {
    for (let i = 0; i < n; i++) {
      if (boundary[i]) {
        // Smooth the hem along the opening only, so the cut edge becomes a
        // clean line instead of following the mesh triangles.
        const h = hemNeighbours[i];
        // (only the first passes: long curve smoothing would shrink the openings)
        if (h.length !== 2 || iter >= 30) { next.set(cur.subarray(i * 3, i * 3 + 3), i * 3); continue; }
        for (let k = 0; k < 3; k++) next[i * 3 + k] = 0.5 * cur[i * 3 + k] + 0.25 * (cur[h[0] * 3 + k] + cur[h[1] * 3 + k]);
        continue;
      }
      if (neighbours[i].size === 0) { next.set(cur.subarray(i * 3, i * 3 + 3), i * 3); continue; }
      let sx = 0, sy = 0, sz = 0;
      for (const j of neighbours[i]) { sx += cur[j * 3]; sy += cur[j * 3 + 1]; sz += cur[j * 3 + 2]; }
      const m = neighbours[i].size;
      next[i * 3] = sx / m; next[i * 3 + 1] = sy / m; next[i * 3 + 2] = sz / m;
    }
    for (let i = 0; i < n; i++) {
      if (free[i]) continue; // membrane vertices are not held to the skin
      // distance outside the original skin, measured along the skin normal
      const dx = next[i * 3] - orig[i * 3], dy = next[i * 3 + 1] - orig[i * 3 + 1], dz = next[i * 3 + 2] - orig[i * 3 + 2];
      const d = dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2];
      if (d < OFFSET) for (let k = 0; k < 3; k++) next[i * 3 + k] += N[i * 3 + k] * (OFFSET - d);
    }
    cur.set(next);
  }
  // Gentle forward pouch over the membrane (up to ~1.2 cm, smooth falloff).
  let freeCount = 0;
  for (let i = 0; i < n; i++) {
    if (!free[i]) continue;
    freeCount++;
    const w = 1 - Math.exp(-depth[i] / 4);
    cur[i * 3 + 2] += 1.2 * w;
  }
  console.log(`underwear: ${freeCount} membrane vertices over the genital area`);
  pos.array.set(cur);
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

const skin = weld(skinParts);
const genitals = weld(genitalParts);
const underwear = buildUnderwear();
for (const [name, g] of Object.entries({ skin, genitals, underwear })) {
  const bb = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
  console.log(`${name.padEnd(10)} verts ${g.attributes.position.count}  tris ${g.index.count / 3}  y ${bb.min.y.toFixed(1)}..${bb.max.y.toFixed(1)} cm`);
}

// ── Write GLB (metres, Draco) ──────────────────────────────────────────
const doc = new Document();
const gbuf = doc.createBuffer();
const scene = doc.createScene('skin');
for (const [name, g] of Object.entries({ skin, genitals, underwear })) {
  const p = Float32Array.from(g.attributes.position.array, (v) => v / 100);
  const nr = Float32Array.from(g.attributes.normal.array);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(p).setBuffer(gbuf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nr).setBuffer(gbuf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(g.index.array)).setBuffer(gbuf));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
doc.createExtension(KHRDracoMeshCompression).setRequired(true)
  .setEncoderOptions({ quantizationBits: { POSITION: 14, NORMAL: 10 } });

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(),
  'draco3d.decoder': await draco3d.createDecoderModule(),
});
await io.write(OUT, doc);
console.log('Wrote', OUT);
