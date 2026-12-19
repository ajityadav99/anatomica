import * as THREE from 'three';
import { ALL_BONES, type BoneRegion } from '@/data/boneMetadata';

/**
 * ANATOMICA — the body as a list of separate parts
 *
 * The cross-section and explode views work on whole anatomical parts (one bone,
 * one muscle, one vessel). Each system draws its parts in its own way, so this
 * module reads them back from the 3D scene into one common list.
 */

/** Decides how a part's cut face is drawn. */
export type Tissue = 'organ' | 'hollow' | 'muscle' | 'bone' | 'skin';

export interface BodyPart {
  system: string;
  tissue: Tissue;
  /** Only for bones. */
  region: BoneRegion | null;
  /** Moving this moves the whole part. */
  root: THREE.Object3D;
  /** A part is usually one mesh; some models split it into several pieces. */
  meshes: THREE.Mesh[];
}

/** The life-size systems, by the name each gives its group in the scene. */
const SYSTEM_GROUPS: Record<string, { system: string; tissue: Tissue }> = {
  'skeletal-system': { system: 'skeletal', tissue: 'bone' },
  'muscular-system': { system: 'muscular', tissue: 'muscle' },
  'circulatory-system': { system: 'cardiovascular', tissue: 'organ' },
  'respiratory-system': { system: 'respiratory', tissue: 'organ' },
  'digestive-system': { system: 'digestive', tissue: 'organ' },
  'nervous-system': { system: 'nervous', tissue: 'organ' },
  'lymphatic-system': { system: 'lymphatic', tissue: 'organ' },
  'urinary-system': { system: 'urinary', tissue: 'organ' },
  'reproductive-system': { system: 'reproductive', tissue: 'organ' },
  'female-reproductive-system': { system: 'reproductive', tissue: 'organ' },
  'endocrine-system': { system: 'endocrine', tissue: 'organ' },
  'articular-system': { system: 'articular', tissue: 'organ' },
};

/** Systems that can be spread apart or cut. The skin and fascia systems are
 *  magnified samples beside the body, so they have nothing life-size to show. */
export const BODY_SYSTEMS = new Set(Object.values(SYSTEM_GROUPS).map((g) => g.system));

/** Moving dots that follow the body: blood flow, food and gas exchange. */
export const PARTICLE_GROUPS = [
  'blood-flow-particles',
  'food-bolus-particles',
  'lung-gas-exchange-cue',
];

/** The skin, for either sex. */
export const SKIN_GROUP = 'body-skin';

/** Hollow organs whose models have no inner wall, by the kind or id they carry.
 *  (The colon, the bladder and the gullet do have one.) */
const HOLLOW = new Set([
  'trachea', 'bronchus',
  'stomach', 'small_intestine', 'vermiform_appendix', 'rectum', 'gallbladder',
  'renal_pelvis', 'ureter', 'urethra',
]);

function isHollow({ userData }: THREE.Object3D): boolean {
  const { respiratoryKind, digestiveKind, digestiveId, urinaryKind } = userData;
  return [respiratoryKind, digestiveKind, digestiveId, urinaryKind].some((label) => HOLLOW.has(label));
}

const boneRegions = new Map(ALL_BONES.map((bone) => [bone.id, bone.region]));

const isPartMesh = (object: THREE.Object3D): object is THREE.Mesh =>
  object instanceof THREE.Mesh &&
  !(object instanceof THREE.InstancedMesh) &&
  !(object.material as THREE.MeshBasicMaterial).wireframe;

/** The object that stands for the whole part a mesh belongs to. */
function partRoot(mesh: THREE.Mesh, isBone: boolean): THREE.Object3D {
  if (isBone) {
    for (let o: THREE.Object3D | null = mesh; o; o = o.parent) if (o.userData.boneId) return o;
    return mesh;
  }
  // The model loader wraps a part made of several pieces in a named group; the
  // pieces themselves carry no name of their own.
  const parent = mesh.parent as THREE.Group | null;
  const isPiece = parent?.isGroup && parent.userData.name && !mesh.userData.name;
  return isPiece ? parent! : mesh;
}

/** The visible body parts, re-read only when something appears or disappears. */
export class BodyPartList {
  parts: BodyPart[] = [];
  /** Goes up every time the list changes. */
  version = 0;
  private signature = -1;

  /** Returns true when the list changed. */
  refresh(scene: THREE.Object3D): boolean {
    let signature = 17;
    for (const group of scene.children) {
      if (!(group.name in SYSTEM_GROUPS)) continue;
      group.traverseVisible((object) => {
        if (isPartMesh(object)) signature = (Math.imul(signature, 31) + object.id) | 0;
      });
    }
    if (signature === this.signature) return false;
    this.signature = signature;
    this.version++;

    this.parts = [];
    for (const group of scene.children) {
      const info = SYSTEM_GROUPS[group.name];
      if (!info) continue;
      // New models have no world position until the first time they are drawn.
      group.updateWorldMatrix(true, true);
      const byRoot = new Map<THREE.Object3D, BodyPart>();
      group.traverseVisible((object) => {
        if (!isPartMesh(object)) return;
        const root = partRoot(object, info.tissue === 'bone');
        let part = byRoot.get(root);
        if (!part) {
          const region = boneRegions.get(root.userData.boneId as string) ?? null;
          part = { ...info, region, root, meshes: [] };
          if (isHollow(object)) part.tissue = 'hollow';
          byRoot.set(root, part);
          this.parts.push(part);
        }
        part.meshes.push(object);
      });
    }
    return true;
  }
}

/** Visible meshes of the skin, and of the dots that move through the body. */
export function skinAndParticles(scene: THREE.Object3D): { skin: THREE.Mesh[]; particles: THREE.Mesh[] } {
  const skin: THREE.Mesh[] = [];
  const particles: THREE.Mesh[] = [];
  const collect = (root: THREE.Object3D, into: THREE.Mesh[]) =>
    root.traverseVisible((object) => {
      if (object instanceof THREE.Mesh) into.push(object);
    });
  for (const group of scene.children) {
    for (const object of [group, ...group.children]) {
      if (object.name === SKIN_GROUP) collect(object, skin);
      else if (PARTICLE_GROUPS.includes(object.name)) collect(object, particles);
    }
  }
  return { skin, particles };
}
