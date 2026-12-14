// ─── ANATOMICA — Integumentary metadata (Phase 11) ────────────────────
//
// The integumentary system is unique among the eleven body systems: at
// whole-body scale the skin is just an envelope, and almost all of its
// educational substance lives in the *layered cross-section*. So this
// metadata catalogue describes the parts a user will see in the magnified
// cross-section block rendered by IntegumentarySystem.tsx, organised by
// the layer / appendage / sensory region they belong to.
//
// Slugs match the procedural mesh names assigned in IntegumentarySystem
// (see SKIN_BLOCK_PARTS); each part is one clickable mesh.
//
// Five `IntegumentaryRegion` keys partition the cross-section:
//
//   epidermis  — stratum corneum / granulosum / spinosum / basale
//   dermis     — papillary + reticular dermis (with capillary loops)
//   hypodermis — subcutaneous adipose tissue
//   appendages — hair shaft + follicle, arrector pili, sebaceous gland,
//                eccrine sweat gland + duct, nail plate, blood vessels
//   sensory    — Meissner, Pacinian, Merkel, Ruffini, free nerve endings
//
// Why five and not "epithelial / dermal / sensory etc." — these five buckets
// give one toggle per layer of the cross-section the user is looking at,
// which matches how skin is taught in every histology textbook.

export type IntegumentaryRegion =
  | 'epidermis'
  | 'dermis'
  | 'hypodermis'
  | 'appendages'
  | 'sensory';

export type IntegumentaryKind =
  // ── Epidermis sub-layers (top-down) ────────────────────────────────
  | 'stratum_corneum'
  | 'stratum_lucidum'        // only in thick skin (palm / sole)
  | 'stratum_granulosum'
  | 'stratum_spinosum'
  | 'stratum_basale'
  // ── Dermis sub-layers ──────────────────────────────────────────────
  | 'papillary_dermis'
  | 'reticular_dermis'
  // ── Hypodermis ─────────────────────────────────────────────────────
  | 'hypodermis_fat'
  // ── Appendages ─────────────────────────────────────────────────────
  | 'hair_shaft'
  | 'hair_follicle'
  | 'arrector_pili'
  | 'sebaceous_gland'
  | 'eccrine_sweat_gland'
  | 'eccrine_sweat_duct'
  | 'nail_plate'
  // ── Vascular (lives inside dermis / hypodermis but rendered as part
  //    of the appendage stack so the user can toggle blood supply with
  //    the same click that toggles the gland tree) ────────────────────
  | 'capillary_loop'
  | 'arteriole'
  | 'venule'
  // ── Sensory receptors ──────────────────────────────────────────────
  | 'meissner_corpuscle'
  | 'pacinian_corpuscle'
  | 'merkel_disc'
  | 'ruffini_ending'
  | 'free_nerve_ending'
  | 'sensory_nerve';

export interface IntegumentaryData {
  /** Slug — matches the procedural mesh name in IntegumentarySystem. */
  id: string;
  /** Friendly display name for tooltip / info panel. */
  name: string;
  /** Latin / clinical alternative name (for hover subtitle). Optional. */
  latin?: string;
  region: IntegumentaryRegion;
  kind: IntegumentaryKind;
  /** One-paragraph anatomical / functional description. */
  description: string;
  /** Bite-sized exam-friendly bullets. Optional. */
  facts?: string[];
  /** Where in the body this part is most prominent. Optional. */
  prominentIn?: string;
}

// ─── Colour palette ──────────────────────────────────────────────────
//
// Tints sit on the warm-pink → ochre → cream axis so the cross-section
// reads as one continuous tissue block rather than a set of disconnected
// chips. Sensory receptors are violet-leaning so they pop out against the
// pink-cream layers; vascular pieces are red/blue per arterial/venous
// convention; glands are a desaturated buff so they recede slightly.

