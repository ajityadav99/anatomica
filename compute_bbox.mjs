/**
 * Compute bounding boxes for skeletal bones (with transform) and skin models (raw).
 *
 * Run with: node compute_bbox.mjs
 */

import { readFileSync, readdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

// ---------- minimal GLB parser (no browser needed) ----------
// GLB = magic(4) + version(4) + length(4) + chunks
// chunk: chunkLength(4) + chunkType(4) + data

function parseGLB(buffer) {
  const dv = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const magic = dv.getUint32(0, true);
  if (magic !== 0x46546C67) throw new Error('Not a GLB file');
  let offset = 12;
  let jsonChunk = null;
  let binChunk = null;
  while (offset < buffer.byteLength) {
    const chunkLength = dv.getUint32(offset, true);
    const chunkType  = dv.getUint32(offset + 4, true);
    const chunkData  = buffer.slice(offset + 8, offset + 8 + chunkLength);
    if (chunkType === 0x4E4F534A) jsonChunk = chunkData; // JSON
    if (chunkType === 0x004E4942) binChunk  = chunkData; // BIN
    offset += 8 + chunkLength;
  }
  const gltf = JSON.parse(new TextDecoder().decode(jsonChunk));
  return { gltf, bin: binChunk };
}

// Returns Float32Array of all vertex positions across all POSITION accessors
function extractPositions(buffer) {
  const { gltf, bin } = parseGLB(buffer);
  const positions = [];

  for (const mesh of (gltf.meshes || [])) {
    for (const prim of (mesh.primitives || [])) {
      const posIdx = prim.attributes && prim.attributes.POSITION;
      if (posIdx == null) continue;

      const accessor = gltf.accessors[posIdx];
      const bufView  = gltf.bufferViews[accessor.bufferView];
      const byteOffset = (bufView.byteOffset || 0) + (accessor.byteOffset || 0);
      const count = accessor.count;

      // stride
      const byteStride = bufView.byteStride || 12; // vec3 floats default 12

      for (let i = 0; i < count; i++) {
        const base = byteOffset + i * byteStride;
        const dv = new DataView(bin.buffer, bin.byteOffset + base, 12);
        positions.push(
          dv.getFloat32(0, true),
          dv.getFloat32(4, true),
          dv.getFloat32(8, true)
        );
      }
    }
  }
  return new Float32Array(positions);
}

function computeRawBBox(positions) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i+1], z = positions[i+2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minY, maxY, minZ, maxZ };
}

// Apply the SkeletalSystem transform to a single point
// scale: [-0.1, 0.1, 0.1]  rotation: [-PI/2, 0, 0]  position: [0, -86.3, -10.5]
function applySkeletalTransform(x, y, z) {
  // 1. Scale (including X-mirror)
  const sx = -0.1 * x;
  const sy =  0.1 * y;
  const sz =  0.1 * z;

  // 2. Rotation about X by -PI/2
  //    x' = x,  y' = y*cos(a) - z*sin(a),  z' = y*sin(a) + z*cos(a)
  //    cos(-PI/2) = 0,  sin(-PI/2) = -1
  //    y' = y*0 - z*(-1) = z
  //    z' = y*(-1) + z*0 = -y
  const rx = sx;
  const ry = sz;   //  sz * 1 (cos=0, sin=-1: y*0 - z*(-1) = z )
  const rz = -sy;  // -sy     (sin=-1: y*(-1) + z*0 = -y )

  // 3. Translation
  const tx = rx + 0;
  const ty = ry + (-86.3);
  const tz = rz + (-10.5);

  return [tx, ty, tz];
}

// Given a raw bounding box, compute the transformed bbox by transforming all 8 corners
function transformBBox(bb) {
  const corners = [
    [bb.minX, bb.minY, bb.minZ],
    [bb.minX, bb.minY, bb.maxZ],
    [bb.minX, bb.maxY, bb.minZ],
    [bb.minX, bb.maxY, bb.maxZ],
    [bb.maxX, bb.minY, bb.minZ],
    [bb.maxX, bb.minY, bb.maxZ],
    [bb.maxX, bb.maxY, bb.minZ],
    [bb.maxX, bb.maxY, bb.maxZ],
  ];
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const [cx, cy, cz] of corners) {
    const [tx, ty, tz] = applySkeletalTransform(cx, cy, cz);
    if (tx < minX) minX = tx; if (tx > maxX) maxX = tx;
    if (ty < minY) minY = ty; if (ty > maxY) maxY = ty;
    if (tz < minZ) minZ = tz; if (tz > maxZ) maxZ = tz;
  }
  return { minX, maxX, minY, maxY, minZ, maxZ };
}

