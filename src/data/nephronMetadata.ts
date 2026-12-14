// ─── ANATOMICA — Nephron (histology inset, Phase 16) ─────────────────
//
// First in the "Microanatomy / Histology Blocks" family. Each block zooms
// into the functional unit of a system already in Anatomica — here, the
// nephron is the functional unit of the kidney rendered alongside the
// Urinary System.
//
// Source model:
//   Novsred — "[Free] Nephron 3D Model"
//   https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc
//   License: CC BY 4.0 — must credit "Novsred — Biology" + link the page.
//
// Inventory (verified against the Sketchfab thumbnail and creator's part
// list — names are normalised by tools/preprocess-nephron.mjs):
//
//   afferent_arteriole       artery supplying the glomerulus
//   efferent_arteriole       artery draining the glomerulus
//   glomerulus               capillary tuft (filtration)
//   bowmans_capsule          double-walled cup around the glomerulus
//   proximal_tubule          convoluted segment, brush-border epithelium
//   loop_of_henle            U-shaped countercurrent multiplier
//   distal_tubule            convoluted segment, macula densa
//   collecting_duct          ADH-responsive water-permeability channel
//   peritubular_vein         venous drainage
//
// Slugs match preprocess-nephron.mjs MESH_NAME_MAP. Any leaf not in the
// map falls through to the kind-generic fallback at the bottom of the file
// so the InfoPanel never breaks on a click.

export type NephronKind =
  | 'arteriole'
  | 'glomerulus'
  | 'bowmans_capsule'
  | 'proximal_tubule'
  | 'loop_descending'
  | 'loop_ascending'
  | 'distal_tubule'
  | 'collecting_duct'
  | 'vein';

export interface NephronData {
  /** Slug — matches slugifyNephronName(leafName) in NephronInset.tsx. */
  id: string;
  /** Friendly display name (tooltip + InfoPanel header). */
  name: string;
  kind: NephronKind;
  /** Functional segment of the nephron. */
  zone: 'vascular' | 'corpuscle' | 'tubule' | 'collecting';
  /** One-paragraph anatomical + functional description. */
  description: string;
  /** Exam-friendly hooks (NEET / USMLE style). */
  neet?: string[];
}

// Colour palette — selected to read as "tinted histology slide" rather
// than realistic in-vivo tissue, because at this magnification scale
// realistic colours would all collapse to red. Each kind gets a hue cue
// the user can learn (red = blood vessels, gold = filtrate, purple =
// tubule lumen, etc.) so colour is informational, not decorative.
export const NEPHRON_COLORS: Record<NephronKind, string> = {
  // Arterioles — bright arterial red (afferent + efferent share the hue;
  // the preprocessor names them separately so callers can distinguish
  // them by slug, not colour).
  arteriole:       '#c43d3d',
  // Glomerular tuft — saturated capillary red, slightly darker than the
  // arterioles so the tuft "pops" inside Bowman's capsule.
  glomerulus:      '#962b2b',
  // Bowman's capsule — pale parietal-epithelium white-pink. Hollow shell
  // around the glomerulus, rendered DoubleSide.
  bowmans_capsule: '#e9c9c4',
  // Proximal convoluted tubule — warm orange-tan, hinting at the brush-
  // border epithelium and its high mitochondrial density.
  proximal_tubule: '#d28a4a',
  // Descending loop of Henle — thin segment, pale yellow (permeable to
  // water, not solute — colour mirrors the concentrating filtrate).
  loop_descending: '#e8c46a',
  // Ascending loop — thick segment, deeper amber (impermeable to water,
  // active NaCl reabsorption — visually anchors the countercurrent pair).
  loop_ascending:  '#b88532',
  // Distal convoluted tubule — cooler tan-green, signals the transition
  // from medullary to cortical processing.
  distal_tubule:   '#9aae7a',
  // Collecting duct — muted purple-grey, reads as the ADH-controlled
  // final water-handling segment that drops into the medullary pyramid.
  collecting_duct: '#876e9d',
  // Peritubular vein — venous blue.
  vein:            '#3a4f8a',
};

