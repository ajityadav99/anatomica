import * as THREE from 'three';
import { withLids } from './tubeLids';

/**
 * ANATOMICA — cutting meshes with a flat plane
 *
 * The models are surfaces with nothing inside, so clipping one leaves a hollow
 * shell. This module works out the outline where a plane meets a body part, so
 * the cross-section view can fill it in and the part looks solid.
 *
 * Planes are always square to a world axis (x, y or z, in cm). Outlines are in
 * plane coordinates (u, v), where (u, v, axis) is right-handed: the solid lies
 * on the left of an outline, so outer edges run anticlockwise and holes run
 * clockwise.
 */

export type Axis = 0 | 1 | 2;

export interface Outline {
  /** Points as u, v pairs. */
  points: number[];
  /** False when the surface has a gap here, so the outline can't be filled. */
  closed: boolean;
  /** Signed area in cm²: positive for an outer edge, negative for a hole. */
  area: number;
  length: number;
  minU: number;
  minV: number;
  maxU: number;
  maxV: number;
}

/** One filled area: an outer edge and the holes inside it. */
export interface Solid {
  outer: Outline;
  holes: Outline[];
}

export const planeU = (axis: Axis) => ((axis + 1) % 3) as Axis;
export const planeV = (axis: Axis) => ((axis + 2) % 3) as Axis;

// ─── PER-MESH INDEX ─────────────────────────────────────────────────
//
// Dragging the plane re-cuts every part it touches on each frame. Triangles are
// sorted once into thin slabs along the axis, so a cut only visits the slab it
// passes through instead of the whole mesh.

interface MeshIndex {
  matrix: Float64Array;
  axis: Axis;
  triangles: ArrayLike<number> | null;
  /** World coordinate of every vertex along the axis. */
  heights: Float32Array;
  min: number;
  max: number;
  slabs: number;
  slabStart: Uint32Array;
  slabTriangles: Uint32Array;
}

const indexCache = new WeakMap<THREE.Mesh, MeshIndex>();

/** True when the mesh has moved since its index was built. */
function hasMoved(index: MeshIndex, elements: ArrayLike<number>): boolean {
  for (let i = 0; i < 16; i++) if (index.matrix[i] !== elements[i]) return true;
  return false;
}

function getIndex(mesh: THREE.Mesh, axis: Axis, lids: boolean): MeshIndex | null {
  const elements = mesh.matrixWorld.elements;
  const triangles = lids ? withLids(mesh.geometry) : (mesh.geometry.index?.array ?? null);
  const cached = indexCache.get(mesh);
  if (cached?.axis === axis && cached.triangles === triangles && !hasMoved(cached, elements)) return cached;

  const position = mesh.geometry.getAttribute('position');
  if (!position) return null;
  const vertexCount = position.count;
  const heights = new Float32Array(vertexCount);
  const mx = elements[axis];
  const my = elements[4 + axis];
  const mz = elements[8 + axis];
  const mt = elements[12 + axis];
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < vertexCount; i++) {
    const h = mx * position.getX(i) + my * position.getY(i) + mz * position.getZ(i) + mt;
    heights[i] = h;
    if (h < min) min = h;
    if (h > max) max = h;
  }

  const triangleCount = Math.floor((triangles ? triangles.length : vertexCount) / 3);
  const slabs = Math.max(1, Math.min(256, Math.round(Math.sqrt(triangleCount))));
  const scale = slabs / Math.max(max - min, 1e-6);
  const slabOf = (h: number) => Math.max(0, Math.min(slabs - 1, Math.floor((h - min) * scale)));

  // Two passes: count how many triangles each slab holds, then place them.
  const slabStart = new Uint32Array(slabs + 1);
  const first = new Uint16Array(triangleCount);
  const last = new Uint16Array(triangleCount);
  for (let t = 0; t < triangleCount; t++) {
    const a = heights[triangles ? triangles[t * 3] : t * 3];
    const b = heights[triangles ? triangles[t * 3 + 1] : t * 3 + 1];
    const c = heights[triangles ? triangles[t * 3 + 2] : t * 3 + 2];
    first[t] = slabOf(Math.min(a, b, c));
    last[t] = slabOf(Math.max(a, b, c));
    for (let s = first[t]; s <= last[t]; s++) slabStart[s + 1]++;
  }
  for (let s = 0; s < slabs; s++) slabStart[s + 1] += slabStart[s];
  const slabTriangles = new Uint32Array(slabStart[slabs]);
  const cursor = slabStart.slice(0, slabs);
  for (let t = 0; t < triangleCount; t++) {
    for (let s = first[t]; s <= last[t]; s++) slabTriangles[cursor[s]++] = t;
  }

  const index: MeshIndex = {
    matrix: Float64Array.from(elements),
    axis,
    triangles,
    heights,
    min,
    max,
    slabs,
    slabStart,
    slabTriangles,
  };
  indexCache.set(mesh, index);
  return index;
}

