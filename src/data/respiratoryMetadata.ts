// ─── ANATOMICA — Respiratory metadata (Phase 4) ────────────────────
//
// Lightweight catalogue describing the airways, lungs, pleural sac and
// the diaphragm we surface in the UI. The full mesh inventory ships in
// `public/models/respiratory/` (split across upper.glb / lower.glb /
// lungs.glb) — this module just curates the "headline" entries that get
// a friendly display name + short fact when the user clicks them.
//
// Slug convention matches MuscularSystem.tsx's slugifyName: lowercase,
// non-alphanumerics → "_", side suffix `.r`/`.l` → trailing `_r` / `_l`.
// E.g. raw mesh name "Right main bronchus" → slug
// "right_main_bronchus" (no side suffix because the mesh name already
// encodes the side word). "Trachea" → "trachea" (midline). Slugs not in
// this catalogue still highlight on hover and get their raw name shown
// in the tooltip — they just don't have a curated description.

export type RespiratoryRegion = 'upper' | 'lower' | 'lungs';
export type RespiratoryType =
  | 'nasal'
  | 'pharynx'
  | 'larynx'
  | 'cartilage'
  | 'trachea'
  | 'bronchus'
  | 'bronchiole'
  | 'lung_lobe'
  | 'pleura'
  | 'muscle';

export interface RespiratoryData {
  /** Slug used to identify a clicked mesh — matches slugifyName output. */
  id: string;
  /** Friendly display name shown in tooltip / info panel. */
  name: string;
  region: RespiratoryRegion;
  type: RespiratoryType;
  /** One-sentence anatomical description. Plain prose, no markup. */
  description: string;
}

// Regional palettes. Upper/lower airways share a warm pink-mucosa tone
// because mucous membrane is the dominant surface; lung tissue is given
// a slightly cooler, deeper red that reads as the parenchymal mass; the
// pleural sac is a translucent lung-pink so it blends with the lobes
// instead of reading as a grey cap; the diaphragm picks up the muscle
// red used elsewhere.
export const RESPIRATORY_COLORS = {
  upper: '#e8a4a4',     // mucosal pink (nose, pharynx, larynx interior)
  lower: '#d68a8a',     // tracheobronchial mucosa, slightly darker
  lung: '#b86a6a',      // lung parenchyma — desaturated red
  pleura: '#e9b6b0',    // soft lung-pink serosa, translucent over the lobes
  diaphragm: '#a04040', // skeletal-muscle red (matches MuscularSystem)
  hover: '#ffb5b5',
  selected: '#ffd0a8',
  highlight: '#ffe066',
} as const;

