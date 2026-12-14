#!/usr/bin/env node
/**
 * ANATOMICA — Procedural Skin Generator
 *
 * Generates a skin envelope GLB directly from the skeleton bone data.
 * This guarantees perfect alignment since the skin is derived FROM the skeleton.
 *
 * Algorithm:
 * 1. Load all bone GLBs → transform vertices to Anatomica space
 * 2. Build a 3D distance field (chamfer distance transform)
 * 3. Extract isosurface using Surface Nets
 * 4. Laplacian smooth the mesh
 * 5. Export as GLB
 */

import { Document, NodeIO } from '@gltf-transform/core';
import fs from 'fs';
import path from 'path';

// ─── CONFIG ──────────────────────────────────────────────────────────
const BONE_DIR = 'public/models/bones';
const OUTPUT_MALE = 'public/models/procedural_skin_m.glb';
const OUTPUT_FEMALE = 'public/models/procedural_skin_f.glb';
const RESOLUTION = 1.0;       // cm per voxel
const PADDING = 12;           // cm padding around skeleton
const SMOOTH_ITERATIONS = 15; // Laplacian smoothing passes
const SMOOTH_LAMBDA = 0.55;   // smoothing factor

// Spatially-varying skin thickness (cm from nearest bone)
function skinThickness(x, y, z) {
  const absX = Math.abs(x);

  // Head
  if (y > 60) return 3.0;
  // Neck
  if (y > 50) return 3.5;
  // Arms (far from midline)
  if (absX > 22 && y > -10) {
    // Upper arm
    if (y > 15) return 4.0;
    // Forearm
    if (y > -5) return 3.0;
    // Hand
    return 2.0;
  }
  // Shoulders/chest
  if (y > 15) return 6.0;
  // Abdomen/pelvis
  if (y > -15) return 7.0;
  // Upper legs
  if (y > -55) {
    // Between legs — reduce to keep legs separate
    if (absX < 8) return 4.5;
    return 6.0;
  }
  // Lower legs
  if (y > -78) return 4.0;
  // Ankle/feet
  return 2.5;
}

// Female variant: slightly wider hips, narrower shoulders
function skinThicknessFemale(x, y, z) {
  const base = skinThickness(x, y, z);
  if (y > 15 && y < 50 && Math.abs(x) < 20) return base * 0.9; // narrower chest
  if (y > -15 && y < 5) return base * 1.1; // wider hips
  return base;
}

// ─── BP3D → ANATOMICA TRANSFORM ─────────────────────────────────────
function transformVertex(bx, by, bz) {
  return [
    -0.1 * bx,
    0.1 * bz - 86.3,
    -0.1 * by - 10.5,
  ];
}

// ─── STEP 1: LOAD ALL BONE VERTICES ─────────────────────────────────
async function loadBoneVertices() {
  const io = new NodeIO();
  const files = fs.readdirSync(BONE_DIR).filter(f => f.endsWith('.glb'));
  const allVertices = [];
  let loaded = 0;

  for (const file of files) {
    try {
      const doc = await io.read(path.join(BONE_DIR, file));
      for (const mesh of doc.getRoot().listMeshes()) {
        for (const prim of mesh.listPrimitives()) {
          const pos = prim.getAttribute('POSITION');
          if (!pos) continue;
          const arr = pos.getArray();
          // Subsample: take every 3rd vertex for efficiency
          for (let i = 0; i < arr.length; i += 9) {
            const [x, y, z] = transformVertex(arr[i], arr[i + 1], arr[i + 2]);
            allVertices.push(x, y, z);
          }
        }
      }
      loaded++;
    } catch (e) { /* skip broken files */ }
  }

  console.log(`  Loaded ${loaded}/${files.length} bone GLBs → ${allVertices.length / 3} vertices`);
  return new Float32Array(allVertices);
}

