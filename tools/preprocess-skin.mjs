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
//   underwear  — sports-style underwear kept a few millimetres outside the
//                skin: boxer briefs with a smooth pouch (male) or a racerback
//                sports bra and briefs (female). Its `_GARMENT` vertex
//                attribute drives the fabric shader (waistband, hems, seams).
//
// Usage:  node tools/preprocess-skin.mjs

import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ConvexHull } from 'three/examples/jsm/math/ConvexHull.js';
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
// Each Z-Anatomy region is a thin solid: an outer surface (the coloured
// "Skin-N" materials) plus an inner "Skin-in" layer and rim walls. `outer`
// keeps only the outer surface, which is what garments are cut from (its few
// gaps are closed later by fillOuterHoles). The left-side regions are mirrored
// copies (negative determinant), so their triangle winding is reversed here
// to keep every face pointing out of the body.
function bakedGeometry(o) {
  const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
  const p = src.attributes.position.clone().applyMatrix4(o.matrixWorld);
  const flip = o.matrixWorld.determinant() < 0;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const groups = src.groups.length ? src.groups : [{ start: 0, count: p.count, materialIndex: 0 }];
  const all = [], outer = [];
  for (const gr of groups) {
    const inner = mats[gr.materialIndex]?.name === 'Skin-in';
    for (let i = gr.start; i < Math.min(p.count, gr.start + gr.count); i += 3) {
      for (const k of flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
        all.push(p.getX(k), p.getY(k), p.getZ(k));
        if (!inner) outer.push(p.getX(k), p.getY(k), p.getZ(k));
      }
    }
  }
  const make = (arr) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    return g;
  };
  return { all: make(all), outer: make(outer) };
}

