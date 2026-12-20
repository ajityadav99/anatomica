// ─── ANATOMICA — Articular metadata (Phase 13) ───────────────────────
//
// Curated catalogue for the 251 articular leaves in
// /public/models/articular/{upper,lower}.glb (preprocessed from
// Open3Dmodel — CC BY-SA 4.0).
//
// Eight regional buckets (shoulder, elbow, wrist, hand, hip, knee,
// ankle, foot) classify each mesh by name pattern at runtime. Plus
// "pelvis" for the sacro-iliac / pubic / sacrospinous / sacrotuberal
// group, which sits between hip and spine.
//
// Eight kinds (capsule, cartilage, labrum_disc, meniscus, ligament,
// bursa, synovial, retinaculum) drive material colours so the user
// sees joint capsules (pearl white) as visually distinct from menisci
// (pinkish fibrocartilage), ligaments (pale yellow), bursae (translucent
// blue), etc.
//
// Slug convention matches the preprocessor's slugify pattern: lower-case,
// underscores, suffix '_l' / '_r' for laterality (handled in the
// component's slugifyName helper).

export type ArticularRegion =
  | 'shoulder'
  | 'elbow'
  | 'wrist'
  | 'hand'
  | 'pelvis'
  | 'hip'
  | 'knee'
  | 'ankle'
  | 'foot';

export type ArticularKind =
  | 'capsule'
  | 'cartilage'
  | 'labrum_disc'
  | 'meniscus'
  | 'ligament'
  | 'bursa'
  | 'synovial'
  | 'retinaculum';

export interface ArticularData {
  /** Slug — matches slugifyName(leafName) from the renderer. */
  id: string;
  /** Friendly display name. */
  name: string;
  /** Latin / clinical alternative. Optional. */
  latin?: string;
  region: ArticularRegion;
  kind: ArticularKind;
  side: 'left' | 'right' | 'center';
  /** One-paragraph anatomical / functional description. */
  description: string;
  /** Bite-sized exam-friendly bullets. Optional. */
  facts?: string[];
}

// ─── COLOUR PALETTE ──────────────────────────────────────────────────
//
// Tints reflect actual cadaver / surgical appearance: capsules and
// retinacula are pearly fibrous tissue, cartilages bluish-white, ligaments
// a denser pale yellow, menisci/labra a fibrocartilage pink-cream, bursae
// translucent blue-grey (synovial fluid showing through), synovial
// membranes a pink-translucent.

export const ARTICULAR_COLORS: Record<ArticularKind, string> = {
  capsule:     '#e9ddc8', // pearly fibrous
  cartilage:   '#dbe5e8', // bluish-white hyaline cartilage
  labrum_disc: '#cfa893', // fibrocartilaginous, pinker than cartilage
  meniscus:    '#c89a86', // similar to labrum but a touch redder
  ligament:    '#e4d29c', // pale yellow ligamentous fibre
  bursa:       '#aebccc', // translucent synovial fluid sac
  synovial:    '#dba9a9', // pink-translucent synovial membrane
  retinaculum: '#d7c7a5', // pale tan, slightly fibrous
};

// ─── CURATED CATALOGUE ───────────────────────────────────────────────
//
// 32 entries covering the clinically important structures across the
// 8 regions. The runtime fallback in `getArticularById` synthesises
// kind-level entries for every uncatalogued leaf.