// ─── STEP 2: BUILD DISTANCE FIELD ───────────────────────────────────
function buildDistanceField(vertices, bbox) {
  const nx = Math.ceil((bbox.maxX - bbox.minX) / RESOLUTION) + 1;
  const ny = Math.ceil((bbox.maxY - bbox.minY) / RESOLUTION) + 1;
  const nz = Math.ceil((bbox.maxZ - bbox.minZ) / RESOLUTION) + 1;
  const totalCells = nx * ny * nz;

  console.log(`  Grid: ${nx}×${ny}×${nz} = ${(totalCells / 1e6).toFixed(2)}M voxels`);

  // Initialize distance field to large value
  const INF = 9999;
  const field = new Float32Array(totalCells).fill(INF);

  // Rasterize bone vertices into grid (mark cells containing bones as 0)
  const numVerts = vertices.length / 3;
  let rasterized = 0;
  for (let v = 0; v < numVerts; v++) {
    const wx = vertices[v * 3];
    const wy = vertices[v * 3 + 1];
    const wz = vertices[v * 3 + 2];
    const gi = Math.round((wx - bbox.minX) / RESOLUTION);
    const gj = Math.round((wy - bbox.minY) / RESOLUTION);
    const gk = Math.round((wz - bbox.minZ) / RESOLUTION);
    if (gi >= 0 && gi < nx && gj >= 0 && gj < ny && gk >= 0 && gk < nz) {
      field[gi + gj * nx + gk * nx * ny] = 0;
      rasterized++;
    }
  }
  console.log(`  Rasterized ${rasterized}/${numVerts} vertices into grid`);

  // 3D Chamfer Distance Transform (26-connected)
  // Weights: face=1.0, edge=√2≈1.414, corner=√3≈1.732
  const F = 1.0 * RESOLUTION;
  const E = 1.414 * RESOLUTION;
  const C = 1.732 * RESOLUTION;

  // Neighbor offsets for forward pass (13 backward neighbors)
  const fwdNeighbors = [];
  for (let dk = -1; dk <= 0; dk++) {
    for (let dj = -1; dj <= (dk === 0 ? 0 : 1); dj++) {
      for (let di = -1; di <= 1; di++) {
        if (dk === 0 && dj === 0 && di >= 0) continue;
        const dist = Math.abs(di) + Math.abs(dj) + Math.abs(dk);
        const w = dist === 1 ? F : dist === 2 ? E : C;
        fwdNeighbors.push({ di, dj, dk, w });
      }
    }
  }

  // Forward pass
  console.log('  Forward distance pass...');
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const idx = i + j * nx + k * nx * ny;
        for (const n of fwdNeighbors) {
          const ni = i + n.di, nj = j + n.dj, nk = k + n.dk;
          if (ni >= 0 && ni < nx && nj >= 0 && nj < ny && nk >= 0 && nk < nz) {
            const nidx = ni + nj * nx + nk * nx * ny;
            const candidate = field[nidx] + n.w;
            if (candidate < field[idx]) field[idx] = candidate;
          }
        }
      }
    }
  }

  // Backward pass
  console.log('  Backward distance pass...');
  for (let k = nz - 1; k >= 0; k--) {
    for (let j = ny - 1; j >= 0; j--) {
      for (let i = nx - 1; i >= 0; i--) {
        const idx = i + j * nx + k * nx * ny;
        for (const n of fwdNeighbors) {
          const ni = i - n.di, nj = j - n.dj, nk = k - n.dk;
          if (ni >= 0 && ni < nx && nj >= 0 && nj < ny && nk >= 0 && nk < nz) {
            const nidx = ni + nj * nx + nk * nx * ny;
            const candidate = field[nidx] + n.w;
            if (candidate < field[idx]) field[idx] = candidate;
          }
        }
      }
    }
  }

  return { field, dims: [nx, ny, nz] };
}

