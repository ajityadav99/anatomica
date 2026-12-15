// ─── ANATOMICA — Female Reproductive preprocessor (Phase 14b) ─────────
//
// Input:  tools/.cache/maastricht/femalepelvis.babylon
//         (Maastricht 3D Female Pelvis — CC BY-NC-SA 4.0 — built from
//          Visible Human histological sections by Hikspoors / Lamers /
//          Wu / Mommen at MUMC+. NonCommercial license: Anatomica
//          must stay free / non-commercial as long as this asset is in
//          the project. https://doi.org/10.1002/ca.23508)
//
// Output: public/models/reproductive/female-{uterine,tubes_ovaries,vaginal}.glb
//
// Filters the source to FEMALE REPRODUCTIVE structures only, partitions
// them into three regional GLBs matching the existing male partition
// layout (gonads.glb / ducts.glb / external.glb), aligns them into the
// Z-Anatomy frame the rest of Anatomica uses, and Draco-compresses on
// the way out.
//
// COORDINATE TRANSFORM (Maastricht → Z-Anatomy):
//   • Maastricht units appear to be decimeters with Y up, X = patient-left,
//     Z increasing posteriorly. Z-Anatomy is meters, Y up, X = patient-
//     left, Z increasing anteriorly. So the transform is:
//       newX = 0.1 * (X - 2.08)
//       newY = 0.1 *  Y  + 0.769     (sacrum target at Y ≈ 0.92 m)
//       newZ = -0.1 * (Z - 1.24)
//   • Constants 2.08 / 1.51 / 1.24 are the centre of Maastricht's pelvic
//     bone bounding box (mean of Pelvic bone L/R). After this transform
//     the pelvic centre sits at (0, 0.92, 0) in meters — matching
//     Z-Anatomy's sacrum-anchored convention.
//
// Z is negated, so normals' Z must be negated too (handedness flip).
// The index order is kept as is: Babylon is left-handed and winds front
// faces clockwise around the outward normal, and negating Z turns that
// into glTF's counter-clockwise. (Every source mesh winds clockwise
// against its own normals; reversing the triplets here as well made all
// female parts render inside-out.)
//
// Run with: node tools/preprocess-female-reproductive.mjs

import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

const SRC = 'tools/.cache/maastricht/femalepelvis.babylon';
const OUT_DIR = 'public/models/reproductive';

// ─── Maastricht → Z-Anatomy transform constants ───────────────────────

const MX0 = 2.08;     // X-centre of Maastricht pelvic bones (decimeters)
const MZ0 = 1.24;     // Z-centre (decimeters)
const Y_SHIFT = 0.769;// shift Y so Maastricht pelvis sits at Z-Anatomy sacrum (≈ 0.92 m)
const UNIT_TO_M = 0.1;// decimeter → meter

function transformVec3(x, y, z) {
  return [
    UNIT_TO_M * (x - MX0),
    UNIT_TO_M *  y + Y_SHIFT,
   -UNIT_TO_M * (z - MZ0),
  ];
}

function transformNormal(nx, ny, nz) {
  // Same as positions but no translation, and we negate Z because the
  // handedness flipped. Re-normalise to be safe — Babylon normals
  // sometimes have small floating-point drift.
  let x = nx, y = ny, z = -nz;
  const m = Math.hypot(x, y, z) || 1;
  return [x / m, y / m, z / m];
}

// ─── Mesh → partition map ─────────────────────────────────────────────
//
// Slugs MUST match the entries in reproductiveMetadata.ts and the
// existing FemaleReproductiveSystem component (so the InfoPanel keeps
// resolving). Where Maastricht uses a single "Uterine wall" mesh that
// covers uterus + cervix, we slug it as `uterus`; cervix gets a
// separate slug only when there's a distinct mesh (Maastricht doesn't
// give one, but the slug stays in the catalogue for future swaps).