export const INTEGUMENTARY_COLORS: Record<IntegumentaryKind, string> = {
  // Epidermis — top to bottom, lightening toward the basal layer to read
  // as more cellular (more nuclei → slightly cooler / pinker).
  stratum_corneum:    '#f3d8b8', // dry keratinised sheet — pale tan
  stratum_lucidum:    '#f0d2b0', // thin translucent zone, thick skin only
  stratum_granulosum: '#e9c39e', // granular cells, slightly darker
  stratum_spinosum:   '#e0a586', // spiny / polyhedral keratinocytes
  stratum_basale:     '#c4836a', // single layer of mitotic stem cells

  // Dermis — fibrocollagenous, slightly redder than epidermis due to the
  // dense capillary plexus and red-blood-cell perfusion.
  papillary_dermis:   '#d28876', // upper dermis with finger-like papillae
  reticular_dermis:   '#a85a4a', // deeper, denser collagen bundles

  // Hypodermis — adipose lobules separated by fibrous septa. A yellow
  // cream tone is the standard textbook colour for subcutaneous fat.
  hypodermis_fat:     '#f7e7a3',

  // Appendages — keratinised structures (hair, nail) trend toward brown;
  // glands and muscle trend toward dusty buff/pink so they sit between
  // the cooler dermis and the warmer fat.
  hair_shaft:         '#3b2418', // dark brown protruding from epidermis
  hair_follicle:      '#6b4a3a', // bulb + sheath embedded in dermis
  arrector_pili:      '#a8534e', // small smooth-muscle band
  sebaceous_gland:    '#e8c878', // holocrine oil gland
  eccrine_sweat_gland:'#c89cb8', // coiled secretory body in deep dermis
  eccrine_sweat_duct: '#b08aa3', // ascending duct piercing the epidermis
  nail_plate:         '#e7d8c0', // hard keratin plate (separate view)

  // Vascular — by convention.
  capillary_loop:     '#d24b4b', // arterio-venous loop in dermal papilla
  arteriole:          '#bf2f2f', // bright red small artery
  venule:             '#3a5fbf', // bluish small vein

  // Sensory receptors — violet/cyan to pop against the warm tissue stack.
  meissner_corpuscle: '#8b5cf6', // light touch, dermal papilla
  pacinian_corpuscle: '#a78bfa', // deep pressure & vibration, hypodermis
  merkel_disc:        '#7c3aed', // sustained light touch, basal epidermis
  ruffini_ending:     '#9333ea', // skin stretch, deep dermis
  free_nerve_ending:  '#c4b5fd', // pain / temperature, epidermis-wide
  sensory_nerve:      '#6366f1', // bundled afferent axons heading deep
};

// ─── Curated catalogue ───────────────────────────────────────────────────

