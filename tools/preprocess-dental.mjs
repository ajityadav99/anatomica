// Extract dental enamel from Z-Anatomy's SkeletalSystem100.glb (the
// teeth ship under `Teeth.g` in the skeletal source, NOT the visceral
// one used by preprocess-digestive.mjs), bake their world transforms
// into vertex positions, drop the `.j` label-probe leaves, and emit
// a Draco-compressed dental.glb that the digestive runtime loads as a
// fourth file alongside alimentary / hepatobiliary / pancreas.
//
// Anatomically the teeth are part of the alimentary canal — they're
// just sourced from the skeletal FBX because Z-Anatomy bundles dental
// enamel with the bones rather than the soft-tissue viscera. The
// emitted subgroups use the `- alimentary` suffix so DigestiveSystem.tsx's
// classifier picks them up as kind `tooth` via the regex
// /(tooth|teeth|enamel|incisor|canine|molar|premolar)/.
//
// Source coordinate frame matches the rest of Z-Anatomy: metres /
// Y-up, sacrum at y ≈ 0.923 m. Same AT_SCALE / AT_POSITION transforms
// at render time will drop the teeth into the correct mouth cavity.
//
// Usage:
//   node tools/preprocess-dental.mjs              # default
//   node tools/preprocess-dental.mjs --no-draco   # skip Draco
//
// Produces:
//   public/models/digestive/dental.glb  — anterior + posterior teeth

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

const INPUT = resolve('tools/.cache/SkeletalSystem100.glb');
const OUT_DIR = resolve('public/models/digestive');
const OUT_FILE = `${OUT_DIR}/dental.glb`;
mkdirSync(OUT_DIR, { recursive: true });

const NO_DRACO = process.argv.includes('--no-draco');
const VERBOSE = process.argv.includes('--verbose') || process.argv.includes('-v');

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('Convert SkeletalSystem100.fbx first:');
  console.error('  FBX2glTF -i SkeletalSystem100.fbx -o tools/.cache/SkeletalSystem100 --binary');
  process.exit(1);
}

// ── helpers ────────────────────────────────────────────────────────

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}
function composeWorldMatrix(node, ancestors) {
  const out = mat4.create();
  for (const a of ancestors) mat4.multiply(out, out, a.getMatrix());
  mat4.multiply(out, out, node.getMatrix());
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

// A mirrored world matrix (negative determinant: Z-Anatomy builds most
// left-side parts as mirror copies of the right) turns every triangle's
// winding around, while the normals, transformed by the inverse transpose,
// still point outward. Reverse the index order of such triangles so their
// faces point outward again: the materials cull back faces, so an unflipped
// mirror copy renders inside-out (hollow, wrongly shaded).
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

// Same probe filters as preprocess-digestive.mjs: skeletal FBX uses
// the same `.j` / `.i` label-probe convention.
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
  return /\.j\s*$/i.test(name) || /\.i\s*$/i.test(name) || /\.t\s*$/i.test(name);
}

