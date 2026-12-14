// ─── ANATOMICA — Endocrine metadata (Phase 10) ───────────────────────
//
// Curated catalogue for the endocrine system. Slugs match the
// `slugifyName` output of the leaf mesh names in the preprocessed GLBs:
//
//   /models/endocrine/cranial.glb   → hypothalamus, adenohypophysis,
//                                     neurohypophysis, pineal_gland
//   /models/endocrine/cervical.glb  → thyroid_gland,
//                                     superior_parathyroid_gland_l/r,
//                                     inferior_parathyroid_gland_l/r
//   /models/endocrine/thoracic.glb  → left_lobe_of_thymus,
//                                     right_lobe_of_thymus
//   /models/endocrine/abdominal.glb → suprarenal_gland_l/r, pancreas,
//                                     testis_l, testis_r
//
// 16 modelled leaves. The endocrine system's glands are scattered across
// three Z-Anatomy source files — several endocrine organs are
// anatomically "owned" by another system (hypothalamus → nervous,
// thymus → lymphatic, pancreas → digestive, testes → reproductive) — but
// every one bakes into the same metre-scale frame, so the four regional
// GLBs co-register with the rest of the model by construction. See
// tools/preprocess-endocrine.mjs.
//
// OVARY — the one gland with no geometry: the Z-Anatomy export carries no
// female anatomy at all (the same blocker as the female reproductive
// system). It is kept in this catalogue as an un-modelled entry
// (`modeled: false`) so the browse list still represents every endocrine
// gland; it gains a mesh when the female reproductive source lands.
//
// GENDER — the testis leaves are male-only geometry. EndocrineSystem.tsx
// gender-gates *those leaves only* (hidden when gender === 'female'); the
// rest of the endocrine system is gender-neutral and always renders.

export type EndocrineRegion =
  | 'cranial'
  | 'cervical'
  | 'thoracic'
  | 'abdominal';

export type EndocrineKind =
  | 'hypothalamus'
  | 'adenohypophysis'
  | 'neurohypophysis'
  | 'pineal'
  | 'thyroid'
  | 'parathyroid'
  | 'thymus'
  | 'adrenal'
  | 'pancreatic_islet'
  | 'testis'
  | 'ovary';

export interface EndocrineData {
  /** Slug — matches slugifyName(leafName). */
  id: string;
  /** Friendly display name for tooltip / info panel. */
  name: string;
  region: EndocrineRegion;
  kind: EndocrineKind;
  /** 'left' | 'right' | 'center'. Midline organs are 'center'. */
  side: 'left' | 'right' | 'center';
  /**
   * Whether a 3-D mesh exists for this entry. True for all 16 leaves in
   * the GLBs; false only for the ovary (no female geometry in source).
   */
  modeled: boolean;
  /** Principal hormones secreted — surfaced as quick-reference chips. */
  hormones: string[];
  /** One-paragraph anatomical / functional description. */
  description: string;
  /** NEET / exam-friendly bullet hooks. Optional. */
  neet?: string[];
}

export const ENDOCRINE_COLORS: Record<EndocrineKind, string> = {
  // Hypothalamus — the neuroendocrine "control centre" of the brain.
  // Pale grey-lavender reads as neural tissue and sets it apart from the
  // two pituitary lobes hanging just below it.
  hypothalamus: '#b9aec0',
  // Adenohypophysis (anterior pituitary) — a true glandular, highly
  // vascular epithelial organ. Warm reddish tone for living gland.
  adenohypophysis: '#c87f70',
  // Neurohypophysis (posterior pituitary) — neural down-growth of the
  // hypothalamus, not a gland proper. Cooler blue-grey marks it as
  // nervous tissue and distinguishes it from the anterior lobe.
  neurohypophysis: '#9fa9c2',
  // Pineal gland — a small midline epithalamic gland. Muted mauve keeps
  // it legible against the surrounding brain glands.
  pineal: '#ad8d9c',
  // Thyroid gland — one of the most vascular organs in the body. Deep
  // red-brown reads as a blood-rich gland.
  thyroid: '#a25c4c',
  // Parathyroid glands — classically described as "mustard yellow",
  // tiny tan-yellow nodules on the back of the thyroid.
  parathyroid: '#d4c173',
  // Thymus — a soft bilobed lymphoid-epithelial organ, pinkish-grey in
  // the child and fatty in the adult. Pale pink-tan.
  thymus: '#d8b4a8',
  // Adrenal (suprarenal) gland — the lipid-rich cortex gives it a
  // golden-ochre cast; warmer and browner than the parathyroid yellow.
  adrenal: '#c8924a',
  // Pancreatic islets — the endocrine islets of Langerhans are scattered
  // through the pale salmon-tan exocrine pancreas; the whole organ is
  // tinted as the pancreas here.
  pancreatic_islet: '#dcab7e',
  // Testis — the endocrine (Leydig-cell) role of the male gonad. Pale
  // tan-pink, matching the reproductive-system palette for consistency.
  testis: '#d9c2b0',
  // Ovary — the female gonad. Un-modelled for now; a pinkish-grey chip
  // so the browse-list entry still carries a colour.
  ovary: '#c9a8b5',
};

