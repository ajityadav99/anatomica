import { create } from 'zustand';
import type { Background } from '@/lib/backgrounds';
import { spreadScopes } from '@/lib/bodySpread';
import type { CutPlane } from '@/lib/cutPlanes';
import { showing } from '@/lib/showStructure';
import type { Structure } from '@/lib/structures';

export type Gender = 'male' | 'female';

/**
 * The most opaque the skin is ever drawn. The skin-opacity slider's 100 %
 * maps here, so even a "full" skin stays half see-through and the anatomy
 * underneath is never hidden.
 */
export const SKIN_MAX_OPACITY = 0.5;

/**
 * Sub-region keys for the Nervous System, surfaced in the sidebar as a
 * second tier below the four regional masters. The keys are flat (rather
 * than nested per-region) because the runtime visibility logic in
 * `NervousSystem.tsx` reads them as a single membership set.
 */
export type NervousSubregion =
  | 'cns_brain'
  | 'cns_cord'
  | 'cns_meninges'
  | 'pns_spinal_nerves'
  | 'pns_plexuses'
  | 'pns_autonomic'
  | 'pns_ganglia'
  | 'sense_eye'
  | 'sense_ear';

/** All sub-region keys, in the order they should appear in the sidebar. */
export const NERVOUS_SUBREGIONS: NervousSubregion[] = [
  'cns_brain',
  'cns_cord',
  'cns_meninges',
  'pns_spinal_nerves',
  'pns_plexuses',
  'pns_autonomic',
  'pns_ganglia',
  'sense_eye',
  'sense_ear',
];

export type CameraPreset = {
  name: string;
  position: [number, number, number];
  target: [number, number, number];
  key: string;
};

// Camera target = body center (roughly midway between feet at -90 and head at +85)
// Full body front view needs camera Z far enough to fit ~180cm tall body in viewport
const BODY_CENTER: [number, number, number] = [0, 0, 0];

export const CAMERA_PRESETS: CameraPreset[] = [
  { name: 'Anterior (Front)', position: [0, 0, 280], target: BODY_CENTER, key: '1' },
  { name: 'Posterior (Back)', position: [0, 0, -280], target: BODY_CENTER, key: '2' },
  { name: 'Left Lateral', position: [-280, 0, 0], target: BODY_CENTER, key: '3' },
  { name: 'Right Lateral', position: [280, 0, 0], target: BODY_CENTER, key: '4' },
  { name: 'Superior (Top)', position: [0, 300, 0.1], target: BODY_CENTER, key: '5' },
  { name: 'Inferior (Bottom)', position: [0, -200, 0.1], target: BODY_CENTER, key: '6' },
  { name: 'Right Anterior Oblique', position: [180, 20, 220], target: BODY_CENTER, key: '7' },
  { name: 'Left Anterior Oblique', position: [-180, 20, 220], target: BODY_CENTER, key: '8' },
  { name: 'Overview', position: [0, 0, 280], target: BODY_CENTER, key: '9' },
];

export type OrganSystem = {
  id: string;
  name: string;
  enabled: boolean;
  built: boolean;
  children: { id: string; name: string; built: boolean }[];
};

const defaultSystems: OrganSystem[] = [
  { id: 'skeletal', name: 'Skeletal System', enabled: true, built: true, children: [
    { id: 'skull', name: 'Skull', built: true },
    { id: 'vertebral', name: 'Vertebral Column', built: true },
    { id: 'thoracic_cage', name: 'Thoracic Cage', built: true },
    { id: 'upper_limb', name: 'Upper Limbs', built: true },
    { id: 'lower_limb', name: 'Lower Limbs', built: true },
    { id: 'pelvic_girdle', name: 'Pelvic Girdle', built: true },
  ]},
  { id: 'muscular', name: 'Muscular System', enabled: false, built: true, children: [
    { id: 'head_neck_muscles', name: 'Head & Neck', built: true },
    { id: 'trunk_muscles', name: 'Trunk', built: true },
    { id: 'upper_limb_muscles', name: 'Upper Limbs', built: true },
    { id: 'lower_limb_muscles', name: 'Lower Limbs', built: true },
  ]},
  { id: 'cardiovascular', name: 'Cardiovascular System', enabled: false, built: true, children: [
    { id: 'heart', name: 'Heart', built: true },
    { id: 'arteries', name: 'Arteries', built: true },
    { id: 'veins', name: 'Veins', built: true },
  ]},
  { id: 'respiratory', name: 'Respiratory System', enabled: false, built: true, children: [
    { id: 'upper_resp', name: 'Upper Respiratory Tract', built: true },
    { id: 'lower_resp', name: 'Lower Respiratory Tract', built: true },
    { id: 'lungs', name: 'Lungs & Diaphragm', built: true },
  ]},
  { id: 'digestive', name: 'Digestive System', enabled: false, built: true, children: [
    { id: 'alimentary', name: 'Alimentary Canal', built: true },
    { id: 'liver_gb', name: 'Liver & Gallbladder', built: true },
    { id: 'pancreas', name: 'Pancreas', built: true },
  ]},
  { id: 'nervous', name: 'Nervous System', enabled: false, built: true, children: [
    { id: 'cns', name: 'Central Nervous System', built: true },
    { id: 'cranial_nerves', name: 'Cranial Nerves', built: true },
    { id: 'pns', name: 'Peripheral Nervous System', built: true },
    { id: 'special_senses', name: 'Special Senses', built: true },
  ]},
  { id: 'endocrine', name: 'Endocrine System', enabled: false, built: true, children: [
    // Region keys match `visibleEndocrineRegions` and the GLB partition.
    { id: 'cranial',   name: 'Hypothalamus, Pituitary & Pineal', built: true },
    { id: 'cervical',  name: 'Thyroid & Parathyroids',            built: true },
    { id: 'thoracic',  name: 'Thymus',                            built: true },
    { id: 'abdominal', name: 'Adrenals, Pancreas & Gonads',       built: true },
  ]},
  { id: 'lymphatic', name: 'Lymphatic System', enabled: false, built: true, children: [
    { id: 'lymph_organs', name: 'Lymphoid Organs', built: true },
    { id: 'lymph_nodes',   name: 'Lymph Nodes', built: true },
    { id: 'lymph_vessels', name: 'Lymphatic Vessels', built: true },
  ]},
  { id: 'urinary', name: 'Urinary System', enabled: false, built: true, children: [
    { id: 'kidneys', name: 'Kidneys', built: true },
    { id: 'ureters', name: 'Ureters', built: true },
    { id: 'bladder', name: 'Bladder & Urethra', built: true },
  ]},
  { id: 'reproductive', name: 'Reproductive System', enabled: false, built: true, children: [
    { id: 'male_repro', name: 'Male Organs', built: true },
    { id: 'female_repro', name: 'Female Organs', built: true },
  ]},
  { id: 'integumentary', name: 'Integumentary System', enabled: false, built: true, children: [
    { id: 'skin', name: 'Skin Layers (Epidermis · Dermis · Hypodermis)', built: true },
    { id: 'appendages', name: 'Appendages & Vessels', built: true },
    { id: 'sensory_skin', name: 'Sensory Receptors', built: true },
  ]},
  { id: 'articular', name: 'Articular System', enabled: false, built: true, children: [
    { id: 'shoulder', name: 'Shoulder', built: true },
    { id: 'elbow',    name: 'Elbow', built: true },
    { id: 'wrist',    name: 'Wrist', built: true },
    { id: 'hand',     name: 'Hand', built: true },
    { id: 'pelvis',   name: 'Pelvic girdle', built: true },
    { id: 'hip',      name: 'Hip', built: true },
    { id: 'knee',     name: 'Knee', built: true },
    { id: 'ankle',    name: 'Ankle', built: true },
    { id: 'foot',     name: 'Foot', built: true },
  ]},
  { id: 'fascia', name: 'Fascia System', enabled: false, built: true, children: [
    { id: 'superficial_layer', name: 'Superficial fascia', built: true },
    { id: 'deep_layer',        name: 'Deep (investing) fascia', built: true },
    { id: 'muscle_sheaths',    name: 'Epi/Peri/Endomysium', built: true },
    { id: 'septa',             name: 'Intermuscular septa', built: true },
  ]},
];

export interface AnatomyState {
  // Gender
  gender: Gender;
  setGender: (gender: Gender) => void;
  toggleGender: () => void;

  // Systems
  systems: OrganSystem[];
  toggleSystem: (id: string) => void;

  // Sidebar
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  expandedSystems: string[];
  toggleExpanded: (id: string) => void;

  // Camera
  activeCameraPreset: string | null;
  setCameraPreset: (key: string | null) => void;
  resetView: boolean;
  triggerResetView: () => void;

  // Background of the 3D view
  background: Background;
  toggleBackground: () => void;

  // ─── Cross-section and explode views (one at a time) ────────────
  showCrossSections: boolean;
  setShowCrossSections: (v: boolean) => void;
  cutPlane: CutPlane;
  setCutPlane: (plane: CutPlane) => void;
  /** Where each plane cuts, 0 → 1: head to feet, left to right, front to back. */
  cutDepths: Record<CutPlane, number>;
  /** Moves the plane in use. */
  setCutDepth: (depth: number) => void;
  /** Keep the other side of the cut. */
  cutFlipped: boolean;
  toggleCutFlipped: () => void;
  explodeMode: boolean;
  setExplodeMode: (v: boolean) => void;
  /** 0 = every part in place, 1 = fully spread. */
  explodeIntensity: number;
  setExplodeIntensity: (v: number) => void;
  /** What to spread; read it with `currentSpreadScope`. */
  explodeScope: string;
  setExplodeScope: (scope: string) => void;
  /** Hide the rest of the body while one system or group of bones is spread. */
  explodeAlone: boolean;
  setExplodeAlone: (v: boolean) => void;

  // Search
  /** The last search result; read it with `currentlyFound`. */
  found: Structure | null;
  /** Its 3D model may have to load before it can be shown. Null once it is there. */
  locating: 'loading' | 'slow' | null;
  /** Switches on whatever it takes to see a structure, and picks it. */
  showStructure: (structure: Structure) => void;
  clearFound: () => void;

