// Builds the male and female skin envelopes (plus modesty underwear) from
// Z-Anatomy's "Regions of human body" surface model, so the skin sits on
// the same cadaver as the skeleton, muscles and organs.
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
// Z-Anatomy has one (male) body, and Anatomica uses that same skeleton and
// musculature for both sexes. The female skin is therefore the same surface
// with smooth, outward-only shaping (breasts, slightly wider hips and fuller
// buttocks) and a simplified genital surface, so it still wraps the shared
// skeleton without anything poking through.
//
// Output: public/models/skin/{male,female}.glb, each with three meshes
//   skin       — whole body surface (no hair, no label markers, no genitals)
//   genitals   — the urogenital region, hidden while modesty mode is on
//                (female: a smooth simplified surface, no anatomical detail)
//   underwear  — a simple brief (+ a bandeau top for the female body), kept
//                a few millimetres outside the skin; over the male genital
//                area the brief relaxes into a smooth pouch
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

// World-space, position-only, non-indexed triangles (centimetres).
function bakedGeometry(o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', o.geometry.attributes.position.clone());
  g.applyMatrix4(o.matrixWorld);
  return g.index ? g.toNonIndexed() : g;
}

const parts = [];
let skipped = 0;
root.traverse((o) => {
  if (!o.isMesh) return;
  if (isMarker(o) || hasAncestor(o, /^Hairsg$/) || /^Cross_Section/.test(o.name)) { skipped++; return; }
  const genital = /^Urogenital_region[lr]$/.test(o.name);
  const anal = /^Anal_region[lr]$/.test(o.name);
  parts.push({
    g: bakedGeometry(o),
    genital,
    upperLimb: hasAncestor(o, /^Regions_of_upper_limbg$/),
    // Only lower-body regions can become the brief (keeps the hanging hands out).
    briefCandidate: genital || anal || hasAncestor(o, /^Regions_of_(lower_limb|abdomen|perineum|back)g$/),
    forceBrief: genital || anal,
    topCandidate: hasAncestor(o, /^Regions_of_(thorax|back)g$/),
  });
});
console.log(`meshes: ${parts.length} kept, ${skipped} skipped (hair, label markers)`);

// ── Helpers ────────────────────────────────────────────────────────────
const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function weld(geometries) {
  const merged = mergeGeometries(geometries, false);
  const welded = mergeVertices(merged, 1e-3); // 0.01 mm, joins region seams
  welded.computeVertexNormals();
  return welded;
}

function adjacency(geo) {
  const n = geo.attributes.position.count;
  const idx = geo.index.array;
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
  const hem = Array.from({ length: n }, () => []);
  for (const [key, count] of edgeUse) {
    if (count !== 1) continue;
    const [a, b] = key.split('_').map(Number);
    boundary[a] = boundary[b] = 1;
    hem[a].push(b); hem[b].push(a);
  }
  return { neighbours, boundary, hem };
}

// Graph distance (in edges) from the nearest vertex that is not flagged.
function depthFrom(flags, neighbours) {
  const n = flags.length;
  const depth = new Float32Array(n).fill(Infinity);
  const queue = [];
  for (let i = 0; i < n; i++) if (!flags[i]) { depth[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    for (const j of neighbours[i]) if (depth[j] === Infinity) { depth[j] = depth[i] + 1; queue.push(j); }
  }
  return depth;
}

const posKey = (x, y, z) => `${Math.round(x * 100)}_${Math.round(y * 100)}_${Math.round(z * 100)}`;

// ── Female shaping (pure function of position → no cracks at seams) ────
// Centimetres, Z-Anatomy frame: feet at y=0, front = +z, patient's right = −x.
function feminize(g, upperLimb) {
  const out = g.clone();
  const p = out.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(x);
    // Breasts: smooth forward mounds on the chest, faded out before the arms.
    for (const s of [-1, 1]) {
      const dx = x - s * 10, dy = y - 125.5;
      const w = Math.exp(-(dx * dx) / (2 * 4.2 * 4.2) - (dy * dy) / (2 * 4.6 * 4.6))
        * smoothstep(0, 4, z) * (1 - smoothstep(13, 15, ax));
      z += 3.8 * w;
      y -= 0.6 * w;
    }
    if (!upperLimb) {
      // Hips: slightly wider around the trochanters (outward only).
      const h = Math.exp(-(((y - 86) / 7) ** 2)) * smoothstep(5, 13, ax);
      x += Math.sign(x) * 1.8 * h;
      // Buttocks: a little fuller at the back.
      const b = Math.exp(-(((y - 88) / 6) ** 2)) * smoothstep(4, 9, -z);
      z -= 1.0 * b;
    }
    p.setXYZ(i, x, y, z);
  }
  return out;
}

