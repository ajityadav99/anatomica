import { NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import path from 'node:path';

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    'draco3d.decoder': await draco.createDecoderModule(),
    'draco3d.encoder': await draco.createEncoderModule(),
  });

const slugify = (s) =>
  s.toLowerCase().replace(/\.r$/, '_r').replace(/\.l$/, '_l').replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');

const files = ['public/models/respiratory/upper.glb', 'public/models/respiratory/lower.glb', 'public/models/respiratory/lungs.glb'];
for (const f of files) {
  const doc = await io.read(f);
  const root = doc.getRoot();
  const leaves = [];
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const verts = mesh.listPrimitives().reduce((acc, p) => acc + (p.getAttribute('POSITION')?.getCount() ?? 0), 0);
    if (verts > 0) leaves.push({ name: node.getName() || mesh.getName() || '?', slug: slugify(node.getName() || mesh.getName() || ''), verts });
  }
  leaves.sort((a, b) => a.name.localeCompare(b.name));
  console.log(`\n=== ${path.basename(f)}  (${leaves.length} leaves) ===`);
  for (const l of leaves) console.log(`  ${l.name.padEnd(48)} → ${l.slug.padEnd(42)}  v=${l.verts}`);
}
