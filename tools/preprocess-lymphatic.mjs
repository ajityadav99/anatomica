// Extracts lymphoid organs and lymph-node clusters from Z-Anatomy's
// LymphoidOrgans100.fbx (converted to tools/.cache/lymphatic.glb via
// FBX2glTF v0.9.7), bakes world transforms into vertex arrays, and
// emits Draco-compressed GLBs to public/models/lymphatic/.
//
// Source: LymphoidOrgans100.fbx — Z-Anatomy PC-Version, CC BY-SA 4.0.
// Same metre-scale Y-up frame as every other Z-Anatomy asset.
//
// Verified structure (node tools/_tmp_inspect-lymphatic.mjs):
//   RootNode
//   ├─ Primary lymphoid organs.g
//   │  └─ Thymus.g  →  Left lobe of thymus, Right lobe of thymus
//   └─ Secondary lymphoid organs.g
//      ├─ Spleen            ← MESH NODE (not a .g group!)
//      ├─ Pharyngeal lymphoid ring.g  →  Palatine tonsil.l / .r
//      └─ Lymph nodes.g
//         ├─ Lymph nodes of head.g        (9 children)
//         ├─ Lymph nodes of neck.g        (11 children)
//         ├─ Lymph nodes of upper limb.g  (10 children)
//         ├─ Abdominal lymph nodes.g      (3 children)
//         ├─ Pelvic lymph nodes.g         (3 children)
//         ├─ Lymph nodes of lower limb.g  (9 children)
//         └─ Thoracic lymph nodes.g       (4 children)
//
// Output:
//   public/models/lymphatic/organs.glb — thymus lobes + spleen + palatine tonsils
//   public/models/lymphatic/nodes.glb  — all 7 regional lymph-node groups
//
// Usage:  node tools/preprocess-lymphatic.mjs
//
// Pre-requisite (run once):
//   node_modules/fbx2gltf/bin/Linux/FBX2glTF \
//     -i tools/.cache/LymphoidOrgans100.fbx \
//     -o tools/.cache/lymphatic \
//     --binary -k position -k normal --khr-materials-unlit

import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';

const INPUT   = resolve('tools/.cache/lymphatic.glb');
const OUT_DIR = resolve('public/models/lymphatic');
mkdirSync(OUT_DIR, { recursive: true });

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  process.exit(1);
}

// ── Annotation-marker filter ─────────────────────────────────────────
// Z-Anatomy embeds label-probe markers with .j / .i / .t suffixes and ≤64 verts.
function isAnnotationMarker(node) {
  const name = node.getName() ?? '';
  if (/\.(j|i|t)\s*$/.test(name)) return true;
  const mesh = node.getMesh();
  if (!mesh) return false;
  const prim = mesh.listPrimitives()[0];
  if (!prim) return false;
  const pos = prim.getAttribute('POSITION');
  return pos ? pos.getCount() <= 64 : false;
}

// ── Matrix helpers ────────────────────────────────────────────────────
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
  const it = mat4.create(); mat4.transpose(it, inv);
  // Directions have no place, so drop the shift. The transpose moved it to these
  // three numbers; left in, it turns some normals around.
  it[3] = 0; it[7] = 0; it[11] = 0;
  const out = new Float32Array(normals.length);
  const v = vec3.create();
  for (let i = 0; i < normals.length; i += 3) {
    vec3.set(v, normals[i], normals[i + 1], normals[i + 2]);
    vec3.transformMat4(v, v, it);
    vec3.normalize(v, v);
    out[i] = v[0]; out[i + 1] = v[1]; out[i + 2] = v[2];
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

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}

function ancestorsToScene(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
  return out;
}

/**
 * Collect all mesh-bearing leaf nodes under `root`, filtering annotation markers.
 *
 * Critical double-matrix rule: the returned `isRootLeaf` flag indicates that
 * the TARGET NODE ITSELF is the leaf mesh (e.g. Spleen). In that case the
 * caller must NOT include the target in the ancestor chain when computing the
 * world matrix — doing so would apply the target's local transform twice and
 * shrink the mesh to ~1/4 its correct size.
 */
function collectMeshLeaves(root) {
  const out = [];
  // Handle the root-is-leaf case (target itself has a mesh — e.g. Spleen).
  if (!isAnnotationMarker(root) && root.getMesh()) {
    out.push({ node: root, ancestors: [], isRootLeaf: true });
  }
  function walk(node, ancestors) {
    if (!isAnnotationMarker(node) && node.getMesh()) {
      out.push({ node, ancestors: [...ancestors], isRootLeaf: false });
    }
    for (const c of node.listChildren()) walk(c, [...ancestors, node]);
  }
  for (const c of root.listChildren()) walk(c, []);
  return out;
}

// ── Main pipeline ─────────────────────────────────────────────────────

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.encoder': dracoEnc, 'draco3d.decoder': dracoDec });

console.log('Reading', INPUT);
const sourceDoc   = await io.read(INPUT);
const sourceScene = sourceDoc.getRoot().getDefaultScene() ?? sourceDoc.getRoot().listScenes()[0];