function collectMeshNodes(root) {
  const out = [];
  function walk(node, ancestors) {
    if (node.getMesh() && !isAnnotationMarker(node) && !isLabelProbe(node)) {
      out.push({ node, ancestorsBelowRoot: [...ancestors] });
    }
    for (const c of node.listChildren()) walk(c, [...ancestors, node]);
  }
  if (root.getMesh() && !isAnnotationMarker(root) && !isLabelProbe(root)) {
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
const sourceScene = sourceDoc.getRoot().getDefaultScene()
  || sourceDoc.getRoot().listScenes()[0];

const teethRoot = findByName(sourceScene, 'Teeth.g');
if (!teethRoot) {
  console.error('Teeth.g not found in skeletal source.');
  process.exit(1);
}

// Two anatomical subgroups under Teeth.g — anterior (incisors + canines)
// and posterior (premolars + molars). We split them so the user-facing
// metadata can show "Anterior teeth" / "Posterior teeth" as discrete
// dental subgroups while the runtime classifier still maps both to kind
// `tooth`.
const SUBGROUPS = [
  { sourceName: 'Anterior teeth.g',  subgroupName: 'Anterior teeth'  },
  { sourceName: 'Posterior teeth.g', subgroupName: 'Posterior teeth' },
];

const outDoc = new Document().setLogger(sourceDoc.getLogger());
const buffer = outDoc.createBuffer();
const outScene = outDoc.createScene('Anatomica Dental');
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
const bb = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };

for (const { sourceName, subgroupName } of SUBGROUPS) {
  const target = findByName(teethRoot, sourceName);
  if (!target) {
    console.warn(`  ! source group "${sourceName}" not found under Teeth.g`);
    continue;
  }
  if (VERBOSE) console.log(`  · resolving "${subgroupName}" → "${sourceName}"`);

  const targetAncestors = ancestorsToScene(target);
  const leaves = collectMeshNodes(target);

  // Subgroup classifier suffix is `- alimentary` so DigestiveSystem.tsx
  // groups dental meshes inside the alimentary region (anatomically
  // correct — teeth are part of the alimentary canal, just sourced
  // from the skeletal FBX). The leaf names ("Upper canine.r" etc.)
  // already match the tooth classifier regex.
  const subGroupNode = outDoc
    .createNode(`${subgroupName} - alimentary`)
    .setMatrix(mat4.create());
  subGroupNode.setExtras({
    ...subGroupNode.getExtras(),
    name: `${subgroupName} - alimentary`,
  });
  outScene.addChild(subGroupNode);

  for (const { node, ancestorsBelowRoot } of leaves) {
    const sourceMesh = node.getMesh();
    if (!sourceMesh) continue;

    // Same double-matrix guard as preprocess-digestive.mjs.
    const ancestorChain = node === target
      ? [...targetAncestors]
      : [...targetAncestors, target, ...ancestorsBelowRoot];
    const worldMatrix = composeWorldMatrix(node, ancestorChain);

    const prim0 = sourceMesh.listPrimitives()[0];
    const cacheKey = `p${getSourcePrimId(prim0)}|${[...worldMatrix].map((x) => x.toFixed(4)).join(',')}`;
    let bakedMesh = meshCache.get(cacheKey);
    if (!bakedMesh) {
      bakedMesh = outDoc.createMesh(node.getName() ? `${node.getName()}.mesh` : '');
      for (const prim of sourceMesh.listPrimitives()) {
        const newPrim = outDoc.createPrimitive().setMode(prim.getMode());
        const indices = bakedIndices(prim, worldMatrix);
        const pos = prim.getAttribute('POSITION');
        const nrm = prim.getAttribute('NORMAL');

        if (indices) {
          const newIdx = outDoc.createAccessor()
            .setType('SCALAR')
            .setArray(indices)
            .setBuffer(buffer);
          newPrim.setIndices(newIdx);
        }
        if (pos) {
          const baked = transformPositions(pos.getArray(), worldMatrix);
          for (let j = 0; j < baked.length; j += 3) {
            if (baked[j]   < bb.minX) bb.minX = baked[j];
            if (baked[j]   > bb.maxX) bb.maxX = baked[j];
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
  console.log(`  ${sourceName} → ${subgroupName} - alimentary: ${leaves.length} leaves`);
}

console.log(
  `Dental: ${totalLeaves} leaves baked total, ${outDoc.getRoot().listMeshes().length} unique meshes`,
);
if (totalLeaves > 0) {
  console.log(
    `  bbox (m, Z-Anatomy frame): ` +
    `x[${bb.minX.toFixed(3)}..${bb.maxX.toFixed(3)}] ` +
    `y[${bb.minY.toFixed(3)}..${bb.maxY.toFixed(3)}] ` +
    `z[${bb.minZ.toFixed(3)}..${bb.maxZ.toFixed(3)}]`,
  );
}

await outDoc.transform(prune({ keepLeaves: false }), dedup());
if (!NO_DRACO && totalLeaves > 0) {
  outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
}

if (totalLeaves > 0) {
  await io.write(OUT_FILE, outDoc);
  console.log(`Wrote ${OUT_FILE}`);
} else {
  console.warn('  ! 0 dental leaves — skipping write.');
}
console.log('Done.');
