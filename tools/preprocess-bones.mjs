// ─── Preprocess Z-Anatomy SkeletalSystem100 → per-bone GLBs ─────────
//
// Reads tools/.cache/SkeletalSystem100.glb, walks every renderable bone
// leaf, buckets leaves by canonical bone-id (via tools/zanatomyBoneIdMap),
// bakes each leaf's world transform into vertex POSITION + NORMAL, and
// emits one Draco-compressed GLB per bone-id under
// public/models/bones/bone_{id}.glb. The output frame is the standard
// Z-Anatomy frame (metres, Y-up, sacrum at y≈0.923 m), so the runtime
// can apply AT_SCALE / AT_POSITION exactly like the muscle and viscera
// systems do — replacing the BP3D-specific transform that produced the
// crooked-teeth / lateral-salivary problems.
//
// Architecture mirrors preprocess-dental.mjs (per-leaf bake, world
// matrix composed with the documented "double-matrix gotcha" guard),
// but emits one Document per bone rather than one Document for the
// whole region. The `bundleInto()` rule from zanatomyBoneIdMap appends
// extra primitives (sinuses, ethmoid air cells) into the parent bone's
// Document so clicking "frontal bone" highlights its sinus too.
//
// The first time this runs and detects an existing public/models/bones/
// directory whose contents predate this script, the directory is
// renamed to public/models/bones-bp3d-backup/ so the BP3D source is
// preserved for rollback. Subsequent runs simply overwrite.
//
// Mirrored leaves (negative-determinant world matrix: Z-Anatomy's
// left-side copies) get their triangle winding reversed while baking, so
// their faces point outward like the right side's (see bakedIndices).
//
// Filters applied per leaf:
//   * .j / .i / .t       label probes (existing convention)
//   * .e<n>l / .e<n>r    muscle origin markers
//   * .o<n>l / .o<n>r    muscle insertion markers
//   * shouldSkip(...)    teeth, laryngeal cartilages, nasal cartilages
//
// Usage:
//   node tools/preprocess-bones.mjs              # default (with Draco)
//   node tools/preprocess-bones.mjs --no-draco   # skip Draco encoding
//   node tools/preprocess-bones.mjs --no-backup  # don't back up old dir
//   node tools/preprocess-bones.mjs --verbose    # per-leaf log lines

import { Document, NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  KHRDracoMeshCompression,
} from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve, basename } from 'node:path';
import { existsSync, mkdirSync, renameSync, readdirSync } from 'node:fs';

import {
  shouldSkip,
  bundleInto,
  nameToId,
  ancestorGroupChain,
} from './zanatomyBoneIdMap.mjs';

const INPUT = resolve('tools/.cache/SkeletalSystem100.glb');
const OUT_DIR = resolve('public/models/bones');
const BACKUP_DIR = resolve('public/models/bones-bp3d-backup');

const NO_DRACO = process.argv.includes('--no-draco');
const NO_BACKUP = process.argv.includes('--no-backup');
const VERBOSE = process.argv.includes('--verbose') || process.argv.includes('-v');

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('Convert SkeletalSystem100.fbx first:');
  console.error('  FBX2glTF -i SkeletalSystem100.fbx -o tools/.cache/SkeletalSystem100 --binary');
  process.exit(1);
}

// ─── Backup the old BP3D bones directory the first time we see it ───
function backupExistingDir() {
  if (NO_BACKUP) return;
  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR, { recursive: true });
    return;
  }
  if (existsSync(BACKUP_DIR)) {
    // Backup already taken on a previous run. Don't wipe the current
    // OUT_DIR — io.write() overwrites in place. Note: if the bone-id
    // space ever shrinks, stale files will linger; remove them by
    // hand or via `git clean` outside the sandbox.
    if (VERBOSE) console.log(`  · backup exists at ${BACKUP_DIR}; outputs will overwrite existing files`);
    mkdirSync(OUT_DIR, { recursive: true });
    return;
  }
  // First-time: rename existing to backup.
  console.log(`Backing up existing ${OUT_DIR} → ${BACKUP_DIR}`);
  renameSync(OUT_DIR, BACKUP_DIR);
  mkdirSync(OUT_DIR, { recursive: true });
}
backupExistingDir();