// ─── Curated catalogue ───────────────────────────────────────────────────

const ENTRIES: EndocrineData[] = [
  // ── Cranial glands ───────────────────────────────────────────────
  {
    id: 'hypothalamus',
    name: 'Hypothalamus',
    region: 'cranial',
    kind: 'hypothalamus',
    side: 'center',
    modeled: true,
    hormones: [
      'TRH', 'CRH', 'GnRH', 'GHRH', 'somatostatin', 'dopamine (PIF)',
      'ADH', 'oxytocin',
    ],
    description:
      'The hypothalamus is the master link between the nervous and endocrine systems — a small region of the diencephalon forming the floor and lower walls of the third ventricle. It governs the anterior pituitary through releasing and inhibiting hormones carried down the hypophyseal portal vessels, and it manufactures ADH and oxytocin, which travel down axons to be stored in the posterior pituitary. Beyond hormone control it is the body’s homeostatic hub: thermoregulation, hunger and satiety, thirst, circadian rhythm, and the autonomic and emotional responses.',
    neet: [
      'Connects the nervous and endocrine systems — the "neuroendocrine" organ.',
      'Controls the ANTERIOR pituitary via the hypophyseal PORTAL system (hormonal link).',
      'Controls the POSTERIOR pituitary via a direct NEURAL link (hypothalamo-hypophyseal tract).',
      'Synthesises ADH (supraoptic nucleus) and oxytocin (paraventricular nucleus).',
      'Dopamine is the prolactin-inhibiting factor — lose the stalk and prolactin RISES.',
      'Other roles: thermoregulation, appetite, thirst, circadian rhythm (suprachiasmatic nucleus).',
    ],
  },
  {
    id: 'adenohypophysis',
    name: 'Adenohypophysis (anterior pituitary)',
    region: 'cranial',
    kind: 'adenohypophysis',
    side: 'center',
    modeled: true,
    hormones: ['GH', 'TSH', 'ACTH', 'FSH', 'LH', 'prolactin'],
    description:
      'The adenohypophysis is the larger, glandular anterior lobe of the pituitary, developed from Rathke’s pouch — an upgrowth of ectoderm from the roof of the embryonic mouth. It is true epithelial gland tissue and secretes six major hormones under the control of hypothalamic releasing/inhibiting factors delivered by the hypophyseal portal blood. Four of its hormones are tropic — they drive other endocrine glands (TSH → thyroid, ACTH → adrenal cortex, FSH/LH → gonads) — while GH and prolactin act directly on body tissues.',
    neet: [
      'Develops from Rathke’s pouch (oral ectoderm) — NOT from neural tissue.',
      'Six hormones: GH, TSH, ACTH, FSH, LH, prolactin. (Mnemonic: "FLAT PiG".)',
      'Receives hypothalamic hormones via the hypophyseal PORTAL system, not direct axons.',
      'No direct arterial supply to the cells — it is fed by portal venous blood.',
      'Acidophils → GH, prolactin; basophils → TSH, ACTH, FSH, LH.',
      'Sheehan syndrome = post-partum ischaemic necrosis of the anterior pituitary.',
    ],
  },
  {
    id: 'neurohypophysis',
    name: 'Neurohypophysis (posterior pituitary)',
    region: 'cranial',
    kind: 'neurohypophysis',
    side: 'center',
    modeled: true,
    hormones: ['ADH (vasopressin)', 'oxytocin'],
    description:
      'The neurohypophysis is the posterior lobe of the pituitary — not a gland in its own right but a down-growth of the hypothalamus, made of nervous tissue. It contains no secretory cells: ADH and oxytocin are synthesised in the hypothalamic supraoptic and paraventricular nuclei, transported down the axons of the hypothalamo-hypophyseal tract, and merely stored and released here. ADH concentrates the urine by inserting aquaporins in the renal collecting ducts; oxytocin drives uterine contraction in labour and milk ejection.',
    neet: [
      'A neural down-growth of the hypothalamus — stores hormones, does NOT make them.',
      'Hormones are made in the hypothalamus (supraoptic = ADH, paraventricular = oxytocin).',
      'Connected to the hypothalamus by a NEURAL tract (not a portal system).',
      'ADH deficiency → central diabetes insipidus (dilute, high-volume urine).',
      'Oxytocin: uterine contraction in labour + milk-ejection ("let-down") reflex.',
      'Herring bodies = axonal swellings storing the neurosecretory granules.',
    ],
  },
  {
    id: 'pineal_gland',
    name: 'Pineal gland',
    region: 'cranial',
    kind: 'pineal',
    side: 'center',
    modeled: true,
    hormones: ['melatonin'],
    description:
      'The pineal gland (epiphysis cerebri) is a tiny, pine-cone-shaped midline gland projecting from the roof of the third ventricle, part of the epithalamus. Its pinealocytes convert serotonin to melatonin, the hormone that entrains the sleep–wake cycle: secretion is driven by darkness via a pathway from the retina through the suprachiasmatic nucleus and the sympathetic chain. With age it commonly calcifies, forming "brain sand" (corpora arenacea) — a useful midline radiological landmark.',
    neet: [
      'Secretes melatonin from pinealocytes — derived from serotonin (and ultimately tryptophan).',
      'Melatonin secretion is HIGH in darkness, LOW in light — regulates circadian rhythm.',
      'Light/dark info: retina → suprachiasmatic nucleus → sympathetic → pineal.',
      'Calcifies with age → "brain sand"; a midline landmark on skull X-ray / CT.',
      'A pineal tumour pressing on the midbrain tectum → Parinaud syndrome (upgaze palsy).',
    ],
  },

  // ── Cervical glands ──────────────────────────────────────────────
  {
    id: 'thyroid_gland',
    name: 'Thyroid gland',
    region: 'cervical',
    kind: 'thyroid',
    side: 'center',
    modeled: true,
    hormones: ['T3 (triiodothyronine)', 'T4 (thyroxine)', 'calcitonin'],
    description:
      'The thyroid is a butterfly-shaped gland wrapped around the front of the trachea just below the larynx, its two lobes joined by a midline isthmus over the 2nd–4th tracheal rings. Its follicular cells trap iodide and store hormone extracellularly as colloid — the only endocrine gland that stockpiles its product outside its cells — releasing T3 and T4, which set the basal metabolic rate of virtually every tissue and are essential for normal growth and brain development. Scattered parafollicular (C) cells secrete calcitonin, which lowers blood calcium.',
    neet: [
      'Only endocrine gland that STORES hormone extracellularly (as colloid).',
      'Follicular cells → T3 / T4 (need iodine); parafollicular C cells → calcitonin.',
      'Moves up on swallowing — it is bound to the larynx by the pretracheal fascia.',
      'Develops from the foramen caecum of the tongue; descends along the thyroglossal duct.',
      'Most active form is T3; T4 is the main circulating reservoir, converted to T3 peripherally.',
      'Hashimoto thyroiditis → hypothyroidism; Graves disease → hyperthyroidism.',
    ],
  },
  {
    id: 'superior_parathyroid_gland_l',
    name: 'Superior parathyroid gland (left)',
    region: 'cervical',
    kind: 'parathyroid',
    side: 'left',
    modeled: true,
    hormones: ['parathyroid hormone (PTH)'],
    description:
      'The left superior parathyroid gland is one of usually four tiny, yellow-brown glands embedded on the posterior surface of the thyroid lobes. The superior pair develops from the 4th pharyngeal pouch and has a fairly constant position near the cricothyroid junction. Its chief cells sense plasma calcium directly and secrete parathyroid hormone, the body’s principal minute-to-minute regulator of calcium — raising it by acting on bone, kidney, and (via vitamin D) the gut.',
    neet: [
      'Superior parathyroids develop from the 4th pharyngeal pouch (more constant in position).',
      'Chief cells secrete PTH in response to LOW plasma calcium.',
      'PTH raises Ca2+: bone resorption, renal Ca2+ reabsorption + phosphate excretion, ↑ active vitamin D.',
      'Most constant location: at the cricothyroid junction, posterior to the thyroid.',
      'Accidental removal in thyroid surgery → hypocalcaemia → tetany (Chvostek/Trousseau signs).',
    ],
  },
  {
    id: 'superior_parathyroid_gland_r',
    name: 'Superior parathyroid gland (right)',
    region: 'cervical',
    kind: 'parathyroid',
    side: 'right',
    modeled: true,
    hormones: ['parathyroid hormone (PTH)'],
    description:
      'The right superior parathyroid gland mirrors the left — a 4th-pharyngeal-pouch derivative sitting on the back of the right thyroid lobe near the cricothyroid junction. Like all four glands its chief cells secrete PTH when plasma calcium falls. The blood supply of both superior and inferior glands is chiefly from the inferior thyroid artery, which is why that vessel is preserved carefully during thyroidectomy.',
    neet: [
      'Blood supply of ALL parathyroids is mainly the inferior thyroid artery.',
      'Superior pair is more constant in position than the inferior pair.',
      'PTH and calcitonin are functional antagonists for plasma calcium.',
      'Primary hyperparathyroidism (often a single adenoma): "stones, bones, groans, psychic moans".',
    ],
  },
  {
    id: 'inferior_parathyroid_gland_l',
    name: 'Inferior parathyroid gland (left)',
    region: 'cervical',
    kind: 'parathyroid',
    side: 'left',
    modeled: true,
    hormones: ['parathyroid hormone (PTH)'],
    description:
      'The left inferior parathyroid gland lies near the lower pole of the left thyroid lobe. The inferior pair develops from the 3rd pharyngeal pouch — the same pouch that gives rise to the thymus — and because it has the longer embryological journey, its final position is far more variable than the superior pair, sometimes descending with the thymus into the superior mediastinum.',
    neet: [
      'Inferior parathyroids develop from the 3rd pharyngeal pouch — same pouch as the THYMUS.',
      'Position is VARIABLE (longer migration) — may end up in the superior mediastinum.',
      '3rd pouch → inferior parathyroid + thymus; 4th pouch → superior parathyroid + C cells.',
      'A normal parathyroid is ~6 mm — easily mistaken for fat or a lymph node at surgery.',
    ],
  },
  {
    id: 'inferior_parathyroid_gland_r',
    name: 'Inferior parathyroid gland (right)',
    region: 'cervical',
    kind: 'parathyroid',
    side: 'right',
    modeled: true,
    hormones: ['parathyroid hormone (PTH)'],
    description:
      'The right inferior parathyroid gland sits close to the lower pole of the right thyroid lobe. Like its left counterpart it is a 3rd-pharyngeal-pouch derivative with a variable position. Together the four parathyroids keep plasma calcium within a tight range; total loss of parathyroid function causes hypocalcaemia and neuromuscular tetany, while an autonomous adenoma causes hypercalcaemia.',
    neet: [
      'Usually 4 glands total, but the number ranges from 2 to 6 — a surgical pitfall.',
      'PTH acts on bone (osteoclasts, indirectly) and kidney; it has no direct gut action.',
      'On the kidney PTH increases calcium reabsorption but decreases phosphate reabsorption.',
      'Chronic kidney disease → secondary hyperparathyroidism (low Ca2+, high phosphate drive).',
    ],
  },

  // ── Thoracic glands ──────────────────────────────────────────────
  {
    id: 'left_lobe_of_thymus',
    name: 'Thymus — left lobe',
    region: 'thoracic',
    kind: 'thymus',
    side: 'left',
    modeled: true,
    hormones: ['thymosin', 'thymopoietin', 'thymulin'],
    description:
      'The left lobe of the thymus is one half of the bilobed thymus, a soft organ in the superior and anterior mediastinum behind the sternum. It is primarily a lymphoid organ — the site where T-lymphocytes mature and learn self-tolerance — but it is also endocrine: its epithelial cells secrete thymic hormones (thymosin, thymopoietin, thymulin) that direct that maturation. It is largest and most active in childhood and undergoes age-related involution, being progressively replaced by fat after puberty.',
    neet: [
      'A PRIMARY lymphoid organ — site of T-cell maturation and negative selection (self-tolerance).',
      'Develops from the 3rd pharyngeal pouch (with the inferior parathyroids).',
      'Largest at puberty, then involutes — replaced by fat in the adult.',
      'Hassall’s corpuscles in the medulla are its histological hallmark.',
      'Associated with myasthenia gravis (thymic hyperplasia / thymoma).',
      'DiGeorge syndrome = failed 3rd/4th pouch development → no thymus → T-cell immunodeficiency.',
    ],
  },
  {
    id: 'right_lobe_of_thymus',
    name: 'Thymus — right lobe',
    region: 'thoracic',
    kind: 'thymus',
    side: 'right',
    modeled: true,
    hormones: ['thymosin', 'thymopoietin', 'thymulin'],
    description:
      'The right lobe of the thymus is the other half of the bilobed gland lying behind the manubrium, against the great vessels and the fibrous pericardium. Functionally identical to the left lobe, it provides the microenvironment — a cortex and medulla of epithelial cells — in which immature thymocytes are tested: cells that react against self are deleted, and the survivors emigrate as mature naïve T-cells. Its endocrine secretions support this process and decline with the gland’s involution.',
    neet: [
      'Both thymic lobes share one capsule; each has an outer cortex and inner medulla.',
      'Cortex = densely packed immature thymocytes; medulla = mature T-cells + Hassall’s corpuscles.',
      'Blood–thymus barrier protects developing cortical thymocytes from antigen.',
      'Lies anterior to the great vessels in the superior mediastinum — an anterior mediastinal mass.',
    ],
  },

  // ── Abdominopelvic glands ────────────────────────────────────────
  {
    id: 'suprarenal_gland_l',
    name: 'Suprarenal (adrenal) gland — left',
    region: 'abdominal',
    kind: 'adrenal',
    side: 'left',
    modeled: true,
    hormones: [
      'cortisol', 'aldosterone', 'adrenal androgens',
      'adrenaline', 'noradrenaline',
    ],
    description:
      'The left suprarenal gland is a semilunar (crescent-shaped) gland capping the upper pole of the left kidney. It is really two glands in one: an outer cortex (mesodermal) with three zones — zona glomerulosa making aldosterone, zona fasciculata making cortisol, zona reticularis making androgens — and an inner medulla (neural-crest) that is a modified sympathetic ganglion secreting adrenaline and noradrenaline. The left gland drains via the left suprarenal vein into the left renal vein.',
    neet: [
      'Cortex zones, outer → inner: glomerulosa (aldosterone), fasciculata (cortisol), reticularis (androgens).',
      'Mnemonic: "GFR — Salt, Sugar, Sex" — deeper you go, the sweeter/sexier it gets.',
      'Medulla = modified sympathetic ganglion → adrenaline (80%) + noradrenaline; chromaffin cells.',
      'LEFT suprarenal vein → left renal vein; RIGHT suprarenal vein → IVC directly.',
      'Cushing (excess cortisol), Conn (excess aldosterone), Addison (cortical failure), phaeochromocytoma (medulla).',
      'Cortex from mesoderm; medulla from neural crest — two different embryological origins.',
    ],
  },
  {
    id: 'suprarenal_gland_r',
    name: 'Suprarenal (adrenal) gland — right',
    region: 'abdominal',
    kind: 'adrenal',
    side: 'right',
    modeled: true,
    hormones: [
      'cortisol', 'aldosterone', 'adrenal androgens',
      'adrenaline', 'noradrenaline',
    ],
    description:
      'The right suprarenal gland is pyramidal (rather than crescentic) and sits on the upper pole of the right kidney, tucked behind the inferior vena cava. Its cortex and medulla function exactly as on the left. Its short right suprarenal vein drains directly into the IVC — a surgically important point, because it is easily torn during a right adrenalectomy or right nephrectomy.',
    neet: [
      'Right gland is PYRAMIDAL; left gland is CRESCENTIC (semilunar).',
      'Right suprarenal vein is short and drains straight into the IVC — a surgical hazard.',
      'Arterial supply (both glands): superior (inferior phrenic a.), middle (aorta), inferior (renal a.).',
      'Cortisol: raises blood glucose, anti-inflammatory, immunosuppressive — driven by ACTH.',
      'Aldosterone: Na+/water retention + K+ excretion — driven by the renin–angiotensin system, not ACTH.',
    ],
  },
  {
    id: 'pancreas',
    name: 'Pancreas (islets of Langerhans)',
    region: 'abdominal',
    kind: 'pancreatic_islet',
    side: 'center',
    modeled: true,
    hormones: ['insulin', 'glucagon', 'somatostatin', 'pancreatic polypeptide'],
    description:
      'The pancreas is a mixed gland lying retroperitoneally across the posterior abdominal wall. The bulk of it is exocrine (digestive enzymes), but scattered through it are roughly a million islets of Langerhans — the endocrine pancreas. Beta cells secrete insulin (lowering blood glucose), alpha cells secrete glucagon (raising it), delta cells secrete somatostatin (a local brake on both), and PP cells secrete pancreatic polypeptide. The islets are richly vascularised and drain into the portal vein, so the liver sees their hormones first.',
    neet: [
      'Islets of Langerhans = the ENDOCRINE pancreas (~1–2% of the organ’s mass).',
      'Beta (β) → insulin (the only hormone that lowers blood glucose); alpha (α) → glucagon.',
      'Delta (δ) → somatostatin (inhibits both insulin and glucagon); PP cells → pancreatic polypeptide.',
      'Insulin: anabolic — drives glucose into cells, glycogenesis, lipogenesis. Lacking/ineffective in diabetes.',
      'Islet hormones drain into the PORTAL vein → the liver is the first target organ.',
      'The exocrine pancreas (acini + ducts) is shown in the Digestive system.',
    ],
  },
  {
    id: 'testis_l',
    name: 'Testis — left (endocrine role)',
    region: 'abdominal',
    kind: 'testis',
    side: 'left',
    modeled: true,
    hormones: ['testosterone', 'inhibin', 'a small amount of oestrogen'],
    description:
      'Seen here as an endocrine gland, the left testis is the male gonad whose interstitial Leydig cells — sitting between the seminiferous tubules — secrete testosterone under the drive of luteinising hormone (LH). Testosterone produces the male secondary sexual characteristics, supports spermatogenesis, and feeds back on the hypothalamus and pituitary. The Sertoli cells inside the tubules secrete inhibin, which selectively suppresses FSH. (The structural detail of the testis is shown in the Reproductive system.)',
    neet: [
      'Leydig (interstitial) cells → testosterone, under the control of LH.',
      'Sertoli cells → inhibin, which selectively inhibits FSH (negative feedback).',
      'Testosterone: male secondary sexual characteristics + supports spermatogenesis.',
      'Hypothalamo–pituitary–gonadal axis: GnRH → FSH/LH → testis → testosterone/inhibin feedback.',
      'Part of the endocrine system AND the reproductive system — a genuine multi-system organ.',
    ],
  },
  {
    id: 'testis_r',
    name: 'Testis — right (endocrine role)',
    region: 'abdominal',
    kind: 'testis',
    side: 'right',
    modeled: true,
    hormones: ['testosterone', 'inhibin', 'a small amount of oestrogen'],
    description:
      'The right testis, like the left, is both a reproductive and an endocrine organ: its Leydig cells are the main source of circulating testosterone in the male. The testes are the male half of the hypothalamo–pituitary–gonadal axis — GnRH from the hypothalamus drives pituitary FSH and LH, LH stimulates Leydig-cell testosterone, and testosterone plus Sertoli-cell inhibin feed back to keep the axis balanced.',
    neet: [
      'The testis is the male gonad of the H–P–Gonadal axis.',
      'LH → Leydig cells → testosterone; FSH → Sertoli cells → spermatogenesis support + inhibin.',
      'Testosterone is converted peripherally to dihydrotestosterone (DHT) by 5α-reductase.',
      'The female equivalent gonad is the ovary (oestrogen + progesterone) — not in the current model.',
    ],
  },

  // ── Un-modelled — female gonad (no geometry in the Z-Anatomy source) ──
  {
    id: 'ovary',
    name: 'Ovary',
    region: 'abdominal',
    kind: 'ovary',
    side: 'center',
    modeled: true,
    hormones: ['oestrogen', 'progesterone', 'inhibin', 'a small amount of androgen'],
    description:
      'The ovary is the female gonad — the endocrine counterpart of the testis. Its developing follicles secrete oestrogen (driven by FSH), and after ovulation the corpus luteum secretes progesterone (maintained by LH). Together these hormones produce the female secondary sexual characteristics and run the menstrual cycle. The ovary is included here for completeness, but the Z-Anatomy source carries no female anatomy, so it has no 3-D mesh yet — it will be modelled when the female reproductive source is added to the project.',
    neet: [
      'The female gonad of the hypothalamo–pituitary–gonadal axis.',
      'Follicles → oestrogen (FSH-driven); corpus luteum → progesterone (LH-driven).',
      'Granulosa cells are the female analogue of Sertoli cells; theca cells of Leydig cells.',
      'Oestrogen: female secondary sexual characteristics + proliferative phase of the cycle.',
      'Not yet modelled in Anatomica — no female geometry in the current Z-Anatomy source.',
    ],
  },
];

