// Extract digestive-system subtrees from Z-Anatomy's
// VisceralSystem100.fbx (converted to tools/.cache/visceral.glb via
// FBX2glTF v0.9.7), bake their world transforms into vertex positions
// and normals, group-rename to the "X - alimentary" / "X - hepatobiliary"
// / "X - pancreas" convention used by Anatomica's runtime classifier in
// src/components/DigestiveSystem.tsx, and emit Draco-compressed GLBs to
// public/models/digestive/.
//
// SOURCE: same visceral cache used by the respiratory pipeline. The
// respiratory preprocessor extracts only the airway groups and "drops
// the digestive / urinary / genital systems on the floor"; this script
// is the symmetric pass — pull the digestive groups out, leave the rest.
// Group names below were chosen from Z-Anatomy's documented digestive
// taxonomy. If your local visceral.glb uses different group names, run
//   node tools/_tmp_inspect-digestive-source.mjs
// first to see the actual names and update the SOURCES tables below.
//
// Usage:
//   node tools/preprocess-digestive.mjs                     # all three regions
//   node tools/preprocess-digestive.mjs alimentary          # one region
//   node tools/preprocess-digestive.mjs alimentary hepatobiliary --no-draco
//
// Produces:
//   public/models/digestive/alimentary.glb   — mouth, salivary glands,
//                                              esophagus, stomach,
//                                              small + large intestine,
//                                              rectum, anal canal
//   public/models/digestive/hepatobiliary.glb — liver, gallbladder,
//                                                bile / cystic / hepatic
//                                                ducts
//   public/models/digestive/pancreas.glb      — pancreas + pancreatic
//                                                ducts (kept separate so
//                                                the user-facing toggle
//                                                "Pancreas" maps to one
//                                                file)
//
// Anatomical alignment: the visceral FBX shares the metres / Y-up world
// frame of MuscularSystem100.fbx and CardioVascular41.fbx (sacrum at
// y ≈ 0.923 m), so the digestive meshes drop into the abdominal cavity
// without any per-region fit transform. The runtime renderer applies
// the same AT_SCALE / AT_ROTATION / AT_POSITION transforms used by every
// other Z-Anatomy system in the project — this is what makes the
// puzzle-fit work.

import { Document, NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  KHRDracoMeshCompression,
} from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';

const INPUT = resolve('tools/.cache/visceral.glb');
const OUT_DIR = resolve('public/models/digestive');
mkdirSync(OUT_DIR, { recursive: true });

// CLI region selector — defaults to all three.
const VALID_REGIONS = new Set(['alimentary', 'hepatobiliary', 'pancreas']);
const CLI_ARGS = process.argv.slice(2);
const NO_DRACO = CLI_ARGS.includes('--no-draco');
const VERBOSE = CLI_ARGS.includes('--verbose') || CLI_ARGS.includes('-v');
const CLI_REGIONS = CLI_ARGS.filter((a) => VALID_REGIONS.has(a));
const ENABLED_REGIONS = CLI_REGIONS.length > 0
  ? new Set(CLI_REGIONS)
  : VALID_REGIONS;
console.log(`Building regions: ${[...ENABLED_REGIONS].join(', ')}${NO_DRACO ? ' (no Draco)' : ''}`);

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('');
  console.error('Z-Anatomy bundles the digestive tree inside its visceral FBX.');
  console.error('Download VisceralSystem100.fbx and convert it first:');
  console.error('');
  console.error('  curl -L -o VisceralSystem100.fbx \\');
  console.error('    https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/VisceralSystem100.fbx');
  console.error('  FBX2glTF -i VisceralSystem100.fbx -o tools/.cache/visceral --binary');
  console.error('');
  console.error('Then re-run: node tools/preprocess-digestive.mjs');
  process.exit(1);
}

