// Verify the Z-Anatomy carpals (hand-bones.glb) connect physically with
// the BP3D radius/ulna at the wrist. We compare the proximal extent of
// the carpals (highest Y of hand-bones.glb) to the distal extent of BP3D
// radius and ulna in Anatomica space.

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4, vec3 } from 'gl-matrix';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';

const dec = await draco3d.createDecoderModule();
const enc = await draco3d.createEncoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': dec, 'draco3d.encoder': enc });

async function bbox(path) {
  const doc = await io.read(path);
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  function chain(node) {
    const out = [];
    let cur = node.getParentNode();
    while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
    return out;
  }
  function world(node) {
    const m = mat4.create();
    for (const a of chain(node)) mat4.multiply(m, m, a.getMatrix());
    mat4.multiply(m, m, node.getMatrix());
    return m;
  }
  function walk(node) {
    if (node.getMesh()) {
      const m = world(node);
      const v = vec3.create();
      for (const prim of node.getMesh().listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const arr = pos.getArray();
        for (let i = 0; i < arr.length; i += 3) {
          vec3.set(v, arr[i], arr[i + 1], arr[i + 2]);
          vec3.transformMat4(v, v, m);
          for (let j = 0; j < 3; j++) {
            if (v[j] < min[j]) min[j] = v[j];
            if (v[j] > max[j]) max[j] = v[j];
          }
        }
      }
    }
    for (const c of node.listChildren()) walk(c);
  }
  for (const top of scene.listChildren()) walk(top);
  return { min, max };
}

function applyAT(b) {
  const a1 = [100 * b.min[0], 100 * b.min[1] - 92.3, 100 * b.min[2]];
  const a2 = [100 * b.max[0], 100 * b.max[1] - 92.3, 100 * b.max[2]];
  return {
    min: [Math.min(a1[0], a2[0]), Math.min(a1[1], a2[1]), Math.min(a1[2], a2[2])],
    max: [Math.max(a1[0], a2[0]), Math.max(a1[1], a2[1]), Math.max(a1[2], a2[2])],
  };
}

function applyBP3D(b) {
  // BP3D V is mm; render = (-V_x/10, V_z/10 - 86.3, -V_y/10 - 10.5)
  const corners = [];
  for (const x of [b.min[0], b.max[0]])
    for (const y of [b.min[1], b.max[1]])
      for (const z of [b.min[2], b.max[2]])
        corners.push([-x / 10, z / 10 - 86.3, -y / 10 - 10.5]);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const c of corners)
    for (let j = 0; j < 3; j++) {
      if (c[j] < min[j]) min[j] = c[j];
      if (c[j] > max[j]) max[j] = c[j];
    }
  return { min, max };
}

async function bp3dBoneBbox(file) {
  const doc = await io.read(resolve(file));
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  function chain(node) {
    const out = [];
    let cur = node.getParentNode();
    while (cur) { out.unshift(cur); cur = cur.getParentNode(); }
    return out;
  }
  function world(node) {
    const m = mat4.create();
    for (const a of chain(node)) mat4.multiply(m, m, a.getMatrix());
    mat4.multiply(m, m, node.getMatrix());
    return m;
  }
  function walk(node) {
    if (node.getMesh()) {
      const m = world(node);
      const v = vec3.create();
      for (const prim of node.getMesh().listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const arr = pos.getArray();
        for (let i = 0; i < arr.length; i += 3) {
          vec3.set(v, arr[i], arr[i + 1], arr[i + 2]);
          vec3.transformMat4(v, v, m);
          for (let j = 0; j < 3; j++) {
            if (v[j] < min[j]) min[j] = v[j];
            if (v[j] > max[j]) max[j] = v[j];
          }
        }
      }
    }
    for (const c of node.listChildren()) walk(c);
  }
  for (const top of scene.listChildren()) walk(top);
  return { min, max };
}

const fmt = (b) =>
  `X[${b.min[0].toFixed(2)},${b.max[0].toFixed(2)}] Y[${b.min[1].toFixed(2)},${b.max[1].toFixed(2)}] Z[${b.min[2].toFixed(2)},${b.max[2].toFixed(2)}]`;

// Z-Anatomy distal bones (already in m, render via AT_SCALE/AT_POSITION)
const handBones = applyAT(await bbox(resolve('public/models/regions/hand-bones.glb')));
const footBones = applyAT(await bbox(resolve('public/models/regions/foot-bones.glb')));
console.log('Hand bones (Z-Anatomy):', fmt(handBones));
console.log('Foot bones (Z-Anatomy):', fmt(footBones));

// BP3D adjacent bones — they're in mm in the GLB; the BP3D transform maps
// mm Z-up → cm Y-up.
const radiusR = applyBP3D(await bp3dBoneBbox('public/models/bones/bone_radius_r.glb'));
const ulnaR = applyBP3D(await bp3dBoneBbox('public/models/bones/bone_ulna_r.glb'));
console.log('Radius R (BP3D):       ', fmt(radiusR));
console.log('Ulna R (BP3D):         ', fmt(ulnaR));

const tibiaR = applyBP3D(await bp3dBoneBbox('public/models/bones/bone_tibia_r.glb'));
const fibulaR = applyBP3D(await bp3dBoneBbox('public/models/bones/bone_fibula_r.glb'));
console.log('Tibia R (BP3D):        ', fmt(tibiaR));
console.log('Fibula R (BP3D):       ', fmt(fibulaR));

console.log('');
console.log('WRIST GAP (vertical, Y axis):');
console.log(`  Z-Anatomy carpal top   Y = ${handBones.max[1].toFixed(2)}`);
console.log(`  BP3D radius bottom     Y = ${radiusR.min[1].toFixed(2)}`);
console.log(`  Δ = ${(radiusR.min[1] - handBones.max[1]).toFixed(2)} cm  (positive = gap, negative = overlap)`);

console.log('\nANKLE GAP:');
console.log(`  Z-Anatomy talus top    Y = ${footBones.max[1].toFixed(2)}`);
console.log(`  BP3D tibia bottom      Y = ${tibiaR.min[1].toFixed(2)}`);
console.log(`  Δ = ${(tibiaR.min[1] - footBones.max[1]).toFixed(2)} cm`);
