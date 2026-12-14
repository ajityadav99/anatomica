// ─── ANATOMICA — Reproductive metadata (Phase 9) ─────────────────────
//
// Curated catalogue for the 14 anatomical leaves in the (male)
// reproductive system. Slugs match the `slugifyName` output of the leaf
// mesh names in the preprocessed GLBs:
//
//   /models/reproductive/gonads.glb   → testis_l, testis_r,
//                                       epididymis_l, epididymis_r
//   /models/reproductive/ducts.glb    → ductus_deferens_l, ductus_deferens_r,
//                                       seminal_gland_l, seminal_gland_r,
//                                       prostate,
//                                       ejaculatory_duct_l, ejaculatory_duct_r
//   /models/reproductive/external.glb → glans_penis,
//                                       corpus_cavernosum_of_penis,
//                                       corpus_spongiosum_of_penis
//
// IMPORTANT — male only: the Z-Anatomy VisceralSystem100 conversion this
// project uses contains ONLY the male genital system; there is no female
// genital subtree in the source file. ReproductiveSystem.tsx therefore
// renders nothing when the gender toggle is set to female, and the
// `female_repro` child stays unbuilt. Female anatomy will need a separate
// Z-Anatomy source (see PROJECT_SUMMARY follow-ups).
//
// Nine `ReproductiveKind` categories give each leaf an anatomically
// meaningful material tint. Region keys (gonads / ducts / external) match
// the preprocessor's GLB partition and the `visibleReproductiveRegions`
// store slice.

/**
 * Reproductive regions cover BOTH the male and female anatomies. The
 * first three are the existing male regional partition; the latter three
 * are the female partition surfaced by FemaleReproductiveSystem.tsx
 * (procedural geometry — see that file for why). The sidebar shows the
 * three male or three female labels depending on the current gender.
 */
export type ReproductiveRegion =
  // Male
  | 'gonads'
  | 'ducts'
  | 'external'
  // Female (added Phase 14)
  | 'uterine'         // uterus + cervix
  | 'tubes_ovaries'   // fallopian tubes, fimbriae, ovaries, ovarian ligaments
  | 'vaginal';        // vagina

export type ReproductiveKind =
  // Male kinds
  | 'testis'
  | 'epididymis'
  | 'ductus_deferens'
  | 'seminal_gland'
  | 'prostate'
  | 'ejaculatory_duct'
  | 'corpus_cavernosum'
  | 'corpus_spongiosum'
  | 'glans'
  // Female kinds (added Phase 14)
  | 'uterus'
  | 'cervix'
  | 'fallopian_tube'
  | 'fimbriae'
  | 'ovary'
  | 'ovarian_ligament'
  | 'vagina'
  // Female kinds added in Phase 14b (Maastricht GLB swap)
  | 'clitoris'
  | 'bartholin'
  | 'vestibular_bulb';

export interface ReproductiveData {
  /** Slug — matches slugifyName(leafName). */
  id: string;
  /** Friendly display name for tooltip / info panel. */
  name: string;
  /** Latin / clinical alternative. Optional (added Phase 14 for female entries). */
  latin?: string;
  region: ReproductiveRegion;
  kind: ReproductiveKind;
  /** 'left' | 'right' | 'center'. Midline organs are 'center'. */
  side: 'left' | 'right' | 'center';
  /** One-paragraph anatomical / functional description. */
  description: string;
  /** NEET / exam-friendly bullet hooks. Optional. */
  neet?: string[];
}

