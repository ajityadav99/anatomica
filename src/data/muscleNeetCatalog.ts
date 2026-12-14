/**
 * ANATOMICA — NEET-high-yield muscle catalog (Phase 2.1).
 *
 * This is a SEPARATE catalog from `muscleMetadata.ts`, which still holds the
 * procedural capsule proxy data used by the trunk / head-neck renderer. This
 * file is optimised for the MuscleInfoPanel UI: each entry describes ONE
 * named muscle, carries NEET-focused study facts, and maps to all of the
 * mesh slug ids produced by `MuscularSystem.tsx`'s `slugifyName()` that
 * belong to that muscle (multiple heads + `_r`/`_l` variants).
 *
 * Fact sources: Gray's Anatomy, BD Chaurasia's Human Anatomy, Moore's
 * Clinically Oriented Anatomy. NEET tips prioritise single-sentence points
 * that commonly appear as MCQ distractors (nerve supplies, key actions,
 * palsies, clinical relations).
 */
import type { QuizQuestion } from './boneMetadata';

export type MuscleRegion = 'head_neck' | 'trunk' | 'upper_limb' | 'lower_limb';

/** Functional/anatomical grouping used by the side-panel "grouped by" view. */
export type MuscleGroup =
  // Upper limb
  | 'Pectoral girdle'
  | 'Rotator cuff'
  | 'Arm — flexors'
  | 'Arm — extensors'
  | 'Forearm — flexors'
  | 'Forearm — extensors'
  // Lower limb
  | 'Gluteal region'
  | 'Hip — iliopsoas'
  | 'Thigh — anterior'
  | 'Thigh — medial (adductors)'
  | 'Thigh — posterior (hamstrings)'
  | 'Leg — posterior (calf)'
  | 'Leg — anterior'
  | 'Leg — lateral'
  // Trunk
  | 'Respiratory'
  | 'Anterior abdominal wall'
  | 'Posterior abdominal wall'
  | 'Deep back'
  // Head & neck
  | 'Muscles of mastication'
  | 'Muscles of facial expression'
  | 'Muscles of the neck'
  | 'Suprahyoid muscles'
  | 'Infrahyoid muscles'
  | 'Extrinsic tongue muscles';

export interface NeetMuscle {
  id: string;
  name: string;
  latin: string;
  region: MuscleRegion;
  group: MuscleGroup;
  origin: string;
  insertion: string;
  action: string;
  nerve: string;
  bloodSupply?: string;
  clinicalNotes?: string;
  neetTips?: string;
  quiz?: QuizQuestion[];
  /** Mesh slug ids (output of `slugifyName`) that belong to this muscle. */
  meshIds: string[];
}

// Helper: generate `_r` + `_l` variants from a base slug. For bilateral
// muscles the GLB only ships `.r` but MuscularSystem mirrors it at runtime,
// so both sides need to be listed for panel lookup.
const rl = (base: string) => [`${base}_r`, `${base}_l`];