  // Keyboard shortcuts info
  showShortcutsHelp: boolean;
  setShowShortcutsHelp: (v: boolean) => void;

  // ─── Skin / Silhouette ──────────────────────────────────────────
  /**
   * Skin opacity setting, 0 → 1 (the slider's 0 → 100 %). It is drawn at
   * skinOpacity × SKIN_MAX_OPACITY, so 0 is invisible and 1 is half-opaque.
   */
  skinOpacity: number;
  setSkinOpacity: (v: number) => void;
  /** Last non-zero opacity, restored when the skin is toggled back on. */
  lastVisibleSkinOpacity: number;
  /** Show / hide the skin (visible by default on load). */
  toggleSkin: () => void;
  /** Modesty mode: underwear covers the genital skin (off by default). */
  modestyMode: boolean;
  toggleModesty: () => void;

  // ─── Skeletal System (Phase 1) ──────────────────────────────────
  selectedBoneId: string | null;
  setSelectedBoneId: (id: string | null) => void;
  hoveredBoneId: string | null;
  setHoveredBoneId: (id: string | null) => void;
  xrayMode: boolean;
  setXrayMode: (v: boolean) => void;
  toggleXrayMode: () => void;
  showBoneInfoPanel: boolean;
  setShowBoneInfoPanel: (v: boolean) => void;
  visibleBoneRegions: string[];
  toggleBoneRegion: (region: string) => void;
  showBoneLabels: boolean;
  setShowBoneLabels: (v: boolean) => void;

  // ─── Muscular System (Phase 2) ──────────────────────────────────
  selectedMuscleId: string | null;
  setSelectedMuscleId: (id: string | null) => void;
  hoveredMuscleId: string | null;
  setHoveredMuscleId: (id: string | null) => void;
  /**
   * Catalog entry id selected by the user — many mesh slugs can map to a
   * single catalog entry (e.g. all three heads of biceps brachii). This is
   * what the MuscleInfoPanel reads to display name/facts; the
   * `selectedMuscleId` above still holds the exact clicked mesh slug so
   * pulse/material logic keeps working for direct-slug callers.
   */
  selectedMuscleCatalogId: string | null;
  setSelectedMuscleCatalogId: (id: string | null) => void;
  showMuscleInfoPanel: boolean;
  setShowMuscleInfoPanel: (v: boolean) => void;
  /**
   * When set, every muscle whose catalog id ≠ isolatedMuscleCatalogId is
   * hidden from the 3D viewport. Clear to show all muscles again.
   */
  isolatedMuscleCatalogId: string | null;
  setIsolatedMuscleCatalogId: (id: string | null) => void;
  visibleMuscleRegions: string[];
  toggleMuscleRegion: (region: string) => void;
  showMuscleLabels: boolean;
  setShowMuscleLabels: (v: boolean) => void;

  // ─── Cardiovascular System (Phase 3) ────────────────────────────
  /**
   * Slug of the clicked vessel/heart-part mesh (e.g. "right_atrium",
   * "aortic_arch", "left_coronary_artery"). null when no selection.
   */
  selectedVesselId: string | null;
  setSelectedVesselId: (id: string | null) => void;
  hoveredVesselId: string | null;
  setHoveredVesselId: (id: string | null) => void;
  /**
   * Sub-system visibility. Three sub-toggles mirror the children defined
   * for the cardiovascular system: 'heart' | 'arteries' | 'veins'.
   * The parent system master toggle (`systems.find(s=>s.id==='cardiovascular').enabled`)
   * gates the whole render path; these sub-flags let the user hide the
   * arterial or venous tree to declutter without losing the heart.
   */
  visibleCardiovascularRegions: Array<'heart' | 'arteries' | 'veins'>;
  toggleCardiovascularRegion: (region: 'heart' | 'arteries' | 'veins') => void;
  showVesselInfoPanel: boolean;
  setShowVesselInfoPanel: (v: boolean) => void;
  /**
   * Whether the heart's systolic/diastolic pulse animation runs. Subtle
   * (≤ 0.6 % scale) but adds life to the model. Defaults on; users who
   * want a static heart for screenshots can flip it off via the toolbar.
   */
  heartbeatEnabled: boolean;
  setHeartbeatEnabled: (v: boolean) => void;
  toggleHeartbeat: () => void;
  /**
   * Whether the colour-coded blood-flow particle traces run — oxygenated
   * (red) blood streaming out through the arterial tree, deoxygenated
   * (blue) returning through the veins, with the colour morphing across
   * the capillary beds (and the pulmonary loop inverted). Part of the
   * functional-physiology layer (Phase 17). Defaults on; flip off for a
   * static vessel view. See BloodFlowParticles.tsx.
   */
  bloodFlowEnabled: boolean;
  setBloodFlowEnabled: (v: boolean) => void;
  toggleBloodFlow: () => void;
  /**
   * Global playback-speed multiplier for the blood-flow particle traces.
   * 1 = physiological default, 0 = frozen (so a learner can pause and study
   * the capillary handoff), up to 2 = double speed. Controlled by the slider
   * + play/pause button in BloodFlowLegend.
   */
  bloodFlowSpeed: number;
  setBloodFlowSpeed: (v: number) => void;

  // ─── Respiratory System (Phase 4) ────────────────────────────────
  /**
   * Slug of the clicked respiratory mesh — e.g. "trachea",
   * "right_main_bronchus", "superior_lobe_of_right_lung",
   * "thyroid_cartilage", "pleura". null when no selection. Slugs are
   * the exact `slugifyName` output of the leaf mesh names in the
   * pre-processed respiratory GLBs (see respiratoryMetadata.ts).
   */
  selectedRespiratoryId: string | null;
  setSelectedRespiratoryId: (id: string | null) => void;
  hoveredRespiratoryId: string | null;
  setHoveredRespiratoryId: (id: string | null) => void;
  /**
   * Sub-system visibility. Three sub-toggles mirror the children defined
   * for the respiratory system: 'upper' | 'lower' | 'lungs'. The parent
   * master toggle (`systems.find(s=>s.id==='respiratory').enabled`) gates
   * the whole render path; these sub-flags let the user hide e.g. the
   * pleura/diaphragm group while keeping the airway tree visible.
   */
  visibleRespiratoryRegions: Array<'upper' | 'lower' | 'lungs'>;
  toggleRespiratoryRegion: (region: 'upper' | 'lower' | 'lungs') => void;
  /**
   * Set of respiratory mesh slugs the user has explicitly hidden via
   * the InfoPanel's eye-toggle. Intersects with isolate: when isolate
   * is active, hidden ids are irrelevant (only the isolated mesh is
   * visible); when isolate is null, every id in this set is hidden.
   */
  hiddenRespiratoryIds: string[];
  toggleRespiratoryVisibility: (id: string) => void;
  setRespiratoryHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other respiratory mesh is hidden regardless of region toggles
   * or hidden-id list. Null means "show everything that isn't hidden".
   */
  isolatedRespiratoryId: string | null;
  setIsolatedRespiratoryId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetRespiratoryVisibility: () => void;
  showRespiratoryInfoPanel: boolean;
  setShowRespiratoryInfoPanel: (v: boolean) => void;
  /**
   * Whether the lungs' tidal-breathing animation runs. ~12 breaths per
   * minute, expanding the lungs group by ≤ 1.2 % to suggest inspiration
   * → expiration. Subtle but readable; users who want a static chest for
   * screenshots can flip it off via the toolbar.
   */
  breathingEnabled: boolean;
  setBreathingEnabled: (v: boolean) => void;
  toggleBreathing: () => void;
  /**
   * Whether the alveolar-capillary gas-exchange animation runs — O₂ (red)
   * crossing from alveolar air into the blood and CO₂ (teal) crossing back,
   * paced to the breathing cycle (O₂ uptake peaks on inhalation, CO₂ release
   * on exhalation). Drives both the subtle cue at the lungs in the main scene
   * and the particle swap inside the magnified alveolar inset. Part of the
   * functional-physiology layer (Phase 17). Merged with the Breathe toggle so
   * one control drives lung motion + exchange together. Defaults on.
   */
  oxygenExchangeEnabled: boolean;
  setOxygenExchangeEnabled: (v: boolean) => void;
  toggleOxygenExchange: () => void;
  /**
   * Whether the magnified alveolar-capillary interface inset is shown beside
   * the body (mirrors neuronInsetVisible / nephronInsetVisible). The inset's
   * O₂/CO₂ swap itself is gated on `oxygenExchangeEnabled`. Defaults off.
   */
  alveolarInsetVisible: boolean;
  setAlveolarInsetVisible: (v: boolean) => void;
  toggleAlveolarInset: () => void;

  // ─── Digestive System (Phase 5) ──────────────────────────────────
  /**
   * Slug of the clicked digestive mesh — e.g. "stomach", "duodenum",
   * "right_lobe_of_liver", "common_bile_duct", "pancreas". null when no
   * selection. Slugs are the exact `slugifyName` output of the leaf
   * mesh names in the pre-processed digestive GLBs (see
   * digestiveMetadata.ts).
   */
  selectedDigestiveId: string | null;
  setSelectedDigestiveId: (id: string | null) => void;
  hoveredDigestiveId: string | null;
  setHoveredDigestiveId: (id: string | null) => void;
  /**
   * Sub-system visibility. Three sub-toggles mirror the children defined
   * for the digestive system: 'alimentary' | 'hepatobiliary' | 'pancreas'.
   * The parent master toggle (`systems.find(s=>s.id==='digestive').enabled`)
   * gates the whole render path; these sub-flags let the user e.g. hide
   * the gut tube while keeping the liver and pancreas visible.
   */
  visibleDigestiveRegions: Array<'alimentary' | 'hepatobiliary' | 'pancreas'>;
  toggleDigestiveRegion: (region: 'alimentary' | 'hepatobiliary' | 'pancreas') => void;
  /**
   * Set of digestive mesh slugs the user has explicitly hidden via the
   * InfoPanel's eye-toggle. Intersects with isolate the same way as the
   * respiratory system's analogous slice.
   */
  hiddenDigestiveIds: string[];
  toggleDigestiveVisibility: (id: string) => void;
  setDigestiveHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other digestive mesh is hidden regardless of region toggles
   * or hidden-id list. Null means "show everything that isn't hidden".
   */
  isolatedDigestiveId: string | null;
  setIsolatedDigestiveId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetDigestiveVisibility: () => void;
  showDigestiveInfoPanel: boolean;
  setShowDigestiveInfoPanel: (v: boolean) => void;
  /**
   * Whether the alimentary canal's slow peristaltic wave runs. ~6
   * cycles per minute, expanding the gut group by ≤ 0.8 % to suggest
   * luminal motility. Subtle but readable; users who want a static
   * abdomen for screenshots can flip it off via the toolbar.
   *
   * The peristalsis flag ALSO gates the food-bolus journey rendered by
   * FoodBolusParticles — when peristalsis is paused, the bolus freezes
   * mid-tract (physiologically correct: no peristalsis ⇒ no propulsion).
   */
  peristalsisEnabled: boolean;
  setPeristalsisEnabled: (v: boolean) => void;
  togglePeristalsis: () => void;
  /**
   * Whether the food-bolus journey trace is rendered at all. Separate
   * from peristalsisEnabled because some users want the still gut walls
   * to be visible without the animated inclusion overlay. Default ON so
   * the bolus journey appears the moment the digestive system loads —
   * the bolus is the primary functional teaching cue for this phase.
   */
  bolusEnabled: boolean;
  setBolusEnabled: (v: boolean) => void;
  toggleBolus: () => void;

