// Compute per-mesh vertex centroids for the alimentary GLB and emit a small
// JSON map { slug: [x, y, z] } used by FoodBolusParticles.tsx to anchor the
// CatmullRom path the food bolus travels along the GI tract.
//
// Mirrors tools/compute-bloodflow-anchors.mjs (same vertex-mean trick — the
// preprocessed alimentary.glb already has every world transform baked into
// vertex positions, so a mesh's local-frame centroid is just the arithmetic
// mean of its POSITION accessor).
//
// EXTRA TRICK for the convoluted regions
// ───────────────────────────────────────
// The stomach, small intestine and large intestine are large, coiled meshes
// — a single centroid puts a lone point in the middle of the loops, and a
// CatmullRom curve threaded through stomach → small_intestine →
// large_intestine would skip the visible coils entirely (it would shortcut
// straight through the abdominal cavity). So for any mesh whose subgroup
// matches one of `MULTI_SLICE_TARGETS`, we ALSO emit N additional anchors
// computed as the centroids of N axis-aligned slabs of the mesh, slicing
// along the mesh's longest axis. These extra anchors get suffixed
// `_slice_0` ... `_slice_N-1` and the bolus path threads through them in
// order, giving the bolus a visibly winding journey through the bowel.
//
// Usage:  node tools/compute-bolus-anchors.mjs

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { writeFileSync, existsSync } from 'node:fs';

const DIR = resolve('public/models/digestive');
// All three regional GLBs — alimentary for the canal + salivary glands,
// hepatobiliary for the gallbladder (bile origin) and bile ducts,
// pancreas for the pancreas centroid (pancreatic juice origin).
const SOURCES = ['alimentary.glb', 'hepatobiliary.glb', 'pancreas.glb'];
const OUT = resolve(DIR, 'bolus-anchors.json');

// Which subgroup keywords trigger multi-slice anchor emission, and how many
// slices each gets. Tuned so the small bowel (longest, most convoluted) has
// the densest sampling.
const MULTI_SLICE_TARGETS = [
  { match: /stomach/i, slices: 5 },
  { match: /small[\s_-]?intestine|duoden|jejun|ileum/i, slices: 8 },
  { match: /large[\s_-]?intestine|colon|cecum|caecum/i, slices: 6 },
];

// ── slugifyName — byte-for-byte mirror of DigestiveSystem.tsx ─────────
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

// Walk parent chain looking for the "X - alimentary" subgroup tag — the
// dash-suffix word identifies the region (preserved here so we know which
// subgroup the leaf mesh belongs to, e.g. "Stomach" vs "Liver").
const DASH_RE = /^(.+?)\s*-\s*(alimentary|hepatobiliary|pancreas)\s*$/i;
function findSubgroupInfo(node) {
  let cur = node.getParentNode();
  while (cur) {
    const name = cur.getName() ?? '';
    const m = name.match(DASH_RE);
    if (m) return { subgroup: m[1].trim(), region: m[2].toLowerCase() };
    cur = cur.getParentNode();
  }
  return { subgroup: '', region: '' };
}

function matchSliceTarget(region, subgroupName, rawMeshName) {
  // Slicing is only meaningful for the canal segments (stomach + intestines),
  // which all live in the alimentary region. Hepatobiliary (gallbladder,
  // ducts) and pancreas should keep single centroids — slicing a duct
  // would just give us collinear points that don't add curve detail.
  if (region !== 'alimentary') return null;
  const probe = `${subgroupName} ${rawMeshName}`;
  for (const target of MULTI_SLICE_TARGETS) {
    if (target.match.test(probe)) return target;
  }
  return null;
}

