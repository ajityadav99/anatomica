/**
 * ANATOMICA — Complete Skeletal System Bone Metadata
 *
 * Each bone entry contains:
 *   - Anatomical data (name, latin, classification, landmarks, articulations)
 *   - Clinical notes and NEET exam tips
 *   - Quiz data for the identify-the-structure game
 *   - 3D positioning data (position, scale, rotation) relative to pelvis origin
 *   - Geometry type for procedural rendering (until GLB models are loaded)
 *
 * Coordinate system: Y-up, X-right, Z-forward, origin at pelvis center
 * Scale: 1 unit = 1 cm
 */

export type BoneClassification =
  | 'long'
  | 'short'
  | 'flat'
  | 'irregular'
  | 'sesamoid'
  | 'pneumatic';

export type BoneRegion =
  | 'skull'
  | 'vertebral'
  | 'thoracic_cage'
  | 'upper_limb'
  | 'lower_limb'
  | 'pelvic_girdle';

export type ProceduralShape =
  | 'sphere'
  | 'capsule'
  | 'cylinder'
  | 'box'
  | 'cone'
  | 'torus'
  | 'custom';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BoneData {
  id: string;
  name: string;
  latin: string;
  classification: BoneClassification;
  region: BoneRegion;
  subRegion: string;
  side?: 'left' | 'right' | 'center';
  paired: boolean;

  // Anatomical details
  landmarks: string[];
  articulations: string[];
  muscleAttachments: string[];
  clinicalNotes: string;
  neetTips: string;

  // 3D positioning (procedural fallback)
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
  shape: ProceduralShape;
  color?: string;

  // Quiz
  quiz: QuizQuestion[];
}

// ─── BONE COLOR PALETTE ──────────────────────────────────────────────
export const BONE_COLORS = {
  cortical: '#f5e6d3',      // Standard cortical bone
  cancellous: '#ede0d0',    // Spongy bone (vertebrae)
  cartilage: '#dce8e8',     // Cartilaginous areas
  skull: '#f0dcc8',         // Cranial bones
  teeth: '#faf3e8',         // Dental
};

// ─── SKULL BONES ─────────────────────────────────────────────────────

