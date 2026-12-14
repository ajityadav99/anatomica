// Inspect a GLB scene graph using three.js GLTFLoader (no draco3dgltf dep needed).
// Usage: node scripts/inspect-glb.mjs <path/to/file.glb>
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Polyfill minimal browser globals that three.js GLTFLoader touches.
globalThis.self = globalThis;
globalThis.window = globalThis;
globalThis.document = { createElement: () => ({}) };

const THREE = await import('three');
const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
const { DRACOLoader } = await import('three/examples/jsm/loaders/DRACOLoader.js');

const file = process.argv[2];
if (!file) { console.error('usage: node inspect-glb.mjs <file>'); process.exit(1); }

const buf = fs.readFileSync(file);

// Set up DRACO decoder via local node module if available.
let dracoLoader = null;
try {
  const draco = require('draco3dgltf');
  const dec = await draco.createDecoderModule();
  dracoLoader = new DRACOLoader();
  // Monkey-patch: provide the decoder module directly so DRACOLoader doesn't try to fetch it.
  dracoLoader._getDecoderModule = () => Promise.resolve({ decoder: dec });
} catch (_) {
  // Not DRACO? Try without.
}

const loader = new GLTFLoader();
if (dracoLoader) loader.setDRACOLoader(dracoLoader);

const arrayBuf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

loader.parse(arrayBuf, '', (gltf) => {
  let nodeCount = 0;
  let meshCount = 0;
  const groupRegex = /muscle|bone|cartilage|ligament|artery|vein|nerve|bursa|fascia|overlay|synovia/i;
  const groups = new Map(); // name -> child count

  function walk(obj, depth = 0) {
    nodeCount++;
    const isMesh = obj.isMesh;
    if (isMesh) meshCount++;
    const meshTag = isMesh ? ` [MESH: verts=${obj.geometry?.attributes?.position?.count ?? '?'}]` : '';
    const name = obj.name || '(unnamed)';
    if (depth < 4) console.log('  '.repeat(depth) + name + meshTag);
    if (groupRegex.test(name) && obj.children?.length) {
      groups.set(name, obj.children.length);
    }
    for (const child of obj.children || []) walk(child, depth + 1);
  }

  walk(gltf.scene);
  console.log('\n=== SUMMARY ===');
  console.log('Total nodes:', nodeCount);
  console.log('Mesh nodes:', meshCount);
  console.log('Groups detected (by name regex):');
  for (const [n, c] of groups) console.log(`  ${n}: ${c} children`);

  // Bounding box
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  console.log('\nBounding box (model units):');
  console.log('  min:', box.min.toArray().map(v => v.toFixed(3)).join(', '));
  console.log('  max:', box.max.toArray().map(v => v.toFixed(3)).join(', '));
  console.log('  size:', size.toArray().map(v => v.toFixed(3)).join(', '));
  console.log('  center:', center.toArray().map(v => v.toFixed(3)).join(', '));
}, (err) => {
  console.error('GLTFLoader parse error:', err);
  process.exit(1);
});