  // ─── Lymphatic System (Phase 7) ──────────────────────────────────
  /**
   * Slug of the clicked lymphatic mesh — e.g. "spleen", "thymus",
   * "palatine_tonsil_r", "axillary_lymph_nodes". null when no selection.
   * Slugs are the exact `slugifyName` output of the leaf mesh names in
   * the pre-processed lymphatic GLBs (see lymphaticMetadata.ts).
   */
  selectedLymphaticId: string | null;
  setSelectedLymphaticId: (id: string | null) => void;
  hoveredLymphaticId: string | null;
  setHoveredLymphaticId: (id: string | null) => void;
  /**
   * Sub-system visibility. Three sub-toggles mirror the children defined
   * for the lymphatic system: 'organs' (spleen, thymus, tonsils),
   * 'nodes' (lymph-node clusters), and 'vessels' (thoracic duct,
   * right lymphatic duct, cisterna chyli, major trunks). The parent
   * master toggle gates the whole render path.
   */
  visibleLymphaticRegions: Array<'organs' | 'nodes' | 'vessels'>;
  toggleLymphaticRegion: (region: 'organs' | 'nodes' | 'vessels') => void;
  hiddenLymphaticIds: string[];
  toggleLymphaticVisibility: (id: string) => void;
  setLymphaticHidden: (id: string, hidden: boolean) => void;
  isolatedLymphaticId: string | null;
  setIsolatedLymphaticId: (id: string | null) => void;
  resetLymphaticVisibility: () => void;
  showLymphaticInfoPanel: boolean;
  setShowLymphaticInfoPanel: (v: boolean) => void;

  // ─── Nervous System (Phase 6) ────────────────────────────────────
  /**
   * Slug of the clicked nervous-system mesh — e.g. "median_nerve_r",
   * "frontal_lobe_l", "cochlea_r", "vagus_nerve_x_r". null when no
   * selection. Slugs are the exact `slugifyName` output of the leaf
   * mesh names in the pre-processed nervous GLBs (see
   * nervousMetadata.ts).
   */
  selectedNervousId: string | null;
  setSelectedNervousId: (id: string | null) => void;
  hoveredNervousId: string | null;
  setHoveredNervousId: (id: string | null) => void;
  /**
   * Sub-system visibility. Four sub-toggles mirror the children defined
   * for the nervous system: 'central' (brain + cord + meninges),
   * 'cranial' (12 cranial nerves), 'peripheral' (spinal nerves +
   * plexuses + autonomic + ganglia), 'sense' (eye + ear). The parent
   * master toggle (`systems.find(s=>s.id==='nervous').enabled`) gates
   * the whole render path; these sub-flags let the user e.g. show only
   * the brain without the dense surrounding nerve mat.
   */
  visibleNervousRegions: Array<'central' | 'cranial' | 'peripheral' | 'sense'>;
  toggleNervousRegion: (region: 'central' | 'cranial' | 'peripheral' | 'sense') => void;
  /**
   * Sub-region show/hide. Sits one level below the four region masters —
   * lets the user hide a specific anatomical unit within an already-
   * visible region (e.g. show the Central NS but hide the meninges, or
   * show the Peripheral NS but hide the autonomic chain). 9 keys total:
   *   • Inside `central`: 'cns_brain' (cerebrum + cerebellum + brainstem),
   *     'cns_cord' (spinal cord), 'cns_meninges' (meninges + ventricular
   *     ependyma).
   *   • Inside `peripheral`: 'pns_spinal_nerves' (segmental nerves and
   *     their named distal branches), 'pns_plexuses' (cervical + brachial
   *     + lumbar + sacral), 'pns_autonomic' (sympathetic chain + named
   *     autonomic branches), 'pns_ganglia' (dorsal-root + autonomic
   *     ganglia and nerve-roots).
   *   • Inside `sense`: 'sense_eye' (eyeball + lacrimal apparatus),
   *     'sense_ear' (external + middle + internal ear).
   * Cranial nerves have no sub-toggles — the region master alone gates
   * the 12 pairs as a single unit (matches the user's "headline-only"
   * spec). Independent show/hide (mix-and-match), not radio-style.
   */
  visibleNervousSubregions: Array<NervousSubregion>;
  toggleNervousSubregion: (sub: NervousSubregion) => void;
  setNervousSubregionVisible: (sub: NervousSubregion, visible: boolean) => void;
  /**
   * Set of nervous-system mesh slugs the user has explicitly hidden via
   * the InfoPanel's eye-toggle. Intersects with isolate the same way as
   * the respiratory system's analogous slice.
   */
  hiddenNervousIds: string[];
  toggleNervousVisibility: (id: string) => void;
  setNervousHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other nervous-system mesh is hidden regardless of region
   * toggles or hidden-id list. Null means "show everything that isn't
   * hidden".
   */
  isolatedNervousId: string | null;
  setIsolatedNervousId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetNervousVisibility: () => void;
  showNervousInfoPanel: boolean;
  setShowNervousInfoPanel: (v: boolean) => void;

  // ─── Urinary System (Phase 8) ────────────────────────────────────
  /**
   * Slug of the clicked urinary mesh — e.g. "kidney_l", "renal_pelvis_r",
   * "ureter_l", "urinary_bladder", "urethra". null when no selection.
   * Slugs are the exact `slugifyName` output of the leaf mesh names in
   * the pre-processed urinary GLBs (see urinaryMetadata.ts).
   */
  selectedUrinaryId: string | null;
  setSelectedUrinaryId: (id: string | null) => void;
  hoveredUrinaryId: string | null;
  setHoveredUrinaryId: (id: string | null) => void;
  /**
   * Sub-system visibility. Three sub-toggles mirror the children defined
   * for the urinary system: 'kidneys' (renal parenchyma + renal pelves),
   * 'ureters' (left + right ureter), 'bladder' (urinary bladder +
   * urethra). The parent master toggle gates the whole render path;
   * these sub-flags let the user e.g. hide the bladder to study the
   * kidneys and ureters in isolation.
   */
  visibleUrinaryRegions: Array<'kidneys' | 'ureters' | 'bladder'>;
  toggleUrinaryRegion: (region: 'kidneys' | 'ureters' | 'bladder') => void;
  /**
   * Set of urinary mesh slugs the user has explicitly hidden via the
   * InfoPanel's eye-toggle. Intersects with isolate the same way as the
   * respiratory system's analogous slice.
   */
  hiddenUrinaryIds: string[];
  toggleUrinaryVisibility: (id: string) => void;
  setUrinaryHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other urinary mesh is hidden regardless of region toggles or
   * hidden-id list. Null means "show everything that isn't hidden".
   */
  isolatedUrinaryId: string | null;
  setIsolatedUrinaryId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetUrinaryVisibility: () => void;
  showUrinaryInfoPanel: boolean;
  setShowUrinaryInfoPanel: (v: boolean) => void;
  /**
   * Whether the ureters' slow peristaltic wave runs. ~3 contractions per
   * minute, expanding each ureter mesh by ≤ 0.8 % to suggest the
   * pacemaker-driven peristalsis that propels urine from renal pelvis to
   * bladder. Subtle but readable; users who want static ureters for
   * screenshots can flip it off via the toolbar.
   */
  ureterPeristalsisEnabled: boolean;
  setUreterPeristalsisEnabled: (v: boolean) => void;
  toggleUreterPeristalsis: () => void;

  // ─── Nephron Inset (Phase 16, histology) ─────────────────────────
  /**
   * Toggle for the magnified nephron inset that sits beside the body
   * whenever the urinary system is enabled. The inset renders a
   * Sketchfab CC-BY model of one nephron at ~30 cm world-frame height,
   * placed to the right of the body so its segments (glomerulus,
   * tubules, loop of Henle, collecting duct) are individually clickable.
   */
  nephronInsetVisible: boolean;
  setNephronInsetVisible: (v: boolean) => void;
  toggleNephronInset: () => void;
  /** Slug of the clicked nephron leaf — mirrors selectedUrinaryId shape. */
  selectedNephronId: string | null;
  setSelectedNephronId: (id: string | null) => void;
  hoveredNephronId: string | null;
  setHoveredNephronId: (id: string | null) => void;
  hiddenNephronIds: string[];
  setNephronHidden: (id: string, hidden: boolean) => void;
  isolatedNephronId: string | null;
  setIsolatedNephronId: (id: string | null) => void;
  showNephronInfoPanel: boolean;
  setShowNephronInfoPanel: (v: boolean) => void;

