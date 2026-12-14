// ─── ANATOMICA — Urinary metadata (Phase 8) ──────────────────────────
//
// Curated catalogue for the 8 anatomical leaves in the urinary system.
// Slugs match the `slugifyName` output of the leaf mesh names in the
// preprocessed GLBs:
//
//   /models/urinary/kidneys.glb   → kidney_l, kidney_r, renal_pelvis_l, renal_pelvis_r
//   /models/urinary/ureters.glb   → ureter_l, ureter_r
//   /models/urinary/bladder.glb   → urinary_bladder, urethra
//
// Five `UrinaryKind` categories give each leaf an anatomically meaningful
// material tint:
//
//   kidney_parenchyma — deep red-brown (renal cortex / medulla colour)
//   renal_pelvis      — pale amber (collecting system, urine-tinted)
//   ureter            — pinkish-tan (muscular tube)
//   bladder           — pinkish (detrusor muscle, hollow shell)
//   urethra           — pinkish-tan (muscular tube)
//
// Region keys (kidneys / ureters / bladder) match the preprocessor's GLB
// partition and the `visibleUrinaryRegions` store slice.

export type UrinaryRegion = 'kidneys' | 'ureters' | 'bladder';

export type UrinaryKind =
  | 'kidney_parenchyma'
  | 'renal_pelvis'
  | 'ureter'
  | 'bladder'
  | 'urethra';

export interface UrinaryData {
  /** Slug — matches slugifyName(leafName). */
  id: string;
  /** Friendly display name for tooltip / info panel. */
  name: string;
  region: UrinaryRegion;
  kind: UrinaryKind;
  /** 'left' | 'right' | 'center'. Bladder and urethra are 'center'. */
  side: 'left' | 'right' | 'center';
  /** One-paragraph anatomical / functional description. */
  description: string;
  /** NEET / exam-friendly bullet hooks. Optional. */
  neet?: string[];
}

export const URINARY_COLORS: Record<UrinaryKind, string> = {
  // Renal parenchyma — kidney tissue is a deep red-brown in life (heavily
  // vascularised cortex with dark medullary pyramids). Slightly desaturated
  // so it sits between the brighter heart-red and the duller liver-brown
  // when both systems are visible.
  kidney_parenchyma: '#a8463d',
  // Collecting system — the renal pelvis is a thin-walled funnel filled
  // with urine. Pale amber suggests the collected fluid through a
  // translucent wall without being so yellow it reads as a sample jar.
  renal_pelvis:      '#d8b274',
  // Muscular tube. Z-Anatomy renders the ureter wall as a smooth tube —
  // colour it as living muscular tissue (slightly redder than bladder so
  // the ureter reads as distinct from the bladder it enters).
  ureter:            '#c98a7a',
  // Detrusor muscle. Bladder needs THREE.DoubleSide because Z-Anatomy
  // ships it as a hollow shell (single-sided mesh of the inner mucosa).
  bladder:           '#d29193',
  // Urethra. Slightly different tone from ureter so the bladder neck
  // transition is visible when both are coloured.
  urethra:           '#c08474',
};

// ─── Curated catalogue ───────────────────────────────────────────────────

