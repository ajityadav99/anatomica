// ─── ANATOMICA — Neuron overlay preprocessor (Phase 16) ──────────────
//
// OPTIONAL overlay only. NeuronSynapseInset.tsx builds the actual
// clickable neuron + synapse procedurally; this preprocessor takes the
// Versal CC BY model and emits a low-opacity aesthetic shell that the
// runtime drapes over the procedural geometry for visual fidelity.
//
// The overlay is non-interactive — it's masked from raycasting at
// runtime so clicks always land on the procedural parts.
//
// SOURCE:
//   https://sketchfab.com/3d-models/neuron-d40557a1e4154267b78117433bc51296
//   License: CC BY 4.0 — credit "Versal" in the InfoPanel attribution
//   (already wired in neuronMetadata.NEURON_ATTRIBUTION).
//
// INPUT:
//   sources/neuron/neuron-versal.glb     (downloaded manually)
// OUTPUT:
//   public/models/nervous/neuron.glb     (Draco-compressed)
//
// USAGE:
//   node tools/preprocess-neuron.mjs                  # full pass
//   node tools/preprocess-neuron.mjs --no-draco       # skip compression
//   node tools/preprocess-neuron.mjs --dump-names     # just inspect names

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { resolve } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';

const INPUT  = resolve('sources/neuron/neuron-versal.glb');
const OUT_DIR = resolve('public/models/nervous');
const OUTPUT = resolve('public/models/nervous/neuron.glb');

mkdirSync(OUT_DIR, { recursive: true });

const CLI_ARGS = process.argv.slice(2);
const NO_DRACO = CLI_ARGS.includes('--no-draco');
const DUMP_NAMES = CLI_ARGS.includes('--dump-names');

if (!existsSync(INPUT)) {
  console.error(`Missing source: ${INPUT}`);
  console.error('');
  console.error('Download the Versal neuron GLB from Sketchfab (CC BY 4.0):');
  console.error('  https://sketchfab.com/3d-models/neuron-d40557a1e4154267b78117433bc51296');
  console.error('');
  console.error('Save it as:');
  console.error(`  ${INPUT}`);
  console.error('');
  console.error('Then re-run: node tools/preprocess-neuron.mjs');
  console.error('');
  console.error('NOTE: This overlay is OPTIONAL. NeuronSynapseInset works');
  console.error('      without the GLB — the procedural geometry covers all');
  console.error('      click targets. The overlay only adds visual fidelity.');
  process.exit(1);
}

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

  const meshNodes = [];
  scene.traverse((node) => {
    if (node.getMesh()) meshNodes.push(node);
  });
  console.log(`Found ${meshNodes.length} mesh nodes.`);

  if (DUMP_NAMES) {
    console.log('');
    console.log('Mesh names (overlay is non-interactive — names are informational only):');
    for (const n of meshNodes) console.log(`  ${n.getName() || '(unnamed)'}`);
    process.exit(0);
  }

  // Drop materials with textures we don't need — overlay is re-skinned at
  // runtime to a uniform translucent material. Saves bytes.
  for (const mat of root.listMaterials()) {
    mat.setBaseColorTexture(null);
    mat.setNormalTexture(null);
    mat.setEmissiveTexture(null);
    mat.setMetallicRoughnessTexture(null);
    mat.setOcclusionTexture(null);
  }

  await doc.transform(prune(), dedup());

  if (!NO_DRACO) {
    doc.createExtension(KHRDracoMeshCompression)
      .setRequired(true)
      .setEncoderOptions({
        method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
        encodeSpeed: 5,
        decodeSpeed: 5,
        quantizationVolume: 'mesh',
        quantizationBits: { POSITION: 14, NORMAL: 10, COLOR: 8, TEX_COORD: 12, GENERIC: 12 },
      });
    console.log('Draco compression enabled.');
  }

  console.log(`Writing ${OUTPUT}`);
  await io.write(OUTPUT, doc);
  console.log('Done.');
  console.log('');
  console.log('Attribution required (CC BY 4.0):');
  console.log('  "Neuron 3D model by Versal (CC BY 4.0)"');
  console.log('  https://sketchfab.com/3d-models/neuron-d40557a1e4154267b78117433bc51296');
}

main().catch((err) => {
  console.error('Preprocessor failed:', err);
  process.exit(1);
});
