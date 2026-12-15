// Extract the (male) reproductive tree from Z-Anatomy's VisceralSystem100
// FBX (converted to tools/.cache/visceral.glb via FBX2glTF v0.9.7), bake
// world transforms into vertex positions + normals, partition into three
// regional GLBs, and emit Draco-compressed output to
// public/models/reproductive/.
//
//   /models/reproductive/gonads.glb   — Testis L/R + Epididymis L/R      (4)
//   /models/reproductive/ducts.glb    — Ductus deferens L/R, Seminal
//                                       gland L/R, Prostate, Ejaculatory
//                                       duct L/R                         (7)
//   /models/reproductive/external.glb — Glans penis, Corpus cavernosum,
//                                       Corpus spongiosum                (3)
//
// SOURCE: Z-Anatomy bundles the genital tree inside `Genital systems.g`
// in the visceral FBX. Note that THIS conversion contains ONLY the male
// genital system — there is no `Female genital system.g` node anywhere in
// the file (verified 2026-05-14 against the converted GLB). Female
// reproductive anatomy will need a separate Z-Anatomy source; until then
// the `female_repro` child stays unbuilt and ReproductiveSystem.tsx
// renders nothing when the gender toggle is set to female.
//
// Inventory of `Male genital system.g` (verified 2026-05-14 against the
// converted GLB, see tools/_tmp_inspect_reproductive.mjs):
//
//   Male internal genitalia.g
//     Testis.r                  680 verts  → gonads.glb   (root leaf — see note)
//     Testis.l                  680 verts  → gonads.glb
//     Epididymis.r              218 verts  → gonads.glb
//     Epididymis.l              218 verts  → gonads.glb
//     Ductus deferens.l        2665 verts  → ducts.glb
//     Ductus deferens.r        2665 verts  → ducts.glb
//     Seminal gland.r           182 verts  → ducts.glb
//     Seminal gland.l           182 verts  → ducts.glb
//     Prostate                  236 verts  → ducts.glb
//     Ejaculatory duct.l        481 verts  → ducts.glb
//     Ejaculatory duct.r        481 verts  → ducts.glb
//   Male external genitalia.g / Penis.g
//     Glans penis               694 verts  → external.glb
//     Corpus cavernosum of penis 646 verts → external.glb
//     Corpus spongiosum of penis 282 verts → external.glb
//
//   *.j / *.t annotation markers (24 verts each) → dropped by the
//   ≤ 64-vert isAnnotationMarker() filter, same approach as the urinary
//   and respiratory preprocessors.
//
// ROOT-LEAF NOTE: `Testis.r` is a mesh node that ALSO owns child nodes
// (six `.t` label-leader groups). collectLeaves() treats any non-
// annotation mesh node as a leaf and does NOT recurse into it, so the
// `.t` probes underneath are simply never visited. The world matrix for
// every leaf is composed from its full ancestor chain via
// ancestorsToScene() — which never includes the leaf itself — so the
// "preprocessor double-matrix gotcha" cannot bite here.
//
// Usage:
//   node tools/preprocess-reproductive.mjs                       # all three
//   node tools/preprocess-reproductive.mjs gonads                # one region
//   node tools/preprocess-reproductive.mjs ducts external        # multiple
//   node tools/preprocess-reproductive.mjs external --no-draco   # skip Draco
//
// Single-region modes exist because the full Draco-encode pass for all
// three regions can exceed a tight CI/sandbox budget; running regions one
// at a time keeps each invocation small.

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
const OUT_DIR = resolve('public/models/reproductive');
mkdirSync(OUT_DIR, { recursive: true });

// CLI region selector — defaults to all three.
const VALID_REGIONS = new Set(['gonads', 'ducts', 'external']);
const CLI_ARGS = process.argv.slice(2);
const NO_DRACO = CLI_ARGS.includes('--no-draco');
const CLI_REGIONS = CLI_ARGS.filter((a) => VALID_REGIONS.has(a));
const ENABLED_REGIONS = CLI_REGIONS.length > 0
  ? new Set(CLI_REGIONS)
  : VALID_REGIONS;
console.log(`Building regions: ${[...ENABLED_REGIONS].join(', ')}${NO_DRACO ? ' (no Draco)' : ''}`);

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('');
  console.error('Z-Anatomy bundles the genital tree inside its visceral FBX.');
  console.error('Download VisceralSystem100.fbx and convert it first:');
  console.error('');
  console.error('  curl -L -o VisceralSystem100.fbx \\');
  console.error('    https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/VisceralSystem100.fbx');
  console.error('  FBX2glTF -i VisceralSystem100.fbx -o tools/.cache/visceral --binary');
  console.error('');
  console.error('Then re-run: node tools/preprocess-reproductive.mjs');
  process.exit(1);
}