const ENTRIES: UrinaryData[] = [
  // ── Kidneys (parenchyma) ─────────────────────────────────────────
  {
    id: 'kidney_l',
    name: 'Kidney (left)',
    region: 'kidneys',
    kind: 'kidney_parenchyma',
    side: 'left',
    description:
      'The left kidney is a bean-shaped retroperitoneal organ lying lateral to the spine at vertebral levels T12 to L3, slightly higher than the right kidney because the liver displaces its counterpart inferiorly. It filters roughly 180 L of plasma per day across ~1 million nephrons, reabsorbing 99 % of the filtrate to produce 1–2 L of urine. The hilum on its medial border transmits the renal artery, renal vein and renal pelvis.',
    neet: [
      'Left kidney lies at T12–L3 (one rib level higher than right).',
      'Hilum order, anterior to posterior: Vein → Artery → Pelvis (VAP).',
      'Functional unit: nephron. Each kidney has ~1 million nephrons.',
      'Filters ~180 L plasma/day; reabsorbs ~99 % → ~1.5 L urine.',
      'Suprarenal (adrenal) gland sits on its superior pole, separated by perirenal fat.',
    ],
  },
  {
    id: 'kidney_r',
    name: 'Kidney (right)',
    region: 'kidneys',
    kind: 'kidney_parenchyma',
    side: 'right',
    description:
      'The right kidney is a bean-shaped retroperitoneal organ at vertebral levels L1 to L3 — slightly lower than the left because the bulk of the right hepatic lobe displaces it inferiorly. It is functionally identical to the left kidney: a million-nephron filtration unit producing urine via glomerular filtration, tubular reabsorption, and tubular secretion. Its anterior surface is in contact with the liver, duodenum and right colic flexure.',
    neet: [
      'Right kidney lies at L1–L3 (one rib level lower than left, due to the liver).',
      'Anterior relations: liver, duodenum (descending), right colic flexure.',
      'Renal artery is a direct branch of the abdominal aorta at L1–L2.',
      'Renal vein drains to the IVC; the right renal vein is shorter than the left.',
      'Receives ~25 % of cardiac output despite weighing only ~150 g.',
    ],
  },

  // ── Renal pelves ─────────────────────────────────────────────────
  {
    id: 'renal_pelvis_l',
    name: 'Renal pelvis (left)',
    region: 'kidneys',
    kind: 'renal_pelvis',
    side: 'left',
    description:
      'A funnel-shaped expansion of the upper left ureter inside the renal sinus, formed by the convergence of two or three major calyces, which in turn drain seven to nine minor calyces. Urine produced in the medullary pyramids drips from each papilla into a minor calyx, then ascends through the pelvis into the ureter via peristaltic waves driven by smooth muscle in the pelvic wall.',
    neet: [
      'Drains 7–9 minor calyces via 2–3 major calyces.',
      'Lined by transitional epithelium (urothelium) — stretches without leak.',
      'Pelviureteric junction (PUJ) is a common site of obstruction / hydronephrosis.',
      'Carries urine by peristalsis (~1–6 contractions/min), not gravity.',
    ],
  },
  {
    id: 'renal_pelvis_r',
    name: 'Renal pelvis (right)',
    region: 'kidneys',
    kind: 'renal_pelvis',
    side: 'right',
    description:
      'A funnel-shaped expansion of the upper right ureter inside the renal sinus, formed by 2–3 major calyces draining 7–9 minor calyces. Urine collected from each renal papilla is propelled into the ureter via peristaltic contractions of the pelvic smooth muscle.',
    neet: [
      'Renal pelvis sits within the renal sinus, surrounded by hilar fat.',
      'Renal stones can lodge at the pelviureteric junction (1st constriction).',
      'Transitional epithelium throughout (stretches as urine fills).',
    ],
  },

  // ── Ureters ──────────────────────────────────────────────────────
  {
    id: 'ureter_l',
    name: 'Ureter (left)',
    region: 'ureters',
    kind: 'ureter',
    side: 'left',
    description:
      'A 25–30 cm muscular tube that propels urine from the left renal pelvis to the bladder by peristalsis. It descends retroperitoneally on the psoas major, crosses the bifurcation of the common iliac artery at the pelvic brim, and enters the bladder obliquely through the trigone — an anti-reflux arrangement that compresses the intramural segment when the bladder distends. Three anatomical constrictions (pelviureteric junction, pelvic brim, vesicoureteric junction) are common sites for impacted ureteric stones.',
    neet: [
      'Length: 25–30 cm. Three anatomical constrictions:',
      '  (1) PUJ — pelviureteric junction',
      '  (2) Crossing of the common iliac vessels at the pelvic brim',
      '  (3) VUJ — vesicoureteric junction (narrowest, most common stone lodgement)',
      'Crossed by gonadal vessels anteriorly; passes behind the uterine artery in females ("water under the bridge").',
      'Peristalsis: ~1–6 waves/min, propels urine independently of body position.',
    ],
  },
  {
    id: 'ureter_r',
    name: 'Ureter (right)',
    region: 'ureters',
    kind: 'ureter',
    side: 'right',
    description:
      'A 25–30 cm muscular tube that conveys urine from the right renal pelvis to the bladder. It descends retroperitoneally on the psoas major, passes posterior to the duodenum (2nd part), gonadal vessels, and the root of the mesentery, then crosses the pelvic brim to enter the trigone obliquely. Functionally identical to the left ureter — peristaltic transport of urine with an anti-reflux intramural segment.',
    neet: [
      'Right ureter is crossed by the right gonadal vessels, ileocolic, and right colic arteries.',
      'Passes posterior to the 2nd (descending) part of the duodenum.',
      'Stones <5 mm typically pass spontaneously; >7 mm often need intervention.',
      'Renal colic radiates from "loin to groin" — a hallmark referral pattern.',
    ],
  },

  // ── Bladder + Urethra ────────────────────────────────────────────
  {
    id: 'urinary_bladder',
    name: 'Urinary bladder',
    region: 'bladder',
    kind: 'bladder',
    side: 'center',
    description:
      'A hollow muscular reservoir for urine, located behind the pubic symphysis in the lesser pelvis. Its smooth-muscle wall (the detrusor) is arranged in three interlacing layers that contract synchronously during voiding. Empty, the bladder lies entirely within the pelvis; filled (~300–500 mL), it rises into the abdomen and becomes palpable above the symphysis. The trigone — a smooth triangle between the two ureteric orifices and the internal urethral opening — is embryologically derived from mesoderm and is the most sensitive part of the bladder.',
    neet: [
      'Capacity: ~400–500 mL (first desire at ~150 mL, strong desire at ~400 mL).',
      'Trigone: smooth triangular area between ureteric orifices and internal urethral meatus.',
      'Detrusor muscle innervation: parasympathetic (pelvic splanchnic, S2–S4) → contraction.',
      'Internal urethral sphincter (involuntary, smooth muscle, sympathetic L1–L2).',
      'External urethral sphincter (voluntary, skeletal muscle, pudendal nerve S2–S4).',
      'Apex points anteriorly toward the pubic symphysis; fundus posteriorly.',
    ],
  },
  {
    id: 'urethra',
    name: 'Urethra',
    region: 'bladder',
    kind: 'urethra',
    side: 'center',
    description:
      'The terminal conduit of the urinary tract, conveying urine from the bladder neck to the exterior. The male urethra is ~18–20 cm long and is divided into pre-prostatic, prostatic, membranous, and spongy (penile) segments — it also carries semen during ejaculation. The female urethra is ~4 cm long, runs anteriorly to the vaginal wall, and opens between the clitoris and vaginal introitus; its short length predisposes to ascending urinary tract infections.',
    neet: [
      'Male urethra ~18–20 cm; four parts: pre-prostatic, prostatic, membranous, spongy.',
      'Female urethra ~4 cm — shorter → higher UTI incidence.',
      'Membranous urethra is the narrowest and least distensible part (in males).',
      'External urethral sphincter is skeletal muscle (pudendal n., S2–S4) — voluntary control.',
      'Female urethra opens into the vestibule, anterior to the vaginal orifice.',
    ],
  },
];

