import * as THREE from 'three';
import { BodyPartList, isHeartChamber, isVessel, skinAndParticles, type BodyPart } from './bodyParts';
import { createCutFaceMaterial, TISSUE_CODES } from './cutFaceMaterial';
import { CUT_PLANES, cutPosition, type CutPlane } from './cutPlanes';
import {
  addFill,
  addRim,
  covers,
  cutPart,
  findSolids,
  planeU,
  planeV,
  type Axis,
  type FlatMesh,
  type Outline,
  type Solid,
} from './meshSection';
import { splitAtBorders, WallOwners } from './sharedWalls';

/**
 * ANATOMICA — the cross-section itself
 *
 * Hides everything on one side of a flat plane, and fills in the cut so each
 * part looks solid. The hiding is done by the graphics card (clipping planes);
 * the filled faces are worked out here whenever the plane or the body changes.
 */

export interface CutSettings {
  plane: CutPlane;
  /** 0 to 1, see `cutPosition`. */
  depth: number;
  flipped: boolean;
  xray: boolean;
}

/** One painted area of the cut, or (without a solid) a line that doesn't close. */
interface Face {
  /** The part it belongs to, or the heart's chambers with the walls they share. */
  parts: BodyPart[];
  solid: Solid | null;
  outlines: Outline[];
  area: number;
  /** Width of the band along its edge, in cm. The skin is plain, with no band. */
  rim: number;
  /** The points it uses in the merged mesh, and the materials it was coloured from. */
  start: number;
  end: number;
  materials: THREE.Material[];
}

const RIM_CM = 0.25;
const XRAY_FILL = 0.35;

// Edges are smoothed, so a part is also drawn in pixels it only just touches.
// three.js decides there at the middle of the pixel, which can lie well outside
// the part, and the removed side leaves specks. `centroid` stays on the part.
for (const chunk of ['clipping_planes_pars_vertex', 'clipping_planes_pars_fragment'] as const) {
  THREE.ShaderChunk[chunk] = THREE.ShaderChunk[chunk].replace(
    /(centroid )?varying vec3 vClipPosition/,
    'centroid varying vec3 vClipPosition',
  );
}

export class BodyCut {
  /** Holds the cut faces, lying in the plane. Its own z axis points along the cut. */
  readonly group = new THREE.Group();

  private readonly plane = new THREE.Plane();
  private readonly clippingPlanes = [this.plane];
  private readonly clipped = new Set<THREE.Material>();
  private readonly body = new BodyPartList();
  private readonly skinPart: BodyPart = {
    system: 'integumentary',
    tissue: 'skin',
    region: null,
    root: new THREE.Object3D(),
    meshes: [],
  };