const skullBones: BoneData[] = [
  {
    id: 'frontal',
    name: 'Frontal Bone',
    latin: 'Os frontale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'cranium',
    paired: false,
    landmarks: ['Glabella', 'Supraorbital margin', 'Frontal tuberosity', 'Superciliary arch', 'Zygomatic process'],
    articulations: ['Parietal (2)', 'Sphenoid', 'Ethmoid', 'Nasal (2)', 'Maxilla (2)', 'Lacrimal (2)', 'Zygomatic (2)'],
    muscleAttachments: ['Temporalis', 'Orbicularis oculi', 'Corrugator supercilii'],
    clinicalNotes: 'Contains frontal sinuses. Fractures may cause CSF rhinorrhea. Metopic suture may persist in adults (metopism ~8%).',
    neetTips: 'Frontal bone forms the forehead and roof of orbits. Contains frontal sinuses that drain into middle meatus via frontonasal duct. Important: frontal fontanelle (anterior) closes at 18 months.',
    position: [0, 77, 5],
    scale: [12, 6, 10],
    rotation: [0.15, 0, 0],
    shape: 'sphere',
    quiz: [
      {
        question: 'Which fontanelle is formed at the junction of the frontal and parietal bones?',
        options: ['Anterior (Bregma)', 'Posterior (Lambda)', 'Mastoid', 'Sphenoidal'],
        correctIndex: 0,
        explanation: 'The anterior fontanelle (bregma) is at the junction of frontal and both parietal bones. It closes at ~18 months.'
      },
      {
        question: 'The frontal sinus drains into which meatus?',
        options: ['Inferior meatus', 'Middle meatus', 'Superior meatus', 'Sphenoethmoidal recess'],
        correctIndex: 1,
        explanation: 'The frontal sinus drains into the middle meatus via the frontonasal duct (hiatus semilunaris).'
      }
    ],
  },
  {
    id: 'parietal_l',
    name: 'Parietal Bone (Left)',
    latin: 'Os parietale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'cranium',
    side: 'left',
    paired: true,
    landmarks: ['Parietal tuberosity', 'Superior temporal line', 'Inferior temporal line', 'Parietal foramen'],
    articulations: ['Frontal', 'Occipital', 'Temporal', 'Sphenoid', 'Opposite parietal'],
    muscleAttachments: ['Temporalis'],
    clinicalNotes: 'Middle meningeal artery runs in groove on inner surface — extradural hematoma risk. Parietal foramen is an emissary vein route.',
    neetTips: 'Parietal bones form most of the cranial vault. The sagittal suture runs between the two parietals. Pterion (thinnest part of skull) is at the junction of parietal, temporal, frontal, and greater wing of sphenoid.',
    position: [-7, 82, -2],
    scale: [6, 6, 8],
    rotation: [0, 0, 0],
    shape: 'sphere',
    quiz: [
      {
        question: 'The pterion overlies which artery?',
        options: ['Superficial temporal', 'Middle meningeal', 'Anterior cerebral', 'Posterior cerebral'],
        correctIndex: 1,
        explanation: 'The pterion overlies the anterior branch of the middle meningeal artery. Fracture here causes extradural (epidural) hematoma.'
      }
    ],
  },
  {
    id: 'parietal_r',
    name: 'Parietal Bone (Right)',
    latin: 'Os parietale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'cranium',
    side: 'right',
    paired: true,
    landmarks: ['Parietal tuberosity', 'Superior temporal line', 'Inferior temporal line', 'Parietal foramen'],
    articulations: ['Frontal', 'Occipital', 'Temporal', 'Sphenoid', 'Opposite parietal'],
    muscleAttachments: ['Temporalis'],
    clinicalNotes: 'Middle meningeal artery runs in groove on inner surface — extradural hematoma risk.',
    neetTips: 'Same as left parietal. Remember: sagittal suture = between parietals, coronal suture = between frontal and parietals, lambdoid suture = between parietals and occipital.',
    position: [7, 82, -2],
    scale: [6, 6, 8],
    rotation: [0, 0, 0],
    shape: 'sphere',
    quiz: [
      {
        question: 'Which suture separates the two parietal bones?',
        options: ['Coronal', 'Sagittal', 'Lambdoid', 'Squamous'],
        correctIndex: 1,
        explanation: 'The sagittal suture runs anteroposteriorly between the two parietal bones along the midline.'
      }
    ],
  },
  {
    id: 'occipital',
    name: 'Occipital Bone',
    latin: 'Os occipitale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'cranium',
    paired: false,
    landmarks: ['Foramen magnum', 'External occipital protuberance (inion)', 'Occipital condyles', 'Hypoglossal canal', 'Superior/Inferior nuchal lines'],
    articulations: ['Parietal (2)', 'Temporal (2)', 'Sphenoid', 'Atlas (C1)'],
    muscleAttachments: ['Trapezius', 'Sternocleidomastoid', 'Semispinalis capitis', 'Rectus capitis posterior'],
    clinicalNotes: 'Foramen magnum transmits spinal cord, vertebral arteries, spinal accessory nerve (CN XI ascending portion). Occipital condyle fractures can be life-threatening.',
    neetTips: 'Foramen magnum is the largest foramen in the skull. Structures passing through: medulla oblongata, vertebral arteries, spinal accessory nerve (ascending part), meninges. Hypoglossal canal transmits CN XII.',
    position: [0, 76, -10],
    scale: [10, 7, 5],
    rotation: [-0.3, 0, 0],
    shape: 'sphere',
    quiz: [
      {
        question: 'Which cranial nerve passes through the hypoglossal canal?',
        options: ['CN X', 'CN XI', 'CN XII', 'CN IX'],
        correctIndex: 2,
        explanation: 'CN XII (Hypoglossal nerve) passes through the hypoglossal canal in the occipital bone to innervate tongue muscles.'
      }
    ],
  },
  {
    id: 'temporal_l',
    name: 'Temporal Bone (Left)',
    latin: 'Os temporale',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'cranium',
    side: 'left',
    paired: true,
    landmarks: ['Mastoid process', 'Styloid process', 'Zygomatic process', 'Petrous part', 'External acoustic meatus', 'Internal acoustic meatus', 'Carotid canal', 'Jugular foramen'],
    articulations: ['Parietal', 'Occipital', 'Sphenoid', 'Zygomatic', 'Mandible (TMJ)'],
    muscleAttachments: ['Temporalis', 'Masseter (zygomatic arch)', 'Sternocleidomastoid (mastoid)', 'Digastric (mastoid notch)'],
    clinicalNotes: 'Houses middle and inner ear. Mastoiditis can spread infection to posterior cranial fossa. Petrous part contains carotid canal and internal acoustic meatus (CN VII, VIII).',
    neetTips: 'Temporal bone has 4 parts: squamous, petrous, tympanic, mastoid. Internal acoustic meatus transmits CN VII and CN VIII. Stylomastoid foramen — CN VII exits skull here.',
    position: [-10, 73, 1],
    scale: [3, 5, 6],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which nerve exits through the stylomastoid foramen?',
        options: ['CN V', 'CN VII', 'CN IX', 'CN XI'],
        correctIndex: 1,
        explanation: 'CN VII (Facial nerve) exits the skull through the stylomastoid foramen in the temporal bone.'
      }
    ],
  },
  {
    id: 'temporal_r',
    name: 'Temporal Bone (Right)',
    latin: 'Os temporale',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'cranium',
    side: 'right',
    paired: true,
    landmarks: ['Mastoid process', 'Styloid process', 'Zygomatic process', 'Petrous part', 'External acoustic meatus', 'Internal acoustic meatus'],
    articulations: ['Parietal', 'Occipital', 'Sphenoid', 'Zygomatic', 'Mandible (TMJ)'],
    muscleAttachments: ['Temporalis', 'Masseter (zygomatic arch)', 'Sternocleidomastoid (mastoid)'],
    clinicalNotes: 'Same as left temporal. Petrous part is the densest bone in the body.',
    neetTips: 'The petrous part of temporal bone is the hardest bone in the body. Houses the organs of hearing and balance.',
    position: [10, 73, 1],
    scale: [3, 5, 6],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which part of the temporal bone houses the inner ear?',
        options: ['Squamous', 'Petrous', 'Tympanic', 'Mastoid'],
        correctIndex: 1,
        explanation: 'The petrous part of the temporal bone houses the inner ear (cochlea and semicircular canals).'
      }
    ],
  },
  {
    id: 'sphenoid',
    name: 'Sphenoid Bone',
    latin: 'Os sphenoidale',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'cranium',
    paired: false,
    landmarks: ['Sella turcica', 'Greater wing', 'Lesser wing', 'Pterygoid processes', 'Optic canal', 'Superior orbital fissure', 'Foramen rotundum', 'Foramen ovale', 'Foramen spinosum'],
    articulations: ['Frontal', 'Parietal (2)', 'Temporal (2)', 'Occipital', 'Ethmoid', 'Zygomatic (2)', 'Palatine (2)', 'Vomer'],
    muscleAttachments: ['Temporalis', 'Lateral pterygoid', 'Medial pterygoid'],
    clinicalNotes: 'Sella turcica houses the pituitary gland. Pituitary tumors can compress the optic chiasm (bitemporal hemianopia). Sphenoid sinus infection can spread to cavernous sinus.',
    neetTips: 'Sphenoid is the "keystone" of the skull — articulates with all other cranial bones. Key foramina: optic canal (CN II, ophthalmic artery), superior orbital fissure (CN III, IV, V1, VI), foramen rotundum (CN V2), foramen ovale (CN V3), foramen spinosum (middle meningeal artery).',
    position: [0, 72, 2],
    scale: [14, 3, 6],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which structure passes through the foramen ovale?',
        options: ['CN V1', 'CN V2', 'CN V3', 'Middle meningeal artery'],
        correctIndex: 2,
        explanation: 'The mandibular division of the trigeminal nerve (CN V3) passes through foramen ovale. Middle meningeal artery passes through foramen spinosum.'
      },
      {
        question: 'The sella turcica houses which gland?',
        options: ['Pineal', 'Thyroid', 'Pituitary', 'Thymus'],
        correctIndex: 2,
        explanation: 'The pituitary gland sits in the sella turcica (hypophyseal fossa) of the sphenoid bone.'
      }
    ],
  },
  {
    id: 'ethmoid',
    name: 'Ethmoid Bone',
    latin: 'Os ethmoidale',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'cranium',
    paired: false,
    landmarks: ['Cribriform plate', 'Crista galli', 'Perpendicular plate', 'Superior/Middle nasal conchae', 'Ethmoidal labyrinth (air cells)'],
    articulations: ['Frontal', 'Sphenoid', 'Nasal (2)', 'Maxilla (2)', 'Lacrimal (2)', 'Palatine (2)', 'Inferior nasal concha (2)', 'Vomer'],
    muscleAttachments: [],
    clinicalNotes: 'Cribriform plate fractures → CSF rhinorrhea (CSF leak through nose). Anosmia risk from CN I damage. Ethmoidal sinusitis can cause orbital cellulitis (paper-thin lamina papyracea).',
    neetTips: 'Cribriform plate transmits olfactory nerve fibers (CN I). Crista galli — attachment for falx cerebri. Perpendicular plate forms upper nasal septum. Lamina papyracea is the thinnest bone wall separating ethmoid air cells from orbit.',
    position: [0, 72, 6],
    scale: [3, 2, 3],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which cranial nerve passes through the cribriform plate?',
        options: ['CN I', 'CN II', 'CN V1', 'CN VII'],
        correctIndex: 0,
        explanation: 'CN I (Olfactory nerve) fibers pass through multiple small foramina in the cribriform plate of the ethmoid bone.'
      }
    ],
  },
  {
    id: 'mandible',
    name: 'Mandible',
    latin: 'Mandibula',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    paired: false,
    landmarks: ['Mental foramen', 'Mandibular foramen', 'Coronoid process', 'Condylar process (head)', 'Angle of mandible', 'Mental protuberance', 'Ramus', 'Body', 'Lingula', 'Mylohyoid line'],
    articulations: ['Temporal bone (TMJ — temporomandibular joint)'],
    muscleAttachments: ['Masseter', 'Temporalis (coronoid)', 'Medial pterygoid', 'Lateral pterygoid (condyle)', 'Digastric', 'Mylohyoid', 'Geniohyoid', 'Genioglossus', 'Buccinator'],
    clinicalNotes: 'Most common facial bone fracture. Inferior alveolar nerve runs through mandibular canal — numbness after fracture or dental procedures. TMJ disorders are common.',
    neetTips: 'Mandible is the largest and strongest facial bone. Only movable skull bone (via TMJ). Mental foramen transmits mental nerve (branch of CN V3). Inferior alveolar nerve enters via mandibular foramen (landmark: lingula). Mandible ossifies in membrane (intramembranous ossification) around Meckel\'s cartilage.',
    position: [0, 63, 6],
    scale: [11, 4, 7],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which is the only movable bone of the skull?',
        options: ['Maxilla', 'Mandible', 'Vomer', 'Zygomatic'],
        correctIndex: 1,
        explanation: 'The mandible is the only movable bone of the skull, articulating via the temporomandibular joint (TMJ).'
      },
      {
        question: 'The inferior alveolar nerve is a branch of which division of CN V?',
        options: ['V1 (Ophthalmic)', 'V2 (Maxillary)', 'V3 (Mandibular)', 'Motor root'],
        correctIndex: 2,
        explanation: 'The inferior alveolar nerve is a branch of the mandibular division (V3) of the trigeminal nerve.'
      }
    ],
  },
  {
    id: 'maxilla_l',
    name: 'Maxilla (Left)',
    latin: 'Maxilla',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'left',
    paired: true,
    landmarks: ['Infraorbital foramen', 'Maxillary sinus', 'Alveolar process', 'Palatine process', 'Frontal process', 'Zygomatic process', 'Anterior nasal spine'],
    articulations: ['Frontal', 'Ethmoid', 'Nasal', 'Lacrimal', 'Zygomatic', 'Palatine', 'Inferior nasal concha', 'Vomer', 'Opposite maxilla'],
    muscleAttachments: ['Orbicularis oris', 'Levator labii superioris', 'Levator anguli oris', 'Buccinator'],
    clinicalNotes: 'Maxillary sinus is the largest paranasal sinus. Le Fort fracture classification (I, II, III). Root tips of premolars/molars project into maxillary sinus floor.',
    neetTips: 'Maxilla contributes to: floor of orbit, lateral wall and floor of nasal cavity, hard palate, infraorbital canal. Maxillary sinus drains into middle meatus via hiatus semilunaris. Infraorbital nerve (CN V2 branch) exits via infraorbital foramen.',
    position: [-3, 69, 8],
    scale: [4, 4, 4],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'The maxillary sinus drains into which meatus?',
        options: ['Inferior meatus', 'Middle meatus', 'Superior meatus', 'Sphenoethmoidal recess'],
        correctIndex: 1,
        explanation: 'The maxillary sinus drains into the middle meatus via the hiatus semilunaris.'
      }
    ],
  },
  {
    id: 'maxilla_r',
    name: 'Maxilla (Right)',
    latin: 'Maxilla',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'right',
    paired: true,
    landmarks: ['Infraorbital foramen', 'Maxillary sinus', 'Alveolar process', 'Palatine process'],
    articulations: ['Frontal', 'Ethmoid', 'Nasal', 'Lacrimal', 'Zygomatic', 'Palatine', 'Inferior nasal concha', 'Vomer', 'Opposite maxilla'],
    muscleAttachments: ['Orbicularis oris', 'Levator labii superioris', 'Buccinator'],
    clinicalNotes: 'Same as left maxilla.',
    neetTips: 'Paired bone — both maxillae together form the upper jaw, anterior hard palate, and floor of the nose.',
    position: [3, 69, 8],
    scale: [4, 4, 4],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'zygomatic_l',
    name: 'Zygomatic Bone (Left)',
    latin: 'Os zygomaticum',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'left',
    paired: true,
    landmarks: ['Zygomaticofacial foramen', 'Zygomaticotemporal foramen', 'Orbital surface', 'Temporal process'],
    articulations: ['Frontal', 'Maxilla', 'Temporal', 'Sphenoid (greater wing)'],
    muscleAttachments: ['Masseter', 'Zygomaticus major', 'Zygomaticus minor'],
    clinicalNotes: 'Zygomatic arch fractures (tripod fracture) common in facial trauma. Forms the cheek prominence.',
    neetTips: 'Forms the prominence of the cheek. Contributes to lateral wall and floor of orbit. The zygomatic arch (zygomatic + temporal process) gives origin to the masseter muscle.',
    position: [-8, 71, 8],
    scale: [3, 2.5, 2],
    rotation: [0, 0.3, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'zygomatic_r',
    name: 'Zygomatic Bone (Right)',
    latin: 'Os zygomaticum',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'right',
    paired: true,
    landmarks: ['Zygomaticofacial foramen', 'Orbital surface', 'Temporal process'],
    articulations: ['Frontal', 'Maxilla', 'Temporal', 'Sphenoid'],
    muscleAttachments: ['Masseter', 'Zygomaticus major', 'Zygomaticus minor'],
    clinicalNotes: 'Same as left zygomatic.',
    neetTips: 'Paired facial bone forming the cheekbone.',
    position: [8, 71, 8],
    scale: [3, 2.5, 2],
    rotation: [0, -0.3, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'nasal_l',
    name: 'Nasal Bone (Left)',
    latin: 'Os nasale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'face',
    side: 'left',
    paired: true,
    landmarks: ['Nasal bridge'],
    articulations: ['Frontal', 'Ethmoid (perpendicular plate)', 'Maxilla', 'Opposite nasal bone'],
    muscleAttachments: [],
    clinicalNotes: 'Most commonly fractured facial bone (nasal bone fracture).',
    neetTips: 'Small paired bones forming the bridge of the nose. Most commonly fractured facial bone.',
    position: [-1, 72, 10],
    scale: [1, 2, 0.5],
    rotation: [0.2, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which is the most commonly fractured facial bone?',
        options: ['Mandible', 'Maxilla', 'Nasal bone', 'Zygomatic bone'],
        correctIndex: 2,
        explanation: 'The nasal bones are the most commonly fractured facial bones due to their prominent, exposed position.'
      }
    ],
  },
  {
    id: 'nasal_r',
    name: 'Nasal Bone (Right)',
    latin: 'Os nasale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'face',
    side: 'right',
    paired: true,
    landmarks: ['Nasal bridge'],
    articulations: ['Frontal', 'Ethmoid', 'Maxilla', 'Opposite nasal bone'],
    muscleAttachments: [],
    clinicalNotes: 'Same as left nasal bone.',
    neetTips: 'Paired — two nasal bones together form the bony bridge of the nose.',
    position: [1, 72, 10],
    scale: [1, 2, 0.5],
    rotation: [0.2, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'lacrimal_l',
    name: 'Lacrimal Bone (Left)',
    latin: 'Os lacrimale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'face',
    side: 'left',
    paired: true,
    landmarks: ['Lacrimal groove (for nasolacrimal duct)'],
    articulations: ['Frontal', 'Ethmoid', 'Maxilla', 'Inferior nasal concha'],
    muscleAttachments: [],
    clinicalNotes: 'Smallest facial bone. Contains the lacrimal groove which forms part of the nasolacrimal canal.',
    neetTips: 'Smallest bone of the face. Forms part of the medial wall of the orbit. The lacrimal groove houses the lacrimal sac.',
    position: [-3, 73, 8],
    scale: [0.8, 1.2, 0.3],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which is the smallest bone of the face?',
        options: ['Nasal', 'Lacrimal', 'Vomer', 'Inferior nasal concha'],
        correctIndex: 1,
        explanation: 'The lacrimal bone is the smallest bone of the face, located in the medial wall of the orbit.'
      }
    ],
  },
  {
    id: 'lacrimal_r',
    name: 'Lacrimal Bone (Right)',
    latin: 'Os lacrimale',
    classification: 'flat',
    region: 'skull',
    subRegion: 'face',
    side: 'right',
    paired: true,
    landmarks: ['Lacrimal groove'],
    articulations: ['Frontal', 'Ethmoid', 'Maxilla', 'Inferior nasal concha'],
    muscleAttachments: [],
    clinicalNotes: 'Same as left lacrimal bone.',
    neetTips: 'Paired facial bone. Thinnest bone of the orbit.',
    position: [3, 73, 8],
    scale: [0.8, 1.2, 0.3],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'vomer',
    name: 'Vomer',
    latin: 'Vomer',
    classification: 'flat',
    region: 'skull',
    subRegion: 'face',
    paired: false,
    landmarks: ['Ala of vomer'],
    articulations: ['Sphenoid', 'Ethmoid (perpendicular plate)', 'Maxilla (2)', 'Palatine (2)'],
    muscleAttachments: [],
    clinicalNotes: 'Deviated nasal septum often involves the vomer. Important in septal surgery.',
    neetTips: 'Forms the posteroinferior part of the nasal septum. Nasal septum = perpendicular plate of ethmoid (upper) + vomer (lower) + septal cartilage (anterior).',
    position: [0, 70, 6],
    scale: [0.3, 3, 3],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which bones form the bony nasal septum?',
        options: ['Vomer and perpendicular plate of ethmoid', 'Nasal bones and maxilla', 'Palatine and sphenoid', 'Lacrimal and frontal'],
        correctIndex: 0,
        explanation: 'The bony nasal septum is formed by the vomer (posteroinferior) and perpendicular plate of the ethmoid (posterosuperior).'
      }
    ],
  },
  {
    id: 'palatine_l',
    name: 'Palatine Bone (Left)',
    latin: 'Os palatinum',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'left',
    paired: true,
    landmarks: ['Horizontal plate', 'Perpendicular plate', 'Greater palatine foramen', 'Lesser palatine foramen'],
    articulations: ['Maxilla', 'Sphenoid', 'Ethmoid', 'Vomer', 'Inferior nasal concha', 'Opposite palatine'],
    muscleAttachments: ['Musculus uvulae', 'Tensor veli palatini'],
    clinicalNotes: 'Greater palatine nerve block used in dentistry. Greater palatine artery important for palatal flaps.',
    neetTips: 'L-shaped bone with horizontal and perpendicular plates. Horizontal plate forms the posterior 1/3 of the hard palate. Greater palatine foramen transmits greater palatine nerve and vessels.',
    position: [-2, 66, 3],
    scale: [2, 2, 2],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'palatine_r',
    name: 'Palatine Bone (Right)',
    latin: 'Os palatinum',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'right',
    paired: true,
    landmarks: ['Horizontal plate', 'Perpendicular plate'],
    articulations: ['Maxilla', 'Sphenoid', 'Ethmoid', 'Vomer', 'Inferior nasal concha', 'Opposite palatine'],
    muscleAttachments: ['Musculus uvulae', 'Tensor veli palatini'],
    clinicalNotes: 'Same as left palatine.',
    neetTips: 'Forms posterior hard palate and part of nasal cavity floor.',
    position: [2, 66, 3],
    scale: [2, 2, 2],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'inferior_concha_l',
    name: 'Inferior Nasal Concha (Left)',
    latin: 'Concha nasalis inferior',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'left',
    paired: true,
    landmarks: ['Maxillary process', 'Ethmoidal process', 'Lacrimal process'],
    articulations: ['Maxilla', 'Palatine', 'Ethmoid', 'Lacrimal'],
    muscleAttachments: [],
    clinicalNotes: 'Hypertrophy of inferior turbinate causes nasal obstruction. Turbinate reduction surgery.',
    neetTips: 'Only nasal concha that is a separate bone (superior and middle conchae are part of ethmoid). Inferior meatus lies below it — nasolacrimal duct opens here.',
    position: [-2, 70, 8],
    scale: [0.8, 1, 2.5],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which meatus receives the nasolacrimal duct opening?',
        options: ['Inferior meatus', 'Middle meatus', 'Superior meatus', 'Sphenoethmoidal recess'],
        correctIndex: 0,
        explanation: 'The nasolacrimal duct opens into the inferior meatus, below the inferior nasal concha.'
      }
    ],
  },
  {
    id: 'inferior_concha_r',
    name: 'Inferior Nasal Concha (Right)',
    latin: 'Concha nasalis inferior',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    side: 'right',
    paired: true,
    landmarks: ['Maxillary process', 'Ethmoidal process'],
    articulations: ['Maxilla', 'Palatine', 'Ethmoid', 'Lacrimal'],
    muscleAttachments: [],
    clinicalNotes: 'Same as left inferior concha.',
    neetTips: 'Separate bone — not part of the ethmoid.',
    position: [2, 70, 8],
    scale: [0.8, 1, 2.5],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'hyoid',
    name: 'Hyoid Bone',
    latin: 'Os hyoideum',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'face',
    paired: false,
    landmarks: ['Body', 'Greater horns (cornua)', 'Lesser horns (cornua)'],
    articulations: [],
    muscleAttachments: ['Geniohyoid', 'Mylohyoid', 'Stylohyoid', 'Digastric', 'Thyrohyoid', 'Sternohyoid', 'Omohyoid', 'Hyoglossus', 'Genioglossus', 'Middle constrictor'],
    clinicalNotes: 'Only bone that does not articulate with any other bone. Fracture of hyoid is forensic evidence of strangulation/hanging.',
    neetTips: 'The hyoid does NOT articulate with any other bone — it is suspended by muscles and ligaments. Located at C3 vertebral level. Hyoid bone fracture = strong forensic indicator of strangulation. Develops from 2nd and 3rd pharyngeal arches.',
    position: [0, 58, 6],
    scale: [3.5, 1, 1.5],
    rotation: [0, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'Which bone does not articulate with any other bone?',
        options: ['Patella', 'Hyoid', 'Coccyx', 'Stapes'],
        correctIndex: 1,
        explanation: 'The hyoid bone is the only bone that does not articulate with any other bone. It is suspended by muscles and the stylohyoid ligament.'
      }
    ],
  },
  // ─── AUDITORY OSSICLES (6 bones: 3 per side) ─────────────────────
  {
    id: 'malleus_l',
    name: 'Malleus (Left)',
    latin: 'Malleus',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'auditory_ossicle',
    side: 'left',
    paired: true,
    landmarks: ['Head', 'Neck', 'Handle (manubrium)', 'Lateral process', 'Anterior process'],
    articulations: ['Incus (incudomalleolar joint)', 'Tympanic membrane (attached via handle)'],
    muscleAttachments: ['Tensor tympani (inserts on handle)'],
    clinicalNotes: 'Largest auditory ossicle. Handle is embedded in tympanic membrane. Tensor tympani dampens vibrations (trigeminal nerve V3).',
    neetTips: 'Malleus = "hammer". Largest ossicle. Handle attached to tympanic membrane. Tensor tympani muscle (V3) inserts on it. Develops from 1st pharyngeal arch (Meckel\'s cartilage).',
    position: [5, 70, -6],
    scale: [0.3, 0.5, 0.2],
    rotation: [0, 0, 0.3],
    shape: 'capsule',
    quiz: [{
      question: 'Which auditory ossicle is attached to the tympanic membrane?',
      options: ['Malleus', 'Incus', 'Stapes', 'Cochlea'],
      correctIndex: 0,
      explanation: 'The handle (manubrium) of the malleus is embedded in the tympanic membrane and transmits vibrations to the incus.'
    }],
  },
  {
    id: 'malleus_r',
    name: 'Malleus (Right)',
    latin: 'Malleus',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'auditory_ossicle',
    side: 'right',
    paired: true,
    landmarks: ['Head', 'Neck', 'Handle (manubrium)', 'Lateral process', 'Anterior process'],
    articulations: ['Incus (incudomalleolar joint)', 'Tympanic membrane (attached via handle)'],
    muscleAttachments: ['Tensor tympani (inserts on handle)'],
    clinicalNotes: 'Largest auditory ossicle. Handle is embedded in tympanic membrane.',
    neetTips: 'Malleus = "hammer". Largest ossicle. Handle attached to tympanic membrane. Tensor tympani muscle (V3) inserts on it. Develops from 1st pharyngeal arch (Meckel\'s cartilage).',
    position: [-5, 70, -6],
    scale: [0.3, 0.5, 0.2],
    rotation: [0, 0, -0.3],
    shape: 'capsule',
    quiz: [],
  },
  {
    id: 'incus_l',
    name: 'Incus (Left)',
    latin: 'Incus',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'auditory_ossicle',
    side: 'left',
    paired: true,
    landmarks: ['Body', 'Short limb (crus breve)', 'Long limb (crus longum)', 'Lenticular process'],
    articulations: ['Malleus (incudomalleolar joint)', 'Stapes (incudostapedial joint via lenticular process)'],
    muscleAttachments: [],
    clinicalNotes: 'Middle ossicle in the chain. Lenticular process articulates with stapes head. Most commonly dislocated ossicle in trauma.',
    neetTips: 'Incus = "anvil". Bridges malleus and stapes. Develops from 1st pharyngeal arch (Meckel\'s cartilage). Lenticular process at tip of long limb connects to stapes.',
    position: [5.3, 70, -6.5],
    scale: [0.25, 0.4, 0.2],
    rotation: [0, 0, 0],
    shape: 'sphere',
    quiz: [{
      question: 'Which pharyngeal arch gives rise to the malleus and incus?',
      options: ['1st arch', '2nd arch', '3rd arch', '4th arch'],
      correctIndex: 0,
      explanation: 'The malleus and incus develop from the 1st pharyngeal arch (Meckel\'s cartilage). The stapes develops from the 2nd arch (Reichert\'s cartilage).'
    }],
  },
  {
    id: 'incus_r',
    name: 'Incus (Right)',
    latin: 'Incus',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'auditory_ossicle',
    side: 'right',
    paired: true,
    landmarks: ['Body', 'Short limb (crus breve)', 'Long limb (crus longum)', 'Lenticular process'],
    articulations: ['Malleus (incudomalleolar joint)', 'Stapes (incudostapedial joint via lenticular process)'],
    muscleAttachments: [],
    clinicalNotes: 'Middle ossicle in the chain. Most commonly dislocated ossicle in trauma.',
    neetTips: 'Incus = "anvil". Bridges malleus and stapes. Develops from 1st pharyngeal arch (Meckel\'s cartilage).',
    position: [-5.3, 70, -6.5],
    scale: [0.25, 0.4, 0.2],
    rotation: [0, 0, 0],
    shape: 'sphere',
    quiz: [],
  },
  {
    id: 'stapes_l',
    name: 'Stapes (Left)',
    latin: 'Stapes',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'auditory_ossicle',
    side: 'left',
    paired: true,
    landmarks: ['Head', 'Neck', 'Anterior crus', 'Posterior crus', 'Footplate (base)'],
    articulations: ['Incus (incudostapedial joint)', 'Oval window (footplate fits into vestibular window)'],
    muscleAttachments: ['Stapedius (smallest skeletal muscle, inserts on neck)'],
    clinicalNotes: 'Smallest bone in the body (~3mm). Footplate covers oval window. Otosclerosis causes fixation of stapes footplate → conductive hearing loss. Stapedectomy is the surgical treatment.',
    neetTips: 'Stapes = "stirrup". SMALLEST BONE IN THE BODY. Footplate sits on oval window of cochlea. Stapedius (facial nerve VII) is smallest skeletal muscle. Develops from 2nd pharyngeal arch (Reichert\'s cartilage). Otosclerosis → stapes fixation → conductive deafness.',
    position: [5.6, 70, -7],
    scale: [0.15, 0.3, 0.15],
    rotation: [0, 0, 0],
    shape: 'sphere',
    quiz: [{
      question: 'What is the smallest bone in the human body?',
      options: ['Malleus', 'Incus', 'Stapes', 'Pisiform'],
      correctIndex: 2,
      explanation: 'The stapes (stirrup) is the smallest bone in the human body, measuring approximately 3mm. It is located in the middle ear.'
    }, {
      question: 'Otosclerosis primarily affects which ossicle?',
      options: ['Malleus', 'Incus', 'Stapes', 'All three equally'],
      correctIndex: 2,
      explanation: 'Otosclerosis causes abnormal bone growth that fixes the stapes footplate to the oval window, resulting in conductive hearing loss.'
    }],
  },
  {
    id: 'stapes_r',
    name: 'Stapes (Right)',
    latin: 'Stapes',
    classification: 'irregular',
    region: 'skull',
    subRegion: 'auditory_ossicle',
    side: 'right',
    paired: true,
    landmarks: ['Head', 'Neck', 'Anterior crus', 'Posterior crus', 'Footplate (base)'],
    articulations: ['Incus (incudostapedial joint)', 'Oval window (footplate fits into vestibular window)'],
    muscleAttachments: ['Stapedius (smallest skeletal muscle, inserts on neck)'],
    clinicalNotes: 'Smallest bone in the body (~3mm). Footplate covers oval window. Otosclerosis → conductive hearing loss.',
    neetTips: 'Stapes = "stirrup". SMALLEST BONE IN THE BODY. Footplate sits on oval window. Stapedius (CN VII) is smallest skeletal muscle. Develops from 2nd pharyngeal arch.',
    position: [-5.6, 70, -7],
    scale: [0.15, 0.3, 0.15],
    rotation: [0, 0, 0],
    shape: 'sphere',
    quiz: [],
  },
];

