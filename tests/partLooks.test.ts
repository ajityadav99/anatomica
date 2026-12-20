import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { resizePart, showParts } from '@/lib/partLooks';
import type { SystemId } from '@/lib/structures';

// ─── Colour and visibility ──────────────────────────────────────────

const LABELS = { lymphatic: 'lymphId', digestive: 'digestiveId' } as Record<SystemId, string>;

/** The meshes of a system, each drawing the part with that id. */
function system(id: SystemId, ...parts: string[]) {
  const meshes = parts.map((part) => {
    const mesh = new THREE.Mesh();
    mesh.userData[LABELS[id]] = part;
    return mesh;
  });
  return { id, meshes, kinds: new Map(meshes.map((mesh) => [mesh, 'tissue'])) };
}

const nothing = { selectedId: null, hoveredId: null, isolatedId: null, hiddenIds: [], xrayMode: false };

/** Names the look a mesh gets, so that tests can read it back. */
const material = (kind: string, selected: boolean, hovered: boolean, xray: boolean) =>
  new THREE.MeshBasicMaterial({ name: [xray && 'xray', kind, selected && 'selected', hovered && 'hovered'].filter(Boolean).join(' ') });
const looks = (meshes: THREE.Mesh[]) => meshes.map((mesh) => (mesh.material as THREE.Material).name);
const shown = (meshes: THREE.Mesh[]) => meshes.map((mesh) => mesh.visible);

test('a name that covers several parts lights them all up', () => {
  const { id, kinds, meshes } = system('lymphatic', 'left_lobe_of_thymus', 'right_lobe_of_thymus', 'spleen');
  showParts(id, kinds, { ...nothing, selectedId: 'thymus' }, material);
  assert.deepEqual(looks(meshes), ['tissue selected', 'tissue selected', 'tissue']);
});

test('every piece of a part reacts together', () => {
  const { id, kinds, meshes } = system('digestive', 'stomach', 'stomach', 'pancreas');
  showParts(id, kinds, { ...nothing, hoveredId: 'stomach', xrayMode: true }, material);
  assert.deepEqual(looks(meshes), ['xray tissue hovered', 'xray tissue hovered', 'xray tissue']);
  showParts(id, kinds, { ...nothing, hiddenIds: ['stomach'] }, material);
  assert.deepEqual(shown(meshes), [false, false, true]);
  showParts(id, kinds, { ...nothing, isolatedId: 'stomach' }, material);
  assert.deepEqual(shown(meshes), [true, true, false]);
});

test('isolated beats hidden, and hidden beats the switches in the sidebar', () => {
  const { id, kinds, meshes } = system('digestive', 'stomach', 'pancreas', 'jejunum');
  const isOn = (mesh: THREE.Mesh) => mesh !== meshes[1];
  showParts(id, kinds, { ...nothing, hiddenIds: ['stomach'] }, material, isOn);
  assert.deepEqual(shown(meshes), [false, false, true]);
  showParts(id, kinds, { ...nothing, hiddenIds: ['pancreas'], isolatedId: 'pancreas' }, material, isOn);
  assert.deepEqual(shown(meshes), [false, true, false]);
  showParts(id, kinds, nothing, material, isOn);
  assert.deepEqual(shown(meshes), [true, false, true]);
});

// ─── Size ───────────────────────────────────────────────────────────

/** A box of 2 × 2 × 2 whose middle is at this place inside its model. */
const boxAt = (x: number, y: number, z: number) =>
  new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2).translate(x, y, z));

function measure(object: THREE.Object3D) {
  object.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(object, true);
  const round = (v: THREE.Vector3) => v.toArray().map((n) => Math.round(n * 1000) / 1000 + 0);
  return { middle: round(box.getCenter(new THREE.Vector3())), size: round(box.getSize(new THREE.Vector3())) };
}

test('a part grows in place, however far it is from the middle of its model', () => {
  const part = boxAt(10, 150, -3);
  resizePart(part, 1.5);
  assert.deepEqual(measure(part), { middle: [10, 150, -3], size: [3, 3, 3] });
  resizePart(part, 1);
  assert.deepEqual(measure(part), { middle: [10, 150, -3], size: [2, 2, 2] });
});

test('a part in several pieces grows around the middle of them all', () => {
  const part = new THREE.Group();
  const placed = new THREE.Group(); // bones are turned and moved inside their group
  placed.position.y = -90;
  placed.scale.setScalar(100);
  placed.add(boxAt(0, 1, 0), boxAt(4, 1, 0));
  part.add(placed);
  resizePart(part, 2);
  assert.deepEqual(measure(part), { middle: [200, 10, 0], size: [1200, 400, 400] });
});

test('a part keeps the size and place it has in its model', () => {
  const part = boxAt(0, 0, 0);
  part.position.set(5, 6, 7);
  part.rotation.x = Math.PI / 2;
  part.scale.set(-100, 100, 100);
  resizePart(part, 1.1);
  assert.deepEqual(measure(part), { middle: [5, 6, 7], size: [220, 220, 220] });
  resizePart(part, 1);
  assert.deepEqual(part.scale.toArray(), [-100, 100, 100]);
});

test('a part grows in place when what it belongs to has no size yet', () => {
  // The magnified neuron grows from nothing when it is opened.
  const inset = new THREE.Group();
  const part = boxAt(10, 150, -3);
  inset.add(part);
  inset.scale.setScalar(0);
  resizePart(part, 1.5);
  inset.scale.setScalar(1);
  assert.deepEqual(measure(part), { middle: [10, 150, -3], size: [3, 3, 3] });
});

test('a part can be moved while it grows', () => {
  const part = boxAt(10, 150, -3);
  resizePart(part, 1.5);
  part.position.x = 40; // the explode view does this
  assert.deepEqual(measure(part), { middle: [50, 150, -3], size: [3, 3, 3] });
});