const ENTRIES: IntegumentaryData[] = [
  // ── Epidermis (top → bottom) ────────────────────────────────────────
  {
    id: 'stratum_corneum',
    name: 'Stratum corneum',
    latin: 'Horny layer',
    region: 'epidermis',
    kind: 'stratum_corneum',
    description:
      'The outermost layer of the epidermis, made of 15–30 sheets of flattened, anucleate dead keratinocytes (corneocytes) embedded in a lipid matrix of ceramides, cholesterol and free fatty acids. This "brick-and-mortar" architecture is the body\'s primary barrier — it limits transepidermal water loss to ≈ 300–400 mL per day and blocks most microbes and chemicals from entering. Corneocytes are continually shed (desquamated) from the surface; a complete turnover takes about four weeks.',
    facts: [
      '15–30 layers of anucleate, flattened corneocytes embedded in lipid bilayers.',
      'Provides the principal mechanical and chemical barrier of skin.',
      'Continuously desquamated; full epidermal turnover ≈ 28–40 days.',
      'Thickest on the palms and soles (the "callus" layer); thinnest on the eyelids.',
    ],
    prominentIn: 'Palms, soles (thick skin)',
  },
  {
    id: 'stratum_lucidum',
    name: 'Stratum lucidum',
    latin: 'Clear layer',
    region: 'epidermis',
    kind: 'stratum_lucidum',
    description:
      'A thin translucent zone of densely packed eleidin-filled cells found only in *thick skin* — the palms, soles and digital pulps. It sits between the granular and corneal layers and represents a transitional stage of keratinisation. Its absence in thin skin is one of the clearest histological differences between palm/sole skin and the rest of the body.',
    facts: [
      'Present ONLY in thick skin (palms, soles, fingertips, toetips).',
      'Filled with eleidin, an intermediate of keratin synthesis.',
      'Translucent under H&E — appears as a pale strip on histology slides.',
      'Absent from "thin skin" everywhere else (eyelids, scalp, trunk, limbs).',
    ],
    prominentIn: 'Palms and soles only',
  },
  {
    id: 'stratum_granulosum',
    name: 'Stratum granulosum',
    latin: 'Granular layer',
    region: 'epidermis',
    kind: 'stratum_granulosum',
    description:
      'Three to five layers of flattened keratinocytes packed with deeply basophilic keratohyalin granules (precursors of soft keratin) and lamellar bodies (which extrude the lipid that waterproofs the stratum corneum above). The cells lose their nuclei and organelles here, marking the transition from living to fully keratinised tissue.',
    facts: [
      'Keratohyalin granules contain profilaggrin → filaggrin → aggregates keratin into bundles.',
      'Lamellar bodies (Odland bodies) secrete the lipid mortar of the stratum corneum.',
      'Last living layer — cells lose their nuclei as they cross into the stratum corneum.',
      'Filaggrin mutations underlie atopic dermatitis and ichthyosis vulgaris.',
    ],
  },
  {
    id: 'stratum_spinosum',
    name: 'Stratum spinosum',
    latin: 'Spinous / prickle-cell layer',
    region: 'epidermis',
    kind: 'stratum_spinosum',
    description:
      'Eight to ten layers of polyhedral keratinocytes linked by abundant desmosomes that appear as "spines" on histology after tissue shrinkage. This is where keratin synthesis ramps up and where Langerhans cells (epidermal dendritic cells) sit to perform immune surveillance — they sample antigens that breach the corneum and present them to T cells in regional lymph nodes.',
    facts: [
      'Desmosomes shrink in fixation, giving cells the classic "prickly" appearance.',
      'Houses Langerhans cells — the resident antigen-presenting cells of skin.',
      'Auto-antibodies to desmoglein-3 here cause pemphigus vulgaris (intraepidermal blistering).',
    ],
  },
  {
    id: 'stratum_basale',
    name: 'Stratum basale',
    latin: 'Basal layer / stratum germinativum',
    region: 'epidermis',
    kind: 'stratum_basale',
    description:
      'A single layer of cuboidal-to-columnar keratinocytes resting on the basement membrane. These are the only mitotically active epidermal cells — every keratinocyte above them is a descendant pushed upward and replaced from below. The layer also houses melanocytes (which donate pigment via melanosomes) and Merkel cells (light-touch receptors). The basement membrane that anchors it is the target of bullous pemphigoid (subepidermal blistering).',
    facts: [
      'Only mitotically active layer of the epidermis — source of all new keratinocytes.',
      'Houses melanocytes (~1 per 5–10 basal cells); donates melanosomes to keratinocytes.',
      'Houses Merkel cells (touch receptors, more numerous in fingertips and lips).',
      'Basement membrane is the antigen target in bullous pemphigoid (subepidermal split).',
    ],
  },

  // ── Dermis ──────────────────────────────────────────────────────────
  {
    id: 'papillary_dermis',
    name: 'Papillary dermis',
    region: 'dermis',
    kind: 'papillary_dermis',
    description:
      'The thin upper layer of the dermis, composed of loose areolar connective tissue. It projects upward into the epidermis as finger-like *dermal papillae* that interlock the two layers and produce the surface ridges we see as fingerprints. Each papilla carries a capillary loop that supplies the avascular epidermis above and a Meissner corpuscle (in glabrous skin) for light-touch discrimination.',
    facts: [
      'Loose connective tissue — type-III collagen and elastin fibres.',
      'Papillae carry capillary loops + Meissner corpuscles into the dermal–epidermal interface.',
      'Friction ridges (fingerprints) are surface castings of the papillary pattern.',
      'Site of perfusion for the avascular epidermis (no blood vessels enter the epidermis itself).',
    ],
  },
  {
    id: 'reticular_dermis',
    name: 'Reticular dermis',
    region: 'dermis',
    kind: 'reticular_dermis',
    description:
      'The thicker deep layer of the dermis, built of dense irregular connective tissue with thick interwoven bundles of type-I collagen and elastic fibres. It provides skin\'s tensile strength and elastic recoil, anchors hair follicles and large glands, and contains the deep vascular plexus and most of the somatic sensory receptors (Ruffini, Pacinian). Wrinkles, stretch marks and most dermal scars originate here.',
    facts: [
      'Dense irregular connective tissue — type-I collagen + elastin in interwoven bundles.',
      'Holds hair follicles, eccrine and apocrine glands, large blood vessels and nerves.',
      'Cleavage (Langer) lines run along the dominant collagen orientation — surgeons cut along them.',
      'Stretch marks (striae) are reticular-dermis tears from rapid stretching.',
    ],
  },

  // ── Hypodermis ──────────────────────────────────────────────────────
  {
    id: 'hypodermis_fat',
    name: 'Hypodermis (subcutaneous tissue)',
    latin: 'Tela subcutanea / superficial fascia',
    region: 'hypodermis',
    kind: 'hypodermis_fat',
    description:
      'Strictly speaking the hypodermis is *not part of the skin* — it lies deep to the dermis and is composed of lobules of white adipose tissue separated by fibrous septa, with the deep vascular plexus and Pacinian corpuscles embedded inside. It anchors the skin to the underlying fascia and muscles, insulates the body, stores energy and cushions deep structures. Its thickness varies enormously by region, sex, and adiposity.',
    facts: [
      'Adipose lobules (unilocular white fat) separated by fibrous septa.',
      'Houses the deep cutaneous vascular plexus and Pacinian corpuscles.',
      'Thermal insulation and energy storage; impact cushion over bony prominences.',
      'Sex-dimorphic distribution — gynoid (hip/thigh) vs android (abdominal) patterns.',
      'Site for subcutaneous injections (insulin, heparin) because absorption is slow and steady.',
    ],
  },

  // ── Appendages ──────────────────────────────────────────────────────
  {
    id: 'hair_shaft',
    name: 'Hair shaft',
    latin: 'Scapus pili',
    region: 'appendages',
    kind: 'hair_shaft',
    description:
      'The portion of a hair that protrudes above the skin surface — dead, fully keratinised cells arranged in three concentric zones: medulla (innermost, often absent in fine vellus hair), cortex (bulk pigmented mass) and cuticle (outer overlapping scales). Shaft shape (round vs oval vs flat in cross-section) is what makes hair straight, wavy or curly.',
    facts: [
      'Three zones: medulla (innermost), cortex (pigmented), cuticle (outer scales).',
      'Cross-sectional shape determines straight (round) / wavy (oval) / curly (flat) hair.',
      'Pigment comes from melanocytes in the follicle bulb — eumelanin (black/brown) + pheomelanin (red/yellow).',
      'Fully dead tissue — no nerves or blood supply.',
    ],
  },
  {
    id: 'hair_follicle',
    name: 'Hair follicle',
    latin: 'Folliculus pili',
    region: 'appendages',
    kind: 'hair_follicle',
    description:
      'A tubular epidermal invagination that extends from the surface deep into the dermis (or even hypodermis for terminal hairs). At its base, the bulb wraps around a dermal papilla that delivers blood supply and signalling to the matrix cells — the actively dividing germinative layer that produces the hair shaft. Stem cells in the follicle\'s *bulge* region also regenerate the entire epidermis after a deep wound.',
    facts: [
      'Bulb base wraps a dermal papilla — the inductive signalling centre for hair growth.',
      'Bulge (mid-follicle) stem cells regenerate epidermis after deep burns.',
      'Cycles through anagen (growth, ~2–6 years), catagen (regression, ~2 weeks), telogen (rest, ~3 months).',
      'Androgenetic alopecia is progressive follicle miniaturisation driven by 5α-dihydrotestosterone.',
    ],
  },
  {
    id: 'arrector_pili',
    name: 'Arrector pili muscle',
    latin: 'Musculus arrector pili',
    region: 'appendages',
    kind: 'arrector_pili',
    description:
      'A small bundle of smooth muscle attached obliquely to the hair follicle below the sebaceous gland. Sympathetic stimulation contracts it, pulling the follicle upright and producing "goose bumps" (cutis anserina). In furry mammals this fluffs the coat to trap insulating air or look larger to a predator; in humans the response is vestigial but a reliable autonomic indicator.',
    facts: [
      'Smooth muscle innervated by sympathetic adrenergic fibres.',
      'Contraction produces goose bumps (cutis anserina, pilo-erection).',
      'Vestigial in humans — was thermal insulation / threat display in furry ancestors.',
      'Compresses the sebaceous gland it sits next to, helping express sebum onto the shaft.',
    ],
  },
  {
    id: 'sebaceous_gland',
    name: 'Sebaceous gland',
    latin: 'Glandula sebacea',
    region: 'appendages',
    kind: 'sebaceous_gland',
    description:
      'A holocrine gland attached to the upper hair follicle, secreting *sebum* — an oily mix of triglycerides, wax esters, squalene and cholesterol — by complete disintegration of its cells into the follicle canal. Sebum lubricates and waterproofs the hair shaft and skin, and contributes to the skin\'s mildly acidic "acid mantle" (pH ≈ 5.5). Hyperactivity at puberty produces acne when ducts plug and *Cutibacterium acnes* proliferates.',
    facts: [
      'Holocrine secretion — whole cells disintegrate to release sebum.',
      'Sebum: triglycerides, wax esters, squalene, cholesterol; antimicrobial via free fatty acids.',
      'Density highest on face, scalp, upper chest and back ("seborrheic areas").',
      'Androgen-sensitive — puberty triggers hyperactivity → acne vulgaris.',
      'Independent (free) sebaceous glands exist on lips, eyelids (Meibomian), and areola.',
    ],
  },
  {
    id: 'eccrine_sweat_gland',
    name: 'Eccrine sweat gland',
    latin: 'Glandula sudorifera eccrina',
    region: 'appendages',
    kind: 'eccrine_sweat_gland',
    description:
      'A simple coiled tubular gland whose secretory portion lies deep in the dermis or upper hypodermis. It produces a hypotonic, watery sweat (≥ 99 % water + NaCl, urea, lactate) by merocrine secretion driven by sympathetic *cholinergic* (not adrenergic) fibres. Evaporation of this sweat is the human body\'s primary mechanism of thermoregulation. Found over almost the entire skin — densest on palms, soles and forehead.',
    facts: [
      'Merocrine secretion (no cell loss). Hypotonic sweat — 99 % water + NaCl + urea + lactate.',
      'Innervated by SYMPATHETIC cholinergic fibres (the only sympathetic exception to noradrenaline).',
      'Primary cooling mechanism — evaporation removes ~580 cal per mL of water.',
      '~3 million glands per adult; densest on palms, soles, axilla and forehead.',
      'Sweat chloride > 60 mmol/L in cystic fibrosis (the basis of the sweat test).',
    ],
  },
  {
    id: 'eccrine_sweat_duct',
    name: 'Eccrine sweat duct',
    region: 'appendages',
    kind: 'eccrine_sweat_duct',
    description:
      'The ascending portion of an eccrine sweat gland, climbing through the dermis and corkscrewing through the epidermis to open as a *sweat pore* on the skin surface. The duct reabsorbs sodium and chloride from the primary secretion (under aldosterone control) so the sweat that reaches the surface is hypotonic relative to plasma.',
    facts: [
      'Two-cell-layered duct — reabsorbs Na⁺ and Cl⁻ from the primary secretion.',
      'Aldosterone increases ductal sodium reabsorption → less salty sweat.',
      'Opens at a sweat pore (porus sudoriferus) on the surface of a friction ridge.',
      'Spirals through the epidermis ("acrosyringium") — gives the corkscrew look on biopsy.',
    ],
  },
  {
    id: 'nail_plate',
    name: 'Nail plate',
    latin: 'Lamina unguis',
    region: 'appendages',
    kind: 'nail_plate',
    description:
      'A translucent, hard-keratin plate covering the dorsal tip of each finger and toe. Produced by the nail *matrix* (the proliferating epithelium under the proximal nail fold; the visible white *lunula* is the distal edge of the matrix), it sits on the *nail bed* and is bordered by the proximal and lateral nail folds. Fingernails grow ~3 mm per month; toenails ~1 mm per month. Nails act as counter-pressure for fingertip tactile discrimination and as small tools.',
    facts: [
      'Made of hard keratin produced by the nail matrix (the white lunula is the distal matrix).',
      'Fingernail growth ~3 mm/month; toenail ~1 mm/month; full replacement takes 6–18 months.',
      'Provides counter-pressure that improves fingertip tactile resolution.',
      'Pitting → psoriasis; spoon shape (koilonychia) → iron-deficiency anaemia; clubbing → chronic hypoxia.',
    ],
    prominentIn: 'Fingers and toes only',
  },

  // ── Vascular ────────────────────────────────────────────────────────
  {
    id: 'capillary_loop',
    name: 'Capillary loop',
    region: 'appendages',
    kind: 'capillary_loop',
    description:
      'Each dermal papilla contains a single hairpin-shaped arterio-venous capillary loop, fed by an ascending arteriole and drained by a descending venule from the *subpapillary plexus* immediately below. These loops perfuse the avascular epidermis by diffusion and also play a major role in thermoregulation — they vasodilate to dump heat through the skin and constrict to conserve it.',
    facts: [
      'One hairpin loop per dermal papilla — perfuses the avascular epidermis by diffusion.',
      'Fed by subpapillary plexus; drained back into subpapillary plexus.',
      'Vasoconstriction → pallor + heat conservation; vasodilation → flush + heat dump.',
      'Nailfold capillaroscopy uses these loops to diagnose systemic sclerosis.',
    ],
  },
  {
    id: 'arteriole',
    name: 'Cutaneous arteriole',
    region: 'appendages',
    kind: 'arteriole',
    description:
      'Small muscular arteries arising from the *deep cutaneous plexus* in the hypodermis, ascending through the dermis to form the *subpapillary plexus* from which capillary loops branch into each papilla. Their smooth-muscle tone, set by sympathetic noradrenergic fibres, is the principal control point for skin blood flow and therefore thermoregulation.',
    facts: [
      'Two-plexus pattern: deep (hypodermis-dermis junction) and subpapillary (upper dermis).',
      'Tone set by sympathetic noradrenergic fibres (α₁ → constriction).',
      'Arterio-venous anastomoses in the fingertips can shunt blood past the capillary bed for fast warming.',
    ],
  },
  {
    id: 'venule',
    name: 'Cutaneous venule',
    region: 'appendages',
    kind: 'venule',
    description:
      'Post-capillary venules collect blood from the capillary loops into the subpapillary plexus and drain it through the dermis to the deep cutaneous plexus. They are the principal site of leukocyte transmigration in skin inflammation — endothelial selectins and integrin ligands are upregulated here, so urticarial wheals, drug rashes and most cutaneous immune reactions originate around dermal venules.',
    facts: [
      'Drain the subpapillary plexus down to the deep cutaneous plexus.',
      'Principal site of leukocyte extravasation in cutaneous inflammation.',
      'Target of leukocytoclastic vasculitis — neutrophils attack the venular wall.',
    ],
  },

  // ── Sensory receptors ───────────────────────────────────────────────
  {
    id: 'meissner_corpuscle',
    name: 'Meissner corpuscle',
    latin: 'Corpusculum tactile',
    region: 'sensory',
    kind: 'meissner_corpuscle',
    description:
      'An oval, encapsulated mechanoreceptor in the dermal papilla of *glabrous* (hairless) skin — fingertips, lips, palms, soles, nipples, genitals. It senses fine light-touch and low-frequency flutter (5–50 Hz), adapts rapidly, and has small, discrete receptive fields, making it the workhorse of two-point discrimination and Braille reading. Density falls sharply with age — partly why elderly fingertips lose tactile acuity.',
    facts: [
      'Light-touch / low-frequency flutter receptor (5–50 Hz). Rapidly adapting.',
      'Found in the dermal papillae of GLABROUS skin only (no hair).',
      'Highest density on fingertips, lips, and tongue tip — basis of two-point discrimination.',
      'Density decreases steadily after age 50.',
    ],
    prominentIn: 'Fingertips, lips, palms, soles',
  },
  {
    id: 'pacinian_corpuscle',
    name: 'Pacinian corpuscle',
    latin: 'Corpusculum lamellosum',
    region: 'sensory',
    kind: 'pacinian_corpuscle',
    description:
      'A large (1–4 mm) onion-shaped lamellar mechanoreceptor lying deep in the dermis and hypodermis. Its concentric collagenous lamellae act as a high-pass mechanical filter, so the encapsulated nerve ending in the core fires only at the onset and offset of pressure and at vibration frequencies of 100–300 Hz — perfect for sensing texture transmitted through a tool you\'re holding.',
    facts: [
      'Sense deep pressure and high-frequency vibration (100–300 Hz). Rapidly adapting.',
      'Located deep in dermis and hypodermis (also viscera, joints, periosteum).',
      'Onion-like lamellae are the textbook example of a mechanical high-pass filter.',
      'Enables tool-use texture perception — vibrations conducted through a pencil to the fingertip.',
    ],
  },
  {
    id: 'merkel_disc',
    name: 'Merkel disc',
    latin: 'Discus tangoreceptorius',
    region: 'sensory',
    kind: 'merkel_disc',
    description:
      'A nerve-terminal disc apposed to a specialised Merkel cell in the basal epidermis. *Slowly adapting* type-I receptor that signals sustained pressure, edges and fine shape — the receptor you rely on to feel a Braille dot, a key in your pocket, or the rim of a coin. Highest density on fingertips, lips and external genitalia.',
    facts: [
      'Slowly adapting type I (SA I) receptor — fires continuously for the duration of a stimulus.',
      'Encodes pressure, edges, sustained touch — high spatial resolution.',
      'Sits in the basal epidermis; nerve disc apposes a specialised Merkel cell.',
      'Densest on fingertips, lips, external genitalia.',
    ],
  },
  {
    id: 'ruffini_ending',
    name: 'Ruffini ending',
    latin: 'Corpusculum nervosum bulboideum',
    region: 'sensory',
    kind: 'ruffini_ending',
    description:
      'A spindle-shaped, *slowly adapting* type-II mechanoreceptor in the deep dermis. Its collagen fibres are continuous with the surrounding dermal connective tissue, so it senses *skin stretch* and contributes to proprioception — your sense of finger and limb position even with eyes closed.',
    facts: [
      'Slowly adapting type II (SA II) — encodes sustained skin stretch.',
      'Contributes to proprioception of fingers and limbs.',
      'Spindle-shaped capsule continuous with surrounding collagen — registers tissue strain.',
    ],
  },
  {
    id: 'free_nerve_ending',
    name: 'Free nerve ending',
    region: 'sensory',
    kind: 'free_nerve_ending',
    description:
      'Unencapsulated bare axon terminals that ascend through the dermis into the epidermis. They are the most abundant receptor class in skin and mediate pain (Aδ "first" sharp pain + C "second" dull pain), temperature (cold via TRPM8 / menthol, warmth via TRPV1 / capsaicin), and itch. Because they reach the epidermis, even a superficial abrasion is exquisitely painful.',
    facts: [
      'Most abundant receptor class in skin — also in cornea, joints, viscera.',
      'Pain via Aδ (sharp, fast, well-localised) and C (dull, slow, poorly localised) fibres.',
      'Temperature: TRPM8 (cold/menthol), TRPV1 (heat/capsaicin), TRPA1 (cold/wasabi).',
      'Capsaicin desensitises TRPV1 over time — the basis of topical pain creams.',
    ],
  },
  {
    id: 'sensory_nerve',
    name: 'Cutaneous sensory nerve',
    region: 'sensory',
    kind: 'sensory_nerve',
    description:
      'The bundled afferent axons of the cutaneous receptors gather into small named nerves that descend through the hypodermis to join larger somatic nerves (e.g. median, ulnar, sural). Each segment of skin (a *dermatome*) is supplied by axons originating from a single dorsal-root ganglion, which is why shingles produces a band-like rash that respects the body midline.',
    facts: [
      'Each spinal nerve supplies a dermatomal strip of skin — basis of dermatomal mapping.',
      'Aδ + C fibres for pain / temperature; Aβ fibres for fine touch.',
      'Varicella-zoster reactivation produces a unilateral dermatomal rash (shingles).',
      'Cutaneous innervation density varies 10× across body regions (fingertip vs back).',
    ],
  },
];