/** Quick check from the mesh's bounding box, before any real work. */
function reaches(mesh: THREE.Mesh, axis: Axis, at: number): boolean {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox!;
  const e = mesh.matrixWorld.elements;
  let centre = e[12 + axis];
  let half = 0;
  for (const c of [0, 1, 2] as Axis[]) {
    const scale = e[c * 4 + axis];
    centre += (scale * (min.getComponent(c) + max.getComponent(c))) / 2;
    half += (Math.abs(scale) * (max.getComponent(c) - min.getComponent(c))) / 2;
  }
  return Math.abs(at - centre) <= half + 1e-3;
}

// ─── CUTTING ────────────────────────────────────────────────────────

/** Adds the edges where the plane cuts one mesh: u0, v0, u1, v1 for each. */
export function cutMesh(mesh: THREE.Mesh, axis: Axis, at: number, edges: number[], lids = false): void {
  if (!reaches(mesh, axis, at)) return;
  const index = getIndex(mesh, axis, lids);
  if (!index || at < index.min || at > index.max) return;

  const { heights, triangles, min, max, slabs, slabStart, slabTriangles } = index;
  const position = mesh.geometry.getAttribute('position');
  const e = mesh.matrixWorld.elements;
  const u = planeU(axis);
  const v = planeV(axis);
  // A mirrored part (negative scale) has its triangles wound the other way.
  const mirrored = mesh.matrixWorld.determinant() < 0;

  const slab = Math.max(
    0,
    Math.min(slabs - 1, Math.floor(((at - min) * slabs) / Math.max(max - min, 1e-6))),
  );

  // Point where the edge from `below` to `above` crosses the plane. Neighbouring
  // triangles share this edge and always go from below to above, so they get
  // exactly the same numbers and their cut edges link up.
  let pu = 0;
  let pv = 0;
  const cross = (below: number, above: number) => {
    const f = (at - heights[below]) / (heights[above] - heights[below]);
    const ax = position.getX(below);
    const ay = position.getY(below);
    const az = position.getZ(below);
    const x = ax + (position.getX(above) - ax) * f;
    const y = ay + (position.getY(above) - ay) * f;
    const z = az + (position.getZ(above) - az) * f;
    pu = e[u] * x + e[4 + u] * y + e[8 + u] * z + e[12 + u];
    pv = e[v] * x + e[4 + v] * y + e[8 + v] * z + e[12 + v];
  };

  for (let i = slabStart[slab]; i < slabStart[slab + 1]; i++) {
    const t = slabTriangles[i] * 3;
    const a = triangles ? triangles[t] : t;
    const b = triangles ? triangles[t + 1] : t + 1;
    const c = triangles ? triangles[t + 2] : t + 2;
    const sa = heights[a] >= at;
    const sb = heights[b] >= at;
    const sc = heights[c] >= at;
    if (sa === sb && sb === sc) continue;

    // Going round the triangle, one side climbs through the plane and one side
    // drops back. The solid is on the left going from the drop to the climb.
    if (sa && !sb) cross(b, a);
    else if (sb && !sc) cross(c, b);
    else cross(a, c);
    const dropU = pu;
    const dropV = pv;
    if (!sa && sb) cross(a, b);
    else if (!sb && sc) cross(b, c);
    else cross(c, a);

    if (Math.abs(dropU - pu) < 1e-7 && Math.abs(dropV - pv) < 1e-7) continue;
    if (mirrored) edges.push(pu, pv, dropU, dropV);
    else edges.push(dropU, dropV, pu, pv);
  }
}

