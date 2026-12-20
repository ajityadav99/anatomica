'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { CameraGuide, type OrbitLike } from '@/lib/cameraGuide';
import CrossSection from './CrossSection';
import ExplodeView from './ExplodeView';
import FoundPart from './FoundPart';

type Controls = OrbitLike & THREE.EventDispatcher<{ start: object }>;

/**
 * Whatever moves the camera by itself. That is the two special views of the
 * body, cross-section and explode, one at a time: this remembers where the
 * camera was and brings it back when the view is closed. And it is the search,
 * which flies to what was found.
 */
export default function BodyViews() {
  const guide = useMemo(() => new CameraGuide(), []);
  const open = useAnatomyStore((s) => s.showCrossSections || s.explodeMode);
  const get = useThree((s) => s.get);
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  const home = useRef<{ target: THREE.Vector3; position: THREE.Vector3 } | null>(null);

  useEffect(() => {
    if (!controls) return;
    if (open) {
      home.current ??= {
        target: controls.target.clone(),
        position: get().camera.position.clone(),
      };
    } else if (home.current && !useAnatomyStore.getState().found) {
      guide.aim(home.current.target, home.current.position);
    }
  }, [open, controls, guide, get]);

  // Let go of the camera as soon as the user takes hold of it.
  useEffect(() => {
    if (!controls) return;
    const release = () => guide.release();
    controls.addEventListener('start', release);
    return () => controls.removeEventListener('start', release);
  }, [controls, guide]);

  useFrame(({ camera }, seconds) => {
    if (!controls) return;
    // "Reset view" and the camera buttons have their own destination.
    if (useAnatomyStore.getState().activeCameraPreset) guide.release();
    guide.update(camera, controls, seconds);
    if (!open && !guide.moving) home.current = null;
  });

  return (
    <>
      <CrossSection guide={guide} />
      <ExplodeView guide={guide} />
      <FoundPart guide={guide} />
    </>
  );
}