export const ALL_URINARY: UrinaryData[] = ENTRIES;

const _map = new Map<string, UrinaryData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Generic kind-level fallback ─────────────────────────────────────
//
// Any clickable mesh whose slug isn't curated above still resolves to a
// usable info-panel entry. With only 8 leaves this catalogue is 100 %
// curated, but the fallback is wired anyway so future leaves (e.g. if a
// preprocessor splits the bladder into trigone / fundus) don't crash the
// UI when the user clicks them before metadata catches up.

type KindGeneric = Pick<UrinaryData, 'region' | 'description'>;

const KIND_GENERICS: Record<UrinaryKind, KindGeneric> = {
  kidney_parenchyma: {
    region: 'kidneys',
    description:
      'Renal parenchyma — the functional tissue of the kidney, composed of an outer cortex and inner medulla. Houses ~1 million nephrons per kidney that filter blood, reabsorb water and solutes, and produce urine.',
  },
  renal_pelvis: {
    region: 'kidneys',
    description:
      'A funnel-shaped collecting cavity within the renal sinus. Drains the major and minor calyces and delivers urine into the ureter via peristalsis.',
  },
  ureter: {
    region: 'ureters',
    description:
      'A 25–30 cm muscular tube transporting urine from the renal pelvis to the bladder by peristalsis. Three normal constrictions (PUJ, pelvic brim, VUJ) are common sites of stone impaction.',
  },
  bladder: {
    region: 'bladder',
    description:
      'A hollow muscular organ that stores urine. Composed of detrusor smooth muscle and lined by transitional epithelium (urothelium); the trigone is an embryologically distinct smooth triangle between the ureteric orifices and the internal urethral opening.',
  },
  urethra: {
    region: 'bladder',
    description:
      'The terminal urinary conduit conveying urine from the bladder to the exterior. Length and segmentation differ markedly by sex: ~18–20 cm with four parts in males, ~4 cm in females.',
  },
};

