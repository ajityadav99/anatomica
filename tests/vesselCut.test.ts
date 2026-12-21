import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BodyCut } from '@/lib/bodyCut';
import { CUT_PLANES } from '@/lib/cutPlanes';

/** Sizes in cm. The tube runs up and down, and is open at both ends, like the models of the vessels. */
interface Tube {
  radius: number;
  length: number;
  /** Where its middle is. */
  x: number;
  y: number;
}

/** One vessel made of these tubes, as the app shows it. */
function sceneWith(tubes: Tube[]): THREE.Scene {
  const shapes = tubes.map(({ radius, length, x, y }) => {
    const shape = new THREE.CylinderGeometry(radius, radius, length, 64, 3, true).translate(x, y, 0);
    shape.deleteAttribute('uv');
    return mergeVertices(shape); // joins the two sides of the seam that runs along it
  });
  const vessel = new THREE.Mesh(mergeGeometries(shapes), new THREE.MeshStandardMaterial());
  vessel.userData.vesselId = 'pulmonary_trunk';
  const group = new THREE.Group();
  group.name = 'circulatory-system';
  group.add(vessel);
  return new THREE.Scene().add(group);
}

/** Cuts the vessel lengthwise through its middle and points at places all over it. */
function faults(tubes: Tube[]): string[] {
  const cut = new BodyCut();
  const { from, to } = CUT_PLANES.coronal;
  cut.update(sceneWith(tubes), { plane: 'coronal', depth: (0 - from) / (to - from), flipped: false, xray: false });

  const found: string[] = [];
  for (let x = -3.95; x < 4; x += 0.1) {
    for (let y = -3.95; y < 4; y += 0.1) {
      const isInside = tubes.some((t) => Math.abs(x - t.x) < t.radius && Math.abs(y - t.y) < t.length / 2);
      const ray = new THREE.Ray(new THREE.Vector3(x, y, 30), new THREE.Vector3(0, 0, -1));
      const isPainted = cut.adjustHits([], ray).length > 0;
      if (isPainted !== isInside) found.push(`${x.toFixed(2)}, ${y.toFixed(2)} is ${isPainted ? '' : 'not '}painted`);
    }
  }
  return found;
}

test('a long vessel cut lengthwise is solid', () => {
  assert.deepEqual(faults([{ radius: 0.5, length: 6, x: 0, y: 0 }]), []);
});

test('a vessel that is wider than it is long is solid too', () => {
  assert.deepEqual(faults([{ radius: 1.5, length: 2, x: 0, y: 0 }]), []);
});

test('two tubes that run into each other are each solid, with nothing painted beside them', () => {
  // The end of one tube's wall is closer to the other tube than to its own second wall.
  const fork = [{ radius: 1, length: 4, x: -0.8, y: 0.5 }, { radius: 1, length: 4, x: 0.8, y: -0.5 }];
  assert.deepEqual(faults(fork), []);
});
