// Extract Z-Anatomy hand and foot BONES from SkeletalSystem100.glb, bake
// world transforms, and emit Draco-compressed GLBs that share the same
// world frame as the Z-Anatomy muscle GLBs (head-neck.glb / hand.glb /
// foot.glb). At runtime SkeletalSystem.tsx renders these alongside the
// BP3D bones using the AT_SCALE/AT_POSITION transform — that puts the
// distal bones in the exact same coordinate frame the matching muscles
// already occupy, guaranteeing puzzle-fit at the muscle-bone interface.
//
// The proximal bones (radius/ulna/humerus, tibia/fibula/femur) stay BP3D
// because they carry shared joint-space context with the rest of the
// rendered skeleton (clavicle, scapula, pelvis, vertebrae). The hand and
// foot are the only regions whose intrinsic muscles dangle past the
// BP3D bones (because Z-Anatomy and BP3D have different rest poses for
// the digits). Single-sourcing both bones AND muscles for the distal
// extremities resolves that mismatch by construction.
//
// Mirrors the matrix-chain logic in tools/preprocess-hand-foot.mjs,
// including the duplicate-target fix that prevents a 5cm bake offset
// caused by re-applying the limb-system 500× scale to a duplicated
// translation.
//
// Outputs:
//   public/models/regions/hand-bones.glb
//   public/models/regions/foot-bones.glb
//
// Requires:
//   - tools/.cache/SkeletalSystem100.glb (FBX2glTF v0.9.7 against
//     Z-Anatomy SkeletalSystem100.fbx, PC-Version branch)
//
// Usage:
//   node tools/preprocess-distal-bones.mjs

import { Document, NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  KHRDracoMeshCompression,
} from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

const INPUT = resolve('tools/.cache/SkeletalSystem100.glb');
const OUT_HAND = resolve('public/models/regions/hand-bones.glb');
const OUT_FOOT = resolve('public/models/regions/foot-bones.glb');

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('Run FBX2glTF on Z-Anatomy SkeletalSystem100.fbx first.');
  process.exit(1);
}

// ── helpers (cloned from preprocess-hand-foot.mjs) ─────────────────────

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}

function nodeLocalMatrix(node) {
  return node.getMatrix();
}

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
    out[i] = v[0];
    out[i + 1] = v[1];
    out[i + 2] = v[2];
  }
  return out;
}