export const NEET_MUSCLES: NeetMuscle[] = [
  // ─── UPPER LIMB — PECTORAL GIRDLE ─────────────────────────────────
  {
    id: 'trapezius',
    name: 'Trapezius',
    latin: 'Musculus trapezius',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'External occipital protuberance, ligamentum nuchae, spines of C7–T12',
    insertion: 'Lateral third of clavicle, acromion, spine of scapula',
    action: 'Elevates, retracts and rotates scapula; upper fibres elevate, middle retract, lower depress',
    nerve: 'Spinal accessory nerve (CN XI) — motor; C3–C4 — proprioception',
    bloodSupply: 'Transverse cervical & superficial cervical arteries',
    clinicalNotes:
      'Spinal accessory nerve damage (e.g. posterior triangle surgery) causes shoulder droop and winging of scapula with arm abduction.',
    neetTips:
      'Only upper-limb girdle muscle NOT supplied by brachial plexus — innervated by CN XI. Superficial to rhomboids and levator scapulae.',
    meshIds: [
      ...rl('trapezius_muscle'),
      ...rl('ascending_part_of_trapezius_muscle'),
      ...rl('descending_part_of_trapezius_muscle'),
      ...rl('transverse_part_of_trapezius_muscle'),
    ],
  },
  {
    id: 'latissimus_dorsi',
    name: 'Latissimus dorsi',
    latin: 'Musculus latissimus dorsi',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Spines of T7–L5 & thoracolumbar fascia, iliac crest, lower 3–4 ribs, inferior angle of scapula',
    insertion: 'Floor of intertubercular (bicipital) groove of humerus',
    action: 'Adduction, extension and medial rotation of arm — the "climber\'s muscle"',
    nerve: 'Thoracodorsal nerve (C6, C7, C8) — posterior cord of brachial plexus',
    clinicalNotes:
      'Used in latissimus-dorsi myocutaneous flap for breast reconstruction.',
    neetTips:
      '"Lady between two Majors" — latissimus dorsi forms the posterior axillary fold along with teres major.',
    meshIds: rl('latissimus_dorsi'),
  },
  {
    id: 'pectoralis_major',
    name: 'Pectoralis major',
    latin: 'Musculus pectoralis major',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Clavicular head — medial half of clavicle; Sternocostal head — sternum and costal cartilages 1–6; Abdominal head — aponeurosis of external oblique',
    insertion: 'Lateral lip of intertubercular groove of humerus',
    action: 'Flexion, adduction and medial rotation of arm; clavicular head assists flexion, sternocostal head extends the flexed arm',
    nerve: 'Medial and lateral pectoral nerves (C5–T1)',
    clinicalNotes:
      'Forms anterior axillary fold. Absence (Poland syndrome) is a classic exam point.',
    neetTips:
      'Clavicular head = flexion; sternocostal head = extension from flexed position. Nerve = BOTH pectoral nerves (medial + lateral).',
    meshIds: [
      ...rl('pectoralis_major'),
      ...rl('clavicular_head_of_pectoralis_major_muscle'),
      ...rl('sternocostal_head_of_pectoralis_major_muscle'),
      ...rl('abdominal_head_of_pectoralis_major_muscle'),
    ],
  },
  {
    id: 'pectoralis_minor',
    name: 'Pectoralis minor',
    latin: 'Musculus pectoralis minor',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: '3rd–5th ribs near costal cartilages',
    insertion: 'Coracoid process of scapula',
    action: 'Stabilises scapula (protracts and depresses) against thoracic wall; accessory muscle of inspiration',
    nerve: 'Medial pectoral nerve (C8, T1)',
    clinicalNotes:
      'Landmark for axillary-artery division into three parts (above, behind, below the muscle).',
    neetTips:
      'Axillary artery is divided by pectoralis minor into 3 parts: 1 branch, 2 branches, 3 branches respectively.',
    meshIds: rl('pectoralis_minor_muscle'),
  },
  {
    id: 'serratus_anterior',
    name: 'Serratus anterior',
    latin: 'Musculus serratus anterior',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Outer surfaces of upper 8–9 ribs',
    insertion: 'Costal (anterior) surface of medial border of scapula',
    action: 'Protracts and rotates scapula superiorly; holds scapula against thoracic wall — the "boxer\'s muscle"',
    nerve: 'Long thoracic nerve (C5, C6, C7)',
    clinicalNotes:
      'Long thoracic nerve injury (mastectomy, stab wound) → winging of scapula.',
    neetTips:
      'Winging of scapula = long thoracic nerve palsy = serratus anterior weakness. Nerve roots C5,6,7 — "wings of heaven" (C5,6,7).',
    meshIds: rl('serratus_anterior_muscle'),
  },
  {
    id: 'rhomboid_major',
    name: 'Rhomboid major',
    latin: 'Musculus rhomboideus major',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Spines of T2–T5',
    insertion: 'Medial border of scapula below spine',
    action: 'Retracts and rotates scapula downwards',
    nerve: 'Dorsal scapular nerve (C5)',
    neetTips:
      'Dorsal scapular nerve — a branch of C5 root, NOT part of main brachial plexus trunks. Same nerve supplies levator scapulae.',
    meshIds: rl('rhomboid_major_muscle'),
  },
  {
    id: 'rhomboid_minor',
    name: 'Rhomboid minor',
    latin: 'Musculus rhomboideus minor',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Ligamentum nuchae, spines of C7 & T1',
    insertion: 'Medial border of scapula at root of spine',
    action: 'Retracts scapula',
    nerve: 'Dorsal scapular nerve (C5)',
    meshIds: rl('rhomboid_minor_muscle'),
  },
  {
    id: 'levator_scapulae',
    name: 'Levator scapulae',
    latin: 'Musculus levator scapulae',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Transverse processes of C1–C4',
    insertion: 'Medial border of scapula above spine',
    action: 'Elevates scapula and rotates it inferiorly',
    nerve: 'Dorsal scapular (C5) & direct branches from C3, C4',
    meshIds: rl('levator_scapulae'),
  },

  // ─── UPPER LIMB — ROTATOR CUFF ─────────────────────────────────
  {
    id: 'supraspinatus',
    name: 'Supraspinatus',
    latin: 'Musculus supraspinatus',
    region: 'upper_limb',
    group: 'Rotator cuff',
    origin: 'Supraspinous fossa of scapula',
    insertion: 'Greater tubercle of humerus (highest facet)',
    action: 'Initiates the first 15° of arm abduction; stabilises humeral head',
    nerve: 'Suprascapular nerve (C5, C6)',
    clinicalNotes:
      'Most common rotator-cuff tendon to tear (avascular "critical zone" near insertion). Painful arc 60°–120°.',
    neetTips:
      'Supraspinatus initiates abduction (0–15°). Beyond 15°, deltoid takes over. Most commonly injured rotator-cuff muscle.',
    quiz: [
      {
        question: 'Which muscle initiates abduction of the arm?',
        options: ['Deltoid', 'Supraspinatus', 'Infraspinatus', 'Teres minor'],
        correctIndex: 1,
        explanation:
          'Supraspinatus initiates the first 15° of abduction; deltoid continues from there up to 90°.',
      },
    ],
    meshIds: rl('supraspinatus_muscle'),
  },
  {
    id: 'infraspinatus',
    name: 'Infraspinatus',
    latin: 'Musculus infraspinatus',
    region: 'upper_limb',
    group: 'Rotator cuff',
    origin: 'Infraspinous fossa of scapula',
    insertion: 'Greater tubercle of humerus (middle facet)',
    action: 'Lateral (external) rotation of arm',
    nerve: 'Suprascapular nerve (C5, C6)',
    neetTips:
      'Suprascapular nerve passes through the suprascapular notch (above the ligament) and spinoglenoid notch (below) — two common sites of entrapment.',
    meshIds: rl('infraspinatus_muscle'),
  },
  {
    id: 'teres_minor',
    name: 'Teres minor',
    latin: 'Musculus teres minor',
    region: 'upper_limb',
    group: 'Rotator cuff',
    origin: 'Upper lateral border of scapula',
    insertion: 'Greater tubercle of humerus (lowest facet)',
    action: 'Lateral rotation and adduction of arm',
    nerve: 'Axillary nerve (C5, C6)',
    neetTips:
      'Only rotator-cuff muscle NOT supplied by suprascapular or subscapular nerve — supplied by axillary nerve.',
    meshIds: rl('teres_minor_muscle'),
  },
  {
    id: 'subscapularis',
    name: 'Subscapularis',
    latin: 'Musculus subscapularis',
    region: 'upper_limb',
    group: 'Rotator cuff',
    origin: 'Subscapular fossa (anterior surface of scapula)',
    insertion: 'Lesser tubercle of humerus',
    action: 'Medial (internal) rotation of arm; stabilises shoulder joint',
    nerve: 'Upper & lower subscapular nerves (C5, C6)',
    neetTips:
      'Only rotator-cuff muscle inserting on LESSER tubercle. Only cuff muscle that does medial rotation.',
    meshIds: rl('subscapularis_muscle'),
  },
  {
    id: 'teres_major',
    name: 'Teres major',
    latin: 'Musculus teres major',
    region: 'upper_limb',
    group: 'Rotator cuff',
    origin: 'Inferior angle / lower lateral border of scapula',
    insertion: 'Medial lip of intertubercular groove of humerus',
    action: 'Adducts and medially rotates arm',
    nerve: 'Lower subscapular nerve (C5, C6)',
    neetTips:
      '"Lady (Lat) between two Majors": pectoralis major inserts on lateral lip, teres major on medial lip, latissimus dorsi on the floor of the intertubercular groove.',
    meshIds: rl('teres_major_muscle'),
  },
  {
    id: 'deltoid',
    name: 'Deltoid',
    latin: 'Musculus deltoideus',
    region: 'upper_limb',
    group: 'Pectoral girdle',
    origin: 'Lateral third of clavicle, acromion, spine of scapula',
    insertion: 'Deltoid tuberosity of humerus',
    action: 'Major abductor of arm (15°–90°); anterior fibres flex & medially rotate; posterior fibres extend & laterally rotate',
    nerve: 'Axillary nerve (C5, C6)',
    clinicalNotes:
      'Axillary nerve injury (surgical neck fracture, shoulder dislocation) → deltoid paralysis + loss of sensation over "regimental badge" area.',
    neetTips:
      'Abduction: 0–15° supraspinatus, 15–90° deltoid, beyond 90° trapezius + serratus anterior rotate scapula. IM injection site = deltoid (avoid axillary nerve).',
    meshIds: [
      ...rl('deltoid_muscle'),
      ...rl('acromial_part_of_deltoid_muscle'),
      ...rl('clavicular_part_of_deltoid_muscle'),
      ...rl('spinal_part_of_deltoid_muscle'),
    ],
  },

  // ─── UPPER LIMB — ARM ─────────────────────────────────────────
  {
    id: 'biceps_brachii',
    name: 'Biceps brachii',
    latin: 'Musculus biceps brachii',
    region: 'upper_limb',
    group: 'Arm — flexors',
    origin: 'Long head — supraglenoid tubercle; Short head — coracoid process of scapula',
    insertion: 'Radial tuberosity & bicipital aponeurosis into deep fascia of forearm',
    action: 'Powerful supinator of forearm (with forearm flexed); flexor of elbow; weak flexor of shoulder',
    nerve: 'Musculocutaneous nerve (C5, C6)',
    clinicalNotes:
      'Biceps tendon reflex tests C5–C6. Rupture of long head = "Popeye sign".',
    neetTips:
      'Biceps = best SUPINATOR (stronger than supinator muscle itself) — acts like "putting in a screw with the right hand". Tendon reflex → C5,6.',
    quiz: [
      {
        question: 'The most powerful supinator of the forearm is:',
        options: ['Supinator', 'Biceps brachii', 'Brachioradialis', 'Pronator teres'],
        correctIndex: 1,
        explanation:
          'Biceps brachii — especially when the elbow is flexed — is the strongest supinator.',
      },
    ],
    meshIds: [
      ...rl('long_head_of_biceps_brachii'),
      ...rl('short_head_of_biceps_brachii'),
      ...rl('common_tendon_of_biceps_brachii'),
      ...rl('bicipital_aponeurosis'),
    ],
  },
  {
    id: 'brachialis',
    name: 'Brachialis',
    latin: 'Musculus brachialis',
    region: 'upper_limb',
    group: 'Arm — flexors',
    origin: 'Anterior surface of lower half of humerus',
    insertion: 'Coronoid process & tuberosity of ulna',
    action: 'Chief flexor of elbow joint (regardless of forearm position)',
    nerve: 'Musculocutaneous nerve (C5, C6) — lateral part also by radial nerve',
    neetTips:
      'Dual nerve supply: lateral part by radial n, rest by musculocutaneous n. The "workhorse" flexor of the elbow.',
    meshIds: rl('brachialis_muscle'),
  },
  {
    id: 'coracobrachialis',
    name: 'Coracobrachialis',
    latin: 'Musculus coracobrachialis',
    region: 'upper_limb',
    group: 'Arm — flexors',
    origin: 'Tip of coracoid process of scapula',
    insertion: 'Middle of medial surface of humerus',
    action: 'Flexes and adducts arm',
    nerve: 'Musculocutaneous nerve (C5, C6, C7) — which PIERCES the muscle',
    neetTips:
      'Musculocutaneous nerve pierces coracobrachialis — classic NEET fact.',
    meshIds: rl('coracobrachialis_muscle'),
  },
  {
    id: 'triceps_brachii',
    name: 'Triceps brachii',
    latin: 'Musculus triceps brachii',
    region: 'upper_limb',
    group: 'Arm — extensors',
    origin: 'Long head — infraglenoid tubercle; Lateral head — above radial groove of humerus; Medial head — below radial groove',
    insertion: 'Olecranon process of ulna',
    action: 'Extension of elbow; long head also extends and adducts shoulder',
    nerve: 'Radial nerve (C6, C7, C8)',
    clinicalNotes:
      'Triceps tendon reflex tests C7–C8. Weakness suggests radial n. injury in spiral groove.',
    neetTips:
      'Spiral (radial) groove transmits radial n. + profunda brachii artery between lateral & medial heads of triceps. Triceps reflex → C7,8.',
    meshIds: [
      ...rl('long_head_of_triceps_brachii'),
      ...rl('lateral_head_of_triceps_brachii'),
      ...rl('medial_head_of_triceps_brachii'),
      ...rl('common_tendon_of_triceps_brachii'),
    ],
  },
  {
    id: 'anconeus',
    name: 'Anconeus',
    latin: 'Musculus anconeus',
    region: 'upper_limb',
    group: 'Arm — extensors',
    origin: 'Lateral epicondyle of humerus',
    insertion: 'Lateral surface of olecranon process',
    action: 'Assists in elbow extension; abducts ulna during pronation',
    nerve: 'Radial nerve (C7, C8, T1)',
    meshIds: rl('anconeus_muscle'),
  },

  // ─── UPPER LIMB — FOREARM ─────────────────────────────────────
  {
    id: 'brachioradialis',
    name: 'Brachioradialis',
    latin: 'Musculus brachioradialis',
    region: 'upper_limb',
    group: 'Forearm — extensors',
    origin: 'Upper 2/3 of lateral supracondylar ridge of humerus',
    insertion: 'Lateral side of distal radius above styloid process',
    action: 'Flexes elbow; most efficient when forearm is midway between supination and pronation ("beer-drinker\'s muscle")',
    nerve: 'Radial nerve (C5, C6, C7) — BEFORE it divides at cubital fossa',
    neetTips:
      'Only "extensor compartment" muscle that is a FLEXOR. Supplied by radial n. but acts as a flexor — common exception.',
    meshIds: rl('brachioradialis_muscle'),
  },
  {
    id: 'pronator_teres',
    name: 'Pronator teres',
    latin: 'Musculus pronator teres',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Humeral head — medial epicondyle of humerus; Ulnar head — coronoid process of ulna',
    insertion: 'Middle of lateral surface of radius',
    action: 'Pronation of forearm; weak flexor of elbow',
    nerve: 'Median nerve (C6, C7)',
    clinicalNotes:
      'Median nerve can be compressed between its two heads — "pronator teres syndrome".',
    neetTips:
      'Median n. enters forearm by passing BETWEEN the two heads of pronator teres.',
    meshIds: [
      ...rl('humeral_head_of_pronator_teres'),
      ...rl('ulnar_head_of_pronator_teres'),
    ],
  },
  {
    id: 'flexor_carpi_radialis',
    name: 'Flexor carpi radialis',
    latin: 'Musculus flexor carpi radialis',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Medial epicondyle of humerus (common flexor origin)',
    insertion: 'Base of 2nd (and 3rd) metacarpal',
    action: 'Flexes and radially deviates (abducts) wrist',
    nerve: 'Median nerve (C6, C7)',
    neetTips: 'Its tendon is the lateral guide for radial artery pulse at the wrist.',
    meshIds: rl('flexor_carpi_radialis'),
  },
  {
    id: 'palmaris_longus',
    name: 'Palmaris longus',
    latin: 'Musculus palmaris longus',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Medial epicondyle of humerus',
    insertion: 'Palmar aponeurosis and flexor retinaculum',
    action: 'Tenses palmar aponeurosis; weak wrist flexor',
    nerve: 'Median nerve (C7, C8)',
    neetTips:
      'Absent in ~14% population. Tendon harvested for grafts. Lies OVER flexor retinaculum (not deep to it).',
    meshIds: rl('palmaris_longus_muscle'),
  },
  {
    id: 'flexor_carpi_ulnaris',
    name: 'Flexor carpi ulnaris',
    latin: 'Musculus flexor carpi ulnaris',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Humeral head — medial epicondyle; Ulnar head — olecranon & posterior border of ulna',
    insertion: 'Pisiform, hook of hamate, base of 5th metacarpal',
    action: 'Flexes and ulnar-deviates (adducts) wrist',
    nerve: 'Ulnar nerve (C7, C8, T1)',
    neetTips:
      'Only flexor of forearm supplied by ULNAR nerve (plus the ulnar half of flexor digitorum profundus). Ulnar n. enters forearm between its two heads.',
    meshIds: [
      ...rl('humeral_head_of_flexor_carpi_ulnaris'),
      ...rl('ulnar_head_of_flexor_carpi_ulnaris'),
      ...rl('common_tendon_of_flexor_carpi_ulnaris'),
    ],
  },
  {
    id: 'flexor_digitorum_superficialis',
    name: 'Flexor digitorum superficialis',
    latin: 'Musculus flexor digitorum superficialis',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Humero-ulnar head — medial epicondyle & coronoid; Radial head — anterior border of radius',
    insertion: 'Sides of middle phalanges of medial 4 fingers',
    action: 'Flexes proximal interphalangeal (PIP) joints; assists MCP and wrist flexion',
    nerve: 'Median nerve (C7, C8, T1)',
    neetTips:
      'Tested by asking patient to flex PIP while examiner holds other fingers extended.',
    meshIds: [
      ...rl('flexor_digitorum_superficialis_humero_ulnar_head'),
      ...rl('flexor_digitorum_superficialis_radial_head'),
    ],
  },
  {
    id: 'flexor_digitorum_profundus',
    name: 'Flexor digitorum profundus',
    latin: 'Musculus flexor digitorum profundus',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Upper 3/4 of anterior and medial surface of ulna and interosseous membrane',
    insertion: 'Bases of distal phalanges of medial 4 fingers',
    action: 'Flexes DIP joint of medial four fingers (the ONLY muscle that flexes DIPs)',
    nerve: 'Medial half (ring & little) — ulnar nerve; Lateral half (index & middle) — anterior interosseous branch of median nerve',
    neetTips:
      'DUAL innervation is classic NEET point. Loss of median n. → can\'t flex DIP of index/middle (pointing/benediction sign).',
    meshIds: rl('flexor_digitorum_profundus'),
  },
  {
    id: 'extensor_carpi_radialis_longus',
    name: 'Extensor carpi radialis longus',
    latin: 'Musculus extensor carpi radialis longus',
    region: 'upper_limb',
    group: 'Forearm — extensors',
    origin: 'Lateral supracondylar ridge of humerus',
    insertion: 'Base of 2nd metacarpal',
    action: 'Extends and radially deviates (abducts) wrist',
    nerve: 'Radial nerve (C6, C7) — BEFORE dividing',
    neetTips:
      'One of three muscles supplied by radial nerve BEFORE it divides (others: brachioradialis, triceps).',
    meshIds: rl('extensor_carpi_radialis_longus'),
  },
  {
    id: 'extensor_digitorum',
    name: 'Extensor digitorum',
    latin: 'Musculus extensor digitorum',
    region: 'upper_limb',
    group: 'Forearm — extensors',
    origin: 'Common extensor origin — lateral epicondyle of humerus',
    insertion: 'Extensor expansions of medial 4 fingers',
    action: 'Extends MCP joints of fingers 2–5; assists wrist extension',
    nerve: 'Posterior interosseous nerve (deep branch of radial, C7, C8)',
    neetTips:
      'PIN palsy (compression at Arcade of Frohse in supinator) = "finger-drop" without wrist-drop.',
    meshIds: rl('extensor_digitorum'),
  },
  {
    id: 'supinator',
    name: 'Supinator',
    latin: 'Musculus supinator',
    region: 'upper_limb',
    group: 'Forearm — extensors',
    origin: 'Lateral epicondyle of humerus, radial collateral & annular ligaments, supinator crest of ulna',
    insertion: 'Upper lateral surface of radius',
    action: 'Supination of forearm (chief when elbow is extended)',
    nerve: 'Deep branch of radial nerve (C5, C6) — pierces the muscle',
    neetTips:
      'Arcade of Frohse = fibrous arch at upper border of supinator — site of posterior interosseous n. entrapment.',
    meshIds: rl('supinator'),
  },
  {
    id: 'pronator_quadratus',
    name: 'Pronator quadratus',
    latin: 'Musculus pronator quadratus',
    region: 'upper_limb',
    group: 'Forearm — flexors',
    origin: 'Distal quarter of anterior surface of ulna',
    insertion: 'Distal quarter of anterior surface of radius',
    action: 'Primary pronator of forearm (helped by pronator teres during resistance)',
    nerve: 'Anterior interosseous branch of median nerve (C8, T1)',
    neetTips: 'Chief pronator (pronator teres assists). Deepest muscle of anterior forearm.',
    meshIds: rl('pronator_quadratus'),
  },

  // ─── LOWER LIMB — GLUTEAL ─────────────────────────────────────
  {
    id: 'gluteus_maximus',
    name: 'Gluteus maximus',
    latin: 'Musculus gluteus maximus',
    region: 'lower_limb',
    group: 'Gluteal region',
    origin: 'Outer surface of ilium behind posterior gluteal line, dorsum of sacrum & coccyx, sacrotuberous ligament',
    insertion: 'Iliotibial tract (75%) & gluteal tuberosity of femur (25%)',
    action: 'Powerful extensor and lateral rotator of hip; extends trunk from flexed position (standing up)',
    nerve: 'Inferior gluteal nerve (L5, S1, S2)',
    clinicalNotes:
      'Preferred IM-injection site is upper-outer quadrant of buttock to avoid sciatic nerve.',
    neetTips:
      'Largest muscle of the body (by mass). Main extensor of hip. IM injection in UPPER-OUTER quadrant avoids sciatic n.',
    meshIds: rl('gluteus_maximus_muscle'),
  },
  {
    id: 'gluteus_medius',
    name: 'Gluteus medius',
    latin: 'Musculus gluteus medius',
    region: 'lower_limb',
    group: 'Gluteal region',
    origin: 'Outer surface of ilium between anterior & posterior gluteal lines',
    insertion: 'Greater trochanter of femur (lateral surface)',
    action: 'Abducts hip; anterior fibres medially rotate; prevents pelvic drop on swinging leg during walking',
    nerve: 'Superior gluteal nerve (L4, L5, S1)',
    clinicalNotes:
      'Weakness (superior gluteal n. palsy) → positive Trendelenburg sign.',
    neetTips:
      'Trendelenburg sign = gluteus medius/minimus paralysis = superior gluteal n. palsy.',
    meshIds: rl('gluteus_medius_muscle'),
  },
  {
    id: 'gluteus_minimus',
    name: 'Gluteus minimus',
    latin: 'Musculus gluteus minimus',
    region: 'lower_limb',
    group: 'Gluteal region',
    origin: 'Outer ilium between anterior & inferior gluteal lines',
    insertion: 'Greater trochanter (anterior facet)',
    action: 'Abducts and medially rotates hip',
    nerve: 'Superior gluteal nerve (L4, L5, S1)',
    meshIds: rl('gluteus_minimus_muscle'),
  },
  {
    id: 'piriformis',
    name: 'Piriformis',
    latin: 'Musculus piriformis',
    region: 'lower_limb',
    group: 'Gluteal region',
    origin: 'Anterior surface of sacrum (S2–S4)',
    insertion: 'Superior border of greater trochanter of femur',
    action: 'Lateral rotator of extended hip; abductor of flexed hip',
    nerve: 'Branches from S1 & S2',
    clinicalNotes:
      'Key landmark — divides greater sciatic foramen into supra- and infrapiriform parts. Sciatic nerve USUALLY exits below it.',
    neetTips:
      'Piriformis divides gluteal region into supra- and infra-piriformis zones. Sciatic n. USUALLY passes BELOW it.',
    meshIds: rl('piriformis_muscle'),
  },
  {
    id: 'tensor_fasciae_latae',
    name: 'Tensor fasciae latae',
    latin: 'Musculus tensor fasciae latae',
    region: 'lower_limb',
    group: 'Gluteal region',
    origin: 'Anterior superior iliac spine (ASIS) & anterior iliac crest',
    insertion: 'Iliotibial tract (continues to lateral condyle of tibia)',
    action: 'Flexes, abducts and medially rotates hip; stabilises knee in extension via IT band',
    nerve: 'Superior gluteal nerve (L4, L5, S1)',
    meshIds: rl('tensor_fasciae_latae'),
  },
  {
    id: 'quadratus_femoris',
    name: 'Quadratus femoris',
    latin: 'Musculus quadratus femoris',
    region: 'lower_limb',
    group: 'Gluteal region',
    origin: 'Lateral border of ischial tuberosity',
    insertion: 'Quadrate tubercle on intertrochanteric crest of femur',
    action: 'Lateral rotation of hip',
    nerve: 'Nerve to quadratus femoris (L5, S1)',
    meshIds: rl('quadratus_femoris_muscle'),
  },

  // ─── LOWER LIMB — ILIOPSOAS ───────────────────────────────────
  {
    id: 'psoas_major',
    name: 'Psoas major',
    latin: 'Musculus psoas major',
    region: 'lower_limb',
    group: 'Hip — iliopsoas',
    origin: 'Transverse processes, bodies & intervertebral discs of T12–L5',
    insertion: 'Lesser trochanter of femur (with iliacus — iliopsoas)',
    action: 'Chief flexor of hip; flexes vertebral column on pelvis',
    nerve: 'Ventral rami of L1, L2, L3 (directly, not via a named nerve)',
    clinicalNotes:
      'Psoas abscess (e.g. TB spine — Pott\'s disease) tracks along the muscle to the thigh.',
    neetTips:
      'Supplied DIRECTLY from lumbar ventral rami (L1–L3). TB spine → cold abscess along psoas sheath into thigh.',
    meshIds: rl('psoas_major'),
  },
  {
    id: 'psoas_minor',
    name: 'Psoas minor',
    latin: 'Musculus psoas minor',
    region: 'lower_limb',
    group: 'Hip — iliopsoas',
    origin: 'Sides of T12 and L1 vertebral bodies',
    insertion: 'Pectineal line & iliopubic eminence',
    action: 'Weak flexor of trunk on pelvis',
    nerve: 'Ventral ramus of L1',
    neetTips: 'Absent in ~40% of people.',
    meshIds: rl('psoas_minor'),
  },
  {
    id: 'iliacus',
    name: 'Iliacus',
    latin: 'Musculus iliacus',
    region: 'lower_limb',
    group: 'Hip — iliopsoas',
    origin: 'Upper 2/3 of iliac fossa',
    insertion: 'Lesser trochanter of femur (joined with psoas major)',
    action: 'Flexion of hip (with psoas major as "iliopsoas")',
    nerve: 'Femoral nerve (L2, L3)',
    neetTips:
      'Iliopsoas = iliacus + psoas major; different nerves. Iliopsoas is the strongest hip flexor.',
    meshIds: rl('iliacus_muscle'),
  },

  // ─── LOWER LIMB — THIGH ───────────────────────────────────────
  {
    id: 'sartorius',
    name: 'Sartorius',
    latin: 'Musculus sartorius',
    region: 'lower_limb',
    group: 'Thigh — anterior',
    origin: 'Anterior superior iliac spine (ASIS)',
    insertion: 'Upper medial surface of tibia (pes anserinus)',
    action: 'Flexes, abducts and laterally rotates hip; flexes and medially rotates knee ("tailor\'s muscle")',
    nerve: 'Femoral nerve (L2, L3)',
    neetTips:
      'Longest muscle of the body. Lateral boundary of femoral triangle; crosses BOTH hip and knee joints.',
    meshIds: rl('sartorius_muscle'),
  },
  {
    id: 'rectus_femoris',
    name: 'Rectus femoris (quadriceps)',
    latin: 'Musculus rectus femoris',
    region: 'lower_limb',
    group: 'Thigh — anterior',
    origin: 'Straight head — anterior inferior iliac spine (AIIS); Reflected head — groove above acetabulum',
    insertion: 'Base of patella → tibial tuberosity via patellar ligament',
    action: 'Extends knee; flexes hip (only quadriceps head that crosses hip joint)',
    nerve: 'Femoral nerve (L2, L3, L4)',
    neetTips:
      'Only quadriceps member that crosses TWO joints (hip & knee). Patellar reflex → L2,3,4.',
    meshIds: rl('rectus_femoris'),
  },
  {
    id: 'vastus_lateralis',
    name: 'Vastus lateralis',
    latin: 'Musculus vastus lateralis',
    region: 'lower_limb',
    group: 'Thigh — anterior',
    origin: 'Greater trochanter & lateral lip of linea aspera of femur',
    insertion: 'Lateral border of patella → tibial tuberosity',
    action: 'Extends knee',
    nerve: 'Femoral nerve (L2, L3, L4)',
    neetTips: 'Preferred IM-injection site in infants.',
    meshIds: rl('vastus_lateralis_muscle'),
  },
  {
    id: 'vastus_medialis',
    name: 'Vastus medialis',
    latin: 'Musculus vastus medialis',
    region: 'lower_limb',
    group: 'Thigh — anterior',
    origin: 'Intertrochanteric line & medial lip of linea aspera',
    insertion: 'Medial border of patella → tibial tuberosity',
    action: 'Extends knee; lower fibres (VMO) prevent lateral dislocation of patella',
    nerve: 'Femoral nerve (L2, L3, L4)',
    meshIds: rl('vastus_medialis_muscle'),
  },
  {
    id: 'vastus_intermedius',
    name: 'Vastus intermedius',
    latin: 'Musculus vastus intermedius',
    region: 'lower_limb',
    group: 'Thigh — anterior',
    origin: 'Upper 2/3 of anterior & lateral surfaces of femur',
    insertion: 'Patella → tibial tuberosity',
    action: 'Extends knee',
    nerve: 'Femoral nerve (L2, L3, L4)',
    meshIds: rl('vastus_intermedius_muscle'),
  },
  {
    id: 'pectineus',
    name: 'Pectineus',
    latin: 'Musculus pectineus',
    region: 'lower_limb',
    group: 'Thigh — medial (adductors)',
    origin: 'Superior ramus of pubis (pectineal line)',
    insertion: 'Pectineal line of femur (below lesser trochanter)',
    action: 'Flexion and adduction of hip',
    nerve: 'Femoral nerve (L2, L3); sometimes accessory obturator (L3)',
    neetTips: 'Dual nerve supply (femoral + sometimes obturator) — classic exception.',
    meshIds: rl('pectineus_muscle'),
  },
  {
    id: 'adductor_longus',
    name: 'Adductor longus',
    latin: 'Musculus adductor longus',
    region: 'lower_limb',
    group: 'Thigh — medial (adductors)',
    origin: 'Body of pubis below pubic crest',
    insertion: 'Middle third of medial lip of linea aspera',
    action: 'Adducts and medially rotates hip',
    nerve: 'Anterior division of obturator nerve (L2, L3, L4)',
    neetTips: 'Forms medial boundary of femoral triangle.',
    meshIds: rl('adductor_longus'),
  },
  {
    id: 'adductor_brevis',
    name: 'Adductor brevis',
    latin: 'Musculus adductor brevis',
    region: 'lower_limb',
    group: 'Thigh — medial (adductors)',
    origin: 'Body and inferior ramus of pubis',
    insertion: 'Upper linea aspera',
    action: 'Adducts hip',
    nerve: 'Anterior division of obturator nerve (L2, L3, L4)',
    neetTips:
      'Divides obturator nerve into anterior and posterior divisions.',
    meshIds: rl('adductor_brevis'),
  },
  {
    id: 'adductor_magnus',
    name: 'Adductor magnus',
    latin: 'Musculus adductor magnus',
    region: 'lower_limb',
    group: 'Thigh — medial (adductors)',
    origin: 'Adductor part — ischiopubic ramus; Hamstring part — ischial tuberosity',
    insertion: 'Entire linea aspera + adductor tubercle of medial femoral condyle',
    action: 'Powerful adductor of hip; hamstring part also extends hip',
    nerve: 'Adductor part — obturator nerve (posterior division, L2–L4); Hamstring part — tibial division of sciatic nerve (L4)',
    neetTips:
      'Dual nerve supply — obturator AND sciatic nerves. Adductor hiatus (in tendon) transmits femoral vessels to popliteal fossa.',
    meshIds: rl('adductor_magnus'),
  },
  {
    id: 'gracilis',
    name: 'Gracilis',
    latin: 'Musculus gracilis',
    region: 'lower_limb',
    group: 'Thigh — medial (adductors)',
    origin: 'Body and inferior ramus of pubis',
    insertion: 'Upper medial surface of tibia (pes anserinus)',
    action: 'Adducts hip; flexes and medially rotates knee',
    nerve: 'Anterior division of obturator nerve (L2, L3)',
    neetTips:
      'Only adductor crossing BOTH hip & knee joints. One of three "pes anserinus" muscles (Sartorius, Gracilis, SemiTendinosus).',
    meshIds: rl('gracilis_muscle'),
  },
  {
    id: 'biceps_femoris',
    name: 'Biceps femoris',
    latin: 'Musculus biceps femoris',
    region: 'lower_limb',
    group: 'Thigh — posterior (hamstrings)',
    origin: 'Long head — ischial tuberosity; Short head — linea aspera of femur',
    insertion: 'Head of fibula',
    action: 'Flexes and laterally rotates knee; long head extends hip',
    nerve: 'Long head — tibial division of sciatic; Short head — common peroneal (fibular) division of sciatic',
    neetTips:
      'ONLY hamstring with DUAL nerve supply — long head tibial, short head common peroneal.',
    meshIds: [
      ...rl('long_head_of_biceps_femoris'),
      ...rl('short_head_of_biceps_femoris'),
      ...rl('common_tendon_of_biceps_femoris'),
    ],
  },
  {
    id: 'semitendinosus',
    name: 'Semitendinosus',
    latin: 'Musculus semitendinosus',
    region: 'lower_limb',
    group: 'Thigh — posterior (hamstrings)',
    origin: 'Ischial tuberosity (common with long head of biceps femoris)',
    insertion: 'Upper medial tibia (pes anserinus)',
    action: 'Extends hip, flexes and medially rotates knee',
    nerve: 'Tibial division of sciatic (L5, S1, S2)',
    neetTips: 'One of pes anserinus muscles (SGT — Sartorius, Gracilis, semiTendinosus).',
    meshIds: rl('semitendinosus_muscle'),
  },
  {
    id: 'semimembranosus',
    name: 'Semimembranosus',
    latin: 'Musculus semimembranosus',
    region: 'lower_limb',
    group: 'Thigh — posterior (hamstrings)',
    origin: 'Ischial tuberosity',
    insertion: 'Medial condyle of tibia (horizontal groove)',
    action: 'Extends hip, flexes and medially rotates knee',
    nerve: 'Tibial division of sciatic (L5, S1, S2)',
    meshIds: [
      ...rl('semimembranosus_muscle'),
      ...rl('semimembranosus_muscle_tendon'),
    ],
  },

  // ─── LOWER LIMB — LEG ──────────────────────────────────────────
  {
    id: 'gastrocnemius',
    name: 'Gastrocnemius',
    latin: 'Musculus gastrocnemius',
    region: 'lower_limb',
    group: 'Leg — posterior (calf)',
    origin: 'Medial head — medial condyle of femur; Lateral head — lateral condyle of femur',
    insertion: 'Calcaneus via calcaneal (Achilles) tendon',
    action: 'Plantarflexion of ankle; flexion of knee',
    nerve: 'Tibial nerve (S1, S2)',
    neetTips:
      'Gastrocnemius + soleus + plantaris = triceps surae. Crosses both knee and ankle.',
    meshIds: [
      ...rl('medial_head_of_gastrocnemius'),
      ...rl('lateral_head_of_gastrocnemius'),
    ],
  },
  {
    id: 'soleus',
    name: 'Soleus',
    latin: 'Musculus soleus',
    region: 'lower_limb',
    group: 'Leg — posterior (calf)',
    origin: 'Soleal line of tibia, upper fibula, tendinous arch between them',
    insertion: 'Calcaneus via Achilles tendon',
    action: 'Plantarflexion of ankle (chief plantarflexor when knee is flexed)',
    nerve: 'Tibial nerve (S1, S2)',
    neetTips:
      '"Peripheral heart" — soleal venous sinuses drive venous return. DVT most commonly starts here.',
    meshIds: rl('soleus_muscle'),
  },
  {
    id: 'tibialis_anterior',
    name: 'Tibialis anterior',
    latin: 'Musculus tibialis anterior',
    region: 'lower_limb',
    group: 'Leg — anterior',
    origin: 'Lateral condyle & upper half of lateral surface of tibia, interosseous membrane',
    insertion: 'Medial cuneiform & base of 1st metatarsal',
    action: 'Dorsiflexion and inversion of foot',
    nerve: 'Deep peroneal (fibular) nerve (L4, L5)',
    neetTips:
      '"Foot drop" = inability to dorsiflex = tibialis anterior paralysis = deep peroneal n. injury (L4–L5).',
    meshIds: rl('tibialis_anterior_muscle'),
  },
  {
    id: 'tibialis_posterior',
    name: 'Tibialis posterior',
    latin: 'Musculus tibialis posterior',
    region: 'lower_limb',
    group: 'Leg — posterior (calf)',
    origin: 'Interosseous membrane, posterior surfaces of tibia & fibula',
    insertion: 'Tuberosity of navicular; slips to all tarsals & 2nd–4th metatarsal bases',
    action: 'Inversion and plantarflexion of foot; supports medial longitudinal arch',
    nerve: 'Tibial nerve (L4, L5)',
    neetTips:
      'Deepest muscle of calf. "Tom, Dick AND Very Nervous Harry" = contents behind medial malleolus.',
    meshIds: rl('tibialis_posterior_muscle'),
  },
  {
    id: 'fibularis_longus',
    name: 'Fibularis (peroneus) longus',
    latin: 'Musculus fibularis longus',
    region: 'lower_limb',
    group: 'Leg — lateral',
    origin: 'Head and upper 2/3 of lateral fibula',
    insertion: 'Medial cuneiform & base of 1st metatarsal (same as tibialis anterior!)',
    action: 'Eversion and plantarflexion; supports both longitudinal and transverse arches',
    nerve: 'Superficial peroneal (fibular) nerve (L5, S1, S2)',
    neetTips:
      'Tibialis anterior and fibularis longus INSERT ON SAME BONES but act antagonistically — classic match-the-columns item.',
    meshIds: rl('fibularis_longus_muscle'),
  },
  {
    id: 'fibularis_brevis',
    name: 'Fibularis (peroneus) brevis',
    latin: 'Musculus fibularis brevis',
    region: 'lower_limb',
    group: 'Leg — lateral',
    origin: 'Lower 2/3 of lateral fibula',
    insertion: 'Tuberosity at base of 5th metatarsal',
    action: 'Eversion of foot',
    nerve: 'Superficial peroneal (fibular) nerve (L5, S1, S2)',
    neetTips:
      'Avulsion fracture of base of 5th metatarsal during inversion injury = "Jones fracture".',
    meshIds: rl('fibularis_brevis_muscle'),
  },

  // ─── TRUNK ─────────────────────────────────────────────────────
  {
    id: 'diaphragm',
    name: 'Diaphragm',
    latin: 'Diaphragma',
    region: 'trunk',
    group: 'Respiratory',
    origin: 'Sternal part — xiphoid process; Costal part — inner surfaces of lower 6 ribs; Lumbar part — crura from L1–L3 bodies and arcuate ligaments',
    insertion: 'Central tendon of diaphragm',
    action: 'Principal muscle of respiration — inspiration (descends, increasing thoracic volume)',
    nerve: 'Phrenic nerve (C3, C4, C5) — motor to entire diaphragm',
    clinicalNotes:
      'Classic openings: vena caval (T8), oesophageal (T10), aortic (T12).',
    neetTips:
      '"I ate TEN EGGS at TWELVE" — IVC at T8, oEsophagus at T10, aorTa at T12. "C3,4,5 keeps the diaphragm alive." Right cupola higher than left (liver).',
    quiz: [
      {
        question: 'The oesophageal hiatus of the diaphragm is at the level of:',
        options: ['T8', 'T10', 'T12', 'L1'],
        correctIndex: 1,
        explanation:
          'Oesophageal hiatus is at T10. IVC at T8, aortic hiatus at T12.',
      },
    ],
    meshIds: ['diaphragm'],
  },
  {
    id: 'external_intercostals',
    name: 'External intercostal muscles',
    latin: 'Musculi intercostales externi',
    region: 'trunk',
    group: 'Respiratory',
    origin: 'Lower border of rib above',
    insertion: 'Upper border of rib below',
    action: 'Elevate ribs during inspiration',
    nerve: 'Intercostal nerves (T1–T11)',
    neetTips:
      'Fibres run "hands in pockets" — downwards and forwards. Replaced by external intercostal membrane anteriorly.',
    meshIds: rl('external_intercostal_muscles'),
  },
  {
    id: 'internal_intercostals',
    name: 'Internal intercostal muscles',
    latin: 'Musculi intercostales interni',
    region: 'trunk',
    group: 'Respiratory',
    origin: 'Upper border of rib below',
    insertion: 'Lower border of rib above',
    action: 'Depress ribs during forced expiration',
    nerve: 'Intercostal nerves (T1–T11)',
    neetTips:
      'Neurovascular bundle lies between internal intercostal and innermost intercostal in costal groove (V-A-N, superior to inferior).',
    meshIds: rl('internal_intercostal_muscles'),
  },
  {
    id: 'rectus_abdominis',
    name: 'Rectus abdominis',
    latin: 'Musculus rectus abdominis',
    region: 'trunk',
    group: 'Anterior abdominal wall',
    origin: 'Pubic crest & pubic symphysis',
    insertion: 'Xiphoid process & costal cartilages 5–7',
    action: 'Flexes trunk; compresses abdomen; tenses anterior abdominal wall',
    nerve: 'Thoracoabdominal nerves (anterior rami of T7–T12)',
    neetTips:
      'Arcuate line (of Douglas) = midway between umbilicus and pubic symphysis. Rectus sheath has different composition above vs below it.',
    meshIds: rl('rectus_abdominal_muscle'),
  },
  {
    id: 'external_abdominal_oblique',
    name: 'External abdominal oblique',
    latin: 'Musculus obliquus externus abdominis',
    region: 'trunk',
    group: 'Anterior abdominal wall',
    origin: 'Outer surfaces of lower 8 ribs (5–12)',
    insertion: 'Iliac crest, pubic tubercle, linea alba via aponeurosis',
    action: 'Flexes and rotates trunk to opposite side; compresses abdomen',
    nerve: 'Thoracoabdominal nerves (T7–T12) + subcostal & iliohypogastric nerves',
    neetTips:
      'Aponeurosis forms inguinal ligament (rolled lower border), lacunar ligament, pectineal ligament.',
    meshIds: rl('external_abdominal_oblique_muscle'),
  },
  {
    id: 'internal_abdominal_oblique',
    name: 'Internal abdominal oblique',
    latin: 'Musculus obliquus internus abdominis',
    region: 'trunk',
    group: 'Anterior abdominal wall',
    origin: 'Lateral 2/3 of inguinal ligament, iliac crest, thoracolumbar fascia',
    insertion: 'Lower 3–4 ribs, linea alba, pubic crest (conjoint tendon)',
    action: 'Flexes and rotates trunk to the SAME side; compresses abdomen',
    nerve: 'Thoracoabdominal, iliohypogastric, ilioinguinal nerves',
    neetTips:
      'Internal oblique + transversus abdominis = conjoint tendon (falx inguinalis). Also gives rise to cremaster in males.',
    meshIds: rl('internal_abdominal_oblique_muscle'),
  },
  {
    id: 'transversus_abdominis',
    name: 'Transversus abdominis',
    latin: 'Musculus transversus abdominis',
    region: 'trunk',
    group: 'Anterior abdominal wall',
    origin: 'Costal cartilages 7–12, thoracolumbar fascia, iliac crest, lateral inguinal ligament',
    insertion: 'Linea alba, pubic crest, conjoint tendon',
    action: 'Compresses abdomen (deepest abdominal muscle)',
    nerve: 'Thoracoabdominal, iliohypogastric, ilioinguinal nerves',
    meshIds: rl('transverse_abdominal_muscle'),
  },
  {
    id: 'pyramidalis',
    name: 'Pyramidalis',
    latin: 'Musculus pyramidalis',
    region: 'trunk',
    group: 'Anterior abdominal wall',
    origin: 'Pubic crest',
    insertion: 'Linea alba',
    action: 'Tenses linea alba',
    nerve: 'Subcostal nerve (T12)',
    neetTips: 'Absent in ~20% of people. Supplied by T12 — an exception.',
    meshIds: rl('pyramidalis_muscle'),
  },
  {
    id: 'quadratus_lumborum',
    name: 'Quadratus lumborum',
    latin: 'Musculus quadratus lumborum',
    region: 'trunk',
    group: 'Posterior abdominal wall',
    origin: 'Iliac crest & iliolumbar ligament',
    insertion: '12th rib & transverse processes of L1–L4',
    action: 'Lateral flexion of vertebral column; fixes 12th rib in inspiration',
    nerve: 'Ventral rami of T12, L1–L4',
    neetTips:
      'Posterior relation of kidney. Part of posterior abdominal wall with psoas and iliacus.',
    meshIds: rl('quadratus_lumborum_muscle'),
  },
  {
    id: 'erector_spinae',
    name: 'Erector spinae (group)',
    latin: 'Musculus erector spinae',
    region: 'trunk',
    group: 'Deep back',
    origin: 'Sacrum, iliac crest, lumbar spines (common tendon); individual columns extend up',
    insertion: 'Ribs, transverse and spinous processes, mastoid process',
    action: 'Extension and lateral flexion of vertebral column; maintains upright posture',
    nerve: 'Dorsal (posterior) rami of spinal nerves',
    neetTips:
      'Three columns (lateral → medial): Iliocostalis, Longissimus, Spinalis — "I Love Spine". All deep back muscles are supplied by posterior rami.',
    meshIds: [
      ...rl('iliocostalis_cervicis_muscle'),
      ...rl('iliocostalis_lumborum_muscle'),
      ...rl('iliocostalis_thoracis_muscle'),
      ...rl('longissimus_capitis_muscle'),
      ...rl('longissimus_cervicis_muscle'),
      ...rl('longissimus_thoracis_muscle'),
      ...rl('spinalis_cervicis_muscle'),
      ...rl('spinalis_thoracis_muscle'),
      'spinalis_capitis_r',
      'spinalis_capitis_l',
    ],
  },

  // ─── HEAD & NECK — MASTICATION ────────────────────────────────
  {
    id: 'masseter',
    name: 'Masseter',
    latin: 'Musculus masseter',
    region: 'head_neck',
    group: 'Muscles of mastication',
    origin: 'Superficial part — anterior 2/3 of zygomatic arch; Deep part — posterior 1/3 of zygomatic arch',
    insertion: 'Angle and ramus of mandible',
    action: 'Elevates mandible (closes mouth) — strongest muscle of mastication',
    nerve: 'Masseteric branch of mandibular division (V3) of trigeminal nerve',
    clinicalNotes:
      'Parotid duct crosses its anterior border (pierces buccinator).',
    neetTips:
      'All 4 muscles of mastication are supplied by V3. Masseter is the strongest jaw-closer.',
    quiz: [
      {
        question: 'The muscles of mastication are supplied by:',
        options: ['V1', 'V2', 'V3', 'VII'],
        correctIndex: 2,
        explanation:
          'All four muscles of mastication (masseter, temporalis, medial & lateral pterygoid) are supplied by V3.',
      },
    ],
    meshIds: [
      ...rl('superficial_part_of_masseter'),
      ...rl('deep_part_of_masseter'),
    ],
  },
  {
    id: 'temporalis',
    name: 'Temporalis',
    latin: 'Musculus temporalis',
    region: 'head_neck',
    group: 'Muscles of mastication',
    origin: 'Temporal fossa & temporal fascia',
    insertion: 'Coronoid process and ramus of mandible',
    action: 'Elevates mandible (vertical fibres); retracts mandible (horizontal fibres)',
    nerve: 'Deep temporal branches of mandibular (V3) nerve',
    neetTips:
      'Posterior (horizontal) fibres are the main RETRACTOR of the mandible.',
    meshIds: rl('temporalis_muscle'),
  },
  {
    id: 'medial_pterygoid',
    name: 'Medial pterygoid',
    latin: 'Musculus pterygoideus medialis',
    region: 'head_neck',
    group: 'Muscles of mastication',
    origin: 'Medial surface of lateral pterygoid plate (superficial head — tuberosity of maxilla)',
    insertion: 'Medial surface of angle and ramus of mandible',
    action: 'Elevates mandible; protracts and moves mandible to opposite side',
    nerve: 'Nerve to medial pterygoid (V3)',
    neetTips:
      '"Internal masseter" — sling of medial pterygoid + masseter grips angle of mandible.',
    meshIds: rl('medial_pterygoid_muscle'),
  },
  {
    id: 'lateral_pterygoid',
    name: 'Lateral pterygoid',
    latin: 'Musculus pterygoideus lateralis',
    region: 'head_neck',
    group: 'Muscles of mastication',
    origin: 'Upper head — greater wing of sphenoid; Lower head — lateral pterygoid plate',
    insertion: 'Pterygoid fovea of mandibular neck & articular disc of TMJ',
    action: 'Depresses & protracts mandible (OPENS mouth); side-to-side grinding movements',
    nerve: 'Nerve to lateral pterygoid (V3)',
    neetTips:
      'The "OPENER" of the mouth. Unilateral contraction → deviation to OPPOSITE side.',
    meshIds: [
      ...rl('superior_head_of_lateral_pterygoid_muscle'),
      ...rl('inferior_head_of_lateral_pterygoid_muscle'),
    ],
  },

  // ─── HEAD & NECK — FACIAL EXPRESSION ───────────────────────────
  {
    id: 'orbicularis_oculi',
    name: 'Orbicularis oculi',
    latin: 'Musculus orbicularis oculi',
    region: 'head_neck',
    group: 'Muscles of facial expression',
    origin: 'Medial palpebral ligament, medial orbital margin',
    insertion: 'Lateral palpebral raphe; skin of eyelids',
    action: 'Closes eyelids; palpebral part — gentle (blink); orbital part — forceful closure',
    nerve: 'Facial nerve (CN VII) — temporal and zygomatic branches',
    clinicalNotes:
      'Paralysis (Bell\'s palsy) → inability to close eye → corneal drying & ulceration.',
    neetTips:
      'All muscles of facial expression are supplied by CN VII. LMN palsy (Bell\'s) — entire side drops. UMN palsy — forehead spared.',
    meshIds: [
      ...rl('palpebral_part_of_orbicularis_oculi'),
      ...rl('orbital_part_of_orbicularis_oculi'),
    ],
  },
  {
    id: 'orbicularis_oris',
    name: 'Orbicularis oris',
    latin: 'Musculus orbicularis oris',
    region: 'head_neck',
    group: 'Muscles of facial expression',
    origin: 'Fibres from surrounding facial muscles (modiolus)',
    insertion: 'Skin and mucous membrane of lips',
    action: 'Closes and purses lips (whistling, kissing)',
    nerve: 'Facial nerve (CN VII) — buccal & mandibular branches',
    neetTips: 'Sphincter of the mouth. Part of the "modiolus" at angle of mouth.',
    meshIds: rl('orbicularis_oris_muscle'),
  },
  {
    id: 'zygomaticus_major',
    name: 'Zygomaticus major',
    latin: 'Musculus zygomaticus major',
    region: 'head_neck',
    group: 'Muscles of facial expression',
    origin: 'Zygomatic bone',
    insertion: 'Angle of mouth (modiolus)',
    action: 'Draws angle of mouth upwards and laterally (smiling)',
    nerve: 'Buccal branch of facial nerve (CN VII)',
    neetTips: 'The "smile muscle". All facial expression → CN VII.',
    meshIds: rl('zygomaticus_major_muscle'),
  },
  {
    id: 'buccinator',
    name: 'Buccinator',
    latin: 'Musculus buccinator',
    region: 'head_neck',
    group: 'Muscles of facial expression',
    origin: 'Alveolar processes of maxilla & mandible, pterygomandibular raphe',
    insertion: 'Angle of mouth (modiolus) & orbicularis oris',
    action: 'Compresses cheek (keeps food between teeth during mastication); "trumpet muscle"',
    nerve: 'Buccal branch of facial nerve (CN VII) — MOTOR. Sensation: buccal branch of V3',
    clinicalNotes:
      'Parotid duct pierces buccinator opposite upper 2nd molar tooth.',
    neetTips:
      'Muscle of FACIAL EXPRESSION despite its role in chewing. MOTOR = CN VII, SENSORY = V3.',
    meshIds: rl('bucinator'),
  },
  {
    id: 'frontalis',
    name: 'Frontalis (Occipitofrontalis — frontal belly)',
    latin: 'Venter frontalis musculi occipitofrontalis',
    region: 'head_neck',
    group: 'Muscles of facial expression',
    origin: 'Epicranial aponeurosis (galea aponeurotica)',
    insertion: 'Skin of forehead, root of nose',
    action: 'Elevates eyebrows; wrinkles forehead (surprise)',
    nerve: 'Temporal branch of facial nerve (CN VII)',
    neetTips:
      'Forehead wrinkling SPARED in UMN facial palsy, LOST in LMN (Bell\'s) palsy.',
    meshIds: rl('frontalis_muscle'),
  },
  {
    id: 'platysma',
    name: 'Platysma',
    latin: 'Musculus platysma',
    region: 'head_neck',
    group: 'Muscles of the neck',
    origin: 'Fascia over upper deltoid & pectoralis major',
    insertion: 'Base of mandible; angle of mouth; skin of lower face',
    action: 'Depresses mandible; tenses skin of neck',
    nerve: 'Cervical branch of facial nerve (CN VII)',
    neetTips:
      'Platysma is a muscle of FACIAL EXPRESSION located in the NECK — CN VII, not cervical plexus.',
    meshIds: rl('platysma'),
  },

  // ─── HEAD & NECK — NECK ───────────────────────────────────────
  {
    id: 'sternocleidomastoid',
    name: 'Sternocleidomastoid',
    latin: 'Musculus sternocleidomastoideus',
    region: 'head_neck',
    group: 'Muscles of the neck',
    origin: 'Sternal head — manubrium sterni; Clavicular head — medial 1/3 of clavicle',
    insertion: 'Mastoid process of temporal bone & lateral superior nuchal line',
    action: 'Unilateral — tilts head to same side & turns face to opposite; Bilateral — flex neck or extend head',
    nerve: 'Spinal accessory nerve (CN XI) — motor; C2, C3 — proprioception',
    clinicalNotes:
      'Divides neck into anterior and posterior triangles. Congenital torticollis = fibrotic SCM.',
    neetTips:
      'Supplied by CN XI (like trapezius). Turn head RIGHT = LEFT SCM contracts.',
    meshIds: rl('sternocleidomastoid_muscle'),
  },
  {
    id: 'scalenus_anterior',
    name: 'Scalenus anterior',
    latin: 'Musculus scalenus anterior',
    region: 'head_neck',
    group: 'Muscles of the neck',
    origin: 'Transverse processes of C3–C6 (anterior tubercles)',
    insertion: 'Scalene tubercle of 1st rib',
    action: 'Flexes and laterally flexes neck; elevates 1st rib in inspiration',
    nerve: 'Anterior rami of C4–C6',
    clinicalNotes:
      'Anterior to it: subclavian VEIN, phrenic nerve. Posterior to it: subclavian ARTERY + trunks of brachial plexus.',
    neetTips:
      'Subclavian V in front, subclavian A behind — classic NEET anatomy MCQ. Phrenic nerve lies on its anterior surface.',
    meshIds: rl('scalenus_anterior_muscle'),
  },
  {
    id: 'digastric',
    name: 'Digastric',
    latin: 'Musculus digastricus',
    region: 'head_neck',
    group: 'Suprahyoid muscles',
    origin: 'Anterior belly — digastric fossa of mandible; Posterior belly — mastoid notch of temporal bone',
    insertion: 'Intermediate tendon attached to hyoid bone via fibrous loop',
    action: 'Depresses mandible (opens mouth); elevates hyoid during swallowing',
    nerve: 'Anterior belly — mylohyoid branch of V3; Posterior belly — facial nerve (CN VII)',
    neetTips:
      'DUAL nerve supply — classic developmental question. Bellies come from different pharyngeal arches (1st + 2nd).',
    meshIds: [
      ...rl('anterior_belly_of_digastric_muscle'),
      ...rl('posterior_belly_of_digastric_muscle'),
    ],
  },
  {
    id: 'mylohyoid',
    name: 'Mylohyoid',
    latin: 'Musculus mylohyoideus',
    region: 'head_neck',
    group: 'Suprahyoid muscles',
    origin: 'Mylohyoid line of mandible',
    insertion: 'Body of hyoid bone and mylohyoid raphe',
    action: 'Forms floor of mouth; elevates hyoid and tongue during swallowing',
    nerve: 'Mylohyoid nerve (branch of V3)',
    neetTips: 'Forms muscular FLOOR of the oral cavity ("diaphragm of the mouth").',
    meshIds: rl('mylohyoid_muscle'),
  },
  {
    id: 'geniohyoid',
    name: 'Geniohyoid',
    latin: 'Musculus geniohyoideus',
    region: 'head_neck',
    group: 'Suprahyoid muscles',
    origin: 'Inferior mental spine of mandible',
    insertion: 'Body of hyoid bone',
    action: 'Elevates and protrudes hyoid bone',
    nerve: 'C1 fibres carried by hypoglossal nerve (CN XII)',
    neetTips:
      'Geniohyoid & thyrohyoid supplied by C1 fibres that HITCH-HIKE on CN XII — not CN XII itself.',
    meshIds: rl('geniohyoid_muscle'),
  },
  {
    id: 'genioglossus',
    name: 'Genioglossus',
    latin: 'Musculus genioglossus',
    region: 'head_neck',
    group: 'Extrinsic tongue muscles',
    origin: 'Superior mental spine (genial tubercle) of mandible',
    insertion: 'Body of hyoid & entire ventral surface of tongue',
    action: 'Protrudes tongue; deviates it to opposite side (chief protractor)',
    nerve: 'Hypoglossal nerve (CN XII)',
    neetTips:
      'ALL intrinsic + extrinsic tongue muscles are supplied by CN XII, EXCEPT palatoglossus (CN X). Tongue deviates to SAME side on protrusion in CN XII lesion.',
    meshIds: rl('genioglossus_muscle'),
  },
  {
    id: 'sternohyoid',
    name: 'Sternohyoid',
    latin: 'Musculus sternohyoideus',
    region: 'head_neck',
    group: 'Infrahyoid muscles',
    origin: 'Posterior surface of manubrium & medial end of clavicle',
    insertion: 'Body of hyoid bone',
    action: 'Depresses hyoid bone after elevation during swallowing',
    nerve: 'Ansa cervicalis (C1–C3)',
    neetTips:
      'All infrahyoids supplied by ansa cervicalis EXCEPT thyrohyoid (C1 via CN XII).',
    meshIds: rl('sternohyoid_muscle'),
  },
  {
    id: 'omohyoid',
    name: 'Omohyoid',
    latin: 'Musculus omohyoideus',
    region: 'head_neck',
    group: 'Infrahyoid muscles',
    origin: 'Inferior belly — superior border of scapula; Superior belly — intermediate tendon',
    insertion: 'Body of hyoid bone',
    action: 'Depresses hyoid bone; tenses cervical fascia',
    nerve: 'Ansa cervicalis (C1–C3)',
    neetTips:
      'Divides posterior triangle into occipital & subclavian (supraclavicular) triangles.',
    meshIds: rl('omohyoid_muscle'),
  },
];

