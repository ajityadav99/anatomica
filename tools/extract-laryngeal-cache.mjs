// Pre-extract `Laryngeal cartilages.g` from SkeletalSystem100.glb into
// a small standalone GLB at `tools/.cache/laryngeal.glb`. The main
// respiratory preprocessor reads this small file (~150 KB) instead of
// the 29 MB skeletal source on every run, so per-region builds fit
// inside a 44 s sandbox budget.
//
// Run once after refreshing tools/.cache/SkeletalSystem100.glb. The
// output is gitignored along with the rest of tools/.cache.
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';

const SRC = resolve('tools/.cache/SkeletalSystem100.glb');
const OUT = resolve('tools/.cache/laryngeal.glb');

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

console.log('Reading', SRC);
const t0 = Date.now();
const srcDoc = await io.read(SRC);
const srcRoot = srcDoc.getRoot();
const srcScene = srcRoot.getDefaultScene() || srcRoot.listScenes()[0];
console.log(`  parsed in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}
function ancestors(node) {
  const out = []; let cur = node.getParentNode();
  while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
  return out;
}
function world(node, parents) {
  const m = mat4.create();
  for (const a of parents) mat4.multiply(m, m, a.getMatrix());
  mat4.multiply(m, m, node.getMatrix());
  return m;
}
function transformPositions(arr, mtx) {
  const out = new Float32Array(arr.length);
  const v = vec3.create();
  for (let i = 0; i < arr.length; i += 3) {
    vec3.set(v, arr[i], arr[i + 1], arr[i + 2]);
    vec3.transformMat4(v, v, mtx);
    out[i] = v[0]; out[i + 1] = v[1]; out[i + 2] = v[2];
  }
  return out;
}
function transformNormals(arr, mtx) {
  const inv = mat4.create();
  if (!mat4.invert(inv, mtx)) return new Float32Array(arr);
  const it = mat4.create();
  mat4.transpose(it, inv);
  const out = new Float32Array(arr.length);
  const v = vec3.create();
  for (let i = 0; i < arr.length; i += 3) {
    vec3.set(v, arr[i], arr[i + 1], arr[i + 2]);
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
// faces point outward again: the cache is world-space with identity
// matrices, so preprocess-respiratory.mjs can no longer tell which leaves
// were mirrored, and an unflipped copy renders inside-out.
function bakedIndices(prim, mtx) {
  const src = prim.getIndices()?.getArray();
  if (mat4.determinant(mtx) >= 0 || prim.getMode() !== 4) return src ? src.slice() : null;
  const out = src ? src.slice() : Uint32Array.from({ length: prim.getAttribute('POSITION').getCount() }, (_, i) => i);
  for (let i = 0; i + 2 < out.length; i += 3) {
    const t = out[i + 1];
    out[i + 1] = out[i + 2];
    out[i + 2] = t;
  }
  return out;
}

const ANNOTATION_VERT_THRESHOLD = 64;
function isProbe(node) {
  const m = node.getMesh(); if (!m) return false;
  let total = 0;
  for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION'); if (pos) total += pos.getCount();
    if (total > ANNOTATION_VERT_THRESHOLD) return false;
  }
  return total > 0 && total <= ANNOTATION_VERT_THRESHOLD;
}

let target = null;
for (const top of srcScene.listChildren()) {
  target = findByName(top, 'Laryngeal cartilages.g');
  if (target) break;
}
if (!target) {
  console.error('Laryngeal cartilages.g not found in skeletal source');
  process.exit(1);
}
const targetAncestors = ancestors(target);

const outDoc = new Document().setLogger(srcDoc.getLogger());
const outBuf = outDoc.createBuffer();
const outScene = outDoc.createScene('Laryngeal cartilages');
outDoc.getRoot().setDefaultScene(outScene);
const rootNode = outDoc.createNode('Laryngeal cartilages.g').setMatrix(mat4.create());
rootNode.setExtras({ name: 'Laryngeal cartilages.g' });
outScene.addChild(rootNode);

let count = 0;
function bake(node, parents) {
  const mesh = node.getMesh();
  if (mesh && !isProbe(node)) {
    const wm = world(node, [...targetAncestors, target, ...parents]);
    const newMesh = outDoc.createMesh(`${node.getName()}.mesh`);
    for (const prim of mesh.listPrimitives()) {
      const np = outDoc.createPrimitive().setMode(prim.getMode());
      const idx = bakedIndices(prim, wm);
      if (idx) {
        const a = outDoc.createAccessor()
          .setType('SCALAR').setArray(idx).setBuffer(outBuf);
        np.setIndices(a);
      }
      const pos = prim.getAttribute('POSITION');
      if (pos) {
        const a = outDoc.createAccessor()
          .setType(pos.getType()).setArray(transformPositions(pos.getArray(), wm)).setBuffer(outBuf);
        np.setAttribute('POSITION', a);
      }
      const nrm = prim.getAttribute('NORMAL');
      if (nrm) {
        const a = outDoc.createAccessor()
          .setType(nrm.getType()).setArray(transformNormals(nrm.getArray(), wm)).setBuffer(outBuf);
        np.setAttribute('NORMAL', a);
      }
      newMesh.addPrimitive(np);
    }
    const nn = outDoc.createNode(node.getName()).setMesh(newMesh).setMatrix(mat4.create());
    nn.setExtras({ name: node.getName() });
    rootNode.addChild(nn);
    count++;
  }
  for (const c of node.listChildren()) bake(c, [...parents, node]);
}
// Include target itself if it has a mesh
if (target.getMesh() && !isProbe(target)) {
  bake(target, []);
} else {
  for (const c of target.listChildren()) bake(c, []);
}

await outDoc.transform(prune({ keepLeaves: false }), dedup());
await io.write(OUT, outDoc);
console.log(`Wrote ${OUT}  (${count} leaves baked)  total ${((Date.now() - t0) / 1000).toFixed(1)}s`);