// ── helpers (mirror tools/preprocess-respiratory.mjs) ──────────────

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}
function findFirstByCandidates(rootNodes, candidates) {
  for (const cand of candidates) {
    for (const top of rootNodes) {
      const hit = findByName(top, cand);
      if (hit) return { node: hit, matchedName: cand };
    }
  }
  return null;
}
function nodeLocalMatrix(node) { return node.getMatrix(); }
function composeWorldMatrix(node, ancestors) {
  const out = mat4.create();
  for (const a of ancestors) mat4.multiply(out, out, nodeLocalMatrix(a));
  mat4.multiply(out, out, nodeLocalMatrix(node));
  return out;
}
function transformPositions(positions, matrix) {
  const out = new Float32Array(positions.length);
  const v = vec3.create();
  for (let i = 0; i < positions.length; i += 3) {
    vec3.set(v, positions[i], positions[i + 1], positions[i + 2]);
    vec3.transformMat4(v, v, matrix);
    out[i] = v[0]; out[i + 1] = v[1]; out[i + 2] = v[2];
  }
  return out;
}
function transformNormals(normals, matrix) {
  const inv = mat4.create();
  if (!mat4.invert(inv, matrix)) return new Float32Array(normals);
  const it = mat4.create();
  mat4.transpose(it, inv);
  const out = new Float32Array(normals.length);
  const v = vec3.create();
  for (let i = 0; i < normals.length; i += 3) {
    vec3.set(v, normals[i], normals[i + 1], normals[i + 2]);
    const dir = mat4.clone(it);
    dir[12] = 0; dir[13] = 0; dir[14] = 0;
    vec3.transformMat4(v, v, dir);
    vec3.normalize(v, v);
    out[i] = v[0]; out[i + 1] = v[1]; out[i + 2] = v[2];
  }
  return out;
}

// A mirrored world matrix (negative determinant: Z-Anatomy builds many
// paired parts, such as the salivary glands, as mirror copies of the other
// side) turns every triangle's winding around, while the normals,
// transformed by the inverse transpose, still point outward. Reverse the
// index order of such triangles so their faces point outward again: an
// unflipped mirror copy renders inside-out (hollow, wrongly shaded).
function bakedIndices(prim, matrix) {
  const src = prim.getIndices()?.getArray();
  if (mat4.determinant(matrix) >= 0 || prim.getMode() !== 4) return src ? src.slice() : null;
  const out = src ? src.slice() : Uint32Array.from({ length: prim.getAttribute('POSITION').getCount() }, (_, i) => i);
  for (let i = 0; i + 2 < out.length; i += 3) {
    const t = out[i + 1];
    out[i + 1] = out[i + 2];
    out[i + 2] = t;
  }
  return out;
}