// Female genital surface: the urogenital patch relaxed into a smooth
// membrane, anchored by the surrounding groin/thigh skin (the patch itself
// is mostly closed shapes with almost no open edge of its own), with a
// slight forward curve (mons pubis).
function simplifiedGenitals(genitalGeos, contextGeos) {
  const genitalKeys = new Set();
  for (const g of genitalGeos) {
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) genitalKeys.add(posKey(gp.getX(i), gp.getY(i), gp.getZ(i)));
  }
  const contextKeys = new Set();
  for (const g of contextGeos) {
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) contextKeys.add(posKey(gp.getX(i), gp.getY(i), gp.getZ(i)));
  }
  const geo = weld([...contextGeos, ...genitalGeos]);
  const pos = geo.attributes.position;
  const n = pos.count;
  const { neighbours } = adjacency(geo);
  const isGenital = new Uint8Array(n), free = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const k = posKey(pos.getX(i), pos.getY(i), pos.getZ(i));
    isGenital[i] = genitalKeys.has(k) ? 1 : 0;
    free[i] = isGenital[i] && !contextKeys.has(k) ? 1 : 0; // shared seam vertices stay put
  }
  const cur = Float32Array.from(pos.array);
  const next = Float32Array.from(cur);
  for (let iter = 0; iter < 800; iter++) {
    for (let i = 0; i < n; i++) {
      if (!free[i]) continue;
      let sx = 0, sy = 0, sz = 0;
      for (const j of neighbours[i]) { sx += cur[j * 3]; sy += cur[j * 3 + 1]; sz += cur[j * 3 + 2]; }
      const m = neighbours[i].size;
      next[i * 3] = sx / m; next[i * 3 + 1] = sy / m; next[i * 3 + 2] = sz / m;
    }
    cur.set(next);
  }
  const depth = depthFrom(free, neighbours);
  for (let i = 0; i < n; i++) if (free[i]) cur[i * 3 + 2] += 0.6 * (1 - Math.exp(-depth[i] / 4));

  // Keep only the triangles of the genital patch.
  const idx = geo.index.array;
  const out = [];
  for (let t = 0; t < idx.length; t += 3) {
    if (!(isGenital[idx[t]] && isGenital[idx[t + 1]] && isGenital[idx[t + 2]])) continue;
    for (let k = 0; k < 3; k++) out.push(cur[idx[t + k] * 3], cur[idx[t + k] * 3 + 1], cur[idx[t + k] * 3 + 2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return weld([g]);
}

// ── Underwear ──────────────────────────────────────────────────────────
// Brief: waistband below the navel, high-cut leg openings at the front,
// full cover of the buttocks at the back.
const WAIST_Y = 94.5;
const briefLegY = (ax, z) => (z >= 0 ? 75.5 + Math.max(0, ax - 3) * 1.0 : 77 + Math.max(0, ax - 10) * 1.2);
const inBrief = (x, y, z) => y <= WAIST_Y && y >= briefLegY(Math.abs(x), z);
// Bandeau top: chest band covering the breasts, narrower strap at the back.
const inTop = (x, y, z) => (z >= 0 ? y >= 117.5 && y <= 133.5 : y >= 119 && y <= 128);

function pickTriangles(g, test, forceInclude) {
  const p = g.attributes.position;
  const out = [];
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (forceInclude || test(cx, cy, cz)) for (let k = 0; k < 3; k++) out.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return tg;
}

// Shrink-wrap a garment around the skin: Laplacian smoothing fills hollows
// (cleavage, groin), every held vertex stays ≥ OFFSET cm outside the skin.
// Vertices whose position is in `freeKeys` are not held: they relax into a
// smooth membrane and get a gentle forward pouch of `pouch` cm.
function shrinkWrap(geo, { freeKeys = new Set(), pouch = 0 } = {}) {
  const OFFSET = 0.45;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const n = pos.count;
  const { neighbours, boundary, hem } = adjacency(geo);

  // Make normals point out of the body (away from the trunk axis).
  let dot = 0;
  for (let i = 0; i < n; i++) dot += nrm.getX(i) * pos.getX(i) + nrm.getZ(i) * (pos.getZ(i) + 1.5);
  const outward = dot >= 0 ? 1 : -1;

  const free = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (!boundary[i] && freeKeys.has(posKey(pos.getX(i), pos.getY(i), pos.getZ(i)))) free[i] = 1;

  const orig = Float32Array.from(pos.array);
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { N[i * 3] = nrm.getX(i) * outward; N[i * 3 + 1] = nrm.getY(i) * outward; N[i * 3 + 2] = nrm.getZ(i) * outward; }
  const cur = Float32Array.from(orig);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cur[i * 3 + k] += N[i * 3 + k] * OFFSET;
  const next = new Float32Array(n * 3);

  for (let iter = 0; iter < 400; iter++) {
    for (let i = 0; i < n; i++) {
      if (boundary[i]) {
        // Smooth the hem along the opening for the first passes only (long
        // curve smoothing would shrink the openings).
        const h = hem[i];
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
      if (free[i]) continue;
      const dx = next[i * 3] - orig[i * 3], dy = next[i * 3 + 1] - orig[i * 3 + 1], dz = next[i * 3 + 2] - orig[i * 3 + 2];
      const d = dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2];
      if (d < OFFSET) for (let k = 0; k < 3; k++) next[i * 3 + k] += N[i * 3 + k] * (OFFSET - d);
    }
    cur.set(next);
  }
  if (pouch > 0) {
    const depth = depthFrom(free, neighbours);
    for (let i = 0; i < n; i++) if (free[i]) cur[i * 3 + 2] += pouch * (1 - Math.exp(-depth[i] / 4));
  }
  pos.array.set(cur);
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Colour a garment: tinted see-through fabric, with a lighter, more opaque
// trim band along its openings (waistband, leg hems, bandeau edges).
// Writes a vec4 `color` attribute (RGB + alpha); width is cm along the surface.
const FABRIC = [0.36, 0.48, 0.71, 0.4];
const TRIM = [0.79, 0.85, 0.94, 0.88];
function paintTrim(geo, widthAt) {
  const pos = geo.attributes.position;
  const n = pos.count;
  const { neighbours, boundary } = adjacency(geo);
  const dist = new Float32Array(n).fill(Infinity);
  const width = new Float32Array(n);
  const queue = [];
  for (let i = 0; i < n; i++) if (boundary[i]) { dist[i] = 0; width[i] = widthAt(pos.getX(i), pos.getY(i), pos.getZ(i)); queue.push(i); }
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let q = 0; q < queue.length; q++) { // label-correcting shortest paths
    const i = queue[q];
    v.fromBufferAttribute(pos, i);
    for (const j of neighbours[i]) {
      const d = dist[i] + v.distanceTo(w.fromBufferAttribute(pos, j));
      if (d < dist[j] && d < 4) { dist[j] = d; width[j] = width[i]; queue.push(j); }
    }
  }
  const col = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = 1 - smoothstep(width[i] - 0.25, width[i] + 0.25, dist[i]);
    for (let k = 0; k < 4; k++) col[i * 4 + k] = FABRIC[k] + (TRIM[k] - FABRIC[k]) * t;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return geo;
}

// Waistband 1.8 cm, bandeau edges 1.3 cm, leg hems 0.8 cm.
const trimWidth = (x, y) => (y > 110 ? 1.3 : y > 90 ? 1.8 : 0.8);

// ── Build one body ─────────────────────────────────────────────────────
function buildBody(sex) {
  const female = sex === 'female';
  const shaped = parts.map((p) => ({ ...p, g: female ? feminize(p.g, p.upperLimb) : p.g }));

  const skin = weld(shaped.filter((p) => !p.genital).map((p) => p.g));
  const genitalGeos = shaped.filter((p) => p.genital).map((p) => p.g);
  const groin = (x, y) => y >= 60 && y <= 105 && Math.abs(x) <= 22;
  const genitals = female
    ? simplifiedGenitals(genitalGeos, shaped.filter((p) => !p.genital && p.briefCandidate)
        .map((p) => pickTriangles(p.g, groin, false)).filter((g) => g.attributes.position.count > 0))
    : weld(genitalGeos);
  const genitalTris = new THREE.BufferGeometry();
  genitalTris.setAttribute('position', genitals.toNonIndexed().attributes.position);

  // Brief
  const briefSource = shaped
    .filter((p) => p.briefCandidate)
    .map((p) => (p.genital ? null : pickTriangles(p.g, inBrief, p.forceBrief)))
    .filter(Boolean);
  briefSource.push(genitalTris); // the (male or simplified female) genital surface
  const brief = weld(briefSource.filter((g) => g.attributes.position.count > 0));
  const freeKeys = new Set();
  if (!female) {
    const gp = genitals.attributes.position;
    for (let i = 0; i < gp.count; i++) freeKeys.add(posKey(gp.getX(i), gp.getY(i), gp.getZ(i)));
  }
  shrinkWrap(brief, { freeKeys, pouch: female ? 0 : 1.2 });

  const garments = [brief];
  if (female) {
    const top = weld(shaped.filter((p) => p.topCandidate).map((p) => pickTriangles(p.g, inTop, false))
      .filter((g) => g.attributes.position.count > 0));
    garments.push(shrinkWrap(top));
  }
  for (const g of garments) paintTrim(g, trimWidth);
  const underwear = garments.length > 1 ? mergeGeometries(garments, false) : brief;
  return { skin, genitals, underwear };
}

// ── Write GLB (metres, Draco) ──────────────────────────────────────────
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(),
  'draco3d.decoder': await draco3d.createDecoderModule(),
});