const SLUG_BY_NAME = {
  'Uterine wall':                  { slug: 'uterus',           partition: 'uterine' },
  'Round ligament of uterus left': { slug: 'ovarian_ligament_l', partition: 'uterine' },
  'Round ligament of uterus right':{ slug: 'ovarian_ligament_r', partition: 'uterine' },

  'Uterine tube left':             { slug: 'fallopian_tube_l', partition: 'tubes_ovaries' },
  'Uterine tube right':            { slug: 'fallopian_tube_r', partition: 'tubes_ovaries' },
  'Ovary left':                    { slug: 'ovary_l',          partition: 'tubes_ovaries' },
  'Ovary right':                   { slug: 'ovary_r',          partition: 'tubes_ovaries' },

  'Vaginal wall':                  { slug: 'vagina',           partition: 'vaginal' },
  'Cavernous body of clitoris':    { slug: 'clitoris',         partition: 'vaginal' },
  'Bartholins gland left':         { slug: 'bartholin_l',      partition: 'vaginal' },
  'Bartholins gland right':        { slug: 'bartholin_r',      partition: 'vaginal' },
  'Vestibular bulb':               { slug: 'vestibular_bulb',  partition: 'vaginal' },
};

// ─── Babylon mesh → gltf-transform Mesh ───────────────────────────────

function babylonToGltfMesh(doc, babMesh, displayName) {
  const positions = babMesh.positions;
  const normals = babMesh.normals;
  const indices = babMesh.indices;
  if (!positions || !indices) return null;

  const vertCount = positions.length / 3;

  // Apply transforms to positions + normals.
  const pos = new Float32Array(positions.length);
  for (let i = 0; i < vertCount; i++) {
    const [x, y, z] = transformVec3(
      positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
    );
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  }

  let nrm;
  if (normals && normals.length === positions.length) {
    nrm = new Float32Array(normals.length);
    for (let i = 0; i < vertCount; i++) {
      const [x, y, z] = transformNormal(
        normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2],
      );
      nrm[i * 3] = x; nrm[i * 3 + 1] = y; nrm[i * 3 + 2] = z;
    }
  }

  // Keep the source index order: the Z negation above already turns
  // Babylon's clockwise front faces into glTF's counter-clockwise ones
  // (see the header note), so the faces point outward as they are.
  const idx = Uint32Array.from(indices);

  const posAcc = doc.createAccessor().setType('VEC3').setArray(pos);
  const idxAcc = doc.createAccessor().setType('SCALAR').setArray(idx);
  const prim = doc.createPrimitive().setIndices(idxAcc).setAttribute('POSITION', posAcc);
  if (nrm) {
    const nrmAcc = doc.createAccessor().setType('VEC3').setArray(nrm);
    prim.setAttribute('NORMAL', nrmAcc);
  }

  const mesh = doc.createMesh(displayName).addPrimitive(prim);
  const node = doc.createNode(displayName).setMesh(mesh);
  return node;
}

// ─── Main ─────────────────────────────────────────────────────────────

async function main() {
  console.log('[female-repro] reading', SRC);
  const raw = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  const meshes = raw.meshes || [];

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  // Build one document per partition.
  const byPartition = new Map(); // partition → { doc, scene, count }

  for (const m of meshes) {
    const meta = SLUG_BY_NAME[m.name];
    if (!meta) continue;

    let entry = byPartition.get(meta.partition);
    if (!entry) {
      const doc = new Document();
      doc.createBuffer();
      const scene = doc.createScene(`female-${meta.partition}`);
      doc.getRoot().setDefaultScene(scene);
      entry = { doc, scene, count: 0 };
      byPartition.set(meta.partition, entry);
    }

    // Use the slug as the GLB node name — the renderer's slugifyName
    // will hash it back to the same slug, matching metadata entries.
    const node = babylonToGltfMesh(entry.doc, m, meta.slug);
    if (!node) {
      console.warn('[female-repro]   skip (no geom):', m.name);
      continue;
    }
    entry.scene.addChild(node);
    entry.count++;
    console.log('[female-repro]   add', meta.partition.padEnd(14), meta.slug);
  }

  // Write each partition with Draco compression.
  for (const [partition, { doc, count }] of byPartition.entries()) {
    doc.createExtension(KHRDracoMeshCompression)
      .setRequired(true)
      .setEncoderOptions({
        method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
        encodeSpeed: 5,
        decodeSpeed: 5,
      });
    const out = `${OUT_DIR}/female-${partition}.glb`;
    await io.write(out, doc);
    console.log(`[female-repro] wrote ${out} — ${count} meshes`);
  }

  console.log('[female-repro] done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
