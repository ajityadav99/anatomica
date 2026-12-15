// Extract upper-airway / lower-airway / lung subtrees from Z-Anatomy's
// VisceralSystem100.fbx (converted to tools/.cache/visceral.glb via
// FBX2glTF v0.9.7), bake their world transforms into vertex positions and
// normals, group-rename to the "X - upper" / "X - lower" / "X - lungs"
// convention used by Anatomica's runtime classifier in
// src/components/RespiratorySystem.tsx, and emit Draco-compressed GLBs to
// public/models/respiratory/.
//
// SOURCE: Z-Anatomy ships the respiratory tree *inside* the visceral
// FBX along with the digestive / urinary / genital systems — there is
// no standalone Respiratory41.fbx. We route only the respiratory groups
// out of it; the rest is dropped on the floor. Group names here were
// verified against the actual FBX byte-strings (see Anatomica build log).
//
// Usage:
//   node tools/preprocess-respiratory.mjs                     # all three regions
//   node tools/preprocess-respiratory.mjs upper               # one region
//   node tools/preprocess-respiratory.mjs lower lungs         # multiple regions
//   node tools/preprocess-respiratory.mjs lower --no-draco    # skip Draco encode
//
// The single-region modes exist because the full Draco-encode pass for
// all three regions can exceed a tight CI/sandbox time budget; running
// regions one at a time keeps each invocation under ~25 s. `--no-draco`
// emits uncompressed GLBs that load identically through GLTFLoader +
// DRACOLoader (the loader handles both encodings transparently).
//
// NOTE on diaphragm: it lives in MuscularSystem100.fbx, NOT the visceral
// FBX (it's a skeletal muscle, not a viscus). It already renders via the
// muscular system, so we deliberately skip it here.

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
// Z-Anatomy bundles the laryngeal cartilages with the SKELETAL system,
// not the visceral system — `Larynx.g` in VisceralSystem100.fbx contains
// only the epiglottis. The thyroid / cricoid / arytenoid cartilages,
// vocal folds and thyrohyoid muscles all live under
// `Laryngeal cartilages.g` in SkeletalSystem100.glb. We pull that
// subtree in to close the visible gap between the larynx and the
// trachea (Y[1.461..1.499] in the source-metre frame, which sits
// exactly on top of the trachea apex at Y=1.461).
//
// We read from a pre-baked tiny cache (`laryngeal.glb`, ~300 KB)
// rather than the 29 MB skeletal source so per-region preprocessor
// runs fit inside a 44 s sandbox budget. Run
// `node tools/extract-laryngeal-cache.mjs` once after refreshing the
// skeletal cache to regenerate it.
const SKELETAL_INPUT = resolve('tools/.cache/laryngeal.glb');
const OUT_DIR = resolve('public/models/respiratory');
mkdirSync(OUT_DIR, { recursive: true });

// CLI region selector — defaults to all three. Lets the user (or a
// time-pressed sandbox) run one region at a time.
const VALID_REGIONS = new Set(['upper', 'lower', 'lungs']);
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
  console.error('Z-Anatomy bundles the respiratory tree inside its visceral FBX.');
  console.error('Download VisceralSystem100.fbx and convert it first:');
  console.error('');
  console.error('  curl -L -o VisceralSystem100.fbx \\');
  console.error('    https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/VisceralSystem100.fbx');
  console.error('  FBX2glTF -i VisceralSystem100.fbx -o tools/.cache/visceral --binary');
  console.error('');
  console.error('Then re-run: node tools/preprocess-respiratory.mjs');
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

// A mirrored world matrix (negative determinant: Z-Anatomy builds most
// left-side parts as mirror copies of the right) turns every triangle's
// winding around, while the normals, transformed by the inverse transpose,
// still point outward. Reverse the index order of such triangles so their
// faces point outward again: an unflipped mirror copy renders inside-out
// (hollow, wrongly shaded). The laryngeal cache is already baked to world
// space by tools/extract-laryngeal-cache.mjs, which applies the same fix.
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