const parts = [];
let skipped = 0;
root.traverse((o) => {
  if (!o.isMesh) return;
  if (isMarker(o) || hasAncestor(o, /^Hairsg$/) || /^Cross_Section/.test(o.name)) { skipped++; return; }
  const genital = /^Urogenital_region[lr]$/.test(o.name);
  const anal = /^Anal_region[lr]$/.test(o.name);
  const baked = bakedGeometry(o);
  parts.push({
    g: baked.all,
    go: baked.outer,
    genital,
    upperLimb: hasAncestor(o, /^Regions_of_upper_limbg$/),
    anal,
    // Only lower-body regions can become pants (keeps the hanging hands out).
    lowerBody: genital || anal || hasAncestor(o, /^Regions_of_(lower_limb|abdomen|perineum|back)g$/),
    // Torso regions the sports bra can be cut from (no arms, no head).
    torso: hasAncestor(o, /^Regions_of_(thorax|back|abdomen|neck)g$/),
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

// The outer layer has some holes and long slits (where Z-Anatomy used the
// inner material on the visible surface). Close every hole shorter than
// MAX_HOLE cm by ear clipping its boundary cycle, shortest diagonal first, so
// slits zip up from their ends. No vertices are added; each patch joins the
// part that owns most of its rim, so that part's flags still apply.
fillOuterHoles(parts, 80);

function fillOuterHoles(parts, MAX_HOLE) {
  const owners = new Map(); // posKey → part indices
  parts.forEach((part, pi) => {
    const p = part.go.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = posKey(p.getX(i), p.getY(i), p.getZ(i));
      if (!owners.has(k)) owners.set(k, new Set());
      owners.get(k).add(pi);
    }
  });
  const surface = mergeVertices(mergeGeometries(parts.map((part) => part.go), false), 1e-3);
  const P = surface.attributes.position.array;
  const I = surface.index.array;
  const edgeUse = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = I[t + e], b = I[t + (e + 1) % 3];
    const k = a < b ? `${a}_${b}` : `${b}_${a}`;
    edgeUse.set(k, (edgeUse.get(k) || 0) + 1);
  }
  // Hole edges run opposite to the boundary half-edges of the surface.
  const holeOut = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = I[t + e], b = I[t + (e + 1) % 3];
    if (edgeUse.get(a < b ? `${a}_${b}` : `${b}_${a}`) !== 1) continue;
    if (!holeOut.has(b)) holeOut.set(b, []);
    holeOut.get(b).push(a);
  }
  const dist = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  const patches = parts.map(() => []);
  let filled = 0, skippedHoles = 0;
  for (const start of [...holeOut.keys()]) {
    while (holeOut.get(start)?.length) {
      const cycle = [start];
      let v = holeOut.get(start).pop();
      while (v !== start && cycle.length < 5000) {
        cycle.push(v);
        const next = holeOut.get(v);
        if (!next?.length) break;
        v = next.pop();
      }
      if (v !== start || cycle.length < 3) continue;
      let perimeter = 0;
      for (let i = 0; i < cycle.length; i++) perimeter += dist(cycle[i], cycle[(i + 1) % cycle.length]);
      if (perimeter > MAX_HOLE) { skippedHoles++; continue; }
      // Ear clipping, shortest diagonal first.
      const ring = cycle.slice();
      const tris = [];
      while (ring.length > 3) {
        let best = -1, bestLen = Infinity;
        for (let i = 0; i < ring.length; i++) {
          const d = dist(ring[(i + ring.length - 1) % ring.length], ring[(i + 1) % ring.length]);
          if (d < bestLen) { bestLen = d; best = i; }
        }
        tris.push(ring[(best + ring.length - 1) % ring.length], ring[best], ring[(best + 1) % ring.length]);
        ring.splice(best, 1);
      }
      tris.push(ring[0], ring[1], ring[2]);
      // The part owning most of the rim takes the patch.
      const votes = new Map();
      for (const c of cycle) for (const pi of owners.get(posKey(P[c * 3], P[c * 3 + 1], P[c * 3 + 2])) ?? []) votes.set(pi, (votes.get(pi) || 0) + 1);
      const owner = [...votes].sort((x, y) => y[1] - x[1])[0]?.[0];
      if (owner === undefined) continue;
      for (const c of tris) patches[owner].push(P[c * 3], P[c * 3 + 1], P[c * 3 + 2]);
      filled++;
    }
  }
  patches.forEach((arr, pi) => {
    if (!arr.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    parts[pi].fill = g;
    parts[pi].go = mergeGeometries([parts[pi].go, g], false);
  });
  console.log(`outer surface: ${filled} holes closed, ${skippedHoles} larger openings left`);
}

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

// ── Underwear (sports style) ───────────────────────────────────────────
// Male: boxer briefs. Female: racerback sports bra + briefs. Each garment is
// cut with an implicit function f(x, y, z), inside where f ≥ 0, so its edges
// are clean curves instead of triangle steps. The bra is cut out of the skin's
// outer surface, subdivided once and shrink-wrapped just outside the skin;
// the pants are cut out of a voxel envelope of the lower body (see below).
// Centimetres, feet at y = 0, front = +z, patient's right = −x.

// Blend from a back value (z ≤ −6) to a front value (z ≥ 2).
const frontBack = (z, back, front) => back + (front - back) * smoothstep(-6, 2, z);

const BOXER = {
  waist: () => 96, // top edge, level all round, below the navel
  hemY: 62, // mid-thigh leg hems (about a 12 cm inseam)
  band: 3.6, // elastic waistband width
};
const BRIEF = {
  waist: () => 95,
  leg: (x, z) => {
    const ax = Math.abs(x);
    const line = frontBack(z, 76.3 + Math.max(0, ax - 8.5) * 1.05, 75 + Math.max(0, ax - 3.5) * 0.9);
    return line - 4 * (1 - smoothstep(2.5, 4.5, ax)); // dips under the crotch: the gusset
  },
  band: 3.0,
};
const BRA = { bottom: 113.5, strapIn: 7.5, strapOut: 12, top: 152, side: 125.5, band: 4.0 };
// Front: scoop neckline curving up into wide shoulder straps, then armholes.
function braFrontTop(ax) {
  if (ax <= BRA.strapIn) return 130.5 + (BRA.top - 130.5) * (ax / BRA.strapIn) ** 5;
  if (ax <= BRA.strapOut) return BRA.top;
  return BRA.side + (BRA.top - BRA.side) * (1 - Math.min(1, (ax - BRA.strapOut) / 4)) ** 3;
}
// Back: racerback, the straps converge to the centre between the shoulder blades.
const racerX = (y) => 1.8 + 7.95 * smoothstep(122, 141, y);
function braF(x, y, z) {
  const ax = Math.abs(x);
  const above = y - BRA.bottom;
  if (z >= 0) return Math.min(above, braFrontTop(ax) - y);
  const panel = Math.min(above, 124 + (BRA.side - 124) * smoothstep(9, 15.5, ax) - y);
  const strap = Math.min(above, BRA.top - y, 2.25 - Math.abs(ax - racerX(y)));
  return Math.max(panel, strap);
}
// Boxer pouch seam, drawn in front view (right half; mirrored), top to bottom.
const POUCH_SEAM = [[5.4, 92.4], [5.7, 88.5], [5.6, 85.5], [5.0, 82.0], [3.9, 78.8], [2.4, 76.3], [0.9, 75.0], [0, 74.8]];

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

// Keep the part of each triangle where f ≥ 0. Edge crossings are computed
// from the edge's endpoints in a fixed order, so the two triangles sharing an
// edge produce the identical point and the cut stays watertight.
function clipTriangles(g, f) {
  const p = g.attributes.position;
  const out = [];
  const P = [[], [], []], F = [0, 0, 0];
  const before = (u, v) => u[0] < v[0] || (u[0] === v[0] && (u[1] < v[1] || (u[1] === v[1] && u[2] < v[2])));
  const same = (u, v) => Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) + Math.abs(u[2] - v[2]) < 1e-6;
  for (let i = 0; i < p.count; i += 3) {
    let inside = 0;
    for (let k = 0; k < 3; k++) {
      P[k] = [p.getX(i + k), p.getY(i + k), p.getZ(i + k)];
      const v = f(P[k][0], P[k][1], P[k][2]);
      F[k] = Math.abs(v) < 0.03 ? 0 : v; // on the cut: avoids slivers
      if (F[k] >= 0) inside++;
    }
    if (inside === 3) { out.push(...P[0], ...P[1], ...P[2]); continue; }
    if (inside === 0) continue;
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const a = k, b = (k + 1) % 3;
      if (F[a] >= 0) poly.push(P[a]);
      if ((F[a] >= 0) !== (F[b] >= 0)) {
        let [u, fu, v, fv] = [P[a], F[a], P[b], F[b]];
        if (!before(u, v)) [u, fu, v, fv] = [v, fv, u, fu];
        const t = fu / (fu - fv);
        poly.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1]), u[2] + t * (v[2] - u[2])]);
      }
    }
    const clean = poly.filter((q, j) => !same(q, poly[(j + poly.length - 1) % poly.length]));
    for (let j = 1; j + 1 < clean.length; j++) out.push(...clean[0], ...clean[j], ...clean[j + 1]);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return tg;
}

