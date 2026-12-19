import * as THREE from 'three';
import { REGION_NAMES, type BoneRegion } from '@/data/boneMetadata';
import { BODY_SYSTEMS, BodyPartList, type BodyPart } from './bodyParts';

/**
 * ANATOMICA — spreading the body apart
 *
 * Every part slides straight out from the middle of whatever is being spread,
 * by an amount that grows with its distance from that middle. The parts keep
 * their arrangement, and the gaps between them open up.
 *
 * One system or one group of bones is best seen alone, with the rest hidden. If
 * the rest stays, the parts come out level with where they belong; otherwise
 * the teeth would end up in front of the forehead.
 */

/** What can be spread: the whole body, one system, or one group of bones. */
export interface SpreadScope {
  id: string;
  name: string;
}

export interface SpreadSettings {
  /** The id of a `SpreadScope`. */
  scope: string;
  /** Hide everything outside the scope. */
  alone: boolean;
  /** 0 (in place) to 1 (fully spread). */
  amount: number;
}

const WHOLE_BODY: SpreadScope = { id: 'body', name: 'Whole body' };

/** The choices on offer, given what is switched on. */
export function spreadScopes(
  systems: { id: string; name: string; enabled: boolean }[],
  boneRegions: string[],
): { systems: SpreadScope[]; bones: SpreadScope[] } {
  const on = systems.filter((s) => s.enabled && BODY_SYSTEMS.has(s.id));
  const single = on.length > 1 ? on.map((s) => ({ id: s.id, name: s.name })) : [];
  return {
    systems: [WHOLE_BODY, ...single],
    bones: on.some((s) => s.id === 'skeletal')
      ? boneRegions.map((id) => ({ id: `bones:${id}`, name: REGION_NAMES[id as BoneRegion] }))
      : [],
  };
}

const isIncluded = (part: BodyPart, scope: string) =>
  scope === WHOLE_BODY.id || part.system === scope || `bones:${part.region}` === scope;

// How far a part travels at 100 %, as a multiple of its distance from the
// middle, along x, y and z. The body is tall and thin, so it opens more to the
// sides and to the front and back than it does up and down.
const BODY_SPREAD = new THREE.Vector3(2.3, 0.7, 3.5);
const LEVEL_SPREAD = new THREE.Vector3(1.6, 0, 2.4);
const BONE_SPREADS: Record<BoneRegion, THREE.Vector3> = {
  skull: new THREE.Vector3(1.5, 1.5, 1.5),
  vertebral: new THREE.Vector3(1, 0.8, 1),
  thoracic_cage: new THREE.Vector3(1.2, 0.8, 1.2),
  upper_limb: new THREE.Vector3(0.7, 0.6, 1.5),
  lower_limb: new THREE.Vector3(1.2, 0.5, 1.5),
  pelvic_girdle: new THREE.Vector3(1.2, 1.2, 1.2),
};

function spreadOf({ scope, alone }: SpreadSettings): THREE.Vector3 {
  if (scope === WHOLE_BODY.id) return BODY_SPREAD;
  if (!alone) return LEVEL_SPREAD;
  const region = scope.split('bones:')[1] as BoneRegion | undefined;
  return region ? BONE_SPREADS[region] : BODY_SPREAD;
}

/** A part's normal place, measured before it is first moved. */
interface Place {
  part: BodyPart;
  position: THREE.Vector3;
  /** The space it takes up in the world, in cm. */
  box: THREE.Box3;
  centre: THREE.Vector3;
  /** Turns a movement in the world into one inside the part's parent. */
  toParent: THREE.Matrix3;
  /** How far it has been moved so far, in cm. */
  offset: THREE.Vector3;
}

/** How far a part has to go, in cm. */
const travel = ({ centre }: Place, middle: THREE.Vector3, settings: SpreadSettings) =>
  centre.clone().sub(middle).multiply(spreadOf(settings)).multiplyScalar(settings.amount);

/** Shows or hides a part, without touching the `visible` flag its system uses. */
function show(part: BodyPart, shown: boolean): void {
  for (const mesh of part.meshes) mesh.layers.mask = shown ? 1 : 0;
}

export class BodySpread {
  private readonly body = new BodyPartList();
  private readonly places = new Map<THREE.Object3D, Place>();

  /**
   * Slides every part towards where it should be. Call every frame, with null
   * to bring the body back together.
   */
  update(scene: THREE.Object3D, settings: SpreadSettings | null, seconds: number): void {
    if (settings) this.findParts(scene);
    if (this.places.size === 0) return;

    const step = 1 - Math.exp(-7 * seconds);
    const middle = settings ? this.middle(settings.scope) : null;
    const goal = new THREE.Vector3();
    let away = false;
    for (const [root, place] of this.places) {
      goal.set(0, 0, 0);
      let shown = true;
      if (settings && middle) {
        if (isIncluded(place.part, settings.scope)) goal.copy(travel(place, middle, settings));
        else shown = !settings.alone;
      }
      place.offset.lerp(goal, step);
      if (place.offset.distanceToSquared(goal) < 1e-4) place.offset.copy(goal);
      if (place.offset.lengthSq() > 0) away = true;
      root.position.copy(place.offset).applyMatrix3(place.toParent).add(place.position);
      show(place.part, shown);
    }
    // Everything is exactly back in place, so there is nothing left to look after.
    if (!settings && !away) this.places.clear();
  }

  /** The space taken up by what is being spread, once it has finished moving. */
  bounds(settings: SpreadSettings): THREE.Box3 {
    const middle = this.middle(settings.scope);
    const spread = new THREE.Box3();
    for (const place of this.included(settings.scope)) {
      spread.union(place.box.clone().translate(travel(place, middle, settings)));
    }
    return spread;
  }

  /** Puts everything back at once. */
  reset(): void {
    for (const [root, { part, position }] of this.places) {
      root.position.copy(position);
      show(part, true);
    }
    this.places.clear();
  }

  private included(scope: string): Place[] {
    return this.body.parts
      .filter((part) => isIncluded(part, scope) && this.places.has(part.root))
      .map((part) => this.places.get(part.root)!);
  }

  /** The middle of what is being spread, before it moves. */
  private middle(scope: string): THREE.Vector3 {
    const box = new THREE.Box3();
    for (const place of this.included(scope)) box.union(place.box);
    return box.getCenter(new THREE.Vector3());
  }

  private findParts(scene: THREE.Object3D): void {
    if (!this.body.refresh(scene) && this.places.size > 0) return;
    for (const part of this.body.parts) {
      const { root, meshes } = part;
      const known = this.places.get(root);
      if (known) {
        known.part = part;
        continue;
      }
      const box = new THREE.Box3();
      for (const mesh of meshes) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
      }
      const toParent = new THREE.Matrix3();
      if (root.parent) toParent.setFromMatrix4(root.parent.matrixWorld).invert();
      this.places.set(root, {
        part,
        position: root.position.clone(),
        box,
        centre: box.getCenter(new THREE.Vector3()),
        toParent,
        offset: new THREE.Vector3(),
      });
    }
  }
}