  // ─── Neuron + Synapse Inset (Phase 16, histology) ────────────────
  /**
   * Toggle for the magnified neuron + synapse histology insets that sit
   * beside the body whenever the nervous system is enabled. Geometry is
   * primarily procedural (built in NeuronSynapseInset.tsx); an optional
   * Versal CC-BY GLB at /models/nervous/neuron.glb renders as a low-
   * opacity aesthetic overlay when present.
   */
  neuronInsetVisible: boolean;
  setNeuronInsetVisible: (v: boolean) => void;
  toggleNeuronInset: () => void;
  /** Slug of the clicked neuron / synapse leaf. */
  selectedNeuronId: string | null;
  setSelectedNeuronId: (id: string | null) => void;
  hoveredNeuronId: string | null;
  setHoveredNeuronId: (id: string | null) => void;
  hiddenNeuronIds: string[];
  setNeuronHidden: (id: string, hidden: boolean) => void;
  isolatedNeuronId: string | null;
  setIsolatedNeuronId: (id: string | null) => void;
  showNeuronInfoPanel: boolean;
  setShowNeuronInfoPanel: (v: boolean) => void;
  /**
   * Whether the looping action-potential animation runs. ~1 Hz pulse
   * from the axon hillock down the axon (jumping at each node of
   * Ranvier for saltatory conduction), then a synapse-fusion flash at
   * the terminal. Toggle off for clean screenshots.
   */
  actionPotentialEnabled: boolean;
  setActionPotentialEnabled: (v: boolean) => void;
  toggleActionPotential: () => void;

  // ─── Reproductive System (Phase 9) ───────────────────────────────
  /**
   * Slug of the clicked reproductive mesh — e.g. "testis_l", "prostate",
   * "ductus_deferens_r", "glans_penis". null when no selection. Slugs are
   * the exact `slugifyName` output of the leaf mesh names in the
   * pre-processed reproductive GLBs (see reproductiveMetadata.ts).
   *
   * NOTE: the Z-Anatomy visceral source contains only the MALE genital
   * system, so ReproductiveSystem.tsx renders its 3-D geometry only when
   * the `gender` flag is 'male'. The InfoPanel catalogue itself stays
   * browsable regardless of gender.
   */
  selectedReproductiveId: string | null;
  setSelectedReproductiveId: (id: string | null) => void;
  hoveredReproductiveId: string | null;
  setHoveredReproductiveId: (id: string | null) => void;
  /**
   * Sub-system visibility. Three sub-toggles mirror the regional GLB
   * partition: 'gonads' (testes + epididymes), 'ducts' (ductus deferens,
   * seminal glands, prostate, ejaculatory ducts), 'external' (penis —
   * glans + erectile bodies). The parent master toggle gates the whole
   * render path; these sub-flags let the user e.g. study the internal
   * ducts without the external genitalia.
   */
  /**
   * Reproductive regions span BOTH genders:
   *   Male: gonads / ducts / external
   *   Female (Phase 14): uterine / tubes_ovaries / vaginal
   * The sidebar surfaces the 3 male or 3 female labels depending on
   * the current `gender` flag.
   */
  visibleReproductiveRegions: Array<
    'gonads' | 'ducts' | 'external' | 'uterine' | 'tubes_ovaries' | 'vaginal'
  >;
  toggleReproductiveRegion: (
    region: 'gonads' | 'ducts' | 'external' | 'uterine' | 'tubes_ovaries' | 'vaginal',
  ) => void;
  /**
   * Set of reproductive mesh slugs the user has explicitly hidden via the
   * InfoPanel's eye-toggle. Intersects with isolate the same way as the
   * urinary system's analogous slice.
   */
  hiddenReproductiveIds: string[];
  toggleReproductiveVisibility: (id: string) => void;
  setReproductiveHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other reproductive mesh is hidden regardless of region toggles
   * or hidden-id list. Null means "show everything that isn't hidden".
   */
  isolatedReproductiveId: string | null;
  setIsolatedReproductiveId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetReproductiveVisibility: () => void;
  showReproductiveInfoPanel: boolean;
  setShowReproductiveInfoPanel: (v: boolean) => void;

  // ─── Endocrine System (Phase 10) ─────────────────────────────────
  /**
   * Slug of the clicked endocrine mesh — e.g. "thyroid_gland",
   * "adenohypophysis", "suprarenal_gland_l", "pancreas", "testis_r",
   * "left_lobe_of_thymus". null when no selection. Slugs are the exact
   * `slugifyName` output of the leaf mesh names in the pre-processed
   * endocrine GLBs (see endocrineMetadata.ts).
   *
   * The endocrine system itself is gender-neutral; only the testis leaves
   * are male-only geometry (gender-gated inside EndocrineSystem.tsx). The
   * InfoPanel catalogue stays browsable regardless of gender and includes
   * an `ovary` entry (`modeled: false`) that has no mesh yet.
   */
  selectedEndocrineId: string | null;
  setSelectedEndocrineId: (id: string | null) => void;
  hoveredEndocrineId: string | null;
  setHoveredEndocrineId: (id: string | null) => void;
  /**
   * Sub-system visibility. Four sub-toggles mirror the regional GLB
   * partition: 'cranial' (hypothalamus, pituitary ant/post, pineal),
   * 'cervical' (thyroid + parathyroids), 'thoracic' (thymus), and
   * 'abdominal' (adrenals, pancreas, gonads). The parent master toggle
   * gates the whole render path.
   */
  visibleEndocrineRegions: Array<'cranial' | 'cervical' | 'thoracic' | 'abdominal'>;
  toggleEndocrineRegion: (region: 'cranial' | 'cervical' | 'thoracic' | 'abdominal') => void;
  /**
   * Set of endocrine mesh slugs the user has explicitly hidden via the
   * InfoPanel's eye-toggle. Intersects with isolate the same way as the
   * reproductive system's analogous slice.
   */
  hiddenEndocrineIds: string[];
  toggleEndocrineVisibility: (id: string) => void;
  setEndocrineHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other endocrine mesh is hidden regardless of region toggles or
   * hidden-id list. Null means "show everything that isn't hidden".
   */
  isolatedEndocrineId: string | null;
  setIsolatedEndocrineId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetEndocrineVisibility: () => void;
  showEndocrineInfoPanel: boolean;
  setShowEndocrineInfoPanel: (v: boolean) => void;

  // ─── Integumentary System (Phase 11) ─────────────────────────────
  /**
   * Slug of the clicked integumentary mesh — e.g. "stratum_corneum",
   * "papillary_dermis", "meissner_corpuscle", "hair_follicle". null when
   * no selection. Slugs match the procedural mesh names assigned in
   * IntegumentarySystem.tsx; see integumentaryMetadata.ts for the
   * curated catalogue.
   *
   * Unlike every other system in Anatomica, the integumentary 3-D scene
   * is procedurally generated rather than loaded from a GLB — skin layers
   * are too thin at body scale to be useful, so the system renders a
   * magnified cross-section "skin block" beside the body instead. This
   * has no impact on the selection API: clicks set selectedIntegumentaryId
   * exactly the way clicks on a kidney mesh would.
   */
  selectedIntegumentaryId: string | null;
  setSelectedIntegumentaryId: (id: string | null) => void;
  hoveredIntegumentaryId: string | null;
  setHoveredIntegumentaryId: (id: string | null) => void;
  /**
   * Sub-system visibility. Five sub-toggles mirror the five regions of
   * the cross-section: 'epidermis' (5 sub-layers), 'dermis' (papillary +
   * reticular), 'hypodermis' (subcutaneous fat), 'appendages' (hair,
   * glands, blood vessels, nails), 'sensory' (touch / pressure / pain
   * receptors + their afferent nerve bundle). The parent master toggle
   * (`systems.find(s=>s.id==='integumentary').enabled`) gates the whole
   * render path.
   */
  visibleIntegumentaryRegions: Array<
    'epidermis' | 'dermis' | 'hypodermis' | 'appendages' | 'sensory'
  >;
  toggleIntegumentaryRegion: (
    region: 'epidermis' | 'dermis' | 'hypodermis' | 'appendages' | 'sensory',
  ) => void;
  /**
   * Set of integumentary mesh slugs the user has explicitly hidden via
   * the InfoPanel's eye-toggle. Intersects with isolate the same way as
   * every other system's analogous slice.
   */
  hiddenIntegumentaryIds: string[];
  toggleIntegumentaryVisibility: (id: string) => void;
  setIntegumentaryHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate. When set,
   * every other integumentary mesh is hidden regardless of region toggles
   * or hidden-id list. Null means "show everything that isn't hidden".
   */
  isolatedIntegumentaryId: string | null;
  setIsolatedIntegumentaryId: (id: string | null) => void;
  /** Clear hidden + isolate; used by the "Show all" header action. */
  resetIntegumentaryVisibility: () => void;
  showIntegumentaryInfoPanel: boolean;
  setShowIntegumentaryInfoPanel: (v: boolean) => void;
  /**
   * Which textbook skin reference site to render in the cross-section
   * block. 'thick' = palm / sole (no hair, stratum lucidum, dense
   * receptors). 'thin' = trunk / limb (hair follicles + sebaceous glands
   * + arrector pili). 'scalp' = densely follicular terminal hair. Drives
   * SKIN_SAMPLE_PROFILES in integumentaryMetadata.ts.
   */
  skinSampleSite: 'thick' | 'thin' | 'scalp';
  setSkinSampleSite: (site: 'thick' | 'thin' | 'scalp') => void;
  /**
   * Whether the eccrine sweat glands' subtle "secretion pulse" runs —
   * mirrors the heartbeat / breathing / peristalsis flags of the other
   * systems. Subtle ≤ 1 % opacity / scale modulation on the sweat-duct
   * spirals to suggest active sweating. Defaults on.
   */
  sweatPulseEnabled: boolean;
  setSweatPulseEnabled: (v: boolean) => void;
  toggleSweatPulse: () => void;

