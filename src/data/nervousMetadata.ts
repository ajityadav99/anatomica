// ─── ANATOMICA — Nervous metadata (Phase 6) ────────────────────────
//
// Lightweight catalogue describing the brain, spinal cord, cranial and
// peripheral nerves, the autonomic chain, and the special-sense organs
// (eye + ear) we surface in the UI. The full mesh inventory ships in
// `public/models/nervous/` (split across central.glb / cranial.glb /
// peripheral.glb / sense.glb) — this module just curates the "headline"
// entries that get a friendly display name + short description when the
// user clicks them.
//
// Slug convention matches MuscularSystem.tsx's slugifyName:
//   • Lowercase
//   • Non-alphanumerics → "_"
//   • Side suffix `.r` / `.l` → trailing `_r` / `_l`
// E.g. raw mesh name "Median nerve.r" → slug "median_nerve_r". A midline
// structure like "Pons" → "pons" with no side suffix. Slugs not in this
// catalogue still highlight on hover and get their raw name shown in the
// tooltip — they just don't have a curated description.
//
// Source: Z-Anatomy NervousSystem100.fbx (PC-Version branch, CC BY-SA
// 4.0). The four regional GLBs were extracted by tools/preprocess-
// nervous.mjs — see public/models/nervous/ATTRIBUTION.md for the full
// pipeline.

export type NervousRegion = 'central' | 'cranial' | 'peripheral' | 'sense';

export type NervousType =
  | 'brain'         // cerebrum, cortical surfaces, white matter, basal ganglia
  | 'cerebellum'
  | 'brainstem'     // midbrain, pons, medulla
  | 'spinal_cord'
  | 'meninges'      // dura, pia, arachnoid (rendered DoubleSide)
  | 'ventricle'     // ventricular ependyma (rendered DoubleSide)
  | 'cranial_nerve' // 12 pairs from olfactory (CN-I) to hypoglossal (CN-XII)
  | 'spinal_nerve'  // segmental nerves and roots
  | 'plexus'        // brachial, lumbar, sacral, cervical
  | 'peripheral_nerve' // named distal branches (median, ulnar, sciatic …)
  | 'ganglion'      // dorsal root + autonomic ganglia
  | 'autonomic'     // sympathetic chain, splanchnics, parasympathetic
  | 'eye'           // eyeball + accessory visual structures
  | 'ear';          // external + middle + internal ear

export interface NervousData {
  /** Slug used to identify a clicked mesh — matches slugifyName output. */
  id: string;
  /** Friendly display name shown in tooltip / info panel. */
  name: string;
  region: NervousRegion;
  type: NervousType;
  /** One-sentence anatomical description. Plain prose, no markup. */
  description: string;
}

// ─── PALETTE ──────────────────────────────────────────────────────
//
// Brain & cord — warm cream-pink (matches living-tissue grey-matter
// when hydrated). Cerebellum a touch pinker because its folia are more
// vascular. Brainstem a notch warmer-tan to read as the transition zone
// between cord (paler) and forebrain (cream). Meninges a translucent
// dura-white that lets the underlying brain show through. Ventricular
// ependyma a watery cyan-grey to evoke CSF.
//
// Nerves — Z-Anatomy authors them in classic "nerve yellow", a dusty
// chamois that's distinct from any tissue or vessel kind we render
// elsewhere (muscle red, vessel red/blue, viscera tan/maroon, bone
// white). Cranial nerves slightly brighter so the 12 pairs read clearly
// against the brainstem and cribriform plate. Peripheral nerves a
// touch deeper. Plexuses go just a shade more saturated to make them
// pop out of the dense surrounding nerve mat. Ganglia get a dusty
// rose to read as nerve-bundle cell bodies (clinically visible as
// pinker beads on the chain).
//
// Sense organs — eye uses a deep blue-grey for sclera + iris with the
// cornea reading as the existing wet sheen. Ear uses an ivory cartilage
// tone with the cochlea slightly pinker (it's actually bony-osseous
// labyrinth in life, but pure white reads as a missing texture in the
// model so we warm it up).
export const NERVOUS_COLORS = {
  brain: '#e9c8b6',         // cream-pink cortex
  cerebellum: '#dfb8a4',    // slightly more vascular
  brainstem: '#d4a888',     // warm tan, transition zone
  spinal_cord: '#e9c8b6',   // matches brain — same parenchyma family
  meninges: '#f3e6d8',      // dura-cream, translucent
  ventricle: '#a8c4ce',     // CSF cyan-grey
  cranial_nerve: '#f0d780', // bright yellow-chamois
  spinal_nerve: '#e8c870',  // dusty yellow
  plexus: '#f0c050',        // saturated ochre
  peripheral_nerve: '#e0bc60', // deeper yellow
  ganglion: '#d4948c',      // dusty rose
  autonomic: '#e8c87a',     // sympathetic-chain yellow
  eye: '#aab4c0',           // cool sclera blue-grey
  ear: '#e8d8c0',           // ivory cartilage
  // UI accents — match the global highlight ramps in the other systems.
  hover: '#fff0b0',
  selected: '#ffd070',
  highlight: '#ffe066',
} as const;