// ─── Curated catalogue ───────────────────────────────────────────────────

const ENTRIES: NephronData[] = [
  // ── Vascular pole ──────────────────────────────────────────────────
  {
    id: 'afferent_arteriole',
    name: 'Afferent arteriole',
    kind: 'arteriole',
    zone: 'vascular',
    description:
      'A short, wider arterial branch from an interlobular artery that delivers blood to the glomerular tuft. Its smooth-muscle wall contains juxtaglomerular (JG) cells — modified smooth-muscle cells that secrete renin when renal perfusion pressure falls. Because the afferent vessel has a larger lumen than the efferent vessel that drains the tuft, blood backs up at the glomerulus, generating the high hydrostatic pressure that drives filtration.',
    neet: [
      'Afferent > efferent calibre → high glomerular hydrostatic pressure (~55 mmHg).',
      'Juxtaglomerular (JG) cells in the afferent wall secrete renin.',
      'Constricted by sympathetic α₁ + angiotensin II (the latter even more so on the efferent — preserves GFR).',
      'Dilated by prostaglandins (PGE₂) — NSAID risk to renal perfusion.',
    ],
  },
  {
    id: 'efferent_arteriole',
    name: 'Efferent arteriole',
    kind: 'arteriole',
    zone: 'vascular',
    description:
      'The narrow arterial vessel leaving the glomerular tuft. Its smaller calibre is the second resistance of the renal portal-like system — it raises pressure within the glomerular capillaries to filtration levels. After leaving the tuft, the efferent arteriole branches into the peritubular capillaries (around cortical nephrons) or descends as the vasa recta (around juxtamedullary nephrons).',
    neet: [
      'Branches into peritubular capillaries (cortical) OR vasa recta (juxtamedullary).',
      'Angiotensin II preferentially constricts the efferent arteriole — maintains GFR during low renal perfusion.',
      'ACE inhibitors dilate the efferent arteriole → can drop GFR in renal-artery stenosis.',
      'The renal portal arrangement (capillaries → arteriole → capillaries) is unique to the kidney.',
    ],
  },

  // ── Renal corpuscle ───────────────────────────────────────────────
  {
    id: 'glomerulus',
    name: 'Glomerulus',
    kind: 'glomerulus',
    zone: 'corpuscle',
    description:
      'A coiled tuft of fenestrated capillaries sitting inside Bowman\'s capsule. Plasma is filtered across a three-layer barrier (fenestrated endothelium → glomerular basement membrane → podocyte slit diaphragms) to produce ~125 mL/min of ultrafiltrate in a healthy adult. Charge-selectivity (negative GBM) and size-selectivity (slit diaphragm ~7 nm) prevent albumin from passing — its appearance in urine is a marker of glomerular disease.',
    neet: [
      'Filtration barrier: fenestrated endothelium → GBM → podocyte slit diaphragms.',
      'Normal GFR ≈ 125 mL/min (~180 L/day) in a healthy adult.',
      'GBM is negatively charged — repels albumin (also negatively charged).',
      'Mesangial cells inside the tuft are contractile + phagocytic — modulate filtration surface area.',
      'Crescentic glomerulonephritis = parietal-cell proliferation in Bowman\'s space.',
    ],
  },
  {
    id: 'bowmans_capsule',
    name: 'Bowman\'s capsule',
    kind: 'bowmans_capsule',
    zone: 'corpuscle',
    description:
      'The double-walled epithelial cup that surrounds the glomerular tuft. Its visceral layer is composed of podocytes whose interdigitating foot processes lay down the final slit-diaphragm filter; the parietal layer is simple squamous epithelium that catches the ultrafiltrate and channels it into the proximal tubule. The space between the two layers is Bowman\'s (capsular) space — the first compartment of the nephron containing filtered fluid.',
    neet: [
      'Visceral layer = podocytes (slit diaphragms). Parietal layer = simple squamous.',
      'Together with the glomerulus, forms the renal corpuscle.',
      'Bowman\'s space receives ~180 L of ultrafiltrate per day.',
      'Crescents (parietal-cell proliferation) form in rapidly progressive glomerulonephritis.',
    ],
  },

  // ── Tubular system ────────────────────────────────────────────────
  {
    id: 'proximal_tubule',
    name: 'Proximal convoluted tubule',
    kind: 'proximal_tubule',
    zone: 'tubule',
    description:
      'The first and most metabolically active tubular segment. Its tall cuboidal cells carry a dense apical brush border (microvilli) that magnifies surface area for reabsorption, and basolateral Na/K-ATPase pumps that establish the gradient driving glucose, amino-acid, phosphate, and bicarbonate co-transport. Roughly two-thirds of the filtered Na⁺, water, and glucose, and 100 % of filtered amino acids and glucose (under normal conditions) are reabsorbed here.',
    neet: [
      'Reabsorbs ~67 % of filtered Na⁺ and water (isotonic reabsorption).',
      '100 % of filtered glucose + amino acids (via SGLT2 / Na-amino-acid co-transporters).',
      'Site of action: acetazolamide (carbonic-anhydrase inhibitor — blocks HCO₃⁻ reabsorption).',
      'Brush border (PAS+) is the histological hallmark.',
      'Most susceptible to ischaemic and toxic acute tubular necrosis (ATN).',
    ],
  },
  {
    id: 'loop_of_henle_descending',
    name: 'Loop of Henle — descending limb',
    kind: 'loop_descending',
    zone: 'tubule',
    description:
      'The thin descending limb dips into the hyper-osmotic medullary interstitium and is highly permeable to water (aquaporin-1) but impermeable to NaCl. As filtrate descends, water is drawn out, concentrating the luminal fluid. Together with the ascending limb, the loop forms a countercurrent multiplier that generates the osmotic gradient powering the kidney\'s ability to concentrate urine.',
    neet: [
      'Permeable to water (AQP1), impermeable to NaCl — passive water reabsorption.',
      'Luminal osmolality rises from 300 → up to 1200 mOsm/kg at the tip of the loop.',
      'Vasa recta accompany the loop — maintain the medullary gradient without washing it out.',
      'Together with the thick ascending limb, forms the countercurrent multiplier.',
    ],
  },
  {
    id: 'loop_of_henle_ascending',
    name: 'Loop of Henle — ascending limb',
    kind: 'loop_ascending',
    zone: 'tubule',
    description:
      'The thick ascending limb is impermeable to water but actively reabsorbs Na⁺, K⁺ and Cl⁻ via the NKCC2 cotransporter on the apical membrane. As solute leaves the lumen without water, the filtrate becomes hypo-osmotic by the time it reaches the distal tubule (~100 mOsm/kg). This is the segment blocked by loop diuretics (furosemide, bumetanide) — the most powerful diuretic class.',
    neet: [
      'NKCC2 cotransporter — target of loop diuretics (furosemide).',
      'Impermeable to water → "diluting segment" of the nephron.',
      'Macula densa cells sit at the end of the thick ascending limb (junction with DCT).',
      'Generates the medullary interstitial gradient that allows urine concentration.',
      'Bartter syndrome = NKCC2 / ROMK / ClC-Kb mutations → loop-diuretic-like state.',
    ],
  },
  {
    id: 'distal_tubule',
    name: 'Distal convoluted tubule',
    kind: 'distal_tubule',
    zone: 'tubule',
    description:
      'A short, less-convoluted tubular segment in the cortex with cuboidal cells lacking the brush border of the PCT. The early DCT reabsorbs Na⁺ and Cl⁻ via the thiazide-sensitive NCC cotransporter; the late DCT and collecting duct connecting segment contain principal cells (Na⁺ reabsorption + K⁺ secretion under aldosterone control) and α/β intercalated cells (acid-base balance). The macula densa at the start of the DCT senses luminal NaCl and feeds back onto the afferent arteriole.',
    neet: [
      'NCC cotransporter — target of thiazide diuretics.',
      'Macula densa cells sense luminal NaCl → tubuloglomerular feedback.',
      'Principal cells: aldosterone-driven Na⁺ reabsorption + K⁺ secretion (ENaC).',
      'α-intercalated cells: secrete H⁺ (acidify urine).',
      'β-intercalated cells: secrete HCO₃⁻ (alkalinise urine).',
      'Gitelman syndrome = NCC mutations → thiazide-diuretic-like state.',
    ],
  },
  {
    id: 'collecting_duct',
    name: 'Collecting duct',
    kind: 'collecting_duct',
    zone: 'collecting',
    description:
      'The final tubular segment, formed by the fusion of many nephrons. It descends through the medullary pyramid and empties into a minor calyx. Principal cells respond to ADH (vasopressin) by inserting aquaporin-2 channels into the apical membrane — when ADH is high (dehydration), water leaves the lumen into the hyperosmotic medulla and concentrated urine is produced; when ADH is low (over-hydration), the duct stays water-impermeable and dilute urine results.',
    neet: [
      'ADH (vasopressin) → V2 receptor → AQP2 insertion → water reabsorption.',
      'Aldosterone-sensitive (ENaC on principal cells) — late site of Na⁺ tuning.',
      'Drains into a minor calyx → renal pelvis → ureter.',
      'Diabetes insipidus = central (no ADH) or nephrogenic (V2 / AQP2 defect).',
      'Amiloride blocks ENaC here — K-sparing diuretic.',
    ],
  },
  {
    id: 'peritubular_vein',
    name: 'Peritubular vein',
    kind: 'vein',
    zone: 'vascular',
    description:
      'The venous return that drains the peritubular capillaries (cortical) or the vasa recta (medullary). Re-collects reabsorbed water and solutes from the tubular epithelium and delivers them to the interlobular vein → arcuate vein → renal vein → IVC. Functionally, the peritubular venous return closes the loop that lets the kidney return reclaimed water and solutes to the systemic circulation.',
    neet: [
      'Peritubular capillaries → interlobular vein → arcuate vein → renal vein → IVC.',
      'Vasa recta (around juxtamedullary nephrons) preserve the medullary gradient.',
      'Renal vein receives the reabsorbed water + solutes returned by tubular epithelium.',
    ],
  },
];