// ─── HOLE-FILL FOR HOLLOW Z-ANATOMY ORGANS ─────────────────────────
//
// Z-Anatomy ships the stomach with literal geometric cut-outs in the
// anterior body wall (educational cut-aways that expose the lumen).
// When rendered alongside the bones+muscles+pancreas they look like
// missing geometry — even with THREE.DoubleSide the user sees the back
// wall through the holes.
//
// This function takes the baked positions+indices of one primitive,
// finds every boundary edge (an edge that belongs to exactly one
// triangle), walks them into closed directed loops using the half-edge
// orientation from each owner triangle, then fan-triangulates each
// loop from its centroid to seal the hole. Returns a new
// {positions, indices, normals} triple with the patches appended.
//
// Loops smaller than `minLoopLen` (default 4) are discarded — those
// are usually degenerate triangles produced by ragged edges, not real
// holes. Loops larger than `maxLoopLen` (default 200) are also skipped
// to avoid filling unintended boundaries (e.g. a manifold edge of an
// open-tube organ where the open end is intentional).
function fillBoundaryLoops(positions, indices, normals, opts = {}) {
  const minLoopLen = opts.minLoopLen ?? 4;
  const maxLoopLen = opts.maxLoopLen ?? 200;

  // Build directed half-edge → triangle map. For each triangle (a,b,c)
  // we record the directed edges a→b, b→c, c→a. A boundary half-edge
  // is one whose reverse (b→a) is NOT also recorded — i.e. its twin
  // is missing.
  const halfEdges = new Map(); // "u|v" → triangleIndex (directed)
  const triCount = (indices.length / 3) | 0;
  for (let t = 0; t < triCount; t++) {
    const a = indices[t * 3];
    const b = indices[t * 3 + 1];
    const c = indices[t * 3 + 2];
    halfEdges.set(`${a}|${b}`, t);
    halfEdges.set(`${b}|${c}`, t);
    halfEdges.set(`${c}|${a}`, t);
  }

  // A boundary directed edge u→v exists when v→u is NOT in halfEdges.
  // We collect them into a successor map: at each boundary vertex v,
  // its "next" boundary vertex is unique because the loop is a 1-D
  // curve; if multiple appear we just pick first-seen (rare for clean
  // organ meshes).
  const nextByFrom = new Map(); // u → v (boundary direction)
  for (const [key, _t] of halfEdges) {
    const [uStr, vStr] = key.split('|');
    const u = +uStr, v = +vStr;
    const twin = `${v}|${u}`;
    if (!halfEdges.has(twin) && !nextByFrom.has(u)) {
      nextByFrom.set(u, v);
    }
  }

  if (nextByFrom.size === 0) return null; // closed mesh, nothing to do

  // Walk loops by following nextByFrom from every unvisited boundary
  // start vertex.
  const visited = new Set();
  const loops = [];
  for (const start of nextByFrom.keys()) {
    if (visited.has(start)) continue;
    const loop = [];
    let cur = start;
    let safety = 0;
    while (!visited.has(cur)) {
      visited.add(cur);
      loop.push(cur);
      const nxt = nextByFrom.get(cur);
      if (nxt === undefined) break;
      cur = nxt;
      if (++safety > maxLoopLen + 10) break; // runaway guard
    }
    if (cur === start && loop.length >= minLoopLen && loop.length <= maxLoopLen) {
      loops.push(loop);
    }
  }

  if (loops.length === 0) return null;

  // Build new position+normal+index arrays. Each loop adds 1 centroid
  // vertex + N fan triangles where N = loop length.
  const oldVertCount = (positions.length / 3) | 0;
  const newVertsCount = loops.length; // one centroid per loop
  const newTriCount = loops.reduce((acc, l) => acc + l.length, 0);

  const outPos = new Float32Array(positions.length + newVertsCount * 3);
  outPos.set(positions);
  const outNrm = normals
    ? new Float32Array(normals.length + newVertsCount * 3)
    : null;
  if (outNrm && normals) outNrm.set(normals);
  const outIdxLen = indices.length + newTriCount * 3;
  const useUint32 = (oldVertCount + newVertsCount) > 65535;
  const outIdx = useUint32
    ? new Uint32Array(outIdxLen)
    : new Uint16Array(outIdxLen);
  outIdx.set(indices);

  let writeVert = oldVertCount;
  let writeIdx = indices.length;

  for (const loop of loops) {
    // Centroid in world coords + an averaged normal (or fall back to
    // the loop-plane normal via Newell's method if no per-vertex
    // normals are provided).
    let cx = 0, cy = 0, cz = 0;
    let nx = 0, ny = 0, nz = 0;
    for (const v of loop) {
      cx += positions[v * 3];
      cy += positions[v * 3 + 1];
      cz += positions[v * 3 + 2];
      if (normals) {
        nx += normals[v * 3];
        ny += normals[v * 3 + 1];
        nz += normals[v * 3 + 2];
      }
    }
    cx /= loop.length;
    cy /= loop.length;
    cz /= loop.length;
    if (!normals) {
      // Newell's method: accumulate cross products of consecutive
      // edge pairs around the loop.
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i];
        const b = loop[(i + 1) % loop.length];
        const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
        const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2];
        nx += (ay - by) * (az + bz);
        ny += (az - bz) * (ax + bx);
        nz += (ax - bx) * (ay + by);
      }
    }
    const nlen = Math.hypot(nx, ny, nz) || 1;
    nx /= nlen; ny /= nlen; nz /= nlen;

    const centroidIdx = writeVert++;
    outPos[centroidIdx * 3] = cx;
    outPos[centroidIdx * 3 + 1] = cy;
    outPos[centroidIdx * 3 + 2] = cz;
    if (outNrm) {
      outNrm[centroidIdx * 3] = nx;
      outNrm[centroidIdx * 3 + 1] = ny;
      outNrm[centroidIdx * 3 + 2] = nz;
    }

    // Fan triangles. Boundary half-edges in nextByFrom point u→v with
    // the OPEN side (the hole) on the LEFT of the directed edge. To
    // make the new fan face OUTWARD (same as the surrounding mesh) we
    // wind the new triangles as (centroid, v, u) — the reverse of the
    // boundary direction.
    for (let i = 0; i < loop.length; i++) {
      const u = loop[i];
      const v = loop[(i + 1) % loop.length];
      outIdx[writeIdx++] = centroidIdx;
      outIdx[writeIdx++] = v;
      outIdx[writeIdx++] = u;
    }
  }

  return {
    positions: outPos,
    indices: outIdx,
    normals: outNrm,
    loops: loops.map((l) => l.length),
  };
}

// Mesh-name selector for hole-filling. Z-Anatomy's `Stomach` is the
// only digestive primitive currently known to ship with educational
// cut-aways — keep this list explicit so we don't accidentally fill
// the legitimately open ends of tubular organs (oesophagus, ducts).
const FILL_HOLES_FOR = new Set([
  'Stomach',
]);
function shouldFillHoles(name) {
  if (!name) return false;
  return FILL_HOLES_FOR.has(name);
}

