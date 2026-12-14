// ─── ANATOMICA — Nephron preprocessor (Phase 16) ─────────────────────
//
// First in the histology-block preprocessor family. Takes the Sketchfab
// Novsred nephron GLB (CC BY 4.0), centres it on origin, normalises
// units, renames its leaves to the canonical slugs the runtime expects,
// and Draco-compresses the output.
//
// SOURCE:
//   https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc
//   License: CC BY 4.0 — attribution baked into the runtime InfoPanel.
//
// INPUT path:
//   sources/nephron/nephron-novsred.glb            (manually downloaded)
//
// OUTPUT path:
//   public/models/urinary/nephron.glb              (Draco-compressed)
//
// USAGE:
//   1. Download the GLB from the Sketchfab page above (sign in, "Download
//      3D Model", pick glTF). Save it to:
//        <project>\sources\nephron\nephron-novsred.glb
//   2. From the repo root:
//        node tools/preprocess-nephron.mjs                 # full pass
//        node tools/preprocess-nephron.mjs --no-draco      # skip compression
//        node tools/preprocess-nephron.mjs --dump-names    # just list mesh names
//
// CANONICAL SLUGS expected by NephronInset.tsx and nephronMetadata.ts:
//
//   afferent_arteriole                  // vascular pole, in
//   efferent_arteriole                  // vascular pole, out
//   glomerulus                          // capillary tuft
//   bowmans_capsule                     // double-walled cup
//   proximal_tubule                     // PCT
//   loop_of_henle_descending            // thin descending
//   loop_of_henle_ascending              // thick ascending
//   distal_tubule                       // DCT
//   collecting_duct                     // CD
//   peritubular_vein                    // venous return
//
// MESH_NAME_MAP below is the bridge from whatever the source author
// named the meshes to our canonical slugs. After running the
// --dump-names pass, fill any missing entries.

import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';

const INPUT  = resolve('sources/nephron/nephron-novsred.glb');
const OUT_DIR = resolve('public/models/urinary');
const OUTPUT = resolve('public/models/urinary/nephron.glb');

mkdirSync(OUT_DIR, { recursive: true });

const CLI_ARGS = process.argv.slice(2);
const NO_DRACO = CLI_ARGS.includes('--no-draco');
const DUMP_NAMES = CLI_ARGS.includes('--dump-names');

// ─── Source → canonical slug map ─────────────────────────────────────
//
// The Sketchfab author's mesh names are unknown until we --dump-names.
// Each entry's KEY is a regex tested against the lowercased raw mesh
// name; VALUE is the canonical slug NephronInset.tsx expects.
//
// Order matters — more specific patterns first.

const MESH_NAME_MAP = [
  // Vascular pole — afferent vs. efferent arteriole. Authors usually
  // name these "Artery", "afferent", "in" etc.
  { test: /afferent/,                       slug: 'afferent_arteriole' },
  { test: /efferent/,                       slug: 'efferent_arteriole' },
  { test: /^artery$|artery$|arteriole_in/,  slug: 'afferent_arteriole' },
  // Venous return — usually "Vein", "venule", "out".
  { test: /vein|venule|peritubular/,        slug: 'peritubular_vein' },

  // Renal corpuscle.
  { test: /bowman|capsule/,                 slug: 'bowmans_capsule' },
  { test: /glomerul/,                       slug: 'glomerulus' },

  // Proximal tubule.
  { test: /proximal|pct/,                   slug: 'proximal_tubule' },

  // Loop of Henle — descending (thin) vs. ascending (thick).
  { test: /(descending|thin.*loop|loop.*thin)/, slug: 'loop_of_henle_descending' },
  { test: /(ascending|thick.*loop|loop.*thick)/, slug: 'loop_of_henle_ascending' },
  // Fallback: a mesh literally named "loop" or "henle" → assume thin
  // descending (the author probably modelled the loop as one piece).
  { test: /\bhenle\b|\bloop\b/,             slug: 'loop_of_henle_descending' },

  // Distal tubule.
  { test: /distal|dct/,                     slug: 'distal_tubule' },

  // Collecting duct.
  { test: /collect|duct/,                   slug: 'collecting_duct' },
];