// ─── STEP 3: SURFACE NETS ───────────────────────────────────────────
function surfaceNets(field, dims, bbox, thresholdFn) {
  const [nx, ny, nz] = dims;
  const vertices = [];
  const faces = [];
  const vertexIndex = new Int32Array(nx * ny * nz).fill(-1);

  // For each cell, check if the isosurface crosses it
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        // World position of this cell's center
        const wx = bbox.minX + (i + 0.5) * RESOLUTION;
        const wy = bbox.minY + (j + 0.5) * RESOLUTION;
        const wz = bbox.minZ + (k + 0.5) * RESOLUTION;
        const threshold = thresholdFn(wx, wy, wz);

        // Sample 8 corners
        let mask = 0;
        const corners = [];
        for (let dk = 0; dk < 2; dk++) {
          for (let dj = 0; dj < 2; dj++) {
            for (let di = 0; di < 2; di++) {
              const ci = i + di, cj = j + dj, ck = k + dk;
              const val = field[ci + cj * nx + ck * nx * ny];
              // Compute local threshold at this corner
              const cwx = bbox.minX + ci * RESOLUTION;
              const cwy = bbox.minY + cj * RESOLUTION;
              const cwz = bbox.minZ + ck * RESOLUTION;
              const ct = thresholdFn(cwx, cwy, cwz);
              const sign = val < ct ? 1 : 0;
              corners.push({ val, threshold: ct, sign });
              mask |= sign << (di + dj * 2 + dk * 4);
            }
          }
        }

        // Skip if all inside or all outside
        if (mask === 0 || mask === 255) continue;

        // Place vertex at centroid of edge crossings
        let cx = 0, cy = 0, cz = 0, count = 0;

        // Check 12 edges of the cube
        const edges = [
          [0, 1], [2, 3], [4, 5], [6, 7], // X-aligned
          [0, 2], [1, 3], [4, 6], [5, 7], // Y-aligned
          [0, 4], [1, 5], [2, 6], [3, 7], // Z-aligned
        ];

        for (const [a, b] of edges) {
          if (corners[a].sign !== corners[b].sign) {
            // Edge crosses the surface — interpolate
            const va = corners[a].val - corners[a].threshold;
            const vb = corners[b].val - corners[b].threshold;
            const t = va / (va - vb);

            // Corner positions
            const ai = a & 1, aj = (a >> 1) & 1, ak = (a >> 2) & 1;
            const bi = b & 1, bj = (b >> 1) & 1, bk = (b >> 2) & 1;

            cx += (1 - t) * ai + t * bi;
            cy += (1 - t) * aj + t * bj;
            cz += (1 - t) * ak + t * bk;
            count++;
          }
        }

        if (count > 0) {
          cx /= count;
          cy /= count;
          cz /= count;

          // Convert to world coords
          const vx = bbox.minX + (i + cx) * RESOLUTION;
          const vy = bbox.minY + (j + cy) * RESOLUTION;
          const vz = bbox.minZ + (k + cz) * RESOLUTION;

          vertexIndex[i + j * nx + k * nx * ny] = vertices.length / 3;
          vertices.push(vx, vy, vz);
        }
      }
    }
  }

  console.log(`  Surface nets: ${vertices.length / 3} vertices`);

  // Connect adjacent cells to form quads → split into triangles
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const v0 = vertexIndex[i + j * nx + k * nx * ny];
        if (v0 < 0) continue;

        // Check edges in X, Y, Z directions for adjacent cells
        // X-edge: cells (i,j,k), (i,j-1,k), (i,j,k-1), (i,j-1,k-1)
        if (j > 0 && k > 0) {
          const v1 = vertexIndex[i + (j - 1) * nx + k * nx * ny];
          const v2 = vertexIndex[i + (j - 1) * nx + (k - 1) * nx * ny];
          const v3 = vertexIndex[i + j * nx + (k - 1) * nx * ny];
          if (v1 >= 0 && v2 >= 0 && v3 >= 0) {
            // Check orientation
            const idx = i + j * nx + k * nx * ny;
            const idxm = i + (j - 1) * nx + k * nx * ny;
            const cwx = bbox.minX + i * RESOLUTION;
            const cwy = bbox.minY + j * RESOLUTION;
            const cwz = bbox.minZ + k * RESOLUTION;
            const ct = thresholdFn(cwx, cwy, cwz);
            if (field[idx] < ct) {
              faces.push(v0, v1, v2, v0, v2, v3);
            } else {
              faces.push(v0, v2, v1, v0, v3, v2);
            }
          }
        }

        // Y-edge: cells (i,j,k), (i-1,j,k), (i,j,k-1), (i-1,j,k-1)
        if (i > 0 && k > 0) {
          const v1 = vertexIndex[(i - 1) + j * nx + k * nx * ny];
          const v2 = vertexIndex[(i - 1) + j * nx + (k - 1) * nx * ny];
          const v3 = vertexIndex[i + j * nx + (k - 1) * nx * ny];
          if (v1 >= 0 && v2 >= 0 && v3 >= 0) {
            const cwx = bbox.minX + i * RESOLUTION;
            const cwy = bbox.minY + j * RESOLUTION;
            const cwz = bbox.minZ + k * RESOLUTION;
            const ct = thresholdFn(cwx, cwy, cwz);
            if (field[i + j * nx + k * nx * ny] < ct) {
              faces.push(v0, v3, v2, v0, v2, v1);
            } else {
              faces.push(v0, v2, v3, v0, v1, v2);
            }
          }
        }

        // Z-edge: cells (i,j,k), (i-1,j,k), (i,j-1,k), (i-1,j-1,k)
        if (i > 0 && j > 0) {
          const v1 = vertexIndex[(i - 1) + j * nx + k * nx * ny];
          const v2 = vertexIndex[(i - 1) + (j - 1) * nx + k * nx * ny];
          const v3 = vertexIndex[i + (j - 1) * nx + k * nx * ny];
          if (v1 >= 0 && v2 >= 0 && v3 >= 0) {
            const cwx = bbox.minX + i * RESOLUTION;
            const cwy = bbox.minY + j * RESOLUTION;
            const cwz = bbox.minZ + k * RESOLUTION;
            const ct = thresholdFn(cwx, cwy, cwz);
            if (field[i + j * nx + k * nx * ny] < ct) {
              faces.push(v0, v1, v2, v0, v2, v3);
            } else {
              faces.push(v0, v2, v1, v0, v3, v2);
            }
          }
        }
      }
    }
  }

  console.log(`  Surface nets: ${faces.length / 3} triangles`);
  return {
    positions: new Float32Array(vertices),
    indices: new Uint32Array(faces),
  };
}