// Non-indexed, position-only copy (what clipTriangles and weldClean take).
function positionsOnly(geo) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', (geo.index ? geo.toNonIndexed() : geo).attributes.position);
  return g;
}

// Weld, then drop triangles that collapsed onto a repeated vertex.
function weldClean(geometries) {
  const welded = mergeVertices(mergeGeometries(geometries.filter((g) => g.attributes.position.count > 0), false), 1e-3);
  const idx = welded.index.array;
  const keep = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (a !== b && b !== c && a !== c) keep.push(a, b, c);
  }
  welded.setIndex(keep);
  welded.computeVertexNormals();
  return welded;
}

// One 1→4 midpoint subdivision.
function subdivide(geo) {
  const idx = geo.index.array;
  const P = Array.from(geo.attributes.position.array);
  const mids = new Map();
  const mid = (a, b) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a;
    let i = mids.get(key);
    if (i === undefined) {
      i = P.length / 3;
      for (let k = 0; k < 3; k++) P.push((P[a * 3 + k] + P[b * 3 + k]) / 2);
      mids.set(key, i);
    }
    return i;
  };
  const out = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(out);
  g.computeVertexNormals();
  return g;
}

// Shrink-wrap a garment around the skin: Laplacian smoothing fills hollows
// (cleavage, under the breasts) like stretched fabric, while every vertex
// stays ≥ OFFSET cm outside the skin. The cut edges stay where they are, just
// lifted off the skin.
function shrinkWrap(geo) {
  const OFFSET = 0.45;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const n = pos.count;
  const { neighbours, boundary } = adjacency(geo);

  // Make normals point out of the body (away from the trunk axis).
  let dot = 0;
  for (let i = 0; i < n; i++) dot += nrm.getX(i) * pos.getX(i) + nrm.getZ(i) * (pos.getZ(i) + 1.5);
  const outward = dot >= 0 ? 1 : -1;

  const orig = Float32Array.from(pos.array);
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { N[i * 3] = nrm.getX(i) * outward; N[i * 3 + 1] = nrm.getY(i) * outward; N[i * 3 + 2] = nrm.getZ(i) * outward; }
  const cur = Float32Array.from(orig);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cur[i * 3 + k] += N[i * 3 + k] * OFFSET;
  const next = Float32Array.from(cur);

  for (let iter = 0; iter < 400; iter++) {
    for (let i = 0; i < n; i++) {
      if (boundary[i] || neighbours[i].size === 0) continue; // `next` already holds it
      let sx = 0, sy = 0, sz = 0;
      for (const j of neighbours[i]) { sx += cur[j * 3]; sy += cur[j * 3 + 1]; sz += cur[j * 3 + 2]; }
      const m = neighbours[i].size;
      next[i * 3] = sx / m; next[i * 3 + 1] = sy / m; next[i * 3 + 2] = sz / m;
    }
    for (let i = 0; i < n; i++) {
      if (boundary[i]) continue;
      const dx = next[i * 3] - orig[i * 3], dy = next[i * 3 + 1] - orig[i * 3 + 1], dz = next[i * 3 + 2] - orig[i * 3 + 2];
      const d = dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2];
      if (d < OFFSET) for (let k = 0; k < 3; k++) next[i * 3 + k] += N[i * 3 + k] * (OFFSET - d);
    }
    cur.set(next);
  }
  pos.array.set(cur);
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Closest distance from point p to segment ab (all [x, y, z]).
function segDist(px, py, pz, ax, ay, az, bx, by, bz) {
  const vx = bx - ax, vy = by - ay, vz = bz - az;
  const L = vx * vx + vy * vy + vz * vz;
  let t = L > 0 ? ((px - ax) * vx + (py - ay) * vy + (pz - az) * vz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  const dx = ax + t * vx - px, dy = ay + t * vy - py, dz = az + t * vz - pz;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// Minimum distance from every vertex to a set of segments, capped at `cap`
// (grid-accelerated: only segments in nearby cells can be closer than cap).
function distanceToSegments(pos, segs, cap) {
  const cell = cap;
  const key = (x, y, z) => `${Math.floor(x / cell)}_${Math.floor(y / cell)}_${Math.floor(z / cell)}`;
  const grid = new Map();
  segs.forEach((s, si) => {
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(s[k], s[k + 3]) / cell));
    const hi = [0, 1, 2].map((k) => Math.floor(Math.max(s[k], s[k + 3]) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const k = `${x}_${y}_${z}`;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(si);
    }
  });
  const out = new Float32Array(pos.count).fill(cap);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let best = cap;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const list = grid.get(`${cx + dx}_${cy + dy}_${cz + dz}`);
      if (list) for (const si of list) { const s = segs[si]; best = Math.min(best, segDist(x, y, z, ...s)); }
    }
    out[i] = best;
  }
  return out;
}

