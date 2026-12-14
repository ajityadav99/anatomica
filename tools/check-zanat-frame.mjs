// Check Z-Anatomy MuscularSystem100.glb (uncompressed FBX2glTF output) for the
// world-space bbox of selected reference muscles, so we can detect any
// coordinate-frame offset between Z-Anatomy and AnatomyTOOL.
//
// Compares head muscles (which we know already render correctly via
// head-neck.glb) against hand and foot muscles to confirm the new hand.glb
// and foot.glb baked positions sit in the same Y range as head-neck would
// were it un-baked.

import { NodeIO } from '@gltf-transform/core';
import { mat4, vec3 } from 'gl-matrix';
import { resolve } from 'node:path';

const io = new NodeIO();
const doc = await io.read(resolve('tools/.cache/MuscularSystem100.glb'));
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];

function ancestorChain(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) {
    out.unshift(cur);
    cur = cur.getParentNode();
  }
  return out;
}

function world(node) {
  const out = mat4.create();
  for (const a of ancestorChain(node)) mat4.multiply(out, out, a.getMatrix());
  mat4.multiply(out, out, node.getMatrix());
  return out;
}

function findAll(node, predicate, out = []) {
  if (predicate(node)) out.push(node);
  for (const c of node.listChildren()) findAll(c, predicate, out);
  return out;
}

function bboxOfMesh(node) {
  const mesh = node.getMesh();
  if (!mesh) return null;
  const m = world(node);
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  const v = vec3.create();
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    if (!pos) continue;
    const arr = pos.getArray();
    for (let i = 0; i < arr.length; i += 3) {
      vec3.set(v, arr[i], arr[i + 1], arr[i + 2]);
      vec3.transformMat4(v, v, m);
      for (let j = 0; j < 3; j++) {
        if (v[j] < min[j]) min[j] = v[j];
        if (v[j] > max[j]) max[j] = v[j];
      }
    }
  }
  return { min, max };
}

// Scene-wide bbox per top-level group
const top = scene.listChildren()[0]; // RootNode
const heads = findAll(
  top,
  (n) => n.getName() === 'Muscles of head.g',
);
const hands = findAll(
  top,
  (n) => n.getName() === 'Muscles of hand.g',
);
const feet = findAll(
  top,
  (n) => n.getName() === 'Muscles of foot.g',
);

console.log('Group bbox in world (metre, Y-up):');

for (const [label, group] of [
  ['head', heads[0]],
  ['hand', hands[0]],
  ['foot', feet[0]],
]) {
  if (!group) {
    console.log(`  ${label}: NOT FOUND`);
    continue;
  }
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const m of findAll(group, (n) => !!n.getMesh())) {
    const b = bboxOfMesh(m);
    if (!b) continue;
    for (let i = 0; i < 3; i++) {
      if (b.min[i] < min[i]) min[i] = b.min[i];
      if (b.max[i] > max[i]) max[i] = b.max[i];
    }
  }
  console.log(
    `  ${label.padEnd(4)} X[${min[0].toFixed(2)},${max[0].toFixed(2)}] ` +
      `Y[${min[1].toFixed(2)},${max[1].toFixed(2)}] ` +
      `Z[${min[2].toFixed(2)},${max[2].toFixed(2)}]`,
  );
}