export const REPRODUCTIVE_COLORS: Record<ReproductiveKind, string> = {
  // Testis — the sperm-producing gonad sits in the scrotum behind the
  // tunica albuginea, a pale glistening fibrous capsule. Pale tan-pink
  // reads as living glandular tissue without competing with the redder
  // erectile bodies.
  testis: '#d9c2b0',
  // Epididymis — the comma-shaped duct capping the testis. A touch
  // darker and warmer than the testis so the head/body/tail reads as a
  // distinct structure draped over the gonad.
  epididymis: '#c9a98f',
  // Ductus (vas) deferens — a thick-walled muscular tube. Coloured as
  // living muscular tissue, the same family as the urinary ureter so
  // the two muscular conduits read consistently across systems.
  ductus_deferens: '#c98a7a',
  // Seminal gland (seminal vesicle) — a lobulated, coiled secretory
  // gland. Yellowish tint suggests its fructose-rich alkaline secretion
  // and sets it apart from the pinker muscular ducts beside it.
  seminal_gland: '#d6b86a',
  // Prostate — a firm fibromuscular-glandular organ encircling the
  // urethra. Pale grey-pink reads as the dense stroma of a firm gland.
  prostate: '#b89a9a',
  // Ejaculatory duct — short paired duct piercing the prostate. A muted
  // muscular tone, between the ductus deferens and the prostate it runs
  // through, so the join is legible.
  ejaculatory_duct: '#bb7d6d',
  // Corpus cavernosum — the paired dorsal erectile body. Deep vascular
  // red: this is a blood-filled sinusoidal sponge.
  corpus_cavernosum: '#b5605c',
  // Corpus spongiosum — the ventral erectile body that surrounds the
  // urethra. Slightly lighter than the cavernosa so the two erectile
  // tissues are distinguishable.
  corpus_spongiosum: '#c47b72',
  // Glans penis — the distal expansion of the corpus spongiosum.
  // Pinkish, mucosa-toned.
  glans: '#cf8f86',

  // ── Female (added Phase 14) ─────────────────────────────────────
  // Uterus — muscular pear-shaped organ. Vascular pink-red of myometrium.
  uterus:           '#c66e6e',
  // Cervix — fibromuscular neck. Slightly paler than the body of uterus.
  cervix:           '#b85c5c',
  // Fallopian tube (Tuba uterina / Salpinx) — thin muscular tube. Pale
  // pink-tan to read as the same tissue family as the ductus deferens.
  fallopian_tube:   '#d8a89a',
  // Fimbriae — finger-like fringes at the infundibulum. A little brighter
  // than the tube so the trumpet end pops out visually.
  fimbriae:         '#e8b8a4',
  // Ovary — almond-shaped paired gonad. Pale pink-cream, glistening.
  ovary:            '#e5c9aa',
  // Ovarian ligament — short fibromuscular cord from ovary to uterine
  // body. Pale fibrous tone, between tube and uterus visually.
  ovarian_ligament: '#caa48f',
  // Vagina — fibromuscular tube. Mucosal pink.
  vagina:           '#c98a92',

  // Clitoris (cavernous body) — erectile tissue analogue of penile
  // cavernosum. Deep vascular red, sister to corpus_cavernosum.
  clitoris:         '#b3605d',
  // Bartholin's gland — small mucus-secreting gland flanking vaginal
  // introitus. Pale buff to read as glandular tissue.
  bartholin:        '#d4b288',
  // Vestibular bulb — paired erectile body flanking the vaginal
  // opening, embryologic homolog of the corpus spongiosum penis.
  vestibular_bulb:  '#c47b78',
};

// ─── Curated catalogue ───────────────────────────────────────────────────