const ENTRIES: ArticularData[] = [
  // ── SHOULDER ──────────────────────────────────────────────────────
  {
    id: 'articular_capsule_of_glenohumeral_joint_r',
    name: 'Articular capsule of glenohumeral joint (right)',
    latin: 'Capsula articularis glenohumeralis',
    region: 'shoulder', kind: 'capsule', side: 'right',
    description:
      'A loose, redundant fibrous sleeve enclosing the glenohumeral joint. Its laxity is what allows the shoulder its remarkable range of motion — at the cost of being the most frequently dislocated major joint. The capsule is reinforced anteriorly by the three glenohumeral ligaments, superiorly by the coracohumeral ligament, and posteriorly mainly by the rotator-cuff tendons.',
    facts: [
      'Capsule volume ~2× the size needed to enclose the joint at rest — explains the huge range of motion.',
      'Most commonly dislocated joint in the body; 95 % of dislocations are anterior.',
      'Adhesive capsulitis ("frozen shoulder") = inflammation + thickening of this capsule.',
    ],
  },
  {
    id: 'glenoid_labrum_r',
    name: 'Glenoid labrum (right)',
    region: 'shoulder', kind: 'labrum_disc', side: 'right',
    description:
      'A fibrocartilaginous ring deepening the shallow glenoid fossa of the scapula, increasing the bony coverage of the humeral head from ~25 % to ~50 % and serving as the attachment for the glenohumeral ligaments and the long head of biceps tendon. Tears (Bankart lesion anteriorly, SLAP lesion superiorly) follow dislocations or repetitive overhead throwing.',
    facts: [
      'Deepens the glenoid by ~50 %; major contributor to shoulder stability.',
      'Bankart lesion = avulsion of antero-inferior labrum, classic after anterior dislocation.',
      'SLAP lesion = Superior Labrum Anterior to Posterior tear, common in throwers.',
    ],
  },
  {
    id: 'coracohumeral_ligament_r',
    name: 'Coracohumeral ligament (right)',
    region: 'shoulder', kind: 'ligament', side: 'right',
    description:
      'A broad band from the lateral aspect of the coracoid process to the greater and lesser tubercles of the humerus, bridging the supraspinatus and subscapularis tendons. The principal static restraint to inferior translation of the humerus when the arm is at the side.',
  },
  {
    id: 'subacromial_subdeltoid_bursa_r',
    name: 'Subacromial-subdeltoid bursa (right)',
    region: 'shoulder', kind: 'bursa', side: 'right',
    description:
      'The largest synovial bursa in the body, lying between the acromion / coraco-acromial ligament above and the supraspinatus tendon below. It reduces friction during shoulder abduction. Subacromial impingement — the most common cause of shoulder pain — irritates this bursa as well as the underlying rotator cuff.',
    facts: [
      'Largest synovial bursa in the body.',
      'Inflammation causes painful arc on abduction between 60° and 120°.',
      'Most common site for corticosteroid injection for shoulder pain.',
    ],
  },

  // ── ELBOW ─────────────────────────────────────────────────────────
  {
    id: 'articular_capsule_of_elbow_joint_r',
    name: 'Articular capsule of elbow joint (right)',
    region: 'elbow', kind: 'capsule', side: 'right',
    description:
      'A thin fibrous capsule enclosing the three articulations of the elbow (humero-ulnar, humero-radial, proximal radio-ulnar). Reinforced laterally by the radial collateral ligament and the radial annular, medially by the ulnar collateral ligament.',
  },
  {
    id: 'radial_annular_ligament_r',
    name: 'Radial annular ligament (right)',
    latin: 'Ligamentum anulare radii',
    region: 'elbow', kind: 'ligament', side: 'right',
    description:
      'A strong fibrous ring encircling the head of the radius, attached to the anterior and posterior margins of the radial notch of the ulna. It holds the radial head against the ulna while permitting it to rotate (pronation / supination). In children, sudden traction can pull the radial head out of this ring — "nursemaid\'s elbow" (subluxation of the radial head).',
    facts: [
      'Nursemaid\'s elbow = radial head subluxation through this ring; common in children <5 years.',
      'Reduced easily by supinating and flexing the elbow.',
    ],
  },
  {
    id: 'ulnar_collateral_ligament_of_elbow_r',
    name: 'Ulnar collateral ligament of elbow (right)',
    region: 'elbow', kind: 'ligament', side: 'right',
    description:
      'A triangular ligament on the medial side of the elbow with anterior, posterior and transverse bands. The anterior band is the primary stabiliser against valgus stress and is the structure that gets reconstructed in "Tommy John" surgery in baseball pitchers.',
    facts: [
      '"Tommy John surgery" reconstructs this ligament using a tendon graft.',
      'Anterior band = primary restraint against valgus stress.',
    ],
  },

  // ── WRIST ─────────────────────────────────────────────────────────
  {
    id: 'articular_capsule_of_radiocarpal_joint',
    name: 'Articular capsule of radiocarpal joint',
    region: 'wrist', kind: 'capsule', side: 'center',
    description:
      'Encloses the wrist (radiocarpal) joint between the distal radius and the proximal row of carpals (scaphoid, lunate, triquetrum). The articular disc of the distal radio-ulnar joint completes its proximal surface medially.',
  },
  {
    id: 'triangular_fibro_cartilage_disc',
    name: 'Triangular fibrocartilage disc (TFCC)',
    region: 'wrist', kind: 'labrum_disc', side: 'center',
    description:
      'A triangular fibrocartilage on the ulnar side of the wrist, connecting the distal radius to the ulnar styloid and lying between the ulnar head and the lunate / triquetrum. Major stabiliser of the distal radio-ulnar joint; tears cause ulnar-sided wrist pain after a fall on an outstretched hand.',
    facts: [
      'Major stabiliser of the distal radio-ulnar joint.',
      'TFCC tears are a common cause of ulnar-sided wrist pain.',
    ],
  },
  {
    id: 'extensor_retinaculum_of_wrist',
    name: 'Extensor retinaculum of wrist',
    region: 'wrist', kind: 'retinaculum', side: 'center',
    description:
      'A thickening of the antebrachial fascia on the back of the wrist, divided by septa into six compartments through which the extensor tendons pass. Prevents bowstringing of the extensor tendons during wrist extension. Inflammation of the first compartment (abductor pollicis longus + extensor pollicis brevis tendons) is de Quervain tenosynovitis.',
  },
  {
    id: 'flexor_retinaculum',
    name: 'Flexor retinaculum (transverse carpal ligament)',
    region: 'wrist', kind: 'retinaculum', side: 'center',
    description:
      'A strong fibrous band stretching across the concavity of the carpus, converting the carpal arch into the carpal tunnel through which the long flexor tendons and median nerve pass. Surgical release of this band relieves carpal tunnel syndrome.',
    facts: [
      'Roof of the carpal tunnel; transected in carpal tunnel release surgery.',
      'Tinel\'s and Phalen\'s signs test for median nerve irritation beneath it.',
    ],
  },

  // ── HAND ─────────────────────────────────────────────────────────
  {
    id: 'annular_ligaments_of_2nd_finger_a1_a5_r',
    name: 'Annular ligaments of 2nd finger (A1-A5)',
    region: 'hand', kind: 'ligament', side: 'right',
    description:
      'Five annular bands (A1-A5) reinforcing the fibrous flexor tendon sheath of each finger. They hold the long flexor tendons against the phalanges during flexion. A1 pulley overlies the MCP joint; thickening / stenosis here causes "trigger finger" (stenosing tenosynovitis).',
    facts: [
      'A1 pulley stenosis → trigger finger (stenosing tenosynovitis).',
      'A2 and A4 pulleys are biomechanically the most important.',
    ],
  },

  // ── PELVIS ──────────────────────────────────────────────────────
  {
    id: 'sacrotuberal_ligament_r',
    name: 'Sacrotuberal ligament (right)',
    region: 'pelvis', kind: 'ligament', side: 'right',
    description:
      'A long, broad ligament from the sacrum and coccyx to the ischial tuberosity, forming the inferior boundary of the greater sciatic foramen and the posterior boundary of the lesser sciatic foramen. Resists rotational forces on the sacrum and contributes to stability of the SI joint.',
  },
  {
    id: 'sacrospinous_ligament_r',
    name: 'Sacrospinous ligament (right)',
    region: 'pelvis', kind: 'ligament', side: 'right',
    description:
      'Triangular ligament from the lateral sacrum to the ischial spine, separating the greater (above) from the lesser (below) sciatic foramen. The pudendal nerve and internal pudendal vessels pass posterior to it.',
  },
  {
    id: 'anterior_sacro_iliac_ligament_r',
    name: 'Anterior sacro-iliac ligament (right)',
    region: 'pelvis', kind: 'ligament', side: 'right',
    description:
      'A flat band on the anterior aspect of the sacro-iliac joint connecting the sacrum to the iliac fossa. Weaker than the posterior sacro-iliac ligaments — most SI joint stability comes from posteriorly.',
  },

  // ── HIP ─────────────────────────────────────────────────────────
  {
    id: 'hip_joint_capsule_r',
    name: 'Hip joint capsule (right)',
    region: 'hip', kind: 'capsule', side: 'right',
    description:
      'A thick fibrous capsule enclosing the hip joint, attached to the acetabular margin proximally and the inter-trochanteric line distally (anteriorly) / midway down the femoral neck (posteriorly). Strong anteriorly (iliofemoral / pubofemoral / ischiofemoral ligaments) — the strongest joint capsule in the body.',
    facts: [
      'Iliofemoral ligament ("Y of Bigelow") is the strongest ligament in the body.',
      'Capsule attaches to the inter-trochanteric line anteriorly but only midway down the neck posteriorly — fractures of the femoral neck inside the capsule risk avascular necrosis of the head.',
    ],
  },
  {
    id: 'acetabular_labrum_r',
    name: 'Acetabular labrum (right)',
    region: 'hip', kind: 'labrum_disc', side: 'right',
    description:
      'A fibrocartilaginous ring deepening the acetabulum, increasing its bony coverage of the femoral head from ~50 % to ~75 %. Tears cause hip clicking, catching and groin pain — common in athletes with cam or pincer femoroacetabular impingement.',
    facts: [
      'Deepens acetabulum by ~25 %.',
      'Cam impingement = femoral head-neck offset abnormality → anterosuperior labral tears.',
    ],
  },
  {
    id: 'ligament_of_head_of_femur_r',
    name: 'Ligament of head of femur (right)',
    latin: 'Ligamentum capitis femoris',
    region: 'hip', kind: 'ligament', side: 'right',
    description:
      'A flat triangular intra-capsular ligament from the fovea capitis of the femoral head to the transverse acetabular ligament. Carries the foveolar artery — a minor blood supply to the head in adults but the dominant supply in childhood, hence Legg-Calvé-Perthes disease when interrupted.',
  },
  {
    id: 'iliopectineal_bursa_r',
    name: 'Iliopectineal bursa (right)',
    region: 'hip', kind: 'bursa', side: 'right',
    description:
      'A large bursa between the iliopsoas tendon and the iliopectineal eminence. Communicates with the hip joint in ~15 % of adults. Inflammation causes anterior groin / hip pain reproduced by hip flexion against resistance.',
  },

  // ── KNEE ────────────────────────────────────────────────────────
  {
    id: 'articular_capsule_of_knee_joint_r',
    name: 'Articular capsule of knee joint (right)',
    region: 'knee', kind: 'capsule', side: 'right',
    description:
      'The largest joint capsule in the body, enclosing the femoro-tibial and patello-femoral articulations. The capsule is incomplete anteriorly — replaced by the patella and patellar ligament — and is reinforced on all sides by ligaments and muscle tendons.',
  },
  {
    id: 'anterior_cruciate_ligament_r',
    name: 'Anterior cruciate ligament (right)',
    latin: 'Ligamentum cruciatum anterius',
    region: 'knee', kind: 'ligament', side: 'right',
    description:
      'Runs from the anterior intercondylar area of the tibia, upward, backward and laterally to the medial side of the lateral femoral condyle. Prevents anterior translation of the tibia on the femur. The most commonly torn knee ligament — classic non-contact injury during pivoting deceleration with the foot planted.',
    facts: [
      'Most commonly injured knee ligament.',
      'Tested with the anterior drawer test and Lachman test.',
      'Often reconstructed using a hamstring or patellar tendon graft.',
    ],
  },
  {
    id: 'posterior_cruciate_ligament_r',
    name: 'Posterior cruciate ligament (right)',
    region: 'knee', kind: 'ligament', side: 'right',
    description:
      'The stronger of the two cruciate ligaments, running from the posterior intercondylar area of the tibia upward, forward and medially to the lateral side of the medial femoral condyle. Prevents posterior translation of the tibia. Classic injury is the "dashboard injury" — anterior tibial trauma in a flexed knee.',
  },
  {
    id: 'medial_meniscus_r',
    name: 'Medial meniscus (right)',
    region: 'knee', kind: 'meniscus', side: 'right',
    description:
      'A C-shaped fibrocartilaginous wedge between the medial femoral and tibial condyles. Firmly attached peripherally to the tibial collateral ligament — which is why it tears more often than the lateral meniscus. The classic "unhappy triad" (O\'Donoghue) is rupture of the medial meniscus, MCL and ACL together.',
    facts: [
      'Tears 5× more often than the lateral meniscus (due to tibial collateral attachment).',
      'O\'Donoghue\'s "unhappy triad" = medial meniscus + MCL + ACL.',
    ],
  },
  {
    id: 'lateral_meniscus_r',
    name: 'Lateral meniscus (right)',
    region: 'knee', kind: 'meniscus', side: 'right',
    description:
      'A nearly-circular fibrocartilaginous wedge between the lateral femoral and tibial condyles. Not attached to the fibular collateral ligament, so it is more mobile and tears less often. Discoid lateral meniscus is a congenital variant that predisposes to tearing in children.',
  },
  {
    id: 'fibular_collateral_ligament_r',
    name: 'Fibular collateral ligament (right)',
    region: 'knee', kind: 'ligament', side: 'right',
    description:
      'The cord-like lateral collateral ligament of the knee, running from the lateral femoral epicondyle to the head of the fibula. Separated from the lateral meniscus by the popliteus tendon. Resists varus stress at the knee.',
  },
  {
    id: 'medial_collatertal_ligament_r',
    name: 'Tibial (medial) collateral ligament (right)',
    region: 'knee', kind: 'ligament', side: 'right',
    description:
      'A broad flat band on the medial side of the knee, from the medial femoral epicondyle to the medial surface of the tibia ~5 cm below the joint line. Its deep fibres are continuous with the medial meniscus. Resists valgus stress.',
  },
  {
    id: 'suprapatellar_bursa_overlay_r',
    name: 'Suprapatellar bursa (right)',
    region: 'knee', kind: 'bursa', side: 'right',
    description:
      'The largest bursa of the knee, extending superiorly from the joint cavity deep to the quadriceps tendon. It communicates with the knee joint in adults and is the principal location where knee joint effusions accumulate ("ballottement" of the patella tests for this).',
  },

  // ── ANKLE ───────────────────────────────────────────────────────
  {
    id: 'capsule_of_talocrural_joint_r',
    name: 'Capsule of talocrural (ankle) joint (right)',
    region: 'ankle', kind: 'capsule', side: 'right',
    description:
      'A thin fibrous capsule enclosing the ankle (talocrural) joint between the tibia, fibula and talus. Reinforced on the medial side by the strong deltoid ligament, and on the lateral side by three discrete ligaments (anterior talofibular, calcaneofibular, posterior talofibular).',
  },
  {
    id: 'anterior_talofibular_ligament_r',
    name: 'Anterior talofibular ligament (right)',
    region: 'ankle', kind: 'ligament', side: 'right',
    description:
      'A short ligament from the anterior margin of the lateral malleolus to the neck of the talus. The weakest of the lateral ankle ligaments and the FIRST structure to tear in an inversion sprain — the most common musculoskeletal injury in humans.',
    facts: [
      'First ligament torn in a "rolled ankle" (inversion injury).',
      'Tested with the anterior drawer test of the ankle.',
    ],
  },
  {
    id: 'calcaneofibular_ligament_r',
    name: 'Calcaneofibular ligament (right)',
    region: 'ankle', kind: 'ligament', side: 'right',
    description:
      'A cord-like ligament from the tip of the lateral malleolus to the lateral surface of the calcaneus. Torn second (after the anterior talofibular ligament) in a severe lateral ankle sprain.',
  },

  // ── FOOT ────────────────────────────────────────────────────────
  {
    id: 'long_plantar_ligament_r',
    name: 'Long plantar ligament',
    region: 'foot', kind: 'ligament', side: 'center',
    description:
      'The longest of the foot ligaments, from the plantar surface of the calcaneus to the bases of the lateral metatarsals (and to the cuboid). One of three plantar ligaments that maintain the longitudinal arch of the foot, alongside the short plantar ligament and the plantar calcaneonavicular (spring) ligament.',
  },
  {
    id: 'plantar_calcaneonavicular_ligament_r',
    name: 'Plantar calcaneonavicular ligament ("spring ligament") (right)',
    region: 'foot', kind: 'ligament', side: 'right',
    description:
      'A broad, dense band from the sustentaculum tali of the calcaneus to the inferior surface of the navicular. Supports the head of the talus from below — the keystone of the medial longitudinal arch — and is critical in maintaining the arch. Laxity contributes to acquired flatfoot.',
  },
  {
    id: 'subcutaneous_calcaneal_bursa_r',
    name: 'Subcutaneous calcaneal bursa (right)',
    region: 'foot', kind: 'bursa', side: 'right',
    description:
      'A bursa over the posterior aspect of the heel, between the skin and the calcaneal tendon (Achilles) insertion. Inflammation (retrocalcaneal bursitis) causes posterior heel pain, often associated with overuse or ill-fitting shoes.',
  },
];