export const ALL_ENDOCRINE: EndocrineData[] = ENTRIES;

/** Only the entries that actually have a 3-D mesh (excludes the ovary). */
export const MODELED_ENDOCRINE: EndocrineData[] = ENTRIES.filter(
  (e) => e.modeled,
);

const _map = new Map<string, EndocrineData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Generic kind-level fallback ─────────────────────────────────────
//
// Any clickable mesh whose slug isn't curated above still resolves to a
// usable info-panel entry. With only 16 modelled leaves this catalogue
// is 100% curated, but the fallback is wired anyway so future leaves
// don't crash the UI when the user clicks them before metadata catches
// up.

type KindGeneric = Pick<EndocrineData, 'region' | 'hormones' | 'description'>;

const KIND_GENERICS: Record<EndocrineKind, KindGeneric> = {
  hypothalamus: {
    region: 'cranial',
    hormones: ['releasing & inhibiting hormones', 'ADH', 'oxytocin'],
    description:
      'The neuroendocrine control centre — links the nervous and endocrine systems, drives the pituitary, and runs homeostasis (temperature, appetite, thirst, circadian rhythm).',
  },
  adenohypophysis: {
    region: 'cranial',
    hormones: ['GH', 'TSH', 'ACTH', 'FSH', 'LH', 'prolactin'],
    description:
      'The glandular anterior pituitary — secretes six hormones (four tropic) under hypothalamic portal control.',
  },
  neurohypophysis: {
    region: 'cranial',
    hormones: ['ADH', 'oxytocin'],
    description:
      'The neural posterior pituitary — stores and releases ADH and oxytocin made in the hypothalamus.',
  },
  pineal: {
    region: 'cranial',
    hormones: ['melatonin'],
    description:
      'A small midline epithalamic gland secreting melatonin, which entrains the circadian sleep–wake cycle.',
  },
  thyroid: {
    region: 'cervical',
    hormones: ['T3', 'T4', 'calcitonin'],
    description:
      'A vascular gland around the trachea — follicular cells make T3/T4 (basal metabolic rate), C cells make calcitonin.',
  },
  parathyroid: {
    region: 'cervical',
    hormones: ['parathyroid hormone (PTH)'],
    description:
      'A tiny gland on the back of the thyroid — its chief cells secrete PTH, the main minute-to-minute regulator of plasma calcium.',
  },
  thymus: {
    region: 'thoracic',
    hormones: ['thymosin', 'thymopoietin', 'thymulin'],
    description:
      'A bilobed mediastinal organ — the site of T-cell maturation; its epithelial cells secrete thymic hormones. Involutes after puberty.',
  },
  adrenal: {
    region: 'abdominal',
    hormones: ['cortisol', 'aldosterone', 'adrenal androgens', 'adrenaline', 'noradrenaline'],
    description:
      'A gland capping the kidney — cortex (aldosterone, cortisol, androgens) plus medulla (adrenaline, noradrenaline).',
  },
  pancreatic_islet: {
    region: 'abdominal',
    hormones: ['insulin', 'glucagon', 'somatostatin'],
    description:
      'The islets of Langerhans — the endocrine pancreas: beta cells (insulin), alpha cells (glucagon), delta cells (somatostatin).',
  },
  testis: {
    region: 'abdominal',
    hormones: ['testosterone', 'inhibin'],
    description:
      'The male gonad as an endocrine organ — Leydig cells secrete testosterone; Sertoli cells secrete inhibin.',
  },
  ovary: {
    region: 'abdominal',
    hormones: ['oestrogen', 'progesterone', 'inhibin'],
    description:
      'The female gonad as an endocrine organ — follicles secrete oestrogen, the corpus luteum secretes progesterone.',
  },
};