const ENTRIES: ReproductiveData[] = [
  // ── Gonads ───────────────────────────────────────────────────────
  {
    id: 'testis_l',
    name: 'Testis (left)',
    region: 'gonads',
    kind: 'testis',
    side: 'left',
    description:
      'The left testis is the male gonad — an oval organ suspended in the scrotum by the spermatic cord, typically hanging slightly lower than the right. It performs two roles: spermatogenesis within the seminiferous tubules, and androgen (testosterone) production by the interstitial Leydig cells between them. Each testis is wrapped in the tough fibrous tunica albuginea, which sends septa inward to divide it into ~250 lobules. The scrotal position keeps it ~2–3 °C below core temperature — a requirement for normal sperm production.',
    neet: [
      'Two functions: spermatogenesis (seminiferous tubules) + testosterone (Leydig cells).',
      'Sertoli cells line the tubules — support sperm, form the blood–testis barrier, secrete inhibin.',
      'Develops in the abdomen; descends through the inguinal canal before birth.',
      'Lymphatic drainage is to the para-aortic (lumbar) nodes — NOT the inguinal nodes.',
      'Arterial supply: testicular artery, a direct branch of the abdominal aorta at L2.',
    ],
  },
  {
    id: 'testis_r',
    name: 'Testis (right)',
    region: 'gonads',
    kind: 'testis',
    side: 'right',
    description:
      'The right testis is functionally identical to the left — a sperm- and testosterone-producing gonad enclosed by the tunica albuginea and suspended in the scrotum by the spermatic cord. The right testicular vein drains directly into the inferior vena cava, whereas the left drains into the left renal vein; this venous asymmetry is why a left-sided varicocele is far more common than a right-sided one.',
    neet: [
      'Right testicular vein → IVC directly; left testicular vein → left renal vein.',
      'Varicocele is far commoner on the LEFT (longer vein, right-angled drainage, "nutcracker" effect).',
      'A new right-sided varicocele in an older man warrants a search for a retroperitoneal mass.',
      'Coverings of the testis, superficial → deep: skin, dartos, external spermatic fascia, cremasteric fascia, internal spermatic fascia, tunica vaginalis, tunica albuginea.',
    ],
  },
  {
    id: 'epididymis_l',
    name: 'Epididymis (left)',
    region: 'gonads',
    kind: 'epididymis',
    side: 'left',
    description:
      'The left epididymis is a comma-shaped, tightly coiled single duct draped along the posterior border of the testis, divided into a head, body and tail. Sperm leaving the testis are non-motile; during their passage through the epididymis (~2 weeks) they acquire progressive motility and the ability to fertilise, and are stored — chiefly in the tail — until ejaculation. Uncoiled, the epididymal duct measures around 6 metres.',
    neet: [
      'Three parts: head (caput), body (corpus), tail (cauda).',
      'Functions: sperm maturation, storage (mainly the tail), and concentration.',
      'Sperm gain motility HERE, not in the testis.',
      'The tail is continuous with the ductus deferens.',
      'Common site of infective epididymitis (often Chlamydia / E. coli ascending infection).',
    ],
  },
  {
    id: 'epididymis_r',
    name: 'Epididymis (right)',
    region: 'gonads',
    kind: 'epididymis',
    side: 'right',
    description:
      'The right epididymis is the coiled maturation-and-storage duct capping the posterior aspect of the right testis. Like its counterpart it has a head receiving the efferent ductules from the testis, a body, and a tail that becomes the ductus deferens. Its smooth muscle increases distally so that, at ejaculation, peristaltic contraction expels stored sperm into the vas deferens.',
    neet: [
      'Receives sperm from the testis via 15–20 efferent ductules into its head.',
      'Stereocilia (not true cilia) on its pseudostratified epithelium aid absorption + secretion.',
      'Continuous distally with the ductus deferens at the tail.',
      'Acute scrotal pain: epididymitis (gradual onset, relieved by elevation — Prehn sign) vs. torsion (sudden, surgical emergency).',
    ],
  },

  // ── Ducts & glands ───────────────────────────────────────────────
  {
    id: 'ductus_deferens_l',
    name: 'Ductus deferens (left)',
    region: 'ducts',
    kind: 'ductus_deferens',
    side: 'left',
    description:
      'The left ductus deferens (vas deferens) is a ~45 cm thick-walled muscular tube that carries sperm from the tail of the epididymis to the ejaculatory duct. It ascends in the spermatic cord, passes through the inguinal canal, crosses the pelvic brim, hooks over the ureter ("water under the bridge" — here the duct is the bridge), and dilates into an ampulla behind the bladder before joining the seminal gland duct. Its three muscle layers produce the powerful peristalsis that propels sperm during emission.',
    neet: [
      'Carries sperm from epididymis (tail) → ejaculatory duct.',
      'Thick three-layered smooth muscle wall → palpably firm ("whipcord") in the cord.',
      'Crosses ANTERIOR to the ureter near the bladder ("vas over ureter").',
      'Vasectomy = ligation/division of the ductus deferens — the standard male sterilisation.',
      'The dilated terminal part is the ampulla of the ductus deferens.',
    ],
  },
  {
    id: 'ductus_deferens_r',
    name: 'Ductus deferens (right)',
    region: 'ducts',
    kind: 'ductus_deferens',
    side: 'right',
    description:
      'The right ductus deferens follows the same course as the left — through the spermatic cord and inguinal canal, across the pelvic brim, over the ureter, and into a posterior-bladder ampulla that unites with the duct of the seminal gland to form the ejaculatory duct. It is the structure deliberately interrupted in a vasectomy and is one of the firmest, most easily palpated components of the spermatic cord.',
    neet: [
      'Part of the spermatic cord, along with the testicular artery and pampiniform plexus.',
      'Arterial supply: artery to the ductus deferens (a branch of the superior vesical artery).',
      'Joins the seminal gland duct → ejaculatory duct.',
      'Congenital bilateral absence of the vas deferens is strongly associated with cystic fibrosis (CFTR mutations).',
    ],
  },
  {
    id: 'seminal_gland_l',
    name: 'Seminal gland (left)',
    region: 'ducts',
    kind: 'seminal_gland',
    side: 'left',
    description:
      'The left seminal gland (seminal vesicle) is a coiled, lobulated secretory pouch lying between the bladder and the rectum, above the prostate. It is NOT a sperm-storage organ — it contributes roughly 70 % of the seminal fluid volume: an alkaline, fructose-rich secretion that nourishes sperm, plus prostaglandins and clotting proteins. Its duct joins the ampulla of the ductus deferens to form the ejaculatory duct.',
    neet: [
      'Contributes ~60–70 % of semen volume.',
      'Secretion is alkaline + fructose-rich (fructose = the energy source for sperm motility).',
      'Does NOT store sperm (a classic exam trap — storage is in the epididymal tail).',
      'Also secretes prostaglandins and semenogelin (the seminal clotting protein).',
      'Duct + ampulla of ductus deferens → ejaculatory duct.',
    ],
  },
  {
    id: 'seminal_gland_r',
    name: 'Seminal gland (right)',
    region: 'ducts',
    kind: 'seminal_gland',
    side: 'right',
    description:
      'The right seminal gland is the mirror-image lobulated accessory gland sitting on the posterior surface of the bladder, lateral to the ampulla of the ductus deferens. Like the left it secretes the bulk of the seminal plasma — alkaline fluid that buffers the acidic vagina, fructose for sperm energy, and prostaglandins. It is palpable on digital rectal examination only when enlarged.',
    neet: [
      'Lies on the posterior bladder wall, superior to the prostate base.',
      'Alkaline secretion neutralises the acidity of the male urethra and the vagina.',
      'Lateral to the ampulla of the ductus deferens on each side.',
      'Empties into the prostatic urethra via the ejaculatory duct (NOT directly).',
    ],
  },
  {
    id: 'prostate',
    name: 'Prostate',
    region: 'ducts',
    kind: 'prostate',
    side: 'center',
    description:
      'The prostate is a single, walnut-sized fibromuscular gland that encircles the first part of the urethra immediately below the bladder neck. It contributes a thin, milky, slightly acidic secretion (~20–30 % of semen) rich in citrate, zinc, acid phosphatase and prostate-specific antigen (PSA), which liquefies the semen coagulum. It has four lobes / zones; the peripheral zone is the commonest site of carcinoma, while the transitional (periurethral) zone is where benign prostatic hyperplasia arises and compresses the urethra.',
    neet: [
      'Encircles the prostatic urethra just below the bladder neck.',
      'BPH → transitional (periurethral) zone → bladder outflow obstruction.',
      'Prostate cancer → peripheral zone → hard, irregular gland on DRE; raises PSA.',
      'Secretion contains PSA, acid phosphatase, citrate, zinc — slightly acidic, helps liquefy semen.',
      'Ejaculatory ducts open onto the seminal colliculus (verumontanum) in the prostatic urethra.',
      'Drains venously into the prostatic venous plexus → internal vertebral plexus (route for bony metastasis).',
    ],
  },
  {
    id: 'ejaculatory_duct_l',
    name: 'Ejaculatory duct (left)',
    region: 'ducts',
    kind: 'ejaculatory_duct',
    side: 'left',
    description:
      'The left ejaculatory duct is a short (~2 cm) duct formed where the ampulla of the ductus deferens unites with the duct of the seminal gland. It pierces the posterior prostate and opens into the prostatic urethra on the seminal colliculus (verumontanum). It is the conduit through which sperm and seminal-gland secretion enter the urethra at emission.',
    neet: [
      'Formed by: ampulla of ductus deferens + duct of seminal gland.',
      'Runs through the prostate; opens into the prostatic urethra at the verumontanum.',
      'Very short — about 2 cm.',
      'Obstruction here is a (rare, surgically correctable) cause of male infertility — low-volume, fructose-negative ejaculate.',
    ],
  },
  {
    id: 'ejaculatory_duct_r',
    name: 'Ejaculatory duct (right)',
    region: 'ducts',
    kind: 'ejaculatory_duct',
    side: 'right',
    description:
      'The right ejaculatory duct mirrors the left: it is the brief terminal channel that carries the combined output of the right ductus deferens and right seminal gland through the substance of the prostate to empty into the prostatic urethra. The paired ducts deliver their contents just before the prostatic and bulbourethral secretions are added during ejaculation.',
    neet: [
      'Lies entirely within the prostate after piercing its posterior surface.',
      'Both ejaculatory ducts open close together on the seminal colliculus.',
      'Sequence at ejaculation: emission (sympathetic, L1–L2) → expulsion (somatic, pudendal nerve).',
      'Semen pathway: seminiferous tubules → epididymis → ductus deferens → ejaculatory duct → urethra.',
    ],
  },

  // ── External genitalia ───────────────────────────────────────────
  {
    id: 'corpus_cavernosum_of_penis',
    name: 'Corpus cavernosum',
    region: 'external',
    kind: 'corpus_cavernosum',
    side: 'center',
    description:
      'The corpora cavernosa are the paired dorsal erectile bodies that form the bulk of the penile shaft. Each is a sponge of vascular sinusoids wrapped in the tough tunica albuginea, anchored proximally to the ischiopubic ramus as the crus of the penis. During erection, parasympathetic (nitric-oxide-mediated) arterial inflow engorges the sinusoids; as they expand against the rigid tunica they compress the draining veins, trapping blood — the veno-occlusive mechanism that produces rigidity.',
    neet: [
      'PAIRED, dorsal — form most of the penile shaft and the rigidity of erection.',
      'Erection: parasympathetic (pelvic splanchnic, S2–S4), NO-mediated — "Point" (Pelvic Para = Point).',
      'Emission/ejaculation: sympathetic (L1–L2) — "Shoot".',
      'Rigidity comes from the veno-occlusive mechanism against the tunica albuginea.',
      'Sildenafil blocks PDE-5 → ↑ cGMP → sustained smooth-muscle relaxation.',
    ],
  },
  {
    id: 'corpus_spongiosum_of_penis',
    name: 'Corpus spongiosum',
    region: 'external',
    kind: 'corpus_spongiosum',
    side: 'center',
    description:
      'The corpus spongiosum is the single ventral erectile body that surrounds and protects the penile (spongy) urethra along the length of the shaft. It is expanded proximally as the bulb of the penis and distally as the glans. Its tunica albuginea is thinner and more elastic than that of the corpora cavernosa, so during erection it stays softer — keeping the urethral channel open for the passage of semen.',
    neet: [
      'SINGLE, ventral — transmits and protects the spongy (penile) urethra.',
      'Expanded ends: bulb of the penis proximally, glans penis distally.',
      'Stays less rigid than the corpora cavernosa so the urethra is not occluded at ejaculation.',
      'Straddle injuries to the perineum classically rupture the bulbar urethra here.',
    ],
  },
  {
    id: 'glans_penis',
    name: 'Glans penis',
    region: 'external',
    kind: 'glans',
    side: 'center',
    description:
      'The glans penis is the distal, conical expansion of the corpus spongiosum that caps the ends of the corpora cavernosa. It carries the external urethral orifice (meatus) at its tip, and its rim — the corona — is its widest part. Highly innervated and covered (before circumcision) by the prepuce, it is the most sensory-rich region of the penis and the principal trigger zone for the ejaculatory reflex.',
    neet: [
      'Distal expansion of the corpus spongiosum; the external urethral meatus opens at its apex.',
      'The corona is the projecting posterior margin; the neck lies just behind it.',
      'Densely innervated by the dorsal nerve of the penis (a branch of the pudendal nerve, S2–S4).',
      'Lymph from the glans → deep inguinal nodes; skin of the penis → superficial inguinal nodes.',
      'Covered by the prepuce (foreskin); the prepuce is removed in circumcision.',
    ],
  },

  // ════════════════════════════════════════════════════════════════════
  // ── FEMALE REPRODUCTIVE (Phase 14) ──────────────────────────────────
  // ════════════════════════════════════════════════════════════════════
  //
  // Geometry source: procedural (FemaleReproductiveSystem.tsx) — no
  // open-source female anatomy GLB is currently accessible from the
  // sandbox. The Vallance Sketchfab model is the planned source for a
  // future asset swap (CC BY 4.0). Until then, an anatomically faithful
  // procedural shape is rendered in the female pelvic region.

  {
    id: 'uterus',
    name: 'Uterus',
    latin: 'Uterus / Hystera',
    region: 'uterine',
    kind: 'uterus',
    side: 'center',
    description:
      'A hollow, pear-shaped, thick-walled muscular organ in the lesser pelvis between the bladder and rectum. Receives the fertilised ovum from the fallopian tube, supports embryonic and fetal development, and during labour expels the fetus by powerful myometrial contractions. Three layers: outer perimetrium (peritoneum), middle myometrium (smooth muscle), inner endometrium (mucosa that sheds with each menstrual cycle).',
    neet: [
      'Three layers: perimetrium (serosa) → myometrium (smooth muscle) → endometrium (mucosa).',
      'Endometrium has functional + basal layers; functional layer sheds in menstruation, regrown from basal.',
      'Most common position: anteverted (tilted forward on cervix) and anteflexed (body bent forward on itself).',
      'Blood supply: uterine artery (branch of internal iliac) anastomosing with ovarian artery.',
      'Lymph drainage is split: fundus → para-aortic nodes (with ovary); body → external iliac; cervix → internal iliac.',
    ],
  },
  {
    id: 'cervix_uteri',
    name: 'Cervix uteri',
    region: 'uterine',
    kind: 'cervix',
    side: 'center',
    description:
      'The fibromuscular neck of the uterus, ~3 cm long, projecting into the upper vagina. Pierced by the cervical canal that runs from the internal os (uterine cavity) to the external os (vaginal cavity). Lined by columnar epithelium endocervically and stratified squamous epithelium ectocervically; the squamocolumnar junction (transformation zone) is the site where most cervical cancers arise.',
    neet: [
      'Squamocolumnar junction (transformation zone) is the principal site of cervical cancer.',
      'Nabothian cysts = mucus-filled retention cysts of the cervix, common, benign.',
      'Cervical incompetence in pregnancy → recurrent painless 2nd-trimester loss; managed with cerclage.',
      'Pap smear targets the transformation zone.',
    ],
  },
  {
    id: 'vagina',
    name: 'Vagina',
    region: 'vaginal',
    kind: 'vagina',
    side: 'center',
    description:
      'A fibromuscular tube ~7–10 cm long extending from the cervix to the vestibule of the vulva. The vagina serves as the birth canal, the menstrual conduit, and the receptive female sex organ. Its walls are normally collapsed against each other but are highly distensible. The anterior fornix lies in front of the cervix, posterior fornix behind — clinically important for transvaginal procedures.',
    neet: [
      'Length ~7–10 cm; highly distensible during childbirth.',
      'Four fornices around the cervix: anterior, posterior, two lateral.',
      'Posterior fornix relates to the rectouterine pouch (of Douglas) — accessed via culdocentesis.',
      'Lined by non-keratinised stratified squamous epithelium; Döderlein lactobacilli keep pH ≈ 3.5–4.5.',
      'Blood supply mainly from the vaginal artery (branch of internal iliac) + uterine artery.',
    ],
  },
  {
    id: 'fallopian_tube_l',
    name: 'Fallopian tube (left)',
    latin: 'Tuba uterina sinistra / Salpinx',
    region: 'tubes_ovaries',
    kind: 'fallopian_tube',
    side: 'left',
    description:
      'A muscular tube ~10 cm long extending laterally from the uterine fundus to the ovary, conveying the ovum from the ovary to the uterus. Four parts (medial → lateral): intramural / isthmus / ampulla / infundibulum. Fertilisation typically occurs in the ampulla; the infundibulum opens via fimbriae over the ovary to catch the released oocyte.',
    neet: [
      'Four parts (medial→lateral): intramural · isthmus · ampulla · infundibulum.',
      'Site of fertilisation: ampulla.',
      'Tubal (ectopic) pregnancy commonest in the ampulla (~70 %); life-threatening if it ruptures.',
      'Patency tested by hysterosalpingography or saline-infusion sonohysterography.',
    ],
  },
  {
    id: 'fallopian_tube_r',
    name: 'Fallopian tube (right)',
    latin: 'Tuba uterina dextra / Salpinx',
    region: 'tubes_ovaries',
    kind: 'fallopian_tube',
    side: 'right',
    description:
      'Functionally identical to the left fallopian tube — a 10 cm muscular oviduct from the uterine fundus to the right ovary. Smooth muscle peristalsis + ciliated mucosal beating + tubal fluid currents together transport the ovum medially and any sperm laterally.',
  },
  {
    id: 'fimbriae_l',
    name: 'Fimbriae (left)',
    latin: 'Fimbriae tubae',
    region: 'tubes_ovaries',
    kind: 'fimbriae',
    side: 'left',
    description:
      'Finger-like projections of the infundibulum at the distal end of the fallopian tube. One fimbria (the ovarian fimbria) is longer than the others and attaches to the ovary. Their beating cilia create currents that draw the released oocyte into the tube at ovulation.',
  },
  {
    id: 'fimbriae_r',
    name: 'Fimbriae (right)',
    latin: 'Fimbriae tubae',
    region: 'tubes_ovaries',
    kind: 'fimbriae',
    side: 'right',
    description:
      'Finger-like fringes at the trumpet-shaped infundibulum of the right fallopian tube, sweeping over the right ovary to capture the released oocyte at ovulation.',
  },
  {
    id: 'ovary_l',
    name: 'Ovary (left)',
    latin: 'Ovarium sinistrum',
    region: 'tubes_ovaries',
    kind: 'ovary',
    side: 'left',
    description:
      'The left female gonad — an almond-shaped organ ~3 × 1.5 × 1 cm in the ovarian fossa on the lateral wall of the lesser pelvis. Two functions: oogenesis (the woman is born with all her primary oocytes; ~1–2 ovulate per cycle from puberty to menopause) and steroidogenesis (oestrogen + progesterone from granulosa and theca cells). Anchored by the suspensory ligament (carrying the ovarian vessels) laterally and by the ovarian ligament medially to the uterus.',
    neet: [
      'A woman is born with ~1 million primary oocytes; only ~400 ovulate in a lifetime.',
      'Cyclical hormone output: oestrogen (follicular phase) + progesterone (luteal phase).',
      'Arterial supply: ovarian artery from the abdominal aorta at L2 (same as testicular artery).',
      'Lymphatic drainage: para-aortic nodes — same as testis, NOT inguinal.',
      'Ovarian cancer is the leading cause of gynaecologic-cancer death; presents late.',
    ],
  },
  {
    id: 'ovary_r',
    name: 'Ovary (right)',
    latin: 'Ovarium dextrum',
    region: 'tubes_ovaries',
    kind: 'ovary',
    side: 'right',
    description:
      'The right ovary is functionally identical to the left — an almond-shaped gonad housing developing follicles. Its venous drainage is to the IVC directly (whereas the left ovarian vein drains to the left renal vein), the same asymmetry that makes right-sided ovarian metastasis spread patterns differ subtly from left.',
    neet: [
      'Right ovarian vein → IVC; left ovarian vein → left renal vein (mirrors the testes).',
      'Ovarian fossa (of Waldeyer) lies on the lateral pelvic wall, bounded by the obliterated umbilical artery, ureter, and internal iliac vessels.',
    ],
  },
  {
    id: 'ovarian_ligament_l',
    name: 'Ovarian ligament (left)',
    region: 'tubes_ovaries',
    kind: 'ovarian_ligament',
    side: 'left',
    description:
      'A short fibromuscular cord (also called proper ovarian ligament) connecting the medial pole of the ovary to the uterine cornu, just below the attachment of the fallopian tube. Continuous with the round ligament of the uterus; both are remnants of the embryonic gubernaculum (homologue of the male gubernaculum testis).',
  },
  {
    id: 'ovarian_ligament_r',
    name: 'Ovarian ligament (right)',
    region: 'tubes_ovaries',
    kind: 'ovarian_ligament',
    side: 'right',
    description:
      'Anchors the right ovary to the right uterine cornu. With the round ligament of the uterus, it is an embryological derivative of the gubernaculum.',
  },

  // Phase 14b — added from the Maastricht GLB swap
  {
    id: 'clitoris',
    name: 'Clitoris (cavernous body)',
    latin: 'Corpus cavernosum clitoridis',
    region: 'vaginal',
    kind: 'clitoris',
    side: 'center',
    description:
      'The erectile organ of the female external genitalia, homologous to the corpus cavernosum of the penis. Has a body (visible at the anterior commissure of the labia minora) and two crura that attach posteriorly to the ischiopubic rami. Densely innervated by the dorsal nerve of the clitoris (branch of the pudendal nerve) and rich in vascular sinusoids that engorge during arousal.',
    neet: [
      'Embryological homolog of the penis (corpus cavernosum).',
      'Two crura attach to ischiopubic rami; body and glans visible externally.',
      'Densely innervated — among the highest nerve-ending densities in the body.',
      'Engorged via the deep artery of the clitoris (branch of internal pudendal).',
    ],
  },
  {
    id: 'bartholin_l',
    name: "Bartholin's gland (left)",
    latin: 'Glandula vestibularis major sinistra',
    region: 'vaginal',
    kind: 'bartholin',
    side: 'left',
    description:
      'A pea-sized mucus-secreting gland on each side of the vaginal opening, beneath the posterior part of the labium majus, opening into the vestibule by a short duct. Secretes mucus that lubricates the vaginal orifice. Homologous to the bulbourethral (Cowper\'s) gland in males.',
    neet: [
      'Embryological homolog of male bulbourethral (Cowper\'s) gland.',
      'Duct opens between hymen and labium minus on each side.',
      'Blockage → Bartholin\'s cyst; infection → Bartholin\'s abscess — common GP presentation.',
    ],
  },
  {
    id: 'bartholin_r',
    name: "Bartholin's gland (right)",
    latin: 'Glandula vestibularis major dextra',
    region: 'vaginal',
    kind: 'bartholin',
    side: 'right',
    description:
      'Functionally identical to the left Bartholin\'s gland — a mucus-secreting greater vestibular gland flanking the vaginal opening on the right side.',
  },
  {
    id: 'vestibular_bulb',
    name: 'Vestibular bulb',
    latin: 'Bulbus vestibuli',
    region: 'vaginal',
    kind: 'vestibular_bulb',
    side: 'center',
    description:
      'A paired mass of erectile tissue flanking the vaginal orifice, deep to the labia minora and superficial to the urogenital diaphragm. Connects anteriorly with the body of the clitoris. Embryological homolog of the corpus spongiosum of the penis; engorges during arousal to enlarge the introitus.',
    neet: [
      'Embryological homolog of the corpus spongiosum penis.',
      'Engorges during sexual arousal; helps grip during intercourse.',
      'Connects anteriorly with the body of the clitoris.',
    ],
  },
];

