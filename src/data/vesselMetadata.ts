// ─── ANATOMICA — Cardiovascular metadata (Phase 3) ─────────────────
//
// Lightweight catalogue describing the heart parts and major vessels we
// surface in the UI. The full mesh inventory (676 named meshes) lives in
// `public/models/circulatory/index.json` — this module just curates the
// "headline" entries that get a friendly display name + short fact when
// the user clicks them.
//
// Slug convention matches MuscularSystem.tsx's slugifyName: lowercase,
// non-alphanumerics → "_", side suffix `.r`/`.l` → trailing `_r` / `_l`.
// E.g. raw mesh name "Right common carotid artery" → slug
// "right_common_carotid_artery" (no side suffix because the mesh name
// already encodes the side word). "Brachiocephalic trunk" →
// "brachiocephalic_trunk" (midline).
//
// Adding entries: clone an existing one, set the slug to match the mesh
// id you see in the BoneHoverTooltip when you hover the vessel in the
// 3D viewport. Slugs not in this catalog still highlight on hover and
// get their raw name shown in the tooltip — they just don't have a
// curated description.

export type VesselRegion = 'heart' | 'arteries' | 'veins';
export type VesselType = 'chamber' | 'valve' | 'papillary' | 'coronary'
  | 'systemic_artery' | 'pulmonary_artery'
  | 'systemic_vein' | 'pulmonary_vein';

export interface VesselData {
  /** Slug used to identify a clicked mesh — matches slugifyName output. */
  id: string;
  /** Friendly display name shown in tooltip / info panel. */
  name: string;
  region: VesselRegion;
  type: VesselType;
  /** One-sentence anatomical description. Plain prose, no markup. */
  description: string;
}

export const VESSEL_COLORS = {
  heart: '#c0392b',          // muscle-red, slightly deeper than muscle surface
  artery: '#b94a48',         // bright oxygenated red
  vein: '#3a5fcd',           // venous blue
  hover: '#ff6b6b',
  selected: '#ffa07a',
  highlight: '#ffe066',
} as const;

