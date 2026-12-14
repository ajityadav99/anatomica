// Inspect Z-Anatomy SkeletalSystem100.glb scene graph to find hand- and
// foot-bone subtree names. Mirrors tools/inspect-muscular-system.mjs.
import { NodeIO } from '@gltf-transform/core';
import { resolve } from 'node:path';

const io = new NodeIO();
const doc = await io.read(resolve('tools/.cache/SkeletalSystem100.glb'));
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];

function walk(node, depth = 0, max = 4) {
  if (depth > max) return;
  console.log(`${'  '.repeat(depth)}${node.getName() || '(unnamed)'}${node.getMesh() ? '  [mesh]' : ''}`);
  for (const c of node.listChildren()) walk(c, depth + 1, max);
}

console.log('Scene graph (depth ≤ 4):');
for (const top of scene.listChildren()) walk(top, 0, 4);

console.log('\n\nNodes whose name matches hand/foot/wrist/ankle/carpal/tarsal/finger/toe/digit:');
function findRel(node, depth = 0) {
  const name = (node.getName() || '').toLowerCase();
  if (
    /(hand|foot|wrist|ankle|carpal|tarsal|finger|toe|digit|metacarp|metatars|phalan)/.test(
      name,
    )
  ) {
    console.log(`  d=${depth}  ${node.getName()}${node.getMesh() ? ' [mesh]' : ''}`);
  }
  for (const c of node.listChildren()) findRel(c, depth + 1);
}
for (const top of scene.listChildren()) findRel(top);
