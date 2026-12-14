// ─── ANATOMICA — Blood-flow path definitions (Phase 17, functional physiology) ──
//
// Declarative routing for the colour-coded blood-flow particle traces drawn by
// BloodFlowParticles.tsx. Each path is an ordered list of waypoints; the
// component resolves every waypoint to a 3-D point (in the circulatory GLB's
// local metre frame) and threads a CatmullRom curve through them, then streams
// instanced particles along the curve.
//
// COORDINATE FRAME
//   Waypoint anchors are looked up in
//   /models/circulatory/bloodflow-anchors.json (slug → [x,y,z], metres,
//   Y-up, patient-left = +X). The particles render inside the same
//   AT_SCALE / AT_ROTATION / AT_POSITION group as the vessels, so anchored
//   points land exactly on the real arteries/veins.
//
// OXYGENATION (the physiology that makes this a teaching tool, not a toy)
//   oxy = 1 → oxygenated  (rendered red)
//   oxy = 0 → deoxygenated (rendered blue)
//   Colour interpolates between successive waypoints, so the segment where
//   oxy flips IS the capillary bed:
//     • systemic paths flip 1 → 0 at the tissue capillaries (O₂ off-loaded)
//     • the pulmonary loop is INVERTED — it flips 0 → 1 at the lung
//       capillaries (O₂ picked up). The pulmonary artery therefore carries
//       BLUE blood and the pulmonary veins carry RED blood, which is the
//       single most-confused fact in cardiovascular physiology.
//
// VIRTUAL WAYPOINTS
//   A few points have no distinct mesh to anchor to and are synthesised by
//   the component from a real anchor + offset (see VIRTUAL_POINTS there):
//     • heart_lv / heart_rv / heart_ra / heart_la — the four chambers share
//       one geometry in the source GLB, so we fan them out around the heart
//       centroid as the four flow termini.
//     • lung_r / lung_l — the four pulmonary-artery nodes also share one
//       geometry; there is no lung mesh in the circulatory model, so the
//       capillary bed is placed in the lung field beside the pulmonary trunk.

export type Oxy = 0 | 1;

export interface FlowWaypoint {
  /** Slug in bloodflow-anchors.json, OR... */
  anchor?: string;
  /** ...a virtual point id synthesised at runtime. Exactly one of the two. */
  virtual?: string;
  /** 1 = oxygenated (red), 0 = deoxygenated (blue). */
  oxy: Oxy;
}

export interface FlowPath {
  id: string;
  label: string;
  loop: 'systemic' | 'pulmonary';
  /** How many particles stream along this path. Scaled to path length. */
  particles: number;
  waypoints: FlowWaypoint[];
}

// Vivid, slightly emissive-reading endpoints (BloodFlowParticles uses an
// unlit material, so these are the colours seen on screen). Tuned brighter
// than VESSEL_COLORS so flowing cells pop against the tissue-toned vessels.
export const BLOOD_OXYGENATED = '#ff2436'; // arterial / pulmonary-vein red
export const BLOOD_DEOXYGENATED = '#2f6bff'; // venous / pulmonary-artery blue
// Capillary exchange beds render at the midpoint of the two — a magenta /
// violet that reads as "neither fully red nor blue" (gas exchange in progress).
export const BLOOD_CAPILLARY = '#b14bd8';

// Ids of the synthesised waypoints, resolved in BloodFlowParticles.
export const VIRTUAL_IDS = [
  'heart_lv',
  'heart_rv',
  'heart_ra',
  'heart_la',
  'lung_r',
  'lung_l',
] as const;
export type VirtualId = (typeof VIRTUAL_IDS)[number];

const ox = (anchor: string): FlowWaypoint => ({ anchor, oxy: 1 });
const de = (anchor: string): FlowWaypoint => ({ anchor, oxy: 0 });
const oxV = (virtual: string): FlowWaypoint => ({ virtual, oxy: 1 });
const deV = (virtual: string): FlowWaypoint => ({ virtual, oxy: 0 });