export const ALL_REPRODUCTIVE: ReproductiveData[] = ENTRIES;

const _map = new Map<string, ReproductiveData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Generic kind-level fallback ─────────────────────────────────────
//
// Any clickable mesh whose slug isn't curated above still resolves to a
// usable info-panel entry. With only 14 leaves this catalogue is 100 %
// curated, but the fallback is wired anyway so future leaves don't crash
// the UI when the user clicks them before metadata catches up.

type KindGeneric = Pick<ReproductiveData, 'region' | 'description'>;

const KIND_GENERICS: Record<ReproductiveKind, KindGeneric> = {
  testis: {
    region: 'gonads',
    description:
      'The male gonad — produces sperm in its seminiferous tubules and testosterone in the interstitial Leydig cells. Suspended in the scrotum, where the lower temperature is required for spermatogenesis.',
  },
  epididymis: {
    region: 'gonads',
    description:
      'A tightly coiled duct on the posterior testis (head, body, tail) where sperm mature, gain motility, and are stored until ejaculation.',
  },
  ductus_deferens: {
    region: 'ducts',
    description:
      'A thick-walled muscular tube that propels sperm from the epididymal tail through the spermatic cord and pelvis to the ejaculatory duct. The structure interrupted in a vasectomy.',
  },
  seminal_gland: {
    region: 'ducts',
    description:
      'A lobulated accessory gland on the posterior bladder that contributes the majority of seminal fluid — an alkaline, fructose-rich secretion. It does not store sperm.',
  },
  prostate: {
    region: 'ducts',
    description:
      'A fibromuscular-glandular organ encircling the prostatic urethra below the bladder. Adds a thin secretion rich in PSA and citrate; site of BPH (transitional zone) and carcinoma (peripheral zone).',
  },
  ejaculatory_duct: {
    region: 'ducts',
    description:
      'A short duct formed by the union of the ductus deferens ampulla and the seminal gland duct; runs through the prostate to open into the prostatic urethra at the verumontanum.',
  },
  corpus_cavernosum: {
    region: 'external',
    description:
      'One of the paired dorsal erectile bodies of the penis. Vascular sinusoids within a rigid tunica albuginea engorge during erection and produce the shaft’s rigidity.',
  },
  corpus_spongiosum: {
    region: 'external',
    description:
      'The single ventral erectile body that surrounds the penile urethra, expanded as the bulb proximally and the glans distally; stays softer than the corpora cavernosa to keep the urethra patent.',
  },
  glans: {
    region: 'external',
    description:
      'The distal expansion of the corpus spongiosum, bearing the external urethral meatus. The most densely innervated part of the penis.',
  },
  uterus: {
    region: 'uterine',
    description:
      'A thick-walled, pear-shaped muscular organ in the pelvis (fundus, body, isthmus). Its endometrium cycles monthly and hosts implantation; the myometrium contracts during labour.',
  },
  cervix: {
    region: 'uterine',
    description:
      'The narrow inferior part of the uterus that projects into the vagina. Its canal links the uterine cavity to the vagina; the transformation zone is the site screened for cervical carcinoma.',
  },
  fallopian_tube: {
    region: 'tubes_ovaries',
    description:
      'The uterine tube (infundibulum, ampulla, isthmus, intramural part) that carries the ovum towards the uterus. The ampulla is the usual site of fertilisation and of ectopic pregnancy.',
  },
  fimbriae: {
    region: 'tubes_ovaries',
    description:
      'Finger-like projections fringing the infundibulum of the uterine tube that sweep the ovulated oocyte from the ovarian surface into the tube.',
  },
  ovary: {
    region: 'tubes_ovaries',
    description:
      'The female gonad — produces oocytes in its follicles and secretes oestrogen and progesterone. Attached to the broad ligament by the mesovarium.',
  },
  ovarian_ligament: {
    region: 'tubes_ovaries',
    description:
      'A fibromuscular cord linking the ovary to the uterus near the tubal junction; a remnant of the gubernaculum.',
  },
  vagina: {
    region: 'vaginal',
    description:
      'A fibromuscular canal from the cervix to the vestibule, lined by stratified squamous epithelium. Serves as the birth canal and the outflow tract for menstrual fluid.',
  },
  clitoris: {
    region: 'vaginal',
    description:
      'Erectile organ formed by paired crura and corpora cavernosa capped by the glans; the female homologue of the penis and densely innervated.',
  },
  bartholin: {
    region: 'vaginal',
    description:
      'Greater vestibular (Bartholin) glands lying posterolateral to the vaginal opening; they secrete lubricating mucus. Duct blockage causes a Bartholin cyst or abscess.',
  },
  vestibular_bulb: {
    region: 'vaginal',
    description:
      'Paired masses of erectile tissue along the sides of the vaginal opening, beneath the bulbospongiosus; homologous to the bulb of the penis.',
  },
};