// ─── VERTEBRAL COLUMN ────────────────────────────────────────────────

function createVertebra(
  id: string,
  name: string,
  latin: string,
  yPos: number,
  size: [number, number, number],
  clinicalNotes: string,
  neetTips: string,
  quiz: QuizQuestion[] = []
): BoneData {
  return {
    id, name, latin,
    classification: 'irregular',
    region: 'vertebral',
    subRegion: id.startsWith('c') ? 'cervical' : id.startsWith('t') ? 'thoracic' : id.startsWith('l') ? 'lumbar' : 'other',
    paired: false,
    landmarks: ['Vertebral body', 'Vertebral arch', 'Spinous process', 'Transverse processes', 'Superior/Inferior articular processes', 'Vertebral foramen'],
    articulations: ['Adjacent vertebrae via intervertebral discs and facet joints'],
    muscleAttachments: ['Erector spinae group', 'Multifidus', 'Rotatores'],
    clinicalNotes,
    neetTips,
    position: [0, yPos, -5],
    scale: size,
    rotation: [0, 0, 0],
    shape: 'cylinder',
    quiz,
  };
}

const vertebralBones: BoneData[] = [
  // Atlas (C1)
  {
    id: 'c1_atlas',
    name: 'Atlas (C1)',
    latin: 'Atlas',
    classification: 'irregular',
    region: 'vertebral',
    subRegion: 'cervical',
    paired: false,
    landmarks: ['Anterior arch', 'Posterior arch', 'Lateral masses', 'Transverse processes with foramina transversaria', 'Superior articular facets (for occipital condyles)', 'Facet for dens'],
    articulations: ['Occipital condyles (atlanto-occipital joint)', 'Axis/C2 (atlanto-axial joint)'],
    muscleAttachments: ['Rectus capitis anterior', 'Rectus capitis lateralis', 'Obliquus capitis superior', 'Obliquus capitis inferior'],
    clinicalNotes: 'Jefferson fracture = burst fracture of C1 (typically from axial loading). Atlas has NO body and NO spinous process.',
    neetTips: 'C1 (Atlas) — ring-shaped, NO vertebral body, NO spinous process. Supports the skull (named after Atlas of Greek mythology). Nodding ("yes") occurs at atlanto-occipital joint. Has superior articular facets for occipital condyles.',
    position: [0, 67, -4],
    scale: [3.5, 1.2, 3.5],
    rotation: [0, 0, 0],
    shape: 'cylinder',
    quiz: [
      {
        question: 'Which vertebra has no body and no spinous process?',
        options: ['C1 (Atlas)', 'C2 (Axis)', 'C7 (Vertebra prominens)', 'L5'],
        correctIndex: 0,
        explanation: 'C1 (Atlas) is a ring-shaped vertebra with no vertebral body and no spinous process.'
      },
      {
        question: 'Nodding ("yes") movement occurs at which joint?',
        options: ['Atlanto-axial', 'Atlanto-occipital', 'C2-C3', 'C7-T1'],
        correctIndex: 1,
        explanation: 'Nodding (flexion/extension of the head) occurs at the atlanto-occipital joint between the occipital condyles and the atlas (C1).'
      }
    ],
  },
  // Axis (C2)
  {
    id: 'c2_axis',
    name: 'Axis (C2)',
    latin: 'Axis',
    classification: 'irregular',
    region: 'vertebral',
    subRegion: 'cervical',
    paired: false,
    landmarks: ['Dens (odontoid process)', 'Body', 'Spinous process (bifid)', 'Superior articular facets', 'Transverse foramen'],
    articulations: ['Atlas (C1) via dens and facets', 'C3 vertebra'],
    muscleAttachments: ['Obliquus capitis inferior', 'Rectus capitis posterior major', 'Semispinalis cervicis'],
    clinicalNotes: 'Hangman\'s fracture = fracture through pars interarticularis of C2. Odontoid (dens) fracture common in elderly falls. Transverse ligament of atlas holds dens — rupture → atlanto-axial instability (rheumatoid arthritis risk).',
    neetTips: 'C2 (Axis) has the dens (odontoid process) — a peg-like projection. Rotation ("no") occurs at atlanto-axial joint. Dens is held by transverse ligament of atlas. Dens develops from a separate ossification center.',
    position: [0, 65, -4],
    scale: [3, 1.5, 3],
    rotation: [0, 0, 0],
    shape: 'cylinder',
    quiz: [
      {
        question: 'Rotation of the head ("no") occurs at which joint?',
        options: ['Atlanto-occipital', 'Atlanto-axial', 'C2-C3', 'C5-C6'],
        correctIndex: 1,
        explanation: 'Rotation of the head occurs at the atlanto-axial joint, where the atlas (C1) rotates around the dens of the axis (C2).'
      }
    ],
  },
  // C3-C7
  createVertebra('c3', 'C3 Vertebra', 'Vertebra cervicalis III', 62, [2.8, 1.2, 2.8],
    'Typical cervical vertebra with bifid spinous process and transverse foramina.',
    'Cervical vertebrae (C3-C6) have bifid spinous processes and transverse foramina (transmit vertebral artery). Hyoid bone is at C3 level.'),
  createVertebra('c4', 'C4 Vertebra', 'Vertebra cervicalis IV', 60, [2.8, 1.2, 2.8],
    'Upper border of thyroid cartilage at C4-C5. Phrenic nerve originates primarily from C4.',
    'C4 level: upper border of thyroid cartilage. Phrenic nerve (C3,4,5) — "C3,4,5 keeps the diaphragm alive."'),
  createVertebra('c5', 'C5 Vertebra', 'Vertebra cervicalis V', 58, [2.8, 1.2, 2.8],
    'Most common level for cervical disc herniation (C5-C6).',
    'C5-C6 is the most common level for cervical disc herniation and cervical spondylosis.'),
  createVertebra('c6', 'C6 Vertebra', 'Vertebra cervicalis VI', 56, [3, 1.3, 3],
    'Carotid tubercle (anterior tubercle of C6 transverse process) — landmark for carotid artery compression and stellate ganglion block.',
    'C6 has the carotid tubercle (Chassaignac\'s tubercle). Cricoid cartilage is at C6 level. Used as landmark for emergency cricothyroidotomy.'),
  {
    ...createVertebra('c7', 'C7 Vertebra (Vertebra Prominens)', 'Vertebra prominens', 54, [3.2, 1.4, 3.2],
      'Long, non-bifid spinous process — most prominent at back of neck. Used as surface landmark for counting vertebrae.',
      'C7 = vertebra prominens (most easily palpable spinous process at back of neck). Spinous process is long and NON-BIFID (unlike C3-C6). No transverse foramen (or small one without vertebral artery).'),
    quiz: [
      {
        question: 'Which cervical vertebra is known as the vertebra prominens?',
        options: ['C5', 'C6', 'C7', 'T1'],
        correctIndex: 2,
        explanation: 'C7 is called the vertebra prominens because its long, non-bifid spinous process is the most prominent one palpable at the back of the neck.'
      }
    ],
  },
  // Thoracic vertebrae T1-T12
  ...Array.from({ length: 12 }, (_, i) => {
    const num = i + 1;
    const yPos = 51 - (i * 2.8);
    return createVertebra(
      `t${num}`, `T${num} Vertebra`, `Vertebra thoracica ${num === 1 ? 'I' : num === 2 ? 'II' : num === 3 ? 'III' : num === 4 ? 'IV' : num === 5 ? 'V' : num === 6 ? 'VI' : num === 7 ? 'VII' : num === 8 ? 'VIII' : num === 9 ? 'IX' : num === 10 ? 'X' : num === 11 ? 'XI' : 'XII'}`,
      yPos,
      [3 + num * 0.15, 1.6, 3 + num * 0.1],
      `Thoracic vertebra with costal facets for rib articulation. ${num <= 10 ? 'Has facets for rib heads and tubercles.' : 'Has only facets on body (floating ribs).'}`,
      `Thoracic vertebrae have heart-shaped bodies and costal facets. ${num === 1 ? 'T1 has complete facet for rib 1 and demifacet for rib 2.' : num <= 9 ? `T${num} has demifacets for ribs ${num} and ${num + 1}.` : num === 10 ? 'T10 has single complete facet for rib 10 only.' : num === 11 ? 'T11 — single complete facet, no facet on transverse process (floating rib).' : 'T12 — single complete facet, resembles lumbar vertebra. No facet on transverse process.'}`,
    );
  }),
  // Lumbar vertebrae L1-L5
  ...Array.from({ length: 5 }, (_, i) => {
    const num = i + 1;
    const yPos = 16 - (i * 3.2);
    return createVertebra(
      `l${num}`, `L${num} Vertebra`, `Vertebra lumbalis ${num === 1 ? 'I' : num === 2 ? 'II' : num === 3 ? 'III' : num === 4 ? 'IV' : 'V'}`,
      yPos,
      [4.5 + num * 0.2, 2, 3.5],
      `${num === 1 ? 'Spinal cord ends (conus medullaris) at L1-L2 level in adults.' : num === 4 ? 'L4-L5 is the most common level for lumbar disc herniation.' : num === 3 ? 'L3-L4 level used for lumbar puncture in adults.' : ''}Largest vertebral body in the vertebral column.`,
      `Lumbar vertebrae have the largest bodies (kidney-shaped), thick pedicles, and short spinous processes. ${num === 1 ? 'Conus medullaris (end of spinal cord) is at L1-L2 in adults.' : num === 3 ? 'Lumbar puncture performed at L3-L4 or L4-L5 (below conus medullaris — "thecal sac" level).' : num === 4 ? 'L4-L5 is the most common level for disc herniation. L5 nerve root is usually affected.' : ''}`,
      num === 3 ? [{
        question: 'At which vertebral level is a lumbar puncture typically performed?',
        options: ['T12-L1', 'L1-L2', 'L3-L4', 'L5-S1'],
        correctIndex: 2,
        explanation: 'Lumbar puncture is performed at L3-L4 or L4-L5 level, below the conus medullaris (which ends at L1-L2 in adults) to safely access the CSF in the lumbar cistern.'
      }] : [],
    );
  }),
  // Sacrum
  {
    id: 'sacrum',
    name: 'Sacrum',
    latin: 'Os sacrum',
    classification: 'irregular',
    region: 'vertebral',
    subRegion: 'sacral',
    paired: false,
    landmarks: ['Promontory', 'Sacral canal', 'Sacral hiatus', 'Sacral foramina (anterior/posterior)', 'Auricular surface', 'Sacral cornua', 'Median sacral crest', 'Ala of sacrum'],
    articulations: ['L5 (lumbosacral joint)', 'Coccyx (sacrococcygeal joint)', 'Hip bones (sacroiliac joints)'],
    muscleAttachments: ['Piriformis', 'Iliacus', 'Multifidus', 'Erector spinae', 'Gluteus maximus (via sacrotuberous ligament)'],
    clinicalNotes: 'Sacral hiatus used for caudal epidural anesthesia. Sacroiliac joint dysfunction is a common cause of low back pain. Sacral fractures may injure cauda equina.',
    neetTips: 'Sacrum = 5 fused vertebrae (S1-S5). Triangular bone. Sacral promontory is an obstetric landmark (true conjugate measurement). Sacral hiatus is formed by failure of fusion of S4-S5 laminae — used for caudal epidural. Anterior sacral foramina transmit ventral rami of sacral nerves.',
    position: [0, -3, -5],
    scale: [6, 6, 3],
    rotation: [-0.3, 0, 0],
    shape: 'cone',
    quiz: [
      {
        question: 'How many vertebrae fuse to form the sacrum?',
        options: ['3', '4', '5', '6'],
        correctIndex: 2,
        explanation: 'The sacrum is formed by the fusion of 5 sacral vertebrae (S1-S5).'
      },
      {
        question: 'Caudal epidural is administered through which landmark?',
        options: ['Sacral promontory', 'Sacral hiatus', 'Sacral foramen', 'Sacroiliac joint'],
        correctIndex: 1,
        explanation: 'Caudal epidural anesthesia is administered through the sacral hiatus, located between the sacral cornua at the lower end of the sacrum.'
      }
    ],
  },
  // Coccyx
  {
    id: 'coccyx',
    name: 'Coccyx',
    latin: 'Os coccygis',
    classification: 'irregular',
    region: 'vertebral',
    subRegion: 'coccygeal',
    paired: false,
    landmarks: ['Coccygeal cornua', 'Transverse processes of Co1'],
    articulations: ['Sacrum (sacrococcygeal joint)'],
    muscleAttachments: ['Coccygeus', 'Gluteus maximus', 'Levator ani', 'Anococcygeal ligament'],
    clinicalNotes: 'Coccydynia (tailbone pain) from falls. Usually 4 fused vertebrae (range 3-5). Coccyx is vestigial.',
    neetTips: 'Coccyx = 4 fused coccygeal vertebrae (Co1-Co4). Vestigial tail. Coccygeus and levator ani muscles attach here (pelvic diaphragm). Coccydynia = pain in coccyx region.',
    position: [0, -10, -4],
    scale: [2, 3, 1.5],
    rotation: [-0.4, 0, 0],
    shape: 'cone',
    quiz: [],
  },
];

