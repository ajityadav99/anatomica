// ─── ANATOMICA — Food-bolus path (Phase 5b, functional digestive physiology) ──
//
// Declarative routing for the single-bolus journey rendered by
// FoodBolusParticles.tsx. The bolus enters at the mouth, threads through every
// downstream procedural station along the alimentary canal, and drops out of
// the lowest colon slice — at which point the journey restarts. The rectum and
// anal canal are intentionally omitted from this procedural path (the user
// asked to scrub those terminal stations); the real Z-Anatomy rectum / anal-
// canal meshes still exist and are still classified by DigestiveSystem.tsx,
// they're just not waypoints the bolus visibly threads through. The path is
// built from real mesh centroids in /models/digestive/bolus-anchors.json
// (produced by tools/compute-bolus-anchors.mjs), so the visible motion lands
// ON the actual gut geometry.
//
// COORDINATE FRAME
//   Anchor slugs resolve to [x, y, z] (metres, Y-up, patient-left = +X) in
//   the same GLB-local frame as the alimentary mesh. The particles render
//   inside the shared AT_SCALE / AT_ROTATION / AT_POSITION group, so anchored
//   waypoints land precisely on the gut.
//
// PHASE TAGGING (the teaching layer)
//   Each station carries a digestion phase:
//     'food'  → ingested bolus, still recognisable food (mouth → upper stomach)
//     'chyme' → semi-liquid mix of food + gastric acid + enzymes
//               (lower stomach → small intestine → first part of colon, while
//                water + nutrients are absorbed)
//     'feces' → progressively solidified residue (transverse colon → anus)
//   Color, opacity and bead spread interpolate between phases as the bolus
//   crosses station boundaries — so the user SEES food become chyme as it
//   leaves the stomach and chyme become feces as it transits the colon.
//
// SLUG / PATTERN RESOLUTION
//   Two station kinds:
//     • `slugs: [...]` — first slug that exists in anchors wins. The list is
//       an ordered fallback because Z-Anatomy ships some regions as a single
//       mesh ("Stomach") and others as separate segments ("Duodenum",
//       "Jejunum", "Ileum"); the path data shouldn't have to know which.
//     • `slugPattern: RegExp` — resolves to ALL anchors whose slug matches,
//       used for the multi-slice subdivisions of the bowel (slug_slice_0,
//       slug_slice_1, ...) so the curve traces through the loops instead of
//       jumping from midpoint to midpoint. Pattern matches are sorted by the
//       numeric slice suffix so the order is stable.
//
// DWELL
//   `dwell` scales how much of the bolus's total transit time it spends near
//   this station. The stomach (mechanical churning) and small bowel
//   (absorption) get higher dwell to make the journey feel realistic.

export type BolusPhase = 'food' | 'chyme' | 'feces';

export interface BolusStation {
  /** Human-readable label (used by FoodBolusParticles for the optional caption). */
  label: string;
  /** Anchor slug fallback list — first match in bolus-anchors.json wins. */
  slugs?: string[];
  /**
   * Regex matched against every slug in bolus-anchors.json. All matches are
   * appended to the curve in order of their numeric `_slice_N` suffix
   * (slices that have no `_slice_N` suffix fall back to alphabetical order).
   */
  slugPattern?: RegExp;
  phase: BolusPhase;
  /** Relative dwell weight. The bolus's t-progress slows where dwell is high. */
  dwell: number;
}

// Color hexes for the three phases. Unlit material, so these are the on-screen
// colours. Tuned warmer than the gut wall so the bolus reads as a distinct
// inclusion travelling THROUGH the lumen rather than blending into it.
export const PHASE_COLORS: Record<BolusPhase, string> = {
  // Ingested food: warm tan, opaque. Reads as a discrete formed bolus.
  food: '#c79155',
  // Chyme: paler cream-pink with a milky cast (gastric secretions diluting
  // the food). Slightly more translucent so the user senses the change of
  // state from "chewed food" to "semi-liquid slurry".
  chyme: '#d9b896',
  // Feces: muted brown — water has been re-absorbed in the colon, so the
  // bolus is darker and more compact again.
  feces: '#7a4a26',
};

// Bead-cluster spread (metres, GLB-local — before AT_SCALE x100). Reflects
// physical compactness at each phase:
//   • Solid food = small tight cluster (well-formed bolus)
//   • Chyme      = larger spread cluster (slurry, looser)
//   • Feces      = medium cluster (re-compacted in the colon)
export const PHASE_SPREAD: Record<BolusPhase, number> = {
  food: 0.0035,
  chyme: 0.006,
  feces: 0.0045,
};

// Total number of beads in the bolus cluster — drawn as one InstancedMesh.
// Six is enough to read as a soft mass without looking like discrete confetti.
export const BOLUS_BEADS = 6;