async function buildRegionDoc(groupDefs, classifierType, regionLabel) {
  const outDoc   = new Document().setLogger(sourceDoc.getLogger());
  const buffer   = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${regionLabel}`);
  outDoc.getRoot().setDefaultScene(outScene);

  // Parts that share a source shape share a baked one. The shapes are numbered
  // because the source leaves them unnamed: going by name mixes parts up.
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

  for (const [sourceGroupName, subgroupLabel] of groupDefs) {
    let target = null;
    for (const top of sourceScene.listChildren()) {
      target = findByName(top, sourceGroupName);
      if (target) break;
    }
    if (!target) {
      console.warn(`  ! source group not found: "${sourceGroupName}" — skipping`);
      continue;
    }

    const targetAncestors = ancestorsToScene(target);
    const leaves = collectMeshLeaves(target);

    const subGroupNode = outDoc
      .createNode(`${subgroupLabel} - ${classifierType}`)
      .setMatrix(mat4.create());
    subGroupNode.setExtras({ ...subGroupNode.getExtras(), name: `${subgroupLabel} - ${classifierType}` });
    outScene.addChild(subGroupNode);

    for (const { node, ancestors, isRootLeaf } of leaves) {
      const sourceMesh = node.getMesh();
      if (!sourceMesh) continue;

      // World matrix: if this IS the root/target leaf (Spleen case), do NOT
      // include target in ancestor chain — that would double-apply its transform.
      const worldMatrix = isRootLeaf
        ? composeWorldMatrix(target, targetAncestors)
        : composeWorldMatrix(node, [...targetAncestors, target, ...ancestors]);

      const prim0 = sourceMesh.listPrimitives()[0];
      const cacheKey = prim0
        ? `p${getSourcePrimId(prim0)}|${[...worldMatrix].map((x) => x.toFixed(4)).join(',')}`
        : Math.random().toString();

      let bakedMesh = meshCache.get(cacheKey);
      if (!bakedMesh) {
        bakedMesh = outDoc.createMesh(node.getName() ? `${node.getName()}.mesh` : '');
        for (const prim of sourceMesh.listPrimitives()) {
          const newPrim = outDoc.createPrimitive().setMode(prim.getMode());
          const indices = bakedIndices(prim, worldMatrix);
          if (indices) {
            newPrim.setIndices(
              outDoc.createAccessor()
                .setType('SCALAR')
                .setArray(indices)
                .setBuffer(buffer),
            );
          }
          const pos = prim.getAttribute('POSITION');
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
            newPrim.setAttribute('POSITION',
              outDoc.createAccessor().setType(pos.getType()).setArray(baked).setBuffer(buffer),
            );
          }
          const nrm = prim.getAttribute('NORMAL');
          if (nrm) {
            newPrim.setAttribute('NORMAL',
              outDoc.createAccessor()
                .setType(nrm.getType())
                .setArray(transformNormals(nrm.getArray(), worldMatrix))
                .setBuffer(buffer),
            );
          }
          bakedMesh.addPrimitive(newPrim);
        }
        meshCache.set(cacheKey, bakedMesh);
      }

      const newNode = outDoc.createNode(node.getName()).setMesh(bakedMesh).setMatrix(mat4.create());
      newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
      subGroupNode.addChild(newNode);
      totalLeaves++;
    }

    console.log(`  "${sourceGroupName}" → "${subgroupLabel} - ${classifierType}": ${leaves.length} leaves`);
  }

  console.log(
    `${regionLabel}: ${totalLeaves} leaves baked, ${outDoc.getRoot().listMeshes().length} unique meshes`,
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
  outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  return outDoc;
}

// ── ORGANS: thymus lobes + spleen + palatine tonsils ─────────────────
// Group names verified against actual GLB tree from _tmp_inspect-lymphatic.mjs.
// Spleen is a direct mesh node (not a .g group) — handled by the root-is-leaf
// path in collectMeshLeaves + the isRootLeaf world-matrix guard.
const organsDoc = await buildRegionDoc(
  [
    ['Thymus.g',                 'Thymus'],
    ['Spleen',                   'Spleen'],
    ['Pharyngeal lymphoid ring.g', 'Palatine tonsils'],
  ],
  'organs',
  'Lymphatic Organs',
);
await io.write(`${OUT_DIR}/organs.glb`, organsDoc);
console.log(`Wrote ${OUT_DIR}/organs.glb`);

// ── NODES: all 7 regional lymph-node groups ───────────────────────────
// All nested under Lymph nodes.g → Secondary lymphoid organs.g. Targeting
// the sub-groups directly avoids pulling in annotation markers at the
// Lymph nodes.g level itself.
const nodesDoc = await buildRegionDoc(
  [
    ['Lymph nodes of head.g',       'Head nodes'],
    ['Lymph nodes of neck.g',       'Neck nodes'],
    ['Lymph nodes of upper limb.g', 'Upper limb nodes'],
    ['Abdominal lymph nodes.g',     'Abdominal nodes'],
    ['Pelvic lymph nodes.g',        'Pelvic nodes'],
    ['Lymph nodes of lower limb.g', 'Lower limb nodes'],
    ['Thoracic lymph nodes.g',      'Thoracic nodes'],
  ],
  'nodes',
  'Lymph Nodes',
);
await io.write(`${OUT_DIR}/nodes.glb`, nodesDoc);
console.log(`Wrote ${OUT_DIR}/nodes.glb`);

console.log('Done.');