// ── helpers ───────────────────────────────────────────────────────────

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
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
// paired parts as mirror copies of the other side) turns every triangle's
// winding around, while the normals, transformed by the inverse transpose,
// still point outward. Reverse the index order of such triangles so their
// faces point outward again: an unflipped mirror copy renders inside-out
// (hollow, wrongly shaded).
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

// Z-Anatomy ships `.t` / `.j` / `.i` label-leader probes (~24 verts each)
// next to real anatomy. Filter on vertex count; the smallest real
// reproductive mesh is 182 verts so 64 is a safe upper bound.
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

// Recursively collect every real anatomical leaf under `root`. A node is
// a leaf the moment it owns a (non-annotation) mesh — we do NOT recurse
// into it, so `Testis.r`'s six `.t` label-leader children are never
// visited. Annotation-only mesh nodes are dropped; group nodes (no mesh)
// are recursed through.
function collectLeaves(root, acc = []) {
  for (const c of root.listChildren()) {
    if (c.getMesh()) {
      if (!isAnnotationMarker(c)) acc.push(c);
      // leaf (or annotation) — do not recurse further
    } else {
      collectLeaves(c, acc);
    }
  }
  return acc;
}

function ancestorsToScene(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
  return out;
}

// ── main pipeline ──────────────────────────────────────────────────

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

// Resolve `Male genital system.g` once — every region pulls from this
// single subtree. (We deliberately resolve the *male* group rather than
// the parent `Genital systems.g` so that, if a future source file adds a
// female subtree, this preprocessor keeps emitting only male organs and
// a separate preprocessor can own the female tree.)
let maleRoot = null;
for (const top of sourceScene.listChildren()) {
  maleRoot = findByName(top, 'Male genital system.g');
  if (maleRoot) break;
}
if (!maleRoot) {
  console.error('Could not locate "Male genital system.g" under the source scene.');
  console.error('Verify tools/.cache/visceral.glb is the Z-Anatomy VisceralSystem100 FBX conversion.');
  process.exit(1);
}

// Pull every leaf once and key by exact name. The region builders just
// pick the names they want out of this map.
const allLeaves = collectLeaves(maleRoot);
const leafByName = new Map();
for (const node of allLeaves) leafByName.set(node.getName(), node);
console.log(`  Found ${allLeaves.length} reproductive leaves (annotation probes filtered):`);
for (const node of allLeaves) {
  const m = node.getMesh();
  const verts = m ? m.listPrimitives().reduce((s, p) => s + (p.getAttribute('POSITION')?.getCount() ?? 0), 0) : 0;
  console.log(`    · ${node.getName()} (${verts}v)`);
}