export const FLOW_PATHS: FlowPath[] = [
  // ── SYSTEMIC: right lower limb ───────────────────────────────────
  {
    id: 'systemic_leg_r',
    label: 'Right lower limb',
    loop: 'systemic',
    particles: 24,
    waypoints: [
      oxV('heart_lv'),
      ox('ascending_aorta'),
      ox('aortic_arch'),
      ox('thoracic_aorta'),
      ox('abdominal_aorta'),
      ox('common_iliac_artery_r'),
      ox('external_iliac_artery_r'),
      ox('femoral_artery_r'),
      // capillary bed — oxy flips here (artery → vein junction)
      de('femoral_vein_r'),
      de('external_iliac_vein_r'),
      de('common_iliac_vein_r'),
      de('inferior_vena_cava_abdominal_part'),
      de('inferior_vena_cava_thoracic_part'),
      deV('heart_ra'),
    ],
  },
  // ── SYSTEMIC: left lower limb ────────────────────────────────────
  {
    id: 'systemic_leg_l',
    label: 'Left lower limb',
    loop: 'systemic',
    particles: 24,
    waypoints: [
      oxV('heart_lv'),
      ox('ascending_aorta'),
      ox('aortic_arch'),
      ox('thoracic_aorta'),
      ox('abdominal_aorta'),
      ox('common_iliac_artery_l'),
      ox('external_iliac_artery_l'),
      ox('femoral_artery_l'),
      de('femoral_vein_l'),
      de('external_iliac_vein_l'),
      de('common_iliac_vein_l'),
      de('inferior_vena_cava_abdominal_part'),
      de('inferior_vena_cava_thoracic_part'),
      deV('heart_ra'),
    ],
  },
  // ── SYSTEMIC: right upper limb ───────────────────────────────────
  {
    id: 'systemic_arm_r',
    label: 'Right upper limb',
    loop: 'systemic',
    particles: 20,
    waypoints: [
      oxV('heart_lv'),
      ox('ascending_aorta'),
      ox('aortic_arch'),
      ox('right_subclavian_artery'),
      ox('axillary_artery_r'),
      ox('brachial_artery_r'),
      ox('radial_artery_r'),
      de('basilic_vein_r'),
      de('brachial_veins_r'),
      de('axillary_vein_r'),
      de('right_subclavian_vein'),
      de('right_brachiocephalic_vein'),
      de('superior_vena_cava'),
      deV('heart_ra'),
    ],
  },
  // ── SYSTEMIC: left upper limb ────────────────────────────────────
  {
    id: 'systemic_arm_l',
    label: 'Left upper limb',
    loop: 'systemic',
    particles: 20,
    waypoints: [
      oxV('heart_lv'),
      ox('ascending_aorta'),
      ox('aortic_arch'),
      ox('left_subclavian_artery'),
      ox('axillary_artery_l'),
      ox('brachial_artery_l'),
      ox('radial_artery_l'),
      de('basilic_vein_l'),
      de('brachial_veins_l'),
      de('axillary_vein_l'),
      de('left_subclavian_vein'),
      de('left_brachiocephalic_vein'),
      de('superior_vena_cava'),
      deV('heart_ra'),
    ],
  },
  // ── SYSTEMIC: head & neck, right ─────────────────────────────────
  {
    id: 'systemic_head_r',
    label: 'Head & neck (right)',
    loop: 'systemic',
    particles: 16,
    waypoints: [
      oxV('heart_lv'),
      ox('ascending_aorta'),
      ox('aortic_arch'),
      ox('brachiocephalic_trunk'),
      ox('right_common_carotid_artery'),
      de('internal_jugular_vein_r'),
      de('right_brachiocephalic_vein'),
      de('superior_vena_cava'),
      deV('heart_ra'),
    ],
  },
  // ── SYSTEMIC: head & neck, left ──────────────────────────────────
  {
    id: 'systemic_head_l',
    label: 'Head & neck (left)',
    loop: 'systemic',
    particles: 16,
    waypoints: [
      oxV('heart_lv'),
      ox('ascending_aorta'),
      ox('aortic_arch'),
      ox('left_common_carotid_artery'),
      de('internal_jugular_vein_l'),
      de('left_brachiocephalic_vein'),
      de('superior_vena_cava'),
      deV('heart_ra'),
    ],
  },
  // ── PULMONARY: right lung (oxygenation INVERTED) ─────────────────
  {
    id: 'pulmonary_r',
    label: 'Pulmonary circuit (right)',
    loop: 'pulmonary',
    particles: 16,
    waypoints: [
      deV('heart_rv'),
      de('pulmonary_trunk'),
      deV('lung_r'),
      // lung capillary bed — oxy flips 0 → 1 (O₂ picked up)
      ox('right_superior_pulmonary_vein'),
      ox('right_inferior_pulmonary_vein'),
      oxV('heart_la'),
    ],
  },
  // ── PULMONARY: left lung (oxygenation INVERTED) ──────────────────
  {
    id: 'pulmonary_l',
    label: 'Pulmonary circuit (left)',
    loop: 'pulmonary',
    particles: 16,
    waypoints: [
      deV('heart_rv'),
      de('pulmonary_trunk'),
      deV('lung_l'),
      ox('left_superior_pulmonary_vein'),
      ox('left_inferior_pulmonary_vein'),
      oxV('heart_la'),
    ],
  },
];