// Z-Anatomy ships "label-leader" geometry alongside real anatomy —
// thin orthogonal line probes (24 verts, near-zero in 2 of 3 axes)
// anchored at named features (segments, surfaces, fissures, hilum,
// apex) for the original Unity app's text-callout overlay. Anatomica
// renders its own labels via the React DOM, so these probes are pure
// visual clutter: each one escapes the lung surface as a stray "wire"
// extension. 39 of the 45 leaves in `lungs.glb` were these probes on
// the first pass (see `tools/_tmp_inspect-lung-outliers.mjs`).
//
// The `.j` / `.i` suffix is *not* a reliable marker (real anatomy uses
// it too). Vertex count is the distinguishing trait: every probe in the
// visceral file is exactly 24 vertices, while the smallest real
// anatomical mesh has > 4 000. We use 64 as a safe upper bound.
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

// Tighter filter for sources where ".j" really *is* the label-marker
// suffix (Z-Anatomy's skeletal bundle uses small landmark probes that
// can exceed the 64-vert threshold — e.g. "Superior thyroid notch.j"
// at 198 verts — but we still don't want them showing up as stray
// wires in the respiratory view).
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
  // Include the matched root itself when it's a mesh leaf — Z-Anatomy
  // ships some respiratory parts (e.g. `Pleura`) as bare leaf meshes
  // rather than `.g` group containers, and we'd otherwise miss them.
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
  console.log(`  Source has ${tops.length} top-level groups:`);
  for (const name of tops) console.log(`    · ${name}`);
}

// Optional secondary source — the Z-Anatomy skeleton — used only when
// the upper-airway pipeline needs to pull `Laryngeal cartilages.g`.
// We load it lazily so single-region runs that don't need it (lower /
// lungs) skip the cost.
let skeletalScene = null;
async function getSkeletalScene() {
  if (skeletalScene) return skeletalScene;
  if (!existsSync(SKELETAL_INPUT)) {
    console.warn(`  ! Skeletal source missing (${SKELETAL_INPUT}); laryngeal cartilages will be skipped`);
    return null;
  }
  console.log('Reading', SKELETAL_INPUT);
  const skDoc = await io.read(SKELETAL_INPUT);
  const skRoot = skDoc.getRoot();
  skeletalScene = skRoot.getDefaultScene() || skRoot.listScenes()[0];
  return skeletalScene;
}

