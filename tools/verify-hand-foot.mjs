// Read the produced hand.glb / foot.glb and verify:
//   - Tree shape matches what Anatomica's classifier expects
//     ("X - muscles" group → mesh nodes named like "Foo of hand.r")
//   - bbox in scene-local space falls roughly where AT lower-limb / upper-limb
//     hands and feet fall (we don't know exact AT bbox here, so we just print
//     the extent and centroid for inspection).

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

for (const file of ['hand.glb', 'foot.glb']) {
  const path = resolve(`public/models/regions/${file}`);
  console.log(`\n=== ${file} ===`);
  const doc = await io.read(path);
  const root = doc.getRoot();
  const scene = root.getDefaultScene();
  console.log('Scene name:', scene.getName());

  function walk(node, depth = 0) {
    const indent = '  '.repeat(depth);
    const tag = node.getMesh() ? ' [mesh]' : '';
    const extras = node.getExtras();
    const extraName = extras?.name ? ` (extras.name: "${extras.name}")` : '';
    console.log(`${indent}${node.getName()}${tag}${extraName}`);
    for (const c of node.listChildren()) walk(c, depth + 1);
  }
  for (const c of scene.listChildren()) walk(c);

  // Scene bbox.
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const arr = pos.getArray();
      for (let i = 0; i < arr.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          if (arr[i + j] < min[j]) min[j] = arr[i + j];
          if (arr[i + j] > max[j]) max[j] = arr[i + j];
        }
      }
    }
  }
  const size = max.map((v, i) => v - min[i]);
  const centroid = max.map((v, i) => (v + min[i]) / 2);
  console.log(
    `bbox min: ${min.map((v) => v.toFixed(3))} max: ${max.map((v) => v.toFixed(3))}`,
  );
  console.log(
    `size: ${size.map((v) => v.toFixed(3))}  centroid: ${centroid.map((v) => v.toFixed(3))}`,
  );

  console.log('Total meshes:', root.listMeshes().length);
}