// Lay a front-view curve (x, y points) onto the front-most garment surface.
// Returns [x, y, z, nx, ny, nz] per point (null where nothing is hit).
function projectFront(geo, curve2d) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const idx = geo.index.array;
  const pts = [];
  for (const [x, y] of curve2d) {
    let best = null;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      const ax = pos.getX(a), ay = pos.getY(a), bx = pos.getX(b), by = pos.getY(b), cx = pos.getX(c), cy = pos.getY(c);
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
      const l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      const l3 = 1 - l1 - l2;
      if (l1 < 0 || l2 < 0 || l3 < 0) continue;
      const z = l1 * pos.getZ(a) + l2 * pos.getZ(b) + l3 * pos.getZ(c);
      if (best && z <= best[2]) continue;
      const n = [0, 1, 2].map((k) => l1 * nrm.array[a * 3 + k] + l2 * nrm.array[b * 3 + k] + l3 * nrm.array[c * 3 + k]);
      best = [x, y, z, ...n];
    }
    pts.push(best);
  }
  return pts;
}

// A flatlock seam as its own thin strip, laid along a front-view curve
// (mirrored right half) and lifted just off the fabric. Its pattern z value
// runs from −w at one edge to +w at the other, so the shader draws the seam
// and its stitching crisply whatever the fabric's triangles are.
function seamRibbon(garment, curve2d, bandWidth, w = 0.32, lift = 0.06) {
  const half = new THREE.CatmullRomCurve3(curve2d.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(90);
  const full = [...half.map((v) => [-v.x, v.y]), ...half.slice().reverse().slice(1).map((v) => [v.x, v.y])];
  let pts = projectFront(garment, full).filter(Boolean);
  // Smooth depth and normals a little (hits can jitter between triangles).
  for (let pass = 0; pass < 3; pass++) {
    pts = pts.map((q, k) => (k === 0 || k === pts.length - 1 ? q
      : q.map((v, j) => (j < 2 ? v : (pts[k - 1][j] + 2 * v + pts[k + 1][j]) / 4))));
  }
  const P = [], G = [], I = [];
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  for (let k = 0; k < pts.length; k++) {
    const p = V(pts[k]);
    const n = V(pts[k].slice(3)).normalize();
    const tangent = V(pts[Math.min(k + 1, pts.length - 1)]).sub(V(pts[Math.max(k - 1, 0)])).normalize();
    const side = new THREE.Vector3().crossVectors(n, tangent).normalize();
    for (const sgn of [-1, 1]) {
      const q = p.clone().addScaledVector(n, lift).addScaledVector(side, sgn * w);
      P.push(q.x, q.y, q.z);
      G.push(CAP, CAP, sgn * w, bandWidth);
    }
  }
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = 2 * k, b = 2 * k + 1, c = 2 * k + 2, d = 2 * k + 3;
    I.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('garment', new THREE.Float32BufferAttribute(G, 4));
  g.setIndex(I);
  g.computeVertexNormals();
  // Keep the strip's faces pointing out of the body, like the fabric.
  const nz = g.attributes.normal.array.reduce((sum, v, i) => (i % 3 === 2 ? sum + v : sum), 0);
  if (nz < 0) {
    for (let t = 0; t < I.length; t += 3) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]];
    g.setIndex(I);
    g.computeVertexNormals();
  }
  return g;
}

