// Extract heart / arteries / veins subtrees from Z-Anatomy's
// CardioVascular41.fbx (converted to tools/.cache/cardiovascular.glb via
// tools/fbx-to-glb.mjs), bake their world transforms into vertex positions and
// normals, group-rename to the "X - heart" / "X - arteries" / "X - veins"
// convention used by Anatomica's classifier (DASH_GROUP_RE in
// MuscularSystem.tsx already supports arteries/veins), and emit Draco-
// compressed GLBs to public/models/circulatory/.
//
// Mirrors tools/preprocess-hand-foot.mjs with two extensions:
//   1. Accepts a *list* of source groups per output GLB (the cardiovascular
//      file routes Heart.g + Arteries of heart.g + Cardiac veins.g into the
//      single heart.glb output, since the coronary supply only makes sense
//      rendered alongside the heart it sits on).
//   2. Each source group is parented under its own renamed subgroup
//      (`Heart - heart`, `Coronary - heart`, `Systemic - arteries`, …) so
//      the classifier picks up the right "type" from the dash suffix.
//
// Inputs:
//   - tools/.cache/cardiovascular.glb  (node tools/fbx-to-glb.mjs
//                                        CardioVascular41.fbx <this file>)
//
// Outputs:
//   - public/models/circulatory/heart.glb     (chambers, valves, papillaries,
//                                              coronary arteries+veins)
//   - public/models/circulatory/arteries.glb  (systemic + pulmonary arteries)
//   - public/models/circulatory/veins.glb     (systemic + pulmonary veins)
//
// Usage:  node tools/preprocess-cardiovascular.mjs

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

const INPUT = resolve('tools/.cache/cardiovascular.glb');
const OUT_DIR = resolve('public/models/circulatory');
mkdirSync(OUT_DIR, { recursive: true });

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('Convert Z-Anatomy CardioVascular41.fbx first:');
  console.error('  node tools/fbx-to-glb.mjs CardioVascular41.fbx tools/.cache/cardiovascular.glb');
  process.exit(1);
}

// ── helpers (identical to preprocess-hand-foot.mjs) ───────────────────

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
// A mirrored world matrix (negative determinant: Z-Anatomy builds one side
// of most paired vessels as a mirror copy of the other, mostly the right
// side for arteries and veins) turns every triangle's winding around, while
// the normals, transformed by the inverse transpose, still point outward.
// Reverse the index order of such triangles so their faces point outward
// again: an unflipped mirror copy renders inside-out (hollow, wrongly shaded).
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
  const out = [];
  function walk(node, ancestorsBelowRoot) {
    if (node.getMesh()) {
      out.push({ node, ancestorsBelowRoot: [...ancestorsBelowRoot] });
    }
    for (const c of node.listChildren()) walk(c, [...ancestorsBelowRoot, node]);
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

async function buildRegionDoc({ sourceGroupNames, subgroupNames, classifierType, regionLabel }) {
  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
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

  for (let i = 0; i < sourceGroupNames.length; i++) {
    const sourceGroupName = sourceGroupNames[i];
    const subgroupName = subgroupNames[i];

    let target = null;
    for (const top of sourceScene.listChildren()) {
      target = findByName(top, sourceGroupName);
      if (target) break;
    }
    if (!target) { console.warn(`  ! source group not found: ${sourceGroupName}`); continue; }

    const targetAncestors = ancestorsToScene(target);
    const leaves = collectMeshNodes(target);

    // One renamed sub-group per source group, all parented under the scene
    // root. Each subgroup name carries the `- ${classifierType}` suffix so
    // DASH_GROUP_RE matches it at runtime (e.g. "Heart - heart",
    // "Systemic - arteries").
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

      const worldMatrix = composeWorldMatrix(node, [
        ...targetAncestors, target, ...ancestorsBelowRoot,
      ]);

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
      // Preserve original FBX name so GLTFLoader's node.userData.name keeps
      // the `.r` / `.l` suffix at runtime (the runtime classifier reads it
      // via getNodeName in MuscularSystem.tsx — same path used by all the
      // Z-Anatomy-derived GLBs).
      newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
      subGroupNode.addChild(newNode);
      totalLeaves++;
    }
    console.log(`  ${sourceGroupName} → ${subgroupName} - ${classifierType}: ${leaves.length} leaves`);
  }

  console.log(
    `${regionLabel}: ${totalLeaves} leaves baked total, ${outDoc.getRoot().listMeshes().length} unique meshes`,
  );
  console.log(
    `  bbox (m, Z-Anatomy frame): ` +
    `x[${bb.minX.toFixed(3)}..${bb.maxX.toFixed(3)}] ` +
    `y[${bb.minY.toFixed(3)}..${bb.maxY.toFixed(3)}] ` +
    `z[${bb.minZ.toFixed(3)}..${bb.maxZ.toFixed(3)}]`,
  );

  await outDoc.transform(prune({ keepLeaves: false }), dedup());
  outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  return outDoc;
}

// ── HEART: chambers, valves, papillary muscles, plus coronary arteries
// and cardiac (coronary) veins which sit on the heart surface and only
// make sense rendered alongside it. ───────────────────────────────────
const heartDoc = await buildRegionDoc({
  sourceGroupNames: ['Heart.g', 'Arteries of heart.g', 'Cardiac veins.g'],
  subgroupNames:    ['Heart',   'Coronary',            'Coronary'],
  classifierType:   'heart',
  regionLabel:      'Heart',
});
await io.write(`${OUT_DIR}/heart.glb`, heartDoc);
console.log(`Wrote ${OUT_DIR}/heart.glb`);

// ── ARTERIES: systemic + pulmonary. ───────────────────────────────────
const arteriesDoc = await buildRegionDoc({
  sourceGroupNames: ['Systemic arteries.g', 'Pulmonary arteries.g'],
  subgroupNames:    ['Systemic',            'Pulmonary'],
  classifierType:   'arteries',
  regionLabel:      'Arteries',
});
await io.write(`${OUT_DIR}/arteries.glb`, arteriesDoc);
console.log(`Wrote ${OUT_DIR}/arteries.glb`);

// ── VEINS: systemic + pulmonary. ──────────────────────────────────────
const veinsDoc = await buildRegionDoc({
  sourceGroupNames: ['Systemic veins.g', 'Pulmonary veins.g'],
  subgroupNames:    ['Systemic',         'Pulmonary'],
  classifierType:   'veins',
  regionLabel:      'Veins',
});
await io.write(`${OUT_DIR}/veins.glb`, veinsDoc);
console.log(`Wrote ${OUT_DIR}/veins.glb`);

console.log('Done.');
