import * as THREE from 'three';
import { isPartMesh } from './bodyParts';
import { fitDistance } from './cameraGuide';
import { PART_LABEL } from './partLooks';
import type { SystemId } from './structures';

/**
 * ANATOMICA — finding a structure in the 3D scene
 *
 * After a search: which meshes draw the structure, where to look from to see
 * it best, and a glow that shows it through whatever is in front of it.
 */

/** The visible meshes of these parts, by part. */
export function findParts(
  scene: THREE.Object3D, system: SystemId, ids: readonly string[],
): Map<string, THREE.Mesh[]> {
  const label = PART_LABEL[system];
  const wanted = new Set(ids);
  const found = new Map<string, THREE.Mesh[]>();
  scene.traverseVisible((object) => {
    const id = object.userData[label] as string | undefined;
    if (id === undefined || !wanted.has(id)) return;
    const meshes = found.get(id) ?? [];
    found.set(id, meshes);
    object.traverseVisible((piece) => {
      if (isPartMesh(piece) && !meshes.includes(piece)) meshes.push(piece);
    });
  });
  return found;
}

// ─── Waiting for the parts to turn up ───────────────────────────────

/** Seconds between looks at the scene. */
const LOOK_AGAIN = 0.25;
/** The corners of a part that stands still move less than this (cm) between
 *  two looks. The heartbeat and breathing move it a little all the time. */
const STILL = 3;
/** Seconds without another part before settling for those that are there. */
const SETTLE = 10;
/** Seconds without any part before saying that it takes long. */
const SLOW = 20;

/**
 * Waits for the parts of a structure. The 3D model may still have to load, and
 * the magnified neuron grows into its place when it is opened.
 */
export class PartWatch {
  /** The meshes that are there now. */
  meshes: THREE.Mesh[] = [];
  /** The space they take up. */
  box = new THREE.Box3();
  /** It keeps looking in any case: something slow can still turn up. */
  state: 'loading' | 'slow' | 'here' = 'loading';

  private readonly system: SystemId;
  private sinceLook = Infinity;
  private sinceNew = 0;

  constructor(system: SystemId) {
    this.system = system;
  }

  /** Call every frame. Says if other meshes are there than before. */
  update(scene: THREE.Object3D, ids: readonly string[], seconds: number): boolean {
    this.sinceLook += seconds;
    this.sinceNew += seconds;
    if (this.sinceLook < LOOK_AGAIN) return false;
    this.sinceLook = 0;

    const parts = findParts(scene, this.system, ids);
    const before = new Set(this.meshes);
    this.meshes = [...parts.values()].flat();
    const changed = this.meshes.length !== before.size || this.meshes.some((mesh) => !before.has(mesh));
    if (changed) this.sinceNew = 0;

    if (this.state !== 'here') {
      const was = this.box;
      this.box = new THREE.Box3();
      for (const mesh of this.meshes) this.box.expandByObject(mesh);
      const isStill = was.min.distanceTo(this.box.min) + was.max.distanceTo(this.box.max) < STILL;
      const isComplete = parts.size === ids.length && isStill;
      if (parts.size > 0 && (isComplete || this.sinceNew >= SETTLE)) this.state = 'here';
      else if (parts.size === 0 && this.sinceNew >= SLOW) this.state = 'slow';
    }
    return changed;
  }
}

// ─── Where to look from ─────────────────────────────────────────────

/** Sides to look from, and how much nearer the surface (cm) a part must be on
 *  that side before it is better than looking from the front. */
const SIDES: { angle: number; handicap: number }[] = [
  { angle: 0, handicap: 0 },
  { angle: 45, handicap: 2 }, { angle: -45, handicap: 2 },
  { angle: 90, handicap: 3 }, { angle: -90, handicap: 3 },
  { angle: 135, handicap: 4 }, { angle: -135, handicap: 4 },
  { angle: 180, handicap: 4 },
];

/** How much of the surroundings to show (cm). */
const ROOM = 14;
/** Further out than any part of the body. */
const OUTSIDE = 300;

/**
 * Looks at something from the side where least of the body is in the way, from
 * far enough to fit it in the picture and to stay outside the skin. `taken` is
 * how much of the width of the picture a panel takes.
 */
export function bestView(
  box: THREE.Box3, skin: THREE.Mesh[], camera: THREE.Camera, taken = 0,
): { target: THREE.Vector3; position: THREE.Vector3 } {
  const target = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const ray = new THREE.Raycaster();
  ray.far = OUTSIDE;

  const views = SIDES.map(({ angle, handicap }) => {
    const radians = THREE.MathUtils.degToRad(angle);
    const direction = new THREE.Vector3(Math.sin(radians), 0, Math.cos(radians));
    // From outside towards the part: where does it go in?
    ray.set(direction.clone().multiplyScalar(OUTSIDE).add(target), direction.clone().negate());
    const [surface] = ray.intersectObjects(skin, false);
    const covered = surface ? OUTSIDE - surface.distance : 0;
    return { direction, covered, score: covered + handicap };
  });
  const { direction, covered } = views.reduce((best, view) => (view.score < best.score ? view : best));

  const width = Math.abs(size.x * direction.z) + Math.abs(size.z * direction.x);
  const depth = Math.abs(size.x * direction.x) + Math.abs(size.z * direction.z);
  const fit = fitDistance(camera, (width + ROOM) / (1 - taken), size.y + ROOM) + depth / 2;
  const distance = Math.max(fit, covered + 10);
  return { target, position: direction.multiplyScalar(distance).add(target) };
}