// Inventory note (sources): every part listed in the user-facing
// "respiratory parts" checklist resolves to a real mesh in the
// Z-Anatomy assets we already pull. The id strings below are the EXACT
// runtime slugs `slugifyName` produces from the leaf names in the
// pre-processed GLBs — so each entry actually fires when the user
// clicks the corresponding mesh, instead of silently falling through
// to the generic prettifier.
//
// Two carve-outs the source can't satisfy on its own:
//   • Visceral vs parietal pleura — Z-Anatomy bundles both layers as a
//     single 56k-vert "Pleura" mesh. We light it up under the unified
//     `pleura` id and describe both layers in the same blurb. Splitting
//     would require either a re-author pass or a different anatomical
//     source.
//   • Diaphragm — it's a skeletal muscle, lives in MuscularSystem.fbx,
//     and is already rendered through the muscular system. The entry
//     here is a stub that points at the muscular slug so the
//     respiratory info panel can describe it without owning the mesh.
//
// Order is for readability — runtime lookup is via the map at the
// bottom of this file.
export const ALL_RESPIRATORY: RespiratoryData[] = [
  // ── Upper airway ────────────────────────────────────────────
  {
    // Z-Anatomy ships the nasal lining as "Mucosa of nasal cavity" —
    // there's no separate "nasal cavity" parenchyma mesh, just the
    // mucosal membrane that drapes the cavity walls.
    id: 'mucosa_of_nasal_cavity',
    name: 'Nasal cavity',
    region: 'upper',
    type: 'nasal',
    description:
      'The first segment of the airway: warms, humidifies, and filters inspired air over the turbinates before it descends into the pharynx. Houses the olfactory epithelium in the roof.',
  },
  // Pharynx is split anatomically into three regions by elevation —
  // each is its own mesh in the source, so each gets its own entry.
  {
    id: 'nasopharynx',
    name: 'Nasopharynx',
    region: 'upper',
    type: 'pharynx',
    description:
      'The uppermost pharynx — sits posterior to the nasal choanae and superior to the soft palate. Houses the pharyngeal tonsil (adenoids) and the openings of the auditory (Eustachian) tubes.',
  },
  {
    id: 'oropharynx',
    name: 'Oropharynx',
    region: 'upper',
    type: 'pharynx',
    description:
      'The middle pharynx — extends from the soft palate to the upper border of the epiglottis. Shared by the digestive and respiratory tracts; flanked by the palatine and lingual tonsils.',
  },
  {
    id: 'laryngopharynx',
    name: 'Laryngopharynx',
    region: 'upper',
    type: 'pharynx',
    description:
      'The lowest pharynx — runs from the epiglottis to the cricoid cartilage, where it continues as the oesophagus. The piriform recesses on either side of the laryngeal inlet are common foreign-body lodgement sites.',
  },
  {
    id: 'epiglottis',
    name: 'Epiglottis',
    region: 'upper',
    type: 'cartilage',
    description:
      'A leaf-shaped elastic cartilage that folds backward over the laryngeal inlet during swallowing, diverting bolus around the larynx into the oesophagus.',
  },
  {
    id: 'thyroid_cartilage',
    name: 'Thyroid cartilage',
    region: 'upper',
    type: 'cartilage',
    description:
      'The largest laryngeal cartilage — its anterior fusion forms the laryngeal prominence ("Adam\u2019s apple"). Anchors the vocal folds at the midline and the upper attachment of the cricothyroid membrane.',
  },
  {
    id: 'cricoid_cartilage',
    name: 'Cricoid cartilage',
    region: 'upper',
    type: 'cartilage',
    description:
      'A complete signet-shaped ring at the base of the larynx — the only complete cartilaginous ring in the airway, which makes it the landmark for cricoid pressure during airway management.',
  },
  {
    id: 'arytenoid_cartilage_r',
    name: 'Arytenoid cartilage (right)',
    region: 'upper',
    type: 'cartilage',
    description:
      'Pyramidal hyaline cartilage perched on the cricoid lamina — its vocal process anchors the back of the right vocal fold; rotation by the laryngeal intrinsic muscles abducts/adducts the fold.',
  },
  {
    id: 'arytenoid_cartilage_l',
    name: 'Arytenoid cartilage (left)',
    region: 'upper',
    type: 'cartilage',
    description:
      'Pyramidal hyaline cartilage perched on the cricoid lamina — its vocal process anchors the back of the left vocal fold; rotation by the laryngeal intrinsic muscles abducts/adducts the fold.',
  },
  {
    id: 'corniculate_cartilage_r',
    name: 'Corniculate cartilage (right)',
    region: 'upper',
    type: 'cartilage',
    description:
      'Tiny conical elastic cartilage seated on the apex of the right arytenoid; helps stabilise the aryepiglottic fold that frames the laryngeal inlet.',
  },
  {
    id: 'corniculate_cartilage_l',
    name: 'Corniculate cartilage (left)',
    region: 'upper',
    type: 'cartilage',
    description:
      'Tiny conical elastic cartilage seated on the apex of the left arytenoid; helps stabilise the aryepiglottic fold that frames the laryngeal inlet.',
  },

  // ── Lower airway ────────────────────────────────────────────
  {
    id: 'trachea',
    name: 'Trachea',
    region: 'lower',
    type: 'trachea',
    description:
      'A ~10 cm fibromuscular tube reinforced by ~16–20 C-shaped hyaline cartilage rings. Descends from the cricoid (C6) and bifurcates at the carina (T4/T5) into the left and right main bronchi.',
  },
  {
    id: 'right_main_bronchus',
    name: 'Right main bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'Shorter, wider, and more vertical than the left — which is why aspirated foreign bodies preferentially lodge on the right. Divides into upper, middle, and lower lobar bronchi.',
  },
  {
    id: 'left_main_bronchus',
    name: 'Left main bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'Passes inferolaterally beneath the aortic arch before entering the hilum of the left lung. Divides into upper and lower lobar bronchi (the lingular bronchus arises from the upper lobe branch).',
  },
  {
    id: 'right_superior_lobar_bronchus',
    name: 'Right superior lobar bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'First branch off the right main bronchus — the only lobar bronchus on the right that arises above the pulmonary artery (eparterial). Supplies the right upper lobe.',
  },
  {
    id: 'middle_lobar_bronchus_r',
    name: 'Middle lobar bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'Branches anterolaterally from the right intermediate bronchus, supplying the lateral and medial segments of the right middle lobe.',
  },
  {
    id: 'right_inferior_lobar_bronchus',
    name: 'Right inferior lobar bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'Continuation of the right intermediate bronchus past the middle-lobe takeoff — supplies the right lower lobe via superior, anterior basal, lateral basal, posterior basal, and medial basal segmental branches.',
  },
  {
    id: 'intermediate_bronchus_r',
    name: 'Intermediate bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'The short trunk between the right superior lobar bronchus takeoff and the middle / inferior lobar bifurcation — clinically important as a recurrent landing site for endobronchial foreign bodies.',
  },
  {
    id: 'left_superior_lobar_bronchus',
    name: 'Left superior lobar bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'First lobar branch of the left main bronchus — gives off the apicoposterior, anterior, and lingular segmental bronchi that aerate the left upper lobe and lingula.',
  },
  {
    id: 'left_inferior_lobar_bronchus',
    name: 'Left inferior lobar bronchus',
    region: 'lower',
    type: 'bronchus',
    description:
      'Continues past the lingular takeoff to supply the left lower lobe — five segmental branches (superior, anterior basal, medial basal, lateral basal, posterior basal) mirror the right side minus the medial-basal independence.',
  },

  // ── Lungs & pleura ──────────────────────────────────────────
  // Z-Anatomy authors the right and left lungs as their three (R) /
  // two (L) lobes — there is no whole-lung mesh. Selecting the
  // umbrella "right lung" is therefore done by toggling the parent
  // group in the sidebar, not by clicking a single mesh; the entries
  // below cover what actually fires on click.
  {
    id: 'superior_lobe_of_right_lung',
    name: 'Right upper lobe',
    region: 'lungs',
    type: 'lung_lobe',
    description:
      'Apical-leaning lobe of the right lung — superior to the horizontal fissure. Drained by the right superior lobar bronchus; the apical segment reaches above the level of the first rib.',
  },
  {
    id: 'middle_lobe_of_right_lung',
    name: 'Right middle lobe',
    region: 'lungs',
    type: 'lung_lobe',
    description:
      'A small wedge between the horizontal and oblique fissures, lying anteriorly. Its narrow ventilation can predispose to "middle lobe syndrome" (chronic atelectasis from extrinsic compression).',
  },
  {
    id: 'inferior_lobe_of_right_lung',
    name: 'Right lower lobe',
    region: 'lungs',
    type: 'lung_lobe',
    description:
      'The largest right-lung lobe — sits below the oblique fissure and rests on the right hemidiaphragm. Its superior segment is a common landing site for aspirated material in supine patients.',
  },
  {
    id: 'superior_lobe_of_left_lung',
    name: 'Left upper lobe',
    region: 'lungs',
    type: 'lung_lobe',
    description:
      'Includes the lingula — a tongue-shaped projection inferior to the cardiac notch — which is anatomically part of the upper lobe but functionally analogous to the right middle lobe.',
  },
  {
    id: 'inferior_lobe_of_left_lung',
    name: 'Left lower lobe',
    region: 'lungs',
    type: 'lung_lobe',
    description:
      'Sits below the oblique fissure and rests on the left hemidiaphragm; smaller than its right counterpart because the heart occupies the anteromedial space.',
  },
  {
    id: 'pleura',
    name: 'Pleura',
    region: 'lungs',
    type: 'pleura',
    description:
      'A double-layered serous sac enclosing each lung. The visceral layer adheres to the lung surface and dips into the fissures; the parietal layer lines the chest wall, mediastinum and the upper diaphragm. (Z-Anatomy ships them as a single combined mesh — the layers are described together here.)',
  },
];

