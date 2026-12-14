// Print full contents of "Bones of hand.g" and "Bones of foot.g" subtrees,
// listing every mesh node and its depth.
import { NodeIO } from '@gltf-transform/core';
import { resolve } from 'node:path';

const io = new NodeIO();
const doc = await io.read(resolve('tools/.cache/SkeletalSystem100.glb'));
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}

function walk(node, depth = 0, prefix = '') {
  const tag = node.getMesh() ? ' [mesh]' : '';
  console.log(`${prefix}${'  '.repeat(depth)}${node.getName() || '(unnamed)'}${tag}`);
  for (const c of node.listChildren()) walk(c, depth + 1, prefix);
}

const top = scene.listChildren()[0];
for (const groupName of ['Bones of hand.g', 'Bones of foot.g']) {
  const g = findByName(top, groupName);
  if (!g) {
    console.log(`${groupName}: NOT FOUND\n`);
    continue;
  }
  console.log(`═══ ${groupName} ═══`);
  walk(g);
  console.log('');
  // Count leaves (mesh-bearing) only
  let leafCount = 0;
  function count(n) {
    if (n.getMesh()) leafCount++;
    for (const c of n.listChildren()) count(c);
  }
  count(g);
  console.log(`Total mesh nodes: ${leafCount}\n`);
}
