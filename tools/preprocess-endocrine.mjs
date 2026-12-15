// Extract the endocrine system from Z-Anatomy and emit four Draco-
// compressed regional GLBs to public/models/endocrine/.
//
// Unlike every other Anatomica preprocessor, the endocrine system is not
// stored as one tidy subtree in a single source file — its glands are
// scattered across THREE already-cached Z-Anatomy conversions, because
// several endocrine organs are anatomically "owned" by another system:
//
//   tools/.cache/visceral.glb         — Endocrine glands.g  (pineal,
//                                       hypophysis ant/post, thyroid,
//                                       4 parathyroids, 2 suprarenals)
//                                       + Pancreas  (Digestive system.g)
//                                       + Testis.l / Testis.r  (Male
//                                       genital system.g)
//   tools/.cache/NervousSystem100.glb — Hypothalamus  (Diencephalon.g)
//   tools/.cache/lymphatic.glb        — Left/Right lobe of thymus
//                                       (Primary lymphoid organs.g)
//
// All three are Z-Anatomy PC-Version conversions (CC BY-SA 4.0) of the
// same cadaver scan, so every leaf bakes into the identical metre-scale
// Y-up frame and the four output GLBs co-register with the rest of the
// model "by construction" — no per-source alignment transform needed.
// (Verified 2026-05-15: world-baked bboxes land hypothalamus + pineal
// deep in the brain, thyroid at the neck, thymus in the superior
// mediastinum, suprarenals above the kidneys.)
//
//   /models/endocrine/cranial.glb   — Hypothalamus, Adenohypophysis,
//                                     Neurohypophysis, Pineal gland   (4)
//   /models/endocrine/cervical.glb  — Thyroid gland, Superior + Inferior
//                                     parathyroid gland L/R           (5)
//   /models/endocrine/thoracic.glb  — Left + Right lobe of thymus     (2)
//   /models/endocrine/abdominal.glb — Suprarenal gland L/R, Pancreas,
//                                     Testis L/R                      (5)
//
//   16 anatomical leaves total. Shared organs (thymus, pancreas, testes)
//   intentionally render in both endocrine and their "home" system when
//   both are enabled — they genuinely belong to both. The testis leaves
//   are gender-gated at runtime in EndocrineSystem.tsx (male geometry
//   only — the Z-Anatomy source has no ovary; that lands with the female
//   reproductive source).
//
// ROOT-LEAF NOTE: `Pancreas` and `Testis.r` are mesh nodes that ALSO own
// `.t` / `.j` label-probe children. We resolve each leaf by exact name
// and bake only that node's own mesh — the probe children are separate
// nodes and are simply never visited. The world matrix is composed from
// ancestorsToScene(node), which never includes the node itself, so the
// "preprocessor double-matrix gotcha" cannot bite.
//
// Usage:
//   node tools/preprocess-endocrine.mjs                          # all four
//   node tools/preprocess-endocrine.mjs cranial                  # one region
//   node tools/preprocess-endocrine.mjs cervical thoracic        # multiple
//   node tools/preprocess-endocrine.mjs abdominal --no-draco     # skip Draco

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

const SOURCES = {
  visceral:  resolve('tools/.cache/visceral.glb'),
  nervous:   resolve('tools/.cache/NervousSystem100.glb'),
  lymphatic: resolve('tools/.cache/lymphatic.glb'),
};
const OUT_DIR = resolve('public/models/endocrine');
mkdirSync(OUT_DIR, { recursive: true });

// ── Region partition ─────────────────────────────────────────────────
// `name` is the exact Z-Anatomy mesh-node name; `src` keys into SOURCES.
const REGIONS = {
  cranial: {
    label: 'Cranial Glands',
    leaves: [
      { src: 'nervous',  name: 'Hypothalamus' },
      { src: 'visceral', name: 'Adenohypophysis' },
      { src: 'visceral', name: 'Neurohypophysis' },
      { src: 'visceral', name: 'Pineal gland' },
    ],
  },
  cervical: {
    label: 'Cervical Glands',
    leaves: [
      { src: 'visceral', name: 'Thyroid gland' },
      { src: 'visceral', name: 'Superior parathyroid gland.l' },
      { src: 'visceral', name: 'Superior parathyroid gland.r' },
      { src: 'visceral', name: 'Inferior parathyroid gland.l' },
      { src: 'visceral', name: 'Inferior parathyroid gland.r' },
    ],
  },
  thoracic: {
    label: 'Thoracic Glands',
    leaves: [
      { src: 'lymphatic', name: 'Left lobe of thymus' },
      { src: 'lymphatic', name: 'Right lobe of thymus' },
    ],
  },
  abdominal: {
    label: 'Abdominopelvic Glands',
    leaves: [
      { src: 'visceral', name: 'Suprarenal gland.l' },
      { src: 'visceral', name: 'Suprarenal gland.r' },
      { src: 'visceral', name: 'Pancreas' },
      { src: 'visceral', name: 'Testis.l' },
      { src: 'visceral', name: 'Testis.r' },
    ],
  },
};

