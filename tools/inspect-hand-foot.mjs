// Deep-walk just the "Muscles of hand.g" and "Muscles of foot.g" subtrees so
// we know exactly what the preprocess script will be moving.

import { NodeIO } from '@gltf-transform/core';
import { resolve } from 'node:path';

const io = new NodeIO();
const document = await io.read(resolve('tools/.cache/MuscularSystem100.glb'));
const root = document.getRoot();
const scene = root.getDefaultScene() || root.listScenes()[0];

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}

function walkAll(node, depth = 0) {
  const indent = '  '.repeat(depth);
  const meshTag = node.getMesh() ? ' [mesh]' : '';
  console.log(`${indent}${node.getName() || '(unnamed)'}${meshTag}`);
  for (const c of node.listChildren()) walkAll(c, depth + 1);
}

for (const targetName of ['Muscles of hand.g', 'Muscles of foot.g']) {
  console.log('\n=== ' + targetName + ' ===');
  let target = null;
  for (const top of scene.listChildren()) {
    target = findByName(top, targetName);
    if (target) break;
  }
  if (!target) {
    console.log('NOT FOUND');
    continue;
  }
  walkAll(target);

  let meshCount = 0;
  function countMeshes(n) {
    if (n.getMesh()) meshCount++;
    for (const c of n.listChildren()) countMeshes(c);
  }
  countMeshes(target);
  console.log(`Total mesh-bearing nodes: ${meshCount}`);
}