// ─── LINKING EDGES INTO OUTLINES ────────────────────────────────────

const LINK_CM = 1e-3; // edge ends this close are the same point
const CELL_CM = 1e-2; // squares of the grid in which they are looked up
const BRIDGE_CM = 0.3; // gap that even a very short piece may close
const MIN_AREA_CM2 = 2e-3; // specks smaller than this are dropped

// Scratch tables, grown when needed.
let head = new Int32Array(1024);
let next = new Int32Array(1024);

function linkEdges(edges: number[]): Outline[] {
  const count = edges.length / 4;
  if (count === 0) return [];

  // Hash every edge end by position. An end is edge × 2, plus 1 for its far end.
  let size = 1024;
  while (size < count * 4) size *= 2;
  if (head.length < size) head = new Int32Array(size);
  if (next.length < count * 2) next = new Int32Array(count * 4);
  head.fill(-1, 0, size);
  const cell = (a: number, b: number) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & (size - 1);
  for (let end = 0; end < count * 2; end++) {
    const k = cell(Math.floor(edges[end * 2] / CELL_CM), Math.floor(edges[end * 2 + 1] / CELL_CM));
    next[end] = head[k];
    head[k] = end;
  }

  const used = new Uint8Array(count);
  /**
   * The nearest unused edge end at this point. One that runs the other way only
   * counts when there is nothing else: that piece of the model is inside out.
   */
  const findEnd = (u: number, v: number, wanted: 0 | 1) => {
    let pick = -1;
    let best = LINK_CM;
    let other = -1;
    // The point can lie at the side of its square, so look across the line too.
    const lastA = Math.floor((u + LINK_CM) / CELL_CM);
    const lastB = Math.floor((v + LINK_CM) / CELL_CM);
    for (let a = Math.floor((u - LINK_CM) / CELL_CM); a <= lastA; a++) {
      for (let b = Math.floor((v - LINK_CM) / CELL_CM); b <= lastB; b++) {
        for (let end = head[cell(a, b)]; end !== -1; end = next[end]) {
          if (used[end >> 1]) continue;
          const gap = Math.max(Math.abs(edges[end * 2] - u), Math.abs(edges[end * 2 + 1] - v));
          if (gap > best) continue;
          if ((end & 1) !== wanted) {
            other = end;
            continue;
          }
          if (gap === 0) return end;
          best = gap;
          pick = end;
        }
      }
    }
    return pick === -1 ? other : pick;
  };

  /** Follows edges away from (u, v). Returns how many ran the expected way, net. */
  const follow = (u: number, v: number, forward: boolean, line: number[]) => {
    let agree = 0;
    for (;;) {
      const end = findEnd(u, v, forward ? 0 : 1);
      if (end === -1) return agree;
      const edge = end >> 1;
      used[edge] = 1;
      agree += ((end & 1) === 0) === forward ? 1 : -1;
      const far = edge * 4 + ((end & 1) === 0 ? 2 : 0);
      u = edges[far];
      v = edges[far + 1];
      line.push(u, v);
    }
  };

  const outlines: Outline[] = [];
  const keep = (outline: Outline) => {
    const size = outline.closed ? Math.abs(outline.area) / MIN_AREA_CM2 : outline.length / 0.3;
    if (size >= 1) outlines.push(outline);
  };
  // Lines that don't come back to their start.
  const walls: Outline[] = [];
  for (let i = 0; i < count; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const ahead: number[] = [edges[i * 4], edges[i * 4 + 1], edges[i * 4 + 2], edges[i * 4 + 3]];
    let agree = 1 + follow(ahead[2], ahead[3], true, ahead);
    const n = ahead.length;
    const meets =
      Math.abs(ahead[0] - ahead[n - 2]) <= LINK_CM && Math.abs(ahead[1] - ahead[n - 1]) <= LINK_CM;
    if (meets && n > 6) {
      ahead.length = n - 2;
      keep(measure(ahead, true, agree));
      continue;
    }
    const behind: number[] = [];
    agree += follow(ahead[0], ahead[1], false, behind);
    const points: number[] = [];
    for (let k = behind.length - 2; k >= 0; k -= 2) points.push(behind[k], behind[k + 1]);
    for (const value of ahead) points.push(value);
    walls.push(measure(points, false, agree));
  }

  // They end at an opening: an open tube cut lengthwise leaves two separate walls,
  // and a heart chamber cut through its valve an outside and an inside. The solid is
  // on the left of each, so the end of one faces the start of another, or its own.
  // Go round from wall to wall to close the shape, and take the shortest gaps first,
  // so that no line is led across an opening.
  const gaps: { from: number; to: number; gap: number }[] = [];
  walls.forEach((wall, from) => {
    walls.forEach((other, to) => {
      const gap = gapBetween(wall, other);
      const most = Math.max(BRIDGE_CM, Math.min(wall.length, other.length));
      if (from === to || gap <= most) gaps.push({ from, to, gap });
    });
  });
  gaps.sort((a, b) => a.gap - b.gap);
  const follower = new Map<number, number>();
  const led = new Set<number>();
  for (const { from, to } of gaps) {
    if (follower.has(from) || led.has(to)) continue;
    follower.set(from, to);
    led.add(to);
  }

  // Begin with the walls that no other leads to.
  const order = walls.map((_, i) => i).sort((a, b) => Number(led.has(a)) - Number(led.has(b)));
  const placed = new Set<number>();
  for (const first of order) {
    const round: Outline[] = [];
    for (let i: number | undefined = first; i !== undefined && !placed.has(i); i = follower.get(i)) {
      placed.add(i);
      round.push(walls[i]);
    }
    if (round.length === 0) continue;
    const loop = measure(round.flatMap((wall) => wall.points), false, 1);
    const open = round.reduce((sum, wall, i) => sum + gapBetween(wall, round[(i + 1) % round.length]), 0);
    // A thin sheet has ends that are almost its whole length apart, and stays a line.
    loop.closed = open < (loop.area > 0 ? 0.6 : 0.25) * loop.length;
    if (loop.closed) uncross(loop).forEach(keep);
    else round.forEach(keep);
  }
  return outlines;
}

