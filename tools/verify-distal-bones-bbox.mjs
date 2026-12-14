// Verify the world bboxes of hand-bones.glb / foot-bones.glb are in the
// same Anatomica frame as hand.glb / foot.glb after AT_SCALE=100,
// AT_POSITION=[0,-92.3,0]. Both GLB sets are pre-baked in Z-Anatomy world
// frame (meters), so the same AT transform applies.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';

const dec = await draco3d.createDecoderModule();
const enc = await draco3d.createEncoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': dec, 'draco3d.encoder': enc });

async function bbox(path) {
  const doc = await io.read(path);
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  function chain(node) {
    const out = [];
    let cur = node.getParentNode();
    while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
    return out;
  }
  function world(node) {
    const m = mat4.create();
    for (const a of chain(node)) mat4.multiply(m, m, a.getMatrix());
    mat4.multiply(m, m, node.getMatrix());
    return m;
  }
  function walk(node) {
    if (node.getMesh()) {
      const m = world(node);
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
    }
    for (const c of node.listChildren()) walk(c);
  }
  for (const top of scene.listChildren()) walk(top);
  return { min, max };
}

function applyAT(b) {
  const a1 = [100 * b.min[0], 100 * b.min[1] - 92.3, 100 * b.min[2]];
  const a2 = [100 * b.max[0], 100 * b.max[1] - 92.3, 100 * b.max[2]];
  return {
    min: [Math.min(a1[0], a2[0]), Math.min(a1[1], a2[1]), Math.min(a1[2], a2[2])],
    max: [Math.max(a1[0], a2[0]), Math.max(a1[1], a2[1]), Math.max(a1[2], a2[2])],
  };
}

function fmt(b) {
  return `X[${b.min[0].toFixed(2)},${b.max[0].toFixed(2)}] Y[${b.min[1].toFixed(2)},${b.max[1].toFixed(2)}] Z[${b.min[2].toFixed(2)},${b.max[2].toFixed(2)}]`;
}

for (const [label, file] of [
  ['hand muscles', 'public/models/regions/hand.glb'],
  ['hand bones  ', 'public/models/regions/hand-bones.glb'],
  ['foot muscles', 'public/models/regions/foot.glb'],
  ['foot bones  ', 'public/models/regions/foot-bones.glb'],
]) {
  const b = await bbox(resolve(file));
  const at = applyAT(b);
  console.log(`${label} world (m): ${fmt(b)}`);
  console.log(`${label} Anatomica: ${fmt(at)}`);
}