// ─── LOOKUPS ─────────────────────────────────────────────────────

const slugToCatalogId: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const muscle of NEET_MUSCLES) {
    for (const slug of muscle.meshIds) {
      m.set(slug, muscle.id);
    }
  }
  return m;
})();

const idToMuscle: Map<string, NeetMuscle> = new Map(
  NEET_MUSCLES.map((m) => [m.id, m]),
);

export function getNeetMuscleByCatalogId(id: string): NeetMuscle | undefined {
  return idToMuscle.get(id);
}

/** Given a mesh slug id (output of slugifyName), return the catalog entry. */
export function getNeetMuscleByMeshId(meshId: string): NeetMuscle | undefined {
  const catId = slugToCatalogId.get(meshId);
  if (!catId) return undefined;
  return idToMuscle.get(catId);
}

/** Full set of mesh slugs that belong to a given catalog id. */
export function getMeshIdsForCatalogId(catalogId: string): Set<string> {
  return new Set(idToMuscle.get(catalogId)?.meshIds ?? []);
}

/** Human-readable region names for sidebar headings. */
export const REGION_LABELS: Record<MuscleRegion, string> = {
  head_neck: 'Head & Neck',
  trunk: 'Trunk',
  upper_limb: 'Upper Limb',
  lower_limb: 'Lower Limb',
};

/** Region → group → muscles index for the sidebar "grouped by" view. */
export function groupNeetCatalog(): Record<
  MuscleRegion,
  Record<string, NeetMuscle[]>
> {
  const out: Record<MuscleRegion, Record<string, NeetMuscle[]>> = {
    head_neck: {},
    trunk: {},
    upper_limb: {},
    lower_limb: {},
  };
  for (const m of NEET_MUSCLES) {
    (out[m.region][m.group] ??= []).push(m);
  }
  return out;
}
