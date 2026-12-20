import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { bodyMotion } from './bodyMotion';
import { PART_LABEL, resizePart, showParts, type Choice, type MaterialFor } from './partLooks';
import { partRoot } from './partNames';
import { partsOf, type SystemId } from './structures';

/**
 * Keeps the meshes of a system looking the way the user has chosen, and lets
 * the picked part pulse. See `showParts` for what goes in. `materialFor` and
 * `isOn` must stay the same functions until their answers change.
 */
export function useParts<Kind>(
  system: SystemId,
  kinds: ReadonlyMap<THREE.Mesh, Kind>,
  { selectedId, hoveredId, isolatedId, hiddenIds, xrayMode }: Choice,
  materialFor: MaterialFor<Kind>,
  isOn?: (mesh: THREE.Mesh) => boolean,
): void {
  useEffect(() => {
    showParts(system, kinds, { selectedId, hoveredId, isolatedId, hiddenIds, xrayMode }, materialFor, isOn);
  }, [system, kinds, selectedId, hoveredId, isolatedId, hiddenIds, xrayMode, materialFor, isOn]);

  usePulse(useMemo(() => {
    const selected = partsOf(system, selectedId);
    const meshes = [...kinds.keys()].filter((mesh) => selected.has(mesh.userData[PART_LABEL[system]]));
    return [...new Set(meshes.map(partRoot))];
  }, [system, kinds, selectedId]));
}

/** Lets parts swell and shrink a little, to show that they are picked. */
export function usePulse(parts: readonly THREE.Object3D[]): void {
  useEffect(() => () => parts.forEach((part) => resizePart(part, 1)), [parts]);
  useFrame(() => {
    const size = 1 + Math.sin(Date.now() * 0.003) * 0.015 * bodyMotion();
    for (const part of parts) resizePart(part, size);
  });
}