// ─── matrix helpers (same as preprocess-dental.mjs) ────────────────

function composeWorldMatrix(node, ancestors) {
  // ancestors[] is the ancestor chain whose matrices should be folded
  // into world. The double-matrix gotcha: if the leaf node itself
  // already carries the mesh (which is the typical case for Z-Anatomy
  // bone leaves), we DO NOT include it in `ancestors`; we always include
  // it as the final multiply below. The caller is responsible for
  // omitting it from `ancestors` to avoid squaring its scale.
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

// ─── Filters identical to preprocess-dental.mjs ─────────────────────
const LABEL_PROBE_RE = /\.(j|i|t)\s*$/i;
const MUSCLE_MARKER_RE = /\.([eo])\d*[lr]\s*$/i;

function isLabelProbe(node) { return LABEL_PROBE_RE.test(node.getName() ?? ''); }
function isMuscleMarker(node) { return MUSCLE_MARKER_RE.test(node.getName() ?? ''); }

function ancestorsToScene(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
  return out;
}

// ─── main pipeline ──────────────────────────────────────────────────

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

// ─── 1. Walk every leaf, classify, bucket by output bone-id ─────────
//
// Each bucket entry collects the (node, worldMatrix) pairs that should
// be baked into a single output GLB.
const bucketsByBoneId = new Map(); // id -> [{ node, worldMatrix, sourceLabel }]

function recordLeaf(node, outId, sourceLabel) {
  if (!bucketsByBoneId.has(outId)) bucketsByBoneId.set(outId, []);
  // Compute world matrix WITH the double-matrix guard: ancestorsToScene
  // returns ancestors not including `node` itself, which is correct,
  // and composeWorldMatrix multiplies `node.getMatrix()` once at the end.
  const worldMatrix = composeWorldMatrix(node, ancestorsToScene(node));
  bucketsByBoneId.get(outId).push({ node, worldMatrix, sourceLabel });
}

let stats = { total: 0, skippedLabel: 0, skippedMuscle: 0, skippedRule: 0, mapped: 0, bundled: 0, unmapped: 0 };

function walkAndClassify(node) {
  const mesh = node.getMesh();
  if (mesh) {
    stats.total++;
    if (isLabelProbe(node)) {
      stats.skippedLabel++;
    } else if (isMuscleMarker(node)) {
      stats.skippedMuscle++;
    } else {
      const groupChain = ancestorGroupChain(node);
      const name = node.getName() || '';
      if (shouldSkip(name, groupChain)) {
        stats.skippedRule++;
      } else {
        const bundleParent = bundleInto(name);
        if (bundleParent) {
          recordLeaf(node, bundleParent, `${name} → ${bundleParent}`);
          stats.bundled++;
        } else {
          const id = nameToId(name);
          if (id) {
            recordLeaf(node, id, name);
            stats.mapped++;
          } else {
            console.warn(`  ! UNMAPPED leaf: "${name}"  (groups: ${groupChain.join(' > ')})`);
            stats.unmapped++;
          }
        }
      }
    }
  }
  for (const c of node.listChildren()) walkAndClassify(c);
}
for (const top of sourceScene.listChildren()) walkAndClassify(top);

console.log('Classification:');
console.log(`  total leaves with mesh:    ${stats.total}`);
console.log(`  skipped (label probe):     ${stats.skippedLabel}`);
console.log(`  skipped (muscle marker):   ${stats.skippedMuscle}`);
console.log(`  skipped (rule: teeth/cartilages): ${stats.skippedRule}`);
console.log(`  mapped → own GLB:          ${stats.mapped}`);
console.log(`  bundled → parent GLB:      ${stats.bundled}`);
console.log(`  unmapped (BUG):            ${stats.unmapped}`);
console.log(`  output bone-ids:           ${bucketsByBoneId.size}`);

if (stats.unmapped > 0) {
  console.error('FAIL: unmapped leaves detected. Aborting.');
  process.exit(1);
}

// ─── 2. For each bucket, build a Document and write one GLB ─────────

const wholeBb = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
let totalBytes = 0;
const sortedIds = [...bucketsByBoneId.keys()].sort();
let progressIndex = 0;

for (const boneId of sortedIds) {
  progressIndex++;
  const entries = bucketsByBoneId.get(boneId);
  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`bone_${boneId}`);
  outDoc.getRoot().setDefaultScene(outScene);

  const boneRoot = outDoc.createNode(`bone_${boneId}`).setMatrix(mat4.create());
  outScene.addChild(boneRoot);

  let leafCount = 0;
  let primCount = 0;
  let vertCount = 0;

  for (const { node, worldMatrix, sourceLabel } of entries) {
    const sourceMesh = node.getMesh();
    if (!sourceMesh) continue;

    const bakedMesh = outDoc.createMesh(node.getName() || sourceLabel);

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
          if (baked[j]   < wholeBb.minX) wholeBb.minX = baked[j];
          if (baked[j]   > wholeBb.maxX) wholeBb.maxX = baked[j];
          if (baked[j+1] < wholeBb.minY) wholeBb.minY = baked[j+1];
          if (baked[j+1] > wholeBb.maxY) wholeBb.maxY = baked[j+1];
          if (baked[j+2] < wholeBb.minZ) wholeBb.minZ = baked[j+2];
          if (baked[j+2] > wholeBb.maxZ) wholeBb.maxZ = baked[j+2];
        }
        const newPos = outDoc.createAccessor()
          .setType(pos.getType())
          .setArray(baked)
          .setBuffer(buffer);
        newPrim.setAttribute('POSITION', newPos);
        vertCount += pos.getCount();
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
      primCount++;
    }

    const newNode = outDoc
      .createNode(node.getName() || sourceLabel)
      .setMesh(bakedMesh)
      .setMatrix(mat4.create());
    boneRoot.addChild(newNode);
    leafCount++;
  }

  await outDoc.transform(prune({ keepLeaves: false }), dedup());
  if (!NO_DRACO) {
    outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  }

  const outPath = `${OUT_DIR}/bone_${boneId}.glb`;
  await io.write(outPath, outDoc);

  // Read back the byte size for reporting.
  const stat = await import('node:fs').then((m) => m.statSync(outPath));
  totalBytes += stat.size;

  if (VERBOSE || progressIndex % 25 === 0 || progressIndex === sortedIds.length) {
    const sizeKB = (stat.size / 1024).toFixed(1);
    console.log(
      `  [${String(progressIndex).padStart(3)}/${sortedIds.length}] bone_${boneId}.glb  ` +
      `${leafCount}-leaf  ${primCount}-prim  ${vertCount.toLocaleString()}-vert  ${sizeKB} KB`,
    );
  }
}

const totalMB = (totalBytes / 1024 / 1024).toFixed(2);

console.log(`\nWrote ${sortedIds.length} GLBs to ${OUT_DIR}`);
console.log(`Total size: ${totalMB} MB`);
console.log(
  `Whole-skeleton bbox (m, Z-Anatomy frame): ` +
  `x[${wholeBb.minX.toFixed(3)}..${wholeBb.maxX.toFixed(3)}] ` +
  `y[${wholeBb.minY.toFixed(3)}..${wholeBb.maxY.toFixed(3)}] ` +
  `z[${wholeBb.minZ.toFixed(3)}..${wholeBb.maxZ.toFixed(3)}]`,
);
console.log('Done.');