export const ALL_INTEGUMENTARY: IntegumentaryData[] = ENTRIES;

const _map = new Map<string, IntegumentaryData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Kind → region map ───────────────────────────────────────────────
//
// Used by the fallback-lookup so an uncatalogued mesh still resolves to a
// usable info-panel entry with the correct region.

const KIND_REGION: Record<IntegumentaryKind, IntegumentaryRegion> = {
  stratum_corneum:    'epidermis',
  stratum_lucidum:    'epidermis',
  stratum_granulosum: 'epidermis',
  stratum_spinosum:   'epidermis',
  stratum_basale:     'epidermis',
  papillary_dermis:   'dermis',
  reticular_dermis:   'dermis',
  hypodermis_fat:     'hypodermis',
  hair_shaft:         'appendages',
  hair_follicle:      'appendages',
  arrector_pili:      'appendages',
  sebaceous_gland:    'appendages',
  eccrine_sweat_gland:'appendages',
  eccrine_sweat_duct: 'appendages',
  nail_plate:         'appendages',
  capillary_loop:     'appendages',
  arteriole:          'appendages',
  venule:             'appendages',
  meissner_corpuscle: 'sensory',
  pacinian_corpuscle: 'sensory',
  merkel_disc:        'sensory',
  ruffini_ending:     'sensory',
  free_nerve_ending:  'sensory',
  sensory_nerve:      'sensory',
};

