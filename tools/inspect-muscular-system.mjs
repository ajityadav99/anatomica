// Inspect Z-Anatomy MuscularSystem100.glb scene-graph and report group hierarchy
// so we can locate hand- and foot-related muscle groups before splitting.
//
// Usage: node tools/inspect-muscular-system.mjs

import { NodeIO } from '@gltf-transform/core';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const INPUT = resolve('tools/.cache/MuscularSystem100.glb');

const io = new NodeIO();
const document = await io.read(INPUT);
const root = document.getRoot();
const scene = root.getDefaultScene() || root.listScenes()[0];

console.log('=== Top-level scene children ===');
const top = scene.listChildren();
for (const node of top) {
  console.log(`- ${node.getName()}  (children: ${node.listChildren().length})`);
}

// Walk and print everything two levels deep
console.log('\n=== Two-level walk ===');
function walk(node, depth = 0, max = 3) {
  const meshIndicator = node.getMesh() ? ' [mesh]' : '';
  const indent = '  '.repeat(depth);
  console.log(`${indent}${node.getName() || '(unnamed)'}${meshIndicator}`);
  if (depth >= max) return;
  for (const c of node.listChildren()) walk(c, depth + 1, max);
}
for (const n of top) walk(n, 0, 2);

// Find all "*muscles*" group names
console.log('\n=== Group names containing hand/foot/wrist/digit/manus/pes ===');
const seen = new Set();
function searchByName(node, ancestors = []) {
  const nm = node.getName() || '';
  const path = [...ancestors, nm].join(' / ');
  if (/hand|foot|wrist|digit|manus|pes|interosse|lumbric|carpus|tarsus|metacarp|metatars|finger|toe/i.test(nm)) {
    if (!seen.has(path)) {
      seen.add(path);
      console.log(`  ${path}${node.getMesh() ? ' [mesh]' : ''}`);
    }
  }
  for (const c of node.listChildren()) searchByName(c, [...ancestors, nm]);
}
for (const n of top) searchByName(n);

// Total mesh count, plus group nodes whose immediate children include meshes
console.log('\n=== Group nodes (direct children include meshes) and their names ===');
function findGroups(node, ancestors = []) {
  const nm = node.getName() || '(unnamed)';
  const directMeshChildren = node.listChildren().filter((c) => c.getMesh()).length;
  if (directMeshChildren > 0) {
    const path = [...ancestors, nm].join(' / ');
    console.log(`  ${path}  (direct meshes: ${directMeshChildren})`);
  }
  for (const c of node.listChildren()) findGroups(c, [...ancestors, nm]);
}
for (const n of top) findGroups(n);
