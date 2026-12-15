// Extract central / cranial / peripheral / sense subtrees from Z-Anatomy's
// NervousSystem100.fbx (converted to tools/.cache/NervousSystem100.glb via
// FBX2glTF v0.9.7), bake their world transforms into vertex positions and
// normals, group-rename to the "X - central" / "X - cranial" /
// "X - peripheral" / "X - sense" convention used by Anatomica's runtime
// classifier in src/components/NervousSystem.tsx, and emit Draco-
// compressed GLBs to public/models/nervous/.
//
// SOURCE: Z-Anatomy ships an integrated NervousSystem100.fbx alongside
// the four other system FBX files (Skeletal / Muscular / Visceral /
// CardioVascular) on the PC-Version branch. Same metre-scale Y-up world
// frame, same sacrum at y ≈ 0.923 m. The Z-Anatomy NervousSystem
// catalogue itself partitions into three top-level groups:
//   · Central nervous system.g  (350 leaves: brain, cerebellum,
//                                brainstem, spinal cord, meninges,
//                                ventricular ependyma, grey/white
//                                matter, reticular formation)
//   · Peripheral nervous system.g  (279 leaves: 12 cranial nerves,
//                                spinal nerves, brachial plexus,
//                                lumbosacral plexus, autonomic
//                                ganglia and chains, roots)
//   · Sense organs.g  (73 leaves: eye + accessories, lacrimal apparatus,
//                                middle/external/internal ear)
//
// We split into FOUR regional GLBs because the peripheral system alone
// would otherwise be a heavy single payload (the brachial plexus has
// 111 leaves on its own); separating cranial from spinal/autonomic/etc
// also matches how someone learning anatomy thinks about it (the 12
// cranial pairs are usually studied as a discrete unit).
//
// Usage:
//   node tools/preprocess-nervous.mjs                          # all four regions
//   node tools/preprocess-nervous.mjs central                  # one region
//   node tools/preprocess-nervous.mjs cranial peripheral       # multiple regions
//   node tools/preprocess-nervous.mjs central --no-draco       # skip Draco encode
//
// The single-region modes mirror preprocess-respiratory.mjs — the full
// Draco-encode pass for all four regions can exceed a tight CI/sandbox
// time budget; running regions one at a time keeps each invocation
// inside the limit. `--no-draco` emits uncompressed GLBs that load
// identically through GLTFLoader + DRACOLoader (the loader handles both
// encodings transparently).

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

const INPUT = resolve('tools/.cache/NervousSystem100.glb');
const OUT_DIR = resolve('public/models/nervous');
mkdirSync(OUT_DIR, { recursive: true });

// CLI region selector — defaults to all four. Lets the user (or a
// time-pressed sandbox) run one region at a time.
const VALID_REGIONS = new Set(['central', 'cranial', 'peripheral', 'sense']);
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
  console.error('Z-Anatomy NervousSystem100.fbx must be converted first:');
  console.error('');
  console.error('  curl -L -o tools/.cache/NervousSystem100.fbx \\');
  console.error('    https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/NervousSystem100.fbx');
  console.error('  node_modules/fbx2gltf/bin/Linux/FBX2glTF \\');
  console.error('    -i tools/.cache/NervousSystem100.fbx \\');
  console.error('    -o tools/.cache/NervousSystem100 --binary \\');
  console.error('    -k position -k normal --khr-materials-unlit');
  console.error('');
  console.error('Then re-run: node tools/preprocess-nervous.mjs');
  process.exit(1);
}

// ── helpers (same shape as preprocess-respiratory.mjs) ──────────────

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

// A mirrored world matrix (negative determinant: Z-Anatomy builds one side
// of most paired parts as a mirror copy of the other, the left for nerves
// and sense organs, mostly the right for the brain and spinal cord) turns
// every triangle's winding around, while the normals, transformed by the
// inverse transpose, still point outward. Reverse the index order of such
// triangles so their faces point outward again: an unflipped mirror copy
// renders inside-out (hollow, wrongly shaded).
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

// Z-Anatomy "label-leader" geometry: thin orthogonal line probes (often
// 24 verts) anchored at named features for the upstream Unity app's
// text-callout overlay. Anatomica renders its own labels via React DOM,
// so these probes are pure visual clutter — each one escapes the surface
// as a stray "wire" extension.  Same threshold and rationale as
// preprocess-respiratory.mjs.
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

