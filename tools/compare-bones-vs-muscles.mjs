// Compare BP3D distal bone extents vs Z-Anatomy distal muscle extents
// IN ANATOMICA RENDER SPACE — i.e., after the per-system transforms that
// SkeletalSystem.tsx and MuscularSystem.tsx apply at runtime.
//
// BP3D bones (per public/models/bones/*.glb):
//   scale    = [-0.1, 0.1, 0.1]
//   rotation = [-π/2, 0, 0]
//   position = [0, -86.3, -10.5]
//   ⇒ Anatomica_X = -0.1·V_x
//     Anatomica_Y =  0.1·V_z − 86.3
//     Anatomica_Z = -0.1·V_y − 10.5
//
// Z-Anatomy muscles (hand.glb / foot.glb):
//   scale    = 100, no rotation
//   position = [0, -92.3, 0]
//   ⇒ Anatomica_X = 100·V_x
//     Anatomica_Y = 100·V_y − 92.3
//     Anatomica_Z = 100·V_z
//
// We want to know whether the muscle envelope sits OUTSIDE the bone envelope
// (hand/foot tip-direction) — that's what's making muscles "dangle".

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { readdirSync } from 'node:fs';

const dracoEnc = await draco3d.createEncoderModule();
const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': dracoEnc,
    'draco3d.decoder': dracoDec,
  });

function bp3dToAnat(v) {
  return [-0.1 * v[0], 0.1 * v[2] - 86.3, -0.1 * v[1] - 10.5];
}

function muscleToAnat(v) {
  return [100 * v[0], 100 * v[1] - 92.3, 100 * v[2]];
}

function emptyBox() {
  return {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
    n: 0,
  };
}
function expand(b, p) {
  for (let i = 0; i < 3; i++) {
    if (p[i] < b.min[i]) b.min[i] = p[i];
    if (p[i] > b.max[i]) b.max[i] = p[i];
  }
  b.n++;
}

async function bboxOfGlb(path, project, accept = () => true) {
  const doc = await io.read(path);
  const root = doc.getRoot();
  const box = emptyBox();
  for (const mesh of root.listMeshes()) {
    if (!accept(mesh)) continue;
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const arr = pos.getArray();
      for (let i = 0; i < arr.length; i += 3) {
        const proj = project([arr[i], arr[i + 1], arr[i + 2]]);
        expand(box, proj);
      }
    }
  }
  return box;
}

// Note: Each BP3D bone GLB is read-as-is. Their meshes are in BP3D mm.
// Per-bone GLBs use a wrapper node — but for our purposes we just need
// world-vertex coords; the loader already produces vertices in scene-local
// coords matching the BP3D mm frame (the wrapper transform is identity).
async function bboxOfBp3dBones(filenames) {
  const box = emptyBox();
  for (const fn of filenames) {
    try {
      const sub = await bboxOfGlb(
        resolve('public/models/bones', fn),
        bp3dToAnat,
      );
      if (sub.n) {
        for (let i = 0; i < 3; i++) {
          if (sub.min[i] < box.min[i]) box.min[i] = sub.min[i];
          if (sub.max[i] > box.max[i]) box.max[i] = sub.max[i];
        }
        box.n += sub.n;
      }
    } catch (e) {
      console.error('skip', fn, e.message);
    }
  }
  return box;
}

const allBones = readdirSync(resolve('public/models/bones'));
const handBones = allBones.filter(
  (n) =>
    /^bone_(metacarpal|prox_phalanx_[1-5]|mid_phalanx_[2-5]|dist_phalanx_[1-5])_/.test(
      n,
    ) && !n.includes('toe'),
);
const handBonesBoth = allBones.filter(
  (n) =>
    // Anything from carpals + metacarpals + phalanges (not toes)
    /^bone_(scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal|prox_phalanx_[1-5]|mid_phalanx_[2-5]|dist_phalanx_[1-5])_[lr]\.glb$/.test(
      n,
    ) && !n.includes('toe'),
);
const footBones = allBones.filter(
  (n) =>
    /^bone_(calcaneus|talus|navicular|cuboid|cuneiform|metatarsal|prox_phalanx_toe|mid_phalanx_toe|dist_phalanx_toe)_[lr]\.glb$/.test(
      n,
    ),
);

console.log(`hand bones (digits only): ${handBones.length}`);
console.log(`hand bones (carpal+meta+phalanx): ${handBonesBoth.length}`);
console.log(`foot bones (tarsal+meta+phalanx): ${footBones.length}\n`);

