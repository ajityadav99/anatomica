// Compute the world bbox of a single foot leaf node using two different
// approaches: (1) walking ancestor chain from root, and (2) the chain my
// preprocess script builds. Should be identical.
import { NodeIO } from '@gltf-transform/core';
import { mat4, vec3 } from 'gl-matrix';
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
function ancestorChain(node) {
  const out = [];
  let cur = node.getParentNode();
  while (cur) {
    out.unshift(cur);
    cur = cur.getParentNode();
  }
  return out;
}
function compose(matrices) {
  const out = mat4.create();
  for (const m of matrices) mat4.multiply(out, out, m);
  return out;
}

const top = scene.listChildren()[0];
const target = findByName(top, 'Muscles of foot.g');
const leaf = findByName(target, 'Abductor digiti minimi of foot.r');
console.log('Leaf:', leaf.getName());
console.log(
  'Leaf local T=',
  leaf.getTranslation(),
  ' S=',
  leaf.getScale(),
  ' R=',
  leaf.getRotation(),
);

// Approach A: simple ancestor chain
const wA = compose([...ancestorChain(leaf), leaf].map((n) => n.getMatrix()));

// Approach B: preprocess script chain (with duplicate-target bug)
const targetAncestors = ancestorChain(target); // does NOT include target
const collectAncestors = [target]; // direct child has [target] as ancestors
const chainB = [...targetAncestors, target, ...collectAncestors, leaf];
const wB = compose(chainB.map((n) => n.getMatrix()));

// Approach C: corrected — no duplicate target
const chainC = [...targetAncestors, ...collectAncestors, leaf];
const wC = compose(chainC.map((n) => n.getMatrix()));
console.log('\nMatrix C (corrected):', Array.from(wC).map((v) => v.toFixed(4)).join(','));
const oC = vec3.create();
vec3.transformMat4(oC, vec3.fromValues(0, 0, 0), wC);
console.log('Origin in C:', Array.from(oC).map((v) => v.toFixed(3)));

console.log('\nMatrix A (correct):', Array.from(wA).map((v) => v.toFixed(4)).join(','));
console.log('Matrix B (preprocess script):', Array.from(wB).map((v) => v.toFixed(4)).join(','));

// Origin in each
const o = vec3.fromValues(0, 0, 0);
const oA = vec3.create();
const oB = vec3.create();
vec3.transformMat4(oA, o, wA);
vec3.transformMat4(oB, o, wB);
console.log('Origin in A:', Array.from(oA).map((v) => v.toFixed(3)));
console.log('Origin in B:', Array.from(oB).map((v) => v.toFixed(3)));

// Sample a vertex from leaf's mesh
const mesh = leaf.getMesh();
const prim = mesh.listPrimitives()[0];
const pos = prim.getAttribute('POSITION').getArray();
console.log(`\nFirst vert (local): ${pos[0].toFixed(4)}, ${pos[1].toFixed(4)}, ${pos[2].toFixed(4)}`);
const v = vec3.fromValues(pos[0], pos[1], pos[2]);
const vA = vec3.create();
vec3.transformMat4(vA, v, wA);
const vB = vec3.create();
vec3.transformMat4(vB, v, wB);
console.log(`First vert in A: ${vA[0].toFixed(3)}, ${vA[1].toFixed(3)}, ${vA[2].toFixed(3)}`);
console.log(`First vert in B: ${vB[0].toFixed(3)}, ${vB[1].toFixed(3)}, ${vB[2].toFixed(3)}`);