// Curated highlight catalogue. Order is for readability only — IDs are
// looked up via the map below at runtime.
export const ALL_VESSELS: VesselData[] = [
  // ── Heart chambers ────────────────────────────────────────────
  {
    id: 'right_atrium',
    name: 'Right atrium',
    region: 'heart',
    type: 'chamber',
    description:
      'Receives deoxygenated blood from the systemic circulation via the superior and inferior venae cavae and the coronary sinus, and pumps it into the right ventricle through the right atrioventricular (tricuspid) valve.',
  },
  {
    id: 'right_ventricle',
    name: 'Right ventricle',
    region: 'heart',
    type: 'chamber',
    description:
      'Pumps deoxygenated blood through the pulmonary valve into the pulmonary trunk for gas exchange in the lungs.',
  },
  {
    id: 'left_atrium',
    name: 'Left atrium',
    region: 'heart',
    type: 'chamber',
    description:
      'Receives oxygenated blood from the four pulmonary veins and pumps it into the left ventricle through the left atrioventricular (mitral) valve.',
  },
  {
    id: 'left_ventricle',
    name: 'Left ventricle',
    region: 'heart',
    type: 'chamber',
    description:
      'The strongest chamber: pumps oxygenated blood through the aortic valve into the aorta to supply the systemic circulation.',
  },

  // ── Coronary supply ──────────────────────────────────────────
  {
    id: 'left_coronary_artery',
    name: 'Left coronary artery',
    region: 'heart',
    type: 'coronary',
    description:
      'Arises from the left aortic sinus and quickly branches into the anterior interventricular (LAD) and circumflex arteries to supply most of the left ventricle, the interventricular septum, and the left atrium.',
  },
  {
    id: 'right_coronary_artery',
    name: 'Right coronary artery',
    region: 'heart',
    type: 'coronary',
    description:
      'Arises from the right aortic sinus and supplies the right atrium, most of the right ventricle, and (in right-dominant circulations) the inferior wall of the left ventricle.',
  },
  {
    id: 'anterior_interventricular_artery',
    name: 'Anterior interventricular artery (LAD)',
    region: 'heart',
    type: 'coronary',
    description:
      'The "left anterior descending" — runs in the anterior interventricular sulcus to supply the anterior wall of both ventricles and most of the interventricular septum. Its occlusion is the classic cause of an anterior wall myocardial infarction.',
  },
  {
    id: 'circumflex_artery_of_heart',
    name: 'Circumflex artery',
    region: 'heart',
    type: 'coronary',
    description:
      'Wraps leftward in the coronary sulcus from the left coronary artery, supplying the left atrium and the lateral wall of the left ventricle.',
  },
  {
    id: 'coronary_sinus',
    name: 'Coronary sinus',
    region: 'heart',
    type: 'coronary',
    description:
      'The largest cardiac vein — runs in the posterior coronary sulcus and drains the bulk of the cardiac venous return into the right atrium.',
  },

  // ── Major systemic arteries ──────────────────────────────────
  // (slugs follow slugifyName; mesh names from CardioVascular41.fbx
  //  are typically things like "Aortic arch", "Thoracic aorta",
  //  "Right common carotid artery" → "right_common_carotid_artery".)
  {
    id: 'aortic_arch',
    name: 'Aortic arch',
    region: 'arteries',
    type: 'systemic_artery',
    description:
      'The arching continuation of the ascending aorta in the superior mediastinum, giving rise to the brachiocephalic trunk, the left common carotid, and the left subclavian arteries before continuing as the descending thoracic aorta.',
  },
  {
    id: 'ascending_aorta',
    name: 'Ascending aorta',
    region: 'arteries',
    type: 'systemic_artery',
    description:
      'The first segment of the aorta, rising from the aortic valve. Its sinuses give origin to the right and left coronary arteries.',
  },
  {
    id: 'thoracic_aorta',
    name: 'Thoracic aorta',
    region: 'arteries',
    type: 'systemic_artery',
    description:
      'The descending segment of the aorta in the posterior mediastinum, supplying intercostal, bronchial, oesophageal, and superior phrenic branches before passing through the diaphragm.',
  },
  {
    id: 'abdominal_aorta',
    name: 'Abdominal aorta',
    region: 'arteries',
    type: 'systemic_artery',
    description:
      'The descending aorta below the diaphragm. Gives off the celiac trunk, the superior and inferior mesenteric arteries, the renal arteries, and bifurcates at L4 into the common iliac arteries.',
  },
  {
    id: 'brachiocephalic_trunk',
    name: 'Brachiocephalic trunk',
    region: 'arteries',
    type: 'systemic_artery',
    description:
      'The first branch of the aortic arch — divides behind the right sternoclavicular joint into the right common carotid and right subclavian arteries.',
  },
  {
    id: 'pulmonary_trunk',
    name: 'Pulmonary trunk',
    region: 'arteries',
    type: 'pulmonary_artery',
    description:
      'Carries deoxygenated blood from the right ventricle. Bifurcates into the left and right pulmonary arteries beneath the aortic arch.',
  },

  // ── Major systemic veins ─────────────────────────────────────
  {
    id: 'superior_vena_cava',
    name: 'Superior vena cava',
    region: 'veins',
    type: 'systemic_vein',
    description:
      'Returns deoxygenated blood from the head, neck, upper limbs, and thorax to the right atrium. Formed by the union of the two brachiocephalic veins.',
  },
  {
    id: 'inferior_vena_cava',
    name: 'Inferior vena cava',
    region: 'veins',
    type: 'systemic_vein',
    description:
      'The largest vein in the body — returns deoxygenated blood from everything below the diaphragm to the right atrium. Formed at L5 by the union of the two common iliac veins.',
  },
];

// Index for O(1) lookup by mesh slug.
const VESSEL_BY_ID = new Map(ALL_VESSELS.map((v) => [v.id, v]));
export function getVesselById(id: string): VesselData | undefined {
  return VESSEL_BY_ID.get(id);
}

/**
 * Turn a runtime slug (output of slugifyName) back into a readable label
 * for vessels that aren't in the curated catalogue. Trailing `_r` / `_l`
 * become `(right)` / `(left)`; remaining underscores become spaces;
 * the first letter is capitalised.
 *
 * `right_common_carotid_artery` → `Right common carotid artery`
 * `external_carotid_artery_r`   → `External carotid artery (right)`
 */
export function prettifyVesselSlug(slug: string): string {
  let side = '';
  let core = slug;
  if (slug.endsWith('_r')) {
    side = ' (right)';
    core = slug.slice(0, -2);
  } else if (slug.endsWith('_l')) {
    side = ' (left)';
    core = slug.slice(0, -2);
  }
  const text = core.replace(/_/g, ' ').trim();
  if (text.length === 0) return slug;
  const titled = text.charAt(0).toUpperCase() + text.slice(1);
  return titled + side;
}

/**
 * Friendly-name resolver for any vessel slug — returns the curated name
 * when one exists, otherwise falls back to `prettifyVesselSlug`.
 */
export function getVesselDisplayName(id: string): string {
  const curated = VESSEL_BY_ID.get(id);
  if (curated) return curated.name;
  return prettifyVesselSlug(id);
}

/** Side detector — derived from the slug's `_r` / `_l` suffix. */
export function getVesselSide(id: string): 'left' | 'right' | 'center' {
  if (id.endsWith('_r')) return 'right';
  if (id.endsWith('_l')) return 'left';
  return 'center';
}