// ─── Slug → kind classifier (fallback path) ──────────────────────────

function classifyKindFromSlug(slug: string): ReproductiveKind {
  if (/ejaculatory/.test(slug)) return 'ejaculatory_duct';
  if (/ductus_deferens|vas_deferens/.test(slug)) return 'ductus_deferens';
  if (/seminal/.test(slug)) return 'seminal_gland';
  if (/prostate/.test(slug)) return 'prostate';
  if (/epididymis/.test(slug)) return 'epididymis';
  if (/glans/.test(slug)) return 'glans';
  if (/corpus_cavernosum/.test(slug)) return 'corpus_cavernosum';
  if (/corpus_spongiosum/.test(slug)) return 'corpus_spongiosum';
  if (/testis|testicle/.test(slug)) return 'testis';
  // Last-resort: anything else in the reproductive GLBs is most likely a
  // gonadal leaf.
  return 'testis';
}

/**
 * Strict exact-match lookup. Returns undefined when no curated entry
 * exists. Use this when callers need to distinguish curated entries from
 * synthesized fallbacks.
 */
export function getReproductiveByIdStrict(id: string): ReproductiveData | undefined {
  return _map.get(id);
}

/**
 * Lookup with a kind-level fallback. Always returns a value for any slug
 * a clickable mesh might carry, so info panels never have to handle
 * undefined.
 */