// ─── INVENTORY (curated entries) ────────────────────────────────────
//
// Every part listed below resolves to a real mesh in the Z-Anatomy
// assets we already pull. The ids are the EXACT runtime slugs
// `slugifyName` produces from the leaf names in the pre-processed
// regional GLBs — so each entry actually fires when the user clicks
// the corresponding mesh, instead of silently falling through to the
// generic prettifier.
//
// The Z-Anatomy nervous catalogue ships ~580 leaves; this curated set
// covers the ~80 "headline" structures someone learning anatomy is
// likely to look up first. Less-frequented leaves still hover-highlight
// and get their prettified raw name in the tooltip; they just don't get
// the human-written one-liner.
export const ALL_NERVOUS: NervousData[] = [
  // ── Central nervous system: forebrain ──────────────────────────
  // Z-Anatomy authors the cerebral hemispheres as a single bilateral
  // surface mesh ("Cerebral hemisphere") plus separate lobe meshes for
  // the four cortical lobes + insula + limbic lobe. The cortex slug
  // captures the whole hemispheric surface; the lobe slugs let the
  // user drill into a region.
  {
    id: 'cerebral_hemisphere',
    name: 'Cerebral hemispheres',
    region: 'central',
    type: 'brain',
    description:
      'The two large halves of the cerebrum — left and right — connected across the midline by the corpus callosum. Each hemisphere processes most sensory input from, and motor output to, the opposite side of the body, and houses the cortex that mediates conscious perception, language, planning and memory.',
  },
  {
    id: 'frontal_lobe_l',
    name: 'Frontal lobe (left)',
    region: 'central',
    type: 'brain',
    description:
      'The largest cortical lobe — sits in front of the central sulcus and above the lateral sulcus. Houses the primary motor cortex, the supplementary motor and premotor areas, Broca’s area for speech production (in the dominant hemisphere), and the prefrontal cortex that orchestrates planning, judgement and personality.',
  },
  {
    id: 'frontal_lobe_r',
    name: 'Frontal lobe (right)',
    region: 'central',
    type: 'brain',
    description:
      'The largest cortical lobe — sits in front of the central sulcus and above the lateral sulcus. Houses the primary motor cortex, the supplementary motor and premotor areas, and the prefrontal cortex that orchestrates planning, judgement and personality. The right frontal lobe is particularly involved in spatial attention and emotional processing.',
  },
  {
    id: 'parietal_lobe_l',
    name: 'Parietal lobe (left)',
    region: 'central',
    type: 'brain',
    description:
      'Sits behind the central sulcus and above the lateral sulcus. Hosts the primary somatosensory cortex (touch, pain, temperature) and association areas that integrate body position, language comprehension (Wernicke’s, in the dominant hemisphere), and reading.',
  },
  {
    id: 'parietal_lobe_r',
    name: 'Parietal lobe (right)',
    region: 'central',
    type: 'brain',
    description:
      'Sits behind the central sulcus and above the lateral sulcus. Hosts the primary somatosensory cortex (touch, pain, temperature) and association areas that integrate body position and spatial awareness. Right-side damage classically produces hemispatial neglect.',
  },
  {
    id: 'temporal_lobe_l',
    name: 'Temporal lobe (left)',
    region: 'central',
    type: 'brain',
    description:
      'Sits below the lateral (Sylvian) sulcus, wrapping around the brain’s lower-lateral surface. Houses primary auditory cortex, language comprehension areas (Wernicke’s in the dominant hemisphere), and the hippocampus + amygdala buried in its medial wall — central to memory consolidation and emotional learning.',
  },
  {
    id: 'temporal_lobe_r',
    name: 'Temporal lobe (right)',
    region: 'central',
    type: 'brain',
    description:
      'Sits below the lateral (Sylvian) sulcus, wrapping around the brain’s lower-lateral surface. Houses primary auditory cortex, the hippocampus + amygdala (memory + emotion), and is particularly involved in face recognition and music processing.',
  },
  {
    id: 'occipital_lobe_l',
    name: 'Occipital lobe (left)',
    region: 'central',
    type: 'brain',
    description:
      'The smallest lobe — sits at the back of the brain, posterior to the parieto-occipital sulcus. Almost entirely dedicated to vision: the primary visual cortex (V1) lines the calcarine sulcus, and surrounding association areas decode shape, motion, and colour.',
  },
  {
    id: 'occipital_lobe_r',
    name: 'Occipital lobe (right)',
    region: 'central',
    type: 'brain',
    description:
      'The smallest lobe — sits at the back of the brain, posterior to the parieto-occipital sulcus. Almost entirely dedicated to vision: the primary visual cortex (V1) lines the calcarine sulcus, and surrounding association areas decode shape, motion, and colour for the left visual field.',
  },
  {
    id: 'insula_l',
    name: 'Insula (left)',
    region: 'central',
    type: 'brain',
    description:
      'Hidden cortex tucked deep within the lateral sulcus, covered by the frontal, parietal and temporal opercula. Integrates interoception (visceral sensation, hunger, thirst, breathlessness), taste, and aspects of emotional awareness.',
  },
  {
    id: 'insula_r',
    name: 'Insula (right)',
    region: 'central',
    type: 'brain',
    description:
      'Hidden cortex tucked deep within the lateral sulcus, covered by the frontal, parietal and temporal opercula. Integrates interoception (visceral sensation, hunger, thirst, breathlessness), taste, and aspects of emotional awareness.',
  },
  {
    id: 'limbic_lobe_l',
    name: 'Limbic lobe (left)',
    region: 'central',
    type: 'brain',
    description:
      'Ring of cortex on the medial face of each hemisphere — cingulate gyrus, parahippocampal gyrus and uncus. Forms the cortical hub of the limbic system, gating emotional valence into memory and decision-making.',
  },
  {
    id: 'limbic_lobe_r',
    name: 'Limbic lobe (right)',
    region: 'central',
    type: 'brain',
    description:
      'Ring of cortex on the medial face of each hemisphere — cingulate gyrus, parahippocampal gyrus and uncus. Forms the cortical hub of the limbic system, gating emotional valence into memory and decision-making.',
  },
  // Diencephalon
  {
    id: 'diencephalon',
    name: 'Diencephalon',
    region: 'central',
    type: 'brain',
    description:
      'Central paired grey-matter mass between the cerebral hemispheres — comprises the thalamus (relays nearly all sensory traffic on its way to the cortex), hypothalamus (autonomic + endocrine master switch), epithalamus (pineal gland, habenular nuclei) and subthalamus (motor modulation).',
  },
  // Basal ganglia
  {
    id: 'corpus_striatum',
    name: 'Corpus striatum',
    region: 'central',
    type: 'brain',
    description:
      'Deep grey-matter complex of the cerebrum — caudate nucleus + putamen + globus pallidus, jointly called the basal ganglia. Modulates voluntary movement: degeneration of its dopaminergic input from the substantia nigra produces Parkinson’s disease.',
  },

  // ── Cerebellum ──────────────────────────────────────────────────
  {
    id: 'cerebellum',
    name: 'Cerebellum',
    region: 'central',
    type: 'cerebellum',
    description:
      'Sits beneath the occipital lobe, behind the brainstem. Coordinates voluntary movement, posture and balance by comparing the motor command issued by the cortex with proprioceptive feedback from muscles and joints, and tuning the output in real time. Damage produces ataxia.',
  },
  {
    id: 'cerebellar_peduncles',
    name: 'Cerebellar peduncles',
    region: 'central',
    type: 'cerebellum',
    description:
      'Three pairs of fibre stalks (superior, middle, inferior) that anchor the cerebellum to the brainstem and carry every fibre into and out of the cerebellum.',
  },

  // ── Brainstem ───────────────────────────────────────────────────
  {
    id: 'pons_r',
    name: 'Pons',
    region: 'central',
    type: 'brainstem',
    description:
      'The bulging middle segment of the brainstem — sits between the midbrain above and the medulla below. Houses the pontine nuclei (relay between cortex and cerebellum), the cranial-nerve nuclei for V, VI, VII and VIII, and the apneustic + pneumotaxic respiratory centres that fine-tune breathing rhythm.',
  },
  {
    id: 'midbrain',
    name: 'Midbrain',
    region: 'central',
    type: 'brainstem',
    description:
      'The shortest brainstem segment — sits between the diencephalon and the pons. Contains the cerebral peduncles (motor traffic descending to the cord), the substantia nigra (dopaminergic, key in Parkinson’s), the red nucleus (motor coordination), and the tectum (superior + inferior colliculi for visual + auditory reflexes).',
  },
  {
    id: 'cerebral_peduncle',
    name: 'Cerebral peduncle',
    region: 'central',
    type: 'brainstem',
    description:
      'The anterior part of each midbrain half — contains the descending corticospinal, corticobulbar and corticopontine fibre tracts that carry voluntary motor commands from cortex toward the brainstem and spinal cord.',
  },
  {
    id: 'tegmentum_of_midbrain',
    name: 'Tegmentum of midbrain',
    region: 'central',
    type: 'brainstem',
    description:
      'The dorsal core of the midbrain — houses the red nucleus, the substantia nigra, cranial-nerve nuclei for III and IV, and ascending sensory fibre tracts on their way to the thalamus.',
  },
  {
    id: 'tectum_of_midbrain',
    name: 'Tectum of midbrain',
    region: 'central',
    type: 'brainstem',
    description:
      'The roof of the midbrain — the four colliculi. Superior colliculi orient gaze toward novel visual stimuli; inferior colliculi process auditory signals before relaying them to the medial geniculate body.',
  },

  // ── Spinal cord ────────────────────────────────────────────────
  {
    id: 'spinal_cord',
    name: 'Spinal cord',
    region: 'central',
    type: 'spinal_cord',
    description:
      'Cylindrical extension of the central nervous system within the vertebral canal — runs from the foramen magnum to about L1/L2 in adults, where it tapers as the conus medullaris. Carries ascending sensory and descending motor traffic, and houses the local circuitry for spinal reflexes.',
  },
  {
    id: 'posterior_horn_of_spinal_cord',
    name: 'Posterior horn (sensory)',
    region: 'central',
    type: 'spinal_cord',
    description:
      'Dorsal projection of grey matter inside the spinal cord — receives all somatic sensory input arriving via the dorsal nerve roots (touch, pain, temperature, proprioception) before relaying it cranially.',
  },
  {
    id: 'anterior_horn_of_spinal_cord',
    name: 'Anterior horn (motor)',
    region: 'central',
    type: 'spinal_cord',
    description:
      'Ventral projection of grey matter inside the spinal cord — houses the lower motor neurons whose axons leave via the ventral roots to drive skeletal-muscle contraction. Polio and ALS attack these cells.',
  },
  {
    id: 'intermediate_zone_of_spinal_cord',
    name: 'Intermediate grey matter',
    region: 'central',
    type: 'spinal_cord',
    description:
      'Lateral region of cord grey matter between the dorsal and ventral horns — houses interneurons that link sensory input to motor output and, between T1–L2, the preganglionic sympathetic neurons of the autonomic outflow.',
  },

  // ── Meninges & ventricles ─────────────────────────────────────
  {
    id: 'cranial_dura',
    name: 'Cranial dura mater',
    region: 'central',
    type: 'meninges',
    description:
      'The outermost, toughest meningeal layer — fuses with the inner surface of the cranial vault. Folds inward as the falx cerebri (between hemispheres) and tentorium cerebelli (between cerebrum and cerebellum), partitioning the cranial cavity.',
  },
  {
    id: 'cranial_pia',
    name: 'Cranial pia mater',
    region: 'central',
    type: 'meninges',
    description:
      'The innermost meningeal layer — clings tightly to the brain surface, dipping into every sulcus. Carries the small blood vessels that perfuse the cortex; their pulsation drives CSF circulation.',
  },

  // ── Cranial nerves (12 pairs) ─────────────────────────────────
  // Z-Anatomy ships these as named sub-meshes inside Cranial nerves.g.
  // Slugs assume names like "Olfactory nerve (I).r" → "olfactory_nerve_i_r"
  // (we ignore the ".r" suffix and treat both sides as one entry where
  // the description is identical for left and right).
  {
    id: 'olfactory_nerve_i_r',
    name: 'CN I — Olfactory nerve',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Smell. Olfactory receptor axons in the nasal mucosa pierce the cribriform plate of the ethmoid bone and synapse in the olfactory bulb, which projects to the olfactory cortex via the olfactory tract.',
  },
  {
    id: 'olfactory_nerve_i_l',
    name: 'CN I — Olfactory nerve',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Smell. Olfactory receptor axons in the nasal mucosa pierce the cribriform plate of the ethmoid bone and synapse in the olfactory bulb, which projects to the olfactory cortex via the olfactory tract.',
  },
  {
    id: 'optic_nerve_ii_r',
    name: 'CN II — Optic nerve',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Vision. Retinal ganglion-cell axons coalesce at the optic disc, exit the orbit through the optic canal, and partially decussate at the optic chiasm before reaching the lateral geniculate body and the visual cortex.',
  },
  {
    id: 'optic_nerve_ii_l',
    name: 'CN II — Optic nerve',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Vision. Retinal ganglion-cell axons coalesce at the optic disc, exit the orbit through the optic canal, and partially decussate at the optic chiasm before reaching the lateral geniculate body and the visual cortex.',
  },
  {
    id: 'oculomotor_nerve_iii_r',
    name: 'CN III — Oculomotor',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Innervates four of the six extraocular muscles (medial, superior and inferior rectus, inferior oblique) plus the levator palpebrae, and carries parasympathetic fibres for pupillary constriction and lens accommodation.',
  },
  {
    id: 'trochlear_nerve_iv_r',
    name: 'CN IV — Trochlear',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'The thinnest cranial nerve — supplies a single muscle, the superior oblique, which depresses and intorts the abducted eye. Unique in that it exits the brainstem dorsally and innervates the contralateral muscle.',
  },
  {
    id: 'trigeminal_nerve_v_r',
    name: 'CN V — Trigeminal',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'The largest cranial nerve — sensation from the face plus motor to the muscles of mastication. Splits into ophthalmic (V1), maxillary (V2) and mandibular (V3) divisions; each exits the skull through a different foramen.',
  },
  {
    id: 'abducens_nerve_vi_r',
    name: 'CN VI — Abducens',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Innervates the lateral rectus, abducting the eye (turning the gaze outward). Has the longest intracranial course of any cranial nerve, which makes it vulnerable to raised intracranial pressure.',
  },
  {
    id: 'facial_nerve_vii_r',
    name: 'CN VII — Facial',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Mainly motor to the muscles of facial expression — exits via the stylomastoid foramen and fans out across the face. Also carries taste from the anterior two-thirds of the tongue, and parasympathetic fibres to the lacrimal and submandibular/sublingual glands.',
  },
  {
    id: 'vestibulocochlear_nerve_viii_r',
    name: 'CN VIII — Vestibulocochlear',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Pure sensory — vestibular fibres signal head position and motion from the semicircular canals + otolith organs; cochlear fibres carry hearing from the cochlea. Both portions share the internal acoustic meatus.',
  },
  {
    id: 'glossopharyngeal_nerve_ix_r',
    name: 'CN IX — Glossopharyngeal',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Mixed nerve — motor to stylopharyngeus, sensory + taste from the posterior third of the tongue and pharynx, parasympathetic to the parotid gland, and visceral afferents from the carotid body/sinus that signal blood pressure and oxygenation.',
  },
  {
    id: 'vagus_nerve_x_r',
    name: 'CN X — Vagus',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Has the longest course of any cranial nerve — descends through the neck and thorax to reach the abdominal viscera. Carries parasympathetic outflow to the heart, lungs and most of the gut (until the splenic flexure of the colon), plus motor to most pharyngeal/laryngeal muscles.',
  },
  {
    id: 'accessory_nerve_xi',
    name: 'Accessory nerve (CN XI)',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Motor to the sternocleidomastoid (turns the head) and trapezius (shrugs the shoulder, rotates the scapula). Has an unusual origin: rootlets ascend from the upper cervical cord, enter the skull through the foramen magnum, and exit again through the jugular foramen.',
  },
  {
    id: 'hypoglossal_nerve_xii_r',
    name: 'CN XII — Hypoglossal',
    region: 'cranial',
    type: 'cranial_nerve',
    description:
      'Motor to all intrinsic and most extrinsic muscles of the tongue (except palatoglossus). Exits the skull via the hypoglossal canal. Lesions cause the tongue to deviate toward the lesioned side on protrusion.',
  },

  // ── Major peripheral nerves ────────────────────────────────────
  {
    id: 'median_nerve_r',
    name: 'Median nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Forms in the axilla from the lateral and medial cords of the brachial plexus, descends down the medial arm, crosses the antecubital fossa, and enters the hand through the carpal tunnel. Innervates most of the forearm flexors and the thenar muscles; sensation to the lateral palm and the lateral 3½ fingertips.',
  },
  {
    id: 'ulnar_nerve_r',
    name: 'Ulnar nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Branches from the medial cord of the brachial plexus. Famously courses around the medial epicondyle (the "funny bone"), then runs along the medial forearm, and supplies most intrinsic hand muscles. Sensory to the medial 1½ fingers.',
  },
  {
    id: 'radial_nerve_r',
    name: 'Radial nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Largest branch of the brachial plexus posterior cord. Spirals around the humerus in the radial groove (vulnerable to mid-shaft fractures), then crosses the elbow to supply all the extensors of the arm, forearm, wrist and digits.',
  },
  {
    id: 'musculocutaneous_nerve_r',
    name: 'Musculocutaneous nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Branches from the lateral cord of the brachial plexus, pierces coracobrachialis, and runs between biceps and brachialis — supplying all three plus the lateral forearm skin (as the lateral antebrachial cutaneous nerve).',
  },
  {
    id: 'axillary_nerve_r',
    name: 'Axillary nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Posterior-cord branch — wraps the surgical neck of the humerus to supply the deltoid (shoulder abduction beyond 15°) and teres minor, plus skin over the lateral shoulder. Vulnerable to anterior shoulder dislocation.',
  },
  {
    id: 'sciatic_nerve_r',
    name: 'Sciatic nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'The longest and thickest peripheral nerve in the body — leaves the pelvis through the greater sciatic foramen, descends the back of the thigh, and divides above the knee into the tibial and common peroneal nerves. Supplies the hamstrings and (via its terminal branches) every muscle below the knee.',
  },
  {
    id: 'femoral_nerve_r',
    name: 'Femoral nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Largest branch of the lumbar plexus (L2–L4). Enters the thigh deep to the inguinal ligament, lateral to the femoral artery, and supplies the anterior-thigh muscles (quadriceps, sartorius, pectineus) plus the medial leg + foot skin via the saphenous nerve.',
  },
  {
    id: 'obturator_nerve_r',
    name: 'Obturator nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Branch of the lumbar plexus (L2–L4) — exits the pelvis through the obturator canal and supplies the medial thigh adductor compartment.',
  },
  {
    id: 'tibial_nerve_r',
    name: 'Tibial nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Larger terminal branch of the sciatic nerve — runs through the popliteal fossa and posterior leg, supplying the calf and posterior-compartment leg muscles. Splits behind the medial malleolus into medial and lateral plantar nerves for the sole of the foot.',
  },
  {
    id: 'common_fibular_nerve_r',
    name: 'Common fibular (peroneal) nerve',
    region: 'peripheral',
    type: 'peripheral_nerve',
    description:
      'Smaller terminal branch of the sciatic nerve — wraps the neck of the fibula superficially (vulnerable to compression here, producing foot drop), then divides into superficial and deep fibular nerves to supply the lateral and anterior leg compartments respectively.',
  },

  // ── Plexuses ──────────────────────────────────────────────────
  {
    id: 'brachial_plexus_r',
    name: 'Brachial plexus',
    region: 'peripheral',
    type: 'plexus',
    description:
      'Network of nerve fibres formed by the ventral rami of C5–T1. Reorganises into roots → trunks → divisions → cords → branches as it crosses from the neck through the axilla, ultimately giving rise to every motor and sensory nerve of the upper limb.',
  },
  {
    id: 'cervical_plexus_r',
    name: 'Cervical plexus',
    region: 'peripheral',
    type: 'plexus',
    description:
      'Loop of ventral rami C1–C4 in the lateral neck. Supplies the diaphragm via the phrenic nerve (C3–C5), the strap muscles, and the skin over the neck and upper chest via the four sensory cutaneous branches (lesser occipital, great auricular, transverse cervical, supraclavicular).',
  },
  {
    id: 'lumbar_plexus_r',
    name: 'Lumbar plexus',
    region: 'peripheral',
    type: 'plexus',
    description:
      'Network of ventral rami L1–L4 inside psoas major. Sends six named nerves to the abdomen and lower limb (iliohypogastric, ilioinguinal, genitofemoral, lateral femoral cutaneous, obturator, femoral) plus a contribution to the lumbosacral trunk.',
  },
  {
    id: 'sacral_plexus_r',
    name: 'Sacral plexus',
    region: 'peripheral',
    type: 'plexus',
    description:
      'Network of ventral rami L4–S4 on the posterior pelvic wall. Gives rise to the sciatic nerve, the gluteal nerves (superior + inferior), the pudendal nerve (perineum), and the posterior femoral cutaneous nerve.',
  },

  // ── Autonomic ─────────────────────────────────────────────────
  {
    id: 'thoracolumbar_part_of_autonomic_division_r',
    name: 'Sympathetic chain (thoracolumbar)',
    region: 'peripheral',
    type: 'autonomic',
    description:
      'Paired chain of paravertebral ganglia running along the entire length of the vertebral column, connected by interganglionic fibres. Receives preganglionic sympathetic fibres from T1–L2 cord segments via the white rami communicantes and distributes postganglionic fibres to every body region — driving the "fight-or-flight" response.',
  },

  // ── Ganglia ───────────────────────────────────────────────────
  // Z-Anatomy ships only a handful of explicit ganglion meshes; the
  // small number of leaves means most clicks fall through to the
  // generic prettifier. This entry catches the biggest one.

  // ── Eye ────────────────────────────────────────────────────────
  {
    id: 'sclera_r',
    name: 'Sclera (right eye)',
    region: 'sense',
    type: 'eye',
    description:
      'The tough white outer coat of the eyeball — provides shape, mechanical protection, and the attachment surface for the extraocular muscles. Continuous anteriorly with the transparent cornea at the limbus.',
  },
  {
    id: 'sclera_l',
    name: 'Sclera (left eye)',
    region: 'sense',
    type: 'eye',
    description:
      'The tough white outer coat of the eyeball — provides shape, mechanical protection, and the attachment surface for the extraocular muscles. Continuous anteriorly with the transparent cornea at the limbus.',
  },
  {
    id: 'cornea_r',
    name: 'Cornea (right eye)',
    region: 'sense',
    type: 'eye',
    description:
      'The transparent anterior window of the eye — provides about two-thirds of the eye’s total refractive power. Avascular, so it draws nutrition from the aqueous humour and tear film; densely innervated, which makes it exquisitely sensitive.',
  },
  {
    id: 'cornea_l',
    name: 'Cornea (left eye)',
    region: 'sense',
    type: 'eye',
    description:
      'The transparent anterior window of the eye — provides about two-thirds of the eye’s total refractive power. Avascular, so it draws nutrition from the aqueous humour and tear film; densely innervated, which makes it exquisitely sensitive.',
  },
  {
    id: 'lens_r',
    name: 'Lens (right eye)',
    region: 'sense',
    type: 'eye',
    description:
      'Biconvex transparent body suspended behind the iris by the zonular fibres. Tension on the zonules flattens the lens for distance vision; relaxation by the ciliary muscle lets it round up for near focus (accommodation) — a capacity that fades with age (presbyopia).',
  },
  {
    id: 'lens_l',
    name: 'Lens (left eye)',
    region: 'sense',
    type: 'eye',
    description:
      'Biconvex transparent body suspended behind the iris by the zonular fibres. Tension on the zonules flattens the lens for distance vision; relaxation by the ciliary muscle lets it round up for near focus (accommodation) — a capacity that fades with age (presbyopia).',
  },
  {
    id: 'iris_r',
    name: 'Iris (right eye)',
    region: 'sense',
    type: 'eye',
    description:
      'Coloured contractile diaphragm in front of the lens — its central aperture is the pupil. Two opposing smooth muscles control aperture size: sphincter pupillae (parasympathetic, CN III) constricts; dilator pupillae (sympathetic) dilates.',
  },
  {
    id: 'iris_l',
    name: 'Iris (left eye)',
    region: 'sense',
    type: 'eye',
    description:
      'Coloured contractile diaphragm in front of the lens — its central aperture is the pupil. Two opposing smooth muscles control aperture size: sphincter pupillae (parasympathetic, CN III) constricts; dilator pupillae (sympathetic) dilates.',
  },
  {
    id: 'retina_r',
    name: 'Retina (right eye)',
    region: 'sense',
    type: 'eye',
    description:
      'The eye’s neural sheet, lining the posterior two-thirds of the eyeball. Its photoreceptor layer (rods + cones) transduces light into nerve impulses that traverse the bipolar and ganglion cell layers, leaving the eye via the optic nerve.',
  },
  {
    id: 'retina_l',
    name: 'Retina (left eye)',
    region: 'sense',
    type: 'eye',
    description:
      'The eye’s neural sheet, lining the posterior two-thirds of the eyeball. Its photoreceptor layer (rods + cones) transduces light into nerve impulses that traverse the bipolar and ganglion cell layers, leaving the eye via the optic nerve.',
  },
  {
    id: 'vitreous_body_r',
    name: 'Vitreous body (right eye)',
    region: 'sense',
    type: 'eye',
    description:
      'Clear gelatinous mass filling the posterior cavity of the eye between the lens and the retina. Maintains intraocular pressure and the shape of the globe; its slow age-related liquefaction can pull on the retina and cause floaters or detachment.',
  },
  {
    id: 'vitreous_body_l',
    name: 'Vitreous body (left eye)',
    region: 'sense',
    type: 'eye',
    description:
      'Clear gelatinous mass filling the posterior cavity of the eye between the lens and the retina. Maintains intraocular pressure and the shape of the globe; its slow age-related liquefaction can pull on the retina and cause floaters or detachment.',
  },
  {
    id: 'lacrimal_gland_r',
    name: 'Lacrimal gland (right)',
    region: 'sense',
    type: 'eye',
    description:
      'Almond-sized exocrine gland sitting in the upper-lateral orbit. Secretes the watery layer of the tear film; its parasympathetic supply runs in CN VII (greater petrosal → vidian → pterygopalatine ganglion).',
  },
  {
    id: 'lacrimal_gland_l',
    name: 'Lacrimal gland (left)',
    region: 'sense',
    type: 'eye',
    description:
      'Almond-sized exocrine gland sitting in the upper-lateral orbit. Secretes the watery layer of the tear film; its parasympathetic supply runs in CN VII (greater petrosal → vidian → pterygopalatine ganglion).',
  },

  // ── Ear ────────────────────────────────────────────────────────
  {
    id: 'tympanic_membrane_r',
    name: 'Tympanic membrane (right)',
    region: 'sense',
    type: 'ear',
    description:
      'The eardrum — separates the external ear canal from the middle-ear cavity. Vibrates with incident sound waves and transmits the motion through the malleus → incus → stapes ossicle chain into the cochlea.',
  },
  {
    id: 'tympanic_membrane_l',
    name: 'Tympanic membrane (left)',
    region: 'sense',
    type: 'ear',
    description:
      'The eardrum — separates the external ear canal from the middle-ear cavity. Vibrates with incident sound waves and transmits the motion through the malleus → incus → stapes ossicle chain into the cochlea.',
  },
  {
    id: 'auditory_tube_r',
    name: 'Auditory (Eustachian) tube — right',
    region: 'sense',
    type: 'ear',
    description:
      'Connects the middle-ear cavity to the nasopharynx. Equalises pressure across the tympanic membrane during yawning or swallowing; in children its more horizontal course makes it a common route for upper-respiratory infections to reach the middle ear.',
  },
  {
    id: 'auditory_tube_l',
    name: 'Auditory (Eustachian) tube — left',
    region: 'sense',
    type: 'ear',
    description:
      'Connects the middle-ear cavity to the nasopharynx. Equalises pressure across the tympanic membrane during yawning or swallowing; in children its more horizontal course makes it a common route for upper-respiratory infections to reach the middle ear.',
  },
  {
    id: 'cochlea_r',
    name: 'Cochlea (right)',
    region: 'sense',
    type: 'ear',
    description:
      'Spiral bony tube of the inner ear — contains the spiral organ of Corti, where hair cells transduce the basilar-membrane vibration into nerve impulses. Frequency is mapped tonotopically: high frequencies near the base, low frequencies at the apex.',
  },
  {
    id: 'cochlea_l',
    name: 'Cochlea (left)',
    region: 'sense',
    type: 'ear',
    description:
      'Spiral bony tube of the inner ear — contains the spiral organ of Corti, where hair cells transduce the basilar-membrane vibration into nerve impulses. Frequency is mapped tonotopically: high frequencies near the base, low frequencies at the apex.',
  },
  {
    id: 'vestibule_r',
    name: 'Vestibule (right)',
    region: 'sense',
    type: 'ear',
    description:
      'Central cavity of the bony labyrinth — houses the utricle and saccule (otolith organs) that detect linear head acceleration and gravity. The three semicircular canals open into it and detect angular acceleration.',
  },
  {
    id: 'vestibule_l',
    name: 'Vestibule (left)',
    region: 'sense',
    type: 'ear',
    description:
      'Central cavity of the bony labyrinth — houses the utricle and saccule (otolith organs) that detect linear head acceleration and gravity. The three semicircular canals open into it and detect angular acceleration.',
  },

  // ──────────────────────────────────────────────────────────────────
  // SPECIFIC ENTRIES — added 2026-05-10 to lift curated coverage from
  // ~75 of 580 leaves (13 %) to ~200+ of 580 (35 %+). Each entry's id
  // matches the exact slugifyName output from preprocess-nervous.mjs.
  // Descriptions are 1–2 sentences, anatomy-school flavor.
  // ──────────────────────────────────────────────────────────────────

  // ── Forebrain — deep grey-matter structures ─────────────────────
  { id: 'hippocampus', name: 'Hippocampus', region: 'central', type: 'brain',
    description: 'Sea-horse-shaped structure in the medial temporal lobe. Critical for converting short-term memory into long-term memory and for spatial navigation; the first cortical region affected in Alzheimer disease.' },
  { id: 'amygdaloid_body', name: 'Amygdaloid body (amygdala)', region: 'central', type: 'brain',
    description: 'Almond-shaped nucleus deep to the uncus of the temporal lobe. Integrates emotional valence, especially fear and threat detection, and conditions autonomic and endocrine responses to emotional stimuli.' },
  { id: 'caudate_nucleus', name: 'Caudate nucleus', region: 'central', type: 'brain',
    description: 'A C-shaped basal-ganglia nucleus curving over the thalamus, with a head, body, and tail. Part of the striatum; gates voluntary movement and contributes to associative learning and habit formation.' },
  { id: 'putamen', name: 'Putamen', region: 'central', type: 'brain',
    description: 'Lateral basal-ganglia nucleus lying lateral to the globus pallidus and medial to the insula. Together with the caudate it forms the striatum; the principal input nucleus of the motor basal-ganglia circuit.' },
  { id: 'lentiform_nucleus', name: 'Lentiform (lens-shaped) nucleus', region: 'central', type: 'brain',
    description: 'The composite mass of the putamen and globus pallidus, biconvex like a lentil in horizontal section. Forms the lateral wall of the basal ganglia, with the internal capsule running medially between it and the thalamus.' },
  { id: 'globus_pallidus', name: 'Globus pallidus', region: 'central', type: 'brain',
    description: 'Medial component of the lentiform nucleus. Its internal and external segments are the principal output nuclei of the basal ganglia, projecting via the thalamus to motor cortex; key targets in deep-brain stimulation for Parkinson disease.' },
  { id: 'hypothalamus', name: 'Hypothalamus', region: 'central', type: 'brain',
    description: 'Small but pivotal collection of nuclei below the thalamus and above the pituitary. Master regulator of homeostasis — body temperature, hunger, thirst, circadian rhythm, autonomic output, and pituitary hormone release.' },
  { id: 'septal_nuclei', name: 'Septal nuclei', region: 'central', type: 'brain',
    description: 'Cluster of midline grey-matter nuclei just rostral to the anterior commissure. Part of the limbic system; reciprocally connected with the hippocampus and involved in reward and emotional regulation.' },
  { id: 'septum_pellucidum', name: 'Septum pellucidum', region: 'central', type: 'brain',
    description: 'Thin midline membrane of two laminae separating the anterior horns of the lateral ventricles. Connects the corpus callosum above to the fornix below.' },
  { id: 'fornix', name: 'Fornix', region: 'central', type: 'brain',
    description: 'Arched white-matter tract from the hippocampus to the mammillary bodies. The principal efferent of the hippocampus and a key component of the Papez circuit for memory and emotion.' },
  { id: 'corpus_callosum', name: 'Corpus callosum', region: 'central', type: 'brain',
    description: 'The largest commissural tract — connects the cerebral hemispheres through some 200 million axons. Subdivided into rostrum, genu, body, and splenium; section disrupts inter-hemispheric transfer (split-brain syndrome).' },
  { id: 'anterior_commissure', name: 'Anterior commissure', region: 'central', type: 'brain',
    description: 'Small white-matter bundle crossing the midline anterior to the columns of the fornix. Carries fibres between the olfactory and anterior temporal regions of the two hemispheres.' },
  { id: 'posterior_commissure', name: 'Posterior commissure', region: 'central', type: 'brain',
    description: 'Crosses the midline at the dorsal junction of midbrain and diencephalon. Carries fibres important for the consensual pupillary light reflex and vertical-gaze control.' },
  { id: 'hippocampal_commissure', name: 'Hippocampal commissure', region: 'central', type: 'brain',
    description: 'Thin sheet of crossing fibres beneath the splenium of the corpus callosum that links the two hippocampi via their fornices.' },
  { id: 'optic_chiasm', name: 'Optic chiasm', region: 'central', type: 'brain',
    description: 'Midline crossing point of the optic nerves on the floor of the third ventricle. Fibres from the nasal half of each retina cross to the contralateral optic tract, generating binocular visual representation.' },
  { id: 'optic_tract', name: 'Optic tract', region: 'central', type: 'brain',
    description: 'Bundle of retinal-ganglion-cell axons running from the optic chiasm to the lateral geniculate body and pretectum. Carries the contralateral visual hemifield.' },
  { id: 'mamillary_body', name: 'Mamillary body', region: 'central', type: 'brain',
    description: 'Paired round nuclei on the inferior surface of the hypothalamus. A key relay in the Papez circuit for memory; characteristically atrophied in Wernicke–Korsakoff syndrome.' },
  { id: 'lateral_geniculate_body', name: 'Lateral geniculate body (LGN)', region: 'central', type: 'brain',
    description: 'Thalamic relay nucleus for vision — receives input from the optic tract and projects to V1 in the occipital cortex via the optic radiation.' },
  { id: 'medial_geniculate_body', name: 'Medial geniculate body (MGN)', region: 'central', type: 'brain',
    description: 'Thalamic relay nucleus for hearing — receives input from the inferior colliculus and projects to the primary auditory cortex in the transverse temporal gyri.' },
  { id: 'habenula', name: 'Habenula', region: 'central', type: 'brain',
    description: 'Small epithalamic nucleus on the stalk of the pineal gland. Relays limbic signals to brainstem monoaminergic nuclei and modulates reward and motivational state.' },

  // ── Cortical gyri (selected high-traffic, midline & lateral) ────
  { id: 'precentral_gyrus', name: 'Precentral gyrus', region: 'central', type: 'brain',
    description: 'Gyrus immediately anterior to the central sulcus. Houses the primary motor cortex (Brodmann area 4) whose pyramidal cells project the corticospinal tract.' },
  { id: 'postcentral_gyrus', name: 'Postcentral gyrus', region: 'central', type: 'brain',
    description: 'Gyrus immediately posterior to the central sulcus. Houses the primary somatosensory cortex (Brodmann areas 1, 2, 3) with the cortical homunculus.' },
  { id: 'superior_frontal_gyrus', name: 'Superior frontal gyrus', region: 'central', type: 'brain',
    description: 'Most superior of the three longitudinal frontal gyri. Contains the supplementary motor area medially and contributes to working memory and self-awareness.' },
  { id: 'middle_frontal_gyrus', name: 'Middle frontal gyrus', region: 'central', type: 'brain',
    description: 'Between superior and inferior frontal gyri. Core of the dorsolateral prefrontal cortex; central to executive function, working memory, and attention.' },
  { id: 'opercular_part_of_inferior_frontal_gyrus', name: 'Inferior frontal gyrus — pars opercularis', region: 'central', type: 'brain',
    description: 'Posterior of the three parts of the inferior frontal gyrus, overlying the insula. With the pars triangularis forms Broca\'s area in the dominant hemisphere — motor speech.' },
  { id: 'triangular_part_of_inferior_frontal_gyrus', name: 'Inferior frontal gyrus — pars triangularis', region: 'central', type: 'brain',
    description: 'Middle of the three parts of the inferior frontal gyrus. With the pars opercularis forms Broca\'s area in the dominant hemisphere.' },
  { id: 'orbital_part_of_inferior_frontal_gyrus', name: 'Inferior frontal gyrus — pars orbitalis', region: 'central', type: 'brain',
    description: 'Anterior orbital part of the inferior frontal gyrus. Contributes to semantic processing and language comprehension.' },
  { id: 'straight_gyrus_gyrus_rectus', name: 'Gyrus rectus (straight gyrus)', region: 'central', type: 'brain',
    description: 'Most medial gyrus of the orbital surface of the frontal lobe, on either side of the olfactory sulcus. Carries the olfactory tract.' },
  { id: 'paracentral_gyrus_and_sulcus', name: 'Paracentral lobule', region: 'central', type: 'brain',
    description: 'Medial-surface continuation of the pre- and postcentral gyri. Houses the motor and somatosensory representation of the lower limb and perineum.' },
  { id: 'angular_gyrus', name: 'Angular gyrus', region: 'central', type: 'brain',
    description: 'Inferior parietal-lobule gyrus around the upturned end of the superior temporal sulcus. Multi-modal hub for language, number processing, spatial cognition; a damaged left angular gyrus causes Gerstmann syndrome.' },
  { id: 'transverse_temporal_gyri', name: 'Transverse temporal gyri (Heschl)', region: 'central', type: 'brain',
    description: 'Short oblique gyri on the superior surface of the superior temporal gyrus. Site of the primary auditory cortex (Brodmann areas 41 and 42).' },
  { id: 'superior_parietal_lobule', name: 'Superior parietal lobule', region: 'central', type: 'brain',
    description: 'Parietal cortex above the intraparietal sulcus. Integrates somatosensory and visual information for body schema and spatial attention.' },
  { id: 'inferior_temporal_gyrus', name: 'Inferior temporal gyrus', region: 'central', type: 'brain',
    description: 'Lowest of the three longitudinal temporal gyri. High-order visual area for object recognition, particularly face and shape processing.' },
  { id: 'middle_temporal_gyrus', name: 'Middle temporal gyrus', region: 'central', type: 'brain',
    description: 'Between superior and inferior temporal gyri. Contributes to semantic memory, language comprehension, and visual motion processing (area MT).' },
  { id: 'lingual_gyrus', name: 'Lingual gyrus', region: 'central', type: 'brain',
    description: 'Medial occipitotemporal gyrus below the calcarine sulcus. Contains the inferior bank of the primary visual cortex (V1) and is involved in word and letter recognition.' },
  { id: 'cuneus', name: 'Cuneus', region: 'central', type: 'brain',
    description: 'Wedge of medial occipital cortex above the calcarine sulcus. Contains the upper bank of the primary visual cortex (V1).' },
  { id: 'precuneus', name: 'Precuneus', region: 'central', type: 'brain',
    description: 'Medial parietal lobe between the marginal branch of the cingulate sulcus and the parieto-occipital sulcus. A core hub of the default-mode network — self-referential thought, episodic memory recall, consciousness.' },
  { id: 'occipital_pole', name: 'Occipital pole', region: 'central', type: 'brain',
    description: 'Rounded posterior tip of each hemisphere. Houses the central macular representation of the primary visual cortex.' },

  // ── Selected sulci ─────────────────────────────────────────────
  { id: 'central_sulcus', name: 'Central sulcus (of Rolando)', region: 'central', type: 'brain',
    description: 'Major sulcus separating the frontal from the parietal lobe — divides the precentral (motor) and postcentral (sensory) gyri.' },
  { id: 'calcarine_sulcus', name: 'Calcarine sulcus', region: 'central', type: 'brain',
    description: 'Horizontal sulcus on the medial occipital surface. Both banks (cuneus above, lingual gyrus below) hold the primary visual cortex (V1).' },
  { id: 'parieto_occipital_sulcus', name: 'Parieto-occipital sulcus', region: 'central', type: 'brain',
    description: 'Medial-surface sulcus dividing the parietal from the occipital lobe. Forms the posterior boundary of the precuneus and the anterior boundary of the cuneus.' },
  { id: 'olfactory_sulcus', name: 'Olfactory sulcus', region: 'central', type: 'brain',
    description: 'Anteroposterior sulcus on the orbital surface of the frontal lobe. Holds the olfactory tract, separating the gyrus rectus medially from the orbital gyri laterally.' },

  // ── Brainstem ──────────────────────────────────────────────────
  { id: 'pons', name: 'Pons', region: 'central', type: 'brainstem',
    description: 'Middle segment of the brainstem, between midbrain above and medulla below. Contains the pontine nuclei that relay to the cerebellum, plus the nuclei of CN V, VI, VII, and VIII.' },
  { id: 'medulla_oblongata', name: 'Medulla oblongata', region: 'central', type: 'brainstem',
    description: 'Lowest segment of the brainstem, continuous with the spinal cord. Holds the cardiac, respiratory, and vasomotor centres, plus the nuclei of CN IX, X, XI, and XII.' },
  { id: 'midbrain', name: 'Midbrain (mesencephalon)', region: 'central', type: 'brainstem',
    description: 'Upper brainstem segment between pons and diencephalon. Houses the cerebral peduncles, tectum (sup./inf. colliculi), red nucleus, substantia nigra, and the nuclei of CN III and IV.' },
  { id: 'red_nucleus', name: 'Red nucleus', region: 'central', type: 'brainstem',
    description: 'Rounded grey-matter nucleus in the midbrain tegmentum at the level of the superior colliculus. Origin of the rubrospinal tract and a relay in the cerebellar-motor loop.' },
  { id: 'superior_colliculus', name: 'Superior colliculus', region: 'central', type: 'brainstem',
    description: 'Upper pair of dorsal-midbrain bumps forming the visual tectum. Integrates visual, auditory, and somatosensory input to direct reflexive head and eye movements.' },
  { id: 'inferior_colliculus', name: 'Inferior colliculus', region: 'central', type: 'brainstem',
    description: 'Lower pair of dorsal-midbrain bumps. The principal midbrain auditory relay; projects via the brachium of the inferior colliculus to the medial geniculate body.' },
  { id: 'pyramid_of_medulla_oblongata', name: 'Pyramid of the medulla', region: 'central', type: 'brainstem',
    description: 'Pair of longitudinal ridges on the ventral medullary surface containing the corticospinal tracts. Most fibres decussate at the pyramidal decussation just before the spinal cord.' },
  { id: 'olive', name: 'Olive (inferior)', region: 'central', type: 'brainstem',
    description: 'Oval bulge on the lateral medulla containing the inferior olivary nucleus. Origin of the olivocerebellar climbing fibres that drive motor learning in the cerebellum.' },
  { id: 'aqueduct_of_midbrain', name: 'Cerebral aqueduct (of Sylvius)', region: 'central', type: 'ventricle',
    description: 'Narrow CSF channel through the midbrain connecting the third and fourth ventricles. Common site of obstructive hydrocephalus due to its tight calibre.' },

  // ── Cerebellum ─────────────────────────────────────────────────
  { id: 'flocculus', name: 'Flocculus', region: 'central', type: 'cerebellum',
    description: 'Small leaf-like lobule on the inferior cerebellar surface near CN VIII. Part of the vestibulocerebellum — controls balance and the vestibulo-ocular reflex.' },
  { id: 'tonsil_of_cerebellum', name: 'Cerebellar tonsil', region: 'central', type: 'cerebellum',
    description: 'Rounded lobule on the inferior cerebellar surface adjacent to the foramen magnum. Herniates downward through the foramen in raised-ICP states ("Chiari I" if congenital, "tonsillar herniation" if acquired).' },
  { id: 'culmen', name: 'Culmen (lobule V)', region: 'central', type: 'cerebellum',
    description: 'Highest point of the cerebellar vermis, between the central and primary fissures. Part of the spinocerebellum for limb coordination.' },
  { id: 'declive', name: 'Declive (lobule VI)', region: 'central', type: 'cerebellum',
    description: 'Vermal lobule just behind the primary fissure. Part of the spinocerebellum.' },
  { id: 'uvula_of_vermis', name: 'Uvula (lobule IX)', region: 'central', type: 'cerebellum',
    description: 'Vermal lobule just rostral to the nodule. Part of the vestibulocerebellum.' },
  { id: 'nodule_of_vermis', name: 'Nodule (lobule X)', region: 'central', type: 'cerebellum',
    description: 'Most caudal vermal lobule, opening into the fourth ventricle. With the flocculus forms the flocculonodular lobe — equilibrium and eye-movement control.' },
  { id: 'superior_cerebellar_peduncle', name: 'Superior cerebellar peduncle', region: 'central', type: 'cerebellum',
    description: 'Principal efferent pathway of the cerebellum to the contralateral red nucleus and ventral lateral thalamus. Carries dentatorubrothalamic fibres.' },

  // ── Spinal-cord tracts ─────────────────────────────────────────
  { id: 'lateral_corticospinal_tract', name: 'Lateral corticospinal tract', region: 'central', type: 'spinal_cord',
    description: 'Crossed descending motor tract in the lateral funiculus. Carries 80–90 % of corticospinal fibres after pyramidal decussation; controls fine voluntary movement of the contralateral limb.' },
  { id: 'anterior_corticospinal_tract', name: 'Anterior corticospinal tract', region: 'central', type: 'spinal_cord',
    description: 'Uncrossed descending motor tract in the anterior funiculus. Carries the 10–20 % of corticospinal fibres that bypass the pyramidal decussation; controls axial and proximal muscles.' },
  { id: 'lateral_spinothalamic_tract', name: 'Lateral spinothalamic tract', region: 'central', type: 'spinal_cord',
    description: 'Ascending sensory tract in the lateral funiculus. Carries pain and temperature from the contralateral body to the VPL thalamus.' },
  { id: 'anterior_spinothalamic_tract', name: 'Anterior spinothalamic tract', region: 'central', type: 'spinal_cord',
    description: 'Ascending sensory tract in the anterior funiculus. Carries crude touch and pressure from the contralateral body to the VPL thalamus.' },
  { id: 'gracile_fasciculus', name: 'Gracile fasciculus', region: 'central', type: 'spinal_cord',
    description: 'Medial portion of the dorsal column. Carries ipsilateral discriminative touch, vibration, and proprioception from the lower body to the gracile nucleus in the medulla.' },
  { id: 'cuneate_fasciculus', name: 'Cuneate fasciculus', region: 'central', type: 'spinal_cord',
    description: 'Lateral portion of the dorsal column (present above T6). Carries ipsilateral discriminative touch, vibration, and proprioception from the upper body to the cuneate nucleus.' },
  { id: 'rubrospinal_tract', name: 'Rubrospinal tract', region: 'central', type: 'spinal_cord',
    description: 'Descending motor tract from the red nucleus. Crosses immediately at the ventral tegmental decussation; modulates flexor tone of the contralateral upper limb.' },
  { id: 'anterior_spinocerebellar_tract', name: 'Anterior spinocerebellar tract', region: 'central', type: 'spinal_cord',
    description: 'Ascending unconscious proprioception from the lower limb. Crosses in the cord, re-crosses at the superior cerebellar peduncle to reach the cerebellum on the original side.' },
  { id: 'posterior_spinocerebellar_tract', name: 'Posterior spinocerebellar tract', region: 'central', type: 'spinal_cord',
    description: 'Ascending ipsilateral unconscious proprioception from the lower limb via Clarke\'s nucleus. Reaches the cerebellum via the inferior cerebellar peduncle.' },

  // ── Ventricles ─────────────────────────────────────────────────
  { id: 'lateral_ventricle', name: 'Lateral ventricle', region: 'central', type: 'ventricle',
    description: 'C-shaped CSF cavity inside each hemisphere — a frontal/anterior horn, body, occipital/posterior horn, and temporal/inferior horn. Communicates with the third ventricle via the interventricular foramen of Monro.' },
  { id: 'fourth_ventricle', name: 'Fourth ventricle', region: 'central', type: 'ventricle',
    description: 'Tent-shaped CSF cavity between the brainstem and cerebellum. CSF exits via the foramina of Magendie (median) and Luschka (lateral) into the subarachnoid space.' },
  { id: 'choroid_plexus', name: 'Choroid plexus', region: 'central', type: 'ventricle',
    description: 'Tufts of capillaries covered by modified ependyma in each ventricle. Produces roughly 500 mL of CSF per day; CSF circulates through the ventricular system into the subarachnoid space.' },
  { id: 'falx_cerebri', name: 'Falx cerebri', region: 'central', type: 'meninges',
    description: 'Sickle-shaped dural reflection in the longitudinal fissure between the cerebral hemispheres. Contains the superior and inferior sagittal sinuses along its margins.' },

  // ── Cranial nerves (named branches & remaining headlines) ──────
  { id: 'oculomotor_nerve_iii', name: 'Oculomotor nerve (CN III)', region: 'cranial', type: 'cranial_nerve',
    description: 'Innervates four of the six extraocular muscles plus the levator palpebrae superioris, and carries parasympathetics to the sphincter pupillae and ciliary muscle. Palsy causes a "down-and-out" eye with ptosis and mydriasis.' },
  { id: 'trochlear_nerve_iv', name: 'Trochlear nerve (CN IV)', region: 'cranial', type: 'cranial_nerve',
    description: 'Innervates only the superior oblique muscle. The only cranial nerve to emerge from the dorsal brainstem and the only one to fully decussate; palsy causes vertical diplopia worsened by looking down (e.g. descending stairs).' },
  { id: 'trigeminal_nerve_v', name: 'Trigeminal nerve (CN V)', region: 'cranial', type: 'cranial_nerve',
    description: 'Largest cranial nerve; three divisions (ophthalmic V1, maxillary V2, mandibular V3) give general sensation to the face and motor supply to the muscles of mastication.' },
  { id: 'ophthalmic_nerve', name: 'Ophthalmic nerve (CN V1)', region: 'cranial', type: 'cranial_nerve',
    description: 'First trigeminal division. Sensation from the forehead, scalp to the vertex, upper eyelid, dorsum of the nose, cornea, and dura of the anterior cranial fossa. Exits via the superior orbital fissure.' },
  { id: 'maxillary_nerve', name: 'Maxillary nerve (CN V2)', region: 'cranial', type: 'cranial_nerve',
    description: 'Second trigeminal division. Sensation from the lower eyelid, cheek, lateral nose, upper lip, upper teeth, palate, and maxillary sinus. Exits via the foramen rotundum into the pterygopalatine fossa.' },
  { id: 'anterior_division_of_mandibular_nerve', name: 'Anterior division of mandibular nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Predominantly motor branch of V3 to the muscles of mastication (masseter, temporalis, lateral and medial pterygoids) plus a small sensory contribution via the buccal nerve.' },
  { id: 'posterior_division_of_mandibular_nerve', name: 'Posterior division of mandibular nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Predominantly sensory branch of V3 — auriculotemporal, lingual, and inferior alveolar nerves. Supplies the lower face, mandibular gingiva, lower teeth, anterior two-thirds of the tongue, and TMJ.' },
  { id: 'inferior_alveolar_nerve', name: 'Inferior alveolar nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Largest branch of V3. Enters the mandibular foramen, supplies the lower teeth and gingiva, and emerges as the mental nerve to the chin and lower lip. The block target for routine dentistry.' },
  { id: 'lingual_nerve', name: 'Lingual nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Sensory branch of V3 to the anterior two-thirds of the tongue and the floor of the mouth. Carries the chorda tympani fibres for taste and parasympathetics to the submandibular and sublingual glands.' },
  { id: 'buccal_nerve', name: 'Buccal nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Small sensory branch of the anterior division of V3. Crosses the masseter to supply the skin of the cheek and the buccal mucosa — distinct from the motor buccal branch of CN VII.' },
  { id: 'mental_nerve', name: 'Mental nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Terminal branch of the inferior alveolar nerve exiting the mental foramen. Sensation to the chin and lower lip.' },
  { id: 'chorda_tympani', name: 'Chorda tympani', region: 'cranial', type: 'cranial_nerve',
    description: 'Branch of CN VII that traverses the middle ear between the malleus and incus. Carries taste from the anterior two-thirds of the tongue (joining the lingual nerve) and parasympathetics to the submandibular and sublingual glands.' },
  { id: 'abducens_nerve_vi', name: 'Abducens nerve (CN VI)', region: 'cranial', type: 'cranial_nerve',
    description: 'Innervates the lateral rectus muscle. Has the longest intracranial course of any cranial nerve; palsy causes a medially deviated eye with horizontal diplopia worse on looking toward the affected side.' },
  { id: 'facial_nerve_vii', name: 'Facial nerve (CN VII)', region: 'cranial', type: 'cranial_nerve',
    description: 'Mixed nerve — motor to the muscles of facial expression, parasympathetic to the lacrimal/submandibular/sublingual glands, taste from anterior two-thirds of tongue, sensation from external ear. Palsy = Bell\'s palsy or stroke pattern.' },
  { id: 'vestibulocochlear_nerve_viii', name: 'Vestibulocochlear nerve (CN VIII)', region: 'cranial', type: 'cranial_nerve',
    description: 'Pure sensory nerve with two divisions — cochlear (hearing) and vestibular (balance). Travels with CN VII through the internal acoustic meatus.' },
  { id: 'cochlear_nerve', name: 'Cochlear nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Auditory division of CN VIII. Carries afferents from the spiral organ of Corti in the cochlea to the cochlear nuclei in the dorsolateral medulla.' },
  { id: 'vestibular_nerve', name: 'Vestibular nerve', region: 'cranial', type: 'cranial_nerve',
    description: 'Balance division of CN VIII. Carries afferents from the semicircular canals, utricle, and saccule to the vestibular nuclei in the floor of the fourth ventricle.' },
  { id: 'glossopharyngeal_nerve_ix', name: 'Glossopharyngeal nerve (CN IX)', region: 'cranial', type: 'cranial_nerve',
    description: 'Mixed nerve. Motor to stylopharyngeus, parasympathetic to the parotid, taste from posterior third of tongue, general sensation from oropharynx and middle ear, and baroreceptor afferents from the carotid sinus.' },
  { id: 'vagus_nerve_x', name: 'Vagus nerve (CN X)', region: 'cranial', type: 'cranial_nerve',
    description: 'Longest cranial nerve; carries parasympathetic supply to thoracic and abdominal viscera (to the splenic flexure), motor to pharynx and larynx, and visceral sensation. Branches include superior laryngeal and recurrent laryngeal nerves.' },
  { id: 'hypoglossal_nerve_xii', name: 'Hypoglossal nerve (CN XII)', region: 'cranial', type: 'cranial_nerve',
    description: 'Pure motor nerve to the intrinsic and extrinsic muscles of the tongue (except palatoglossus). Lower-motor-neuron palsy deviates the protruded tongue toward the lesion.' },

  // ── Peripheral nerves — upper limb ─────────────────────────────
  { id: 'median_nerve', name: 'Median nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Formed from medial + lateral cords of the brachial plexus (C5–T1). Innervates most flexors of the forearm, thenar muscles, and lateral two lumbricals; sensation to the lateral palm. Compressed at the wrist = carpal tunnel syndrome.' },
  { id: 'ulnar_nerve', name: 'Ulnar nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the medial cord (C8, T1). Innervates the medial 1.5 fingers\' worth of intrinsic hand muscles plus FCU and the medial half of FDP; sensation to the medial 1.5 fingers. "Funny bone" entrapment behind the medial epicondyle.' },
  { id: 'radial_nerve', name: 'Radial nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the posterior cord (C5–T1). Motor to all extensors of the arm and forearm (triceps, brachioradialis, wrist and finger extensors), plus sensation to the posterior arm/forearm and dorsum of the lateral hand. Palsy = wrist drop.' },
  { id: 'axillary_nerve', name: 'Axillary nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the posterior cord (C5, C6). Innervates the deltoid and teres minor; cutaneous to the "regimental badge" patch over the deltoid. Vulnerable in anterior shoulder dislocation and surgical-neck humerus fractures.' },
  { id: 'musculocutaneous_nerve', name: 'Musculocutaneous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the lateral cord (C5, C6, C7). Pierces coracobrachialis and innervates the anterior compartment of the arm (biceps, brachialis, coracobrachialis); continues as the lateral cutaneous nerve of the forearm.' },
  { id: 'suprascapular_nerve', name: 'Suprascapular nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the superior trunk of the brachial plexus (C5, C6). Innervates supraspinatus and infraspinatus; commonly entrapped at the suprascapular notch.' },
  { id: 'long_thoracic_nerve', name: 'Long thoracic nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the roots C5, C6, C7. Innervates serratus anterior. Injury causes scapular winging.' },
  { id: 'thoracodorsal_nerve', name: 'Thoracodorsal nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the posterior cord (C6–C8). Innervates latissimus dorsi.' },
  { id: 'dorsal_scapular_nerve', name: 'Dorsal scapular nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the C5 root. Innervates rhomboids major and minor and levator scapulae; injury causes winging with the inferior scapular angle lateralised.' },
  { id: 'lateral_pectoral_nerve', name: 'Lateral pectoral nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the lateral cord (C5–C7). Innervates pectoralis major (clavicular head primarily).' },
  { id: 'medial_pectoral_nerve', name: 'Medial pectoral nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the medial cord (C8, T1). Innervates pectoralis minor and the sternal head of pectoralis major.' },
  { id: 'superior_subscapular_nerve', name: 'Superior subscapular nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the posterior cord (C5, C6). Innervates the upper part of subscapularis.' },
  { id: 'inferior_subscapular_nerve', name: 'Inferior subscapular nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the posterior cord (C5, C6). Innervates the lower part of subscapularis and teres major.' },
  { id: 'lateral_antebrachial_cutaneous_nerve', name: 'Lateral antebrachial cutaneous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Terminal cutaneous continuation of the musculocutaneous nerve. Sensation to the lateral aspect of the forearm.' },
  { id: 'medial_antebrachial_cutaneous_nerve', name: 'Medial antebrachial cutaneous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the medial cord (C8, T1). Sensation to the medial aspect of the forearm.' },
  { id: 'medial_brachial_cutaneous_nerve', name: 'Medial brachial cutaneous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the medial cord (T1). Sensation to the medial aspect of the arm.' },
  { id: 'superior_trunk_of_brachial_plexus', name: 'Superior trunk of brachial plexus', region: 'peripheral', type: 'plexus',
    description: 'Formed from C5 and C6 roots. Traumatic stretch (e.g. shoulder dystocia) → Erb–Duchenne "waiter\'s tip" palsy.' },
  { id: 'middle_trunk_of_brachial_plexus', name: 'Middle trunk of brachial plexus', region: 'peripheral', type: 'plexus',
    description: 'Continuation of the C7 root. Crosses the first rib behind the subclavian artery to enter the axilla.' },
  { id: 'inferior_trunk_of_brachial_plexus', name: 'Inferior trunk of brachial plexus', region: 'peripheral', type: 'plexus',
    description: 'Formed from C8 and T1 roots. Traumatic stretch → Klumpke palsy with "claw hand" and possible Horner syndrome from injury to T1 sympathetics.' },
  { id: 'posterior_cord_of_brachial_plexus', name: 'Posterior cord of brachial plexus', region: 'peripheral', type: 'plexus',
    description: 'Formed by the posterior divisions of all three trunks. Gives rise to the axillary and radial nerves plus the upper/lower subscapular and thoracodorsal nerves.' },
  { id: 'roots_of_brachial_plexus', name: 'Roots of brachial plexus', region: 'peripheral', type: 'plexus',
    description: 'Ventral rami of C5–T1 emerging between the scalene muscles. Reorganise into trunks → divisions → cords → branches as they pass into the axilla.' },

  // ── Peripheral nerves — lower limb ─────────────────────────────
  { id: 'femoral_nerve', name: 'Femoral nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the lumbar plexus (L2–L4). Innervates the anterior compartment of the thigh (quadriceps, sartorius, pectineus); cutaneous to the anteromedial thigh and (as the saphenous nerve) the medial leg and foot.' },
  { id: 'obturator_nerve', name: 'Obturator nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From the lumbar plexus (L2–L4). Innervates the medial compartment of the thigh (adductors and gracilis); cutaneous to the medial thigh.' },
  { id: 'sciatic_nerve', name: 'Sciatic nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Largest nerve in the body, from the sacral plexus (L4–S3). Exits the pelvis through the greater sciatic foramen below piriformis; supplies the posterior thigh muscles before bifurcating into tibial and common fibular nerves.' },
  { id: 'tibial_nerve', name: 'Tibial nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Medial terminal branch of the sciatic. Innervates the posterior compartment of the leg and (via plantar branches) the intrinsic muscles of the sole.' },
  { id: 'common_fibular_nerve', name: 'Common fibular (peroneal) nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Lateral terminal branch of the sciatic. Wraps around the neck of the fibula (vulnerable to compression) and splits into superficial (lateral compartment) and deep (anterior compartment) fibular nerves. Injury → foot drop.' },
  { id: 'superficial_fibular_nerve', name: 'Superficial fibular nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Innervates the lateral compartment of the leg (fibularis longus and brevis); cutaneous to most of the dorsum of the foot.' },
  { id: 'deep_fibular_nerve', name: 'Deep fibular nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Innervates the anterior compartment of the leg (tibialis anterior, EHL, EDL, fibularis tertius) and extensor digitorum brevis; cutaneous to the first interdigital cleft of the foot.' },
  { id: 'saphenous_nerve', name: 'Saphenous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Largest cutaneous branch of the femoral nerve. Pure sensory to the medial side of the leg, ankle, and medial foot.' },
  { id: 'sural_nerve', name: 'Sural nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Cutaneous nerve from contributions of the tibial and common fibular nerves. Sensation to the posterolateral leg and lateral foot. Frequently harvested for nerve grafts and sural-nerve biopsy.' },
  { id: 'medial_plantar_nerve', name: 'Medial plantar nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Larger terminal branch of the tibial nerve in the foot. Motor to abductor hallucis, FDB, FHB, and 1st lumbrical; sensation to the medial 3.5 toes — the foot equivalent of the median nerve.' },
  { id: 'lateral_plantar_nerve', name: 'Lateral plantar nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'Smaller terminal branch of the tibial nerve. Motor to most intrinsic foot muscles; sensation to the lateral 1.5 toes — the foot equivalent of the ulnar nerve.' },
  { id: 'pudendal_nerve', name: 'Pudendal nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From sacral plexus (S2–S4). Exits through the greater sciatic foramen, hooks around the ischial spine, and re-enters through the lesser sciatic foramen via the pudendal canal. Motor to the external urethral and anal sphincters; sensation to the perineum and external genitalia.' },
  { id: 'superior_gluteal_nerve', name: 'Superior gluteal nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From sacral plexus (L4–S1). Innervates gluteus medius, gluteus minimus, and tensor fasciae latae. Injury → Trendelenburg gait.' },
  { id: 'lateral_femoral_cutaneous_nerve', name: 'Lateral femoral cutaneous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From lumbar plexus (L2, L3). Sensation to the lateral thigh; entrapment beneath the inguinal ligament → meralgia paresthetica.' },
  { id: 'posterior_femoral_cutaneous_nerve', name: 'Posterior femoral cutaneous nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From sacral plexus (S1–S3). Sensation to the posterior thigh and adjacent gluteal and perineal skin.' },
  { id: 'genitofemoral_nerve', name: 'Genitofemoral nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From lumbar plexus (L1, L2). Pierces psoas major; femoral branch to upper anterior thigh skin, genital branch via the inguinal canal to cremaster (cremasteric reflex) and scrotum/labia majora.' },
  { id: 'iliohypogastric_nerve', name: 'Iliohypogastric nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From lumbar plexus (L1). Motor to internal oblique and transversus abdominis; cutaneous to the suprapubic and gluteal regions.' },
  { id: 'ilio_inguinal_nerve', name: 'Ilio-inguinal nerve', region: 'peripheral', type: 'peripheral_nerve',
    description: 'From lumbar plexus (L1). Travels through the inguinal canal; sensation to the proximal medial thigh and to the anterior scrotum or labia majora. Vulnerable in hernia repair.' },

  // ── Spinal nerves & roots ──────────────────────────────────────
  { id: 'cauda_equina', name: 'Cauda equina', region: 'peripheral', type: 'spinal_nerve',
    description: 'Bundle of lumbar, sacral, and coccygeal spinal nerve roots descending below the conus medullaris (L1–L2) within the dural sac. Cauda equina syndrome from a central disc prolapse is a surgical emergency.' },
  { id: 'anterior_root_of_spinal_nerve', name: 'Anterior (ventral) root of spinal nerve', region: 'peripheral', type: 'spinal_nerve',
    description: 'Motor (efferent) rootlet emerging from the anterolateral cord. Carries somatic motor and preganglionic autonomic fibres out of the cord.' },
  { id: 'posterior_root_of_spinal_nerve', name: 'Posterior (dorsal) root of spinal nerve', region: 'peripheral', type: 'spinal_nerve',
    description: 'Sensory (afferent) rootlet entering the posterolateral cord. Cell bodies sit in the dorsal-root ganglion just outside the cord.' },
  { id: 'spinal_ganglion', name: 'Spinal (dorsal-root) ganglion', region: 'peripheral', type: 'ganglion',
    description: 'Enlargement of the posterior root in the intervertebral foramen, housing the pseudounipolar cell bodies of primary sensory neurons. Site of varicella-zoster latency and reactivation (shingles).' },
  { id: 'intercostal_nerves', name: 'Intercostal nerves', region: 'peripheral', type: 'spinal_nerve',
    description: 'Anterior rami of T1–T11 spinal nerves running in the costal groove between innermost and internal intercostal muscles. Motor to intercostal muscles, cutaneous to the chest and abdominal wall in dermatomal strips.' },

  // ── Autonomic ──────────────────────────────────────────────────
  { id: 'sympathetic_trunk', name: 'Sympathetic trunk', region: 'peripheral', type: 'autonomic',
    description: 'Paravertebral ganglionated chain running from the base of the skull to the coccyx, lateral to the vertebral bodies. Provides the postganglionic sympathetic outflow to all body regions.' },
  { id: 'ganglia_of_sympathetic_trunk', name: 'Sympathetic chain ganglia', region: 'peripheral', type: 'ganglion',
    description: 'Beaded swellings along the sympathetic trunk where preganglionic fibres from T1–L2 synapse with postganglionic neurons. The superior cervical ganglion supplies pupillary dilation, eyelid elevation, and facial sweating.' },
  { id: 'sympathetic_nerves', name: 'Sympathetic branches', region: 'peripheral', type: 'autonomic',
    description: 'Postganglionic grey rami communicantes and visceral splanchnic branches arising from the sympathetic trunk. Carry vasomotor, sudomotor, and pilomotor fibres to body wall and viscera.' },

  // ── Special senses — eye accessory structures ──────────────────
  { id: 'lacrimal_sac', name: 'Lacrimal sac', region: 'sense', type: 'eye',
    description: 'Dilated upper end of the nasolacrimal duct, in the lacrimal fossa of the medial orbital wall. Collects tears from the lacrimal canaliculi.' },
  { id: 'lacrimal_canaliculus', name: 'Lacrimal canaliculus', region: 'sense', type: 'eye',
    description: 'Short channel from each lacrimal punctum (medial eyelid margin) to the lacrimal sac. The upper and lower canaliculi commonly join to form a common canaliculus before entering the sac.' },
  { id: 'nasolacrimal_duct', name: 'Nasolacrimal duct', region: 'sense', type: 'eye',
    description: 'Drains tears from the lacrimal sac into the inferior meatus of the nose under the inferior nasal concha. Congenital blockage at its inferior end causes neonatal dacryocystitis.' },
  { id: 'anterior_chamber_of_eyeball', name: 'Anterior chamber of the eyeball', region: 'sense', type: 'eye',
    description: 'Aqueous-humour-filled space between the cornea and the iris. Aqueous drains at the iridocorneal angle via the trabecular meshwork and canal of Schlemm; obstruction → glaucoma.' },
  { id: 'posterior_chamber_of_eyeball', name: 'Posterior chamber of the eyeball', region: 'sense', type: 'eye',
    description: 'Narrow aqueous-humour-filled space between the iris and the lens. The ciliary body epithelium secretes aqueous into this chamber, from where it flows through the pupil into the anterior chamber.' },
  { id: 'zonular_fibres', name: 'Zonular fibres (suspensory ligament of the lens)', region: 'sense', type: 'eye',
    description: 'Fine fibres of fibrillin-1 that suspend the lens from the ciliary body. Ciliary muscle contraction releases zonular tension, allowing the lens to round up for near vision (accommodation).' },
  { id: 'suspensory_ligament_of_eyeball', name: 'Suspensory ligament of the eyeball (Lockwood)', region: 'sense', type: 'eye',
    description: 'Hammock of fascia under the eyeball formed by fusion of the inferior rectus and oblique sheaths. Supports the globe within the orbit.' },
];

// ─── LOOKUP MAP ─────────────────────────────────────────────────────
//
// Built once at module load; runtime read is O(1). Keys are slugs as
// `slugifyName` would emit them; values are the full `NervousData`
// records above.
const NERVOUS_BY_ID = new Map<string, NervousData>(
  ALL_NERVOUS.map((n) => [n.id, n]),
);

/** The entry about a part. Most cover both sides: "fornix_l" finds "fornix". */
export function getNervousById(id: string): NervousData | undefined {
  return NERVOUS_BY_ID.get(id) ?? NERVOUS_BY_ID.get(id.replace(/_[lr]$/, ''));
}

// Convenience: list every curated id for a given region — used by the
// info-panel's "Browse by region" dropdown.
export function getNervousIdsByRegion(region: NervousRegion): string[] {
  return ALL_NERVOUS.filter((n) => n.region === region).map((n) => n.id);
}
