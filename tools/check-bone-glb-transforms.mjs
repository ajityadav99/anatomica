// Make sure each BP3D bone GLB's vertices are already in the BP3D world frame
// (i.e., no scene-level wrapper transform that the bbox script would skip).
// Also check the per-bone bbox of a few characteristic distal bones so we
// know what each individual bone's footprint looks like in Anatomica space.

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { mat4, vec3 } from 'gl-matrix';
import { resolve } from 'node:path';

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

function bp3dToAnat(v) {
  return [-0.1 * v[0], 0.1 * v[2] - 86.3, -0.1 * v[1] - 10.5];
}

async function inspect(path) {
  const doc = await io.read(path);
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];

  function walk(node, parent = mat4.create()) {
    const local = node.getMatrix();
    const world = mat4.create();
    mat4.multiply(world, parent, local);
    if (node.getMesh()) {
      let min = [Infinity, Infinity, Infinity];
      let max = [-Infinity, -Infinity, -Infinity];
      const v = vec3.create();
      const vw = vec3.create();
      const vAnat = vec3.create();
      let minRaw = [Infinity, Infinity, Infinity];
      let maxRaw = [-Infinity, -Infinity, -Infinity];
      for (const prim of node.getMesh().listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const arr = pos.getArray();
        for (let i = 0; i < arr.length; i += 3) {
          vec3.set(v, arr[i], arr[i + 1], arr[i + 2]);
          vec3.transformMat4(vw, v, world);
          for (let j = 0; j < 3; j++) {
            if (vw[j] < min[j]) min[j] = vw[j];
            if (vw[j] > max[j]) max[j] = vw[j];
            if (v[j] < minRaw[j]) minRaw[j] = v[j];
            if (v[j] > maxRaw[j]) maxRaw[j] = v[j];
          }
        }
      }
      const matIsIdentity = world.every((x, i) =>
        i % 5 === 0 ? Math.abs(x - 1) < 1e-6 : Math.abs(x) < 1e-6,
      );
      const a1 = bp3dToAnat(min);
      const a2 = bp3dToAnat(max);
      console.log(`  node=${node.getName()} matrixIsIdentity=${matIsIdentity}`);
      console.log(
        `    raw mesh min=${minRaw.map((v) => v.toFixed(1))} max=${maxRaw.map((v) => v.toFixed(1))}`,
      );
      console.log(
        `    BP3D world min=${min.map((v) => v.toFixed(1))} max=${max.map((v) => v.toFixed(1))}`,
      );
      console.log(
        `    Anatomica  X[${Math.min(a1[0], a2[0]).toFixed(2)},${Math.max(a1[0], a2[0]).toFixed(2)}] Y[${Math.min(a1[1], a2[1]).toFixed(2)},${Math.max(a1[1], a2[1]).toFixed(2)}] Z[${Math.min(a1[2], a2[2]).toFixed(2)},${Math.max(a1[2], a2[2]).toFixed(2)}]`,
      );
    }
    for (const c of node.listChildren()) walk(c, world);
  }

  console.log(`\n${path.split('/').pop()}:`);
  for (const c of scene.listChildren()) walk(c);
}

await inspect(resolve('public/models/bones/bone_dist_phalanx_3_r.glb')); // tip of middle finger
await inspect(resolve('public/models/bones/bone_metacarpal_3_r.glb'));   // base of middle finger
await inspect(resolve('public/models/bones/bone_capitate_r.glb'));       // wrist (carpal)
await inspect(resolve('public/models/bones/bone_dist_phalanx_toe_1_r.glb')); // big toe tip
await inspect(resolve('public/models/bones/bone_calcaneus_r.glb'));      // heel