// Pattern data for the fabric shader, as a vec4 per vertex (centimetres):
//   x  distance into the elastic band (waistband / bra underband)
//   y  distance to the nearest other opening (leg holes, neckline, armholes)
//   z  position across a seam strip (−w..w); CAP on plain fabric
//   w  band width
const CAP = 30;
function addPattern(geo, { bandDist, bandEdge, bandWidth }) {
  const pos = geo.attributes.position;
  const n = pos.count;
  const { hem } = adjacency(geo);
  const hemSegs = [];
  for (let i = 0; i < n; i++) for (const j of hem[i]) {
    if (j < i) continue;
    const mx = (pos.getX(i) + pos.getX(j)) / 2, my = (pos.getY(i) + pos.getY(j)) / 2, mz = (pos.getZ(i) + pos.getZ(j)) / 2;
    if (bandEdge(mx, my, mz)) continue; // the band's own edge is not a hem
    hemSegs.push([pos.getX(i), pos.getY(i), pos.getZ(i), pos.getX(j), pos.getY(j), pos.getZ(j)]);
  }
  const hemD = distanceToSegments(pos, hemSegs, 3);

  const data = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const clamp = (v) => Math.max(0, Math.min(CAP, v));
    data[i * 4] = clamp(bandDist(pos.getX(i), pos.getY(i), pos.getZ(i)));
    data[i * 4 + 1] = clamp(hemD[i]);
    data[i * 4 + 2] = CAP;
    data[i * 4 + 3] = bandWidth;
  }
  geo.setAttribute('garment', new THREE.BufferAttribute(data, 4));
  return geo;
}

// Cut, subdivide, wrap and pattern one garment.
function makeGarment(pieces, { pattern }) {
  const geo = subdivide(weldClean(pieces));
  shrinkWrap(geo);
  return addPattern(geo, pattern);
}

// ── Voxel envelope (pants) ─────────────────────────────────────────────
// Below the waist Z-Anatomy's outer layer has overlapping sub-regions and
// slits (gluteal fold, femoral triangle, sacral region, ...) that would show
// as cracks and doubled patches in the fabric. Pants are therefore built on
// the outer envelope of the skin: the skin is voxelised and dilated by the
// fabric's offset, the space reachable from outside is flood-filled, and the
// boundary of that space is meshed from its signed distance field. The result
// is one clean sheet that bridges creases like stretched fabric. A one-voxel
// slot stays open between the thighs below the crotch, so each leg gets its
// own tube even where the thighs almost touch.

const FABRIC_OFFSET = 0.45; // cm outside the skin
const POUCH_MARGIN = 0.6; // cm around the convex hull of the male genitals

// Squared distance from (px, py, pz) to the triangle stored at p[t..t+8]
// (Ericson, Real-Time Collision Detection, 5.1.5).
function pointTriDist2(px, py, pz, p, t) {
  const sq = (x, y, z) => x * x + y * y + z * z;
  const ax = p[t], ay = p[t + 1], az = p[t + 2];
  const abx = p[t + 3] - ax, aby = p[t + 4] - ay, abz = p[t + 5] - az;
  const acx = p[t + 6] - ax, acy = p[t + 7] - ay, acz = p[t + 8] - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return sq(apx, apy, apz);
  const bpx = px - p[t + 3], bpy = py - p[t + 4], bpz = pz - p[t + 5];
  const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return sq(bpx, bpy, bpz);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return sq(apx - v * abx, apy - v * aby, apz - v * abz); }
  const cpx = px - p[t + 6], cpy = py - p[t + 7], cpz = pz - p[t + 8];
  const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return sq(cpx, cpy, cpz);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return sq(apx - w * acx, apy - w * acy, apz - w * acz); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    return sq(bpx - w * (acx - abx), bpy - w * (acy - aby), bpz - w * (acz - abz));
  }
  const denom = 1 / (va + vb + vc), v = vb * denom, w = vc * denom;
  return sq(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w);
}

