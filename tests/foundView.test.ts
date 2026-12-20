import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { Glow, PartWatch, bestView, findParts, slideAside } from '@/lib/foundView';

// ─── Finding the parts in the scene ─────────────────────────────────

const mesh = (userData = {}) => {
  const it = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  it.userData = userData;
  return it;
};

test('finds every visible mesh of a part, in its own system only', () => {
  const scene = new THREE.Scene();
  const left = mesh({ digestiveId: 'liver' });
  const right = mesh({ digestiveId: 'liver' });
  const hidden = mesh({ digestiveId: 'liver' });
  hidden.visible = false;
  scene.add(left, right, hidden, mesh({ digestiveId: 'stomach' }), mesh({ endocrineId: 'liver' }));
  assert.deepEqual([...findParts(scene, 'digestive', ['liver'])], [['liver', [left, right]]]);
});

test('finds the pieces of a bone, whose name is on the group round them', () => {
  const scene = new THREE.Scene();
  const bone = new THREE.Group();
  bone.userData.boneId = 'femur_l';
  const pieces = [mesh(), mesh()];
  bone.add(...pieces);
  scene.add(bone);
  assert.deepEqual([...findParts(scene, 'skeletal', ['femur_l', 'femur_r'])], [['femur_l', pieces]]);
});

// ─── Waiting for the parts to turn up ───────────────────────────────

const BOTH = ['kidney_l', 'kidney_r'];

/** Lets time go by, ten looks at the scene a second. */
const wait = (seconds: number, watch: PartWatch, scene: THREE.Object3D, ids = BOTH, move = () => {}) => {
  for (let i = 0; i < seconds * 10; i++) {
    move();
    watch.update(scene, ids, 0.1);
  }
};

test('waits until every part of a structure is there', () => {
  const scene = new THREE.Scene();
  const watch = new PartWatch('urinary');
  wait(2, watch, scene);
  scene.add(mesh({ urinaryId: 'kidney_l' }));
  wait(2, watch, scene);
  assert.equal(watch.state, 'loading');
  scene.add(mesh({ urinaryId: 'kidney_r' }));
  wait(1, watch, scene);
  assert.equal(watch.state, 'here');
  assert.deepEqual(watch.meshes, scene.children);
});

test('settles for what is there if the rest never comes', () => {
  const scene = new THREE.Scene();
  scene.add(mesh({ urinaryId: 'kidney_l' }));
  const watch = new PartWatch('urinary');
  wait(30, watch, scene);
  assert.equal(watch.state, 'here');
});

test('says so when nothing comes for long, and still notices it later', () => {
  const scene = new THREE.Scene();
  const watch = new PartWatch('urinary');
  wait(60, watch, scene);
  assert.equal(watch.state, 'slow');
  scene.add(mesh({ urinaryId: 'kidney_l' }), mesh({ urinaryId: 'kidney_r' }));
  wait(1, watch, scene);
  assert.equal(watch.state, 'here');
});

test('waits for a part that is still growing into its place', () => {
  // The magnified neuron stands beside the body, but starts as a dot at its feet.
  const scene = new THREE.Scene();
  const inset = new THREE.Group();
  const axon = mesh({ neuronId: 'axon' });
  axon.position.set(95, 30, 0);
  scene.add(inset.add(axon));
  inset.scale.setScalar(0.01);
  const watch = new PartWatch('neuron');
  for (let i = 0; i < 100 && watch.state !== 'here'; i++) {
    inset.scale.setScalar(Math.min(1, inset.scale.x + 0.05));
    watch.update(scene, ['axon'], 0.05);
  }
  assert.equal(watch.state, 'here');
  assert.ok(Math.abs(watch.box.getCenter(new THREE.Vector3()).x - 95) < 2, `at ${watch.box.min.x} cm`);
});

test('a part that moves with the breathing counts as being in its place', () => {
  const scene = new THREE.Scene();
  const lungs = new THREE.Group();
  const lung = mesh({ respiratoryId: 'right_lung' });
  lung.position.set(0, 140, 0);
  scene.add(lungs.add(lung));
  const watch = new PartWatch('respiratory');
  let time = 0;
  wait(1, watch, scene, ['right_lung'], () => {
    time += 0.1;
    lungs.scale.setScalar(1 + 0.012 * Math.sin((time * Math.PI) / 3));
  });
  assert.equal(watch.state, 'here');
});