// ─── THORACIC CAGE (RIBS + STERNUM) ─────────────────────────────────

function createRib(
  num: number,
  side: 'left' | 'right',
  yPos: number,
  length: number,
  clinicalExtra: string = '',
): BoneData {
  const sideX = side === 'left' ? -1 : 1;
  const ribType = num <= 7 ? 'true' : num <= 10 ? 'false' : 'floating';
  const ribTypeLabel = num <= 7 ? 'True rib (vertebrosternal)' : num <= 10 ? 'False rib (vertebrochondral)' : 'Floating rib (vertebral)';

  return {
    id: `rib_${num}_${side[0]}`,
    name: `Rib ${num} (${side === 'left' ? 'Left' : 'Right'})`,
    latin: `Costa ${num === 1 ? 'I' : num === 2 ? 'II' : num === 3 ? 'III' : num === 4 ? 'IV' : num === 5 ? 'V' : num === 6 ? 'VI' : num === 7 ? 'VII' : num === 8 ? 'VIII' : num === 9 ? 'IX' : num === 10 ? 'X' : num === 11 ? 'XI' : 'XII'}`,
    classification: 'flat',
    region: 'thoracic_cage',
    subRegion: ribType,
    side,
    paired: true,
    landmarks: ['Head', 'Neck', 'Tubercle', 'Angle', 'Costal groove', 'Body (shaft)'],
    articulations: [
      `T${num} vertebra (costovertebral joint)`,
      ...(num <= 10 ? [`T${num} transverse process (costotransverse joint)`] : []),
      ...(num <= 7 ? ['Sternum via costal cartilage'] : num <= 10 ? [`Costal cartilage of rib ${num <= 8 ? 7 : num - 1}`] : []),
    ],
    muscleAttachments: ['External intercostal', 'Internal intercostal', 'Innermost intercostal', ...(num === 1 ? ['Subclavius', 'Scalenus anterior', 'Scalenus medius'] : [])],
    clinicalNotes: `${ribTypeLabel}. Costal groove on inferior border shelters intercostal VAN (Vein, Artery, Nerve — from top to bottom). ${clinicalExtra}`,
    neetTips: `Rib ${num} — ${ribTypeLabel}. ${num === 1 ? 'Shortest, most curved, broadest. Has grooves for subclavian vessels and scalene tubercle.' : num === 2 ? 'Has tuberosity for serratus anterior.' : num === 11 || num === 12 ? 'Floating rib — no anterior attachment. Short, no neck/tubercle.' : ''} Neurovascular bundle in costal groove: VAN order (Vein → Artery → Nerve, superior to inferior). Chest tube inserted just above the rib to avoid VAN.`,
    position: [sideX * (length * 0.45), yPos, length * 0.15],
    scale: [length * 0.8, 0.8, length * 0.3],
    rotation: [0, sideX * 0.2, sideX * -0.1],
    shape: 'capsule',
    quiz: num === 1 ? [
      {
        question: 'In the costal groove, what is the order of the neurovascular bundle from superior to inferior?',
        options: ['Nerve, Artery, Vein', 'Vein, Artery, Nerve', 'Artery, Vein, Nerve', 'Nerve, Vein, Artery'],
        correctIndex: 1,
        explanation: 'The order in the costal groove is VAN: Vein (most superior), Artery (middle), Nerve (most inferior). This is why chest tubes are inserted just ABOVE the lower rib.'
      },
    ] : [],
  };
}