// Voxels of `box` (spacing h) reachable from its four sides (not the top or
// bottom, where the body is cut open). Solid: triangle soups dilated by their
// radius r, plus extra shapes given as inside(x, y, z) tests. `slot` forces a
// thin slab |x| < halfWidth, y < below open.
function voxelOutside({ box, h, sources, solids = [], slot = null }) {
  const [x0, y0, z0] = box.min;
  const nx = Math.round((box.max[0] - x0) / h) + 1;
  const ny = Math.round((box.max[1] - y0) / h) + 1;
  const nz = Math.round((box.max[2] - z0) / h) + 1;
  const sxy = nx * ny, N = sxy * nz;
  const solid = new Uint8Array(N);
  const range = (lo, hi, o, n) => [Math.max(0, Math.ceil((lo - o) / h)), Math.min(n - 1, Math.floor((hi - o) / h))];
  for (const { geo, r } of sources) {
    const p = geo.attributes.position.array;
    for (let t = 0; t < p.length; t += 9) {
      const [i0, i1] = range(Math.min(p[t], p[t + 3], p[t + 6]) - r, Math.max(p[t], p[t + 3], p[t + 6]) + r, x0, nx);
      const [j0, j1] = range(Math.min(p[t + 1], p[t + 4], p[t + 7]) - r, Math.max(p[t + 1], p[t + 4], p[t + 7]) + r, y0, ny);
      const [k0, k1] = range(Math.min(p[t + 2], p[t + 5], p[t + 8]) - r, Math.max(p[t + 2], p[t + 5], p[t + 8]) + r, z0, nz);
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const v = k * sxy + j * nx + i;
        if (!solid[v] && pointTriDist2(x0 + i * h, y0 + j * h, z0 + k * h, p, t) < r * r) solid[v] = 1;
      }
    }
  }
  for (const { min, max, inside } of solids) {
    const [i0, i1] = range(min[0], max[0], x0, nx), [j0, j1] = range(min[1], max[1], y0, ny), [k0, k1] = range(min[2], max[2], z0, nz);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (inside(x0 + i * h, y0 + j * h, z0 + k * h)) solid[k * sxy + j * nx + i] = 1;
    }
  }
  if (slot) {
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (Math.abs(x0 + i * h) < slot.halfWidth && y0 + j * h < slot.below) solid[k * sxy + j * nx + i] = 0;
    }
  }
  const out = new Uint8Array(N);
  const queue = new Int32Array(N);
  let qt = 0;
  const seed = (v) => { if (!solid[v] && !out[v]) { out[v] = 1; queue[qt++] = v; } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { seed(k * sxy + j * nx); seed(k * sxy + j * nx + nx - 1); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { seed(j * nx + i); seed((nz - 1) * sxy + j * nx + i); }
  for (let q = 0; q < qt; q++) {
    const v = queue[q];
    const i = v % nx, j = ((v - i) / nx) % ny, k = (v / sxy) | 0;
    if (i > 0) seed(v - 1);
    if (i < nx - 1) seed(v + 1);
    if (j > 0) seed(v - nx);
    if (j < ny - 1) seed(v + nx);
    if (k > 0) seed(v - sxy);
    if (k < nz - 1) seed(v + sxy);
  }
  return { out, nx, ny, nz, h, origin: box.min };
}

// Exact squared Euclidean distance transform (Felzenszwalb & Huttenlocher),
// in place, one axis at a time.
function edt1d(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function edt3d(f, nx, ny, nz) {
  const n = Math.max(nx, ny, nz);
  const line = new Float64Array(n), res = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (count, len, start, stride) => {
    for (let c = 0; c < count; c++) {
      const b = start(c);
      for (let q = 0; q < len; q++) line[q] = f[b + q * stride];
      edt1d(line, len, res, v, z);
      for (let q = 0; q < len; q++) f[b + q * stride] = res[q];
    }
  };
  pass(ny * nz, nx, (c) => c * nx, 1);
  pass(nx * nz, ny, (c) => Math.floor(c / nx) * nx * ny + (c % nx), nx);
  pass(nx * ny, nz, (c) => c, nx * ny);
}
// Signed distance in cm to the boundary of the outside space (positive outside).
function signedDistance({ out, nx, ny, nz, h }) {
  const N = nx * ny * nz, BIG = 1e12;
  const toIn = new Float64Array(N), toOut = new Float64Array(N);
  for (let v = 0; v < N; v++) { toIn[v] = out[v] ? BIG : 0; toOut[v] = out[v] ? 0 : BIG; }
  edt3d(toIn, nx, ny, nz);
  edt3d(toOut, nx, ny, nz);
  const sdf = new Float32Array(N);
  for (let v = 0; v < N; v++) sdf[v] = out[v] ? (Math.sqrt(toIn[v]) - 0.5) * h : -(Math.sqrt(toOut[v]) - 0.5) * h;
  return sdf;
}

// Mesh the zero level of a voxel field with Surface Nets, sampling every
// `step` voxels: one vertex per cell the surface crosses, one quad per grid
// edge it crosses. Faces point towards positive values (outside).
function surfaceNets(field, { nx, ny, nz, h, origin }, step) {
  const NX = Math.floor((nx - 1) / step) + 1, NY = Math.floor((ny - 1) / step) + 1, NZ = Math.floor((nz - 1) / step) + 1;
  const val = (I, J, K) => field[(K * step * ny + J * step) * nx + I * step];
  const CX = NX - 1, CY = NY - 1;
  const cellVert = new Int32Array(CX * CY * (NZ - 1)).fill(-1);
  const cell = (I, J, K) => cellVert[(K * CY + J) * CX + I];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const P = [];
  const c = new Float64Array(8);
  const s = step * h;
  for (let K = 0; K < NZ - 1; K++) for (let J = 0; J < NY - 1; J++) for (let I = 0; I < NX - 1; I++) {
    let outside = 0;
    for (let q = 0; q < 8; q++) {
      c[q] = val(I + corners[q][0], J + corners[q][1], K + corners[q][2]);
      if (c[q] > 0) outside++;
    }
    if (outside === 0 || outside === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of edges) {
      if ((c[a] > 0) === (c[b] > 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      sx += corners[a][0] + t * (corners[b][0] - corners[a][0]);
      sy += corners[a][1] + t * (corners[b][1] - corners[a][1]);
      sz += corners[a][2] + t * (corners[b][2] - corners[a][2]);
      m++;
    }
    cellVert[(K * CY + J) * CX + I] = P.length / 3;
    P.push(origin[0] + (I + sx / m) * s, origin[1] + (J + sy / m) * s, origin[2] + (K + sz / m) * s);
  }
  const index = [];
  const d2 = (u, w) => (P[u * 3] - P[w * 3]) ** 2 + (P[u * 3 + 1] - P[w * 3 + 1]) ** 2 + (P[u * 3 + 2] - P[w * 3 + 2]) ** 2;
  // a → b → c → d is counter-clockwise seen from the outside.
  const quad = (a, b, cc, d, flip) => {
    if (a < 0 || b < 0 || cc < 0 || d < 0) return;
    if (flip) [a, b, cc, d] = [d, cc, b, a];
    if (d2(a, cc) <= d2(b, d)) index.push(a, b, cc, a, cc, d);
    else index.push(a, b, d, b, cc, d);
  };
  for (let K = 0; K < NZ; K++) for (let J = 0; J < NY; J++) for (let I = 0; I < NX; I++) {
    const o = val(I, J, K) > 0;
    if (I < NX - 1 && J >= 1 && J < NY - 1 && K >= 1 && K < NZ - 1 && (val(I + 1, J, K) > 0) !== o) {
      quad(cell(I, J - 1, K - 1), cell(I, J, K - 1), cell(I, J, K), cell(I, J - 1, K), o);
    }
    if (J < NY - 1 && I >= 1 && I < NX - 1 && K >= 1 && K < NZ - 1 && (val(I, J + 1, K) > 0) !== o) {
      quad(cell(I - 1, J, K - 1), cell(I - 1, J, K), cell(I, J, K), cell(I, J, K - 1), o);
    }
    if (K < NZ - 1 && I >= 1 && I < NX - 1 && J >= 1 && J < NY - 1 && (val(I, J, K + 1) > 0) !== o) {
      quad(cell(I - 1, J - 1, K), cell(I, J - 1, K), cell(I, J, K), cell(I - 1, J, K), o);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setIndex(index);
  return geo;
}

// Taubin smoothing (shrink-free): alternating +lambda / mu Laplacian steps.
function taubin(geo, iterations, lambda = 0.5, mu = -0.53) {
  const pos = geo.attributes.position.array;
  const n = pos.length / 3;
  const { neighbours } = adjacency(geo);
  const next = new Float32Array(pos.length);
  for (let it = 0; it < iterations; it++) for (const k of [lambda, mu]) {
    for (let i = 0; i < n; i++) {
      const nb = neighbours[i];
      let sx = 0, sy = 0, sz = 0;
      for (const j of nb) { sx += pos[j * 3]; sy += pos[j * 3 + 1]; sz += pos[j * 3 + 2]; }
      const m = nb.size || 1;
      next[i * 3] = pos[i * 3] + (nb.size ? k * (sx / m - pos[i * 3]) : 0);
      next[i * 3 + 1] = pos[i * 3 + 1] + (nb.size ? k * (sy / m - pos[i * 3 + 1]) : 0);
      next[i * 3 + 2] = pos[i * 3 + 2] + (nb.size ? k * (sz / m - pos[i * 3 + 2]) : 0);
    }
    pos.set(next);
  }
}

// The convex hull of some surfaces, grown by `margin`, as a voxel solid.
function hullSolid(geos, margin) {
  const pts = [];
  for (const g of geos) {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) pts.push(new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i)));
  }
  const hull = new ConvexHull().setFromPoints(pts);
  const box = new THREE.Box3().setFromPoints(pts).expandByScalar(margin);
  return {
    min: box.min.toArray(),
    max: box.max.toArray(),
    inside: (x, y, z) => hull.faces.every((fc) => fc.normal.x * x + fc.normal.y * y + fc.normal.z * z - fc.constant <= margin),
  };
}

// The fabric sheet around the lower body: voxelise, flood-fill, mesh, smooth.
function envelopeMesh({ box, sources, solids, slot, interior, h = 0.25, step = 2 }) {
  const vox = voxelOutside({ box, h, sources, solids, slot });
  const at = (k) => Math.round((interior[k] - box.min[k]) / h);
  if (vox.out[(at(2) * vox.ny + at(1)) * vox.nx + at(0)]) throw new Error('voxel envelope leaked into the body');
  const geo = surfaceNets(signedDistance(vox), vox, step);
  taubin(geo, 8);
  return geo;
}

// Triangle soups of the lower-body skin (every layer, plus hole patches).
const skinSources = (ps) => ps.flatMap((p) => [p.g, p.fill].filter(Boolean)).map((geo) => ({ geo, r: FABRIC_OFFSET }));

// ── Build one body ─────────────────────────────────────────────────────
function buildBody(sex) {
  const female = sex === 'female';
  const shaped = parts.map((p) => (female ? {
    ...p,
    g: feminize(p.g, p.upperLimb),
    go: feminize(p.go, p.upperLimb),
    fill: p.fill && feminize(p.fill, p.upperLimb),
  } : p));

  const skin = weld(shaped.filter((p) => !p.genital).map((p) => p.g));
  const genitalGeos = shaped.filter((p) => p.genital).map((p) => p.g);
  const groin = (x, y) => y >= 60 && y <= 105 && Math.abs(x) <= 22;
  const genitals = female
    ? simplifiedGenitals(genitalGeos, shaped.filter((p) => !p.genital && p.lowerBody)
        .map((p) => pickTriangles(p.g, groin, false)).filter((g) => g.attributes.position.count > 0))
    : weld(genitalGeos);

  const garments = [];
  if (!female) {
    // Boxer briefs: waistband to mid-thigh, a smooth pouch over the genitals
    // (the convex hull of the genital surface, plus a margin).
    const sheet = envelopeMesh({
      box: { min: [-21, 58, -18], max: [21, 100, 16] },
      sources: skinSources(shaped.filter((p) => p.lowerBody)),
      solids: [hullSolid(genitalGeos, POUCH_MARGIN)],
      slot: { halfWidth: 0.13, below: 71 },
      interior: [0, 85, -1],
    });
    const f = (x, y, z) => Math.min(BOXER.waist(x, z) - y, y - BOXER.hemY);
    const boxers = addPattern(weldClean([clipTriangles(positionsOnly(sheet), f)]), {
      bandDist: (x, y, z) => BOXER.waist(x, z) - y,
      bandEdge: (x, y, z) => Math.abs(BOXER.waist(x, z) - y) < 0.3,
      bandWidth: BOXER.band,
    });
    garments.push(boxers, seamRibbon(boxers, POUCH_SEAM, BOXER.band));
  } else {
    // Briefs: high-cut legs and a gusset under the crotch, on the envelope of
    // the skin with its smooth, simplified genital surface (whose convex hull
    // also closes the small seam gaps of that patch: a smooth front panel).
    const sheet = envelopeMesh({
      box: { min: [-21, 64, -18.5], max: [21, 99, 16] },
      sources: [...skinSources(shaped.filter((p) => p.lowerBody && !p.genital)), { geo: positionsOnly(genitals), r: FABRIC_OFFSET }],
      solids: [hullSolid([genitals], FABRIC_OFFSET)],
      slot: { halfWidth: 0.13, below: 72.5 },
      interior: [0, 85, -1],
    });
    const f = (x, y, z) => Math.min(BRIEF.waist(x, z) - y, y - BRIEF.leg(x, z));
    garments.push(addPattern(weldClean([clipTriangles(positionsOnly(sheet), f)]), {
      bandDist: (x, y, z) => BRIEF.waist(x, z) - y,
      bandEdge: (x, y, z) => Math.abs(BRIEF.waist(x, z) - y) < 0.3,
      bandWidth: BRIEF.band,
    }));
    // Racerback sports bra with a wide underband.
    garments.push(makeGarment(shaped.filter((p) => p.torso).map((p) => clipTriangles(p.go, braF)), {
      pattern: {
        bandDist: (x, y) => y - BRA.bottom,
        bandEdge: (x, y) => Math.abs(y - BRA.bottom) < 0.3,
        bandWidth: BRA.band,
      },
    }));
  }
  const underwear = garments.length > 1 ? mergeGeometries(garments, false) : garments[0];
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
    if (g.attributes.garment) prim.setAttribute('_GARMENT', doc.createAccessor().setType('VEC4').setArray(Float32Array.from(g.attributes.garment.array)).setBuffer(gbuf));
    prim
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(p).setBuffer(gbuf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(g.attributes.normal.array)).setBuffer(gbuf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(g.index.array)).setBuffer(gbuf));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  doc.createExtension(KHRDracoMeshCompression).setRequired(true)
    .setEncoderOptions({ quantizationBits: { POSITION: 14, NORMAL: 10, GENERIC: 14 } });
  await io.write(`${OUT_DIR}/${sex}.glb`, doc);
  console.log('Wrote', `${OUT_DIR}/${sex}.glb`);
}
