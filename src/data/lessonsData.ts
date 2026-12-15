// ─── ANATOMICA — Lessons + Quizzes (Phase 12) ────────────────────────
//
// Phase 16 (histology) — inset-block lessons, kept in their own files
// so the histology family can grow without bloating this index.
import { NEPHRON_LESSON } from './nephronLesson';
import { NEURON_LESSON } from './neuronLesson';

// The "Learn" mode is the first feature that turns Anatomica from an
// atlas into a teacher. Two artefacts live here:
//
//   * Lesson — an ordered list of Steps. Each step declaratively sets
//     the viewer state (which systems are visible, which structure is
//     selected, which camera preset, etc.) and shows a narration card.
//
//   * Quiz — an ordered list of Questions of four types:
//     (a) identify: click a target structure in the 3-D scene;
//     (b) multiple_choice: 2-5 options, one correct;
//     (c) true_false: a binary claim;
//     (d) match: pair items from a left column to items from a right
//         column; rendered as drag-and-drop.
//
// The runtime engine lives in `LessonPlayer.tsx` / `QuizMode.tsx`. The
// state machine itself sits in `useAnatomyStore.ts` under the
// "Learn-mode" slice. Progress is persisted to localStorage so users
// can resume across sessions.

// ─── LESSON TYPES ─────────────────────────────────────────────────────

/**
 * One declarative state snapshot + narration. The LessonPlayer applies
 * `setup` when the user advances to this step; any field left undefined
 * is "leave as-is". This makes lessons composable — early steps set the
 * scene; later steps tweak only what changed.
 *
 * The selection field carries both a system *and* a slug so the player
 * can dispatch into the right store setter (each system has its own
 * `selectedXyzId`). The supported systems mirror those with curated
 * info panels.
 */
export type SelectableSystem =
  | 'skeletal'
  | 'muscular'
  | 'cardiovascular'
  | 'respiratory'
  | 'digestive'
  | 'nervous'
  | 'lymphatic'
  | 'urinary'
  | 'reproductive'
  | 'endocrine'
  | 'integumentary'
  // Phase 16 — histology insets. Each inset has its own selectedXyzId
  // slice; lessons dispatch via SET_SELECTED_ID_KEY[system] below.
  | 'nephron'
  | 'neuron';

export interface LessonStepSetup {
  /** Systems to ensure ON when entering this step. */
  enabledSystems?: SelectableSystem[];
  /** Systems to ensure OFF when entering this step. */
  disabledSystems?: SelectableSystem[];
  /** Optional selection. Sets `selectedXyzId` for the named system. */
  selection?: { system: SelectableSystem; id: string } | null;
  /**
   * Camera preset key ('1'..'9') — same encoding as CAMERA_PRESETS in
   * the store. The default '1' is anterior front view.
   */
  cameraPreset?: string;
  /** Skin opacity setting (0..1, the slider's 0–100 %). Defaults to whatever the user had. */
  skinOpacity?: number;
  /** X-ray mode override. */
  xrayMode?: boolean;
  /** For the integumentary cross-section block. */
  skinSampleSite?: 'thick' | 'thin' | 'scalp';
  /**
   * Phase 16 — toggle the magnified nephron inset that sits beside the
   * body whenever the urinary system is on. Lessons that explain
   * tubular segments need this ON so the structures they reference are
   * visible.
   */
  nephronInsetVisible?: boolean;
  /**
   * Phase 16 — toggle the magnified neuron + synapse insets that sit
   * beside the body when the nervous system is on. Lessons that
   * reference neuron parts need this ON.
   */
  neuronInsetVisible?: boolean;
}

export interface LessonStep {
  id: string;
  title: string;
  /**
   * Narration body — short paragraphs, separated by blank lines. The
   * LessonPlayer renders this as a stack of <p> elements (no Markdown
   * parser needed; we keep the format intentionally plain).
   */
  narration: string;
  setup: LessonStepSetup;
}

export interface Lesson {
  id: string;
  title: string;
  /** One-line subtitle shown in the library card. */
  subtitle: string;
  /** Long-form description shown when the user expands a library entry. */
  description: string;
  systemId: SelectableSystem;
  estimatedMinutes: number;
  steps: LessonStep[];
}

// ─── QUIZ TYPES ───────────────────────────────────────────────────────

