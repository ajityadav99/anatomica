// Find the parent group containing all the individual hand bones (carpals,
// metacarpals, phalanges) in SkeletalSystem100.glb.
import { NodeIO } from '@gltf-transform/core';
import { resolve } from 'node:path';

const io = new NodeIO();
const doc = await io.read(resolve('tools/.cache/SkeletalSystem100.glb'));
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];

function pathTo(target, current, parents = []) {
  if (current === target) return [...parents, current];
  for (const c of current.listChildren()) {
    const r = pathTo(target, c, [...parents, current]);
    if (r) return r;
  }
  return null;
}

function findAll(node, predicate, out = []) {
  if (predicate(node)) out.push(node);
  for (const c of node.listChildren()) findAll(c, predicate, out);
  return out;
}

const top = scene.listChildren()[0];

// Find every "Distal phalanx of first finger of hand.r" etc — the leaf bones.
const leaves = findAll(top, (n) =>
  /^(Distal|Middle|Proximal) phalanx of \w+ finger of hand\.[lr]/.test(n.getName() || ''),
);
const metas = findAll(top, (n) =>
  /^(First|Second|Third|Fourth|Fifth) metacarpal bone\.[lr]$/.test(n.getName() || ''),
);
const carps = findAll(top, (n) =>
  /^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate)( bone)?\.[lr]$/.test(n.getName() || ''),
);

console.log(`phalanges=${leaves.length} metacarpals=${metas.length} carpals=${carps.length}`);

// Find the common ancestor — the deepest node that contains all of them
const allHands = [...leaves, ...metas, ...carps];
console.log(`total hand bones: ${allHands.length}`);

// Get path to a sample bone
if (leaves.length) {
  const sample = leaves[0];
  const path = pathTo(sample, top);
  console.log(`path to ${sample.getName()}: ${path.map((n) => n.getName()).join(' / ')}`);
}
if (carps.length) {
  const sample = carps[0];
  const path = pathTo(sample, top);
  console.log(`path to ${sample.getName()}: ${path.map((n) => n.getName()).join(' / ')}`);
}
if (metas.length) {
  const sample = metas[0];
  const path = pathTo(sample, top);
  console.log(`path to ${sample.getName()}: ${path.map((n) => n.getName()).join(' / ')}`);
}

// Find common ancestor
function ancestorChain(target) {
  const path = pathTo(target, top);
  return path || [];
}

const ancestorSets = allHands.map((b) => new Set(ancestorChain(b)));
const common = [...ancestorSets[0]].filter((n) => ancestorSets.every((s) => s.has(n)));
console.log(`\nCommon ancestors of all hand bones (deepest first):`);
common.reverse().forEach((n) => {
  console.log(`  ${n.getName()}`);
});

// Same for foot bones
const footPhalanges = findAll(top, (n) =>
  /phalanx of \w+ finger of foot\.[lr]/i.test(n.getName() || ''),
);
const footMetas = findAll(top, (n) =>
  /metatarsal bone\.[lr]$/i.test(n.getName() || ''),
);
const tarsals = findAll(top, (n) =>
  /^(Talus|Calcaneus|Navicular bone|Cuboid bone|.+cuneiform bone)\.[lr]$/i.test(
    n.getName() || '',
  ),
);
console.log(
  `\nfoot: phalanges=${footPhalanges.length} metatarsals=${footMetas.length} tarsals=${tarsals.length}`,
);
const allFoot = [...footPhalanges, ...footMetas, ...tarsals];
const fAncestorSets = allFoot.map((b) => new Set(ancestorChain(b)));
const fCommon = [...fAncestorSets[0]].filter((n) => fAncestorSets.every((s) => s.has(n)));
console.log(`Common ancestors of foot bones:`);
fCommon.reverse().forEach((n) => console.log(`  ${n.getName()}`));
