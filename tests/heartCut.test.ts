import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { before, test } from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import * as THREE from 'three';
import { AT_POSITION, AT_SCALE } from '@/components/anatomicaTransforms';
import { BodyCut } from '@/lib/bodyCut';
import { CUT_PLANES, type CutPlane } from '@/lib/cutPlanes';
import { addFill, cutMesh, cutPart, findSolids, type Axis, type FlatMesh } from '@/lib/meshSection';
import { partId } from '@/lib/partNames';

const CHAMBERS = ['right_atrium', 'right_ventricle', 'left_atrium', 'left_ventricle'];

type Place = [x: number, y: number, z: number];

// Places that a cut goes through, in cm as the app shows the heart: the middle
// of the chambers, and of the wall of each.
const CUTS: { plane: CutPlane; hollows: Place[]; walls: Record<string, Place> }[] = [
  {
    plane: 'transverse',
    hollows: [[-1.8, 37, 1.1], [1.3, 37, 5.4], [4, 37, 1.8]],
    walls: {
      right_atrium: [-1.7, 37, 5.8],
      right_ventricle: [3.9, 37, 4.9],
      left_atrium: [-1.9, 37, -2.2],
      left_ventricle: [6.7, 37, 4.9],
    },
  },
  {
    plane: 'transverse',
    hollows: [[0.9, 34, 4.7], [5.2, 34, 2.3]],
    walls: {
      right_atrium: [-2.2, 34, 3.2],
      right_ventricle: [3.2, 34, 3.75],
      left_ventricle: [3.4, 34, -0.9],
    },
  },
  {
    plane: 'coronal',
    hollows: [[-0.8, 36, 2.5], [4.3, 40.5, 2.5], [4.5, 36.1, 2.5]],
    walls: {
      right_atrium: [-3, 34.6, 2.5],
      right_ventricle: [1.7, 33.7, 2.5],
      left_atrium: [5.3, 40.2, 2.5],
      left_ventricle: [4.7, 32.1, 2.5],
    },
  },
  {
    plane: 'sagittal',
    hollows: [[4, 39.3, -0.7], [4, 35.7, 1.9]],
    walls: { right_ventricle: [4, 39.2, 6.3], left_atrium: [4, 38.3, -1.4], left_ventricle: [4, 32.2, 2.3] },
  },
];

const scene = new THREE.Scene();
const chambers = new Map<string, THREE.Mesh>();
const red = new THREE.MeshStandardMaterial({ color: 'red' });
const blue = new THREE.MeshStandardMaterial({ color: 'blue' });

before(async () => {
  const draco = createRequire(import.meta.url)('draco3dgltf');
  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule() });
  const model = await io.read('public/models/circulatory/heart.glb');

  const group = new THREE.Group();
  group.name = 'circulatory-system';
  group.scale.set(...AT_SCALE);
  group.position.set(...AT_POSITION);
  scene.add(group);
  for (const node of model.getRoot().listNodes()) {
    const id = partId(node.getName());
    const shape = node.getMesh()?.listPrimitives()[0];
    if (!shape || !CHAMBERS.includes(id)) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shape.getAttribute('POSITION')!.getArray()!), 3));
    geometry.setIndex([...shape.getIndices()!.getArray()!]);
    const mesh = new THREE.Mesh(geometry, red);
    mesh.userData.vesselId = id;
    node.getWorldMatrix().forEach((value, i) => (mesh.matrix.elements[i] = value));
    mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
    group.add(mesh);
    chambers.set(id, mesh);
  }
});

/** Cuts the heart where these places are. */
function cutThrough(cut: BodyCut, plane: CutPlane, place: Place) {
  const { axis, from, to } = CUT_PLANES[plane];
  cut.update(scene, { plane, depth: (place[axis] - from) / (to - from), flipped: false, xray: false });
}

/** The chamber that a pointer finds on the cut. */
function chamberAt(cut: BodyCut, plane: CutPlane, place: Place): string | null {
  const away = new THREE.Vector3().setComponent(CUT_PLANES[plane].axis, 1);
  const ray = new THREE.Ray(new THREE.Vector3(...place).addScaledVector(away, 30), away.clone().negate());
  return cut.adjustHits([], ray)[0]?.object.userData.vesselId ?? null;
}

