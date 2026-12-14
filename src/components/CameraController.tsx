'use client';

import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useAnatomyStore, CAMERA_PRESETS } from '@/store/useAnatomyStore';

/**
 * Controls camera movement, preset angles, and smooth transitions.
 * Responds to keyboard shortcuts and store state changes.
 */
export default function CameraController() {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const activeCameraPreset = useAnatomyStore((s) => s.activeCameraPreset);
  const setCameraPreset = useAnatomyStore((s) => s.setCameraPreset);

  // Animation state
  const animating = useRef(false);
  const animStart = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 }>({
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });
  const animEnd = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 }>({
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });
  const animProgress = useRef(0);

  // Handle preset changes
  useEffect(() => {
    if (activeCameraPreset && controlsRef.current) {
      const preset = CAMERA_PRESETS.find((p) => p.key === activeCameraPreset);
      if (preset) {
        animStart.current.pos.copy(camera.position);
        animStart.current.target.copy(controlsRef.current.target);
        animEnd.current.pos.set(...preset.position);
        animEnd.current.target.set(...preset.target);
        animProgress.current = 0;
        animating.current = true;
      }
    }
  }, [activeCameraPreset, camera]);

  // Smooth camera animation
  useFrame((_, delta) => {
    if (animating.current && controlsRef.current) {
      animProgress.current += delta * 2.5; // speed
      const t = Math.min(animProgress.current, 1);
      // Ease in-out
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      camera.position.lerpVectors(animStart.current.pos, animEnd.current.pos, ease);
      controlsRef.current.target.lerpVectors(
        animStart.current.target,
        animEnd.current.target,
        ease
      );
      controlsRef.current.update();

      if (t >= 1) {
        animating.current = false;
        setCameraPreset(null);
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      target={[0, 0, 0]}
      enableDamping
      dampingFactor={0.08}
      minDistance={30}
      maxDistance={500}
      enablePan
      panSpeed={1.0}
      rotateSpeed={0.8}
      zoomSpeed={1.2}
      makeDefault
    />
  );
}