const thoracicCageBones: BoneData[] = [
  // Sternum parts
  {
    id: 'manubrium',
    name: 'Manubrium',
    latin: 'Manubrium sterni',
    classification: 'flat',
    region: 'thoracic_cage',
    subRegion: 'sternum',
    paired: false,
    landmarks: ['Jugular (suprasternal) notch', 'Clavicular notch', 'Costal notch for rib 1', 'Demifacet for rib 2'],
    articulations: ['Clavicle (sternoclavicular joint)', 'Body of sternum (manubriosternal joint)', 'Rib 1 (directly)', 'Rib 2 (shared with body)'],
    muscleAttachments: ['Sternocleidomastoid', 'Pectoralis major', 'Sternohyoid', 'Sternothyroid'],
    clinicalNotes: 'Sternal angle (of Louis) at manubriosternal joint = T4/T5 level. Important landmark for rib counting (rib 2 articulates here), thoracic plane, and aortic arch.',
    neetTips: 'Sternal angle (angle of Louis) marks: T4/T5 level, 2nd costal cartilage, aortic arch begins/ends, bifurcation of trachea, azygos vein drains into SVC, thoracic duct crosses midline. Most important surface landmark!',
    position: [0, 47, 10],
    scale: [4, 4, 1.2],
    rotation: [0.1, 0, 0],
    shape: 'box',
    quiz: [
      {
        question: 'The sternal angle (of Louis) is at which vertebral level?',
        options: ['T2', 'T4/T5', 'T6', 'T10'],
        correctIndex: 1,
        explanation: 'The sternal angle is at the level of T4/T5. It marks the level of tracheal bifurcation, aortic arch, and the articulation of the 2nd rib.'
      }
    ],
  },
  {
    id: 'sternum_body',
    name: 'Body of Sternum',
    latin: 'Corpus sterni',
    classification: 'flat',
    region: 'thoracic_cage',
    subRegion: 'sternum',
    paired: false,
    landmarks: ['Costal notches for ribs 2-7', 'Sternal lines (sites for bone marrow biopsy)'],
    articulations: ['Manubrium', 'Xiphoid process', 'Costal cartilages 2-7'],
    muscleAttachments: ['Pectoralis major', 'Transversus thoracis'],
    clinicalNotes: 'Sternal bone marrow biopsy site. Median sternotomy for cardiac surgery. Sternal fractures from direct trauma (steering wheel injury).',
    neetTips: 'Body of sternum is the longest part. Articulates with costal cartilages of ribs 2-7 (rib 2 shared with manubrium). Common site for bone marrow aspiration in adults.',
    position: [0, 39, 10.5],
    scale: [3.5, 8, 1],
    rotation: [0.05, 0, 0],
    shape: 'box',
    quiz: [],
  },
  {
    id: 'xiphoid',
    name: 'Xiphoid Process',
    latin: 'Processus xiphoideus',
    classification: 'flat',
    region: 'thoracic_cage',
    subRegion: 'sternum',
    paired: false,
    landmarks: ['Xiphisternal joint'],
    articulations: ['Body of sternum'],
    muscleAttachments: ['Rectus abdominis', 'Diaphragm', 'Linea alba'],
    clinicalNotes: 'Xiphoid is cartilaginous in youth, ossifies by age 40. Landmark for CPR hand placement. Xiphisternal joint at T9 level (transpyloric plane).',
    neetTips: 'Smallest part of sternum. Xiphisternal joint is at T9 level. Landmark for: diaphragm central tendon, upper border of liver, CPR hand position. Ossifies by ~40 years.',
    position: [0, 30, 10],
    scale: [1.5, 2, 0.8],
    rotation: [0.15, 0, 0],
    shape: 'box',
    quiz: [],
  },
  // 24 ribs (12 pairs)
  ...Array.from({ length: 12 }, (_, i) => {
    const num = i + 1;
    const yPos = 49 - (i * 2.6);
    const length = num <= 7 ? 12 + num * 1.5 : num <= 10 ? 22 - (num - 7) * 1.5 : 14 - (num - 10) * 3;
    return [
      createRib(num, 'left', yPos, length, num === 1 ? 'Cervical rib (C7 rib) is an anatomical variant that may compress brachial plexus/subclavian vessels → thoracic outlet syndrome.' : ''),
      createRib(num, 'right', yPos, length),
    ];
  }).flat(),

  // ── Costal cartilages (1–10 pairs, 20 entries total) ─────────────────
  // Hyaline cartilage that completes the rib cage anteriorly. Cartilages
  // 1–7 ("true") attach directly to the sternum; 8–10 ("false") attach to
  // the cartilage above; 11 and 12 are floating (no cartilage rendered —
  // not present in the GLB set). GLB filenames match
  // `bone_costal_cartilage_{num}_{l|r}.glb` under public/models/bones/.
  ...Array.from({ length: 10 }, (_, i) => {
    const num = i + 1;
    const yPos = 49 - i * 2.6;            // matches the corresponding rib
    const isTrue = num <= 7;
    const articulates = isTrue
      ? `Sternum (rib ${num} costal cartilage)`
      : `Costal cartilage of rib ${num - 1}`;
    const clinical = isTrue
      ? `True rib costal cartilage — articulates directly with the sternum at the chondrosternal joint. Ossifies progressively with age (Risser sign in trauma imaging).`
      : `False rib costal cartilage — fuses with the cartilage of the rib above to form the costal margin. The costal margin from costal cartilage 7 down forms the inferior border of the rib cage palpable on physical exam.`;
    const neet = isTrue
      ? `Costal cartilage ${num} is a true-rib cartilage joining the sternum directly. Hyaline cartilage; ossifies after middle age. The 2nd costal cartilage articulates at the sternal angle of Louis (manubriosternal joint, T4–T5).`
      : `Costal cartilage ${num} is a false-rib cartilage joining the cartilage of rib ${num - 1} above, forming the costal margin. Ribs 11 and 12 (floating) have no costal cartilage anteriorly.`;
    return (['left', 'right'] as const).map((side): BoneData => ({
      id: `costal_cartilage_${num}_${side[0]}`,
      name: `Costal Cartilage ${num} (${side === 'left' ? 'Left' : 'Right'})`,
      latin: `Cartilago costalis ${num}`,
      classification: 'irregular',
      region: 'thoracic_cage',
      subRegion: 'costal_cartilage',
      side,
      paired: true,
      landmarks: [
        'Chondrosternal joint (true ribs)',
        'Chondrocostal junction with rib',
        ...(num === 2 ? ['Articulates at sternal angle of Louis (manubriosternal joint)'] : []),
      ],
      articulations: [`Rib ${num} (chondrocostal junction)`, articulates],
      muscleAttachments: ['Transversus thoracis', ...(isTrue ? ['Pectoralis major (sternal head)'] : ['External oblique', 'Internal oblique', 'Transversus abdominis'])],
      clinicalNotes: clinical,
      neetTips: neet,
      // Procedural fallback positioning — the actual mesh comes from the
      // Draco-compressed GLB, so this is only used if the GLB fails to load.
      position: [side === 'left' ? -7 - num * 0.4 : 7 + num * 0.4, yPos, 10 - num * 0.5],
      scale: [3 + num * 0.3, 1.2, 1.2],
      rotation: [0, 0, side === 'left' ? 0.35 : -0.35],
      shape: 'cylinder',
      color: BONE_COLORS.cartilage,
      quiz: [],
    }));
  }).flat(),
];

// ─── UPPER LIMB BONES ───────────────────────────────────────────────

function createUpperLimbBone(
  id: string, name: string, latin: string,
  classification: BoneClassification, subRegion: string, side: 'left' | 'right',
  landmarks: string[], articulations: string[],
  muscleAttachments: string[],
  clinicalNotes: string, neetTips: string,
  position: [number, number, number],
  scale: [number, number, number],
  rotation: [number, number, number],
  shape: ProceduralShape,
  quiz: QuizQuestion[] = [],
): BoneData {
  return {
    id: `${id}_${side[0]}`,
    name: `${name} (${side === 'left' ? 'Left' : 'Right'})`,
    latin, classification,
    region: 'upper_limb', subRegion, side, paired: true,
    landmarks, articulations, muscleAttachments,
    clinicalNotes, neetTips,
    position, scale, rotation, shape, quiz,
  };
}

function mirrorX(pos: [number, number, number]): [number, number, number] {
  return [-pos[0], pos[1], pos[2]];
}
function mirrorRotZ(rot: [number, number, number]): [number, number, number] {
  return [rot[0], -rot[1], -rot[2]];
}