function transformNormals(normals, matrix) {
  const inv = mat4.create();
  if (!mat4.invert(inv, matrix)) {
    return new Float32Array(normals);
  }
  const it = mat4.create();
  mat4.transpose(it, inv);
  const out = new Float32Array(normals.length);
  const v = vec3.create();
  for (let i = 0; i < normals.length; i += 3) {
    vec3.set(v, normals[i], normals[i + 1], normals[i + 2]);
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

function ancestorsToScene(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) {
    out.unshift(cur);
    cur = cur.getParentNode();
  }
  return out;
}

// ── bone-specific helpers ──────────────────────────────────────────────

// Hand bone name predicate. The "Bones of free part of upper limb.g"
// subtree contains all of: humerus, radius, ulna, carpals, metacarpals,
// phalanges. We only want the carpals + metacarpals + phalanges.
function isHandBoneName(name) {
  if (!name) return false;
  return (
    /(carpal|metacarpal) bone\.[lr]$/i.test(name) ||
    /(scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate)( bone)?\.[lr]$/i.test(
      name,
    ) ||
    /^(distal|middle|proximal) phalanx of \w+ finger of hand\.[lr]$/i.test(name) ||
    // Whole-bone enumerated metacarpals: "First metacarpal bone.r"
    /^(first|second|third|fourth|fifth) metacarpal bone\.[lr]$/i.test(name)
  );
}

// Foot bone — within "Bones of foot.g" subtree, accept ONLY actual bones
// and reject the swarm of auxiliary sub-meshes Z-Anatomy bundles with each
// bone:
//   - "Body of talus.j" / "Lateral malleolar facet.j" etc. — paper-thin
//     anatomical landmark needles (`.j` right side, `.i` left side). They
//     render as the "white axis-like lines" the user reported.
//   - "Flexor digitorum brevis.or" / "Triceps surae muscle.er" — muscle
//     attachment patches indicating origin/insertion sites on bones, plus
//     multi-numbered variants (`.o1r`, `.e2l`).
//   - "Bones of foot.j" / "Tarsal bones.j" — aggregated preview meshes that
//     duplicate the whole region as a single combined hull.
//
// Mirrors the strictly-positive predicate `isHandBoneName` above. Result:
// foot-bones.glb shrinks from 234 meshes to 54 (27 bones × 2 sides), one
// per actual bone — talus, calcaneus, navicular, cuboid, three cuneiforms,
// five metatarsals, fourteen phalanges, two sesamoid clusters.
//
// IMPORTANT: when this predicate changes, also update the runtime filter
// `isDistalBoneAuxMesh` in src/components/SkeletalSystem.tsx so that older
// foot-bones.glb files (baked before this predicate was tightened) still
// render cleanly. The runtime filter is the source of truth for what a
// "real bone" means; this preprocess filter is an early-out optimisation
// so we don't ship the noise.
function isFootBoneName(name) {
  if (!name) return false;
  // Aggregated previews — a single mesh that duplicates the whole region.
  if (/^Bones of foot\./i.test(name)) return false;
  if (/^Tarsal bones\./i.test(name)) return false;
  // Anatomical landmark needles (right `.j`, left `.i`).
  if (/\.(j|i)$/i.test(name)) return false;
  // Muscle origin / insertion patches: `.or` / `.ol` / `.er` / `.el` and
  // multi-numbered variants `.o1r`, `.e2l` etc.
  if (/\.(o|e)\d*[rl]$/i.test(name)) return false;
  // Anything else ending in `.r` / `.l` is an actual bone.
  return /\.[rl]$/i.test(name);
}

// Collect mesh-bearing nodes that pass the bone predicate, with ancestors
// strictly BELOW `root` (target is appended explicitly when composing the
// world matrix).
function collectBoneMeshNodes(root, isBoneName) {
  const out = [];
  function walk(node, ancestorsBelowRoot) {
    if (node.getMesh() && isBoneName(node.getName())) {
      out.push({ node, ancestorsBelowRoot: [...ancestorsBelowRoot] });
    }
    for (const c of node.listChildren()) {
      walk(c, [...ancestorsBelowRoot, node]);
    }
  }
  for (const c of root.listChildren()) walk(c, []);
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

async function buildBoneRegionDoc({
  sourceGroupName,
  outGroupName,
  regionLabel,
  isBoneName,
}) {
  let target = null;
  for (const top of sourceScene.listChildren()) {
    target = findByName(top, sourceGroupName);
    if (target) break;
  }
  if (!target) throw new Error(`Source group not found: ${sourceGroupName}`);

  const targetAncestors = ancestorsToScene(target);
  const leaves = collectBoneMeshNodes(target, isBoneName);

  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${regionLabel}`);
  const groupNode = outDoc
    .createNode(outGroupName)
    .setMatrix(mat4.create());
  outScene.addChild(groupNode);
  outDoc.getRoot().setDefaultScene(outScene);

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
        const indices = prim.getIndices();
        if (indices) {
          const newIdx = outDoc
            .createAccessor()
            .setType(indices.getType())
            .setArray(indices.getArray().slice())
            .setBuffer(buffer);
          newPrim.setIndices(newIdx);
        }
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
      .setMatrix(mat4.create());
    newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
    groupNode.addChild(newNode);
  }

  console.log(
    `${regionLabel}: ${leaves.length} bone leaves baked, ${outDoc.getRoot().listMeshes().length} unique meshes`,
  );

  await outDoc.transform(prune({ keepLeaves: false }), dedup());
  outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);

  return outDoc;
}

// Hand bones: hand bones are scattered under "Bones of free part of upper
// limb.g" alongside the humerus/radius/ulna. The predicate selects only
// carpals + metacarpals + phalanges (54 bones total: 8+5+14 per side × 2).
const handDoc = await buildBoneRegionDoc({
  sourceGroupName: 'Bones of free part of upper limb.g',
  outGroupName: 'Hand - bones',
  regionLabel: 'Hand bones',
  isBoneName: isHandBoneName,
});
await io.write(OUT_HAND, handDoc);
console.log(`Wrote ${OUT_HAND}`);

// Foot bones: "Bones of foot.g" already contains exactly the foot bones we
// want (52 individual bones + many sub-mesh anatomical landmarks). Filter
// out the aggregated ".j" preview meshes so we don't double-render.
const footDoc = await buildBoneRegionDoc({
  sourceGroupName: 'Bones of foot.g',
  outGroupName: 'Foot - bones',
  regionLabel: 'Foot bones',
  isBoneName: isFootBoneName,
});
await io.write(OUT_FOOT, footDoc);
console.log(`Wrote ${OUT_FOOT}`);

console.log('Done.');