// Tighter filter for sources where ".j" / ".i" really *is* the
// label-marker suffix and the probe can exceed the 64-vert threshold.
// Kept available via dropProbes: true on the per-source config.
function isLabelProbe(node) {
  const name = node.getName() ?? '';
  return /\.j\s*$/i.test(name) || /\.i\s*$/i.test(name);
}

function collectMeshNodes(root, opts = {}) {
  const dropProbes = !!opts.dropProbes;
  const out = [];
  function walk(node, ancestorsBelowRoot) {
    if (
      node.getMesh()
      && !isAnnotationMarker(node)
      && !(dropProbes && isLabelProbe(node))
    ) {
      out.push({ node, ancestorsBelowRoot: [...ancestorsBelowRoot] });
    }
    for (const c of node.listChildren()) walk(c, [...ancestorsBelowRoot, node]);
  }
  // Include the matched root itself when it's a mesh leaf — some Z-Anatomy
  // entries (Reticular formation, Ependyma, Grey/White matter top-level)
  // are bare leaf meshes rather than .g group containers, and we'd
  // otherwise miss them.
  if (
    root.getMesh()
    && !isAnnotationMarker(root)
    && !(dropProbes && isLabelProbe(root))
  ) {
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

{
  const tops = sourceScene.listChildren().map((n) => n.getName()).filter(Boolean);
  console.log(`  Source has ${tops.length} top-level nodes:`);
  for (const name of tops) console.log(`    · ${name}`);
}

async function buildRegionDoc({ sources, classifierType, regionLabel }) {
  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${regionLabel}`);
  outDoc.getRoot().setDefaultScene(outScene);

  // meshCache lets us share a baked mesh across leaves whose source
  // primitive AND world matrix are identical. Cache key = (per-prim id
  // via WeakMap) + stringified world matrix; using accessor.getName()
  // alone collides on empty-name primitives.
  const meshCache = new Map();
  const sourcePrimIds = new WeakMap();
  let nextPrimId = 0;
  const getSourcePrimId = (prim) => {
    let id = sourcePrimIds.get(prim);
    if (id === undefined) { id = ++nextPrimId; sourcePrimIds.set(prim, id); }
    return id;
  };
  let totalLeaves = 0;
  let totalDropped = 0;
  const bb = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };

  for (let i = 0; i < sources.length; i++) {
    const { sourceGroupName, subgroupName, dropProbes } = sources[i];

    let target = null;
    for (const top of sourceScene.listChildren()) {
      target = findByName(top, sourceGroupName);
      if (target) break;
    }
    if (!target) {
      console.warn(`  ! source group not found: ${sourceGroupName}`);
      continue;
    }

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

    // Track per-source drop count for diagnostics.
    let droppedInThisSource = 0;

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
      // Preserve original FBX name so GLTFLoader's userData.name keeps
      // the `.r` / `.l` suffix at runtime — same path used by all the
      // Z-Anatomy-derived GLBs.
      newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
      subGroupNode.addChild(newNode);
      totalLeaves++;
    }
    // Difference between "leaves walked through" and "leaves baked".
    // The marker filter inside collectMeshNodes already drops them, so
    // droppedInThisSource is informational only.
    droppedInThisSource = 0;
    totalDropped += droppedInThisSource;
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
  if (!NO_DRACO) {
    outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  }
  return outDoc;
}

// ── CENTRAL NERVOUS SYSTEM ───────────────────────────────────────────
// Sources sit at depth 2 from the root: under "Central nervous system.g".
// We split brain into three subgroups (Cerebrum, Cerebellum, Brainstem)
// rather than a single "Brain" subgroup so the runtime classifier can
// colour them differently and the InfoPanel filter can reason at this
// granularity.
if (ENABLED_REGIONS.has('central')) {
  const centralDoc = await buildRegionDoc({
    sources: [
      // Brain subdivisions (under Central nervous system.g > Brain.g)
      { sourceGroupName: 'Cerebrum.g',     subgroupName: 'Cerebrum',     dropProbes: true },
      { sourceGroupName: 'Cerebellum.g',   subgroupName: 'Cerebellum',   dropProbes: true },
      { sourceGroupName: 'Brainstem.g',    subgroupName: 'Brainstem',    dropProbes: true },
      // Cord + meninges + ventricular ependyma
      { sourceGroupName: 'Spinal cord.g',  subgroupName: 'Spinal cord',  dropProbes: true },
      { sourceGroupName: 'Meninges.g',     subgroupName: 'Meninges',     dropProbes: true },
      { sourceGroupName: 'Ependyma.g',     subgroupName: 'Ependyma',     dropProbes: true },
      // Three single-leaf summary meshes Z-Anatomy ships at the CNS root
      // (they're whole-CNS overview surfaces — keep them as their own
      // tiny subgroups so the classifier can route them).
      { sourceGroupName: 'Reticular formation.g', subgroupName: 'Reticular', dropProbes: true },
      { sourceGroupName: 'Grey matter.g',         subgroupName: 'Grey matter',  dropProbes: true },
      { sourceGroupName: 'White matter.g',        subgroupName: 'White matter', dropProbes: true },
    ],
    classifierType: 'central',
    regionLabel: 'Central nervous system',
  });
  await io.write(`${OUT_DIR}/central.glb`, centralDoc);
  console.log(`Wrote ${OUT_DIR}/central.glb`);
}

// ── CRANIAL NERVES ───────────────────────────────────────────────────
// 12 cranial-nerve pairs grouped under Peripheral nervous system.g >
// Cranial nerves.g. We pull just that one subtree and flatten it.
if (ENABLED_REGIONS.has('cranial')) {
  const cranialDoc = await buildRegionDoc({
    sources: [
      { sourceGroupName: 'Cranial nerves.g', subgroupName: 'Cranial nerves', dropProbes: true },
    ],
    classifierType: 'cranial',
    regionLabel: 'Cranial nerves',
  });
  await io.write(`${OUT_DIR}/cranial.glb`, cranialDoc);
  console.log(`Wrote ${OUT_DIR}/cranial.glb`);
}

// ── PERIPHERAL NERVES ────────────────────────────────────────────────
// Spinal nerves (cervical/thoracic/lumbar/sacral roots, brachial plexus,
// lumbosacral plexus and named branches), plus the autonomic chain,
// dorsal root ganglia, autonomic ganglia, and nerve roots. We pull each
// as its own subgroup so the runtime can distinguish e.g. "Brachial
// plexus" from "Sacral plexus" without leaf-name keyword matching.
if (ENABLED_REGIONS.has('peripheral')) {
  const peripheralDoc = await buildRegionDoc({
    sources: [
      { sourceGroupName: 'Spinal nerves.g', subgroupName: 'Spinal nerves', dropProbes: true },
      { sourceGroupName: 'Autonomic division of peripheral nervous system.g',
        subgroupName: 'Autonomic', dropProbes: true },
      { sourceGroupName: 'Roots of nerves.g', subgroupName: 'Roots', dropProbes: true },
      { sourceGroupName: 'Ganglia.g',         subgroupName: 'Ganglia', dropProbes: true },
    ],
    classifierType: 'peripheral',
    regionLabel: 'Peripheral nerves',
  });
  await io.write(`${OUT_DIR}/peripheral.glb`, peripheralDoc);
  console.log(`Wrote ${OUT_DIR}/peripheral.glb`);
}

// ── SENSE ORGANS ─────────────────────────────────────────────────────
// Eye + Ear, with the eye subdivided so the eyeball can be rendered with
// a different material than the lacrimal apparatus and lids.
if (ENABLED_REGIONS.has('sense')) {
  const senseDoc = await buildRegionDoc({
    sources: [
      { sourceGroupName: 'Eyeball.g',                  subgroupName: 'Eyeball',  dropProbes: true },
      { sourceGroupName: 'Accessory visual structures.g',
        subgroupName: 'Accessory visual', dropProbes: true },
      { sourceGroupName: 'External ear.g', subgroupName: 'External ear', dropProbes: true },
      { sourceGroupName: 'Middle ear.g',   subgroupName: 'Middle ear',   dropProbes: true },
      { sourceGroupName: 'Internal ear.g', subgroupName: 'Internal ear', dropProbes: true },
    ],
    classifierType: 'sense',
    regionLabel: 'Sense organs',
  });
  await io.write(`${OUT_DIR}/sense.glb`, senseDoc);
  console.log(`Wrote ${OUT_DIR}/sense.glb`);
}

console.log('Done.');
