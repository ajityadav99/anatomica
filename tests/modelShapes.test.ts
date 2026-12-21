import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { NodeIO, type Primitive } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';

const MODELS = 'public/models/';

interface ModelNode {
  name?: string;
  mesh?: number;
  children?: number[];
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
}

/** What a GLB file says about its parts. The shapes themselves stay packed. */
function nodesIn(file: string): ModelNode[] {
  const bytes = readFileSync(MODELS + file);
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))).nodes;
}

/** Parts that show the same shape in the same place as another part. */
function doublesIn(file: string): string[] {
  const nodes = nodesIn(file);
  const parents = new Map<number, number>();
  nodes.forEach(({ children = [] }, i) => children.forEach((child) => parents.set(child, i)));

  const doubles: string[] = [];
  const firstWith = new Map<string, string | undefined>();
  nodes.forEach(({ name, mesh }, i) => {
    if (mesh === undefined) return;
    const place = [];
    for (let up: number | undefined = i; up !== undefined; up = parents.get(up)) {
      const { matrix, translation, rotation, scale } = nodes[up];
      place.push({ matrix, translation, rotation, scale });
    }
    const shape = JSON.stringify([mesh, place]);
    if (!firstWith.has(shape)) firstWith.set(shape, name);
    else if (firstWith.get(shape) !== name) doubles.push(`${file}: ${name} looks like ${firstWith.get(shape)}`);
  });
  return doubles;
}

test('every part has a shape of its own', () => {
  const files = readdirSync(MODELS, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.glb'))
    .map((file) => file.replaceAll('\\', '/'));
  assert.ok(files.length > 200, `only ${files.length} models`);
  assert.deepEqual(files.flatMap(doublesIn), []);
});

/** The share of triangles that turn the way their three points face. */
function facingOutward(pieces: Primitive[]): number {
  let outward = 0;
  let all = 0;
  for (const piece of pieces) {
    const at = piece.getAttribute('POSITION')!.getArray()!;
    const facing = piece.getAttribute('NORMAL')!.getArray()!;
    const corners = piece.getIndices()!.getArray()!;
    for (let i = 0; i < corners.length; i += 3) {
      const [a, b, c] = [corners[i] * 3, corners[i + 1] * 3, corners[i + 2] * 3];
      const [ux, uy, uz] = [at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]];
      const [vx, vy, vz] = [at[c] - at[a], at[c + 1] - at[a + 1], at[c + 2] - at[a + 2]];
      const along = (uy * vz - uz * vy) * (facing[a] + facing[b] + facing[c])
        + (uz * vx - ux * vz) * (facing[a + 1] + facing[b + 1] + facing[c + 1])
        + (ux * vy - uy * vx) * (facing[a + 2] + facing[b + 2] + facing[c + 2]);
      if (along > 0) outward += 1;
      all += 1;
    }
  }
  return outward / all;
}

test('the heart, the vessels and the lymph nodes are not inside out', async () => {
  const draco = createRequire(import.meta.url)('draco3dgltf');
  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule() });
  const files = ['circulatory/heart', 'circulatory/arteries', 'circulatory/veins', 'lymphatic/nodes'];
  const models = await Promise.all(files.map((file) => io.read(`${MODELS}${file}.glb`)));
  const wrong = models.flatMap((model) => model.getRoot().listMeshes())
    .map((mesh) => ({ name: mesh.getName(), share: facingOutward(mesh.listPrimitives()) }))
    .filter(({ share }) => share < 0.95)
    .map(({ name, share }) => `${name}: only ${Math.round(share * 100)} % faces outward`);
  assert.deepEqual(wrong, []);
});