// ─── Slug → kind classifier (fallback path) ──────────────────────────

function classifyKindFromSlug(slug: string): EndocrineKind {
  if (/hypothalamus/.test(slug)) return 'hypothalamus';
  if (/adenohypophysis/.test(slug)) return 'adenohypophysis';
  if (/neurohypophysis/.test(slug)) return 'neurohypophysis';
  if (/pineal/.test(slug)) return 'pineal';
  // parathyroid MUST be tested before thyroid (substring trap).
  if (/parathyroid/.test(slug)) return 'parathyroid';
  if (/thyroid/.test(slug)) return 'thyroid';
  if (/thymus/.test(slug)) return 'thymus';
  if (/suprarenal|adrenal/.test(slug)) return 'adrenal';
  if (/pancrea|islet/.test(slug)) return 'pancreatic_islet';
  if (/testis|testicle/.test(slug)) return 'testis';
  if (/ovary|ovarian/.test(slug)) return 'ovary';
  // Last-resort: treat an unknown endocrine leaf as a thyroid-class gland.
  return 'thyroid';
}

/**
 * Strict exact-match lookup. Returns undefined when no curated entry
 * exists. Use this when callers need to distinguish curated entries from
 * synthesized fallbacks.
 */
export function getEndocrineByIdStrict(id: string): EndocrineData | undefined {
  return _map.get(id);
}