// Same label-leader-probe filters as the respiratory pipeline. The
// visceral FBX uses identical conventions across all its subsystems.
const ANNOTATION_VERT_THRESHOLD = 64;
function isAnnotationMarker(node) {
  const mesh = node.getMesh();
  if (!mesh) return false;
  let total = 0;
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    if (pos) total += pos.getCount();
    if (total > ANNOTATION_VERT_THRESHOLD) return false;
  }
  return total > 0 && total <= ANNOTATION_VERT_THRESHOLD;
}
function isLabelProbe(node) {
  const name = node.getName() ?? '';
  return /\.j\s*$/i.test(name) || /\.i\s*$/i.test(name);
}

function collectMeshNodes(root, opts = {}) {
  const dropProbes = !!opts.dropProbes;
  const out = [];
  function walk(node, ancestorsBelowRoot) {
    if (node.getMesh() && !isAnnotationMarker(node) && !(dropProbes && isLabelProbe(node))) {
      out.push({ node, ancestorsBelowRoot: [...ancestorsBelowRoot] });
    }
    for (const c of node.listChildren()) walk(c, [...ancestorsBelowRoot, node]);
  }
  if (root.getMesh() && !isAnnotationMarker(root) && !(dropProbes && isLabelProbe(root))) {
    out.push({ node: root, ancestorsBelowRoot: [] });
  }
  for (const c of root.listChildren()) walk(c, []);
  return out;
}
function ancestorsToScene(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
  return out;
}

// ─── PROCEDURAL TUBE (rectum / anal canal) ─────────────────────────
//
// Z-Anatomy's VisceralSystem100.fbx ships the alimentary canal stopping
// at the sigmoid colon — there's no rectum or anal canal mesh in the
// source. We extrude a swept tube down from the sigmoid's bottom ring
// so the user sees the downstream end of the GI tract. The tube is
// procedural (not anatomically perfect) but visually plausible and
// labelled correctly so the runtime classifier picks it up as
// `rectum` (the metadata `rectum` kind covers both rectum + anal
// canal — see DigestiveSystem.tsx classifier regex /(rectum|anal|anus)/).
//
// Coordinate frame: same Z-Anatomy metres / Y-up world the rest of the
// preprocessor bakes into. Sigmoid bottom measured at (-0.0004, 0.8075,
// -0.0473) m via tools/_tmp_measure-sigmoid.mjs.

function _sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function _norm(a) { const L = Math.hypot(a[0],a[1],a[2]) || 1; return [a[0]/L, a[1]/L, a[2]/L]; }
function _cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function _dot(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }

function generateSweptTube(centerline, radii, segments = 24, capBottom = false) {
  const N = centerline.length;
  const M = segments;
  const ringVerts = N * M;
  const capVerts = capBottom ? 1 : 0;
  const positions = new Float32Array((ringVerts + capVerts) * 3);
  const normals   = new Float32Array((ringVerts + capVerts) * 3);
  const triCount  = (N - 1) * M * 2 + (capBottom ? M : 0);
  const indices   = new Uint16Array(triCount * 3);

  for (let i = 0; i < N; i++) {
    const c = centerline[i];
    const tRaw = i < N - 1
      ? _sub(centerline[i + 1], c)
      : _sub(c, centerline[i - 1]);
    const t = _norm(tRaw);
    let up = [0, 1, 0];
    if (Math.abs(_dot(up, t)) > 0.95) up = [1, 0, 0];
    const b = _norm(_cross(up, t));
    const n = _norm(_cross(t, b));
    const r = radii[i];
    for (let j = 0; j < M; j++) {
      const ang = (j / M) * Math.PI * 2;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const dx = cs * b[0] + sn * n[0];
      const dy = cs * b[1] + sn * n[1];
      const dz = cs * b[2] + sn * n[2];
      const idx = (i * M + j) * 3;
      positions[idx]     = c[0] + r * dx;
      positions[idx + 1] = c[1] + r * dy;
      positions[idx + 2] = c[2] + r * dz;
      normals[idx]     = dx;
      normals[idx + 1] = dy;
      normals[idx + 2] = dz;
    }
  }

  // Wind every triangle counter-clockwise seen from outside, so its face
  // normal agrees with the outward vertex normals above (the ring angle
  // runs from b toward n, and b × n = t, so (a, d, c) faces outward).
  let w = 0;
  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * M + j;
      const b = i * M + ((j + 1) % M);
      const c = (i + 1) * M + j;
      const d = (i + 1) * M + ((j + 1) % M);
      indices[w++] = a; indices[w++] = d; indices[w++] = c;
      indices[w++] = a; indices[w++] = b; indices[w++] = d;
    }
  }

  if (capBottom) {
    const c = centerline[N - 1];
    const tRaw = _sub(c, centerline[N - 2]);
    const t = _norm(tRaw);
    const capIdx = ringVerts;
    positions[capIdx * 3]     = c[0];
    positions[capIdx * 3 + 1] = c[1];
    positions[capIdx * 3 + 2] = c[2];
    normals[capIdx * 3]     = t[0];
    normals[capIdx * 3 + 1] = t[1];
    normals[capIdx * 3 + 2] = t[2];
    const lastRing = (N - 1) * M;
    for (let j = 0; j < M; j++) {
      const a = lastRing + j;
      const b = lastRing + ((j + 1) % M);
      indices[w++] = capIdx; indices[w++] = a; indices[w++] = b;
    }
  }

  return { positions, normals, indices };
}

