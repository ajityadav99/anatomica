/**
 * Turns a Z-Anatomy FBX file into the GLB file that the preprocess scripts read.
 *
 *   node tools/fbx-to-glb.mjs <in.fbx> <out.glb>
 *
 * Does what FBX2glTF does with `-k position -k normal`: the same parts, names
 * and places, in metres. It needs no separate program, because three.js can
 * read FBX. Colours and pictures are left out; the app has its own materials.
 */
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

globalThis.self ??= globalThis; // FBXLoader expects a browser
const METRES = 0.01; // FBX files count in centimetres

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node tools/fbx-to-glb.mjs <in.fbx> <out.glb>');
  process.exit(1);
}

const bytes = readFileSync(input);
const order = fileOrder();
const doc = new Document();
const buffer = doc.createBuffer();
const meshes = new Map(); // parts with the same shape keep sharing it

/**
 * Where each part stands in the file. FBXLoader sorts the parts by number
 * instead, which would shuffle every list that is made from the models.
 */
function fileOrder() {
  const long = bytes.readUInt32LE(23) >= 7500; // newer files count in 8 bytes
  const size = long ? 8 : 4;
  const count = (at) => (long ? Number(bytes.readBigUInt64LE(at)) : bytes.readUInt32LE(at));
  // A record: where it ends, how many values, their length, its name, the values.
  function* records(at, end) {
    while (at < end && count(at)) {
      const name = at + 3 * size + 1;
      const values = name + bytes[name - 1];
      yield { name: bytes.toString('latin1', name, values), values, after: values + count(at + 2 * size), end: count(at) };
      at = count(at);
    }
  }
  const places = new Map();
  for (const { name, after, end } of records(27, bytes.length)) {
    if (name !== 'Connections') continue;
    for (const { values } of records(after, end)) {
      const kind = bytes.readUInt32LE(values + 1); // the first value is a text, the second the part
      const part = Number(bytes.readBigInt64LE(values + 5 + kind + 1));
      if (!places.has(part)) places.set(part, places.size);
    }
  }
  return places;
}

/** FBXLoader repeats a point for every triangle around it. Keep each one once. */
function weld({ position, normal }) {
  const numbers = new Map();
  const positions = [];
  const normals = [];
  const indices = new Uint32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const point = [position.getX(i) * METRES, position.getY(i) * METRES, position.getZ(i) * METRES];
    const facing = [normal.getX(i), normal.getY(i), normal.getZ(i)];
    const key = `${point},${facing}`;
    let number = numbers.get(key);
    if (number === undefined) {
      number = numbers.size;
      numbers.set(key, number);
      positions.push(...point);
      normals.push(...facing);
    }
    indices[i] = number;
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices };
}

function meshFor(geometry, name) {
  if (!meshes.has(geometry)) {
    const { positions, normals, indices } = weld(geometry.attributes);
    const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    meshes.set(geometry, doc.createMesh(name).addPrimitive(doc.createPrimitive()
      .setIndices(accessor('SCALAR', indices))
      .setAttribute('POSITION', accessor('VEC3', positions))
      .setAttribute('NORMAL', accessor('VEC3', normals))));
  }
  return meshes.get(geometry);
}

function nodeFor(object) {
  object.position.multiplyScalar(METRES);
  object.updateMatrix();
  // FBXLoader cleans names up ("Aorta.g" → "Aortag") and keeps the real one here.
  const name = object.userData.originalName ?? object.name;
  const node = doc.createNode(name).setMatrix(object.matrix.toArray());
  if (object.isMesh && object.geometry.attributes.position.count) node.setMesh(meshFor(object.geometry, name));
  const children = [...object.children].sort((a, b) => order.get(a.ID) - order.get(b.ID));
  for (const child of children) node.addChild(nodeFor(child));
  return node;
}

const body = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const root = nodeFor(body).setName('RootNode');
doc.getRoot().setDefaultScene(doc.createScene('Root Scene').addChild(root));
await new NodeIO().write(output, doc);

const parts = doc.getRoot().listNodes().filter((node) => node.getMesh()).length;
console.log(`${parts} parts with ${meshes.size} shapes written to ${output}`);
