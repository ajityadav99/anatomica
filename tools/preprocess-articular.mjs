// ─── ANATOMICA — Articular preprocessor (Phase 13) ───────────────────
//
// Input:  tools/.cache/open3dmodel/{upper-limb, lower-limb}/*.glb
//         (downloaded from https://caskanatomy.info/open3dmodelfiles/
//          — CC BY-SA 4.0, Open3Dmodel project by AnatomyTOOL/LUMC)
//
// Output: public/models/articular/{upper, lower}.glb
//
// Filters the source limb GLBs to ARTICULAR structures only — joint
// capsules, articular cartilages, named ligaments, bursae, synovial
// sheaths/membranes, labra, menisci, retinacula. EXCLUDES tendons,
// aponeuroses and investing fascia (those belong to the muscular and
// fascia systems respectively).
//
// Each output GLB retains Draco compression (same loader path as other
// Anatomica regional GLBs). Coordinate frame is identical to Z-Anatomy
// (meters, Y-up, sacrum at Y≈0.92 m), so the existing AT_SCALE /
// AT_POSITION transform applies unchanged.
//
// SCOPE: We partition only by source-half (upper vs lower) rather than
// finer regional buckets — keeps the preprocessor under the sandbox
// time budget. Region-within-half (shoulder vs elbow vs wrist vs hand)
// is handled at runtime by the ArticularSystem classifier reading mesh
// names; this preserves all anatomical structure without the heavy
// prune+dedup roundtrip per partition.
//
// Run with one source at a time so each invocation fits the budget:
//   node tools/preprocess-articular.mjs upper
//   node tools/preprocess-articular.mjs lower

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';

const CACHE = 'tools/.cache/open3dmodel';
const OUT   = 'public/models/articular';

const SOURCES = {
  upper: { url: `${CACHE}/upper-limb/upper-limb.glb`, label: 'upper' },
  lower: { url: `${CACHE}/lower-limb/lower-limb.glb`, label: 'lower' },
};

// ─── Articular kind filter ──────────────────────────────────────────

const ARTICULAR_PATTERNS = [
  /capsule/i,
  /\bcartilage\b/i,
  /labrum/i,
  /meniscus/i,
  /\bdisc\b/i,
  /bursa/i,
  /synovi(al|um)/i,
  /retinaculum/i,
  /ligament/i,
];

function isArticular(name) {
  if (!ARTICULAR_PATTERNS.some((re) => re.test(name))) return false;
  // Pure tendons / aponeuroses / fasciae belong to other systems.
  if (/aponeurosis/i.test(name)) return false;
  if (/\bfascia\b/i.test(name)) return false;
  return true;
}

// ─── Main ─────────────────────────────────────────────────────────────

async function main() {
  const which = process.argv[2];
  if (!which || !SOURCES[which]) {
    console.error('usage: node tools/preprocess-articular.mjs <upper|lower>');
    process.exit(1);
  }
  const src = SOURCES[which];

  await mkdir(OUT, { recursive: true });

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  console.log(`[articular:${which}] reading ${src.url}…`);
  const doc = await io.read(src.url);
  const root = doc.getRoot();
  const allNodes = root.listNodes();
  console.log(`[articular:${which}]   ${allNodes.filter((n)=>n.getMesh()).length} mesh-nodes total`);

  // Strategy: detach the *mesh* on every node we don't want. The mesh
  // primitives + materials become orphans but glTF write still works,
  // producing a smaller file (only the kept mesh attributes are stored).
  // No prune() call — that's the expensive step we're skipping.
  let keptCount = 0;
  for (const n of allNodes) {
    const mesh = n.getMesh();
    if (!mesh) continue;
    if (!isArticular(n.getName())) {
      n.setMesh(null);
    } else {
      keptCount++;
    }
  }
  console.log(`[articular:${which}]   articular kept: ${keptCount}`);

  // Apply Draco compression on the way out.
  doc.createExtension(KHRDracoMeshCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
      encodeSpeed: 5,
      decodeSpeed: 5,
    });

  const outPath = path.join(OUT, `${which}.glb`);
  await io.write(outPath, doc);
  console.log(`[articular:${which}] wrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