function appendProceduralTube({ doc, scene, buffer, subgroupName, classifier, geom }) {
  const mesh = doc.createMesh(`${subgroupName}.mesh`);
  const prim = doc.createPrimitive().setMode(4); // TRIANGLES
  const posAcc = doc.createAccessor()
    .setType('VEC3').setArray(geom.positions).setBuffer(buffer);
  const nrmAcc = doc.createAccessor()
    .setType('VEC3').setArray(geom.normals).setBuffer(buffer);
  const idxAcc = doc.createAccessor()
    .setType('SCALAR').setArray(geom.indices).setBuffer(buffer);
  prim.setAttribute('POSITION', posAcc);
  prim.setAttribute('NORMAL',   nrmAcc);
  prim.setIndices(idxAcc);
  mesh.addPrimitive(prim);

  const subGroupNode = doc
    .createNode(`${subgroupName} - ${classifier}`)
    .setMatrix(mat4.create());
  subGroupNode.setExtras({
    ...subGroupNode.getExtras(),
    name: `${subgroupName} - ${classifier}`,
  });
  scene.addChild(subGroupNode);

  const meshNode = doc
    .createNode(subgroupName)
    .setMesh(mesh)
    .setMatrix(mat4.create());
  meshNode.setExtras({ ...meshNode.getExtras(), name: subgroupName });
  subGroupNode.addChild(meshNode);

  const triCount = (geom.indices.length / 3) | 0;
  const vertCount = (geom.positions.length / 3) | 0;
  console.log(
    `  + procedural "${subgroupName} - ${classifier}": ${vertCount} verts, ${triCount} tris`,
  );
}

// ── main pipeline ────────────────────────────────────────────────────

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

console.log('Reading', INPUT);
const sourceDoc = await io.read(INPUT);
const sourceRoot = sourceDoc.getRoot();
const sourceScene = sourceRoot.getDefaultScene() || sourceRoot.listScenes()[0];

{
  const tops = sourceScene.listChildren().map((n) => n.getName()).filter(Boolean);
  console.log(`  Source has ${tops.length} top-level groups:`);
  for (const name of tops) console.log(`    · ${name}`);
}