// Per-bead base radius (metres, GLB-local — multiplied by AT_SCALE x100 at
// render time → mm-scale on screen). Picked so the cluster sits visibly
// inside the lumen of the small intestine (which is roughly 25 mm in our
// scale) without bursting through the gut wall in close-up views.
export const BOLUS_RADIUS = 0.0028;

// ── BOLUS LIFECYCLE (seconds, contiguous) ──
// The full bolus cycle is a small play in four acts:
//   1. DESCEND  — the food particle falls from above the head into the mouth.
//   2. CHEW     — bolus jitters in the mouth; saliva sprays from the
//                  salivary-gland anchors and "mix" with it.
//   3. JOURNEY  — the existing tract traversal, from mouth → last colon
//                  slice, using the dwell-weighted path defined above.
//   4. EXCRETE  — the formed feces particle drops below the LAST resolved
//                  waypoint (lowest colon slice) and fades. The drop line is
//                  vertical so it reads as "exiting the body" regardless of
//                  where the colon terminus happens to sit in the GLB frame.
// After EXCRETE there is a brief idle pause before the next cycle starts.
// Times are tuned to feel narrative without being slow.
export const INTRO_DESCEND_SECONDS = 1.6;
export const INTRO_CHEW_SECONDS = 2.2;
export const TRANSIT_SECONDS = 30;
export const EXCRETION_SECONDS = 1.6;
export const LOOP_IDLE_SECONDS = 1.0;
export const TOTAL_CYCLE_SECONDS =
  INTRO_DESCEND_SECONDS +
  INTRO_CHEW_SECONDS +
  TRANSIT_SECONDS +
  EXCRETION_SECONDS +
  LOOP_IDLE_SECONDS;

// Height (metres, GLB-local) that the food particle starts above the mouth
// at the beginning of DESCEND. ~0.30 m places it well above the head so
// the descent reads as "food coming from the outside world".
export const INTRO_DESCEND_HEIGHT_M = 0.3;
// Depth (metres, GLB-local) that the feces particle falls below the LAST
// resolved waypoint (lowest colon slice) during EXCRETE before fading out.
export const EXCRETION_DROP_M = 0.25;

// ── SECRETIONS (the chemistry that transforms the bolus) ──
// Each secretion fires a short particle burst when the bolus enters its
// trigger station. Particles travel from `originSlugs` (origin anchor of
// the secreting organ) on a small arc toward the bolus's current position
// at trigger time, then fade out over `lifetime` seconds.
//
// All four secretions use the bolus-anchors.json slug namespace, so the
// anchors file must include centroids for the salivary glands (alimentary
// region), the gallbladder (hepatobiliary), and the pancreas. tools/
// compute-bolus-anchors.mjs emits all three regions, so these resolve.

export interface SecretionConfig {
  /** Display id (debug only). */
  id: string;
  /** Trigger when the bolus enters a station whose label === this. */
  triggerStationLabel: string;
  /** Origin anchor slug fallbacks — first match in anchors wins. */
  originSlugs: string[];
  /** Hex colour of the secretion droplets (unlit). */
  color: string;
  /** How many droplets fire in one burst. */
  count: number;
  /** Droplet sphere radius, metres (GLB-local). */
  radius: number;
  /** Lifetime of each droplet, seconds (fade-out + arrival). */
  lifetime: number;
}

export const SECRETIONS: SecretionConfig[] = [
  // Saliva — three pairs of salivary glands secrete amylase + mucin to
  // lubricate the bolus and start carbohydrate digestion. The first
  // anchor that resolves wins; we list multiple because Z-Anatomy may
  // mesh them per-side or as a single bilateral group.
  {
    id: 'saliva',
    triggerStationLabel: 'Mouth',
    originSlugs: [
      'parotid_gland_r',
      'parotid_gland_l',
      'parotid_gland',
      'submandibular_gland_r',
      'submandibular_gland_l',
      'submandibular_gland',
      'sublingual_gland_r',
      'sublingual_gland_l',
      'sublingual_gland',
    ],
    color: '#e6f5ff',
    count: 8,
    radius: 0.0022,
    lifetime: 1.6,
  },
  // Gastric acid — HCl + pepsin secreted by parietal/chief cells in the
  // stomach wall. We trigger on the Stomach station; origin is the
  // stomach's first slice (upper cardia) so droplets spray inward into
  // the bolus rather than from a single midpoint.
  {
    id: 'gastric_acid',
    triggerStationLabel: 'Stomach',
    originSlugs: ['stomach_slice_0', 'stomach'],
    color: '#ff8a5b',
    count: 10,
    radius: 0.0025,
    lifetime: 2.0,
  },
  // Bile — released by the gallbladder via the cystic duct →
  // common bile duct → ampulla of Vater into the duodenum. We fire at
  // "Small intestine" (the bolus's first arrival into duodenum-territory).
  {
    id: 'bile',
    triggerStationLabel: 'Small intestine',
    originSlugs: ['gallbladder', 'gall_bladder'],
    color: '#c4d447',
    count: 8,
    radius: 0.0024,
    lifetime: 2.0,
  },
  // Pancreatic juice — bicarbonate + enzymes (amylase, lipase, trypsin)
  // released into the duodenum via the pancreatic duct. Same trigger as
  // bile since they enter the small intestine together at the ampulla.
  {
    id: 'pancreatic_juice',
    triggerStationLabel: 'Small intestine',
    originSlugs: ['pancreas'],
    color: '#fff3a6',
    count: 8,
    radius: 0.0024,
    lifetime: 2.0,
  },
];