// ─── STEP 4: LAPLACIAN SMOOTHING ────────────────────────────────────
function smoothMesh(mesh, iterations, lambda) {
  const { positions, indices } = mesh;
  const numVerts = positions.length / 3;
  const numTris = indices.length / 3;

  // Build adjacency
  const neighbors = new Array(numVerts);
  for (let i = 0; i < numVerts; i++) neighbors[i] = new Set();

  for (let t = 0; t < numTris; t++) {
    const a = indices[t * 3], b = indices[t * 3 + 1], c = indices[t * 3 + 2];
    neighbors[a].add(b); neighbors[a].add(c);
    neighbors[b].add(a); neighbors[b].add(c);
    neighbors[c].add(a); neighbors[c].add(b);
  }

  // Iterative smoothing
  const temp = new Float32Array(positions.length);
  for (let iter = 0; iter < iterations; iter++) {
    temp.set(positions);
    for (let v = 0; v < numVerts; v++) {
      const nbrs = neighbors[v];
      if (nbrs.size === 0) continue;
      let avgX = 0, avgY = 0, avgZ = 0;
      for (const n of nbrs) {
        avgX += positions[n * 3];
        avgY += positions[n * 3 + 1];
        avgZ += positions[n * 3 + 2];
      }
      avgX /= nbrs.size;
      avgY /= nbrs.size;
      avgZ /= nbrs.size;
      temp[v * 3] = positions[v * 3] + lambda * (avgX - positions[v * 3]);
      temp[v * 3 + 1] = positions[v * 3 + 1] + lambda * (avgY - positions[v * 3 + 1]);
      temp[v * 3 + 2] = positions[v * 3 + 2] + lambda * (avgZ - positions[v * 3 + 2]);
    }
    positions.set(temp);
  }

  console.log(`  Smoothed: ${iterations} iterations, λ=${lambda}`);
}

// ─── STEP 5: COMPUTE NORMALS ────────────────────────────────────────
function computeNormals(mesh) {
  const { positions, indices } = mesh;
  const numVerts = positions.length / 3;
  const normals = new Float32Array(positions.length);

  for (let t = 0; t < indices.length; t += 3) {
    const ai = indices[t] * 3, bi = indices[t + 1] * 3, ci = indices[t + 2] * 3;
    const ax = positions[bi] - positions[ai], ay = positions[bi + 1] - positions[ai + 1], az = positions[bi + 2] - positions[ai + 2];
    const bx = positions[ci] - positions[ai], by = positions[ci + 1] - positions[ai + 1], bz = positions[ci + 2] - positions[ai + 2];
    // Cross product
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    // Accumulate
    for (const vi of [indices[t], indices[t + 1], indices[t + 2]]) {
      normals[vi * 3] += nx;
      normals[vi * 3 + 1] += ny;
      normals[vi * 3 + 2] += nz;
    }
  }

  // Normalize
  for (let v = 0; v < numVerts; v++) {
    const i = v * 3;
    const len = Math.sqrt(normals[i] ** 2 + normals[i + 1] ** 2 + normals[i + 2] ** 2);
    if (len > 0) {
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    }
  }

  mesh.normals = normals;
  console.log(`  Computed smooth normals for ${numVerts} vertices`);
}