  // ─── Articular System (Phase 13) ─────────────────────────────────
  /**
   * Slug of the clicked articular mesh — e.g. "anterior_cruciate_ligament_r",
   * "medial_meniscus_r", "hip_joint_capsule_r". null when no selection.
   * Slugs match `slugifyName` output applied to the leaf mesh names in
   * /public/models/articular/{upper,lower}.glb (preprocessed from
   * Open3Dmodel, CC BY-SA 4.0).
   */
  selectedArticularId: string | null;
  setSelectedArticularId: (id: string | null) => void;
  hoveredArticularId: string | null;
  setHoveredArticularId: (id: string | null) => void;
  /**
   * Sub-system visibility. Nine sub-toggles bucket the 250+ articular
   * leaves into anatomically familiar regions (shoulder / elbow / wrist
   * / hand / pelvis / hip / knee / ankle / foot). Region classification
   * happens at runtime via `classifyArticularRegion` reading mesh names.
   */
  visibleArticularRegions: Array<
    'shoulder' | 'elbow' | 'wrist' | 'hand' | 'pelvis' | 'hip' | 'knee' | 'ankle' | 'foot'
  >;
  toggleArticularRegion: (
    region: 'shoulder' | 'elbow' | 'wrist' | 'hand' | 'pelvis' | 'hip' | 'knee' | 'ankle' | 'foot',
  ) => void;
  /**
   * Set of articular mesh slugs the user has explicitly hidden via the
   * InfoPanel's eye-toggle.
   */
  hiddenArticularIds: string[];
  toggleArticularVisibility: (id: string) => void;
  setArticularHidden: (id: string, hidden: boolean) => void;
  /**
   * Slug of the single mesh the user has chosen to isolate.
   */
  isolatedArticularId: string | null;
  setIsolatedArticularId: (id: string | null) => void;
  resetArticularVisibility: () => void;
  showArticularInfoPanel: boolean;
  setShowArticularInfoPanel: (v: boolean) => void;
  /**
   * Per-kind visibility filter. Lets the user hide e.g. all bursae or
   * all ligaments to declutter a complex joint view. Defaults to all on.
   */
  visibleArticularKinds: Array<
    | 'capsule'
    | 'cartilage'
    | 'labrum_disc'
    | 'meniscus'
    | 'ligament'
    | 'bursa'
    | 'synovial'
    | 'retinaculum'
  >;
  toggleArticularKind: (
    kind:
      | 'capsule'
      | 'cartilage'
      | 'labrum_disc'
      | 'meniscus'
      | 'ligament'
      | 'bursa'
      | 'synovial'
      | 'retinaculum',
  ) => void;

  // ─── Fascia System (Phase 15) ────────────────────────────────────
  /**
   * Slug of the clicked fascia mesh — e.g. "superficial_fascia",
   * "deep_fascia", "epimysium". null when no selection. Slugs match
   * the procedural mesh names in FasciaSystem.tsx and the catalogue
   * entries in fasciaMetadata.ts.
   *
   * Like integumentary, fascia is procedurally rendered as a magnified
   * limb cross-section beside the body — true-size fascia is mm-thick
   * and unreadable at body scale.
   */
  selectedFasciaId: string | null;
  setSelectedFasciaId: (id: string | null) => void;
  hoveredFasciaId: string | null;
  setHoveredFasciaId: (id: string | null) => void;
  /**
   * Sub-system visibility. Four layered groups in the cross-section:
   *  'superficial' = subcut fat + superficial fascia
   *  'deep'        = deep investing fascia
   *  'septa'       = intermuscular septa
   *  'sheaths'     = epimysium + perimysium + endomysium
   * Plus a "context" toggle for the bone core and compartment muscles
   * (handled separately so the user can isolate fascia alone).
   */
  visibleFasciaRegions: Array<'superficial' | 'deep' | 'septa' | 'sheaths' | 'context'>;
  toggleFasciaRegion: (region: 'superficial' | 'deep' | 'septa' | 'sheaths' | 'context') => void;
  hiddenFasciaIds: string[];
  toggleFasciaVisibility: (id: string) => void;
  setFasciaHidden: (id: string, hidden: boolean) => void;
  isolatedFasciaId: string | null;
  setIsolatedFasciaId: (id: string | null) => void;
  resetFasciaVisibility: () => void;
  showFasciaInfoPanel: boolean;
  setShowFasciaInfoPanel: (v: boolean) => void;
  /** Which sample limb to render: arm cross-section vs thigh cross-section. */
  fasciaSampleLimb: 'arm' | 'thigh' | 'leg';
  setFasciaSampleLimb: (limb: 'arm' | 'thigh' | 'leg') => void;

  // ─── Learn Mode (Phase 12) ───────────────────────────────────────
  /**
   * Top-level learn-mode state machine. 'off' = atlas mode (default);
   * 'lesson' = LessonPlayer overlay active; 'quiz' = QuizMode overlay
   * active. Transitions happen via startLesson / startQuiz / exitLearn.
   */
  learnMode: 'off' | 'lesson' | 'quiz';
  /** Whether the Learn library panel (lesson + quiz catalogue) is open. */
  showLearnPanel: boolean;
  setShowLearnPanel: (v: boolean) => void;
  /** Active lesson id while learnMode === 'lesson'. */
  activeLessonId: string | null;
  /** Index into the active lesson's steps array. 0-based. */
  lessonStepIndex: number;
  startLesson: (id: string) => void;
  nextLessonStep: () => void;
  prevLessonStep: () => void;
  goToLessonStep: (index: number) => void;
  exitLesson: () => void;
  /** Active quiz id while learnMode === 'quiz'. */
  activeQuizId: string | null;
  /** Index into the active quiz's questions array. 0-based. */
  quizQuestionIndex: number;
  /**
   * User-submitted answers keyed by question id. The value's shape
   * depends on the question type: number for multiple_choice (option
   * index), boolean for true_false, string for identify (the slug
   * clicked), Array<{left, right}> for match.
   */
  quizAnswers: Record<string, unknown>;
  /** Per-question feedback shown after submission ('correct' / 'wrong'). */
  quizFeedback: Record<string, 'correct' | 'wrong'>;
  startQuiz: (id: string) => void;
  submitQuizAnswer: (questionId: string, answer: unknown, correct: boolean) => void;
  nextQuizQuestion: () => void;
  prevQuizQuestion: () => void;
  exitQuiz: () => void;
  /** Reset to first question, clear answers — used by "Try again". */
  restartQuiz: () => void;
  /**
   * IDs of lessons / quizzes the user has completed. Hydrated from
   * localStorage by AnatomicaApp at mount; persisted on change. The
   * default empty arrays are SSR-safe.
   */
  completedLessonIds: string[];
  completedQuizIds: string[];
  markLessonCompleted: (id: string) => void;
  markQuizCompleted: (id: string) => void;
  hydrateLearnProgress: (lessons: string[], quizzes: string[]) => void;
}

/** The body in one piece, neither cut nor spread, with no search result marked. */
const WHOLE = { showCrossSections: false, explodeMode: false, found: null };

/**
 * What the explode view spreads. Falls back to the whole body when the chosen
 * system or group of bones has been switched off.
 */
export function currentSpreadScope(state: AnatomyState): string {
  const { systems, bones } = spreadScopes(state.systems, state.visibleBoneRegions);
  const isOn = [...systems, ...bones].some((scope) => scope.id === state.explodeScope);
  return isOn ? state.explodeScope : 'body';
}