// Define bones for one side, then mirror
const upperLimbBonesOneSide = (side: 'left' | 'right') => {
  const s = side === 'left' ? -1 : 1;

  return [
    // Clavicle
    createUpperLimbBone(
      'clavicle', 'Clavicle', 'Clavicula', 'long', 'shoulder_girdle', side,
      ['Sternal end', 'Acromial end', 'Conoid tubercle', 'Trapezoid line', 'Impression for costoclavicular ligament', 'Subclavian groove'],
      ['Sternum (sternoclavicular joint)', 'Acromion of scapula (acromioclavicular joint)'],
      ['Deltoid', 'Trapezius', 'Sternocleidomastoid', 'Pectoralis major', 'Subclavius'],
      'Most commonly fractured bone in the body (middle 1/3). Fracture can injure subclavian vessels or brachial plexus. First bone to ossify (intramembranous — 5th week IUL) and last to fuse (medial epiphysis fuses at 25 years).',
      'Clavicle: most commonly fractured bone. First bone to start ossifying (5th week IUL, intramembranous) and LAST epiphysis to fuse (~25 years, medial end). Acts as a strut keeping upper limb away from trunk. Middle 1/3 fracture most common (junction of two curvatures).',
      [s * 10, 50, 6],
      [10, 1.2, 1.5],
      [0, s * 0.2, s * -0.15],
      'capsule',
      side === 'left' ? [
        {
          question: 'Which is the most commonly fractured bone in the body?',
          options: ['Radius', 'Clavicle', 'Scaphoid', 'Humerus'],
          correctIndex: 1,
          explanation: 'The clavicle is the most commonly fractured bone, typically in the middle third.'
        },
        {
          question: 'Which is the first bone to begin ossification in fetal development?',
          options: ['Femur', 'Mandible', 'Clavicle', 'Humerus'],
          correctIndex: 2,
          explanation: 'The clavicle is the first bone to begin ossification (5th-6th week of intrauterine life) via intramembranous ossification.'
        }
      ] : [],
    ),
    // Scapula
    createUpperLimbBone(
      'scapula', 'Scapula', 'Scapula', 'flat', 'shoulder_girdle', side,
      ['Spine of scapula', 'Acromion', 'Coracoid process', 'Glenoid cavity', 'Supraspinous fossa', 'Infraspinous fossa', 'Subscapular fossa', 'Superior angle', 'Inferior angle', 'Medial border', 'Lateral border', 'Suprascapular notch'],
      ['Clavicle (acromioclavicular joint)', 'Humerus (glenohumeral joint)'],
      ['Supraspinatus', 'Infraspinatus', 'Subscapularis', 'Teres minor', 'Teres major', 'Deltoid', 'Trapezius', 'Serratus anterior', 'Levator scapulae', 'Rhomboids', 'Biceps (long head from supraglenoid, short head from coracoid)', 'Triceps (long head from infraglenoid)', 'Coracobrachialis', 'Pectoralis minor (coracoid)', 'Omohyoid'],
      'Winging of scapula from long thoracic nerve injury (serratus anterior paralysis). Suprascapular nerve entrapment at suprascapular notch.',
      'Scapula is a flat, triangular bone. SITS muscles (rotator cuff): Supraspinatus, Infraspinatus, Teres minor, Subscapularis. Glenoid cavity is shallow — labrum deepens it. Coracoid = "crow\'s beak" — attachment for pectoralis minor, coracobrachialis, and biceps short head.',
      [s * 14, 44, -8],
      [8, 10, 1.5],
      [0.1, 0, s * -0.1],
      'box',
      side === 'left' ? [{
        question: 'Winging of the scapula is caused by paralysis of which muscle?',
        options: ['Trapezius', 'Rhomboid major', 'Serratus anterior', 'Latissimus dorsi'],
        correctIndex: 2,
        explanation: 'Winging of the scapula is caused by paralysis of serratus anterior due to injury to the long thoracic nerve (of Bell).'
      }] : [],
    ),
    // Humerus
    createUpperLimbBone(
      'humerus', 'Humerus', 'Humerus', 'long', 'arm', side,
      ['Head', 'Greater tubercle', 'Lesser tubercle', 'Intertubercular (bicipital) groove', 'Surgical neck', 'Anatomical neck', 'Deltoid tuberosity', 'Radial (spiral) groove', 'Medial epicondyle', 'Lateral epicondyle', 'Capitulum', 'Trochlea', 'Olecranon fossa', 'Coronoid fossa'],
      ['Scapula (glenohumeral joint)', 'Radius (humeroradial joint)', 'Ulna (humeroulnar joint)'],
      ['Deltoid', 'Supraspinatus (greater tubercle)', 'Infraspinatus (greater tubercle)', 'Teres minor (greater tubercle)', 'Subscapularis (lesser tubercle)', 'Pectoralis major (lateral lip of bicipital groove)', 'Latissimus dorsi (floor of groove)', 'Teres major (medial lip)', 'Biceps', 'Triceps', 'Brachialis', 'Brachioradialis', 'Common flexors (medial epicondyle)', 'Common extensors (lateral epicondyle)'],
      'Surgical neck fracture → axillary nerve injury (deltoid paralysis, regimental badge anesthesia). Midshaft fracture → radial nerve injury (wrist drop). Supracondylar fracture → median nerve/brachial artery injury (most common elbow fracture in children).',
      'Humerus fracture nerve injuries: Surgical neck → axillary nerve. Midshaft/spiral groove → radial nerve (wrist drop). Medial epicondyle → ulnar nerve. Supracondylar → median nerve + brachial artery (Volkmann\'s ischemic contracture risk in children).',
      [s * 20, 33, 0],
      [3, 18, 3],
      [0, 0, s * 0.05],
      'capsule',
      side === 'left' ? [
        {
          question: 'Fracture of the surgical neck of humerus most commonly injures which nerve?',
          options: ['Radial', 'Ulnar', 'Median', 'Axillary'],
          correctIndex: 3,
          explanation: 'The axillary nerve wraps around the surgical neck of the humerus and is vulnerable to injury in surgical neck fractures, causing deltoid paralysis.'
        },
        {
          question: 'Wrist drop is caused by injury to which nerve?',
          options: ['Median', 'Ulnar', 'Radial', 'Musculocutaneous'],
          correctIndex: 2,
          explanation: 'Wrist drop (inability to extend wrist and fingers) is caused by radial nerve injury, typically from midshaft humerus fracture where the nerve runs in the spiral groove.'
        }
      ] : [],
    ),
    // Radius
    createUpperLimbBone(
      'radius', 'Radius', 'Radius', 'long', 'forearm', side,
      ['Head', 'Neck', 'Radial tuberosity', 'Shaft', 'Styloid process', 'Dorsal (Lister\'s) tubercle', 'Ulnar notch'],
      ['Humerus (humeroradial at capitulum)', 'Ulna (proximal and distal radioulnar joints)', 'Scaphoid and lunate (radiocarpal/wrist joint)'],
      ['Biceps brachii (radial tuberosity)', 'Supinator', 'Pronator teres', 'Pronator quadratus', 'Brachioradialis (styloid process)', 'Flexor digitorum superficialis', 'Flexor pollicis longus', 'Abductor pollicis longus', 'Extensor pollicis brevis'],
      'Colles fracture (distal radius, dinner fork deformity) — most common wrist fracture. Smith fracture (reverse Colles). Radial head fracture from fall on outstretched hand. Pulled elbow (nursemaid\'s elbow) in children — subluxation of radial head.',
      'Radius is the lateral bone of the forearm (thumb side). Colles fracture: distal radius fracture with dorsal displacement (dinner fork deformity) — most common in elderly women (osteoporosis). Radial tuberosity = biceps tendon insertion (supination power).',
      [s * 22, 15, 2],
      [2, 14, 2],
      [0, 0, s * 0.03],
      'capsule',
      side === 'left' ? [{
        question: 'A Colles fracture involves which bone?',
        options: ['Ulna', 'Humerus', 'Radius (distal end)', 'Scaphoid'],
        correctIndex: 2,
        explanation: 'A Colles fracture is a fracture of the distal radius with dorsal displacement, producing a "dinner fork" deformity. Most common in elderly women with osteoporosis.'
      }] : [],
    ),
    // Ulna
    createUpperLimbBone(
      'ulna', 'Ulna', 'Ulna', 'long', 'forearm', side,
      ['Olecranon', 'Coronoid process', 'Trochlear notch', 'Radial notch', 'Ulnar tuberosity', 'Shaft', 'Head', 'Styloid process'],
      ['Humerus (humeroulnar at trochlea)', 'Radius (proximal and distal radioulnar joints)'],
      ['Triceps (olecranon)', 'Brachialis (coronoid/ulnar tuberosity)', 'Anconeus', 'Flexor carpi ulnaris', 'Flexor digitorum profundus', 'Pronator quadratus', 'Supinator', 'Extensor carpi ulnaris', 'Abductor pollicis longus'],
      'Olecranon fracture from direct blow to elbow. Monteggia fracture = proximal ulna fracture + radial head dislocation. Ulnar nerve runs behind medial epicondyle ("funny bone").',
      'Ulna is the medial bone of forearm (little finger side). Monteggia fracture: proximal ulna fracture + radial head dislocation. Galeazzi fracture: distal radius fracture + distal radioulnar joint dislocation. Remember: "MUGR" — Monteggia = Ulna + radial head, Galeazzi = Radius + ulnar dislocation.',
      [s * 18, 14, -1],
      [1.8, 15, 1.8],
      [0, 0, s * 0.03],
      'capsule',
      side === 'left' ? [{
        question: 'Monteggia fracture involves fracture of which bone with dislocation of which joint?',
        options: ['Radius fracture + DRUJ dislocation', 'Ulna fracture + radial head dislocation', 'Both radius and ulna fractures', 'Humerus fracture + elbow dislocation'],
        correctIndex: 1,
        explanation: 'Monteggia fracture = fracture of the proximal ulna with dislocation of the radial head. Remember "MUGR": Monteggia = Ulna, Galeazzi = Radius.'
      }] : [],
    ),
    // Scaphoid
    createUpperLimbBone(
      'scaphoid', 'Scaphoid', 'Os scaphoideum', 'short', 'wrist', side,
      ['Scaphoid tubercle', 'Waist of scaphoid'],
      ['Radius', 'Lunate', 'Capitate', 'Trapezium', 'Trapezoid'],
      ['Abductor pollicis brevis (tubercle)'],
      'Most commonly fractured carpal bone. Avascular necrosis risk (retrograde blood supply — proximal pole is most vulnerable). Snuffbox tenderness = scaphoid fracture until proven otherwise. May not show on initial X-ray (repeat at 2 weeks).',
      'Scaphoid: most commonly fractured carpal bone. Blood supply is retrograde (enters distally) → proximal pole is at risk of avascular necrosis. Anatomical snuffbox tenderness = suspect scaphoid fracture. May need repeat X-ray or MRI as initial films can be normal.',
      [s * 21, -1, 3],
      [1.2, 1.5, 1],
      [0, 0, 0],
      'sphere',
      side === 'left' ? [{
        question: 'Which is the most commonly fractured carpal bone?',
        options: ['Lunate', 'Scaphoid', 'Triquetral', 'Hamate'],
        correctIndex: 1,
        explanation: 'The scaphoid is the most commonly fractured carpal bone, typically from a fall on an outstretched hand (FOOSH).'
      }] : [],
    ),
    // Lunate
    createUpperLimbBone(
      'lunate', 'Lunate', 'Os lunatum', 'short', 'wrist', side,
      ['Moon-shaped body'],
      ['Radius', 'Scaphoid', 'Triquetral', 'Capitate', 'Hamate'],
      [],
      'Most commonly dislocated carpal bone. Kienböck disease (avascular necrosis of lunate).',
      'Lunate: most commonly DISLOCATED carpal bone (vs scaphoid = most fractured). Kienböck disease = AVN of lunate. Lunate dislocation can compress median nerve in carpal tunnel.',
      [s * 20, -1, 2],
      [1, 1.2, 1],
      [0, 0, 0],
      'sphere',
      side === 'left' ? [{
        question: 'Which is the most commonly dislocated carpal bone?',
        options: ['Scaphoid', 'Lunate', 'Capitate', 'Pisiform'],
        correctIndex: 1,
        explanation: 'The lunate is the most commonly dislocated carpal bone. It can compress the median nerve when dislocated anteriorly.'
      }] : [],
    ),
    // Remaining carpals (simplified entries)
    createUpperLimbBone('triquetral', 'Triquetral', 'Os triquetrum', 'short', 'wrist', side,
      ['Pyramidal shape'], ['Lunate', 'Pisiform', 'Hamate'], [],
      'Second most commonly fractured carpal bone.', 'Triquetral: pyramidal bone, articulates with pisiform on palmar surface.',
      [s * 19, -1, 1], [1, 1, 1], [0, 0, 0], 'sphere'),
    createUpperLimbBone('pisiform', 'Pisiform', 'Os pisiforme', 'sesamoid', 'wrist', side,
      ['Pea-shaped'], ['Triquetral only'], ['Flexor carpi ulnaris (within its tendon)', 'Abductor digiti minimi'],
      'Sesamoid bone within FCU tendon. Pisiform protects ulnar nerve and artery in Guyon\'s canal.',
      'Pisiform: only sesamoid bone among carpals (develops within FCU tendon). Forms part of Guyon\'s canal (ulnar tunnel). Palpable on medial side of wrist.',
      [s * 18.5, -0.5, 2.5], [0.7, 0.7, 0.7], [0, 0, 0], 'sphere'),
    createUpperLimbBone('trapezium', 'Trapezium', 'Os trapezium', 'short', 'wrist', side,
      ['Tubercle', 'Groove for FCR'], ['Scaphoid', '1st metacarpal (saddle joint)', 'Trapezoid', '2nd metacarpal'],
      ['Flexor retinaculum (tubercle)', 'Opponens pollicis'],
      'Trapezium-1st metacarpal joint (CMC) is a saddle joint allowing thumb opposition. CMC arthritis (basal thumb arthritis) is very common.',
      'Trapezium: forms saddle joint with 1st metacarpal — allows thumb opposition (most important hand function). Mnemonic for proximal row: "Some Lovers Try Positions" (Scaphoid, Lunate, Triquetral, Pisiform).',
      [s * 22, -2.5, 3], [1, 1.2, 1], [0, 0, 0], 'sphere'),
    createUpperLimbBone('trapezoid', 'Trapezoid', 'Os trapezoideum', 'short', 'wrist', side,
      ['Smallest carpal in distal row'], ['Scaphoid', 'Trapezium', 'Capitate', '2nd metacarpal'], [],
      'Least commonly fractured/dislocated carpal bone.', 'Trapezoid: smallest bone in distal carpal row. Mnemonic for distal row: "That They Can Handle" (Trapezium, Trapezoid, Capitate, Hamate).',
      [s * 21, -2.5, 2], [0.8, 1, 0.8], [0, 0, 0], 'sphere'),
    createUpperLimbBone('capitate', 'Capitate', 'Os capitatum', 'short', 'wrist', side,
      ['Head (largest carpal)'], ['Scaphoid', 'Lunate', 'Trapezoid', 'Hamate', '2nd-4th metacarpals'], [],
      'Largest carpal bone. First carpal to ossify. Central keystone of the carpus.',
      'Capitate: largest carpal bone. First to ossify (~1 month). Located centrally — "keystone" of the carpus.',
      [s * 20, -2.5, 1.5], [1.3, 1.5, 1.3], [0, 0, 0], 'sphere'),
    createUpperLimbBone('hamate', 'Hamate', 'Os hamatum', 'short', 'wrist', side,
      ['Hook of hamate'], ['Triquetral', 'Lunate', 'Capitate', '4th-5th metacarpals'], ['Flexor retinaculum (hook)', 'Opponens digiti minimi', 'Flexor digiti minimi'],
      'Hook of hamate fracture (golfer\'s/racquet sports). Hook forms medial wall of carpal tunnel and lateral wall of Guyon\'s canal.',
      'Hamate: has a hook (hamulus) — forms part of carpal tunnel boundary (medial) and Guyon\'s canal. Hook fracture from gripping sports (golf clubs, bats).',
      [s * 19, -2.5, 1], [1.2, 1.3, 1.2], [0, 0, 0], 'sphere'),
    // Metacarpals 1-5
    ...Array.from({ length: 5 }, (_, i) => {
      const mcNum = i + 1;
      const xOffset = s * (22 - i * 1.2);
      return createUpperLimbBone(
        `metacarpal_${mcNum}`, `Metacarpal ${mcNum}`, `Os metacarpale ${mcNum === 1 ? 'I' : mcNum === 2 ? 'II' : mcNum === 3 ? 'III' : mcNum === 4 ? 'IV' : 'V'}`,
        'long', 'hand', side,
        ['Base', 'Shaft', 'Head'],
        [`Carpal bone`, `Proximal phalanx of digit ${mcNum}`],
        [],
        mcNum === 1 ? 'Bennett fracture = fracture-dislocation of 1st MC base. Boxer\'s fracture = fracture of 5th MC neck.' :
        mcNum === 5 ? 'Boxer\'s fracture = fracture of the neck of 5th metacarpal from punching.' : '',
        mcNum === 1 ? '1st metacarpal has a saddle joint with trapezium (thumb opposition). Bennett fracture = intra-articular fracture at base of 1st MC.' :
        mcNum === 5 ? 'Boxer\'s fracture: neck of 5th metacarpal fracture.' : `Metacarpal ${mcNum} — long bone of the hand.`,
        [xOffset, -5.5, 2 + (mcNum === 1 ? 2 : 0)],
        [0.6, mcNum === 1 ? 2.5 : 3.5, 0.6],
        [mcNum === 1 ? 0.3 : 0, 0, mcNum === 1 ? s * 0.4 : 0],
        'capsule',
      );
    }),
    // Phalanges (14 per hand)
    ...Array.from({ length: 5 }, (_, i) => {
      const digit = i + 1;
      const isThumb = digit === 1;
      const xOffset = s * (22 - i * 1.2);
      const bones: BoneData[] = [];

      // Proximal phalanx
      bones.push(createUpperLimbBone(
        `prox_phalanx_${digit}`, `Proximal Phalanx (Digit ${digit})`,
        `Phalanx proximalis digiti ${digit === 1 ? 'I' : digit === 2 ? 'II' : digit === 3 ? 'III' : digit === 4 ? 'IV' : 'V'}`,
        'long', 'hand', side,
        ['Base', 'Shaft', 'Head'], [`Metacarpal ${digit}`, isThumb ? 'Distal phalanx' : 'Middle phalanx'],
        [], '', `Proximal phalanx of digit ${digit}.`,
        [xOffset + (isThumb ? s * 1 : 0), isThumb ? -8 : -10, 3 + (isThumb ? 2 : 0)],
        [0.45, isThumb ? 1.8 : 2.2, 0.45], [isThumb ? 0.2 : 0, 0, 0], 'capsule'));

      // Middle phalanx (not for thumb)
      if (!isThumb) {
        bones.push(createUpperLimbBone(
          `mid_phalanx_${digit}`, `Middle Phalanx (Digit ${digit})`,
          `Phalanx media digiti ${digit === 2 ? 'II' : digit === 3 ? 'III' : digit === 4 ? 'IV' : 'V'}`,
          'long', 'hand', side,
          ['Base', 'Shaft', 'Head'], ['Proximal phalanx', 'Distal phalanx'],
          [], '', `Middle phalanx of digit ${digit}.`,
          [xOffset, -13, 3], [0.4, 1.5, 0.4], [0, 0, 0], 'capsule'));
      }

      // Distal phalanx
      bones.push(createUpperLimbBone(
        `dist_phalanx_${digit}`, `Distal Phalanx (Digit ${digit})`,
        `Phalanx distalis digiti ${digit === 1 ? 'I' : digit === 2 ? 'II' : digit === 3 ? 'III' : digit === 4 ? 'IV' : 'V'}`,
        'long', 'hand', side,
        ['Base', 'Tuft (tuberosity)'], [isThumb ? 'Proximal phalanx' : 'Middle phalanx'],
        [], '', `Distal phalanx of digit ${digit}. Tuft supports the fingernail.`,
        [xOffset + (isThumb ? s * 1.5 : 0), isThumb ? -10.5 : -15, 3 + (isThumb ? 2 : 0)],
        [0.35, isThumb ? 1.2 : 1, 0.35], [0, 0, 0], 'capsule'));

      return bones;
    }).flat(),
  ];
};