// ─── STEP 6: EXPORT GLB ─────────────────────────────────────────────
async function exportGLB(mesh, outputPath) {
  const doc = new Document();
  const buffer = doc.createBuffer();

  const posAccessor = doc.createAccessor()
    .setArray(mesh.positions)
    .setType('VEC3')
    .setBuffer(buffer);

  const normalAccessor = doc.createAccessor()
    .setArray(mesh.normals)
    .setType('VEC3')
    .setBuffer(buffer);

  const indexAccessor = doc.createAccessor()
    .setArray(mesh.indices)
    .setType('SCALAR')
    .setBuffer(buffer);

  const primitive = doc.createPrimitive()
    .setAttribute('POSITION', posAccessor)
    .setAttribute('NORMAL', normalAccessor)
    .setIndices(indexAccessor);

  const gltfMesh = doc.createMesh('skin').addPrimitive(primitive);
  const node = doc.createNode('skin').setMesh(gltfMesh);
  const scene = doc.createScene().addChild(node);

  const io = new NodeIO();
  await io.write(outputPath, doc);

  const stats = fs.statSync(outputPath);
  console.log(`  Exported: ${outputPath} (${(stats.size / 1024).toFixed(0)} KB)`);
}

// ─── MAIN ────────────────────────────────────────────────────────────
async function main() {
  console.log('=== ANATOMICA Procedural Skin Generator ===\n');

  // Load bone vertices
  console.log('Step 1: Loading bone vertices...');
  const vertices = await loadBoneVertices();

  // Compute bounding box
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < vertices.length; i += 3) {
    minX = Math.min(minX, vertices[i]); maxX = Math.max(maxX, vertices[i]);
    minY = Math.min(minY, vertices[i + 1]); maxY = Math.max(maxY, vertices[i + 1]);
    minZ = Math.min(minZ, vertices[i + 2]); maxZ = Math.max(maxZ, vertices[i + 2]);
  }

  const bbox = {
    minX: minX - PADDING, maxX: maxX + PADDING,
    minY: minY - PADDING, maxY: maxY + PADDING,
    minZ: minZ - PADDING, maxZ: maxZ + PADDING,
  };

  console.log(`  Skeleton bounds: X[${minX.toFixed(1)}, ${maxX.toFixed(1)}] Y[${minY.toFixed(1)}, ${maxY.toFixed(1)}] Z[${minZ.toFixed(1)}, ${maxZ.toFixed(1)}]`);
  console.log(`  Padded bbox:    X[${bbox.minX.toFixed(1)}, ${bbox.maxX.toFixed(1)}] Y[${bbox.minY.toFixed(1)}, ${bbox.maxY.toFixed(1)}] Z[${bbox.minZ.toFixed(1)}, ${bbox.maxZ.toFixed(1)}]`);

  // Build distance field
  console.log('\nStep 2: Building distance field...');
  const { field, dims } = buildDistanceField(vertices, bbox);

  // Generate male skin
  console.log('\nStep 3a: Extracting male skin surface...');
  const maleMesh = surfaceNets(field, dims, bbox, skinThickness);

  console.log('\nStep 4a: Smoothing male skin...');
  smoothMesh(maleMesh, SMOOTH_ITERATIONS, SMOOTH_LAMBDA);

  console.log('\nStep 5a: Computing normals...');
  computeNormals(maleMesh);

  console.log('\nStep 6a: Exporting male skin GLB...');
  await exportGLB(maleMesh, OUTPUT_MALE);

  // Generate female skin (same skeleton, different thickness)
  console.log('\nStep 3b: Extracting female skin surface...');
  const femaleMesh = surfaceNets(field, dims, bbox, skinThicknessFemale);

  console.log('\nStep 4b: Smoothing female skin...');
  smoothMesh(femaleMesh, SMOOTH_ITERATIONS + 3, SMOOTH_LAMBDA);

  console.log('\nStep 5b: Computing normals...');
  computeNormals(femaleMesh);

  console.log('\nStep 6b: Exporting female skin GLB...');
  await exportGLB(femaleMesh, OUTPUT_FEMALE);

  console.log('\n=== Done! ===');
}

main().catch(e => { console.error(e); process.exit(1); });