export const useAnatomyStore = create<AnatomyState>((set) => ({
  gender: 'male',
  setGender: (gender) => set({ gender }),
  toggleGender: () => set((state) => ({ gender: state.gender === 'male' ? 'female' : 'male' })),

  systems: defaultSystems,
  toggleSystem: (id) => set((state) => ({
    systems: state.systems.map((s) =>
      s.id === id ? { ...s, enabled: !s.enabled } : s
    ),
  })),

  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  expandedSystems: [],
  toggleExpanded: (id) => set((state) => ({
    expandedSystems: state.expandedSystems.includes(id)
      ? state.expandedSystems.filter((s) => s !== id)
      : [...state.expandedSystems, id],
  })),

  activeCameraPreset: null,
  setCameraPreset: (key) => set({ activeCameraPreset: key }),
  resetView: false,
  triggerResetView: () => set({ resetView: true, activeCameraPreset: '9', ...WHOLE }),

  background: 'dark',
  toggleBackground: () => set((s) => ({ background: s.background === 'dark' ? 'white' : 'dark' })),

  ...WHOLE,
  // Both views move the camera themselves, so a camera move under way gives up.
  setShowCrossSections: (v) => set({ ...WHOLE, showCrossSections: v, activeCameraPreset: null }),
  cutPlane: 'transverse',
  setCutPlane: (plane) => set({ cutPlane: plane }),
  // The sagittal cut starts just beside the midline. Right on it, the plane would
  // slip between the two halves of the brain.
  cutDepths: { transverse: 0.28, sagittal: 0.491, coronal: 0.5 },
  setCutDepth: (depth) => set((s) => ({
    cutDepths: { ...s.cutDepths, [s.cutPlane]: Math.max(0, Math.min(1, depth)) },
  })),
  cutFlipped: false,
  toggleCutFlipped: () => set((s) => ({ cutFlipped: !s.cutFlipped })),
  setExplodeMode: (v) => set({ ...WHOLE, explodeMode: v, activeCameraPreset: null }),
  explodeIntensity: 0.5,
  setExplodeIntensity: (v) => set({ explodeIntensity: Math.max(0, Math.min(1, v)) }),
  explodeScope: 'body',
  setExplodeScope: (scope) => set({ explodeScope: scope }),
  explodeAlone: true,
  setExplodeAlone: (v) => set({ explodeAlone: v }),

  locating: null,
  showStructure: (structure) => set((state) => ({
    ...WHOLE,
    activeCameraPreset: null,
    showLearnPanel: false,
    ...showing(state, structure),
    found: { ...structure }, // a new copy each time, so picking it again shows it again
    locating: structure.parts.length > 0 ? 'loading' : null,
  })),
  clearFound: () => set({ found: null }),

  showShortcutsHelp: false,
  setShowShortcutsHelp: (v) => set({ showShortcutsHelp: v }),

  // ─── Skin / Silhouette State ──────────────────────────────────
  // Skin starts visible at 60 % on the slider (drawn at 30 % opacity, so the
  // anatomy shows through); the toolbar "Skin" button hides it. Underwear
  // starts off.
  skinOpacity: 0.6,
  lastVisibleSkinOpacity: 0.6,
  setSkinOpacity: (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    set(clamped > 0.005
      ? { skinOpacity: clamped, lastVisibleSkinOpacity: clamped }
      : { skinOpacity: clamped });
  },
  toggleSkin: () =>
    set((s) => (s.skinOpacity > 0.005
      ? { skinOpacity: 0 }
      : { skinOpacity: s.lastVisibleSkinOpacity })),
  modestyMode: false,
  toggleModesty: () => set((s) => ({ modestyMode: !s.modestyMode })),

  // ─── Skeletal System State ────────────────────────────────────
  selectedBoneId: null,
  setSelectedBoneId: (id) => set({ selectedBoneId: id, showBoneInfoPanel: id !== null }),
  hoveredBoneId: null,
  setHoveredBoneId: (id) => set({ hoveredBoneId: id }),
  xrayMode: false,
  setXrayMode: (v) => set({ xrayMode: v }),
  toggleXrayMode: () => set((state) => ({ xrayMode: !state.xrayMode })),
  showBoneInfoPanel: false,
  setShowBoneInfoPanel: (v) => set({ showBoneInfoPanel: v }),
  visibleBoneRegions: ['skull', 'vertebral', 'thoracic_cage', 'upper_limb', 'lower_limb', 'pelvic_girdle'],
  toggleBoneRegion: (region) => set((state) => ({
    visibleBoneRegions: state.visibleBoneRegions.includes(region)
      ? state.visibleBoneRegions.filter((r) => r !== region)
      : [...state.visibleBoneRegions, region],
  })),
  showBoneLabels: false,
  setShowBoneLabels: (v) => set({ showBoneLabels: v }),

  // ─── Muscular System State ────────────────────────────────────
  selectedMuscleId: null,
  setSelectedMuscleId: (id) => set({ selectedMuscleId: id }),
  hoveredMuscleId: null,
  setHoveredMuscleId: (id) => set({ hoveredMuscleId: id }),
  selectedMuscleCatalogId: null,
  setSelectedMuscleCatalogId: (id) =>
    set({ selectedMuscleCatalogId: id, showMuscleInfoPanel: id !== null }),
  showMuscleInfoPanel: false,
  setShowMuscleInfoPanel: (v) => set({ showMuscleInfoPanel: v }),
  isolatedMuscleCatalogId: null,
  setIsolatedMuscleCatalogId: (id) => set({ isolatedMuscleCatalogId: id }),
  visibleMuscleRegions: ['head_neck', 'trunk', 'upper_limb', 'lower_limb'],
  toggleMuscleRegion: (region) => set((state) => ({
    visibleMuscleRegions: state.visibleMuscleRegions.includes(region)
      ? state.visibleMuscleRegions.filter((r) => r !== region)
      : [...state.visibleMuscleRegions, region],
  })),
  showMuscleLabels: false,
  setShowMuscleLabels: (v) => set({ showMuscleLabels: v }),

  // ─── Cardiovascular System State ─────────────────────────────
  selectedVesselId: null,
  setSelectedVesselId: (id) =>
    set({ selectedVesselId: id, showVesselInfoPanel: id !== null }),
  hoveredVesselId: null,
  setHoveredVesselId: (id) => set({ hoveredVesselId: id }),
  visibleCardiovascularRegions: ['heart', 'arteries', 'veins'],
  toggleCardiovascularRegion: (region) => set((state) => ({
    visibleCardiovascularRegions: state.visibleCardiovascularRegions.includes(region)
      ? state.visibleCardiovascularRegions.filter((r) => r !== region)
      : [...state.visibleCardiovascularRegions, region],
  })),
  showVesselInfoPanel: false,
  setShowVesselInfoPanel: (v) => set({ showVesselInfoPanel: v }),
  heartbeatEnabled: true,
  setHeartbeatEnabled: (v) => set({ heartbeatEnabled: v }),
  toggleHeartbeat: () => set((state) => ({ heartbeatEnabled: !state.heartbeatEnabled })),
  bloodFlowEnabled: true,
  setBloodFlowEnabled: (v) => set({ bloodFlowEnabled: v }),
  toggleBloodFlow: () => set((state) => ({ bloodFlowEnabled: !state.bloodFlowEnabled })),
  bloodFlowSpeed: 1,
  setBloodFlowSpeed: (v) => set({ bloodFlowSpeed: Math.max(0, Math.min(2, v)) }),

  // ─── Respiratory System State ─────────────────────────────────
  selectedRespiratoryId: null,
  setSelectedRespiratoryId: (id) =>
    set({ selectedRespiratoryId: id, showRespiratoryInfoPanel: id !== null }),
  hoveredRespiratoryId: null,
  setHoveredRespiratoryId: (id) => set({ hoveredRespiratoryId: id }),
  visibleRespiratoryRegions: ['upper', 'lower', 'lungs'],
  toggleRespiratoryRegion: (region) => set((state) => ({
    visibleRespiratoryRegions: state.visibleRespiratoryRegions.includes(region)
      ? state.visibleRespiratoryRegions.filter((r) => r !== region)
      : [...state.visibleRespiratoryRegions, region],
  })),
  hiddenRespiratoryIds: [],
  toggleRespiratoryVisibility: (id) => set((state) => ({
    hiddenRespiratoryIds: state.hiddenRespiratoryIds.includes(id)
      ? state.hiddenRespiratoryIds.filter((x) => x !== id)
      : [...state.hiddenRespiratoryIds, id],
  })),
  setRespiratoryHidden: (id, hidden) => set((state) => {
    const has = state.hiddenRespiratoryIds.includes(id);
    if (hidden && !has) return { hiddenRespiratoryIds: [...state.hiddenRespiratoryIds, id] };
    if (!hidden && has) return { hiddenRespiratoryIds: state.hiddenRespiratoryIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedRespiratoryId: null,
  setIsolatedRespiratoryId: (id) => set({ isolatedRespiratoryId: id }),
  resetRespiratoryVisibility: () => set({ hiddenRespiratoryIds: [], isolatedRespiratoryId: null }),
  showRespiratoryInfoPanel: false,
  setShowRespiratoryInfoPanel: (v) => set({ showRespiratoryInfoPanel: v }),
  breathingEnabled: true,
  setBreathingEnabled: (v) => set({ breathingEnabled: v }),
  toggleBreathing: () => set((state) => ({ breathingEnabled: !state.breathingEnabled })),
  oxygenExchangeEnabled: true,
  setOxygenExchangeEnabled: (v) => set({ oxygenExchangeEnabled: v }),
  toggleOxygenExchange: () => set((state) => ({ oxygenExchangeEnabled: !state.oxygenExchangeEnabled })),
  alveolarInsetVisible: false,
  setAlveolarInsetVisible: (v) => set({ alveolarInsetVisible: v }),
  toggleAlveolarInset: () => set((state) => ({ alveolarInsetVisible: !state.alveolarInsetVisible })),

  // ─── Digestive System State ───────────────────────────────────
  selectedDigestiveId: null,
  setSelectedDigestiveId: (id) =>
    set({ selectedDigestiveId: id, showDigestiveInfoPanel: id !== null }),
  hoveredDigestiveId: null,
  setHoveredDigestiveId: (id) => set({ hoveredDigestiveId: id }),
  visibleDigestiveRegions: ['alimentary', 'hepatobiliary', 'pancreas'],
  toggleDigestiveRegion: (region) => set((state) => ({
    visibleDigestiveRegions: state.visibleDigestiveRegions.includes(region)
      ? state.visibleDigestiveRegions.filter((r) => r !== region)
      : [...state.visibleDigestiveRegions, region],
  })),
  hiddenDigestiveIds: [],
  toggleDigestiveVisibility: (id) => set((state) => ({
    hiddenDigestiveIds: state.hiddenDigestiveIds.includes(id)
      ? state.hiddenDigestiveIds.filter((x) => x !== id)
      : [...state.hiddenDigestiveIds, id],
  })),
  setDigestiveHidden: (id, hidden) => set((state) => {
    const has = state.hiddenDigestiveIds.includes(id);
    if (hidden && !has) return { hiddenDigestiveIds: [...state.hiddenDigestiveIds, id] };
    if (!hidden && has) return { hiddenDigestiveIds: state.hiddenDigestiveIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedDigestiveId: null,
  setIsolatedDigestiveId: (id) => set({ isolatedDigestiveId: id }),
  resetDigestiveVisibility: () => set({ hiddenDigestiveIds: [], isolatedDigestiveId: null }),
  showDigestiveInfoPanel: false,
  setShowDigestiveInfoPanel: (v) => set({ showDigestiveInfoPanel: v }),
  peristalsisEnabled: true,
  // Turning peristalsis ON also auto-enables x-ray mode so the user can
  // SEE the food bolus journey through the otherwise-opaque gut walls.
  // Turning it off does NOT auto-disable x-ray — the user may want to
  // keep the see-through view for inspection. They can flip x-ray off
  // manually via its own toolbar button.
  setPeristalsisEnabled: (v) =>
    set((state) => ({
      peristalsisEnabled: v,
      xrayMode: v && !state.peristalsisEnabled ? true : state.xrayMode,
    })),
  togglePeristalsis: () =>
    set((state) => {
      const next = !state.peristalsisEnabled;
      return {
        peristalsisEnabled: next,
        // Same auto-x-ray-on-enable rule as setPeristalsisEnabled.
        xrayMode: next ? true : state.xrayMode,
      };
    }),
  bolusEnabled: true,
  setBolusEnabled: (v) => set({ bolusEnabled: v }),
  toggleBolus: () => set((state) => ({ bolusEnabled: !state.bolusEnabled })),

  // ─── Lymphatic System State ───────────────────────────────────
  selectedLymphaticId: null,
  setSelectedLymphaticId: (id) =>
    set({ selectedLymphaticId: id, showLymphaticInfoPanel: id !== null }),
  hoveredLymphaticId: null,
  setHoveredLymphaticId: (id) => set({ hoveredLymphaticId: id }),
  visibleLymphaticRegions: ['organs', 'nodes', 'vessels'],
  toggleLymphaticRegion: (region) => set((state) => ({
    visibleLymphaticRegions: state.visibleLymphaticRegions.includes(region)
      ? state.visibleLymphaticRegions.filter((r) => r !== region)
      : [...state.visibleLymphaticRegions, region],
  })),
  hiddenLymphaticIds: [],
  toggleLymphaticVisibility: (id) => set((state) => ({
    hiddenLymphaticIds: state.hiddenLymphaticIds.includes(id)
      ? state.hiddenLymphaticIds.filter((x) => x !== id)
      : [...state.hiddenLymphaticIds, id],
  })),
  setLymphaticHidden: (id, hidden) => set((state) => {
    const has = state.hiddenLymphaticIds.includes(id);
    if (hidden && !has) return { hiddenLymphaticIds: [...state.hiddenLymphaticIds, id] };
    if (!hidden && has) return { hiddenLymphaticIds: state.hiddenLymphaticIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedLymphaticId: null,
  setIsolatedLymphaticId: (id) => set({ isolatedLymphaticId: id }),
  resetLymphaticVisibility: () => set({ hiddenLymphaticIds: [], isolatedLymphaticId: null }),
  showLymphaticInfoPanel: false,
  setShowLymphaticInfoPanel: (v) => set({ showLymphaticInfoPanel: v }),

  // ─── Nervous System State ─────────────────────────────────────
  selectedNervousId: null,
  setSelectedNervousId: (id) =>
    set({ selectedNervousId: id, showNervousInfoPanel: id !== null }),
  hoveredNervousId: null,
  setHoveredNervousId: (id) => set({ hoveredNervousId: id }),
  visibleNervousRegions: ['central', 'cranial', 'peripheral', 'sense'],
  toggleNervousRegion: (region) => set((state) => ({
    visibleNervousRegions: state.visibleNervousRegions.includes(region)
      ? state.visibleNervousRegions.filter((r) => r !== region)
      : [...state.visibleNervousRegions, region],
  })),
  visibleNervousSubregions: [...NERVOUS_SUBREGIONS],
  toggleNervousSubregion: (sub) => set((state) => ({
    visibleNervousSubregions: state.visibleNervousSubregions.includes(sub)
      ? state.visibleNervousSubregions.filter((r) => r !== sub)
      : [...state.visibleNervousSubregions, sub],
  })),
  setNervousSubregionVisible: (sub, visible) => set((state) => {
    const has = state.visibleNervousSubregions.includes(sub);
    if (visible && !has) return { visibleNervousSubregions: [...state.visibleNervousSubregions, sub] };
    if (!visible && has) return { visibleNervousSubregions: state.visibleNervousSubregions.filter((r) => r !== sub) };
    return {};
  }),
  hiddenNervousIds: [],
  toggleNervousVisibility: (id) => set((state) => ({
    hiddenNervousIds: state.hiddenNervousIds.includes(id)
      ? state.hiddenNervousIds.filter((x) => x !== id)
      : [...state.hiddenNervousIds, id],
  })),
  setNervousHidden: (id, hidden) => set((state) => {
    const has = state.hiddenNervousIds.includes(id);
    if (hidden && !has) return { hiddenNervousIds: [...state.hiddenNervousIds, id] };
    if (!hidden && has) return { hiddenNervousIds: state.hiddenNervousIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedNervousId: null,
  setIsolatedNervousId: (id) => set({ isolatedNervousId: id }),
  resetNervousVisibility: () => set({ hiddenNervousIds: [], isolatedNervousId: null }),
  showNervousInfoPanel: false,
  setShowNervousInfoPanel: (v) => set({ showNervousInfoPanel: v }),

  // ─── Urinary System State ─────────────────────────────────────
  selectedUrinaryId: null,
  setSelectedUrinaryId: (id) =>
    set({ selectedUrinaryId: id, showUrinaryInfoPanel: id !== null }),
  hoveredUrinaryId: null,
  setHoveredUrinaryId: (id) => set({ hoveredUrinaryId: id }),
  visibleUrinaryRegions: ['kidneys', 'ureters', 'bladder'],
  toggleUrinaryRegion: (region) => set((state) => ({
    visibleUrinaryRegions: state.visibleUrinaryRegions.includes(region)
      ? state.visibleUrinaryRegions.filter((r) => r !== region)
      : [...state.visibleUrinaryRegions, region],
  })),
  hiddenUrinaryIds: [],
  toggleUrinaryVisibility: (id) => set((state) => ({
    hiddenUrinaryIds: state.hiddenUrinaryIds.includes(id)
      ? state.hiddenUrinaryIds.filter((x) => x !== id)
      : [...state.hiddenUrinaryIds, id],
  })),
  setUrinaryHidden: (id, hidden) => set((state) => {
    const has = state.hiddenUrinaryIds.includes(id);
    if (hidden && !has) return { hiddenUrinaryIds: [...state.hiddenUrinaryIds, id] };
    if (!hidden && has) return { hiddenUrinaryIds: state.hiddenUrinaryIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedUrinaryId: null,
  setIsolatedUrinaryId: (id) => set({ isolatedUrinaryId: id }),
  resetUrinaryVisibility: () => set({ hiddenUrinaryIds: [], isolatedUrinaryId: null }),
  showUrinaryInfoPanel: false,
  setShowUrinaryInfoPanel: (v) => set({ showUrinaryInfoPanel: v }),
  ureterPeristalsisEnabled: true,
  setUreterPeristalsisEnabled: (v) => set({ ureterPeristalsisEnabled: v }),
  toggleUreterPeristalsis: () => set((state) => ({ ureterPeristalsisEnabled: !state.ureterPeristalsisEnabled })),

  // ─── Nephron Inset State ─────────────────────────────────────
  nephronInsetVisible: false,
  setNephronInsetVisible: (v) => set({ nephronInsetVisible: v }),
  toggleNephronInset: () => set((s) => ({ nephronInsetVisible: !s.nephronInsetVisible })),
  selectedNephronId: null,
  setSelectedNephronId: (id) =>
    set({ selectedNephronId: id, showNephronInfoPanel: id !== null }),
  hoveredNephronId: null,
  setHoveredNephronId: (id) => set({ hoveredNephronId: id }),
  hiddenNephronIds: [],
  setNephronHidden: (id, hidden) => set((state) => {
    const has = state.hiddenNephronIds.includes(id);
    if (hidden && !has) return { hiddenNephronIds: [...state.hiddenNephronIds, id] };
    if (!hidden && has) return { hiddenNephronIds: state.hiddenNephronIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedNephronId: null,
  setIsolatedNephronId: (id) => set({ isolatedNephronId: id }),
  showNephronInfoPanel: false,
  setShowNephronInfoPanel: (v) => set({ showNephronInfoPanel: v }),

  // ─── Neuron + Synapse Inset State ─────────────────────────────
  neuronInsetVisible: false,
  setNeuronInsetVisible: (v) => set({ neuronInsetVisible: v }),
  toggleNeuronInset: () => set((s) => ({ neuronInsetVisible: !s.neuronInsetVisible })),
  selectedNeuronId: null,
  setSelectedNeuronId: (id) =>
    set({ selectedNeuronId: id, showNeuronInfoPanel: id !== null }),
  hoveredNeuronId: null,
  setHoveredNeuronId: (id) => set({ hoveredNeuronId: id }),
  hiddenNeuronIds: [],
  setNeuronHidden: (id, hidden) => set((state) => {
    const has = state.hiddenNeuronIds.includes(id);
    if (hidden && !has) return { hiddenNeuronIds: [...state.hiddenNeuronIds, id] };
    if (!hidden && has) return { hiddenNeuronIds: state.hiddenNeuronIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedNeuronId: null,
  setIsolatedNeuronId: (id) => set({ isolatedNeuronId: id }),
  showNeuronInfoPanel: false,
  setShowNeuronInfoPanel: (v) => set({ showNeuronInfoPanel: v }),
  actionPotentialEnabled: true,
  setActionPotentialEnabled: (v) => set({ actionPotentialEnabled: v }),
  toggleActionPotential: () => set((s) => ({ actionPotentialEnabled: !s.actionPotentialEnabled })),

  // ─── Reproductive System State ────────────────────────────────
  selectedReproductiveId: null,
  setSelectedReproductiveId: (id) =>
    set({ selectedReproductiveId: id, showReproductiveInfoPanel: id !== null }),
  hoveredReproductiveId: null,
  setHoveredReproductiveId: (id) => set({ hoveredReproductiveId: id }),
  visibleReproductiveRegions: ['gonads', 'ducts', 'external', 'uterine', 'tubes_ovaries', 'vaginal'],
  toggleReproductiveRegion: (region) => set((state) => ({
    visibleReproductiveRegions: state.visibleReproductiveRegions.includes(region)
      ? state.visibleReproductiveRegions.filter((r) => r !== region)
      : [...state.visibleReproductiveRegions, region],
  })),
  hiddenReproductiveIds: [],
  toggleReproductiveVisibility: (id) => set((state) => ({
    hiddenReproductiveIds: state.hiddenReproductiveIds.includes(id)
      ? state.hiddenReproductiveIds.filter((x) => x !== id)
      : [...state.hiddenReproductiveIds, id],
  })),
  setReproductiveHidden: (id, hidden) => set((state) => {
    const has = state.hiddenReproductiveIds.includes(id);
    if (hidden && !has) return { hiddenReproductiveIds: [...state.hiddenReproductiveIds, id] };
    if (!hidden && has) return { hiddenReproductiveIds: state.hiddenReproductiveIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedReproductiveId: null,
  setIsolatedReproductiveId: (id) => set({ isolatedReproductiveId: id }),
  resetReproductiveVisibility: () => set({ hiddenReproductiveIds: [], isolatedReproductiveId: null }),
  showReproductiveInfoPanel: false,
  setShowReproductiveInfoPanel: (v) => set({ showReproductiveInfoPanel: v }),

  // ─── Endocrine System State ───────────────────────────────────
  selectedEndocrineId: null,
  setSelectedEndocrineId: (id) =>
    set({ selectedEndocrineId: id, showEndocrineInfoPanel: id !== null }),
  hoveredEndocrineId: null,
  setHoveredEndocrineId: (id) => set({ hoveredEndocrineId: id }),
  visibleEndocrineRegions: ['cranial', 'cervical', 'thoracic', 'abdominal'],
  toggleEndocrineRegion: (region) => set((state) => ({
    visibleEndocrineRegions: state.visibleEndocrineRegions.includes(region)
      ? state.visibleEndocrineRegions.filter((r) => r !== region)
      : [...state.visibleEndocrineRegions, region],
  })),
  hiddenEndocrineIds: [],
  toggleEndocrineVisibility: (id) => set((state) => ({
    hiddenEndocrineIds: state.hiddenEndocrineIds.includes(id)
      ? state.hiddenEndocrineIds.filter((x) => x !== id)
      : [...state.hiddenEndocrineIds, id],
  })),
  setEndocrineHidden: (id, hidden) => set((state) => {
    const has = state.hiddenEndocrineIds.includes(id);
    if (hidden && !has) return { hiddenEndocrineIds: [...state.hiddenEndocrineIds, id] };
    if (!hidden && has) return { hiddenEndocrineIds: state.hiddenEndocrineIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedEndocrineId: null,
  setIsolatedEndocrineId: (id) => set({ isolatedEndocrineId: id }),
  resetEndocrineVisibility: () => set({ hiddenEndocrineIds: [], isolatedEndocrineId: null }),
  showEndocrineInfoPanel: false,
  setShowEndocrineInfoPanel: (v) => set({ showEndocrineInfoPanel: v }),

  // ─── Integumentary System State ───────────────────────────────
  selectedIntegumentaryId: null,
  setSelectedIntegumentaryId: (id) =>
    set({ selectedIntegumentaryId: id, showIntegumentaryInfoPanel: id !== null }),
  hoveredIntegumentaryId: null,
  setHoveredIntegumentaryId: (id) => set({ hoveredIntegumentaryId: id }),
  visibleIntegumentaryRegions: ['epidermis', 'dermis', 'hypodermis', 'appendages', 'sensory'],
  toggleIntegumentaryRegion: (region) => set((state) => ({
    visibleIntegumentaryRegions: state.visibleIntegumentaryRegions.includes(region)
      ? state.visibleIntegumentaryRegions.filter((r) => r !== region)
      : [...state.visibleIntegumentaryRegions, region],
  })),
  hiddenIntegumentaryIds: [],
  toggleIntegumentaryVisibility: (id) => set((state) => ({
    hiddenIntegumentaryIds: state.hiddenIntegumentaryIds.includes(id)
      ? state.hiddenIntegumentaryIds.filter((x) => x !== id)
      : [...state.hiddenIntegumentaryIds, id],
  })),
  setIntegumentaryHidden: (id, hidden) => set((state) => {
    const has = state.hiddenIntegumentaryIds.includes(id);
    if (hidden && !has) return { hiddenIntegumentaryIds: [...state.hiddenIntegumentaryIds, id] };
    if (!hidden && has) return { hiddenIntegumentaryIds: state.hiddenIntegumentaryIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedIntegumentaryId: null,
  setIsolatedIntegumentaryId: (id) => set({ isolatedIntegumentaryId: id }),
  resetIntegumentaryVisibility: () => set({ hiddenIntegumentaryIds: [], isolatedIntegumentaryId: null }),
  showIntegumentaryInfoPanel: false,
  setShowIntegumentaryInfoPanel: (v) => set({ showIntegumentaryInfoPanel: v }),
  skinSampleSite: 'thin',
  setSkinSampleSite: (site) => set({ skinSampleSite: site }),
  sweatPulseEnabled: true,
  setSweatPulseEnabled: (v) => set({ sweatPulseEnabled: v }),
  toggleSweatPulse: () => set((state) => ({ sweatPulseEnabled: !state.sweatPulseEnabled })),

  // ─── Articular System State ──────────────────────────────────
  selectedArticularId: null,
  setSelectedArticularId: (id) =>
    set({ selectedArticularId: id, showArticularInfoPanel: id !== null }),
  hoveredArticularId: null,
  setHoveredArticularId: (id) => set({ hoveredArticularId: id }),
  visibleArticularRegions: [
    'shoulder', 'elbow', 'wrist', 'hand', 'pelvis', 'hip', 'knee', 'ankle', 'foot',
  ],
  toggleArticularRegion: (region) => set((state) => ({
    visibleArticularRegions: state.visibleArticularRegions.includes(region)
      ? state.visibleArticularRegions.filter((r) => r !== region)
      : [...state.visibleArticularRegions, region],
  })),
  hiddenArticularIds: [],
  toggleArticularVisibility: (id) => set((state) => ({
    hiddenArticularIds: state.hiddenArticularIds.includes(id)
      ? state.hiddenArticularIds.filter((x) => x !== id)
      : [...state.hiddenArticularIds, id],
  })),
  setArticularHidden: (id, hidden) => set((state) => {
    const has = state.hiddenArticularIds.includes(id);
    if (hidden && !has) return { hiddenArticularIds: [...state.hiddenArticularIds, id] };
    if (!hidden && has) return { hiddenArticularIds: state.hiddenArticularIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedArticularId: null,
  setIsolatedArticularId: (id) => set({ isolatedArticularId: id }),
  resetArticularVisibility: () => set({ hiddenArticularIds: [], isolatedArticularId: null }),
  showArticularInfoPanel: false,
  setShowArticularInfoPanel: (v) => set({ showArticularInfoPanel: v }),
  visibleArticularKinds: [
    'capsule', 'cartilage', 'labrum_disc', 'meniscus', 'ligament', 'bursa', 'synovial', 'retinaculum',
  ],
  toggleArticularKind: (kind) => set((state) => ({
    visibleArticularKinds: state.visibleArticularKinds.includes(kind)
      ? state.visibleArticularKinds.filter((k) => k !== kind)
      : [...state.visibleArticularKinds, kind],
  })),

  // ─── Fascia System State ─────────────────────────────────────
  selectedFasciaId: null,
  setSelectedFasciaId: (id) =>
    set({ selectedFasciaId: id, showFasciaInfoPanel: id !== null }),
  hoveredFasciaId: null,
  setHoveredFasciaId: (id) => set({ hoveredFasciaId: id }),
  visibleFasciaRegions: ['superficial', 'deep', 'septa', 'sheaths', 'context'],
  toggleFasciaRegion: (region) => set((state) => ({
    visibleFasciaRegions: state.visibleFasciaRegions.includes(region)
      ? state.visibleFasciaRegions.filter((r) => r !== region)
      : [...state.visibleFasciaRegions, region],
  })),
  hiddenFasciaIds: [],
  toggleFasciaVisibility: (id) => set((state) => ({
    hiddenFasciaIds: state.hiddenFasciaIds.includes(id)
      ? state.hiddenFasciaIds.filter((x) => x !== id)
      : [...state.hiddenFasciaIds, id],
  })),
  setFasciaHidden: (id, hidden) => set((state) => {
    const has = state.hiddenFasciaIds.includes(id);
    if (hidden && !has) return { hiddenFasciaIds: [...state.hiddenFasciaIds, id] };
    if (!hidden && has) return { hiddenFasciaIds: state.hiddenFasciaIds.filter((x) => x !== id) };
    return {};
  }),
  isolatedFasciaId: null,
  setIsolatedFasciaId: (id) => set({ isolatedFasciaId: id }),
  resetFasciaVisibility: () => set({ hiddenFasciaIds: [], isolatedFasciaId: null }),
  showFasciaInfoPanel: false,
  setShowFasciaInfoPanel: (v) => set({ showFasciaInfoPanel: v }),
  fasciaSampleLimb: 'arm',
  setFasciaSampleLimb: (limb) => set({ fasciaSampleLimb: limb }),

  // ─── Learn Mode State ─────────────────────────────────────────
  learnMode: 'off',
  showLearnPanel: false,
  setShowLearnPanel: (v) => set({ showLearnPanel: v }),

  activeLessonId: null,
  lessonStepIndex: 0,
  startLesson: (id) =>
    set({
      learnMode: 'lesson',
      activeLessonId: id,
      lessonStepIndex: 0,
      showLearnPanel: false,
      ...WHOLE,
    }),
  nextLessonStep: () =>
    set((state) => ({ lessonStepIndex: state.lessonStepIndex + 1 })),
  prevLessonStep: () =>
    set((state) => ({
      lessonStepIndex: Math.max(0, state.lessonStepIndex - 1),
    })),
  goToLessonStep: (index) =>
    set({ lessonStepIndex: Math.max(0, index) }),
  exitLesson: () =>
    set({ learnMode: 'off', activeLessonId: null, lessonStepIndex: 0 }),

  activeQuizId: null,
  quizQuestionIndex: 0,
  quizAnswers: {},
  quizFeedback: {},
  startQuiz: (id) =>
    set({
      learnMode: 'quiz',
      activeQuizId: id,
      quizQuestionIndex: 0,
      quizAnswers: {},
      quizFeedback: {},
      showLearnPanel: false,
      ...WHOLE,
    }),
  submitQuizAnswer: (questionId, answer, correct) =>
    set((state) => ({
      quizAnswers: { ...state.quizAnswers, [questionId]: answer },
      quizFeedback: { ...state.quizFeedback, [questionId]: correct ? 'correct' : 'wrong' },
    })),
  nextQuizQuestion: () =>
    set((state) => ({ quizQuestionIndex: state.quizQuestionIndex + 1 })),
  prevQuizQuestion: () =>
    set((state) => ({
      quizQuestionIndex: Math.max(0, state.quizQuestionIndex - 1),
    })),
  exitQuiz: () =>
    set({
      learnMode: 'off',
      activeQuizId: null,
      quizQuestionIndex: 0,
      quizAnswers: {},
      quizFeedback: {},
    }),
  restartQuiz: () =>
    set({ quizQuestionIndex: 0, quizAnswers: {}, quizFeedback: {} }),

  completedLessonIds: [],
  completedQuizIds: [],
  markLessonCompleted: (id) =>
    set((state) => ({
      completedLessonIds: state.completedLessonIds.includes(id)
        ? state.completedLessonIds
        : [...state.completedLessonIds, id],
    })),
  markQuizCompleted: (id) =>
    set((state) => ({
      completedQuizIds: state.completedQuizIds.includes(id)
        ? state.completedQuizIds
        : [...state.completedQuizIds, id],
    })),
  hydrateLearnProgress: (lessons, quizzes) =>
    set({ completedLessonIds: lessons, completedQuizIds: quizzes }),
}));