// ---- main ----

const BASE = '/sessions/nifty-sweet-cerf/mnt/Anatomica_new';
const BONES_DIR = join(BASE, 'public/models/bones');
const SKIN_MALE   = join(BASE, 'public/models/VH_M_Skin.glb');
const SKIN_FEMALE = join(BASE, 'public/models/VH_F_Skin.glb');

// Aggregate bone bounding box in raw BP3D space
let aggMinX = Infinity, aggMinY = Infinity, aggMinZ = Infinity;
let aggMaxX = -Infinity, aggMaxY = -Infinity, aggMaxZ = -Infinity;

const boneFiles = readdirSync(BONES_DIR).filter(f => f.endsWith('.glb'));
console.log(`Processing ${boneFiles.length} bone GLB files...`);

let processed = 0;
for (const fname of boneFiles) {
  const buf = readFileSync(join(BONES_DIR, fname));
  let positions;
  try {
    positions = extractPositions(buf);
  } catch(e) {
    console.warn(`  SKIP ${fname}: ${e.message}`);
    continue;
  }
  if (positions.length === 0) continue;
  const bb = computeRawBBox(positions);
  if (bb.minX < aggMinX) aggMinX = bb.minX;
  if (bb.minY < aggMinY) aggMinY = bb.minY;
  if (bb.minZ < aggMinZ) aggMinZ = bb.minZ;
  if (bb.maxX > aggMaxX) aggMaxX = bb.maxX;
  if (bb.maxY > aggMaxY) aggMaxY = bb.maxY;
  if (bb.maxZ > aggMaxZ) aggMaxZ = bb.maxZ;
  processed++;
}

console.log(`\nProcessed ${processed} bones successfully.\n`);

console.log('=== Raw BP3D bounding box (all bones combined) ===');
console.log(`  X: [${aggMinX.toFixed(4)}, ${aggMaxX.toFixed(4)}]`);
console.log(`  Y: [${aggMinY.toFixed(4)}, ${aggMaxY.toFixed(4)}]`);
console.log(`  Z: [${aggMinZ.toFixed(4)}, ${aggMaxZ.toFixed(4)}]`);

const transformed = transformBBox({ minX: aggMinX, maxX: aggMaxX, minY: aggMinY, maxY: aggMaxY, minZ: aggMinZ, maxZ: aggMaxZ });

console.log('\n=== Anatomica-space bounding box (after SkeletalSystem transform) ===');
console.log(`  X: [${transformed.minX.toFixed(4)}, ${transformed.maxX.toFixed(4)}]  (width: ${(transformed.maxX - transformed.minX).toFixed(4)} cm)`);
console.log(`  Y: [${transformed.minY.toFixed(4)}, ${transformed.maxY.toFixed(4)}]  (height: ${(transformed.maxY - transformed.minY).toFixed(4)} cm)`);
console.log(`  Z: [${transformed.minZ.toFixed(4)}, ${transformed.maxZ.toFixed(4)}]  (depth: ${(transformed.maxZ - transformed.minZ).toFixed(4)} cm)`);

// ---- Skin models ----
for (const [label, path] of [['VH_M_Skin (Male)', SKIN_MALE], ['VH_F_Skin (Female)', SKIN_FEMALE]]) {
  console.log(`\n=== ${label} — raw vertex bounding box ===`);
  try {
    const buf = readFileSync(path);
    const positions = extractPositions(buf);
    if (positions.length === 0) {
      console.log('  No positions found!');
      continue;
    }
    const bb = computeRawBBox(positions);
    console.log(`  Vertices: ${positions.length / 3}`);
    console.log(`  X: [${bb.minX.toFixed(4)}, ${bb.maxX.toFixed(4)}]  (width: ${(bb.maxX - bb.minX).toFixed(4)})`);
    console.log(`  Y: [${bb.minY.toFixed(4)}, ${bb.maxY.toFixed(4)}]  (height: ${(bb.maxY - bb.minY).toFixed(4)})`);
    console.log(`  Z: [${bb.minZ.toFixed(4)}, ${bb.maxZ.toFixed(4)}]  (depth: ${(bb.maxZ - bb.minZ).toFixed(4)})`);
  } catch(e) {
    console.log(`  ERROR: ${e.message}`);
  }
}
