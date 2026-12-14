import { NodeIO } from '@gltf-transform/core';
import { resolve } from 'node:path';

const io = new NodeIO();
const doc = await io.read(resolve('tools/.cache/MuscularSystem100.glb'));
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];

function findByName(node, target) {
  if (node.getName() === target) return node;
  for (const c of node.listChildren()) {
    const r = findByName(c, target);
    if (r) return r;
  }
  return null;
}

const top = scene.listChildren()[0];
for (const name of ['Muscles of hand.g', 'Muscles of foot.g', 'Muscles of head.g']) {
  const n = findByName(top, name);
  console.log(
    name,
    'translation:',
    n.getTranslation(),
    'scale:',
    n.getScale(),
    'rotation:',
    n.getRotation(),
  );
}

function ancestorChain(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) {
    out.unshift(cur);
    cur = cur.getParentNode();
  }
  return out;
}

console.log('\nAncestor matrices for "Muscles of foot.g":');
const foot = findByName(top, 'Muscles of foot.g');
for (const a of ancestorChain(foot)) {
  console.log(
    `  ${a.getName()}: T=${a.getTranslation()} S=${a.getScale()} R=${a.getRotation()}`,
  );
}
console.log(
  `  ${foot.getName()}: T=${foot.getTranslation()} S=${foot.getScale()} R=${foot.getRotation()}`,
);

console.log('\nAncestor matrices for "Muscles of hand.g":');
const hand = findByName(top, 'Muscles of hand.g');
for (const a of ancestorChain(hand)) {
  console.log(
    `  ${a.getName()}: T=${a.getTranslation()} S=${a.getScale()} R=${a.getRotation()}`,
  );
}
console.log(
  `  ${hand.getName()}: T=${hand.getTranslation()} S=${hand.getScale()} R=${hand.getRotation()}`,
);
