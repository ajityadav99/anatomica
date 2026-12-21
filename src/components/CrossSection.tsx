'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { BodyCut } from '@/lib/bodyCut';
import { fitDistance, type CameraGuide, type OrbitLike } from '@/lib/cameraGuide';
import { CUT_PLANES, cutPosition, type CutPlane } from '@/lib/cutPlanes';
import { planeU, planeV } from '@/lib/meshSection';
import { currentLook } from '@/lib/backgrounds';

/**
 * Cross-section view: slices the body with one of the three anatomical planes.
 * The cutting itself is in lib/bodyCut.ts; this connects it to the scene, aims
 * the camera at the cut, and draws the frame and the handle that moves it.
 */
export default function CrossSection({ guide }: { guide: CameraGuide }) {
  const active = useAnatomyStore((s) => s.showCrossSections);
  return active ? <ActiveCut guide={guide} /> : null;
}

/** For each plane: the side to look from, and how much has to fit in view (cm). */
const VIEWS: Record<CutPlane, { from: [number, number, number]; width: number; height: number }> = {
  transverse: { from: [0, 0.8, 0.6], width: 95, height: 64 },
  sagittal: { from: [0.85, 0.12, 0.52], width: 70, height: 188 },
  coronal: { from: [0.52, 0.12, 0.85], width: 95, height: 188 },
};

/** The frame drawn round the body, from and to along x, y and z. */
const FRAME: [number, number][] = [[-40, 40], [-96, 84], [-21, 21]];
/** Where the handle sits on the frame. */
const HANDLE: Record<CutPlane, [number, number, number]> = {
  transverse: [40, 0, 0],
  sagittal: [0, 10, 21],
  coronal: [40, 10, 0],
};

function ActiveCut({ guide }: { guide: CameraGuide }) {
  const cut = useMemo(() => new BodyCut(), []);
  const get = useThree((s) => s.get);
  const plane = useAnatomyStore((s) => s.cutPlane);
  const flipped = useAnatomyStore((s) => s.cutFlipped);
  const draggingRef = useRef(false);
  // Height of the cut that the camera has already been moved for.
  const followed = useRef(0);

  useEffect(() => {
    const { gl, events, setEvents } = get();
    const filter = events.filter;
    gl.localClippingEnabled = true;
    setEvents({ filter: (hits, state) => cut.adjustHits(hits, state.raycaster.ray) });
    return () => {
      gl.localClippingEnabled = false;
      setEvents({ filter });
      cut.dispose();
    };
  }, [cut, get]);

  // Turn to face the cut whenever it starts, changes direction or is flipped.
  useEffect(() => {
    const at = cutPosition(plane, useAnatomyStore.getState().cutDepths[plane]);
    const { from, width, height } = VIEWS[plane];
    const { axis } = CUT_PLANES[plane];
    const target = new THREE.Vector3(0, plane === 'transverse' ? at : -7, 0);
    const direction = new THREE.Vector3(...from).normalize();
    if (flipped) direction.setComponent(axis, -direction.getComponent(axis));
    const distance = fitDistance(get().camera, width, height);
    guide.aim(target, direction.multiplyScalar(distance).add(target));
    followed.current = at;
  }, [plane, flipped, guide, get]);

  useFrame(({ scene, camera, controls }) => {
    const { cutPlane, cutDepths, cutFlipped, xrayMode } = useAnatomyStore.getState();
    const depth = cutDepths[cutPlane];
    cut.update(scene, { plane: cutPlane, depth, flipped: cutFlipped, xray: xrayMode });

    // A horizontal cut is seen close up, so keep it in view as it moves.
    const at = cutPosition(cutPlane, depth);
    if (cutPlane === 'transverse' && at !== followed.current && !draggingRef.current && controls) {
      const by = new THREE.Vector3(0, at - followed.current, 0);
      guide.shift(by, camera, controls as unknown as OrbitLike);
      followed.current = at;
    }
  });

  return (
    <primitive object={cut.group}>
      <PlaneFrame plane={plane} />
      <PlaneHandle plane={plane} draggingRef={draggingRef} />
    </primitive>
  );
}