// ─── Slug → kind classifier (fallback path) ──────────────────────────
//
// Matches the slug against the set of known kinds. Order matters — more
// specific patterns first, generic fallback last. Used only when a clicked
// mesh slug is missing from the curated map above.

function classifyKindFromSlug(slug: string): IntegumentaryKind {
  if (/^stratum_corneum/.test(slug)) return 'stratum_corneum';
  if (/^stratum_lucidum/.test(slug)) return 'stratum_lucidum';
  if (/^stratum_granulosum/.test(slug)) return 'stratum_granulosum';
  if (/^stratum_spinosum/.test(slug)) return 'stratum_spinosum';
  if (/^stratum_basale/.test(slug)) return 'stratum_basale';
  if (/papillary/.test(slug)) return 'papillary_dermis';
  if (/reticular/.test(slug)) return 'reticular_dermis';
  if (/hypodermis|^fat_/.test(slug)) return 'hypodermis_fat';
  if (/hair_shaft/.test(slug)) return 'hair_shaft';
  if (/hair_follicle/.test(slug)) return 'hair_follicle';
  if (/arrector_pili/.test(slug)) return 'arrector_pili';
  if (/sebaceous/.test(slug)) return 'sebaceous_gland';
  if (/eccrine_sweat_duct|sweat_duct/.test(slug)) return 'eccrine_sweat_duct';
  if (/eccrine_sweat_gland|sweat_gland/.test(slug)) return 'eccrine_sweat_gland';
  if (/nail/.test(slug)) return 'nail_plate';
  if (/capillary/.test(slug)) return 'capillary_loop';
  if (/arteriole/.test(slug)) return 'arteriole';
  if (/venule/.test(slug)) return 'venule';
  if (/meissner/.test(slug)) return 'meissner_corpuscle';
  if (/pacinian/.test(slug)) return 'pacinian_corpuscle';
  if (/merkel/.test(slug)) return 'merkel_disc';
  if (/ruffini/.test(slug)) return 'ruffini_ending';
  if (/free_nerve/.test(slug)) return 'free_nerve_ending';
  if (/sensory_nerve|nerve/.test(slug)) return 'sensory_nerve';
  // Last-resort default: treat as a dermal piece.
  return 'reticular_dermis';
}