const upperLimbBones: BoneData[] = [
  ...upperLimbBonesOneSide('left'),
  ...upperLimbBonesOneSide('right'),
];

// ─── LOWER LIMB BONES ───────────────────────────────────────────────

function createLowerLimbBone(
  id: string, name: string, latin: string,
  classification: BoneClassification, subRegion: string, side: 'left' | 'right',
  landmarks: string[], articulations: string[],
  muscleAttachments: string[],
  clinicalNotes: string, neetTips: string,
  position: [number, number, number],
  scale: [number, number, number],
  rotation: [number, number, number],
  shape: ProceduralShape,
  quiz: QuizQuestion[] = [],
): BoneData {
  return {
    id: `${id}_${side[0]}`,
    name: `${name} (${side === 'left' ? 'Left' : 'Right'})`,
    latin, classification,
    region: 'lower_limb', subRegion, side, paired: true,
    landmarks, articulations, muscleAttachments,
    clinicalNotes, neetTips,
    position, scale, rotation, shape, quiz,
  };
}

const lowerLimbBonesOneSide = (side: 'left' | 'right') => {
  const s = side === 'left' ? -1 : 1;

  return [
    // Femur
    createLowerLimbBone(
      'femur', 'Femur', 'Femur', 'long', 'thigh', side,
      ['Head', 'Fovea capitis', 'Neck', 'Greater trochanter', 'Lesser trochanter', 'Intertrochanteric line/crest', 'Gluteal tuberosity', 'Linea aspera', 'Medial condyle', 'Lateral condyle', 'Intercondylar fossa', 'Patellar surface', 'Adductor tubercle'],
      ['Hip bone (acetabulum — hip joint)', 'Tibia (knee joint)', 'Patella (patellofemoral joint)'],
      ['Gluteus medius (greater trochanter)', 'Gluteus minimus (greater trochanter)', 'Iliopsoas (lesser trochanter)', 'Gluteus maximus (gluteal tuberosity)', 'Vastus lateralis', 'Vastus medialis', 'Vastus intermedius', 'Adductor magnus', 'Adductor longus', 'Adductor brevis', 'Biceps femoris (short head)', 'Gastrocnemius (condyles)'],
      'Femoral neck fracture common in elderly (osteoporosis) — risk of AVN of femoral head (retinacular arteries). Intertrochanteric fracture has better prognosis. Femoral shaft fracture can cause significant blood loss (1-1.5L).',
      'Femur: longest, heaviest, strongest bone. Neck-shaft angle ~125° (coxa vara <125°, coxa valga >125°). Blood supply to femoral head: medial circumflex femoral artery (retinacular branches) — vulnerable in neck fractures → AVN. Ligamentum teres carries artery of ligamentum teres (minor supply). Garden classification for femoral neck fractures.',
      [s * 10, -30, 0],
      [3, 23, 3],
      [0, 0, s * 0.03],
      'capsule',
      side === 'left' ? [
        {
          question: 'Which artery provides the major blood supply to the femoral head?',
          options: ['Lateral circumflex femoral', 'Medial circumflex femoral', 'Obturator', 'Superior gluteal'],
          correctIndex: 1,
          explanation: 'The medial circumflex femoral artery provides the major blood supply to the femoral head via retinacular arteries. This supply is disrupted in femoral neck fractures, leading to AVN risk.'
        },
        {
          question: 'Which is the longest bone in the human body?',
          options: ['Humerus', 'Tibia', 'Femur', 'Fibula'],
          correctIndex: 2,
          explanation: 'The femur is the longest, heaviest, and strongest bone in the human body.'
        }
      ] : [],
    ),
    // Patella
    createLowerLimbBone(
      'patella', 'Patella', 'Patella', 'sesamoid', 'knee', side,
      ['Apex (inferior)', 'Base (superior)', 'Articular surface (medial and lateral facets)'],
      ['Femur (patellofemoral joint)'],
      ['Quadriceps femoris (inserts via quadriceps tendon)', 'Patellar ligament (continues to tibial tuberosity)'],
      'Largest sesamoid bone. Patellar fracture from direct blow or forceful quadriceps contraction. Bipartite patella (normal variant) can mimic fracture.',
      'Patella: largest sesamoid bone in the body. Develops within the quadriceps tendon. Protects the knee joint and improves quadriceps leverage. Patellar reflex (knee jerk) tests L3-L4 (femoral nerve).',
      [s * 10, -52, 5],
      [2, 2.5, 1.5],
      [0, 0, 0],
      'sphere',
      side === 'left' ? [{
        question: 'Which is the largest sesamoid bone in the body?',
        options: ['Pisiform', 'Patella', 'Fabella', 'Hallux sesamoid'],
        correctIndex: 1,
        explanation: 'The patella is the largest sesamoid bone in the body, developing within the tendon of the quadriceps femoris muscle.'
      }] : [],
    ),
    // Tibia
    createLowerLimbBone(
      'tibia', 'Tibia', 'Tibia', 'long', 'leg', side,
      ['Medial condyle', 'Lateral condyle', 'Tibial plateau', 'Intercondylar eminence', 'Tibial tuberosity', 'Shaft (anterior border — shin)', 'Medial malleolus', 'Soleal line', 'Interosseous border'],
      ['Femur (knee joint)', 'Fibula (proximal and distal tibiofibular joints)', 'Talus (ankle joint)'],
      ['Sartorius (pes anserinus)', 'Gracilis (pes anserinus)', 'Semitendinosus (pes anserinus)', 'Popliteus', 'Tibialis anterior', 'Tibialis posterior', 'Soleus (soleal line)', 'Flexor digitorum longus', 'Semimembranosus'],
      'Shin splints (medial tibial stress syndrome). Tibial plateau fractures from valgus/varus force. Open fractures common (anterior border is subcutaneous). Osgood-Schlatter disease = traction apophysitis of tibial tuberosity in adolescents.',
      'Tibia: main weight-bearing bone of leg. Pes anserinus = combined insertion of Sartorius, Gracilis, Semitendinosus ("Say Grace before Tea" — SGT). Medial malleolus of tibia forms medial ankle prominence. Osgood-Schlatter disease: traction apophysitis at tibial tuberosity (adolescent athletes).',
      [s * 9, -68, 1],
      [2.5, 18, 2.5],
      [0, 0, 0],
      'capsule',
      side === 'left' ? [{
        question: 'Which muscles form the pes anserinus insertion on the tibia?',
        options: ['Sartorius, Gracilis, Semitendinosus', 'Biceps femoris, Popliteus, Plantaris', 'Rectus femoris, Vastus medialis, Vastus lateralis', 'Gastrocnemius, Soleus, Plantaris'],
        correctIndex: 0,
        explanation: 'Pes anserinus ("goose\'s foot") = Sartorius, Gracilis, Semitendinosus inserting on the medial surface of the proximal tibia. Mnemonic: "Say Grace before Tea" (SGT).'
      }] : [],
    ),
    // Fibula
    createLowerLimbBone(
      'fibula', 'Fibula', 'Fibula', 'long', 'leg', side,
      ['Head', 'Neck', 'Shaft', 'Lateral malleolus'],
      ['Tibia (proximal and distal tibiofibular joints)', 'Talus (ankle joint — lateral malleolus)'],
      ['Biceps femoris (head)', 'Soleus', 'Peroneus longus', 'Peroneus brevis', 'Extensor digitorum longus', 'Extensor hallucis longus', 'Peroneus tertius', 'Tibialis posterior'],
      'Common peroneal nerve wraps around fibular neck — vulnerable to injury (foot drop). Lateral malleolus fracture common in ankle injuries. Fibula is NOT weight-bearing (except at ankle).',
      'Fibula: non-weight-bearing (except transmits ~10% at ankle). Common peroneal nerve wraps around neck of fibula — injury → foot drop. Lateral malleolus extends more distally than medial → ankle is more stable laterally. Weber classification for ankle fractures.',
      [s * 12, -68, 0],
      [1.5, 18, 1.5],
      [0, 0, 0],
      'capsule',
      side === 'left' ? [{
        question: 'Injury to the common peroneal nerve causes which condition?',
        options: ['Claw hand', 'Wrist drop', 'Foot drop', 'Ape hand'],
        correctIndex: 2,
        explanation: 'Common peroneal nerve injury (at the neck of the fibula) causes foot drop — inability to dorsiflex the foot and loss of sensation over the dorsum of the foot.'
      }] : [],
    ),
    // Talus
    createLowerLimbBone(
      'talus', 'Talus', 'Talus', 'short', 'foot', side,
      ['Body', 'Head', 'Neck', 'Trochlea (dome)', 'Lateral process', 'Posterior process'],
      ['Tibia and fibula (ankle/talocrural joint)', 'Calcaneus (subtalar joint)', 'Navicular (talonavicular joint)'],
      [],
      'No muscle attachments. Receives body weight from tibia. High risk of AVN after fracture (retrograde blood supply similar to scaphoid). Talar dome fractures from inversion injuries.',
      'Talus: NO muscle attachments (unique). Second largest tarsal bone. Transfers body weight from tibia to calcaneus. Blood supply is retrograde → high AVN risk after fractures. Forms the ankle joint (talocrural) — only dorsiflexion and plantarflexion.',
      [s * 10, -87, 2],
      [2, 1.5, 2.5],
      [0, 0, 0],
      'sphere',
      side === 'left' ? [{
        question: 'Which tarsal bone has no muscle attachments?',
        options: ['Calcaneus', 'Talus', 'Navicular', 'Cuboid'],
        correctIndex: 1,
        explanation: 'The talus has no muscle attachments — it is the only tarsal bone without any. It is held in place entirely by ligaments and adjacent bones.'
      }] : [],
    ),
    // Calcaneus
    createLowerLimbBone(
      'calcaneus', 'Calcaneus', 'Calcaneus', 'short', 'foot', side,
      ['Calcaneal tuberosity', 'Sustentaculum tali', 'Peroneal trochlea', 'Anterior articular surface'],
      ['Talus (subtalar joint)', 'Cuboid (calcaneocuboid joint)'],
      ['Achilles tendon (calcaneal tuberosity)', 'Plantar aponeurosis', 'Flexor hallucis longus (groove on sustentaculum)', 'Abductor hallucis', 'Flexor digitorum brevis', 'Abductor digiti minimi', 'Extensor digitorum brevis'],
      'Largest tarsal bone. Calcaneal fracture from fall from height (lover\'s fracture / Don Juan fracture) — often associated with lumbar vertebral compression fracture. Bohler\'s angle used for diagnosis.',
      'Calcaneus: largest and strongest tarsal bone. Achilles tendon inserts on calcaneal tuberosity. "Lover\'s fracture" — calcaneal fracture from jumping/falling from height (check for associated L1 burst fracture). Sustentaculum tali supports the talus and has groove for FHL tendon.',
      [s * 10, -88, -2],
      [2.5, 2, 4],
      [0, 0, 0],
      'box',
    ),
    // Navicular
    createLowerLimbBone(
      'navicular_foot', 'Navicular (Foot)', 'Os naviculare', 'short', 'foot', side,
      ['Navicular tuberosity'], ['Talus', 'Cuneiforms (3)'], ['Tibialis posterior (tuberosity)'],
      'Navicular stress fracture in athletes. Accessory navicular (os naviculare accessorium) is a common anatomical variant.',
      'Navicular: boat-shaped. Tibialis posterior inserts on navicular tuberosity — key for maintaining the medial longitudinal arch. Kohler disease = AVN of navicular in children.',
      [s * 9, -87, 4], [1.5, 1, 2], [0, 0, 0], 'sphere'),
    // Cuboid
    createLowerLimbBone(
      'cuboid', 'Cuboid', 'Os cuboideum', 'short', 'foot', side,
      ['Groove for peroneus longus tendon'], ['Calcaneus', '4th and 5th metatarsals', 'Lateral cuneiform'], ['Peroneus longus (groove)'],
      'Cuboid syndrome — subluxation causing lateral foot pain.', 'Cuboid: on lateral side of foot. Peroneus longus tendon passes in groove on its plantar surface to insert on 1st metatarsal and medial cuneiform.',
      [s * 12, -88, 5], [1.5, 1.2, 2], [0, 0, 0], 'box'),
    // Cuneiforms (medial, intermediate, lateral)
    createLowerLimbBone(
      'cuneiform_medial', 'Medial Cuneiform', 'Os cuneiforme mediale', 'short', 'foot', side,
      ['Largest cuneiform'], ['Navicular', '1st metatarsal', 'Intermediate cuneiform'], ['Tibialis anterior', 'Peroneus longus'],
      'Part of the Lisfranc joint complex.', 'Medial cuneiform: largest of the 3 cuneiforms. Wedge-shaped. Part of the medial longitudinal arch.',
      [s * 8, -87, 6], [1.5, 1, 1.5], [0, 0, 0], 'box'),
    createLowerLimbBone(
      'cuneiform_intermediate', 'Intermediate Cuneiform', 'Os cuneiforme intermedium', 'short', 'foot', side,
      ['Smallest cuneiform'], ['Navicular', '2nd metatarsal', 'Medial cuneiform', 'Lateral cuneiform'], [],
      'Smallest cuneiform.', 'Intermediate cuneiform: smallest of the three. Articulates with 2nd metatarsal.',
      [s * 9.5, -87, 6.5], [1, 0.8, 1.5], [0, 0, 0], 'box'),
    createLowerLimbBone(
      'cuneiform_lateral', 'Lateral Cuneiform', 'Os cuneiforme laterale', 'short', 'foot', side,
      ['Middle-sized cuneiform'], ['Navicular', '3rd metatarsal', 'Cuboid', 'Intermediate cuneiform'], [],
      'Part of the Lisfranc joint.', 'Lateral cuneiform: articulates with the 3rd metatarsal and cuboid.',
      [s * 11, -87, 6.5], [1.2, 0.9, 1.5], [0, 0, 0], 'box'),
    // Metatarsals 1-5
    ...Array.from({ length: 5 }, (_, i) => {
      const mtNum = i + 1;
      const xBase = s * (8 + i * 1);
      return createLowerLimbBone(
        `metatarsal_${mtNum}`, `Metatarsal ${mtNum}`,
        `Os metatarsale ${mtNum === 1 ? 'I' : mtNum === 2 ? 'II' : mtNum === 3 ? 'III' : mtNum === 4 ? 'IV' : 'V'}`,
        'long', 'foot', side,
        ['Base', 'Shaft', 'Head'],
        ['Tarsal bones', `Proximal phalanx of toe ${mtNum}`],
        [],
        mtNum === 5 ? 'Jones fracture: fracture at base of 5th metatarsal (at metaphyseal-diaphyseal junction). Avulsion fracture of 5th MT base (more common, from peroneus brevis pull).' :
        mtNum === 2 ? 'Stress (march) fracture most common in 2nd metatarsal.' : '',
        mtNum === 5 ? '5th metatarsal: Jones fracture (base) vs avulsion fracture (tuberosity). Peroneus brevis inserts on tuberosity.' :
        mtNum === 2 ? 'March fracture (stress fracture) most common in 2nd metatarsal shaft (military recruits, runners).' :
        mtNum === 1 ? '1st metatarsal: stoutest, bears most weight. Has 2 sesamoid bones under its head.' :
        `Metatarsal ${mtNum} of the foot.`,
        [xBase, -87.5, 9],
        [mtNum === 1 ? 0.8 : 0.5, 0.5, mtNum === 1 ? 3.5 : 3],
        [0.3, 0, 0],
        'capsule',
      );
    }),
    // Toe phalanges (14 per foot — same as hand, big toe has 2, others have 3)
    ...Array.from({ length: 5 }, (_, i) => {
      const toe = i + 1;
      const isBigToe = toe === 1;
      const xBase = s * (8 + i * 1);
      const bones: BoneData[] = [];

      bones.push(createLowerLimbBone(
        `prox_phalanx_toe_${toe}`, `Proximal Phalanx (Toe ${toe})`,
        `Phalanx proximalis digiti pedis ${toe === 1 ? 'I' : toe === 2 ? 'II' : toe === 3 ? 'III' : toe === 4 ? 'IV' : 'V'}`,
        'long', 'foot', side,
        ['Base', 'Shaft', 'Head'], [`Metatarsal ${toe}`, isBigToe ? 'Distal phalanx' : 'Middle phalanx'],
        [], '', `Proximal phalanx of toe ${toe}.`,
        [xBase, -87, isBigToe ? 13 : 12.5], [0.35, 0.35, isBigToe ? 2 : 1.5], [0.3, 0, 0], 'capsule'));

      if (!isBigToe) {
        bones.push(createLowerLimbBone(
          `mid_phalanx_toe_${toe}`, `Middle Phalanx (Toe ${toe})`,
          `Phalanx media digiti pedis ${toe === 2 ? 'II' : toe === 3 ? 'III' : toe === 4 ? 'IV' : 'V'}`,
          'long', 'foot', side,
          ['Base', 'Shaft', 'Head'], ['Proximal phalanx', 'Distal phalanx'],
          [], '', `Middle phalanx of toe ${toe}.`,
          [xBase, -87, 14.5], [0.3, 0.3, 1], [0.3, 0, 0], 'capsule'));
      }

      bones.push(createLowerLimbBone(
        `dist_phalanx_toe_${toe}`, `Distal Phalanx (Toe ${toe})`,
        `Phalanx distalis digiti pedis ${toe === 1 ? 'I' : toe === 2 ? 'II' : toe === 3 ? 'III' : toe === 4 ? 'IV' : 'V'}`,
        'long', 'foot', side,
        ['Base', 'Tuft'], [isBigToe ? 'Proximal phalanx' : 'Middle phalanx'],
        [], '', `Distal phalanx of toe ${toe}.`,
        [xBase, -87, isBigToe ? 15.5 : 16], [0.25, 0.25, 0.8], [0.3, 0, 0], 'capsule'));

      return bones;
    }).flat(),
  ];
};