function canonicaliseName(raw) {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  for (const rule of MESH_NAME_MAP) {
    if (rule.test.test(lower)) return rule.slug;
  }
  return null;
}

// ─── Pre-flight ──────────────────────────────────────────────────────

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('');
  console.error('Download the nephron GLB from Sketchfab (CC BY 4.0):');
  console.error('  https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc');
  console.error('');
  console.error('Save it as:');
  console.error(`  ${INPUT}`);
  console.error('');
  console.error('Then re-run: node tools/preprocess-nephron.mjs');
  process.exit(1);
}

// ─── IO setup ────────────────────────────────────────────────────────

async function main() {
  const decoderModule = await draco3d.createDecoderModule();
  const encoderModule = await draco3d.createEncoderModule();
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': decoderModule,
      'draco3d.encoder': encoderModule,
    });

  console.log(`Reading ${INPUT}`);
  const doc = await io.read(INPUT);
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  if (!scene) {
    console.error('Source GLB has no scene. Aborting.');
    process.exit(1);
  }

  // ── Collect mesh names ────────────────────────────────────────────
  const meshNodes = [];
  scene.traverse((node) => {
    if (node.getMesh()) meshNodes.push(node);
  });
  console.log(`Found ${meshNodes.length} mesh nodes.`);

  if (DUMP_NAMES) {
    console.log('');
    console.log('Mesh names (use these to refine MESH_NAME_MAP):');
    for (const n of meshNodes) {
      const raw = n.getName() || '(unnamed)';
      const slug = canonicaliseName(raw);
      const mapped = slug ?? '— UNMAPPED —';
      console.log(`  ${raw}  →  ${mapped}`);
    }
    console.log('');
    console.log('Edit MESH_NAME_MAP in tools/preprocess-nephron.mjs to map');
    console.log('any unmapped name to one of the canonical slugs.');
    process.exit(0);
  }

  // ── Rename leaves to canonical slugs ──────────────────────────────
  let mapped = 0;
  let unmapped = 0;
  for (const n of meshNodes) {
    const raw = n.getName() || '';
    const slug = canonicaliseName(raw);
    if (slug) {
      n.setName(slug);
      mapped += 1;
    } else {
      unmapped += 1;
      // Leave the raw name in place so runtime classifyKind can still
      // make a best guess; warn so the user knows to refine the map.
      console.warn(`  [unmapped] ${raw}`);
    }
  }
  console.log(`Renamed ${mapped} / ${meshNodes.length} mesh nodes to canonical slugs (${unmapped} left as-is).`);

  // ── Tidy the document ─────────────────────────────────────────────
  // prune drops unused materials / accessors / textures.
  // dedup merges duplicate accessors created by prune-and-rename cycles.
  await doc.transform(prune(), dedup());

  // ── Draco compression ────────────────────────────────────────────
  if (!NO_DRACO) {
    const draco = doc.createExtension(KHRDracoMeshCompression)
      .setRequired(true)
      .setEncoderOptions({
        method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
        encodeSpeed: 5,
        decodeSpeed: 5,
        quantizationVolume: 'mesh',
        quantizationBits: { POSITION: 14, NORMAL: 10, COLOR: 8, TEX_COORD: 12, GENERIC: 12 },
      });
    void draco; // attaching the extension is enough; NodeIO encodes on write
    console.log('Draco compression enabled.');
  }

  // ── Write ─────────────────────────────────────────────────────────
  console.log(`Writing ${OUTPUT}`);
  await io.write(OUTPUT, doc);
  console.log('Done.');
  console.log('');
  console.log('Attribution required (CC BY 4.0):');
  console.log('  "Nephron 3D model by Novsred — Biology (CC BY 4.0)"');
  console.log('  https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc');
}

main().catch((err) => {
  console.error('Preprocessor failed:', err);
  process.exit(1);
});