// ── CLI region selector — defaults to all four ───────────────────────
const VALID_REGIONS = new Set(Object.keys(REGIONS));
const CLI_ARGS = process.argv.slice(2);
const NO_DRACO = CLI_ARGS.includes('--no-draco');
const CLI_REGIONS = CLI_ARGS.filter((a) => VALID_REGIONS.has(a));
const ENABLED_REGIONS = CLI_REGIONS.length > 0
  ? new Set(CLI_REGIONS)
  : VALID_REGIONS;
console.log(
  `Building regions: ${[...ENABLED_REGIONS].join(', ')}` +
  `${NO_DRACO ? ' (no Draco)' : ''}`,
);

// Only the source files actually needed for the enabled regions must be
// present — but in practice all three caches are always there.
const NEEDED_SRC = new Set();
for (const region of ENABLED_REGIONS) {
  for (const leaf of REGIONS[region].leaves) NEEDED_SRC.add(leaf.src);
}
for (const src of NEEDED_SRC) {
  if (!existsSync(SOURCES[src])) {
    console.error(`Missing source: ${SOURCES[src]}`);
    console.error('');
    console.error('All three caches are produced from Z-Anatomy FBX exports.');
    console.error('Regenerate the missing one and re-run this preprocessor.');
    process.exit(1);
  }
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
function composeWorldMatrix(node, ancestors) {
  const out = mat4.create();
  for (const a of ancestors) mat4.multiply(out, out, a.getMatrix());
  mat4.multiply(out, out, node.getMatrix());
  return out;
}
function ancestorsToScene(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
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

// ── load every needed source once ────────────────────────────────────

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

const sourceScenes = {};
for (const src of NEEDED_SRC) {
  console.log(`Reading ${src} → ${SOURCES[src]}`);
  const doc = await io.read(SOURCES[src]);
  const root = doc.getRoot();
  sourceScenes[src] = root.getDefaultScene() || root.listScenes()[0];
}

// Resolve a { src, name } leaf spec to its source node. Throws (via
// process.exit) only if a name genuinely can't be found — a hard error,
// since the region partition is hand-verified against the caches.
function resolveLeaf({ src, name }) {
  const scene = sourceScenes[src];
  for (const top of scene.listChildren()) {
    const hit = findByName(top, name);
    if (hit) return hit;
  }
  return null;
}

// ── region builder ───────────────────────────────────────────────────

async function buildRegionDoc(regionKey) {
  const { label, leaves } = REGIONS[regionKey];
  const outDoc = new Document();
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${label}`);
  outDoc.getRoot().setDefaultScene(outScene);

  const subGroupNode = outDoc
    .createNode(`${label} - ${regionKey}`)
    .setMatrix(mat4.create());
  subGroupNode.setExtras({
    ...subGroupNode.getExtras(),
    name: `${label} - ${regionKey}`,
  });
  outScene.addChild(subGroupNode);

  let totalLeaves = 0;
  const bb = {
    minX: Infinity, maxX: -Infinity,
    minY: Infinity, maxY: -Infinity,
    minZ: Infinity, maxZ: -Infinity,
  };

  for (const spec of leaves) {
    const node = resolveLeaf(spec);
    if (!node) {
      console.error(`  ! source mesh not found: ${spec.name} (in ${spec.src})`);
      process.exit(1);
    }
    const sourceMesh = node.getMesh();
    if (!sourceMesh) {
      console.error(`  ! "${spec.name}" resolved to a group, not a mesh node`);
      process.exit(1);
    }

    // Full ancestor chain, scene → … → parent of node. ancestorsToScene()
    // never includes `node` itself, so its own matrix is applied exactly
    // once — no double-matrix even for the `Pancreas` / `Testis.r` root
    // leaves (which own .t/.j probe children).
    const worldMatrix = composeWorldMatrix(node, ancestorsToScene(node));

    const bakedMesh = outDoc.createMesh(`${node.getName()}.mesh`);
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
          if (baked[j]     < bb.minX) bb.minX = baked[j];
          if (baked[j]     > bb.maxX) bb.maxX = baked[j];
          if (baked[j + 1] < bb.minY) bb.minY = baked[j + 1];
          if (baked[j + 1] > bb.maxY) bb.maxY = baked[j + 1];
          if (baked[j + 2] < bb.minZ) bb.minZ = baked[j + 2];
          if (baked[j + 2] > bb.maxZ) bb.maxZ = baked[j + 2];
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
      bakedMesh.addPrimitive(newPrim);
    }

    const newNode = outDoc.createNode(node.getName())
      .setMesh(bakedMesh)
      .setMatrix(mat4.create());
    newNode.setExtras({ ...newNode.getExtras(), name: node.getName() });
    subGroupNode.addChild(newNode);
    totalLeaves++;
  }

  console.log(
    `${label}: ${totalLeaves} leaves baked, ` +
    `${outDoc.getRoot().listMeshes().length} meshes`,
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

// ── main ─────────────────────────────────────────────────────────────

for (const regionKey of Object.keys(REGIONS)) {
  if (!ENABLED_REGIONS.has(regionKey)) continue;
  const doc = await buildRegionDoc(regionKey);
  const outPath = `${OUT_DIR}/${regionKey}.glb`;
  await io.write(outPath, doc);
  console.log(`Wrote ${outPath}`);
}

console.log('Done.');