for (const sex of ['male', 'female']) {
  const meshes = buildBody(sex);
  const doc = new Document();
  const gbuf = doc.createBuffer();
  const scene = doc.createScene(`skin-${sex}`);
  for (const [name, g] of Object.entries(meshes)) {
    const bb = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
    console.log(`${sex.padEnd(6)} ${name.padEnd(10)} verts ${g.attributes.position.count}  tris ${g.index.count / 3}  x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)}  y ${bb.min.y.toFixed(1)}..${bb.max.y.toFixed(1)}  z ${bb.min.z.toFixed(1)}..${bb.max.z.toFixed(1)} cm`);
    const p = Float32Array.from(g.attributes.position.array, (v) => v / 100);
    const prim = doc.createPrimitive();
    if (g.attributes.color) prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(Float32Array.from(g.attributes.color.array)).setBuffer(gbuf));
    prim
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(p).setBuffer(gbuf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(g.attributes.normal.array)).setBuffer(gbuf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(g.index.array)).setBuffer(gbuf));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  doc.createExtension(KHRDracoMeshCompression).setRequired(true)
    .setEncoderOptions({ quantizationBits: { POSITION: 14, NORMAL: 10 } });
  await io.write(`${OUT_DIR}/${sex}.glb`, doc);
  console.log('Wrote', `${OUT_DIR}/${sex}.glb`);
}