console.log('═══ BP3D HAND BONES (Anatomica space, cm) ═══');
const hb = await bboxOfBp3dBones(handBones);
console.log(
  `  digits-only verts=${hb.n}  X[${hb.min[0].toFixed(2)},${hb.max[0].toFixed(2)}]  Y[${hb.min[1].toFixed(2)},${hb.max[1].toFixed(2)}]  Z[${hb.min[2].toFixed(2)},${hb.max[2].toFixed(2)}]`,
);
const hbAll = await bboxOfBp3dBones(handBonesBoth);
console.log(
  `  +carpals    verts=${hbAll.n}  X[${hbAll.min[0].toFixed(2)},${hbAll.max[0].toFixed(2)}]  Y[${hbAll.min[1].toFixed(2)},${hbAll.max[1].toFixed(2)}]  Z[${hbAll.min[2].toFixed(2)},${hbAll.max[2].toFixed(2)}]`,
);

console.log('\n═══ BP3D FOOT BONES (Anatomica space, cm) ═══');
const fb = await bboxOfBp3dBones(footBones);
console.log(
  `  all         verts=${fb.n}  X[${fb.min[0].toFixed(2)},${fb.max[0].toFixed(2)}]  Y[${fb.min[1].toFixed(2)},${fb.max[1].toFixed(2)}]  Z[${fb.min[2].toFixed(2)},${fb.max[2].toFixed(2)}]`,
);

console.log('\n═══ Z-ANATOMY HAND MUSCLES (Anatomica space, cm) ═══');
const hm = await bboxOfGlb(resolve('public/models/regions/hand.glb'), muscleToAnat);
console.log(
  `  verts=${hm.n}  X[${hm.min[0].toFixed(2)},${hm.max[0].toFixed(2)}]  Y[${hm.min[1].toFixed(2)},${hm.max[1].toFixed(2)}]  Z[${hm.min[2].toFixed(2)},${hm.max[2].toFixed(2)}]`,
);

console.log('\n═══ Z-ANATOMY FOOT MUSCLES (Anatomica space, cm) ═══');
const fm = await bboxOfGlb(resolve('public/models/regions/foot.glb'), muscleToAnat);
console.log(
  `  verts=${fm.n}  X[${fm.min[0].toFixed(2)},${fm.max[0].toFixed(2)}]  Y[${fm.min[1].toFixed(2)},${fm.max[1].toFixed(2)}]  Z[${fm.min[2].toFixed(2)},${fm.max[2].toFixed(2)}]`,
);

// Summary in muscle-bone alignment terms
console.log('\n═══ ALIGNMENT DELTAS (muscle minus bone, cm) ═══');
function delta(label, m, b) {
  console.log(label);
  console.log(
    `  ΔminX=${(m.min[0] - b.min[0]).toFixed(2)}  ΔmaxX=${(m.max[0] - b.max[0]).toFixed(2)}`,
  );
  console.log(
    `  ΔminY=${(m.min[1] - b.min[1]).toFixed(2)}  ΔmaxY=${(m.max[1] - b.max[1]).toFixed(2)}`,
  );
  console.log(
    `  ΔminZ=${(m.min[2] - b.min[2]).toFixed(2)}  ΔmaxZ=${(m.max[2] - b.max[2]).toFixed(2)}`,
  );
  const cb = b.min.map((v, i) => (v + b.max[i]) / 2);
  const cm = m.min.map((v, i) => (v + m.max[i]) / 2);
  console.log(
    `  centre Δ=(${(cm[0] - cb[0]).toFixed(2)}, ${(cm[1] - cb[1]).toFixed(2)}, ${(cm[2] - cb[2]).toFixed(2)})`,
  );
  const sb = b.max.map((v, i) => v - b.min[i]);
  const sm = m.max.map((v, i) => v - m.min[i]);
  console.log(
    `  size bone=(${sb[0].toFixed(2)}, ${sb[1].toFixed(2)}, ${sb[2].toFixed(2)})  muscle=(${sm[0].toFixed(2)}, ${sm[1].toFixed(2)}, ${sm[2].toFixed(2)})`,
  );
  console.log(
    `  size ratio muscle/bone=(${(sm[0] / sb[0]).toFixed(2)}, ${(sm[1] / sb[1]).toFixed(2)}, ${(sm[2] / sb[2]).toFixed(2)})`,
  );
}
delta('HAND (vs digits+carpals):', hm, hbAll);
delta('FOOT:', fm, fb);
