'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SKIN_GROUP } from '@/lib/bodyParts';
import type { CameraGuide, OrbitLike } from '@/lib/cameraGuide';
import { Glow, PartWatch, bestView, slideAside } from '@/lib/foundView';
import { currentlyFound, openPanels } from '@/lib/showStructure';
import { partsInBody } from '@/lib/structures';
import { useAnatomyStore } from '@/store/useAnatomyStore';

/** A whole system is easy to see, and too much to draw twice. */
const MOST_PARTS = 250;
/** The details panel takes this much of the right side (px). */
const PANEL = 320;

/**
 * Shows where the last search result is: lets it glow through whatever is in
 * front, and flies the camera to it once it has turned up in the scene.
 */
export default function FoundPart({ guide }: { guide: CameraGuide }) {
  const found = useAnatomyStore(currentlyFound);
  const gender = useAnatomyStore((s) => s.gender);
  const skinSampleSite = useAnatomyStore((s) => s.skinSampleSite);
  const ids = useMemo(
    () => (found ? partsInBody(found, { gender, skinSampleSite }) : []),
    [found, gender, skinSampleSite],
  );
  const watch = useMemo(() => (found ? new PartWatch(found.system) : null), [found]);
  const glow = useMemo(() => new Glow(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  useLayoutEffect(() => () => glow.show([]), [glow, watch]);

  const isPanelOpen = useAnatomyStore((s) => openPanels(s).length > 0);
  const isAside = useRef(false);

  useFrame(({ scene, camera: anyCamera, controls, size }, seconds) => {
    const camera = anyCamera as THREE.PerspectiveCamera;
    // Show it in the middle of what the details panel leaves free. After that,
    // let the picture stay where it is until no panel is open.
    if (!isPanelOpen) isAside.current = false;
    else if (found) isAside.current = true;
    const share = PANEL / size.width;
    const taken = isAside.current && share < 0.5 ? share : 0;
    slideAside(camera, taken, seconds);

    glow.follow(camera, size.height);
    if (!watch || ids.length === 0 || !controls) return;

    const before = watch.state;
    if (watch.update(scene, ids, seconds)) glow.show(ids.length <= MOST_PARTS ? watch.meshes : []);
    if (watch.state === before) return;
    useAnatomyStore.setState({ locating: watch.state === 'here' ? null : watch.state });
    if (watch.state !== 'here') return;

    const skin: THREE.Mesh[] = [];
    for (const body of scene.getObjectsByProperty('name', SKIN_GROUP)) {
      body.traverse((object) => {
        if (object instanceof THREE.Mesh) skin.push(object);
      });
    }
    const { target, position } = bestView(watch.box, skin, camera, taken);
    const orbit = controls as unknown as OrbitLike & { minDistance: number };
    orbit.minDistance = Math.min(orbit.minDistance, position.distanceTo(target));
    guide.aim(target, position);
  });

  return <primitive object={glow.group} />;
}