/**
 * Where two pieces of a part overlap, the line round both crosses itself, and a
 * shape like that can't be filled. Cuts it into loops that don't.
 */
function uncross(outline: Outline): Outline[] {
  const loops: Outline[] = [];
  const todo = [{ p: outline.points, from: 0 }];
  for (let next = todo.pop(); next; next = todo.pop()) {
    const { p, from } = next;
    const crossing = findCrossing(p, from);
    if (crossing) {
      const { first, second, u, v } = crossing;
      todo.push({ p: [u, v, ...p.slice(first + 2, second + 2)], from: 0 });
      todo.push({ p: [...p.slice(0, first + 2), u, v, ...p.slice(second + 2)], from: first });
    } else {
      loops.push(measure(p, true, 1));
    }
  }
  return loops;
}

/** The first place where a ring of points crosses itself, looking from one of its edges on. */
function findCrossing(p: number[], from: number) {
  const n = p.length;
  for (let first = from; first < n - 4; first += 2) {
    const au = p[first];
    const av = p[first + 1];
    const bu = p[first + 2];
    const bv = p[first + 3];
    const minU = Math.min(au, bu);
    const maxU = Math.max(au, bu);
    const minV = Math.min(av, bv);
    const maxV = Math.max(av, bv);
    // The last edge, back to the start, touches the first one.
    for (let second = first + 4; second < (first === 0 ? n - 2 : n); second += 2) {
      const cu = p[second];
      const cv = p[second + 1];
      const du = p[second + 2 < n ? second + 2 : 0];
      const dv = p[second + 2 < n ? second + 3 : 1];
      if (cu > maxU ? du > maxU : cu < minU && du < minU) continue;
      if (cv > maxV ? dv > maxV : cv < minV && dv < minV) continue;
      const sideC = (bu - au) * (cv - av) - (bv - av) * (cu - au);
      const sideD = (bu - au) * (dv - av) - (bv - av) * (du - au);
      const sideA = (du - cu) * (av - cv) - (dv - cv) * (au - cu);
      const sideB = (du - cu) * (bv - cv) - (dv - cv) * (bu - cu);
      if (sideC * sideD >= 0 || sideA * sideB >= 0) continue;
      const share = sideA / (sideA - sideB);
      return { first, second, u: au + (bu - au) * share, v: av + (bv - av) * share };
    }
  }
  return null;
}

