// Look at hand and foot bone+muscle bboxes broken out by side AND by tip vs
// base, to understand where exactly the muscles overshoot the bones.

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { mat4, vec3 } from 'gl-matrix';
import { resolve } from 'node:path';
import { readdirSync } from 'node:fs';

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

const bp3dToAnat = (v) => [-0.1 * v[0], 0.1 * v[2] - 86.3, -0.1 * v[1] - 10.5];
const muscleToAnat = (v) => [100 * v[0], 100 * v[1] - 92.3, 100 * v[2]];

function emptyBox() {
  return { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], n: 0, name: '' };
}
function expand(b, p) {
  for (let i = 0; i < 3; i++) {
    if (p[i] < b.min[i]) b.min[i] = p[i];
    if (p[i] > b.max[i]) b.max[i] = p[i];
  }
  b.n++;
}
function fmt(b, label) {
  if (!b.n) return `${label}: empty`;
  return `${label}: X[${b.min[0].toFixed(2)},${b.max[0].toFixed(2)}] Y[${b.min[1].toFixed(2)},${b.max[1].toFixed(2)}] Z[${b.min[2].toFixed(2)},${b.max[2].toFixed(2)}]`;
}

async function bboxOfBoneFile(filename, project) {
  const doc = await io.read(resolve('public/models/bones', filename));
  const root = doc.getRoot();
  const box = emptyBox();
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const arr = pos.getArray();
      for (let i = 0; i < arr.length; i += 3) {
        expand(box, project([arr[i], arr[i + 1], arr[i + 2]]));
      }
    }
  }
  box.name = filename;
  return box;
}

const all = readdirSync(resolve('public/models/bones'));

console.log('═══ INDIVIDUAL HAND BONE BBOXES (right side, Anatomica space) ═══');
const handR = all.filter((n) =>
  /^bone_(scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal|prox_phalanx_[1-5]|mid_phalanx_[2-5]|dist_phalanx_[1-5])_r\.glb$/.test(n) && !n.includes('toe'),
);
handR.sort();
for (const fn of handR) {
  const b = await bboxOfBoneFile(fn, bp3dToAnat);
  console.log(`  ${fmt(b, fn.padEnd(38))}`);
}

console.log('\n═══ Z-ANATOMY HAND MUSCLE PER-NODE BBOXES (Anatomica space) ═══');
async function listMuscles(path) {
  const doc = await io.read(path);
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  const out = [];
  function walk(node) {
    if (node.getMesh()) {
      const box = emptyBox();
      box.name = node.getName() || '(unnamed)';
      const localMat = node.getMatrix();
      // hand.glb / foot.glb were baked to identity, so just project verts
      for (const prim of node.getMesh().listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const arr = pos.getArray();
        for (let i = 0; i < arr.length; i += 3) {
          expand(box, muscleToAnat([arr[i], arr[i + 1], arr[i + 2]]));
        }
      }
      out.push(box);
    }
    for (const c of node.listChildren()) walk(c);
  }
  for (const c of scene.listChildren()) walk(c);
  return out;
}

const handMuscles = await listMuscles(resolve('public/models/regions/hand.glb'));
handMuscles.sort((a, b) => a.name.localeCompare(b.name));
for (const m of handMuscles.slice(0, 30)) {
  console.log(`  ${fmt(m, m.name.padEnd(48))}`);
}

console.log('\n═══ INDIVIDUAL FOOT BONE BBOXES (right side, Anatomica space) ═══');
const footR = all.filter((n) =>
  /^bone_(calcaneus|talus|navicular|cuboid)_r\.glb$/.test(n) ||
  /^bone_cuneiform_(intermediate|lateral|medial)_r\.glb$/.test(n) ||
  /^bone_metatarsal_[1-5]_r\.glb$/.test(n) ||
  /^bone_(prox|mid|dist)_phalanx_toe_[1-5]_r\.glb$/.test(n),
);
footR.sort();
for (const fn of footR) {
  const b = await bboxOfBoneFile(fn, bp3dToAnat);
  console.log(`  ${fmt(b, fn.padEnd(38))}`);
}

console.log('\n═══ Z-ANATOMY FOOT MUSCLE PER-NODE BBOXES ═══');
const footMuscles = await listMuscles(resolve('public/models/regions/foot.glb'));
footMuscles.sort((a, b) => a.name.localeCompare(b.name));
for (const m of footMuscles.slice(0, 30)) {
  console.log(`  ${fmt(m, m.name.padEnd(48))}`);
}