export const ALL_NEPHRON: NephronData[] = ENTRIES;

const _map = new Map<string, NephronData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Kind-level generic fallback ─────────────────────────────────────
//
// Any clickable mesh whose slug isn't curated above still resolves to a
// usable info-panel entry. With only 10 leaves in the source model this
// catalogue is fully curated, but the fallback is wired anyway so future
// re-imports (e.g. a renamed leaf in a fresh preprocessor pass) don't
// crash the UI before the metadata catches up.

type KindGeneric = Pick<NephronData, 'zone' | 'description'>;

const KIND_GENERICS: Record<NephronKind, KindGeneric> = {
  arteriole: {
    zone: 'vascular',
    description:
      'An arteriolar segment of the nephron — either the afferent vessel feeding the glomerulus or the efferent vessel draining it. Smooth-muscle walls allow vasoactive control of glomerular filtration pressure.',
  },
  glomerulus: {
    zone: 'corpuscle',
    description:
      'A tuft of fenestrated capillaries forming the first half of the renal corpuscle. Site of ultrafiltration across the three-layer barrier (endothelium → GBM → podocyte slit diaphragms).',
  },
  bowmans_capsule: {
    zone: 'corpuscle',
    description:
      'The double-walled epithelial cup surrounding the glomerular tuft. Its visceral layer is podocytes, parietal layer is simple squamous; the space between holds the ultrafiltrate before it enters the proximal tubule.',
  },
  proximal_tubule: {
    zone: 'tubule',
    description:
      'The first tubular segment, marked by a tall brush-border epithelium. Bulk-reabsorbs ~67 % of filtered Na⁺ and water plus all filtered glucose and amino acids under normal conditions.',
  },
  loop_descending: {
    zone: 'tubule',
    description:
      'The thin descending limb of the loop of Henle. Water-permeable, NaCl-impermeable — concentrates filtrate as it descends into the medulla.',
  },
  loop_ascending: {
    zone: 'tubule',
    description:
      'The thick ascending limb of the loop of Henle. Water-impermeable, actively reabsorbs Na⁺/K⁺/Cl⁻ via NKCC2; target of loop diuretics.',
  },
  distal_tubule: {
    zone: 'tubule',
    description:
      'The distal convoluted tubule. Thiazide-sensitive NCC at its start; mineralocorticoid-sensitive principal cells + acid-base–handling intercalated cells in its later segments.',
  },
  collecting_duct: {
    zone: 'collecting',
    description:
      'The final tubular segment. ADH inserts aquaporin-2 channels into principal cells to vary water permeability; aldosterone tunes Na⁺/K⁺ via ENaC.',
  },
  vein: {
    zone: 'vascular',
    description:
      'Peritubular venous drainage. Returns reabsorbed water and solutes from the tubular epithelium to the renal vein and onward to the IVC.',
  },
};

