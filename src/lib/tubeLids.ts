import * as THREE from 'three';

/**
 * ANATOMICA — lids for open tubes
 *
 * The models of the vessels are tubes, open at both ends. A cut that runs through
 * an end gives loose lines, and which of them belong together would be a guess.
 * With a lid over every end, a cut always gives closed shapes.
 */

type Edge = [from: number, to: number];

const cache = new WeakMap<THREE.BufferGeometry, Uint32Array>();

/** The triangles of a mesh, followed by the ones that make its lids. */
export function withLids(geometry: THREE.BufferGeometry): ArrayLike<number> | null {
  if (!geometry.index) return null;
  let all = cache.get(geometry);
  if (!all) {
    const triangles = geometry.index.array;
    const lids = makeLids(geometry.getAttribute('position'), triangles);
    all = new Uint32Array(triangles.length + lids.length);
    all.set(triangles);
    all.set(lids, triangles.length);
    cache.set(geometry, all);
  }
  return all;
}

type Points = ReturnType<THREE.BufferGeometry['getAttribute']>;

function makeLids(position: Points, triangles: ArrayLike<number>): number[] {
  // Points can share a place, so edges are compared by place.
  const place = (i: number) => `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;

  // Each edge of an opening, by the place where it begins.
  const openings = new Map<string, Edge>();
  for (const edge of findOpenEdges(position.count, triangles, place)) openings.set(place(edge[0]), edge);

  // Go round each opening, with a triangle from its first point to every edge.
  const lids: number[] = [];
  for (const [first, [hub]] of openings) {
    let at = first;
    for (let edge = openings.get(at); edge; edge = openings.get(at)) {
      openings.delete(at);
      lids.push(hub, edge[1], edge[0]);
      at = place(edge[1]);
    }
  }
  return lids;
}

/** The edges that have a triangle on one side only. */
function findOpenEdges(
  pointCount: number,
  triangles: ArrayLike<number>,
  place: (point: number) => string,
): Iterable<Edge> {
  // Looking up every edge would be slow, so first rule out most points. Going round a
  // point, each neighbour is the next corner of one triangle and the last corner of
  // another, which adds up to zero unless there is an opening.
  const sums = new Int32Array(pointCount);
  for (let t = 0; t < triangles.length; t += 3) {
    const a = triangles[t];
    const b = triangles[t + 1];
    const c = triangles[t + 2];
    sums[a] += b - c;
    sums[b] += c - a;
    sums[c] += a - b;
  }

  const open = new Map<string, Edge>();
  for (let i = 0; i < triangles.length; i++) {
    const from = triangles[i];
    const to = triangles[i % 3 === 2 ? i - 2 : i + 1];
    if (sums[from] === 0 || sums[to] === 0) continue;
    const start = place(from);
    const end = place(to);
    // Two triangles that share an edge go along it in opposite directions.
    if (start !== end && !open.delete(`${end} ${start}`)) open.set(`${start} ${end}`, [from, to]);
  }
  return open.values();
}