/** A thin outline that shows where the plane is. */
function PlaneFrame({ plane }: { plane: CutPlane }) {
  const geometry = useMemo(() => {
    const { axis } = CUT_PLANES[plane];
    const [u0, u1] = FRAME[planeU(axis)];
    const [v0, v1] = FRAME[planeV(axis)];
    return new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(u0, v0, 0),
      new THREE.Vector3(u1, v0, 0),
      new THREE.Vector3(u1, v1, 0),
      new THREE.Vector3(u0, v1, 0),
    ]);
  }, [plane]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const { cut } = useAnatomyStore(currentLook);
  return (
    <lineLoop geometry={geometry}>
      <lineBasicMaterial color={cut} transparent opacity={0.45} />
    </lineLoop>
  );
}

/** A flat double arrow, pointing up and down, about as long as it is in cm. */
const ARROW = new THREE.Shape(
  [
    [0, 6], [1.9, 2.9], [0.6, 2.9], [0.6, -2.9], [1.9, -2.9],
    [0, -6], [-1.9, -2.9], [-0.6, -2.9], [-0.6, 2.9], [-1.9, 2.9],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
);

/** A double arrow on the edge of the frame: drag it to move the cut. */
function PlaneHandle({ plane, draggingRef }: { plane: CutPlane; draggingRef: RefObject<boolean> }) {
  const ref = useRef<THREE.Group>(null);
  const get = useThree((s) => s.get);
  const [held, setHeld] = useState(false);
  const { axis, from, to } = CUT_PLANES[plane];
  const place = HANDLE[plane];

  // Keep it readable from anywhere: turn its flat side to the camera, stretch it
  // when it is seen from near one end, and keep its size on screen at any zoom.
  useFrame(({ camera }) => {
    const handle = ref.current;
    if (!handle?.parent) return;
    const toCamera = handle.parent.worldToLocal(camera.position.clone()).sub(handle.position);
    const size = toCamera.length() / 180;
    const along = new THREE.Vector3(0, 0, 1);
    const facing = toCamera.normalize().projectOnPlane(along);
    const stretch = 1 / Math.max(0.35, facing.length());
    if (facing.lengthSq() < 1e-6) facing.set(1, 0, 0);
    facing.normalize();
    const across = new THREE.Vector3().crossVectors(along, facing);
    handle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, along, facing));
    handle.scale.set(size, size * stretch, size);
  });

  const startDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!ref.current) return;
    e.stopPropagation();
    const { camera, size } = get();
    const controls = get().controls as unknown as { enabled: boolean } | null;
    const startDepth = useAnatomyStore.getState().cutDepths[plane];
    const { clientX, clientY } = e.nativeEvent;

    // How many pixels the handle moves on screen for 1 cm along the cut.
    const here = ref.current.getWorldPosition(new THREE.Vector3());
    const pixelsPerCm = (fitDistance(camera, 0, 1) * size.height) / camera.position.distanceTo(here);
    const there = here.clone();
    there.setComponent(axis, there.getComponent(axis) + 1);
    here.project(camera);
    there.project(camera);
    const dx = ((there.x - here.x) * size.width) / 2;
    const dy = ((here.y - there.y) * size.height) / 2;
    // Seen nearly end-on, 1 cm is almost no pixels; don't let the cut race off.
    const scale = Math.max(dx * dx + dy * dy, (0.3 * pixelsPerCm) ** 2);

    const move = (event: PointerEvent) => {
      const cm = ((event.clientX - clientX) * dx + (event.clientY - clientY) * dy) / scale;
      useAnatomyStore.getState().setCutDepth(startDepth + cm / (to - from));
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      if (controls) controls.enabled = true;
      draggingRef.current = false;
      document.body.style.cursor = 'default';
      setHeld(false);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    if (controls) controls.enabled = false;
    draggingRef.current = true;
    document.body.style.cursor = 'grabbing';
    setHeld(true);
  };

  const { cut, cutHeld } = useAnatomyStore(currentLook);
  const color = held ? cutHeld : cut;
  return (
    <group
      ref={ref}
      position={[place[planeU(axis)], place[planeV(axis)], 0]}
      onPointerDown={startDrag}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!draggingRef.current) document.body.style.cursor = 'grab';
      }}
      onPointerOut={() => {
        if (!draggingRef.current) document.body.style.cursor = 'default';
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <mesh renderOrder={20}>
        <shapeGeometry args={[ARROW]} />
        <meshBasicMaterial color={color} depthTest={false} toneMapped={false} transparent side={THREE.DoubleSide} />
      </mesh>
      {/* A larger invisible target, easy to grab with a finger. */}
      <mesh>
        <boxGeometry args={[8, 16, 1]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