/** Strict exact-match lookup. Returns undefined when no curated entry exists. */
export function getIntegumentaryByIdStrict(id: string): IntegumentaryData | undefined {
  return _map.get(id);
}

/**
 * Lookup with a kind-level fallback. Always returns a value for any slug
 * a clickable mesh might carry, so info panels never have to handle
 * undefined when the user clicks a brand-new procedural part.
 */
export function getIntegumentaryById(id: string): IntegumentaryData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  return {
    id,
    name: prettifyIntegumentaryName(id),
    region: KIND_REGION[kind],
    kind,
    description:
      'No curated entry for this mesh yet — add one in `src/data/integumentaryMetadata.ts`.',
  };
}

/**
 * Prettify a slug into a display label. Handles the suffix `_l` / `_r`
 * convention used in other systems (in case a future preprocessor splits
 * a structure laterally) and produces title-case English.
 */
export function prettifyIntegumentaryName(raw: string): string {
  return raw
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** UI labels for region badges. */
export const INTEGUMENTARY_REGION_LABEL: Record<IntegumentaryRegion, string> = {
  epidermis:  'Epidermis',
  dermis:     'Dermis',
  hypodermis: 'Hypodermis',
  appendages: 'Appendages & vessels',
  sensory:    'Sensory receptors',
};

/** UI labels for kind chips. */
export const INTEGUMENTARY_KIND_LABEL: Record<IntegumentaryKind, string> = {
  stratum_corneum:    'Stratum corneum',
  stratum_lucidum:    'Stratum lucidum',
  stratum_granulosum: 'Stratum granulosum',
  stratum_spinosum:   'Stratum spinosum',
  stratum_basale:     'Stratum basale',
  papillary_dermis:   'Papillary dermis',
  reticular_dermis:   'Reticular dermis',
  hypodermis_fat:     'Subcutaneous fat',
  hair_shaft:         'Hair shaft',
  hair_follicle:      'Hair follicle',
  arrector_pili:      'Arrector pili',
  sebaceous_gland:    'Sebaceous gland',
  eccrine_sweat_gland:'Eccrine sweat gland',
  eccrine_sweat_duct: 'Sweat duct',
  nail_plate:         'Nail plate',
  capillary_loop:     'Capillary loop',
  arteriole:          'Arteriole',
  venule:             'Venule',
  meissner_corpuscle: 'Meissner corpuscle',
  pacinian_corpuscle: 'Pacinian corpuscle',
  merkel_disc:        'Merkel disc',
  ruffini_ending:     'Ruffini ending',
  free_nerve_ending:  'Free nerve ending',
  sensory_nerve:      'Sensory nerve',
};

/**
 * Skin sample sites — the cross-section block can be re-rendered to match
 * the histology of three textbook reference sites. Selection drives the
 * `skinSampleSite` slice in the anatomy store; IntegumentarySystem reads
 * it to pick layer thicknesses, hair-follicle presence, and whether the
 * stratum lucidum is shown.
 */
export type SkinSampleSite = 'thick' | 'thin' | 'scalp';

export interface SkinSampleProfile {
  /** Display name for the segmented control in the toolbar. */
  label: string;
  /** Where this kind of skin is found. */
  bodyExample: string;
  /** Approximate epidermis thickness (cm in the magnified block). */
  epidermisThickness: number;
  /** Approximate dermis thickness. */
  dermisThickness: number;
  /** Approximate hypodermis thickness. */
  hypodermisThickness: number;
  /** Whether to render the stratum lucidum sub-layer. */
  hasLucidum: boolean;
  /** Whether to render hair follicles + sebaceous glands + arrector pili. */
  hasHairFollicles: boolean;
  /** Number of hair follicles to render across the block width. */
  follicleCount: number;
  /** Whether to render the nail plate inset. */
  hasNail: boolean;
  /** Whether to render Pacinian corpuscles (only in hairless or thick areas). */
  hasPacinian: boolean;
  /** Whether to render Meissner corpuscles (only in glabrous skin). */
  hasMeissner: boolean;
  /** Density of eccrine sweat glands. */
  eccrineCount: number;
  /** One-line summary the toolbar tooltip uses. */
  summary: string;
}

export const SKIN_SAMPLE_PROFILES: Record<SkinSampleSite, SkinSampleProfile> = {
  thick: {
    label: 'Thick skin',
    bodyExample: 'Palms, soles, fingertips',
    epidermisThickness: 4.5,
    dermisThickness: 8.0,
    hypodermisThickness: 7.0,
    hasLucidum: true,
    hasHairFollicles: false,
    follicleCount: 0,
    hasNail: false,
    hasPacinian: true,
    hasMeissner: true,
    eccrineCount: 4,
    summary:
      'Glabrous (hairless) skin of the palms and soles — thickest epidermis with a stratum lucidum, dense Meissner + Pacinian corpuscles, no hair follicles, lots of eccrine sweat glands.',
  },
  thin: {
    label: 'Thin skin',
    bodyExample: 'Trunk, limbs, scalp',
    epidermisThickness: 1.5,
    dermisThickness: 7.0,
    hypodermisThickness: 9.0,
    hasLucidum: false,
    hasHairFollicles: true,
    follicleCount: 3,
    hasNail: false,
    hasPacinian: false,
    hasMeissner: false,
    eccrineCount: 1,
    summary:
      'Hair-bearing skin of the trunk and limbs — thin epidermis without a stratum lucidum, with hair follicles, sebaceous glands and arrector pili. Sparser sensory receptors.',
  },
  scalp: {
    label: 'Scalp',
    bodyExample: 'Vertex, occiput, temples',
    epidermisThickness: 1.5,
    dermisThickness: 9.0,
    hypodermisThickness: 6.0,
    hasLucidum: false,
    hasHairFollicles: true,
    follicleCount: 5,
    hasNail: false,
    hasPacinian: false,
    hasMeissner: false,
    eccrineCount: 1,
    summary:
      'Scalp skin — densely follicular with terminal hairs (≈ 100,000 on the scalp). Hair follicles extend deep into the hypodermis; thick reticular dermis.',
  },
};