function classifyKindFromSlug(slug: string): NephronKind {
  if (/arteriole/.test(slug)) return 'arteriole';
  if (/bowman/.test(slug)) return 'bowmans_capsule';
  if (/glomerul/.test(slug)) return 'glomerulus';
  if (/proximal/.test(slug)) return 'proximal_tubule';
  if (/descend|thin/.test(slug)) return 'loop_descending';
  if (/ascend|thick/.test(slug)) return 'loop_ascending';
  if (/distal/.test(slug)) return 'distal_tubule';
  if (/collect/.test(slug)) return 'collecting_duct';
  if (/vein|venule/.test(slug)) return 'vein';
  if (/loop|henle/.test(slug)) return 'loop_descending';
  // Last-resort fallback.
  return 'proximal_tubule';
}

/** Strict exact-match lookup. */
export function getNephronByIdStrict(id: string): NephronData | undefined {
  return _map.get(id);
}

/**
 * Lookup with kind-level fallback. Always returns a record for any slug
 * that a clickable mesh might carry, so the InfoPanel never has to handle
 * undefined.
 */
export function getNephronById(id: string): NephronData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  const generic = KIND_GENERICS[kind];
  return {
    id,
    name: prettifyNephronName(id),
    kind,
    zone: generic.zone,
    description: generic.description,
  };
}

/** Convert a slug or raw mesh name into a display label. */
export function prettifyNephronName(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bOf\b/g, 'of')
    .replace(/\bAnd\b/g, 'and')
    .trim();
}

/** UI labels for kind chips. */
export const NEPHRON_KIND_LABEL: Record<NephronKind, string> = {
  arteriole:       'Arteriole',
  glomerulus:      'Glomerulus',
  bowmans_capsule: 'Bowman\'s capsule',
  proximal_tubule: 'Proximal tubule',
  loop_descending: 'Loop of Henle (descending)',
  loop_ascending:  'Loop of Henle (ascending)',
  distal_tubule:   'Distal tubule',
  collecting_duct: 'Collecting duct',
  vein:            'Peritubular vein',
};

/** Required CC BY 4.0 attribution string — surface in the InfoPanel footer. */
export const NEPHRON_ATTRIBUTION = {
  title:   '[Free] Nephron 3D Model',
  author:  'Novsred — Biology',
  license: 'CC BY 4.0',
  url:     'https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc',
};
