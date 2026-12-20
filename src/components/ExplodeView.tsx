'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { currentSpreadScope, useAnatomyStore } from '@/store/useAnatomyStore';
import { BodySpread } from '@/lib/bodySpread';
import { fitDistance, type CameraGuide, type OrbitLike } from '@/lib/cameraGuide';

const FOG_NORMAL = { near: 400, far: 700 };
const FOG_SPREAD = { near: 700, far: 1100 };
// The view opens at an angle: from straight ahead, the spread from front to
// back can't be seen.
const OPENING_VIEW = new THREE.Vector3(0.5, 0.15, 0.85).normalize();

/**
 * Explode view: slides the parts of the body away from each other, and backs
 * the camera off so they stay in view. The moving itself is in
 * lib/bodySpread.ts.
 */
export default function ExplodeView({ guide }: { guide: CameraGuide }) {
  const spread = useMemo(() => new BodySpread(), []);
  const framed = useRef('');

  useEffect(() => () => spread.reset(), [spread]);

  useFrame(({ scene, camera, controls }, seconds) => {
    const state = useAnatomyStore.getState();
    const { explodeMode, explodeAlone, explodeIntensity, showCrossSections, found } = state;
    const settings = explodeMode
      ? { scope: currentSpreadScope(state), alone: explodeAlone, amount: explodeIntensity }
      : null;
    // The cross-section and the search need every part in its place, so don't
    // take time closing up.
    spread.update(scene, settings, showCrossSections || found ? Infinity : seconds);

    // The camera moves further back than usual, so start the haze further away.
    if (scene.fog) Object.assign(scene.fog, explodeMode ? FOG_SPREAD : FOG_NORMAL);

    // Fit the view when the spread changes, then leave it to the user.
    const framing = settings ? Object.values(settings).join('|') : '';
    if (framing === framed.current || !controls) return;
    const opening = framed.current === '';
    framed.current = framing;
    if (!settings) return;
    const box = spread.bounds(settings);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const target = box.getCenter(new THREE.Vector3());
    const { target: lookingAt } = controls as unknown as OrbitLike;
    const direction = opening
      ? OPENING_VIEW.clone()
      : camera.position.clone().sub(lookingAt).normalize();
    const width = Math.abs(size.x * direction.z) + Math.abs(size.z * direction.x);
    const depth = Math.abs(size.x * direction.x) + Math.abs(size.z * direction.z);
    const distance = fitDistance(camera, width * 1.1, size.y * 1.1) + depth / 2;
    const position = direction.multiplyScalar(THREE.MathUtils.clamp(distance, 90, 480)).add(target);
    guide.aim(target, position);
  });

  return null;
}
