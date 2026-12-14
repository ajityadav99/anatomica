// Inspect existing head-neck.glb for naming convention reference.
// We need to mimic this in hand.glb / foot.glb so the runtime classifier picks them up.

import { NodeIO } from '@gltf-transform/core';
import { resolve } from 'node:path';

const io = new NodeIO();
const document = await io.read(resolve('public/models/regions/head-neck.glb'));
const root = document.getRoot();
const scene = root.getDefaultScene() || root.listScenes()[0];

console.log('=== head-neck.glb scene structure ===');
function walk(node, depth = 0) {
  const indent = '  '.repeat(depth);
  const meshTag = node.getMesh() ? ' [mesh]' : '';
  console.log(`${indent}${node.getName() || '(unnamed)'}${meshTag}`);
  for (const c of node.listChildren()) walk(c, depth + 1);
}
for (const n of scene.listChildren()) walk(n);

console.log('\nMesh count:', root.listMeshes().length);
console.log('Node count:', root.listNodes().length);