export const ALL_ARTICULAR: ArticularData[] = ENTRIES;

const _map = new Map<string, ArticularData>();
for (const entry of ENTRIES) _map.set(entry.id, entry);

// ─── Kind → region map (fallback default region per kind) ───────────

const KIND_DEFAULT_REGION: Record<ArticularKind, ArticularRegion> = {
  capsule:     'knee',
  cartilage:   'knee',
  labrum_disc: 'shoulder',
  meniscus:    'knee',
  ligament:    'knee',
  bursa:       'knee',
  synovial:    'knee',
  retinaculum: 'wrist',
};

// ─── Region classifier (used by the renderer to bucket meshes by name) ─

const REGION_PATTERNS: Array<[RegExp, ArticularRegion]> = [
  // Names that would also fit the wrong pattern further down, or none at all.
  [/retinaculum of ankle|fibular retinaculum|tibionavicular/i, 'ankle'],
  [/\btoe\b|ligaments? of (proximal|distal) interphalangeal|interphalangeal(?! joint)|bursa of tibialis anterior/i, 'foot'],
  [/prepatellar|bursa of sartorius|tuberosity of tibia/i, 'knee'],
  [/coracoclavicular|humeral ligament|steroclavicular/i, 'shoulder'],
  [/bursa of triceps/i, 'elbow'],
  [/distal phalangeal/i, 'hand'],
  [/ishciofemoral/i, 'hip'],

  // Specific tissue with multi-region overlap — pelvis must come before hip.
  [/(sacro.iliac|sacrospin|sacrotuber|interpubic|iliolumbar|\bpubic ligament|intercornual)/i, 'pelvis'],

  // Hand-specific
  [/(metacarp|carpometacarp|interphalangeal|metacarpophalangeal|finger|annular ligament.*(finger|of \d)|cruciform.*(finger|of \d)|palmar.*(metacarp|finger|interphalangeal|carpomet|lunotr|scaph|capitoha|trapezoid|triq|hamate|ulnopisi|ulnotr|radioscaph|radiate carp)|dorsal metacarpal|deep transverse metacarp|dorsal intercarp|dorsal scapho|dorsal ulno|dorsal radiocarp|interosseous metacarpal|fibrous sheath of digits|synovial sheaths of fingers|capitohamate|lunotriquetral|scapholunate|scaphocapitate|scaphotrapeziotrapezoidal|trapezo|pisotriquetral|pisohamate|pisometacarpal|triquetro|trapezoideocapitate|ulnopisiform|ulnotriquetral)/i, 'hand'],

  // Wrist
  [/(radiocarpal|radioulnar|radio.ulnar|wrist|carpal|extensor retinaculum of wrist|flexor retinaculum|triangular fibro)/i, 'wrist'],

  // Elbow
  [/(elbow|olecranon|cubital|bicipitoradial|quadrate ligament|radial annular|radial collateral|ulnar collateral)/i, 'elbow'],

  // Shoulder
  [/(glenohumeral|glenoid|acromio|coracoid|coraco|sternoclav|interclav|costoclav|conoid|trapezoid ligament.*coraco|infraspinat|supraspinat|subscapular|subdeltoid|subacromial|subcutaneous acromial|scapular ligament|teres major|latissimus|trapezius|serratus)/i, 'shoulder'],

  // Foot-specific (toes, plantar, tarsals)
  [/(toe|annular.*toe|metatars|tarsometatars|interphalangeal joints|intersesamoid|plantar|calcaneo(cubo|navicu)|cubo|navicul|cunei|long plantar|bifurcatum|cervical ligament|metatarsal interosseous|subfascial|subcutaneous calcaneal|subtendinous calcaneal|talonavicular)/i, 'foot'],

  // Ankle
  [/(ankle|talocrural|talofibular|talocalcaneal|tibiofibular|tibiotalar|tibionavicular|tibiocalcaneal|calcaneofibular|retinaculum of ankle|malleolus|extensor retinaculum)/i, 'ankle'],

  // Knee
  [/(knee|cruciate|meniscus|patellar|patella|prepatellar|infrapatellar|suprapatellar|fibular collateral|fibular head|popliteal|pes anserin|gastrocnemius|biceps femoris|semimembran|menisco|medial collat|arcuate|transverse ligament of knee)/i, 'knee'],

  // Hip
  [/(hip|coxal|acetabul|iliofemor|pubofemor|ischiofemor|iliac|iliopectin|trochanteric|gluteal|piriformis|obturator|head of femur)/i, 'hip'],
];