// Compute N centroids by slicing the mesh's POSITION cloud along its longest
// axis into N equal-length slabs and taking the mean of vertices in each slab.
// Empty slabs (geometry has gaps along that axis) are skipped — they just
// reduce the effective count, which is fine for our CatmullRom usage.
function sliceCentroids(positions, slices) {
  // First pass: find bbox + longest axis.
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let a = 0; a < 3; a++) {
      const v = positions[i + a];
      if (v < min[a]) min[a] = v;
      if (v > max[a]) max[a] = v;
    }
  }
  const span = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  // Prefer Y (vertical) for biological "down the tract" feel when the mesh
  // is tall-ish, even if X or Z is marginally longer.
  let axis = 1;
  if (span[0] > span[1] * 1.15 && span[0] >= span[2]) axis = 0;
  else if (span[2] > span[1] * 1.15 && span[2] >= span[0]) axis = 2;

  const a0 = min[axis];
  const aSpan = span[axis] || 1e-9;

  const sumX = new Float64Array(slices);
  const sumY = new Float64Array(slices);
  const sumZ = new Float64Array(slices);
  const count = new Uint32Array(slices);

  for (let i = 0; i < positions.length; i += 3) {
    const v = positions[i + axis];
    let idx = Math.floor(((v - a0) / aSpan) * slices);
    if (idx >= slices) idx = slices - 1;
    if (idx < 0) idx = 0;
    sumX[idx] += positions[i];
    sumY[idx] += positions[i + 1];
    sumZ[idx] += positions[i + 2];
    count[idx]++;
  }

  const out = [];
  for (let s = 0; s < slices; s++) {
    if (count[s] === 0) continue;
    out.push([
      +(sumX[s] / count[s]).toFixed(5),
      +(sumY[s] / count[s]).toFixed(5),
      +(sumZ[s] / count[s]).toFixed(5),
    ]);
  }
  // Slices are ordered low→high along the axis. For Y (axis=1) that means
  // bottom→top; for the GI tract we want top→bottom (mouth is higher than
  // anus), so flip when slicing along Y. For X/Z we leave the natural order
  // and let the path file pick whichever end to start from.
  if (axis === 1) out.reverse();
  return { axis, centroids: out };
}

const dracoDec = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': dracoDec });

const anchors = {};
let totalSliced = 0;
let totalSimple = 0;
let transformWarnings = 0;

for (const file of SOURCES) {
  const path = resolve(DIR, file);
  if (!existsSync(path)) {
    console.error(`Missing ${path} — run preprocess-digestive.mjs first.`);
    process.exit(1);
  }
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

    // Concatenate all POSITION buffers — multi-prim meshes are rare in
    // Z-Anatomy after preprocessing but cheap to handle.
    const positions = [];
    let n = 0;
    let sx = 0, sy = 0, sz = 0;
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const count = pos.getCount();
      const v = [0, 0, 0];
      for (let i = 0; i < count; i++) {
        pos.getElement(i, v);
        positions.push(v[0], v[1], v[2]);
        sx += v[0]; sy += v[1]; sz += v[2];
        n++;
      }
    }
    if (n === 0) continue;

    const slug = slugifyName(rawName);

    // Single-centroid anchor — every mesh gets one of these. First write
    // wins so the runtime keeps a stable slug→point map.
    if (!(slug in anchors)) {
      anchors[slug] = [
        +(sx / n).toFixed(5),
        +(sy / n).toFixed(5),
        +(sz / n).toFixed(5),
      ];
      totalSimple++;
    }

    // Multi-slice anchors for the convoluted regions.
    const { subgroup: subgroupName, region } = findSubgroupInfo(node);
    const target = matchSliceTarget(region, subgroupName, rawName);
    if (target) {
      const { axis, centroids } = sliceCentroids(positions, target.slices);
      centroids.forEach((c, i) => {
        const sliceSlug = `${slug}_slice_${i}`;
        if (!(sliceSlug in anchors)) {
          anchors[sliceSlug] = c;
          totalSliced++;
        }
      });
      console.log(
        `  sliced ${slug} (axis=${'xyz'[axis]}) → ${centroids.length} anchors`,
      );
    }
  }
}

if (transformWarnings > 0) {
  console.warn(
    `\n  WARNING: ${transformWarnings} nodes had non-identity matrices — ` +
      `raw-vertex-mean centroids may be wrong. Inspect before trusting.`,
  );
}

const out = {
  source: 'public/models/digestive/{alimentary,hepatobiliary,pancreas}.glb',
  frame:
    'metres, Y-up (GLB local) — render inside AT_SCALE/AT_ROTATION/AT_POSITION',
  generated: new Date().toISOString(),
  count: Object.keys(anchors).length,
  anchors,
};
writeFileSync(OUT, JSON.stringify(out, null, 0));
console.log(
  `\nWrote ${out.count} anchors (${totalSimple} simple, ${totalSliced} sliced) → ${OUT}`,
);
