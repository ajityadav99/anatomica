import * as THREE from 'three';

/** The parts of the orbit controls that are needed here. */
export interface OrbitLike {
  target: THREE.Vector3;
  update(): void;
}

/** Distance at which something this wide and tall (cm) just fits the view. */
export function fitDistance(camera: THREE.Camera, width: number, height: number): number {
  const { fov, aspect } = camera as THREE.PerspectiveCamera;
  return Math.max(height, width / aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
}

/**
 * Glides the camera round the body to a new spot. It only suggests: call
 * `release` as soon as the user takes hold of the view.
 */
export class CameraGuide {
  private goal: { target: THREE.Vector3; offset: THREE.Spherical } | null = null;

  get moving(): boolean {
    return this.goal !== null;
  }

  /** Look at `target` from `position`. */
  aim(target: THREE.Vector3, position: THREE.Vector3): void {
    const offset = new THREE.Spherical().setFromVector3(position.clone().sub(target));
    this.goal = { target: target.clone(), offset };
  }

  /** Move the view along without turning it. */
  shift(by: THREE.Vector3, camera: THREE.Camera, controls: OrbitLike): void {
    if (!this.goal) this.aim(controls.target, camera.position);
    this.goal!.target.add(by);
  }

  release(): void {
    this.goal = null;
  }

  /** Call every frame. */
  update(camera: THREE.Camera, controls: OrbitLike, seconds: number): void {
    if (!this.goal) return;
    const { target, offset } = this.goal;
    const step = 1 - Math.exp(-6 * seconds);
    const now = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    // Go round the shorter way.
    const turn =
      THREE.MathUtils.euclideanModulo(offset.theta - now.theta + Math.PI, Math.PI * 2) - Math.PI;
    const tilt = offset.phi - now.phi;
    const zoom = offset.radius - now.radius;
    const arrived =
      Math.abs(turn) + Math.abs(tilt) < 1e-3 &&
      Math.abs(zoom) < 0.1 &&
      controls.target.distanceTo(target) < 0.05;

    if (arrived) {
      controls.target.copy(target);
      now.copy(offset);
      this.goal = null;
    } else {
      controls.target.lerp(target, step);
      now.theta += turn * step;
      now.phi += tilt * step;
      now.radius += zoom * step;
      now.makeSafe();
    }
    camera.position.setFromSpherical(now).add(controls.target);
    controls.update();
  }
}