export function classifyArticularRegion(name: string): ArticularRegion | null {
  for (const [re, region] of REGION_PATTERNS) {
    if (re.test(name)) return region;
  }
  return null;
}

// ─── Kind classifier ─────────────────────────────────────────────────

const KIND_PATTERNS: Array<[RegExp, ArticularKind]> = [
  [/labrum|triangular fibro.*disc|\barticular disc\b/i, 'labrum_disc'],
  [/meniscus|menisco/i, 'meniscus'],
  [/retinaculum/i, 'retinaculum'],
  [/bursa/i, 'bursa'],
  [/synovi/i, 'synovial'],
  [/capsule/i, 'capsule'],
  [/cartilage/i, 'cartilage'],
  [/\bdisc\b/i, 'labrum_disc'],
  [/ligament/i, 'ligament'],
];

export function classifyArticularKind(name: string): ArticularKind {
  for (const [re, kind] of KIND_PATTERNS) {
    if (re.test(name)) return kind;
  }
  return 'ligament'; // last-resort default
}

// ─── Lookups ─────────────────────────────────────────────────────────

export function getArticularByIdStrict(id: string): ArticularData | undefined {
  return _map.get(id);
}

export function getArticularById(id: string): ArticularData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  // Synthesise from id — best we can do for uncurated leaves.
  const side: ArticularData['side'] = /_l$/i.test(id)
    ? 'left'
    : /_r$/i.test(id)
      ? 'right'
      : 'center';
  const pretty = prettifyArticularName(id);
  const kind = classifyArticularKind(pretty);
  const region = classifyArticularRegion(pretty) ?? KIND_DEFAULT_REGION[kind];
  return {
    id,
    name: pretty,
    region,
    kind,
    side,
    description: '',
  };
}

export function prettifyArticularName(raw: string): string {
  return raw
    .replace(/\.(r|l)\s*$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

// ─── UI labels ──────────────────────────────────────────────────────

export const ARTICULAR_REGION_LABEL: Record<ArticularRegion, string> = {
  shoulder: 'Shoulder',
  elbow:    'Elbow',
  wrist:    'Wrist',
  hand:     'Hand',
  pelvis:   'Pelvic girdle',
  hip:      'Hip',
  knee:     'Knee',
  ankle:    'Ankle',
  foot:     'Foot',
};

export const ARTICULAR_KIND_LABEL: Record<ArticularKind, string> = {
  capsule:     'Joint capsule',
  cartilage:   'Articular cartilage',
  labrum_disc: 'Labrum / disc',
  meniscus:    'Meniscus',
  ligament:    'Ligament',
  bursa:       'Bursa',
  synovial:    'Synovial membrane',
  retinaculum: 'Retinaculum',
};