/** Distance from the end of one outline to the start of another, or of itself. */
function gapBetween({ points: from }: Outline, { points: to }: Outline): number {
  return Math.hypot(to[0] - from[from.length - 2], to[1] - from[from.length - 1]);
}

function reversePoints(points: number[]): number[] {
  const out: number[] = [];
  for (let i = points.length - 2; i >= 0; i -= 2) out.push(points[i], points[i + 1]);
  return out;
}

function measure(points: number[], closed: boolean, agree: number): Outline {
  // Most edges ran backwards: turn the outline round so the solid is on its left.
  const p = agree < 0 ? reversePoints(points) : points;
  let area = 0;
  let length = 0;
  let minU = Infinity;
  let minV = Infinity;
  let maxU = -Infinity;
  let maxV = -Infinity;
  const n = p.length;
  for (let i = 0; i < n; i += 2) {
    const u = p[i];
    const v = p[i + 1];
    const j = i + 2 < n ? i + 2 : 0;
    area += u * p[j + 1] - p[j] * v;
    if (j !== 0 || closed) length += Math.hypot(p[j] - u, p[j + 1] - v);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  return { points: p, closed, area: area / 2, length, minU, minV, maxU, maxV };
}

/**
 * Outlines where the plane cuts one body part, which may be several meshes. With
 * `lids`, the open ends of a tube are closed first.
 */
export function cutPart(meshes: THREE.Mesh[], axis: Axis, at: number, lids = false): Outline[] {
  const edges: number[] = [];
  for (const mesh of meshes) cutMesh(mesh, axis, at, edges, lids);
  return linkEdges(edges);
}

// ─── FILLING ────────────────────────────────────────────────────────

/** Even-odd test: is the point inside this outline? */
export function isInside(outline: Outline, u: number, v: number): boolean {
  if (u < outline.minU || u > outline.maxU || v < outline.minV || v > outline.maxV) return false;
  const p = outline.points;
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if (p[i + 1] > v !== p[j + 1] > v) {
      const at = ((p[j] - p[i]) * (v - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i];
      if (u < at) inside = !inside;
    }
  }
  return inside;
}

/**
 * True when an outline lies inside another one. Lines that end at an opening are
 * closed straight across it, so near there a single point can be on either side.
 */
function isWithin(inner: Outline, outer: Outline): boolean {
  const p = inner.points;
  const check = (share: number) => {
    const i = Math.floor((p.length / 2) * share) * 2;
    return isInside(outer, p[i], p[i + 1]);
  };
  const early = check(0.25);
  return early === check(0.75) ? early : check(0.5);
}

/** The same outline, run the way its role needs: outer edges positive, holes negative. */
function facing(outline: Outline, positive: boolean): Outline {
  if (outline.area > 0 === positive) return outline;
  return { ...outline, points: reversePoints(outline.points), area: -outline.area };
}

/** Groups outlines into filled areas, working out which ones are holes. */
export function findSolids(outlines: Outline[]): Solid[] {
  const closed = outlines
    .filter((o) => o.closed)
    .sort((a, b) => Math.abs(b.area) - Math.abs(a.area));
  const solids: Solid[] = [];
  // For every outline: the solid it belongs to, and whether it is a hole in it.
  const placed: { outline: Outline; solid: Solid; hole: boolean }[] = [];
  for (const outline of closed) {
    let parent: (typeof placed)[number] | null = null;
    for (let i = placed.length - 1; i >= 0; i--) {
      if (isWithin(outline, placed[i].outline)) {
        parent = placed[i];
        break;
      }
    }
    // A hole runs the opposite way to the outer edge around it. One that runs
    // the same way is a second solid overlapping the first.
    const opposite = parent !== null && outline.area > 0 !== parent.outline.area > 0;
    if (parent && !parent.hole && opposite) {
      parent.solid.holes.push(facing(outline, false));
      placed.push({ outline, solid: parent.solid, hole: true });
    } else {
      const solid: Solid = { outer: facing(outline, true), holes: [] };
      solids.push(solid);
      placed.push({ outline, solid, hole: false });
    }
  }
  return solids;
}

/** True when the point lies on the solid, not in one of its holes. */
export function covers(solid: Solid, u: number, v: number): boolean {
  return isInside(solid.outer, u, v) && !solid.holes.some((hole) => isInside(hole, u, v));
}

/** Flat triangles for many cut faces, gathered in one mesh. */
export interface FlatMesh {
  /** u, v for each point. */
  points: number[];
  /** How far inside its outline each point is, in cm. */
  depths: number[];
  /** Three points for each triangle. */
  indices: number[];
}

/** Depth given to the middle of a face, well away from its outline. */
export const DEEP = 10;

export function addFill(solid: Solid, out: FlatMesh): void {
  const toVectors = (outline: Outline) => {
    const list: THREE.Vector2[] = [];
    for (let i = 0; i < outline.points.length; i += 2) {
      list.push(new THREE.Vector2(outline.points[i], outline.points[i + 1]));
    }
    return list;
  };
  const outer = toVectors(solid.outer);
  const holes = solid.holes.map(toVectors);
  // Drops repeated end points from the lists, so number the points afterwards.
  const faces = THREE.ShapeUtils.triangulateShape(outer, holes);
  const first = out.depths.length;
  for (const ring of [outer, ...holes]) {
    for (const point of ring) {
      out.points.push(point.x, point.y);
      out.depths.push(DEEP);
    }
  }
  for (const [a, b, c] of faces) out.indices.push(first + a, first + b, first + c);
}

/**
 * Adds a band of even width along an outline, on its solid side. It carries the
 * depth from the outline inwards, for drawing the line around a part and the
 * hard outer layer of a bone.
 */
export function addRim(outline: Outline, width: number, out: FlatMesh): void {
  const p = outline.points;
  const n = p.length / 2;
  if (n < 2) return;
  const first = out.depths.length;
  for (let i = 0; i < n; i++) {
    const prev = outline.closed ? (i + n - 1) % n : Math.max(0, i - 1);
    const after = outline.closed ? (i + 1) % n : Math.min(n - 1, i + 1);
    const u = p[i * 2];
    const v = p[i * 2 + 1];
    let au = u - p[prev * 2];
    let av = v - p[prev * 2 + 1];
    let bu = p[after * 2] - u;
    let bv = p[after * 2 + 1] - v;
    const al = Math.hypot(au, av);
    const bl = Math.hypot(bu, bv);
    if (al > 0) {
      au /= al;
      av /= al;
    }
    if (bl > 0) {
      bu /= bl;
      bv /= bl;
    }
    // At a loose end there is only one edge to follow.
    if (al === 0) {
      au = bu;
      av = bv;
    } else if (bl === 0) {
      bu = au;
      bv = av;
    }
    // Average of the two edges' left-hand normals, stretched at corners so the
    // band keeps its width, but never by more than half as much again.
    let nu = -(av + bv);
    let nv = au + bu;
    const nl = Math.hypot(nu, nv) || 1;
    nu /= nl;
    nv /= nl;
    const stretch = Math.min(1.5, 1 / Math.max(0.1, au * nv - av * nu));
    out.points.push(u, v, u + nu * width * stretch, v + nv * width * stretch);
    out.depths.push(0, width);
  }
  const last = outline.closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = first + i * 2;
    const b = first + ((i + 1) % n) * 2;
    out.indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
}
