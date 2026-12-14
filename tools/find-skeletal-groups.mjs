// Find the parent groups that contain hand bones and foot bones in
// SkeletalSystem100.glb. Print the path from root to candidate groups.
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

function pathTo(target, current, parents = []) {
  if (current === target) return [...parents, current];
  for (const c of current.listChildren()) {
    const r = pathTo(target, c, [...parents, current]);
    if (r) return r;
  }
  return null;
}

// Search the whole scene for nodes with 'hand', 'foot', 'carpal', 'tarsal',
// 'phalanx', 'metacarpal', 'metatarsal', etc., and trace path.
const hits = [];
function walk(node) {
  const n = (node.getName() || '').toLowerCase();
  if (
    /^(skeleton of (hand|foot)|bones? of hand|bones? of foot|carpus|tarsus|metacarpus|metatarsus)/.test(
      n,
    )
  ) {
    hits.push(node);
  }
  for (const c of node.listChildren()) walk(c);
}
for (const top of scene.listChildren()) walk(top);

console.log('Candidate group nodes:');
for (const h of hits) {
  const path = pathTo(h, scene.listChildren()[0]);
  console.log(
    `  - ${h.getName()}  (${h.listChildren().length} children, depth=${path.length})`,
  );
  console.log(`    path: ${path.map((n) => n.getName()).join(' / ')}`);
}

// Also list children of "Skeleton of free upper limb" / "Skeleton of free lower limb"
for (const groupName of [
  'Skeleton of free upper limb.g',
  'Skeleton of free lower limb.g',
]) {
  const group = findByName(scene.listChildren()[0], groupName);
  if (!group) {
    console.log(`\n${groupName} NOT FOUND`);
    continue;
  }
  console.log(`\nChildren of ${groupName}:`);
  for (const c of group.listChildren()) {
    console.log(`  - ${c.getName()}${c.getMesh() ? ' [mesh]' : ''}  (${c.listChildren().length} children)`);
  }
}