/**
 * Click-the-structure question. The QuizMode component reads `selection`
 * from the store after each click and compares to (system, slug). The
 * 3-D viewport remains active so the user can rotate / explore before
 * picking. Hover tooltips remain on so the user can browse names.
 */
export interface IdentifyQuestion {
  type: 'identify';
  id: string;
  prompt: string;
  system: SelectableSystem;
  targetId: string;
  /** Which systems must be enabled for the answer to be reachable. */
  enabledSystems?: SelectableSystem[];
  /** Optional camera preset to start the question on. */
  cameraPreset?: string;
  explanation: string;
}

export interface MultipleChoiceQuestion {
  type: 'multiple_choice';
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TrueFalseQuestion {
  type: 'true_false';
  id: string;
  prompt: string;
  correct: boolean;
  explanation: string;
}

/**
 * Match-pairs question. The QuizMode component renders two columns; the
 * user drags items from the left onto items in the right. The answer
 * is correct iff every original pair is reconstructed.
 */
export interface MatchPairsQuestion {
  type: 'match';
  id: string;
  prompt: string;
  pairs: Array<{ left: string; right: string }>;
  explanation: string;
}

export type Question =
  | IdentifyQuestion
  | MultipleChoiceQuestion
  | TrueFalseQuestion
  | MatchPairsQuestion;

export interface Quiz {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  systemId: SelectableSystem;
  /** Percentage threshold to "pass" — 70 by default. */
  passingScorePct: number;
  questions: Question[];
}

// ─── LESSONS ─────────────────────────────────────────────────────────

const LESSON_AXIAL_SKELETON: Lesson = {
  id: 'lesson_axial_skeleton',
  title: 'Tour of the Axial Skeleton',
  subtitle: 'Skull, spine and thoracic cage in 5 stops.',
  description:
    'The axial skeleton is the body\'s central column — 80 bones that protect the brain, spinal cord and vital organs of the thorax. This lesson walks you through it region-by-region, with the camera and selection driven for you.',
  systemId: 'skeletal',
  estimatedMinutes: 4,
  steps: [
    {
      id: 'intro',
      title: 'Welcome to the skeleton',
      narration:
        'The human skeleton has 206 bones in an adult, divided into two groups: the AXIAL skeleton (skull, spine, ribs and sternum — 80 bones) and the APPENDICULAR skeleton (limbs and the girdles that anchor them — 126 bones).\n\nIn this lesson we\'ll tour just the axial skeleton, region by region. The camera and selection will move automatically — use Next / Previous to walk through, or Exit any time to free-roam.',
      setup: {
        enabledSystems: ['skeletal'],
        disabledSystems: ['muscular', 'cardiovascular', 'respiratory', 'digestive', 'integumentary'],
        cameraPreset: '1',
        selection: null,
        skinOpacity: 0.2,
      },
    },
    {
      id: 'skull',
      title: 'The skull',
      narration:
        'The skull (cranium) is built from 22 bones — 8 forming the protective braincase and 14 forming the face. The frontal bone forms your forehead; the parietal bones form most of the roof and sides.\n\nClinical hook: most skull bones are joined by immovable sutures (e.g. the coronal suture between the frontal and parietal bones). The mandible — your jaw — is the only mobile skull bone.',
      setup: {
        cameraPreset: '3',
        selection: { system: 'skeletal', id: 'frontal' },
      },
    },
    {
      id: 'vertebral',
      title: 'The vertebral column',
      narration:
        'The vertebral column has 33 vertebrae in 5 regions: 7 cervical (neck), 12 thoracic (chest), 5 lumbar (lower back), 5 fused sacral, and 4 fused coccygeal. The cervical region has 7 vertebrae — a number you share with almost every mammal, even giraffes.\n\nC1 (the atlas) holds up the skull. C2 (the axis) provides the pivot that lets you shake your head "no".',
      setup: {
        cameraPreset: '2',
        selection: { system: 'skeletal', id: 'c1_atlas' },
      },
    },
    {
      id: 'thoracic_cage',
      title: 'The thoracic cage',
      narration:
        'The thoracic cage is a bony basket protecting the heart and lungs. It has 12 pairs of ribs articulating posteriorly with the thoracic vertebrae.\n\nRibs 1–7 ("true ribs") connect directly to the sternum via their own costal cartilages. Ribs 8–10 ("false ribs") share a common cartilage with rib 7. Ribs 11–12 ("floating ribs") don\'t reach the sternum at all.',
      setup: {
        cameraPreset: '1',
        selection: { system: 'skeletal', id: 'sternum' },
      },
    },
    {
      id: 'summary',
      title: 'Wrap-up',
      narration:
        'You\'ve toured the three regions of the axial skeleton: the skull (22 bones), the vertebral column (33 vertebrae), and the thoracic cage (24 ribs + sternum + costal cartilages).\n\nNext lesson suggestion: take the cardiovascular tour to see what these bones protect.',
      setup: {
        cameraPreset: '1',
        selection: null,
      },
    },
  ],
};

const LESSON_HEART_PUMPS: Lesson = {
  id: 'lesson_heart_pumps',
  title: 'How the Heart Pumps Blood',
  subtitle: 'Four chambers, two circuits — explained in 6 stops.',
  description:
    'The heart pumps about 5 litres of blood per minute through two circuits running in parallel — pulmonary (to the lungs) and systemic (to the rest of the body). This lesson follows blood through both, chamber by chamber.',
  systemId: 'cardiovascular',
  estimatedMinutes: 5,
  steps: [
    {
      id: 'intro',
      title: 'Where the heart sits',
      narration:
        'The heart sits in the middle of the thorax (mediastinum), between the two lungs, slightly left of the body\'s midline. It\'s the size of your closed fist and beats roughly 100,000 times per day — about 3 billion times across an average lifetime.\n\nWe\'ve disabled every other system and dimmed the skin so you can see the heart clearly.',
      setup: {
        enabledSystems: ['cardiovascular'],
        disabledSystems: ['muscular', 'skeletal', 'respiratory', 'digestive', 'integumentary'],
        cameraPreset: '1',
        skinOpacity: 0.2,
        selection: null,
      },
    },
    {
      id: 'right_atrium',
      title: 'Right atrium — blood returning',
      narration:
        'Deoxygenated blood from the entire body drains back to the heart\'s RIGHT ATRIUM via two great veins: the superior vena cava (from above the diaphragm) and the inferior vena cava (from below).\n\nFrom the right atrium, blood drops through the tricuspid valve into the right ventricle.',
      setup: {
        cameraPreset: '1',
        selection: { system: 'cardiovascular', id: 'right_atrium' },
      },
    },
    {
      id: 'right_ventricle',
      title: 'Right ventricle → lungs',
      narration:
        'The RIGHT VENTRICLE contracts and pushes blood through the pulmonary valve into the pulmonary trunk, which splits into left and right pulmonary arteries delivering blood to the lungs.\n\nFun fact: the pulmonary arteries are the only arteries in the body that carry DEoxygenated blood. "Artery" means "away from the heart", not "oxygen-rich".',
      setup: {
        cameraPreset: '1',
        selection: { system: 'cardiovascular', id: 'right_ventricle' },
      },
    },
    {
      id: 'left_atrium',
      title: 'Left atrium — back from the lungs',
      narration:
        'Oxygenated blood returns from the lungs via four pulmonary veins (two from each lung) into the LEFT ATRIUM. These are the only veins that carry oxygenated blood.\n\nBlood then drops through the mitral (bicuspid) valve into the left ventricle.',
      setup: {
        cameraPreset: '1',
        selection: { system: 'cardiovascular', id: 'left_atrium' },
      },
    },
    {
      id: 'left_ventricle',
      title: 'Left ventricle — the pressure pump',
      narration:
        'The LEFT VENTRICLE is the workhorse — it pushes oxygenated blood up through the aortic valve into the aorta and out to the entire systemic circuit (head, gut, limbs).\n\nIts wall is roughly three times thicker than the right ventricle\'s, because systemic pressure (~120 mmHg) is much higher than pulmonary pressure (~25 mmHg).',
      setup: {
        cameraPreset: '1',
        selection: { system: 'cardiovascular', id: 'left_ventricle' },
      },
    },
    {
      id: 'summary',
      title: 'Two circuits, one pump',
      narration:
        'You\'ve followed one complete loop: body → right heart → lungs → left heart → body.\n\nThe two circuits run in parallel: the right side handles the PULMONARY circuit (heart → lungs → heart), and the left side handles the SYSTEMIC circuit (heart → everywhere else → heart). Each heartbeat moves blood through both circuits simultaneously.',
      setup: {
        cameraPreset: '1',
        selection: null,
      },
    },
  ],
};

const LESSON_SKIN_LAYERS: Lesson = {
  id: 'lesson_skin_layers',
  title: 'Layers of Your Skin',
  subtitle: 'From dead corneocytes to deep pressure sensors — 6 stops.',
  description:
    'Skin is your largest organ — about 2 m² and 16 % of body weight in an adult. This lesson walks through its three layers and the appendages that live within them, using the magnified cross-section block.',
  systemId: 'integumentary',
  estimatedMinutes: 5,
  steps: [
    {
      id: 'intro',
      title: 'Why a cross-section?',
      narration:
        'Skin is only 1–4 mm thick — invisible at body scale. We render a magnified cross-section beside the body so you can see the layered structure.\n\nWe\'re looking at THIN skin (the kind on your trunk and limbs). You can switch to thick skin (palms / soles) or scalp from the sidebar.',
      setup: {
        enabledSystems: ['integumentary'],
        disabledSystems: ['muscular', 'cardiovascular', 'respiratory', 'digestive'],
        cameraPreset: '1',
        skinOpacity: 0.3,
        skinSampleSite: 'thin',
        selection: null,
      },
    },
    {
      id: 'stratum_corneum',
      title: 'Stratum corneum — your barrier',
      narration:
        'The outermost layer is the STRATUM CORNEUM: 15–30 sheets of flat, dead keratinocytes embedded in a lipid matrix. It is the body\'s primary barrier — restricts water loss and blocks microbes and chemicals.\n\nA complete epidermal turnover takes about four weeks: cells born at the bottom rise to the top and flake off.',
      setup: {
        selection: { system: 'integumentary', id: 'stratum_corneum' },
      },
    },
    {
      id: 'stratum_basale',
      title: 'Stratum basale — where new cells come from',
      narration:
        'At the bottom of the epidermis sits the STRATUM BASALE — a single layer of mitotically active keratinocytes resting on the basement membrane. Every cell in the layers above is a descendant pushed upward from here.\n\nThis layer also houses melanocytes (skin pigment) and Merkel cells (touch receptors).',
      setup: {
        selection: { system: 'integumentary', id: 'stratum_basale' },
      },
    },
    {
      id: 'papillary_dermis',
      title: 'Papillary dermis — fingerprints originate here',
      narration:
        'Below the epidermis sits the DERMIS. Its upper layer — the PAPILLARY DERMIS — projects finger-like papillae upward into the epidermis. The surface ridges we call fingerprints are the casting of this papillary pattern.\n\nEach papilla carries a capillary loop that feeds the avascular epidermis above and a Meissner corpuscle for fine touch.',
      setup: {
        selection: { system: 'integumentary', id: 'papillary_dermis' },
      },
    },
    {
      id: 'hair_follicle',
      title: 'A hair follicle — a tunnel into the skin',
      narration:
        'Hair follicles are tubular epidermal invaginations diving deep into the dermis (or even the hypodermis for thick scalp hair). At the bulb, matrix cells divide rapidly to push the hair shaft upward.\n\nA small smooth muscle — the arrector pili — attaches obliquely. When it contracts, it pulls the follicle upright, producing goose bumps. A sebaceous gland is wedged into the upper follicle, releasing oily sebum.',
      setup: {
        selection: { system: 'integumentary', id: 'hair_follicle' },
      },
    },
    {
      id: 'pacinian',
      title: 'Pacinian corpuscle — deep pressure sensor',
      narration:
        'Deep in the hypodermis sit large onion-shaped PACINIAN CORPUSCLES. Their concentric collagen lamellae act as a mechanical high-pass filter — they fire only at the onset and offset of pressure and at vibration frequencies of 100–300 Hz.\n\nThis is the receptor that lets you feel texture transmitted through a tool you\'re holding.',
      setup: {
        selection: { system: 'integumentary', id: 'pacinian_corpuscle' },
      },
    },
  ],
};

export const ALL_LESSONS: Lesson[] = [
  LESSON_AXIAL_SKELETON,
  LESSON_HEART_PUMPS,
  LESSON_SKIN_LAYERS,
  NEPHRON_LESSON,
  NEURON_LESSON,
];

// ─── QUIZZES ─────────────────────────────────────────────────────────

const QUIZ_SKELETAL: Quiz = {
  id: 'quiz_skeletal_fundamentals',
  title: 'Skeletal Fundamentals',
  subtitle: '8 questions on bones, regions and landmarks.',
  description:
    'A quick check that you can name the main bones and tell the axial skeleton from the appendicular. Mixes identification, multiple-choice and true/false.',
  systemId: 'skeletal',
  passingScorePct: 70,
  questions: [
    {
      type: 'multiple_choice',
      id: 'q_axial',
      prompt: 'Which set of bones is part of the AXIAL skeleton?',
      options: [
        'Skull, vertebrae, ribs, sternum',
        'Humerus, ulna, radius, hand',
        'Femur, tibia, fibula, foot',
        'Pelvis, shoulder, clavicle, scapula',
      ],
      correctIndex: 0,
      explanation:
        'The axial skeleton is the body\'s central column — skull, vertebrae, ribs and sternum. The limbs and their girdles belong to the appendicular skeleton.',
    },
    {
      type: 'multiple_choice',
      id: 'q_cervical_count',
      prompt: 'How many cervical (neck) vertebrae do humans have?',
      options: ['5', '6', '7', '12'],
      correctIndex: 2,
      explanation:
        'Humans — like almost all mammals, including giraffes — have exactly 7 cervical vertebrae. C1 is the atlas; C2 is the axis.',
    },
    {
      type: 'true_false',
      id: 'q_femur_longest',
      prompt: 'The femur (thigh bone) is the longest bone in the human body.',
      correct: true,
      explanation:
        'True. The femur is the longest and strongest bone — roughly a quarter of an adult\'s height.',
    },
    {
      type: 'true_false',
      id: 'q_hyoid_articulate',
      prompt: 'The hyoid bone articulates with no other bone in the body.',
      correct: true,
      explanation:
        'True. The hyoid is suspended in the neck by ligaments and muscles, and is the only bone in the body that does not articulate with any other bone.',
    },
    {
      type: 'multiple_choice',
      id: 'q_true_ribs',
      prompt: 'How many pairs of "true ribs" (those connecting directly to the sternum) are there?',
      options: ['5 pairs', '7 pairs', '10 pairs', '12 pairs'],
      correctIndex: 1,
      explanation:
        'Ribs 1–7 are true ribs — they connect directly to the sternum via their own costal cartilage. Ribs 8–10 share cartilage with rib 7 (false ribs); 11–12 are floating ribs.',
    },
    {
      type: 'identify',
      id: 'q_identify_sternum',
      prompt: 'Click on the sternum (breastbone) in the 3-D model.',
      system: 'skeletal',
      targetId: 'sternum',
      enabledSystems: ['skeletal'],
      cameraPreset: '1',
      explanation:
        'The sternum is the flat bone in the middle of the chest. It has three parts: the manubrium (top), the body, and the xiphoid process (tip).',
    },
    {
      type: 'identify',
      id: 'q_identify_femur',
      prompt: 'Click on the right femur.',
      system: 'skeletal',
      targetId: 'femur_r',
      enabledSystems: ['skeletal'],
      cameraPreset: '1',
      explanation:
        'The femur is the thigh bone — the longest bone in your body. Note that "right" in the model is the patient\'s right (their right thigh, on your LEFT as you look at them).',
    },
    {
      type: 'match',
      id: 'q_match_bone_region',
      prompt: 'Match each bone to its skeletal region.',
      pairs: [
        { left: 'Frontal',  right: 'Skull' },
        { left: 'C1 Atlas', right: 'Cervical spine' },
        { left: 'Sternum',  right: 'Thoracic cage' },
        { left: 'Femur',    right: 'Lower limb' },
      ],
      explanation:
        'Frontal is a skull bone; C1 is the first cervical vertebra; the sternum sits in the thoracic cage; the femur is the long bone of the lower limb.',
    },
  ],
};

const QUIZ_CARDIOVASCULAR: Quiz = {
  id: 'quiz_cardiovascular_basics',
  title: 'Cardiovascular Basics',
  subtitle: '6 questions on heart chambers and circulation.',
  description:
    'Test your grasp of the four-chamber heart, the two circuits, and which vessels carry which kind of blood.',
  systemId: 'cardiovascular',
  passingScorePct: 70,
  questions: [
    {
      type: 'multiple_choice',
      id: 'q_chambers',
      prompt: 'How many chambers does the human heart have?',
      options: ['2', '3', '4', '5'],
      correctIndex: 2,
      explanation:
        'Four — two atria (upper, receiving) and two ventricles (lower, pumping). The right side handles pulmonary circulation; the left handles systemic.',
    },
    {
      type: 'true_false',
      id: 'q_veins_deox',
      prompt: 'Veins always carry DEoxygenated blood.',
      correct: false,
      explanation:
        'False. Pulmonary veins carry oxygenated blood from the lungs back to the left atrium. The rule is: arteries = away from the heart, veins = back to the heart, regardless of oxygenation.',
    },
    {
      type: 'multiple_choice',
      id: 'q_mitral_position',
      prompt: 'The mitral (bicuspid) valve sits between which two chambers?',
      options: [
        'Right atrium and right ventricle',
        'Left atrium and left ventricle',
        'Right ventricle and pulmonary artery',
        'Left ventricle and aorta',
      ],
      correctIndex: 1,
      explanation:
        'The mitral valve guards the opening between the left atrium and left ventricle. The tricuspid valve does the same on the right side.',
    },
    {
      type: 'true_false',
      id: 'q_lv_thicker',
      prompt: 'The left ventricle has a thicker wall than the right ventricle.',
      correct: true,
      explanation:
        'True. The left ventricle pumps against systemic pressure (~120 mmHg) so its wall is roughly 3× thicker than the right ventricle\'s, which pumps against the much lower pulmonary pressure (~25 mmHg).',
    },
    {
      type: 'identify',
      id: 'q_identify_aorta',
      prompt: 'Click on the aorta (or one of its visible portions) in the 3-D model.',
      system: 'cardiovascular',
      targetId: 'aorta',
      enabledSystems: ['cardiovascular'],
      cameraPreset: '1',
      explanation:
        'The aorta is the largest artery in the body — it leaves the left ventricle, arches over the heart, and descends through the chest and abdomen carrying oxygenated blood to the entire body.',
    },
    {
      type: 'match',
      id: 'q_match_vessel_blood',
      prompt: 'Match each vessel to the kind of blood it normally carries.',
      pairs: [
        { left: 'Aorta',              right: 'Oxygenated' },
        { left: 'Pulmonary trunk',    right: 'Deoxygenated' },
        { left: 'Pulmonary veins',    right: 'Oxygenated' },
        { left: 'Superior vena cava', right: 'Deoxygenated' },
      ],
      explanation:
        'The aorta and pulmonary veins carry oxygenated blood; the pulmonary trunk and venae cavae carry deoxygenated blood. The pulmonary vessels are the exceptions to the usual "artery = oxygenated, vein = deoxygenated" shorthand.',
    },
  ],
};

export const ALL_QUIZZES: Quiz[] = [QUIZ_SKELETAL, QUIZ_CARDIOVASCULAR];

// ─── HELPER FUNCTIONS ────────────────────────────────────────────────

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getQuizById(id: string): Quiz | undefined {
  return ALL_QUIZZES.find((q) => q.id === id);
}

/** Maps a system id to the store key prefix for its `selectedXyzId` slot. */
export const SELECTED_ID_KEY: Record<SelectableSystem, string> = {
  skeletal:       'selectedBoneId',
  muscular:       'selectedMuscleId',
  cardiovascular: 'selectedVesselId',
  respiratory:    'selectedRespiratoryId',
  digestive:      'selectedDigestiveId',
  nervous:        'selectedNervousId',
  lymphatic:      'selectedLymphaticId',
  urinary:        'selectedUrinaryId',
  reproductive:   'selectedReproductiveId',
  endocrine:      'selectedEndocrineId',
  integumentary:  'selectedIntegumentaryId',
  nephron:        'selectedNephronId',
  neuron:         'selectedNeuronId',
};

/** Setter names matching SELECTED_ID_KEY. */
export const SET_SELECTED_ID_KEY: Record<SelectableSystem, string> = {
  skeletal:       'setSelectedBoneId',
  muscular:       'setSelectedMuscleId',
  cardiovascular: 'setSelectedVesselId',
  respiratory:    'setSelectedRespiratoryId',
  digestive:      'setSelectedDigestiveId',
  nervous:        'setSelectedNervousId',
  lymphatic:      'setSelectedLymphaticId',
  urinary:        'setSelectedUrinaryId',
  reproductive:   'setSelectedReproductiveId',
  endocrine:      'setSelectedEndocrineId',
  integumentary:  'setSelectedIntegumentaryId',
  nephron:        'setSelectedNephronId',
  neuron:         'setSelectedNeuronId',
};
