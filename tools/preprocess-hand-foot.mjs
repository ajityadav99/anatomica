// Extract intrinsic hand- and foot-muscle subtrees from Z-Anatomy's
// MuscularSystem100.fbx, bake their world transforms, rename groups to the
// "X - muscles" convention used by Anatomica's classifier, and emit
// Draco-compressed GLBs to public/models/regions/.
//
// Mirrors what tools/preprocess-head-neck.mjs did for cranial + cervical
// muscle groups (the script is no longer on disk; this implementation is
// reconstructed from the documented behaviour in
// public/models/muscles/ATTRIBUTION.md).
//
// Requires:
//   - tools/.cache/MuscularSystem100.glb (output of FBX2glTF v0.9.7 against
//     Z-Anatomy's MuscularSystem100.fbx, PC-Version branch)
//   - draco3dgltf, @gltf-transform/{core,extensions,functions} resolvable
//     from a sibling install dir.
//
// Usage:
//   node tools/preprocess-hand-foot.mjs

import { Document, NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  KHRDracoMeshCompression,
} from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4, vec3, quat } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

const INPUT = resolve('tools/.cache/MuscularSystem100.glb');
const OUT_HAND = resolve('public/models/regions/hand.glb');
const OUT_FOOT = resolve('public/models/regions/foot.glb');

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('Run FBX2glTF on Z-Anatomy MuscularSystem100.fbx first.');
  process.exit(1);
}

// ── helpers ─────────────────────────────────────────────────────────

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}

function nodeLocalMatrix(node) {
  // gltf-transform: getMatrix() returns the local TRS as a column-major mat4
  return node.getMatrix();
}

function composeWorldMatrix(node, ancestors) {
  // Multiply parent matrices top-down: world = parent_world * local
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
    out[i] = v[0];
    out[i + 1] = v[1];
    out[i + 2] = v[2];
  }
  return out;
}

function transformNormals(normals, matrix) {
  // Use the inverse transpose (same as direction transform if no shear /
  // anisotropic scale). For uniform scale this is just `matrix` minus
  // translation, but we play safe.
  const inv = mat4.create();
  if (!mat4.invert(inv, matrix)) {
    return new Float32Array(normals); // singular — fall back to identity
  }
  const it = mat4.create();
  mat4.transpose(it, inv);

  const out = new Float32Array(normals.length);
  const v = vec3.create();
  for (let i = 0; i < normals.length; i += 3) {
    vec3.set(v, normals[i], normals[i + 1], normals[i + 2]);
    // transformMat4 applies translation; we want only the 3x3 part. Build a
    // dir-transform matrix by zeroing translation.
    const dir = mat4.clone(it);
    dir[12] = 0;
    dir[13] = 0;
    dir[14] = 0;
    vec3.transformMat4(v, v, dir);
    vec3.normalize(v, v);
    out[i] = v[0];
    out[i + 1] = v[1];
    out[i + 2] = v[2];
  }
  return out;
}

// A mirrored world matrix (negative determinant: Z-Anatomy builds most
// left-side parts as mirror copies of the right) turns every triangle's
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

function collectMeshNodes(root) {
  // Returns a list of { node, ancestorsBelowRoot } where the ancestors chain
  // STARTS below `root` — i.e. the ancestors are the intermediate sub-groups
  // between `root` and `node` (exclusive of both). For a leaf that is a
  // direct child of `root`, ancestorsBelowRoot is []. The caller is
  // responsible for prepending the chain ABOVE `root` and `root` itself.
  //
  // Subtle: the parent chain feeding into `root` (Muscular system of lower
  // limb.g, Muscles of lower limb.g) carries a 500× scale at the limb-system
  // level. Any matrix in the chain that is multiplied twice by accident
  // applies its tiny translation at limb-system scale, producing a
  // ~0.4 m positional offset. Keep ancestor lists strictly non-overlapping.
  const out = [];
  function walk(node, ancestorsBelowRoot) {
    if (node.getMesh()) {
      out.push({ node, ancestorsBelowRoot: [...ancestorsBelowRoot] });
    }
    for (const c of node.listChildren()) {
      walk(c, [...ancestorsBelowRoot, node]);
    }
  }
  // Skip pushing `root` itself into the ancestor list — its matrix is
  // already accounted for in the explicit chain we build at the call site.
  for (const c of root.listChildren()) walk(c, []);
  return out;
}

function ancestorsToScene(node) {
  // Walk up from a node to its scene; return the chain INCLUDING the node's
  // direct parents (excluding the scene). We use these to compute the full
  // world-space transform of the node.
  const out = [];
  let cur = node.getParentNode();
  while (cur) {
    out.unshift(cur);
    cur = cur.getParentNode();
  }
  return out;
}

// ── main pipeline ───────────────────────────────────────────────────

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