/**
 * Slides the picture aside, so that its middle comes to the middle of what a
 * panel at the right side leaves free. Call every frame. `taken` is how much
 * of the width of the picture the panel takes.
 */
export function slideAside(camera: THREE.PerspectiveCamera, taken: number, seconds: number): void {
  const goal = taken / 2;
  const now = camera.view?.offsetX ?? 0;
  if (now === goal) return;
  const next = now + (goal - now) * (1 - Math.exp(-6 * seconds));
  camera.view = {
    enabled: true, fullWidth: 1, fullHeight: 1, width: 1, height: 1, offsetY: 0,
    offsetX: Math.abs(goal - next) < 1e-4 ? goal : next,
  };
  camera.updateProjectionMatrix();
}

// ─── The glow ───────────────────────────────────────────────────────

const GLOW_COLOUR = '#22d3ee';
/** Something smaller than this in the picture (px) gets a ring of this radius. */
const RING = 24;

/**
 * Leaves out meshes that show the same shape in the same place as another one.
 * The model has that in some places, such as the chambers of the heart. One on
 * top of the other, they would glow much more than the rest.
 */
function withoutDoubles(meshes: THREE.Mesh[]): THREE.Mesh[] {
  const shapes: THREE.Mesh[] = [];
  for (const mesh of meshes) {
    mesh.updateWorldMatrix(true, false);
    const isDouble = shapes.some((other) =>
      other.geometry === mesh.geometry && other.matrixWorld.equals(mesh.matrixWorld));
    if (!isDouble) shapes.push(mesh);
  }
  return shapes;
}

/**
 * Shows meshes through whatever is in front of them, with a ring round those
 * that are too small to notice. Add `group` to the scene.
 */
export class Glow {
  readonly group = new THREE.Group();
  private copies: { of: THREE.Mesh; copy: THREE.Mesh }[] = [];
  private readonly ring = new THREE.Mesh(
    new THREE.RingGeometry(RING - 2, RING, 48),
    new THREE.MeshBasicMaterial({
      color: GLOW_COLOUR, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    }),
  );
  // Two passes: the first finds the nearest surface, the second colours only
  // that one. Otherwise every layer inside an organ would shine through too.
  private readonly nearest = new THREE.MeshBasicMaterial({
    colorWrite: false, transparent: true, side: THREE.DoubleSide,
  });
  private readonly colour = new THREE.MeshLambertMaterial({
    color: GLOW_COLOUR, emissive: GLOW_COLOUR, emissiveIntensity: 0.35,
    transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });

  constructor() {
    this.group.name = 'found-glow';
    this.ring.name = 'found-ring';
    this.ring.frustumCulled = false;
    this.ring.renderOrder = 1002; // after the glow
  }

  /** The meshes to show, instead of the last ones. */
  show(meshes: THREE.Mesh[]): void {
    this.group.clear();
    this.copies = [];
    const shapes = withoutDoubles(meshes);
    for (const [pass, material] of [this.nearest, this.colour].entries()) {
      for (const of of shapes) {
        const copy = new THREE.Mesh(of.geometry, material);
        copy.matrixAutoUpdate = false;
        copy.matrix.copy(of.matrixWorld);
        copy.frustumCulled = false;
        copy.renderOrder = 1000 + pass; // after everything else
        this.group.add(copy);
        this.copies.push({ of, copy });
      }
    }
    const first = this.group.children[0];
    if (!first) return;
    // Forget what has been drawn so far, so nothing is in front of the glow.
    first.renderOrder = 999;
    first.onBeforeRender = (renderer) => {
      renderer.state.buffers.depth.setMask(true);
      renderer.clearDepth();
    };
    this.ring.visible = false; // until the next frame
    this.group.add(this.ring);
  }

  /**
   * Call every frame: parts move with the heartbeat and breathing, and the ring
   * keeps its size in the picture, which is `height` px high.
   */
  follow(camera: THREE.PerspectiveCamera, height: number): void {
    if (this.copies.length === 0) return;
    const box = new THREE.Box3();
    const own = new THREE.Box3();
    for (const { of, copy } of this.copies) {
      copy.matrix.copy(of.matrixWorld);
      if (!of.geometry.boundingBox) of.geometry.computeBoundingBox();
      box.union(own.copy(of.geometry.boundingBox!).applyMatrix4(of.matrixWorld));
    }
    const size = box.getSize(new THREE.Vector3());
    box.getCenter(this.ring.position);
    const depth = -this.ring.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const pixel = (2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / height; // in cm, over there
    this.ring.visible = Math.max(size.x, size.y, size.z) < RING * pixel;
    this.ring.quaternion.copy(camera.quaternion);
    this.ring.scale.setScalar(pixel);
  }

  dispose(): void {
    this.show([]);
    this.nearest.dispose();
    this.colour.dispose();
    this.ring.geometry.dispose();
    this.ring.material.dispose();
  }
}