const lowerLimbBones: BoneData[] = [
  ...lowerLimbBonesOneSide('left'),
  ...lowerLimbBonesOneSide('right'),
];

// ─── PELVIC GIRDLE ──────────────────────────────────────────────────

const pelvicBones: BoneData[] = [
  {
    id: 'hip_bone_l',
    name: 'Hip Bone (Left)',
    latin: 'Os coxae',
    classification: 'irregular',
    region: 'pelvic_girdle',
    subRegion: 'hip',
    side: 'left',
    paired: true,
    landmarks: ['Iliac crest', 'Anterior superior iliac spine (ASIS)', 'Anterior inferior iliac spine (AIIS)', 'Posterior superior iliac spine (PSIS)', 'Posterior inferior iliac spine (PIIS)', 'Acetabulum', 'Obturator foramen', 'Ischial tuberosity', 'Ischial spine', 'Greater sciatic notch', 'Lesser sciatic notch', 'Pubic tubercle', 'Pubic symphysis', 'Iliac fossa', 'Arcuate line'],
    articulations: ['Sacrum (sacroiliac joint)', 'Femur (hip joint — acetabulum)', 'Opposite hip bone (pubic symphysis)'],
    muscleAttachments: ['Gluteus maximus', 'Gluteus medius', 'Gluteus minimus', 'Iliacus', 'Sartorius (ASIS)', 'Rectus femoris (AIIS)', 'Tensor fasciae latae', 'Adductors', 'Obturator internus', 'Obturator externus', 'Piriformis', 'Hamstrings (ischial tuberosity)', 'Levator ani (ischial spine)'],
    clinicalNotes: 'Hip bone = fusion of ilium, ischium, pubis (fuse at acetabulum by age ~15-17). Pelvic fractures can cause life-threatening hemorrhage. McBurney\'s point is 1/3 from ASIS to umbilicus.',
    neetTips: 'Hip bone forms from 3 bones: Ilium (superior), Ischium (posteroinferior), Pubis (anteroinferior) — fuse at the triradiate cartilage in the acetabulum (~15-17 years). ASIS = sartorius origin and inguinal ligament attachment. Ischial tuberosity = "sit bone" (hamstring origin). Greater sciatic foramen transmits piriformis, sciatic nerve, superior/inferior gluteal vessels and nerves.',
    position: [-8, -1, -1],
    scale: [8, 8, 5],
    rotation: [0, 0, 0.1],
    shape: 'box',
    quiz: [
      {
        question: 'The hip bone is formed by the fusion of which three bones?',
        options: ['Ilium, Ischium, Pubis', 'Ilium, Sacrum, Pubis', 'Ischium, Sacrum, Coccyx', 'Ilium, Femur, Pubis'],
        correctIndex: 0,
        explanation: 'The hip bone (os coxae) is formed by the fusion of the ilium, ischium, and pubis at the triradiate cartilage in the acetabulum.'
      },
      {
        question: 'Which muscle originates from the anterior superior iliac spine (ASIS)?',
        options: ['Rectus femoris', 'Sartorius', 'Tensor fasciae latae', 'Iliopsoas'],
        correctIndex: 1,
        explanation: 'The sartorius muscle (longest muscle in the body) originates from the ASIS.'
      }
    ],
  },
  {
    id: 'hip_bone_r',
    name: 'Hip Bone (Right)',
    latin: 'Os coxae',
    classification: 'irregular',
    region: 'pelvic_girdle',
    subRegion: 'hip',
    side: 'right',
    paired: true,
    landmarks: ['Iliac crest', 'ASIS', 'AIIS', 'PSIS', 'Acetabulum', 'Obturator foramen', 'Ischial tuberosity', 'Ischial spine', 'Greater sciatic notch', 'Pubic tubercle'],
    articulations: ['Sacrum (sacroiliac joint)', 'Femur (hip joint)', 'Opposite hip bone (pubic symphysis)'],
    muscleAttachments: ['Gluteus maximus', 'Gluteus medius', 'Gluteus minimus', 'Iliacus', 'Sartorius', 'Rectus femoris', 'Hamstrings'],
    clinicalNotes: 'Same as left hip bone. Iliac crest bone marrow biopsy site (posterior).',
    neetTips: 'Posterior superior iliac spine (PSIS) = dimple of Venus. Iliac crest biopsy from posterior approach. Male pelvis: android (heart-shaped inlet). Female pelvis: gynecoid (oval/round inlet) — most favorable for childbirth.',
    position: [8, -1, -1],
    scale: [8, 8, 5],
    rotation: [0, 0, -0.1],
    shape: 'box',
    quiz: [
      {
        question: 'Which type of female pelvis is most favorable for childbirth?',
        options: ['Android', 'Gynecoid', 'Anthropoid', 'Platypelloid'],
        correctIndex: 1,
        explanation: 'The gynecoid pelvis (round/oval inlet) is the most common female pelvis type and most favorable for childbirth.'
      }
    ],
  },
];

// ─── COMBINED EXPORT ─────────────────────────────────────────────────

export const ALL_BONES: BoneData[] = [
  ...skullBones,
  ...vertebralBones,
  ...thoracicCageBones,
  ...upperLimbBones,
  ...lowerLimbBones,
  ...pelvicBones,
];

/** Get bones by region */
export function getBonesByRegion(region: BoneRegion): BoneData[] {
  return ALL_BONES.filter((b) => b.region === region);
}

/** Get bone by ID */
export function getBoneById(id: string): BoneData | undefined {
  return ALL_BONES.find((b) => b.id === id);
}

/** Search bones by name or latin name */
export function searchBones(query: string): BoneData[] {
  const q = query.toLowerCase();
  return ALL_BONES.filter(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.latin.toLowerCase().includes(q) ||
      b.landmarks.some((l) => l.toLowerCase().includes(q)) ||
      b.clinicalNotes.toLowerCase().includes(q)
  );
}

/** Get total bone count */
export function getTotalBoneCount(): number {
  return ALL_BONES.length;
}

/** Get region display name */
export const REGION_NAMES: Record<BoneRegion, string> = {
  skull: 'Skull',
  vertebral: 'Vertebral Column',
  thoracic_cage: 'Thoracic Cage',
  upper_limb: 'Upper Limbs',
  lower_limb: 'Lower Limbs',
  pelvic_girdle: 'Pelvic Girdle',
};