test('tells when other meshes are there than before, also later on', () => {
  const scene = new THREE.Scene();
  const [left, right] = [mesh({ urinaryId: 'kidney_l' }), mesh({ urinaryId: 'kidney_r' })];
  scene.add(left, right);
  const watch = new PartWatch('urinary');
  assert.ok(watch.update(scene, BOTH, 1));
  assert.ok(!watch.update(scene, BOTH, 1));
  right.visible = false;
  assert.ok(watch.update(scene, BOTH, 1));
  assert.deepEqual(watch.meshes, [left]);
});

// ─── Where to look from ─────────────────────────────────────────────

/** A body 40 cm wide, 24 deep and 180 tall, facing +z. */
const skin = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
skin.scale.set(20, 90, 12);
skin.updateMatrixWorld();

const camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 2000);
const boxAt = (x: number, y: number, z: number, width = 2, height = width, depth = width) =>
  new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(width, height, depth));
const side = (box: THREE.Box3) => {
  const { target, position } = bestView(box, [skin], camera);
  const { x, z } = position.clone().sub(target).normalize();
  return { x: Math.round(x * 100) / 100 + 0, z: Math.round(z * 100) / 100 + 0 };
};

test('looks from the side where least of the body is in the way', () => {
  assert.deepEqual(side(boxAt(0, 0, 9)), { x: 0, z: 1 });
  assert.deepEqual(side(boxAt(0, 0, -9)), { x: 0, z: -1 });
  assert.ok(side(boxAt(18, 0, 0)).x > 0.5);
  assert.ok(side(boxAt(-18, 0, 0)).x < -0.5);
});

test('looks from the front if that is about as good', () => {
  assert.deepEqual(side(boxAt(0, 0, 0)), { x: 0, z: 1 });
  assert.deepEqual(side(boxAt(0, 0, -1)), { x: 0, z: 1 });
});

test('looks from the front at something beside the body, or without a body', () => {
  assert.deepEqual(side(boxAt(60, 0, 0)), { x: 0, z: 1 });
  const { target, position } = bestView(boxAt(0, 0, -9), [], camera);
  assert.ok(position.z > target.z);
});

test('the camera stays outside the body, also for something tiny in the middle', () => {
  const { position } = bestView(boxAt(0, 0, 0, 0.3), [skin], camera);
  assert.ok(position.z > 12 + 5, `camera at ${position.z}`);
});

/** How far a box reaches from the middle of the picture: 1 is the edge. */
const reach = (box: THREE.Box3, covered = 0) => {
  const { target, position } = bestView(box, [skin], camera, covered);
  const view = camera.clone();
  view.position.copy(position);
  view.lookAt(target);
  view.updateMatrixWorld();
  const most = { x: 0, y: 0 };
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const corner = new THREE.Vector3(x, y, z).project(view);
    most.x = Math.max(most.x, Math.abs(corner.x));
    most.y = Math.max(most.y, Math.abs(corner.y));
  }
  return most;
};

const SMALL_TO_LARGE = [boxAt(0, 0, 9, 0.5), boxAt(0, 40, 6, 12, 14, 10), boxAt(0, 0, 0, 38, 178, 22), boxAt(0, 0, 5, 38, 4, 4)];

test('the whole structure fits in the picture, with room round it', () => {
  for (const box of SMALL_TO_LARGE) {
    const { x, y } = reach(box);
    assert.ok(Math.max(x, y) < 1, `reaches ${x.toFixed(2)} and ${y.toFixed(2)} of the way to the edge`);
  }
});

test('the whole structure fits in what a panel leaves free of the picture', () => {
  for (const box of SMALL_TO_LARGE) {
    const { x } = reach(box, 0.4);
    assert.ok(x < 0.6, `reaches ${x.toFixed(2)} of the way to the edge`);
  }
});

// ─── Making room for a panel ────────────────────────────────────────

/** Where the middle of the scene is in the picture: -1 is the left edge, 1 the right one. */
const middle = (view: THREE.PerspectiveCamera) => new THREE.Vector3().project(view).x;