// `sources` may include either:
//   { sourceGroupName: 'Larynx.g', subgroupName: 'Larynx' }
//                  → resolve in the visceral scene (default)
//   { sourceGroupName: 'Laryngeal cartilages.g',
//     subgroupName: 'Laryngeal cartilages',
//     scene: skeletalScene,
//     dropProbes: true }
//                  → resolve in the supplied scene instead, optionally
//                    pruning ".j"/".i" landmark probes.
async function buildRegionDoc({ sources, classifierType, regionLabel }) {
  const outDoc = new Document().setLogger(sourceDoc.getLogger());
  const buffer = outDoc.createBuffer();
  const outScene = outDoc.createScene(`Anatomica ${regionLabel}`);
  outDoc.getRoot().setDefaultScene(outScene);

  // meshCache lets us share a baked mesh across leaves whose source
  // primitive AND world matrix are identical (e.g. the same mucosal
  // accessor referenced by oropharynx / nasopharynx / laryngopharynx).
  // The cache key combines a stable per-primitive id (via WeakMap) with
  // a stringified world matrix — using the source primitive's POSITION
  // accessor *name* alone is wrong because the pre-baked laryngeal
  // cache strips accessor names, which makes every distinct cartilage
  // collide on an empty-string key.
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

  for (let i = 0; i < sources.length; i++) {
    const { sourceGroupName, subgroupName, scene: customScene, dropProbes } = sources[i];
    const lookupScene = customScene ?? sourceScene;

    let target = null;
    for (const top of lookupScene.listChildren()) {
      target = findByName(top, sourceGroupName);
      if (target) break;
    }
    if (!target) { console.warn(`  ! source group not found: ${sourceGroupName}`); continue; }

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
  if (!NO_DRACO) {
    outDoc.createExtension(KHRDracoMeshCompression).setRequired(true);
  }
  return outDoc;
}

// ── UPPER AIRWAY ─────────────────────────────────────────────────────
if (ENABLED_REGIONS.has('upper')) {
  // Pull laryngeal cartilages from the skeletal source so the trachea
  // doesn't visibly hover unconnected below the epiglottis. The
  // SkeletalSystem100 file shares the same metre/Y-up world frame, so
  // the leaves slot in without any coordinate fix-up.
  const sk = await getSkeletalScene();
  const upperDoc = await buildRegionDoc({
    sources: [
      // dropProbes: true filters Z-Anatomy `.j`/`.i` label-leader meshes
      // (e.g. `Nose.j` 154v, `Pharynx.j` 104v) that exceed the 64-vert
      // annotation-marker threshold and otherwise leak into upper.glb
      // as stray "wire" extensions protruding from the nasal cavity and
      // pharynx mucosa. The visceral file uses `.j`/`.i` strictly as
      // label-leader markers in these subgroups — no real anatomy here
      // shares the suffix — so the filter is safe.
      { sourceGroupName: 'Nose.g',              subgroupName: 'Nose',     dropProbes: true },
      { sourceGroupName: 'Paranasal sinuses.g', subgroupName: 'Sinuses',  dropProbes: true },
      { sourceGroupName: 'Pharynx.g',           subgroupName: 'Pharynx',  dropProbes: true },
      { sourceGroupName: 'Larynx.g',            subgroupName: 'Larynx',   dropProbes: true },
      { sourceGroupName: 'Fauces.g',            subgroupName: 'Fauces',   dropProbes: true },
      ...(sk ? [{
        sourceGroupName: 'Laryngeal cartilages.g',
        subgroupName: 'Laryngeal cartilages',
        scene: sk,
        dropProbes: true,
      }] : []),
    ],
    classifierType: 'upper',
    regionLabel: 'Upper airway',
  });
  await io.write(`${OUT_DIR}/upper.glb`, upperDoc);
  console.log(`Wrote ${OUT_DIR}/upper.glb`);
}

// ── LOWER AIRWAY ─────────────────────────────────────────────────────
if (ENABLED_REGIONS.has('lower')) {
  // Z-Anatomy bundles the bronchial tree TWICE in the visceral file:
  // once under `Tracheobronchial tree.g` (which includes the trachea
  // PLUS every lobar / segmental / subsegmental bronchus), and a second
  // time under `Bronchi.g` (a strict subset — same accessors, no
  // trachea). Pulling both put 28 redundant nodes in the scene pointing
  // at the same baked geometry, producing z-fighting on hover/select
  // and double-firing of click handlers. We pull only the tree.
  const lowerDoc = await buildRegionDoc({
    sources: [
      { sourceGroupName: 'Tracheobronchial tree.g', subgroupName: 'Tracheobronchial' },
    ],
    classifierType: 'lower',
    regionLabel: 'Lower airway',
  });
  await io.write(`${OUT_DIR}/lower.glb`, lowerDoc);
  console.log(`Wrote ${OUT_DIR}/lower.glb`);
}

// ── LUNGS ────────────────────────────────────────────────────────────
if (ENABLED_REGIONS.has('lungs')) {
  const lungsDoc = await buildRegionDoc({
    sources: [
      { sourceGroupName: 'Right lung.g', subgroupName: 'Right' },
      { sourceGroupName: 'Left lung.g',  subgroupName: 'Left' },
      { sourceGroupName: 'Pleura',       subgroupName: 'Pleura' },
    ],
    classifierType: 'lungs',
    regionLabel: 'Lungs',
  });
  await io.write(`${OUT_DIR}/lungs.glb`, lungsDoc);
  console.log(`Wrote ${OUT_DIR}/lungs.glb`);
}

console.log('Done.');