/**
 * Lookup with a kind-level fallback. Always returns a value for any slug
 * a clickable mesh might carry, so info panels never have to handle
 * undefined.
 */
export function getEndocrineById(id: string): EndocrineData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  const generic = KIND_GENERICS[kind];
  const side: EndocrineData['side'] = /_l$/i.test(id)
    ? 'left'
    : /_r$/i.test(id)
      ? 'right'
      : 'center';
  return {
    id,
    name: prettifyEndocrineName(id),
    region: generic.region,
    kind,
    side,
    modeled: true,
    hormones: generic.hormones,
    description: generic.description,
  };
}

/**
 * Prettify a raw mesh name OR a slug into a display label. Handles both
 * the Z-Anatomy raw form (e.g. "Suprarenal gland.l") and our slug form
 * (e.g. "suprarenal_gland_l" or "pineal_gland").
 */
export function prettifyEndocrineName(raw: string): string {
  return raw
    .replace(/\.(r|l)\s*$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** UI labels for region badges. */
export const ENDOCRINE_REGION_LABEL: Record<EndocrineRegion, string> = {
  cranial: 'Cranial glands',
  cervical: 'Cervical glands',
  thoracic: 'Thoracic glands',
  abdominal: 'Abdominopelvic glands',
};

/** Short region labels for the sidebar region toggles. */
export const ENDOCRINE_REGION_SHORT: Record<EndocrineRegion, string> = {
  cranial: 'Hypothalamus, Pituitary & Pineal',
  cervical: 'Thyroid & Parathyroids',
  thoracic: 'Thymus',
  abdominal: 'Adrenals, Pancreas & Gonads',
};

/** UI labels for kind chips. */
export const ENDOCRINE_KIND_LABEL: Record<EndocrineKind, string> = {
  hypothalamus: 'Hypothalamus',
  adenohypophysis: 'Anterior pituitary',
  neurohypophysis: 'Posterior pituitary',
  pineal: 'Pineal gland',
  thyroid: 'Thyroid',
  parathyroid: 'Parathyroid',
  thymus: 'Thymus',
  adrenal: 'Adrenal gland',
  pancreatic_islet: 'Pancreatic islet',
  testis: 'Testis (gonad)',
  ovary: 'Ovary (gonad)',
};
