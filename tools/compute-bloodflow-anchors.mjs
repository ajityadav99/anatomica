// Compute per-mesh vertex centroids for the cardiovascular GLBs and emit a
// small JSON map { slug: [x, y, z] } used by BloodFlowParticles.tsx to anchor
// CatmullRom flow paths to real vessel geometry.
//
// Why this is safe to do as a simple vertex mean:
//   The preprocessed circulatory GLBs (heart/arteries/veins.glb) have a FLAT
//   node hierarchy with NO local transforms — preprocess-cardiovascular.mjs
//   bakes every world transform into the vertex positions. So a mesh's
//   centroid in the GLB's local (metres, Y-up) frame is just the arithmetic
//   mean of its POSITION accessor. That frame is exactly what the runtime
//   <primitive> renders inside the AT_SCALE / AT_ROTATION / AT_POSITION group,
//   so a curve built from these centroids and rendered inside the same group
//   lands precisely on the vessels.
//
// As a defensive check we still walk the parent chain and warn if any node
// carries a non-identity matrix (which would invalidate the raw-mean shortcut).
//
// Usage:  node tools/compute-bloodflow-anchors.mjs

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { writeFileSync, existsSync } from 'node:fs';

const DIR = resolve('public/models/circulatory');
const SOURCES = ['heart.glb', 'arteries.glb', 'veins.glb'];
const OUT = resolve(DIR, 'bloodflow-anchors.json');

// ── slugifyName — byte-for-byte mirror of CirculatorySystem.tsx ───────
function sideFromName(n) {
  if (/\.r\s*$/.test(n)) return 'right';
  if (/\.l\s*$/.test(n)) return 'left';
  return 'center';
}
function slugifyName(raw) {
  const side = sideFromName(raw);
  const base = raw.replace(/\.(r|l)\s*$/, '').trim();
  const slug = base
    .toLowerCase()
    .replace(/​/g, '')
    .replace(/[()']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return side === 'left' ? `${slug}_l` : side === 'right' ? `${slug}_r` : slug;
}

function isIdentity(m) {
  if (!m) return true;
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (let i = 0; i < 16; i++) if (Math.abs(m[i] - I[i]) > 1e-6) return false;
  return true;
}

const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': dracoDec });

const anchors = {};
const perRegion = {};
let transformWarnings = 0;

for (const file of SOURCES) {
  const path = resolve(DIR, file);
  if (!existsSync(path)) {
    console.error(`Missing ${path} — run preprocess-cardiovascular.mjs first.`);
    process.exit(1);
  }
  const region = file.replace('.glb', '');
  perRegion[region] = 0;
  const doc = await io.read(path);
  const root = doc.getRoot();

  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const rawName = node.getName();
    if (!rawName) continue;

    // Defensive identity check up the parent chain.
    let cur = node;
    while (cur) {
      if (!isIdentity(cur.getMatrix())) transformWarnings++;
      cur = cur.getParentNode();
    }

    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const count = pos.getCount();
      const v = [0, 0, 0];
      for (let i = 0; i < count; i++) {
        pos.getElement(i, v);
        sx += v[0]; sy += v[1]; sz += v[2]; n++;
      }
    }
    if (n === 0) continue;

    const slug = slugifyName(rawName);
    const centroid = [
      +(sx / n).toFixed(5),
      +(sy / n).toFixed(5),
      +(sz / n).toFixed(5),
    ];
    // First write wins (matches runtime vesselMeshes Map behaviour).
    if (!(slug in anchors)) {
      anchors[slug] = centroid;
      perRegion[region]++;
    }
  }
  console.log(`  ${file}: ${perRegion[region]} anchors`);
}

if (transformWarnings > 0) {
  console.warn(
    `\n  WARNING: ${transformWarnings} nodes had non-identity matrices — ` +
      `raw-vertex-mean centroids may be wrong. Inspect before trusting.`,
  );
}

const out = {
  source: 'public/models/circulatory/{heart,arteries,veins}.glb',
  frame: 'metres, Y-up (GLB local) — render inside AT_SCALE/AT_ROTATION/AT_POSITION',
  generated: new Date().toISOString(),
  count: Object.keys(anchors).length,
  anchors,
};
writeFileSync(OUT, JSON.stringify(out, null, 0));
console.log(`\nWrote ${out.count} anchors → ${OUT}`);