/**
 * Friendly aliases for high-level concepts the user may search for that
 * don't map to a single mesh — we resolve them to the closest curated
 * leaf so the info panel can still surface a description. Right /
 * left "whole lung" snap to the upper lobe (most apical, most
 * recognisable as the lung silhouette); the bronchial tree concept
 * snaps to the trachea (the visible trunk of the tree).
 */
export const RESPIRATORY_ALIASES: Record<string, string> = {
  right_lung: 'superior_lobe_of_right_lung',
  left_lung: 'superior_lobe_of_left_lung',
  nasal_cavity: 'mucosa_of_nasal_cavity',
  pharynx: 'oropharynx',
  bronchial_tree: 'trachea',
  // The visceral / parietal split lives in the unified pleura mesh —
  // anyone searching for either layer lands on the combined entry.
  visceral_pleura: 'pleura',
  parietal_pleura: 'pleura',
};

// Index for O(1) lookup by mesh slug.
const RESP_BY_ID = new Map(ALL_RESPIRATORY.map((r) => [r.id, r]));
export function getRespiratoryById(id: string): RespiratoryData | undefined {
  // Direct hit first; if the caller passed a legacy / umbrella slug
  // (e.g. `right_lung`, `nasal_cavity`) we redirect through the alias
  // table to the closest curated leaf so the info panel still has a
  // description to render instead of falling through to the prettifier.
  const direct = RESP_BY_ID.get(id);
  if (direct) return direct;
  const aliased = RESPIRATORY_ALIASES[id];
  if (aliased) return RESP_BY_ID.get(aliased);
  return undefined;
}

/**
 * Turn a runtime slug (output of slugifyName) back into a readable label
 * for parts that aren't in the curated catalogue. Trailing `_r` / `_l`
 * become `(right)` / `(left)`; remaining underscores become spaces;
 * the first letter is capitalised.
 *
 * `right_main_bronchus`         → `Right main bronchus`
 * `bronchopulmonary_segment_r`  → `Bronchopulmonary segment (right)`
 */
export function prettifyRespiratorySlug(slug: string): string {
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
 * Friendly-name resolver for any respiratory slug — returns the curated
 * name when one exists, otherwise falls back to `prettifyRespiratorySlug`.
 */
export function getRespiratoryDisplayName(id: string): string {
  const curated = getRespiratoryById(id);
  if (curated) return curated.name;
  return prettifyRespiratorySlug(id);
}

/** Side detector — derived from the slug's `_r` / `_l` suffix. */
export function getRespiratorySide(id: string): 'left' | 'right' | 'center' {
  if (id.endsWith('_r')) return 'right';
  if (id.endsWith('_l')) return 'left';
  return 'center';
}
