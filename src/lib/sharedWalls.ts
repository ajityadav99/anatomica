import type { BodyPart } from './bodyParts';
import { cutMesh, DEEP, type Axis, type FlatMesh } from './meshSection';

/**
 * ANATOMICA — cut faces that several parts share
 *
 * The heart's chambers have common walls, so the cross-section view paints them
 * as one face. This finds out which chamber each point of that face belongs to,
 * so that each can still have its own colour.
 */

/** One number for a place in the plane, exact to a ten-thousandth of a millimetre. */
const placeOf = (u: number, v: number) => Math.round(u * 1e5) * 1e8 + Math.round(v * 1e5);

export class WallOwners {
  /** For every point of the faces: which of the parts that share the face it belongs to. */
  readonly owners: number[] = [];
  private readonly onEdge = new Map<number, number>();

  constructor(parts: BodyPart[], axis: Axis, at: number) {
    parts.forEach((part, owner) => {
      const edges: number[] = [];
      for (const mesh of part.meshes) cutMesh(mesh, axis, at, edges);
      for (let i = 0; i < edges.length; i += 2) this.onEdge.set(placeOf(edges[i], edges[i + 1]), owner);
    });
  }

  /** Finds the owners of the points added since the last call. */
  addNew({ points, depths }: FlatMesh, isShared: boolean): void {
    // Only the inner side of the band is not on an edge. Each of its points
    // comes right after the edge point that it was measured from.
    let owner = 0;
    for (let i = this.owners.length; i < depths.length; i++) {
      if (isShared) owner = this.onEdge.get(placeOf(points[i * 2], points[i * 2 + 1])) ?? owner;
      this.owners.push(owner);
    }
  }
}

type Place = [u: number, v: number];

const LONG_CM = 1.5; // longer triangles are halved

const middleOf = ([a, b, c]: Place[]): Place => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];

/**
 * Splits the triangles that reach from one part to another, so that their colours
 * meet in a clean line: there the edges of both parts are equally far away. Call
 * it on a new filling, with the first point and the first index that it added.
 */
export function splitAtBorders(flat: FlatMesh, firstPoint: number, firstIndex: number, owners: number[]): void {
  const { points, depths, indices } = flat;
  const edgePoints = depths.length;
  const placeAt = (i: number): Place => [points[i * 2], points[i * 2 + 1]];

  const nearestOwner = ([u, v]: Place) => {
    let nearest = firstPoint;
    let best = Infinity;
    // Most edge points are only a millimetre or two apart, so every third one will do.
    for (let i = firstPoint; i < edgePoints; i += 3) {
      const far = (points[i * 2] - u) ** 2 + (points[i * 2 + 1] - v) ** 2;
      if (far < best) {
        best = far;
        nearest = i;
      }
    }
    return owners[nearest];
  };

  /** The distance between two points, squared. */
  const distance2 = (a: number, b: number) =>
    (points[a * 2] - points[b * 2]) ** 2 + (points[a * 2 + 1] - points[b * 2 + 1]) ** 2;

  const addPoint = ([u, v]: Place, owner: number): number => {
    points.push(u, v);
    depths.push(DEEP);
    owners.push(owner);
    return depths.length - 1;
  };

  // The triangles on both sides of an edge have to be split at the same place, or
  // a hairline gap could show between them. So remember each place.
  const edgeOf = (a: number, b: number) => Math.min(a, b) * 1e7 + Math.max(a, b);
  const halves = new Map<number, number>();
  const borders = new Map<number, Place>();

  /** The point halfway along an edge. */
  const findHalf = (a: number, b: number): number => {
    const edge = edgeOf(a, b);
    let half = halves.get(edge);
    if (half === undefined) {
      const middle: Place = [(points[a * 2] + points[b * 2]) / 2, (points[a * 2 + 1] + points[b * 2 + 1]) / 2];
      half = addPoint(middle, nearestOwner(middle));
      halves.set(edge, half);
    }
    return half;
  };

  /** On the way from one point to another: where its own part's wall ends. */
  const findBorder = (from: number, to: number): Place => {
    const edge = edgeOf(from, to);
    const known = borders.get(edge);
    if (known) return known;
    let [u, v] = placeAt(from);
    let stepU = points[to * 2] - u;
    let stepV = points[to * 2 + 1] - v;
    for (let i = 0; i < 6; i++) {
      stepU /= 2;
      stepV /= 2;
      if (nearestOwner([u + stepU, v + stepV]) !== owners[from]) continue;
      u += stepU;
      v += stepV;
    }
    const border: Place = [u + stepU / 2, v + stepV / 2];
    borders.set(edge, border);
    return border;
  };

  /** Adds a piece with straight sides, all in the colour of one part. */
  const addPiece = (owner: number, corners: Place[]) => {
    const [first] = corners.map((corner) => addPoint(corner, owner));
    for (let i = 2; i < corners.length; i++) indices.push(first, first + i - 1, first + i);
  };

  const triangles = indices.splice(firstIndex);
  while (triangles.length > 0) {
    const corners = triangles.splice(-3);
    const sides = corners.map((corner, i) => distance2(corner, corners[(i + 1) % 3]));
    const longest = sides.indexOf(Math.max(...sides));
    if (sides[longest] > LONG_CM ** 2) {
      // It can pass through the wall of a part that none of its corners is in.
      const [a, b, c] = [0, 1, 2].map((i) => corners[(longest + i) % 3]);
      const half = findHalf(a, b);
      triangles.push(a, half, c, half, b, c);
      continue;
    }
    const [x, y, z] = corners.map((corner) => owners[corner]);
    if (x === y && y === z) {
      indices.push(...corners);
      continue;
    }
    if (x !== y && y !== z && z !== x) {
      // Three parts meet here. Each gets its own corner, up to the middle.
      const ends = corners.map((corner, i) => findBorder(corner, corners[(i + 1) % 3]));
      const middle = middleOf(ends);
      corners.forEach((corner, i) =>
        addPiece(owners[corner], [placeAt(corner), ends[i], middle, ends[(i + 2) % 3]]),
      );
      continue;
    }
    // Corner c is in one part, a and b are in the other: cut c off.
    const alone = x === y ? 2 : y === z ? 0 : 1;
    const [c, a, b] = [0, 1, 2].map((i) => corners[(alone + i) % 3]);
    const p = findBorder(a, c);
    const q = findBorder(b, c);
    addPiece(owners[c], [placeAt(c), p, q]);
    addPiece(owners[a], [placeAt(a), placeAt(b), q, p]);
  }
}