export function getReproductiveById(id: string): ReproductiveData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  const generic = KIND_GENERICS[kind];
  const side: ReproductiveData['side'] = /_l$/i.test(id)
    ? 'left'
    : /_r$/i.test(id)
      ? 'right'
      : 'center';
  return {
    id,
    name: prettifyReproductiveName(id),
    region: generic.region,
    kind,
    side,
    description: generic.description,
  };
}

/**
 * Prettify a raw mesh name OR a slug into a display label. Handles both
 * the Z-Anatomy raw form (e.g. "Testis.l") and our slug form (e.g.
 * "testis_l" or "ductus_deferens_r").
 */
export function prettifyReproductiveName(raw: string): string {
  return raw
    .replace(/\.(r|l)\s*$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** UI labels for region badges. */
export const REPRODUCTIVE_REGION_LABEL: Record<ReproductiveRegion, string> = {
  // Male
  gonads:        'Gonads',
  ducts:         'Ducts & glands',
  external:      'External genitalia',
  // Female (Phase 14)
  uterine:       'Uterus & cervix',
  tubes_ovaries: 'Tubes & ovaries',
  vaginal:       'Vagina',
};

/** UI labels for kind chips. */
export const REPRODUCTIVE_KIND_LABEL: Record<ReproductiveKind, string> = {
  // Male
  testis: 'Testis',
  epididymis: 'Epididymis',
  ductus_deferens: 'Ductus deferens',
  seminal_gland: 'Seminal gland',
  prostate: 'Prostate',
  ejaculatory_duct: 'Ejaculatory duct',
  corpus_cavernosum: 'Corpus cavernosum',
  corpus_spongiosum: 'Corpus spongiosum',
  glans: 'Glans penis',
  // Female (Phase 14)
  uterus:           'Uterus',
  cervix:           'Cervix',
  fallopian_tube:   'Fallopian tube',
  fimbriae:         'Fimbriae',
  ovary:            'Ovary',
  ovarian_ligament: 'Ovarian ligament',
  vagina:           'Vagina',
  clitoris:         'Clitoris',
  bartholin:        "Bartholin's gland",
  vestibular_bulb:  'Vestibular bulb',
};