// ─── Slug → kind classifier (fallback path) ──────────────────────────

function classifyKindFromSlug(slug: string): UrinaryKind {
  if (/^urethra$/.test(slug)) return 'urethra';
  if (/bladder/.test(slug)) return 'bladder';
  if (/^ureter(_l|_r)?$/.test(slug)) return 'ureter';
  if (/renal_pelvis/.test(slug)) return 'renal_pelvis';
  if (/^kidney(_l|_r)?$/.test(slug)) return 'kidney_parenchyma';
  // Last-resort: anything else in the urinary GLBs is most likely a
  // kidney-related leaf (the largest source group).
  return 'kidney_parenchyma';
}

/**
 * Strict exact-match lookup. Returns undefined when no curated entry
 * exists. Use this when callers need to distinguish curated entries
 * from synthesized fallbacks.
 */
export function getUrinaryByIdStrict(id: string): UrinaryData | undefined {
  return _map.get(id);
}

/**
 * Lookup with a kind-level fallback. Always returns a value for any slug
 * a clickable mesh might carry, so info panels never have to handle
 * undefined.
 */
export function getUrinaryById(id: string): UrinaryData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  const generic = KIND_GENERICS[kind];
  const side: UrinaryData['side'] = /_l$/i.test(id)
    ? 'left'
    : /_r$/i.test(id)
      ? 'right'
      : 'center';
  return {
    id,
    name: prettifyUrinaryName(id),
    region: generic.region,
    kind,
    side,
    description: generic.description,
  };
}

/**
 * Prettify a raw mesh name OR a slug into a display label. Handles both
 * the Z-Anatomy raw form (e.g. "Kidney.l") and our slug form (e.g.
 * "kidney_l" or "renal_pelvis_r").
 */
export function prettifyUrinaryName(raw: string): string {
  return raw
    .replace(/\.(r|l)\s*$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** UI labels for region badges. */
export const URINARY_REGION_LABEL: Record<UrinaryRegion, string> = {
  kidneys: 'Kidneys',
  ureters: 'Ureters',
  bladder: 'Bladder & urethra',
};

/** UI labels for kind chips. */
export const URINARY_KIND_LABEL: Record<UrinaryKind, string> = {
  kidney_parenchyma: 'Renal parenchyma',
  renal_pelvis:      'Renal pelvis',
  ureter:            'Ureter',
  bladder:           'Bladder',
  urethra:           'Urethra',
};
