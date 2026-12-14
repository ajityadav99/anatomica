// ─── ANATOMICA RENDER TRANSFORMS ─────────────────────────────────────
//
// Shared transform constants used by both SkeletalSystem.tsx (for the
// Z-Anatomy hand-bones.glb / foot-bones.glb) and MuscularSystem.tsx (for
// the Z-Anatomy hand.glb / foot.glb muscle GLBs). Keeping them in one
// module guarantees the bones and muscles live in the exact same world
// frame, which is what makes the puzzle-fit work.
//
// Z-Anatomy world frame (after FBX2glTF export of the PC-Version
// MuscularSystem100.fbx / SkeletalSystem100.fbx):
//   * units: meters
//   * orientation: Y-up
//   * sacrum at y ≈ 0.923 m, floor at y = 0
//   * patient's right at -X (matches Anatomica)
//
// Anatomica render frame:
//   * units: centimetres (cm)
//   * orientation: Y-up
//   * pelvis center at origin (Y = 0)
//
// The base AT transform converts: scale × 100 (m → cm), shift Y by
// −AT_SACRUM_Y_CM so sacrum lands at Y = 0.

export const AT_SACRUM_Y_CM = 92.3;
export const AT_SCALE: [number, number, number] = [100, 100, 100];
export const AT_ROTATION: [number, number, number] = [0, 0, 0];
export const AT_POSITION: [number, number, number] = [0, -AT_SACRUM_Y_CM, 0];

// ─── DISTAL-EXTREMITY ALIGNMENT OFFSET ───────────────────────────────
//
// HISTORICAL: When the proximal skeleton was BP3D and only the hand/foot
// were Z-Anatomy, a +1.33 cm wrist shift and +2.87 cm ankle shift were
// needed to bridge the cadaver-scan proportion mismatch (BP3D's radius
// didn't quite reach Z-Anatomy's carpals; same for tibia → talus).
//
// Since the migration to a Z-Anatomy-based whole skeleton (preprocess-
// bones.mjs), every bone shares one cadaver scan and the gap is zero.
// The constants are kept at 0 — and distalRegionPosition() kept exported —
// so MuscularSystem.tsx (which calls distalRegionPosition for the
// hand.glb / foot.glb muscle wrappers) compiles unchanged. If a future
// muscle re-bake reintroduces a distal mismatch, restore non-zero values
// here rather than scattering offsets through the rendering code.
export const HAND_Y_OFFSET_CM = 0;
export const FOOT_Y_OFFSET_CM = 0;

export type DistalRegion = 'hand' | 'foot';

/**
 * Returns the position offset (cm, Anatomica frame) to apply to a
 * Z-Anatomy distal-extremity GLB so its proximal joint meets the
 * matching BP3D bone. For non-distal regions or unrecognised tags, the
 * base AT_POSITION is returned unchanged.
 */
export function distalRegionPosition(
  region: DistalRegion | null | undefined,
): [number, number, number] {
  const [bx, by, bz] = AT_POSITION;
  if (region === 'hand') return [bx, by + HAND_Y_OFFSET_CM, bz];
  if (region === 'foot') return [bx, by + FOOT_Y_OFFSET_CM, bz];
  return [bx, by, bz];
}

/**
 * URL-pattern detector for the distal-extremity GLBs. Used by
 * MuscularSystem so we can apply the per-region Y offset only to
 * hand.glb / foot.glb / hand-bones.glb / foot-bones.glb without wiring
 * it into the broader REGIONAL_SOURCES catalog.
 */
export function detectDistalRegionFromUrl(url: string): DistalRegion | null {
  if (/\/(hand)(-bones)?\.glb$/i.test(url)) return 'hand';
  if (/\/(foot)(-bones)?\.glb$/i.test(url)) return 'foot';
  return null;
}
