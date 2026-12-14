// Verify that SkeletalSystem100.glb uses the same world frame as
// MuscularSystem100.glb (so AT_SCALE=100, AT_POSITION=[0,-92.3,0] applies).
import { NodeIO } from '@gltf-transform/core';
import { mat4, vec3 } from 'gl-matrix';
import { resolve } from 'node:path';

async function bboxByName(path, names) {
  const io = new NodeIO();
  const doc = await io.read(path);
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  const out = {};

  function ancestorChain(node) {
    const chain = [];
    let cur = node.getParentNode();
    while (cur) {
      chain.unshift(cur);
      cur = cur.getParentNode();
    }
    return chain;
  }
  function world(node) {
    const m = mat4.create();
    for (const a of ancestorChain(node)) mat4.multiply(m, m, a.getMatrix());
    mat4.multiply(m, m, node.getMatrix());
    return m;
  }
  function findAll(node, pred, accum = []) {
    if (pred(node)) accum.push(node);
    for (const c of node.listChildren()) findAll(c, pred, accum);
    return accum;
  }
  for (const name of names) {
    const found = findAll(scene.listChildren()[0], (n) => n.getName() === name);
    if (!found.length) {
      out[name] = null;
      continue;
    }
    const node = found[0];
    const m = world(node);
    if (!node.getMesh()) {
      out[name] = 'no mesh';
      continue;
    }
    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    const v = vec3.create();
    for (const prim of node.getMesh().listPrimitives()) {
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
    out[name] = { min, max };
  }
  return out;
}

const skBboxes = await bboxByName(resolve('tools/.cache/SkeletalSystem100.glb'), [
  'Distal phalanx of third finger of hand.r',
  'Capitate bone.r',
  'Calcaneus.r',
  'Talus.r',
  'Distal phalanx of first finger of foot.r',
]);
console.log('SkeletalSystem world bboxes:');
for (const [n, b] of Object.entries(skBboxes)) {
  if (!b || typeof b === 'string') {
    console.log(`  ${n}: ${b}`);
    continue;
  }
  const a1 = [100 * b.min[0], 100 * b.min[1] - 92.3, 100 * b.min[2]];
  const a2 = [100 * b.max[0], 100 * b.max[1] - 92.3, 100 * b.max[2]];
  console.log(`  ${n}`);
  console.log(
    `    world (m) X[${b.min[0].toFixed(3)},${b.max[0].toFixed(3)}] Y[${b.min[1].toFixed(3)},${b.max[1].toFixed(3)}] Z[${b.min[2].toFixed(3)},${b.max[2].toFixed(3)}]`,
  );
  console.log(
    `    Anatomica via AT: X[${Math.min(a1[0], a2[0]).toFixed(2)},${Math.max(a1[0], a2[0]).toFixed(2)}] Y[${Math.min(a1[1], a2[1]).toFixed(2)},${Math.max(a1[1], a2[1]).toFixed(2)}] Z[${Math.min(a1[2], a2[2]).toFixed(2)},${Math.max(a1[2], a2[2]).toFixed(2)}]`,
  );
}

console.log('\nReference: BP3D dist_phalanx_3_r at X[27.20,28.16] Y[-19.98,-18.62] Z[6.93,8.68]');
console.log('Reference: BP3D capitate_r at        X[24.89,26.51] Y[-7.07,-4.80]   Z[0.16,1.91]');
console.log('Reference: BP3D calcaneus_r at       X[5.74,10.34]  Y[-86.52,-81.55] Z[-9.58,-2.25]');
