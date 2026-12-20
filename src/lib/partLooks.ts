import * as THREE from 'three';
import { partsOf, type SystemId } from './structures';

/**
 * ANATOMICA — how the parts of a body system look
 *
 * Every system colours its picked part, hides what is hidden, and lets the
 * picked part pulse. A part can be drawn by several meshes, and one name can
 * cover several parts, so this goes by what an id stands for.
 */

/** The label each system puts on its meshes, to say which part they draw. */
export const PART_LABEL: Record<SystemId, string> = {
  skeletal: 'boneId',
  muscular: 'muscleId',
  cardiovascular: 'vesselId',
  respiratory: 'respiratoryId',
  digestive: 'digestiveId',
  nervous: 'nervousId',
  neuron: 'neuronId',
  lymphatic: 'lymphId',
  urinary: 'urinaryId',
  nephron: 'nephronId',
  reproductive: 'reproductiveId',
  endocrine: 'endocrineId',
  integumentary: 'integumentaryId',
  articular: 'articularId',
  fascia: 'fasciaId',
};

/** What the user has done to the parts of one system. */
export interface Choice {
  selectedId: string | null;
  hoveredId: string | null;
  /** Show only this. */
  isolatedId?: string | null;
  hiddenIds?: readonly string[];
  xrayMode: boolean;
}

export type MaterialFor<Kind> = (kind: Kind, selected: boolean, hovered: boolean, xray: boolean) => THREE.Material;

/**
 * Colours every mesh of a system, and shows or hides it. `kinds` says what kind
 * of tissue each one is, and `isOn` if the sidebar has it switched on.
 */
export function showParts<Kind>(
  system: SystemId,
  kinds: ReadonlyMap<THREE.Mesh, Kind>,
  { selectedId, hoveredId, isolatedId = null, hiddenIds = [], xrayMode }: Choice,
  materialFor: MaterialFor<Kind>,
  isOn: (mesh: THREE.Mesh) => boolean = () => true,
): void {
  const selected = partsOf(system, selectedId);
  const hovered = partsOf(system, hoveredId);
  const isolated = partsOf(system, isolatedId);
  const hidden = partsOf(system, hiddenIds);
  for (const [mesh, kind] of kinds) {
    const id: string = mesh.userData[PART_LABEL[system]];
    mesh.material = materialFor(kind, selected.has(id), hovered.has(id), xrayMode);
    mesh.visible = isolatedId === null ? isOn(mesh) && !hidden.has(id) : isolated.has(id);
  }
}

// ─── Size ───────────────────────────────────────────────────────────

/** The size each part has in its model, before anything resizes it. */
const ownSizes = new WeakMap<THREE.Object3D, THREE.Vector3>();

/** Makes a part bigger or smaller, in place. 1 is the size it has in its model. */
export function resizePart(root: THREE.Object3D, size: number): void {
  let own = ownSizes.get(root);
  if (!own) {
    ownSizes.set(root, (own = root.scale.clone()));
    // Most models measure from the floor, so a part would rise as it grows.
    // Parts with a size and turn of their own measure from their own middle.
    const isPlain = own.equals(new THREE.Vector3(1, 1, 1)) && root.quaternion.equals(new THREE.Quaternion());
    if (isPlain) root.pivot = middleOf(root);
  }
  root.scale.copy(own).multiplyScalar(size);
}

/** The middle of a part, as measured inside it. */
function middleOf(root: THREE.Object3D): THREE.Vector3 {
  const box = new THREE.Box3();
  const add = (object: THREE.Object3D, toRoot: THREE.Matrix4) => {
    if (object instanceof THREE.Mesh) {
      const geometry = object.geometry as THREE.BufferGeometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      box.union(geometry.boundingBox!.clone().applyMatrix4(toRoot));
    }
    for (const child of object.children) {
      child.updateMatrix();
      add(child, toRoot.clone().multiply(child.matrix));
    }
  };
  add(root, new THREE.Matrix4());
  return box.getCenter(new THREE.Vector3());
}