test('a cut through the heart shows solid walls around open chambers', () => {
  const cut = new BodyCut();
  for (const { plane, hollows, walls } of CUTS) {
    cutThrough(cut, plane, hollows[0]);
    for (const place of hollows) assert.equal(chamberAt(cut, plane, place), null, `${plane}, open at ${place}`);
    for (const [chamber, place] of Object.entries(walls)) {
      assert.equal(chamberAt(cut, plane, place), chamber, `${plane}, wall at ${place}`);
    }
  }
});

/** Area of the wall in a cut, straight from its edges: they need not be joined into outlines. */
function wallArea(edges: number[], u: number, v: number): number {
  let area = 0;
  for (let i = 0; i < edges.length; i += 4) {
    area += (edges[i] - u) * (edges[i + 3] - v) - (edges[i + 2] - u) * (edges[i + 1] - v);
  }
  return area / 2;
}

function paintedArea({ points, indices }: FlatMesh): number {
  let area = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = indices.slice(t, t + 3).map((i) => i * 2);
    const bu = points[b] - points[a];
    const bv = points[b + 1] - points[a + 1];
    area += Math.abs(bu * (points[c + 1] - points[a + 1]) - bv * (points[c] - points[a]));
  }
  return area / 2;
}

test('a cut at any depth paints the walls of the heart, and no hollow', () => {
  const meshes = [...chambers.values()];
  const box = new THREE.Box3().setFromObject(scene);
  const middle = box.getCenter(new THREE.Vector3());
  const faults: string[] = [];
  for (const axis of [0, 1, 2] as Axis[]) {
    for (let at = box.min.getComponent(axis); at < box.max.getComponent(axis); at += 0.01) {
      const edges: number[] = [];
      for (const mesh of meshes) cutMesh(mesh, axis, at, edges);
      const flat: FlatMesh = { points: [], depths: [], indices: [] };
      for (const solid of findSolids(cutPart(meshes, axis, at))) addFill(solid, flat);
      const wall = wallArea(edges, middle.getComponent((axis + 1) % 3), middle.getComponent((axis + 2) % 3));
      const painted = paintedArea(flat);
      // Where a chamber is open, the edges alone give its area to a few square centimetres.
      if (Math.abs(painted - wall) > 6) {
        faults.push(`${'xyz'[axis]} ${at.toFixed(2)}: ${wall.toFixed(0)} cm2 of wall, ${painted.toFixed(0)} painted`);
      }
    }
  }
  assert.deepEqual(faults, []);
});

/** How much a place on the cut has the colour of the chosen chamber, from 0 to 1. */
function blueAt(cut: BodyCut, plane: CutPlane, place: Place): number {
  const { axis } = CUT_PLANES[plane];
  const { geometry } = cut.group.children[0] as THREE.Mesh;
  const { position, tint } = geometry.attributes;
  const index = geometry.index!;
  const spot = new THREE.Vector3(place[(axis + 1) % 3], place[(axis + 2) % 3], 0);
  const triangle = new THREE.Triangle();
  const share = new THREE.Vector3();
  // Later triangles are painted over earlier ones.
  for (let t = index.count - 3; t >= 0; t -= 3) {
    const [a, b, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    triangle.setFromAttributeAndIndices(position as THREE.BufferAttribute, a, b, c);
    if (!triangle.getBarycoord(spot, share) || Math.min(share.x, share.y, share.z) < 0) continue;
    return share.x * tint.getZ(a) + share.y * tint.getZ(b) + share.z * tint.getZ(c);
  }
  return NaN;
}

test('a chosen chamber colours its own wall, and none of the others', () => {
  const cut = new BodyCut();
  for (const chosen of CHAMBERS) {
    chambers.get(chosen)!.material = blue;
    for (const { plane, walls } of CUTS) {
      cutThrough(cut, plane, Object.values(walls)[0]);
      for (const [chamber, place] of Object.entries(walls)) {
        const share = blueAt(cut, plane, place);
        const message = `${chosen} chosen, ${plane}: ${chamber} has ${Math.round(share * 100)}% of its colour`;
        assert.ok(chamber === chosen ? share > 0.9 : share < 0.1, message);
      }
    }
    chambers.get(chosen)!.material = red;
  }
});