// `regionSpec.leaves` lists the exact source-mesh names we want in this
// regional GLB. `subgroupName` becomes the parent node in the output.
async function buildRegionDoc({ leaves, subgroupName, classifierType, regionLabel }) {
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

  const subGroupNode = outDoc
    .createNode(`${subgroupName} - ${classifierType}`)
    .setMatrix(mat4.create());
  subGroupNode.setExtras({
    ...subGroupNode.getExtras(),
    name: `${subgroupName} - ${classifierType}`,
  });
  outScene.addChild(subGroupNode);

  let totalLeaves = 0;
  const bb = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };

  for (const sourceName of leaves) {
    const node = leafByName.get(sourceName);
    if (!node) { console.warn(`  ! source mesh not found: ${sourceName}`); continue; }
    const sourceMesh = node.getMesh();
    if (!sourceMesh) continue;

    // Full ancestor chain, scene → … → parent of node. ancestorsToScene()
    // never includes `node` itself, so its own matrix is applied exactly
    // once by composeWorldMatrix() — no double-matrix even for the
    // `Testis.r` root leaf.
    const worldMatrix = composeWorldMatrix(node, ancestorsToScene(node));

    const prim0 = sourceMesh.listPrimitives()[0];
    const cacheKey = `p${getSourcePrimId(prim0)}|${[...worldMatrix].map((x) => x.toFixed(4)).join(',')}`;
    let bakedMesh = meshCache.get(cacheKey);
    if (!bakedMesh) {
      bakedMesh = outDoc.createMesh(node.getName() ? `${node.getName()}.mesh` : '');
      for (const prim of sourceMesh.listPrimitives()) {
        const newPrim = outDoc.createPrimitive().setMode(prim.getMode());
        const indices = bakedIndices(prim, worldMatrix);
        if (indices) {
          const newIdx = outDoc.createAccessor()
            .setType('SCALAR')
            .setArray(indices)
            .setBuffer(buffer);
          newPrim.setIndices(newIdx);
        }
        const pos = prim.getAttribute('POSITION');
        if (pos) {
          const baked = transformPositions(pos.getArray(), worldMatrix);
          for (let j = 0; j < baked.length; j += 3) {
            if (baked[j] < bb.minX) bb.minX = baked[j];
            if (baked[j] > bb.maxX) bb.maxX = baked[j];
            if (baked[j+1] < bb.minY) bb.minY = baked[j+1];
            if (baked[j+1] > bb.maxY) bb.maxY = baked[j+1];
            if (baked[j+2] < bb.minZ) bb.minZ = baked[j+2];
            if (baked[j+2] > bb.maxZ) bb.maxZ = baked[j+2];
          }
          const newPos = outDoc.createAccessor()
            .setType(pos.getType())
            .setArray(baked)
            .setBuffer(buffer);
          newPrim.setAttribute('POSITION', newPos);
        }
        const nrm = prim.getAttribute('NORMAL');
        if (nrm) {
          const baked = transformNormals(nrm.getArray(), worldMatrix);
          const newNrm = outDoc.createAccessor()
            .setType(nrm.getType())
            .setArray(baked)
            .setBuffer(buffer);
          newPrim.setAttribute('NORMAL', newNrm);
        }
        for (const semantic of prim.listSemantics()) {
          if (semantic === 'POSITION' || semantic === 'NORMAL') continue;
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

  console.log(
    `${regionLabel}: ${totalLeaves} leaves baked, ${outDoc.getRoot().listMeshes().length} unique meshes`,
  );
  console.log(
    `  bbox (m, Z-Anatomy frame): ` +
    `x[${bb.minX.toFixed(3)}..${bb.maxX.toFixed(3)}] ` +
    `y[${bb.minY.toFixed(3)}..${bb.maxY.toFixed(3)}] ` +
    `z[${bb.minZ.toFixed(3)}..${bb.maxZ.toFixed(3)}]`,
  );

  await outDoc.transform(prune({ keepLeaves: false }), dedup());
  if (!NO_DRACO) {
    outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  }
  return outDoc;
}

// ── GONADS (testes + epididymes) ───────────────────────────────────
if (ENABLED_REGIONS.has('gonads')) {
  const doc = await buildRegionDoc({
    leaves: ['Testis.l', 'Testis.r', 'Epididymis.l', 'Epididymis.r'],
    subgroupName: 'Gonads',
    classifierType: 'gonads',
    regionLabel: 'Gonads',
  });
  await io.write(`${OUT_DIR}/gonads.glb`, doc);
  console.log(`Wrote ${OUT_DIR}/gonads.glb`);
}

// ── DUCTS & GLANDS (ductus deferens, seminal glands, prostate, ejac. ducts) ──
if (ENABLED_REGIONS.has('ducts')) {
  const doc = await buildRegionDoc({
    leaves: [
      'Ductus deferens.l', 'Ductus deferens.r',
      'Seminal gland.l', 'Seminal gland.r',
      'Prostate',
      'Ejaculatory duct.l', 'Ejaculatory duct.r',
    ],
    subgroupName: 'Ducts',
    classifierType: 'ducts',
    regionLabel: 'Ducts & Glands',
  });
  await io.write(`${OUT_DIR}/ducts.glb`, doc);
  console.log(`Wrote ${OUT_DIR}/ducts.glb`);
}

// ── EXTERNAL (penis: glans + erectile bodies) ──────────────────────
if (ENABLED_REGIONS.has('external')) {
  const doc = await buildRegionDoc({
    leaves: [
      'Glans penis',
      'Corpus cavernosum of penis',
      'Corpus spongiosum of penis',
    ],
    subgroupName: 'External',
    classifierType: 'external',
    regionLabel: 'External Genitalia',
  });
  await io.write(`${OUT_DIR}/external.glb`, doc);
  console.log(`Wrote ${OUT_DIR}/external.glb`);
}

console.log('Done.');