test('the picture slides aside, to the middle of what a panel leaves free', () => {
  const view = new THREE.PerspectiveCamera(40, 1.6, 0.1, 2000);
  view.position.z = 100;
  view.updateMatrixWorld();
  slideAside(view, 0.4, 0.05);
  assert.ok(middle(view) < 0 && middle(view) > -0.4, 'not all at once');
  for (let i = 0; i < 60; i++) slideAside(view, 0.4, 0.05);
  // Free is everything from -1 to 0.2.
  assert.ok(Math.abs(middle(view) - -0.4) < 1e-6, `the middle is at ${middle(view)}`);

  view.aspect = 1; // another window size
  view.updateProjectionMatrix();
  assert.ok(Math.abs(middle(view) - -0.4) < 1e-6, `the middle is at ${middle(view)}`);

  for (let i = 0; i < 60; i++) slideAside(view, 0, 0.05);
  assert.ok(Math.abs(middle(view)) < 1e-6, 'back again');
});

// ─── The glow ───────────────────────────────────────────────────────

const HEIGHT = 700; // of the picture (px)

/** A cube of this size (cm) at some place, marked and seen from so many cm away. */
const marked = (size: number, distance: number, x = 0) => {
  const part = mesh();
  part.position.set(x, 130, 4);
  part.scale.setScalar(size);
  part.updateMatrixWorld();
  const view = new THREE.PerspectiveCamera(40, 1.6, 0.1, 2000);
  const move = (to: number) => {
    view.position.set(x + to * 0.6, 130, 4 + to * 0.8);
    view.lookAt(part.position);
    view.updateMatrixWorld();
  };
  move(distance);
  const glow = new Glow();
  glow.show([part]);
  glow.follow(view, HEIGHT);
  const ring = glow.group.getObjectByName('found-ring') as THREE.Mesh | undefined;
  /** How far the ring is from the part in the picture, all the way round (px). */
  const radii = () => {
    ring!.updateMatrixWorld();
    const points = ring!.geometry.getAttribute('position');
    const at = (point: THREE.Vector3) => point.project(view).multiply(new THREE.Vector3(1.6, 1, 0)).multiplyScalar(HEIGHT / 2);
    const middle = at(part.position.clone());
    return Array.from({ length: points.count }, (_, i) =>
      at(new THREE.Vector3().fromBufferAttribute(points, i).applyMatrix4(ring!.matrixWorld)).distanceTo(middle));
  };
  return { part, view, move, glow, ring, radii };
};

test('a part too small to notice gets a ring round it', () => {
  const { ring, radii } = marked(0.2, 20);
  assert.ok(ring?.visible);
  for (const radius of radii()) assert.ok(radius > 18 && radius < 30, `${radius.toFixed(1)} px from the part`);
});

test('the ring is as big from any distance, and goes once the part is easy to see', () => {
  const { view, move, glow, ring, radii } = marked(0.2, 20);
  const before = Math.max(...radii());
  move(60);
  glow.follow(view, HEIGHT);
  assert.ok(ring!.visible);
  assert.ok(Math.abs(Math.max(...radii()) - before) < 0.5);
  move(3);
  glow.follow(view, HEIGHT);
  assert.ok(!ring!.visible);
});

test('the ring follows a part that moves', () => {
  const { part, view, glow, radii } = marked(0.2, 20);
  part.position.y += 1;
  part.updateMatrixWorld();
  glow.follow(view, HEIGHT);
  for (const radius of radii()) assert.ok(radius > 18 && radius < 30, `${radius.toFixed(1)} px from the part`);
});

test('a part that is easy to see gets no ring', () => {
  assert.ok(!marked(4, 40).ring?.visible);
});

test('nothing is marked any more once there is nothing to show', () => {
  const { view, glow } = marked(0.2, 20);
  glow.show([]);
  glow.follow(view, HEIGHT);
  assert.equal(glow.group.children.length, 0);
});

test('the same shape twice in the same place glows only once', () => {
  // The model has one and the same shape for all four chambers of the heart.
  const one = mesh();
  one.position.x = 3;
  const again = new THREE.Mesh(one.geometry);
  again.position.x = 3;
  const otherSide = new THREE.Mesh(one.geometry);
  otherSide.position.x = 3;
  const mirrored = new THREE.Group(); // just added: no picture has been drawn since
  mirrored.scale.x = -1;
  mirrored.add(otherSide);

  const copies = (meshes: THREE.Mesh[]) => {
    const glow = new Glow();
    glow.show(meshes);
    return glow.group.children.filter((child) => child.name !== 'found-ring').length;
  };
  assert.equal(copies([one, again]), copies([one]));
  assert.equal(copies([one, otherSide]), 2 * copies([one]), 'the other side of the body glows too');
});