// Total InstancedMesh slots reserved for all in-flight secretion droplets.
// Sum of all secretions' particle counts × a small overlap factor (two
// triggers can overlap when the bolus crosses station boundaries fast).
export const SECRETION_POOL_SIZE = SECRETIONS.reduce(
  (s, sec) => s + sec.count,
  0,
) * 2;

// Ordered stations along the alimentary canal. Z-Anatomy mesh naming varies
// between subgroups, so each station provides slug fallbacks where useful.
// Slugs not present in anchors are silently skipped at runtime — so the path
// degrades gracefully if a future preprocessor revision renames something.
export const BOLUS_PATH: BolusStation[] = [
  // ── INGESTION: mouth (mechanical chewing + saliva starts amylase) ──
  {
    label: 'Mouth',
    slugs: ['oral_cavity', 'mouth', 'tongue'],
    phase: 'food',
    dwell: 1.2,
  },
  // ── DEGLUTITION: pharynx — voluntary swallow flips to involuntary ──
  {
    label: 'Oropharynx',
    slugs: ['oropharynx', 'pharynx'],
    phase: 'food',
    dwell: 0.4,
  },
  {
    label: 'Laryngopharynx',
    slugs: ['laryngopharynx', 'hypopharynx'],
    phase: 'food',
    dwell: 0.3,
  },
  // ── ESOPHAGUS: peristaltic propulsion ~3-8 s in real life ──
  // The bolus is still recognisable food here — chemical digestion
  // hasn't really started. Lower-esophageal sphincter at the bottom
  // transitions us into the stomach.
  {
    label: 'Esophagus',
    slugs: ['esophagus', 'oesophagus'],
    phase: 'food',
    dwell: 1.4,
  },
  // ── STOMACH: mechanical churning + HCl + pepsin = chyme ──
  // Multi-slice along Y so the bolus actually swirls through the
  // gastric reservoir top-to-bottom (cardia → fundus → body →
  // antrum → pylorus) instead of pulsing on a single point.
  // Phase tag flips to 'chyme' here: by the time food leaves the
  // pylorus it has been mechanically and chemically transformed.
  {
    label: 'Stomach',
    slugPattern: /^stomach_slice_\d+$/,
    phase: 'chyme',
    dwell: 4.0,
  },
  // ── SMALL INTESTINE: ~6 m of absorption surface ──
  // Most caloric and water absorption happens here. We accept any
  // Z-Anatomy naming — either a single "Small intestine" mesh or
  // separate duodenum / jejunum / ileum segments — by pattern.
  {
    label: 'Small intestine',
    slugPattern:
      /^(small_intestine|duodenum|jejunum|ileum)_slice_\d+$/,
    phase: 'chyme',
    dwell: 5.5,
  },
  // ── ILEOCECAL JUNCTION → CECUM ──
  // First part of large bowel; water absorption ramps up. Still
  // mostly chyme here — feces don't fully form until the descending
  // colon. We hint the transition by tagging this 'chyme' so the
  // color hasn't fully shifted to brown yet.
  {
    label: 'Cecum',
    slugs: ['cecum', 'caecum'],
    phase: 'chyme',
    dwell: 0.5,
  },
  // ── COLON: ascending → transverse → descending → sigmoid ──
  // Multi-slice covers all four segments regardless of how
  // Z-Anatomy meshed the colon (single mesh, four meshes, or per
  // segment). Phase is 'feces' now — water absorption has
  // re-compacted the residue. The bolus journey terminates here:
  // the rectum + anal canal stations were intentionally removed
  // from the procedural path. The EXCRETE act in
  // FoodBolusParticles.tsx will drop the bolus from the LAST
  // resolved waypoint (which is now the lowest colon slice).
  {
    label: 'Large intestine',
    slugPattern:
      /^(large_intestine|colon|ascending_colon|transverse_colon|descending_colon|sigmoid_colon|sigmoid)_slice_\d+$/,
    phase: 'feces',
    dwell: 3.5,
  },
];