async function buildRegionDoc({ sourceGroupName, outGroupName, regionLabel }) {
  // Find the subtree (Muscles of hand.g / Muscles of foot.g)
  let target = null;
  for (const top of sourceScene.listChildren()) {
    target = findByName(top, sourceGroupName);
    if (target) break;
  }
  if (!target) throw new Error(`Source group not found: ${sourceGroupName}`);

  // Compute the absolute world ancestors of the target in the source tree.
  const targetAncestors = ancestorsToScene(target);

  // Collect every leaf mesh under this subtree, with intermediate ancestors
  // strictly BELOW `target` (target is appended explicitly when composing
  // the world matrix). For a leaf that is a direct child of target,
  // ancestorsBelowRoot is [].
  const leaves = collectMeshNodes(target);

  // Build a fresh output document.
  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${regionLabel}`);
  const groupNode = outDoc
    .createNode(outGroupName)
    .setMatrix(mat4.create()); // identity; geometry will be in world space
  outScene.addChild(groupNode);
  outDoc.getRoot().setDefaultScene(outScene);

  // Build a map of source-mesh -> baked output mesh, keyed by source mesh +
  // world matrix signature, so meshes shared by .r/.l aren't accidentally
  // de-duplicated (their world matrices differ → different baked geometry).
  const sourceMeshCache = new Map();
  // The shapes are numbered because the source leaves them unnamed: going by
  // name mixes parts up.
  const sourcePrimIds = new WeakMap();
  let nextPrimId = 0;
  const getSourcePrimId = (prim) => {
    let id = sourcePrimIds.get(prim);
    if (id === undefined) { id = ++nextPrimId; sourcePrimIds.set(prim, id); }
    return id;
  };

  for (const { node, ancestorsBelowRoot } of leaves) {
    const sourceMesh = node.getMesh();
    if (!sourceMesh) continue;

    // Full chain root → leaf = targetAncestors → target → ancestorsBelowRoot
    // → leaf. Each node appears exactly once — duplicating any of them would
    // re-apply its translation at limb-system scale (500×) and shift the
    // bake by hundreds of millimetres.
    const worldMatrix = composeWorldMatrix(node, [
      ...targetAncestors,
      target,
      ...ancestorsBelowRoot,
    ]);

    const cacheKey = `p${getSourcePrimId(sourceMesh.listPrimitives()[0])}|${[...worldMatrix].map((x) => x.toFixed(4)).join(',')}`;
    let bakedMesh = sourceMeshCache.get(cacheKey);
    if (!bakedMesh) {
      bakedMesh = outDoc.createMesh(node.getName() ? `${node.getName()}.mesh` : '');
      for (const prim of sourceMesh.listPrimitives()) {
        const newPrim = outDoc.createPrimitive().setMode(prim.getMode());

        // Indices (winding reversed for mirrored leaves, see bakedIndices)
        const indices = bakedIndices(prim, worldMatrix);
        if (indices) {
          const newIdx = outDoc
            .createAccessor()
            .setType('SCALAR')
            .setArray(indices)
            .setBuffer(buffer);
          newPrim.setIndices(newIdx);
        }

        // POSITION
        const pos = prim.getAttribute('POSITION');
        if (pos) {
          const baked = transformPositions(pos.getArray(), worldMatrix);
          const newPos = outDoc
            .createAccessor()
            .setType(pos.getType())
            .setArray(baked)
            .setBuffer(buffer);
          newPrim.setAttribute('POSITION', newPos);
        }

        // NORMAL
        const nrm = prim.getAttribute('NORMAL');
        if (nrm) {
          const baked = transformNormals(nrm.getArray(), worldMatrix);
          const newNrm = outDoc
            .createAccessor()
            .setType(nrm.getType())
            .setArray(baked)
            .setBuffer(buffer);
          newPrim.setAttribute('NORMAL', newNrm);
        }

        // Other attributes (UV0, COLOR_0, …) — pass through unchanged.
        for (const semantic of prim.listSemantics()) {
          if (semantic === 'POSITION' || semantic === 'NORMAL') continue;
          const attr = prim.getAttribute(semantic);
          if (!attr) continue;
          const newAttr = outDoc
            .createAccessor()
            .setType(attr.getType())
            .setArray(attr.getArray().slice())
            .setBuffer(buffer);
          newPrim.setAttribute(semantic, newAttr);
        }

        bakedMesh.addPrimitive(newPrim);
      }
      sourceMeshCache.set(cacheKey, bakedMesh);
    }

    const newNode = outDoc
      .createNode(node.getName())
      .setMesh(bakedMesh)
      .setMatrix(mat4.create()); // identity — geometry already in world space
    // Preserve original FBX name so GLTFLoader's node.userData.name keeps
    // the `.r` / `.l` suffix at runtime (Anatomica's classifier reads it).
    newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
    groupNode.addChild(newNode);
  }

  console.log(
    `${regionLabel}: ${leaves.length} leaves baked, ${outDoc.getRoot().listMeshes().length} unique meshes`,
  );

  // Drop unused stuff and dedup accessors that happen to be identical.
  await outDoc.transform(prune({ keepLeaves: false }), dedup());

  // Compress with Draco — same as head-neck.glb.
  outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);

  return outDoc;
}

// Hand
const handDoc = await buildRegionDoc({
  sourceGroupName: 'Muscles of hand.g',
  outGroupName: 'Hand - muscles',
  regionLabel: 'Hand',
});
await io.write(OUT_HAND, handDoc);
console.log(`Wrote ${OUT_HAND}`);

// Foot
const footDoc = await buildRegionDoc({
  sourceGroupName: 'Muscles of foot.g',
  outGroupName: 'Foot - muscles',
  regionLabel: 'Foot',
});
await io.write(OUT_FOOT, footDoc);
console.log(`Wrote ${OUT_FOOT}`);

console.log('Done.');