  private readonly paint = createCutFaceMaterial();
  private readonly faceMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.paint);
  // Drawn after the painted faces, so that see-through things behind them stay hidden.
  private readonly depthMesh = new THREE.Mesh(
    this.faceMesh.geometry,
    new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }),
  );

  private axis: Axis = 1;
  private faces: Face[] = [];
  /** For every point of the painted faces: which of its face's parts it belongs to. */
  private owners: number[] = [];
  private lastCut = '';

  constructor() {
    this.faceMesh.renderOrder = 1;
    this.depthMesh.renderOrder = 2;
    this.group.add(this.faceMesh, this.depthMesh);
  }

  /** Call every frame while the cross-section is on. */
  update(scene: THREE.Object3D, { plane, depth, flipped, xray }: CutSettings): void {
    const axis = CUT_PLANES[plane].axis;
    const at = cutPosition(plane, depth);
    this.axis = axis;

    // The side the normal points to is the side that stays.
    this.plane.normal.set(0, 0, 0).setComponent(axis, flipped ? 1 : -1);
    this.plane.constant = flipped ? -at : at;
    this.group.matrix.identity();
    const unit = (a: Axis) => new THREE.Vector3().setComponent(a, 1);
    this.group.matrix.makeBasis(unit(planeU(axis)), unit(planeV(axis)), unit(axis));
    this.group.quaternion.setFromRotationMatrix(this.group.matrix);
    this.group.position.set(0, 0, 0).setComponent(axis, at);

    this.body.refresh(scene);
    const { skin, particles } = skinAndParticles(scene);
    let pose = 0;
    for (const part of this.body.parts) {
      for (const mesh of part.meshes) {
        this.clip(mesh);
        const e = mesh.matrixWorld.elements;
        pose = pose * 0.99 + e[0] + e[5] * 3 + e[12] * 7 + e[13] * 11 + e[14] * 13;
      }
    }
    for (const mesh of skin) this.clip(mesh);
    for (const mesh of particles) this.clip(mesh);

    // Only the skin itself: no underwear, and not the soft glow drawn around it.
    this.skinPart.meshes = skin.filter(
      (mesh) => mesh.name !== 'underwear' && (mesh.material as THREE.Material).side !== THREE.BackSide,
    );
    const skinIds = this.skinPart.meshes.map((m) => m.id).join();
    const cut = [axis, at, this.body.version, pose, skinIds].join('|');
    if (cut !== this.lastCut) {
      this.lastCut = cut;
      this.recut(at);
    }
    this.recolour();

    this.paint.transparent = xray;
    this.paint.uniforms.uFill.value = xray ? XRAY_FILL : 1;
    this.depthMesh.visible = !xray;
  }

  /** Puts the body back as it was. */
  dispose(): void {
    for (const material of this.clipped) {
      material.clippingPlanes = null;
      material.clipShadows = false;
    }
    this.clipped.clear();
    this.faceMesh.geometry.dispose();
    this.paint.dispose();
    this.depthMesh.material.dispose();
    this.faces = [];
    this.lastCut = '';
  }

  /**
   * Corrects what the pointer is over: nothing on the removed side can be hit,
   * and pointing at a cut face counts as pointing at the part it belongs to.
   */
  adjustHits(hits: THREE.Intersection[], ray: THREE.Ray): THREE.Intersection[] {
    const result = hits.filter((hit) => {
      const material = (hit.object as THREE.Mesh).material as THREE.Material | undefined;
      return material?.clippingPlanes !== this.clippingPlanes || this.plane.distanceToPoint(hit.point) >= 0;
    });
    const point = ray.intersectPlane(this.plane, new THREE.Vector3());
    const part = point && this.partAt(point);
    if (point && part) {
      const distance = ray.origin.distanceTo(point);
      result.push({ distance, point, object: part.meshes[0] });
      result.sort((a, b) => a.distance - b.distance);
    }
    return result;
  }

  private partAt(point: THREE.Vector3): BodyPart | null {
    const u = point.getComponent(planeU(this.axis));
    const v = point.getComponent(planeV(this.axis));
    // Later faces are painted over earlier ones.
    for (let i = this.faces.length - 1; i >= 0; i--) {
      const face = this.faces[i];
      if (face.solid && covers(face.solid, u, v)) return face.parts[this.ownerAt(face, u, v)];
    }
    return null;
  }

  /** Which of a face's parts this place belongs to: the one that its nearest point came from. */
  private ownerAt({ start, end }: Face, u: number, v: number): number {
    const { position } = this.faceMesh.geometry.attributes;
    let nearest = start;
    let best = Infinity;
    for (let i = start; i < end; i++) {
      const far = (position.getX(i) - u) ** 2 + (position.getY(i) - v) ** 2;
      if (far < best) [best, nearest] = [far, i];
    }
    return this.owners[nearest];
  }

  private clip(mesh: THREE.Mesh): void {
    const material = mesh.material as THREE.Material;
    if (material.clippingPlanes === this.clippingPlanes) return;
    material.clippingPlanes = this.clippingPlanes;
    material.clipShadows = true;
    this.clipped.add(material);
  }

  private recut(at: number): void {
    const faces: Face[] = [];
    const separate = [...this.body.parts.filter((part) => !isHeartChamber(part)), this.skinPart];
    const chambers = this.body.parts.filter(isHeartChamber);
    for (const parts of [...separate.map((part) => [part]), chambers]) {
      const meshes = parts.flatMap((part) => part.meshes);
      const outlines = cutPart(meshes, this.axis, at, parts.every(isVessel));
      const add = (solid: Solid | null, drawn: Outline[], area: number, rim: number) =>
        faces.push({ parts, solid, outlines: drawn, area, rim, start: 0, end: 0, materials: [] });

      for (const solid of findSolids(outlines)) {
        const { tissue } = parts[0];
        let area = solid.outer.area;
        let length = solid.outer.length;
        for (const hole of solid.holes) {
          area += hole.area; // negative for a hole
          length += hole.length;
        }
        // Thin parts get a thinner band, so it doesn't stick out on the far
        // side. In a hollow organ the band is the wall, so leave room inside.
        const room = (area / length) * (tissue === 'hollow' ? 0.6 : 1);
        const rim = tissue === 'skin' ? 0 : Math.min(RIM_CM, Math.max(0.02, room));
        add(solid, [solid.outer, ...solid.holes], solid.outer.area, rim);
      }
      for (const line of outlines) if (!line.closed) add(null, [line], 0, 0.1);
    }

    // Parts can overlap a little (a nerve inside a muscle), so paint the largest
    // first and the smallest on top.
    faces.sort((a, b) => b.area - a.area);
    const flat: FlatMesh = { points: [], depths: [], indices: [] };
    const walls = new WallOwners(chambers, this.axis, at);
    for (const face of faces) {
      const isShared = face.parts.length > 1;
      const firstIndex = flat.indices.length;
      face.start = flat.depths.length;
      if (face.solid) addFill(face.solid, flat);
      walls.addNew(flat, isShared);
      if (isShared) splitAtBorders(flat, face.start, firstIndex, walls.owners);
      if (face.rim > 0) for (const outline of face.outlines) addRim(outline, face.rim, flat);
      walls.addNew(flat, isShared);
      face.end = flat.depths.length;
    }
    this.faces = faces;
    this.owners = walls.owners;

    const count = flat.depths.length;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = flat.points[i * 2];
      positions[i * 3 + 1] = flat.points[i * 2 + 1];
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('depth', new THREE.BufferAttribute(new Float32Array(flat.depths), 1));
    geometry.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(count * 4), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(flat.indices), 1));
    // Always in view while the cut is on; the plane is wide and cheap to draw.
    this.faceMesh.frustumCulled = this.depthMesh.frustumCulled = false;
    this.faceMesh.geometry.dispose();
    this.faceMesh.geometry = this.depthMesh.geometry = geometry;
  }

  /** Follows each part's colour, which changes when it is pointed at or selected. */
  private recolour(): void {
    const tint = this.faceMesh.geometry.getAttribute('tint') as THREE.BufferAttribute | undefined;
    if (!tint) return;
    for (const face of this.faces) {
      const materials = face.parts.map((part) => part.meshes[0].material as THREE.MeshStandardMaterial);
      if (materials.every((material, i) => material === face.materials[i])) continue;
      face.materials = materials;
      const colors = materials.map((material) => material.color.clone().convertLinearToSRGB());
      const code = TISSUE_CODES[face.parts[0].tissue];
      for (let i = face.start; i < face.end; i++) {
        const color = colors[this.owners[i]];
        tint.array[i * 4] = color.r * 255;
        tint.array[i * 4 + 1] = color.g * 255;
        tint.array[i * 4 + 2] = color.b * 255;
        tint.array[i * 4 + 3] = code;
      }
      tint.needsUpdate = true;
    }
  }
}
