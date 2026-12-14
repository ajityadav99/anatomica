// Compare bboxes of all regional GLBs in scene-local space so we can confirm
// the new hand.glb / foot.glb sit at coordinates compatible with the AT
// runtime transform (AT_SCALE=100, AT_POSITION=[0,-92.3,0]) used in
// MuscularSystem.tsx.
//
// All four AT/Z files should share a metre-scale Y-up frame: head-neck
// roughly Y∈[1.45,1.7], hands at Y∈[~0.4,0.5], feet at Y∈[~-0.1,0.05].
// (Real-world: in a 1.7-m anatomy with origin at navel, hands at sides drop
//  to roughly Y=−0.3 to 0.4, feet at the floor near Y=−1.0.)

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

for (const file of [
  'head-neck.glb',
  'upper-limb.glb',
  'lower-limb.glb',
  'trunk.glb',
  'hand.glb',
  'foot.glb',
]) {
  try {
    const path = resolve(`public/models/regions/${file}`);
    const doc = await io.read(path);
    const root = doc.getRoot();
    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    let vertCount = 0;
    for (const mesh of root.listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const arr = pos.getArray();
        vertCount += arr.length / 3;
        for (let i = 0; i < arr.length; i += 3) {
          for (let j = 0; j < 3; j++) {
            if (arr[i + j] < min[j]) min[j] = arr[i + j];
            if (arr[i + j] > max[j]) max[j] = arr[i + j];
          }
        }
      }
    }
    const sz = max.map((v, i) => v - min[i]);
    console.log(
      `${file.padEnd(16)} verts=${String(vertCount).padStart(7)} ` +
        `X[${min[0].toFixed(2)},${max[0].toFixed(2)}] ` +
        `Y[${min[1].toFixed(2)},${max[1].toFixed(2)}] ` +
        `Z[${min[2].toFixed(2)},${max[2].toFixed(2)}] ` +
        `sz=${sz.map((v) => v.toFixed(2))}`,
    );
  } catch (e) {
    console.log(`${file.padEnd(16)} ERROR: ${e.message}`);
  }
}