// `sources` items support a `candidates` array — useful because
// Z-Anatomy's group naming drifted slightly across exports (e.g.
// `Esophagus.g` vs `Oesophagus.g`, `Cecum.g` vs `Caecum.g`). The
// preprocessor tries each candidate in order and uses the first hit;
// failing all of them logs a warning and continues with the rest of
// the region so a single mis-named group doesn't sink the whole pass.
async function buildRegionDoc({ sources, classifierType, regionLabel, augment }) {
  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${regionLabel}`);
  outDoc.getRoot().setDefaultScene(outScene);

  const meshCache = new Map();
  const sourcePrimIds = new WeakMap();
  let nextPrimId = 0;
  const getSourcePrimId = (prim) => {
    let id = sourcePrimIds.get(prim);
    if (id === undefined) { id = ++nextPrimId; sourcePrimIds.set(prim, id); }
    return id;
  };
  let totalLeaves = 0;
  let resolved = 0;
  const bb = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };

  for (const src of sources) {
    const { candidates, subgroupName, dropProbes } = src;
    const resolvedHit = findFirstByCandidates(sourceScene.listChildren(), candidates);
    if (!resolvedHit) {
      console.warn(`  ! none of the candidate groups found for "${subgroupName}": [${candidates.join(', ')}]`);
      continue;
    }
    resolved++;
    const { node: target, matchedName } = resolvedHit;
    if (VERBOSE) console.log(`  · resolving "${subgroupName}" → matched "${matchedName}"`);

    const targetAncestors = ancestorsToScene(target);
    const leaves = collectMeshNodes(target, { dropProbes });

    const subGroupNode = outDoc
      .createNode(`${subgroupName} - ${classifierType}`)
      .setMatrix(mat4.create());
    subGroupNode.setExtras({
      ...subGroupNode.getExtras(),
      name: `${subgroupName} - ${classifierType}`,
    });
    outScene.addChild(subGroupNode);

    for (const { node, ancestorsBelowRoot } of leaves) {
      const sourceMesh = node.getMesh();
      if (!sourceMesh) continue;

      // CRITICAL: when the matched candidate is itself a mesh leaf
      // (e.g. bare 'Stomach', 'Liver', 'Pancreas', 'Gallbladder' rather
      // than a `.g` group), `node === target` and `ancestorsBelowRoot`
      // is empty. composeWorldMatrix appends `node`'s own matrix at the
      // end, so passing `target` in the ancestors list applies the
      // leaf's local TRS twice — squaring its scale (the source has
      // Stomach @ scale 0.25, which would otherwise compound to 0.0625
      // and shrink the rendered organ to ~1/4 of its intended size).
      // Skip `target` from ancestors when it IS the leaf node.
      const ancestorChain = node === target
        ? [...targetAncestors]
        : [...targetAncestors, target, ...ancestorsBelowRoot];
      const worldMatrix = composeWorldMatrix(node, ancestorChain);

      const prim0 = sourceMesh.listPrimitives()[0];
      const cacheKey = `p${getSourcePrimId(prim0)}|${[...worldMatrix].map((x) => x.toFixed(4)).join(',')}`;
      let bakedMesh = meshCache.get(cacheKey);
      if (!bakedMesh) {
        bakedMesh = outDoc.createMesh(node.getName() ? `${node.getName()}.mesh` : '');
        const fillHoles = shouldFillHoles(node.getName());
        for (const prim of sourceMesh.listPrimitives()) {
          const newPrim = outDoc.createPrimitive().setMode(prim.getMode());
          const sourceIndices = prim.getIndices();
          const pos = prim.getAttribute('POSITION');
          const nrm = prim.getAttribute('NORMAL');

          // Bake positions / normals first so the hole-fill works in
          // the same world frame the rest of the pipeline uses.
          let bakedPos = pos
            ? transformPositions(pos.getArray(), worldMatrix)
            : null;
          let bakedNrm = nrm
            ? transformNormals(nrm.getArray(), worldMatrix)
            : null;
          // Winding fixed for mirrored leaves before the hole-fill, which
          // winds its patches from the boundary direction.
          let idxArr = bakedIndices(prim, worldMatrix);

          if (fillHoles && bakedPos && idxArr) {
            // Promote 16-bit indices to a JS array so fill code can
            // grow beyond 65 535 cleanly.
            const filled = fillBoundaryLoops(bakedPos, idxArr, bakedNrm);
            if (filled) {
              console.log(
                `    hole-fill on "${node.getName()}": +${filled.loops.length} ` +
                `loop(s) [${filled.loops.join(',')}], +` +
                `${(filled.positions.length - bakedPos.length) / 3} verts, +` +
                `${(filled.indices.length - idxArr.length) / 3} tris`,
              );
              bakedPos = filled.positions;
              if (filled.normals) bakedNrm = filled.normals;
              idxArr = filled.indices;
            }
          }

          if (idxArr) {
            // Pick the smallest accessor type that still fits the
            // (possibly grown) vertex count.
            const vertCount = bakedPos ? (bakedPos.length / 3) | 0 : 0;
            const indicesType = vertCount > 65535
              ? 'SCALAR'
              : sourceIndices?.getType() ?? 'SCALAR';
            const finalIdx = vertCount > 65535
              ? new Uint32Array(idxArr)
              : (idxArr instanceof Uint32Array && vertCount <= 65535
                  ? new Uint16Array(idxArr)
                  : idxArr);
            const newIdx = outDoc.createAccessor()
              .setType(indicesType)
              .setArray(finalIdx)
              .setBuffer(buffer);
            newPrim.setIndices(newIdx);
          }
          if (bakedPos) {
            for (let j = 0; j < bakedPos.length; j += 3) {
              if (bakedPos[j] < bb.minX) bb.minX = bakedPos[j];
              if (bakedPos[j] > bb.maxX) bb.maxX = bakedPos[j];
              if (bakedPos[j+1] < bb.minY) bb.minY = bakedPos[j+1];
              if (bakedPos[j+1] > bb.maxY) bb.maxY = bakedPos[j+1];
              if (bakedPos[j+2] < bb.minZ) bb.minZ = bakedPos[j+2];
              if (bakedPos[j+2] > bb.maxZ) bb.maxZ = bakedPos[j+2];
            }
            const newPos = outDoc.createAccessor()
              .setType(pos.getType())
              .setArray(bakedPos)
              .setBuffer(buffer);
            newPrim.setAttribute('POSITION', newPos);
          }
          if (bakedNrm) {
            const newNrm = outDoc.createAccessor()
              .setType(nrm.getType())
              .setArray(bakedNrm)
              .setBuffer(buffer);
            newPrim.setAttribute('NORMAL', newNrm);
          }
          // Other vertex attributes (UVs, colors, joints, …): the
          // hole-fill adds new vertices that don't have these
          // attributes so we can't safely append them. Skip them on
          // hole-filled prims; otherwise copy through unchanged.
          const hasNewVerts = fillHoles && bakedPos &&
            (bakedPos.length > (pos ? pos.getArray().length : 0));
          for (const semantic of prim.listSemantics()) {
            if (semantic === 'POSITION' || semantic === 'NORMAL') continue;
            if (hasNewVerts) continue;
            const attr = prim.getAttribute(semantic);
            if (!attr) continue;
            const newAttr = outDoc.createAccessor()
              .setType(attr.getType())
              .setArray(attr.getArray().slice())
              .setBuffer(buffer);
            newPrim.setAttribute(semantic, newAttr);
          }
          bakedMesh.addPrimitive(newPrim);
        }
        meshCache.set(cacheKey, bakedMesh);
      }
      const newNode = outDoc.createNode(node.getName())
        .setMesh(bakedMesh)
        .setMatrix(mat4.create());
      newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
      subGroupNode.addChild(newNode);
      totalLeaves++;
    }
    console.log(`  ${matchedName} → ${subgroupName} - ${classifierType}: ${leaves.length} leaves`);
  }

  console.log(
    `${regionLabel}: ${totalLeaves} leaves baked total, ${outDoc.getRoot().listMeshes().length} unique meshes ` +
    `(${resolved}/${sources.length} source groups resolved)`,
  );
  if (totalLeaves > 0) {
    console.log(
      `  bbox (m, Z-Anatomy frame): ` +
      `x[${bb.minX.toFixed(3)}..${bb.maxX.toFixed(3)}] ` +
      `y[${bb.minY.toFixed(3)}..${bb.maxY.toFixed(3)}] ` +
      `z[${bb.minZ.toFixed(3)}..${bb.maxZ.toFixed(3)}]`,
    );
  }

  // Optional augmentation hook — runs AFTER leaf collection but BEFORE
  // prune/dedup so procedural meshes (e.g. the rectum + anal canal that
  // Z-Anatomy doesn't ship) participate in the same scene graph and
  // share the buffer with the rest of the region.
  let extraLeaves = 0;
  if (augment) {
    extraLeaves = (await augment({
      doc: outDoc,
      scene: outScene,
      buffer,
      classifierType,
    })) ?? 0;
  }

  await outDoc.transform(prune({ keepLeaves: false }), dedup());
  if (!NO_DRACO && (totalLeaves + extraLeaves) > 0) {
    outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  }
  return { doc: outDoc, totalLeaves: totalLeaves + extraLeaves };
}

// ── ALIMENTARY CANAL ─────────────────────────────────────────────────
if (ENABLED_REGIONS.has('alimentary')) {
  const { doc: alimentaryDoc, totalLeaves } = await buildRegionDoc({
    sources: [
      { candidates: ['Mouth.g', 'Oral cavity.g', 'Mouth'],                     subgroupName: 'Mouth',           dropProbes: true },
      // Note: Tongue / Salivary glands / Teeth (anterior+posterior) live
      // inside Mouth.g in Z-Anatomy's VisceralSystem source — listing them
      // again here would only produce "not found" warnings. Standalone
      // Teeth.g lives in SkeletalSystem100 and is built into a separate
      // dental.glb by tools/preprocess-dental.mjs.
      { candidates: ['Pharynx.g', 'Pharynx'],                                  subgroupName: 'Pharynx',         dropProbes: true },
      { candidates: ['Esophagus.g', 'Oesophagus.g', 'Esophagus', 'Oesophagus'], subgroupName: 'Esophagus',      dropProbes: true },
      { candidates: ['Stomach.g', 'Stomach'],                                  subgroupName: 'Stomach',         dropProbes: true },
      { candidates: ['Small intestine.g', 'Small intestine'],                  subgroupName: 'Small intestine', dropProbes: true },
      { candidates: ['Large intestine.g', 'Large intestine'],                  subgroupName: 'Large intestine', dropProbes: true },
      // Note: Rectum + Anal canal don't ship as separate meshes in
      // Z-Anatomy's VisceralSystem source — they're procedurally
      // appended below from the sigmoid colon's distal end.
    ],
    classifierType: 'alimentary',
    regionLabel: 'Alimentary canal',
    augment: async ({ doc, scene, buffer, classifierType }) => {
      // Sigmoid bottom (measured in tools/_tmp_measure-sigmoid.mjs):
      //   center = (-0.0004, 0.8075, -0.0473)  radius ≈ 6 mm
      // Anatomical descent: rectum runs ~10 cm down the sacral hollow,
      // dilates into the rectal ampulla, then turns anteriorly through
      // the levator ani; the anal canal angles forward ~80° and tapers
      // to the anal verge. We approximate with a 4-ring rectum that
      // stays roughly vertical (slight anterior drift in z) and a
      // 3-ring anal canal that pinches and turns forward+down.
      const rectumPath = [
        [-0.0004, 0.8075, -0.0473], // rectosigmoid junction (= sigmoid end)
        [-0.0008, 0.7820, -0.0420], // mid rectum (slight anterior)
        [-0.0010, 0.7580, -0.0320], // ampulla widest point
        [-0.0010, 0.7400, -0.0180], // distal rectum, approaching pelvic floor
      ];
      const rectumRadii = [0.0065, 0.0110, 0.0135, 0.0110];
      const rectumGeom = generateSweptTube(rectumPath, rectumRadii, 24, false);
      appendProceduralTube({
        doc, scene, buffer,
        subgroupName: 'Rectum',
        classifier: classifierType,
        geom: rectumGeom,
      });

      const analPath = [
        [-0.0010, 0.7400, -0.0180], // anorectal junction
        [-0.0005, 0.7180,  0.0010], // mid anal canal — sharp anterior turn
        [ 0.0000, 0.7050,  0.0140], // anal verge (perineum)
      ];
      const analRadii = [0.0095, 0.0065, 0.0040];
      const analGeom = generateSweptTube(analPath, analRadii, 20, true);
      appendProceduralTube({
        doc, scene, buffer,
        subgroupName: 'Anal canal',
        classifier: classifierType,
        geom: analGeom,
      });

      return 2; // two extra subgroups
    },
  });
  if (totalLeaves > 0) {
    await io.write(`${OUT_DIR}/alimentary.glb`, alimentaryDoc);
    console.log(`Wrote ${OUT_DIR}/alimentary.glb`);
  } else {
    console.warn('  ! alimentary region resolved 0 leaves — skipping write.');
  }
}

// ── HEPATOBILIARY (liver + gallbladder + bile ducts) ─────────────────
if (ENABLED_REGIONS.has('hepatobiliary')) {
  const { doc: hepatobiliaryDoc, totalLeaves } = await buildRegionDoc({
    sources: [
      { candidates: ['Liver.g', 'Liver'],                                      subgroupName: 'Liver',           dropProbes: true },
      { candidates: ['Gallbladder.g', 'Gall bladder.g', 'Gallbladder'],        subgroupName: 'Gallbladder',     dropProbes: true },
      { candidates: ['Extrahepatic bile ducts.g', 'Biliary tract.g', 'Bile ducts.g', 'Biliary system.g'], subgroupName: 'Biliary tract',   dropProbes: true },
    ],
    classifierType: 'hepatobiliary',
    regionLabel: 'Hepatobiliary',
  });
  if (totalLeaves > 0) {
    await io.write(`${OUT_DIR}/hepatobiliary.glb`, hepatobiliaryDoc);
    console.log(`Wrote ${OUT_DIR}/hepatobiliary.glb`);
  } else {
    console.warn('  ! hepatobiliary region resolved 0 leaves — skipping write.');
  }
}

// ── PANCREAS ─────────────────────────────────────────────────────────
if (ENABLED_REGIONS.has('pancreas')) {
  const { doc: pancreasDoc, totalLeaves } = await buildRegionDoc({
    sources: [
      { candidates: ['Pancreas.g', 'Pancreas'],                                subgroupName: 'Pancreas',        dropProbes: true },
      { candidates: ['Pancreatic duct', 'Accessory pancreatic duct', 'Pancreatic ducts.g', 'Pancreatic duct.g'], subgroupName: 'Pancreatic duct', dropProbes: true },
    ],
    classifierType: 'pancreas',
    regionLabel: 'Pancreas',
  });
  if (totalLeaves > 0) {
    await io.write(`${OUT_DIR}/pancreas.glb`, pancreasDoc);
    console.log(`Wrote ${OUT_DIR}/pancreas.glb`);
  } else {
    console.warn('  ! pancreas region resolved 0 leaves — skipping write.');
  }
}

console.log('Done.');
