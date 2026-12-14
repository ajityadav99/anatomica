// ─── ANATOMICA — Lymphatic metadata (Phase 7) ──────────────────────────
//
// Curated catalogue for the major lymphatic structures. Slugs match the
// `slugifyName` output of the leaf mesh names in the preprocessed GLBs.
// Non-curated slugs still highlight on hover and show their raw name —
// they just lack a description.
//
// Colour palette (used by LymphaticSystem.tsx material sets):
//   Primary organs  — deep sage-green  (#6aaa4f, #8bc34a)  thymus, bone marrow ref
//   Secondary organs— mid/pale-sage    (#7cb771, #a5d6a7)  spleen, tonsils, nodes
//   Vessels         — glass-green      (#c8e6c9)            ducts and trunks
//
// Classification:
//   PRIMARY lymphoid organs   — sites where lymphocytes are produced/matured
//                               (Thymus, Bone Marrow — bone marrow is referenced
//                                only; geometry lives in the skeletal system)
//   SECONDARY lymphoid organs — sites where immune responses are initiated
//                               (Spleen, Lymph Nodes, Waldeyer's ring tonsils)
//   VESSELS                   — conduits that transport lymph
//                               (Thoracic Duct, Right Lymphatic Duct, major trunks)

export type LymphaticRegion = 'organs' | 'nodes' | 'vessels';

/** Classification tier (educational primary/secondary distinction). */
export type LymphaticTier = 'primary' | 'secondary' | 'vessel';

export type LymphaticKind =
  | 'thymus'
  | 'spleen'
  | 'tonsil'
  | 'node_head_neck'
  | 'node_axillary'
  | 'node_mediastinal'
  | 'node_abdominal'
  | 'node_inguinal'
  | 'duct';

export interface LymphaticData {
  /** Slug — matches slugifyName(leafName). */
  id: string;
  /** Friendly display name for tooltip / info panel. */
  name: string;
  region: LymphaticRegion;
  kind: LymphaticKind;
  /** Educational tier: primary lymphoid organ, secondary, or vessel. */
  tier: LymphaticTier;
  /** One-sentence description. Plain prose. */
  description: string;
}

export const LYMPHATIC_COLORS: Record<LymphaticKind, string> = {
  // Primary lymphoid organs — deeper greens
  thymus:           '#8bc34a',  // yellow-green (thymic cortex)
  // Secondary lymphoid organs
  spleen:           '#6aaa4f',  // deep sage-green
  tonsil:           '#7cb771',  // mid-sage
  node_head_neck:   '#a5d6a7',  // pale jade
  node_axillary:    '#a5d6a7',
  node_mediastinal: '#a5d6a7',
  node_abdominal:   '#a5d6a7',
  node_inguinal:    '#a5d6a7',
  // Vessels
  duct:             '#c8e6c9',  // glass-green (lymphatic vessels)
};

// ── Primary lymphoid organs ────────────────────────────────────────────────

const PRIMARY_ORGANS: LymphaticData[] = [
  {
    id: 'thymus',
    name: 'Thymus',
    region: 'organs',
    kind: 'thymus',
    tier: 'primary',
    description:
      'A bi-lobed gland in the superior mediastinum, behind the sternum. It is the primary site of T-lymphocyte maturation: immature T-cells (thymocytes) migrate here from bone marrow, undergo positive and negative selection in the cortex and medulla, and emerge as immunocompetent naïve T-cells. The gland involutes after puberty.',
  },
  // Bone marrow is a primary lymphoid organ (B-cell & T-cell precursor production)
  // but its geometry lives in the Skeletal System — listed here for educational
  // completeness (info-panel only, no 3-D mesh in the lymphatic GLBs).
  {
    id: 'bone_marrow_ref',
    name: 'Bone Marrow (reference)',
    region: 'organs',
    kind: 'thymus',
    tier: 'primary',
    description:
      'The soft tissue inside long bones and the axial skeleton, responsible for haematopoiesis — the production of all blood cells including B-lymphocytes and the T-cell precursors that subsequently mature in the thymus. Bone marrow is the other primary lymphoid organ alongside the thymus. Its geometry is part of the Skeletal System.',
  },
];

// ── Secondary lymphoid organs ──────────────────────────────────────────────

const SECONDARY_ORGANS: LymphaticData[] = [
  {
    id: 'spleen',
    name: 'Spleen',
    region: 'organs',
    kind: 'spleen',
    tier: 'secondary',
    description:
      'The largest lymphoid organ, located in the left upper quadrant beneath the diaphragm. It filters blood, destroys aged red blood cells, and mounts immune responses against blood-borne antigens via its white pulp (lymphoid follicles containing B- and T-cell zones) and red pulp (venous sinusoids for erythrocyte clearance).',
  },

  // Waldeyer's tonsillar ring
  {
    id: 'palatine_tonsil_r',
    name: 'Palatine tonsil (right)',
    region: 'organs',
    kind: 'tonsil',
    tier: 'secondary',
    description:
      'One of a pair of oval lymphoid masses in the oropharynx, between the palatoglossal and palatopharyngeal arches. Part of Waldeyer\'s ring. They sample antigens entering through the mouth and throat, triggering local mucosal immune responses.',
  },
  {
    id: 'palatine_tonsil_l',
    name: 'Palatine tonsil (left)',
    region: 'organs',
    kind: 'tonsil',
    tier: 'secondary',
    description:
      'One of a pair of oval lymphoid masses in the oropharynx, between the palatoglossal and palatopharyngeal arches. Part of Waldeyer\'s ring. They sample antigens entering through the mouth and throat, triggering local mucosal immune responses.',
  },
  {
    id: 'pharyngeal_tonsil',
    name: 'Pharyngeal tonsil (adenoid)',
    region: 'organs',
    kind: 'tonsil',
    tier: 'secondary',
    description:
      'Lymphoid tissue on the posterior wall of the nasopharynx, forming the superior part of Waldeyer\'s ring. It is the first immune barrier for airborne antigens and is particularly prominent during childhood, often enlarging to cause nasal obstruction.',
  },
  {
    id: 'lingual_tonsil',
    name: 'Lingual tonsil',
    region: 'organs',
    kind: 'tonsil',
    tier: 'secondary',
    description:
      'Lymphoid nodules covering the posterior third of the tongue, forming the inferior part of Waldeyer\'s tonsillar ring. They respond to antigens present in saliva and food entering the oropharynx.',
  },
  {
    id: 'tubal_tonsil_r',
    name: 'Tubal tonsil (right)',
    region: 'organs',
    kind: 'tonsil',
    tier: 'secondary',
    description:
      'Lymphoid tissue near the pharyngeal opening of the right auditory (Eustachian) tube. Part of Waldeyer\'s ring; monitors antigens gaining access via the nasopharynx.',
  },
  {
    id: 'tubal_tonsil_l',
    name: 'Tubal tonsil (left)',
    region: 'organs',
    kind: 'tonsil',
    tier: 'secondary',
    description:
      'Lymphoid tissue near the pharyngeal opening of the left auditory (Eustachian) tube. Part of Waldeyer\'s ring; monitors antigens gaining access via the nasopharynx.',
  },
];

// ── Lymph node groups (all secondary) ─────────────────────────────────────

const LYMPH_NODES: LymphaticData[] = [
  {
    id: 'cervical_lymph_nodes',
    name: 'Cervical lymph nodes',
    region: 'nodes',
    kind: 'node_head_neck',
    tier: 'secondary',
    description:
      'A chain of nodes along both sides of the neck draining the head and face. Includes superficial cervical nodes (along the external jugular vein) and deep cervical nodes (along the internal jugular vein). Enlargement is typically the first sign of upper-respiratory infection or head-and-neck malignancy.',
  },
  {
    id: 'submandibular_lymph_nodes',
    name: 'Submandibular lymph nodes',
    region: 'nodes',
    kind: 'node_head_neck',
    tier: 'secondary',
    description:
      'Nodes beneath the mandible draining the lips, cheeks, gums, teeth, anterior tongue, and floor of the mouth. They relay lymph to the deep cervical chain and are often enlarged in dental infections.',
  },
  {
    id: 'axillary_lymph_nodes',
    name: 'Axillary lymph nodes',
    region: 'nodes',
    kind: 'node_axillary',
    tier: 'secondary',
    description:
      'A group of 20–40 nodes in the axilla organised into five anatomical levels: pectoral, subscapular, humeral, central, and apical. They drain the entire upper limb, lateral thoracic wall, and most of the breast — making them a critical staging site in breast cancer surgery.',
  },
  {
    id: 'mediastinal_lymph_nodes',
    name: 'Mediastinal lymph nodes',
    region: 'nodes',
    kind: 'node_mediastinal',
    tier: 'secondary',
    description:
      'Nodes within the mediastinum, including paratracheal, tracheobronchial, and posterior mediastinal groups. They drain the lungs, oesophagus, and pericardium, and are key staging sites for lung cancer and lymphoma.',
  },
  {
    id: 'mesenteric_lymph_nodes',
    name: 'Mesenteric lymph nodes',
    region: 'nodes',
    kind: 'node_abdominal',
    tier: 'secondary',
    description:
      'Hundreds of nodes in the mesentery draining the small intestine and part of the colon. They filter lymph rich in absorbed fats (chyle) and immune complexes, relaying to the cisterna chyli and then the thoracic duct.',
  },
  {
    id: 'inguinal_lymph_nodes',
    name: 'Inguinal lymph nodes',
    region: 'nodes',
    kind: 'node_inguinal',
    tier: 'secondary',
    description:
      'Nodes in the groin, divided into superficial (below the inguinal ligament, along the great saphenous vein) and deep groups. They drain the lower limb, perineum, external genitalia, and gluteal region.',
  },
];

// ── Specific named nodes ──────────────────────────────────────────────────
//
// Curated entries for the most clinically relevant individual nodes inside
// the seven regional groups in nodes.glb. Slugs match the runtime output of
// slugifyName() in LymphaticSystem.tsx. Bilateral nodes get two entries each
// (_l / _r) so per-side selection surfaces a "(left)" / "(right)" label.
//
// Where a node is not curated here, getLymphaticById falls back to the
// kind-level generic description from KIND_GENERICS (see below).

function _bi(
  slug: string,
  name: string,
  kind: LymphaticKind,
  description: string,
): LymphaticData[] {
  return [
    { id: `${slug}_l`, name: `${name} (left)`,  region: 'nodes', kind, tier: 'secondary', description },
    { id: `${slug}_r`, name: `${name} (right)`, region: 'nodes', kind, tier: 'secondary', description },
  ];
}

function _mid(
  slug: string,
  name: string,
  kind: LymphaticKind,
  description: string,
): LymphaticData {
  return { id: slug, name, region: 'nodes', kind, tier: 'secondary', description };
}

const SPECIFIC_NODES: LymphaticData[] = [
  // ── Head & neck — superficial circle around the head ─────────────────
  ..._bi('occipital_nodes', 'Occipital nodes', 'node_head_neck',
    'Small superficial nodes at the back of the skull, near the occipital protuberance. They drain the back of the scalp and relay to the superior deep cervical chain.'),
  ..._bi('mastoid_nodes', 'Mastoid nodes', 'node_head_neck',
    'Behind the auricle over the mastoid process. They drain the posterolateral scalp, posterior auricle, and back of the external acoustic meatus.'),
  ..._bi('superficial_parotid_nodes', 'Superficial parotid nodes', 'node_head_neck',
    'On the surface of the parotid gland in front of the tragus. Drain the lateral forehead, eyelids, root of the nose, anterior auricle, and parotid gland itself.'),
  ..._bi('intraglandular_parotid_nodes', 'Intraglandular parotid nodes', 'node_head_neck',
    'Embedded inside the parotid gland, often spared during superficial parotidectomy. Drain the parotid, eyelids, and lateral aspect of the orbit.'),
  ..._bi('pre_auricular_nodes', 'Pre-auricular nodes', 'node_head_neck',
    'Just in front of the tragus. Commonly enlarged in conjunctivitis (Parinaud syndrome) and viral parotitis.'),
  ..._bi('infra_auricular_nodes', 'Infra-auricular nodes', 'node_head_neck',
    'Below the earlobe, draining the lower auricle and adjacent skin into the upper deep cervical chain.'),
  ..._bi('nasolabial_node', 'Nasolabial node', 'node_head_neck',
    'A small node beside the ala of the nose, draining the lower eyelid, anterior cheek, and upper lip.'),
  ..._bi('bucinator_node', 'Buccinator node', 'node_head_neck',
    'On the buccinator muscle of the cheek, draining the cheek mucosa and adjacent gingiva to the submandibular chain.'),
  ..._bi('mandibular_node', 'Mandibular node', 'node_head_neck',
    'Adjacent to the facial vessels as they cross the mandible, draining the lower face and lips to the submandibular nodes.'),

  // ── Submandibular / submental floor of mouth ─────────────────────────
  ..._bi('submandibular_nodes', 'Submandibular nodes', 'node_head_neck',
    'Beneath the body of the mandible, around the submandibular gland. Drain the lips, gums, teeth, anterior tongue, floor of the mouth, and most of the face — frequently enlarged in dental infections.'),
  ..._bi('submental_nodes', 'Submental nodes', 'node_head_neck',
    'Beneath the chin between the anterior bellies of the digastric. Drain the central lower lip, chin, tip of the tongue, and floor of the mouth.'),

  // ── Cervical chains ──────────────────────────────────────────────────
  ..._bi('superficial_lateral_cervical_nodes', 'Superficial lateral cervical nodes', 'node_head_neck',
    'Along the external jugular vein on the sternocleidomastoid. Drain the lower parotid, infra-auricular region, and parts of the auricle, relaying to the deep cervical chain.'),
  _mid('superficial_anterior_cervical_nodes', 'Superficial anterior cervical nodes', 'node_head_neck',
    'Along the anterior jugular veins in the midline of the neck. Drain the superficial structures of the anterior neck and relay to the deep cervical chain.'),
  ..._bi('lateral_superior_jugular_node', 'Lateral superior jugular node', 'node_head_neck',
    'High in the deep cervical chain along the internal jugular vein near the carotid bifurcation. Receives lymph from the posterior tongue and palatine tonsil.'),
  ..._bi('jugulodigastric_node', 'Jugulodigastric (tonsillar) node', 'node_head_neck',
    'Where the posterior belly of digastric crosses the internal jugular vein. The classic "tonsillar node" — enlarged in tonsillitis and tongue cancers.'),
  ..._bi('anterior_inferior_jugular_nodes', 'Anterior inferior jugular nodes', 'node_head_neck',
    'Lower deep cervical chain along the internal jugular vein. Receive lymph from the larynx, thyroid, trachea, and oesophagus.'),
  ..._bi('inferior_deep_lateral_cervical_nodes', 'Inferior deep lateral cervical nodes', 'node_head_neck',
    'The final relay of the cervical chain before the jugular trunk forms. Includes the supraclavicular node (Virchow\'s node on the left) — classic site of metastasis from gastric, pancreatic, and pelvic malignancies.'),
  ..._bi('retropharyngeal_nodes', 'Retropharyngeal nodes', 'node_head_neck',
    'Behind the pharynx on the prevertebral fascia. Drain the posterior nasal cavity, nasopharynx, paranasal sinuses, and middle ear — clinically relevant in nasopharyngeal cancer staging.'),
  ..._bi('paratracheal_cervical_nodes', 'Paratracheal cervical nodes', 'node_head_neck',
    'Beside the cervical trachea, draining the larynx, trachea, thyroid, and oesophagus to the deep cervical chain.'),
  ..._bi('pretracheal_nodes', 'Pretracheal nodes', 'node_head_neck',
    'In front of the cervical trachea. Drain the thyroid isthmus and anterior infraglottic larynx, communicating with the brachiocephalic and mediastinal chains.'),
  ..._bi('thyroid_nodes', 'Thyroid nodes', 'node_head_neck',
    'Small nodes on the thyroid capsule itself. Drain the thyroid parenchyma to the deep cervical and paratracheal chains.'),
  ..._bi('supraclavicular_nodes', 'Supraclavicular nodes', 'node_head_neck',
    'In the supraclavicular fossa, the terminal nodes of the cervical chain. The left supraclavicular node (Virchow\'s node, Troisier\'s sign) is a sentinel for thoraco-abdominal malignancy.'),

  // ── Axillary nodes — five clinically distinct levels ────────────────
  ..._bi('apical_axillary_nodes', 'Apical (Level III) axillary nodes', 'node_axillary',
    'The highest axillary group, at the apex of the axilla beneath the clavicle. Receives lymph from all the lower axillary levels and drains via the subclavian trunk; the topmost surgical level in breast cancer dissection.'),
  ..._bi('central_axillary_nodes', 'Central (Level II) axillary nodes', 'node_axillary',
    'Embedded in axillary fat between pectoralis minor and the lateral chest wall. Receive lymph from the three lower axillary groups (pectoral, subscapular, humeral) and relay to the apical group.'),
  ..._bi('lateral_axillary_nodes', 'Lateral (humeral) axillary nodes', 'node_axillary',
    'Along the axillary vein on the lateral wall of the axilla. The main lymphatic drainage of the upper limb.'),
  ..._bi('posterior_axillary_nodes', 'Posterior (subscapular) axillary nodes', 'node_axillary',
    'Along the subscapular vessels on the posterior wall of the axilla. Drain the back of the trunk down to the iliac crest and the posterior shoulder.'),
  ..._bi('anterior_axillary_nodes', 'Anterior (pectoral) axillary nodes', 'node_axillary',
    'Along the lateral thoracic vessels at the inferior border of pectoralis minor. The principal first-station drainage of the breast and anterolateral chest wall.'),
  ..._bi('interpectoral_nodes', 'Interpectoral (Rotter\'s) nodes', 'node_axillary',
    'Between pectoralis major and minor along the thoracoacromial vessels. Drain the breast directly to the apical group, bypassing the lower axillary levels — clinically important in breast cancer.'),
  ..._bi('infraclavicular_nodes', 'Infraclavicular nodes', 'node_axillary',
    'In the deltopectoral groove below the clavicle. Drain the superficial lymphatics of the upper limb and breast to the apical group.'),
  ..._bi('brachial_nodes', 'Brachial nodes', 'node_axillary',
    'Along the brachial vessels in the upper arm. Drain the deep tissues of the upper limb to the lateral axillary group.'),
  ..._bi('cubital_nodes', 'Cubital nodes', 'node_axillary',
    'A few small nodes around the elbow, draining the medial forearm and hand to the lateral axillary group.'),
  ..._bi('supratrochlear_nodes', 'Supratrochlear (epitrochlear) nodes', 'node_axillary',
    'Above the medial epicondyle along the basilic vein. Drain the ulnar side of the forearm and hand — historically tested for in syphilis screening.'),

  // ── Mediastinal / thoracic nodes ─────────────────────────────────────
  _mid('superior_tracheobronchial_nodes', 'Superior tracheobronchial nodes', 'node_mediastinal',
    'Above the carina, on either side of the trachea at its bifurcation. Drain the upper lobes of the lungs and trachea.'),
  _mid('inferior_tracheobronchial_nodes', 'Inferior tracheobronchial (subcarinal) nodes', 'node_mediastinal',
    'Below the carina between the two main bronchi. A critical staging site in lung cancer and a classic location for tuberculous lymphadenopathy.'),
  _mid('intrapulmonary_nodes', 'Intrapulmonary nodes', 'node_mediastinal',
    'At the bifurcation of segmental bronchi within the lung parenchyma. The first relay for lymph leaving the alveolar bed.'),
  _mid('paratracheal_thoracic_nodes', 'Paratracheal thoracic nodes', 'node_mediastinal',
    'Beside the thoracic trachea. Receive lymph from the trachea, oesophagus, and the tracheobronchial chain, relaying to the brachiocephalic and bronchomediastinal trunks.'),
  _mid('prevertebral_nodes', 'Prevertebral nodes', 'node_mediastinal',
    'In the posterior mediastinum anterior to the vertebral bodies. Drain the posterior thoracic wall, oesophagus, and intercostal spaces.'),
  ..._bi('parasternal_nodes', 'Parasternal (internal thoracic) nodes', 'node_mediastinal',
    'Along the internal thoracic vessels behind the costal cartilages. Drain the medial breast, anterior chest wall, and superior surface of the liver — clinically important in medial breast cancers.'),
  ..._bi('intercostal_nodes', 'Intercostal nodes', 'node_mediastinal',
    'In the posterior intercostal spaces near the heads of the ribs. Drain the posterolateral chest wall and parietal pleura.'),
  _mid('brachiocephalic_nodes', 'Brachiocephalic nodes', 'node_mediastinal',
    'In front of the brachiocephalic veins behind the manubrium. Receive lymph from the thymus, thyroid, pericardium, and tracheobronchial chain.'),
  _mid('juxta_oesophageal_nodes', 'Juxta-oesophageal nodes', 'node_mediastinal',
    'Adjacent to the thoracic oesophagus. The principal drainage of the middle and lower oesophagus, with rich communication to the celiac group.'),
  _mid('superior_diaphragmatic_nodes', 'Superior diaphragmatic nodes', 'node_mediastinal',
    'On the thoracic surface of the diaphragm. Drain the diaphragmatic pleura, pericardium, and superior surface of the liver to the parasternal chain.'),
  ..._bi('lateral_pericardial_nodes', 'Lateral pericardial nodes', 'node_mediastinal',
    'Beside the pericardium. Drain the pericardium and adjacent mediastinal pleura.'),
  _mid('prepericardial_nodes', 'Prepericardial nodes', 'node_mediastinal',
    'In front of the pericardium between it and the sternum. Drain the anterior pericardium and adjacent diaphragm.'),
  _mid('node_of_arch_of_azygos_vein', 'Node of the arch of the azygos vein', 'node_mediastinal',
    'At the arch of the azygos vein as it joins the superior vena cava. Drains the upper lobe of the right lung and is a frequent first relay in right-sided lung cancer.'),
  _mid('node_of_ligamentum_arteriosum', 'Node of the ligamentum arteriosum', 'node_mediastinal',
    'Below the aortic arch beside the ligamentum arteriosum. The recurrent laryngeal nerve loops around here — enlargement classically causes left vocal cord paralysis in lung cancer.'),

  // ── Abdominal nodes ──────────────────────────────────────────────────
  _mid('coeliac_nodes', 'Coeliac nodes', 'node_abdominal',
    'Around the coeliac trunk at L1. The central pre-aortic group, receiving lymph from the foregut viscera (stomach, duodenum, liver, gallbladder, spleen, pancreas) and relaying to the cisterna chyli via the intestinal trunk.'),
  _mid('lateral_aortic_nodes', 'Lateral aortic (para-aortic) nodes', 'node_abdominal',
    'Beside the abdominal aorta. Drain the kidneys, adrenals, gonads, and posterior abdominal wall, and receive efferents from the iliac chains — feeding the lumbar trunks.'),
  _mid('pre_aortic_nodes', 'Pre-aortic nodes', 'node_abdominal',
    'In front of the aorta, comprising the coeliac, superior mesenteric, and inferior mesenteric groups. The principal drainage of the gastrointestinal viscera.'),
  _mid('retro_aortic_nodes', 'Retro-aortic nodes', 'node_abdominal',
    'Behind the abdominal aorta. Communicate with the lateral aortic group and contribute to the lumbar trunks.'),
  _mid('precaval_nodes', 'Precaval nodes', 'node_abdominal',
    'In front of the inferior vena cava. Receive lymph from the right kidney, right adrenal, and right gonad, draining via the right lumbar trunk.'),
  _mid('retrocaval_nodes', 'Retrocaval nodes', 'node_abdominal',
    'Behind the inferior vena cava. Communicate with the lateral caval and aortic chains.'),
  _mid('lateral_caval_nodes', 'Lateral caval nodes', 'node_abdominal',
    'Beside the inferior vena cava. The principal right-sided para-aortic chain feeding the right lumbar trunk.'),
  _mid('juxta_intestinal_mesenteric_nodes', 'Juxta-intestinal mesenteric nodes', 'node_abdominal',
    'Within the mesentery close to the small intestine. The first relay for lymph and chyle from the jejunum and ileum.'),
  _mid('central_superior_mesenteric_nodes', 'Central superior mesenteric nodes', 'node_abdominal',
    'Around the trunk of the superior mesenteric artery. Receive efferents from the small-intestine and right-colon chains and drain via the intestinal trunk.'),
  _mid('paracolic_superior_mesenteric_nodes', 'Paracolic superior mesenteric nodes', 'node_abdominal',
    'Along the marginal artery of the colon. The first relay for lymph leaving the colonic wall, feeding the mesenteric chain.'),
  _mid('ileocolic_nodes', 'Ileocolic nodes', 'node_abdominal',
    'Along the ileocolic artery. Drain the terminal ileum, caecum, and ascending colon — a critical group in right-hemicolectomy oncological dissection.'),
  _mid('appendicular_nodes', 'Appendicular nodes', 'node_abdominal',
    'In the meso-appendix along the appendicular artery. The first drainage of the vermiform appendix.'),
  _mid('precaecal_nodes', 'Precaecal nodes', 'node_abdominal',
    'In front of the caecum. Drain the caecum and ileocaecal region to the ileocolic chain.'),
  _mid('retrocaecal_nodes', 'Retrocaecal nodes', 'node_abdominal',
    'Behind the caecum. Drain the caecum and posterior wall of the ileocaecal region.'),
  _mid('right_colic_nodes', 'Right colic nodes', 'node_abdominal',
    'Along the right colic artery. Drain the ascending colon and hepatic flexure.'),
  _mid('middle_colic_nodes', 'Middle colic nodes', 'node_abdominal',
    'Along the middle colic artery in the transverse mesocolon. Drain the transverse colon.'),
  _mid('left_colic_nodes', 'Left colic nodes', 'node_abdominal',
    'Along the left colic artery. Drain the descending colon and splenic flexure to the inferior mesenteric chain.'),
  _mid('sigmoid_nodes', 'Sigmoid nodes', 'node_abdominal',
    'In the mesentery of the sigmoid colon along the sigmoid arteries. Drain the sigmoid colon to the inferior mesenteric chain.'),
  _mid('right_gastric_nodes', 'Right gastric nodes', 'node_abdominal',
    'Along the lesser curvature of the stomach beside the right gastric artery. Drain the pylorus and adjacent stomach to the coeliac chain.'),
  _mid('right_gastro_omental_nodes', 'Right gastro-omental nodes', 'node_abdominal',
    'Along the greater curvature of the stomach beside the right gastro-omental artery. Drain the lower stomach and greater omentum to the pyloric and coeliac chains.'),
  _mid('suprapyloric_node', 'Suprapyloric node', 'node_abdominal',
    'A single node above the pylorus along the right gastric artery. Drains the pyloric antrum.'),
  _mid('subpyloric_nodes', 'Subpyloric nodes', 'node_abdominal',
    'Below the pylorus on the head of the pancreas. Drain the pylorus and proximal duodenum.'),
  _mid('retropyloric_nodes', 'Retropyloric nodes', 'node_abdominal',
    'Behind the pylorus. Communicate freely with the pancreaticoduodenal and coeliac chains.'),
  _mid('splenic_nodes', 'Splenic nodes', 'node_abdominal',
    'Along the splenic artery in the splenorenal ligament. Drain the spleen, body and tail of the pancreas, and fundus of the stomach to the coeliac chain.'),
  _mid('superior_pancreatic_nodes', 'Superior pancreatic nodes', 'node_abdominal',
    'Along the upper border of the pancreas beside the splenic artery. Drain the body and tail of the pancreas to the coeliac chain.'),
  _mid('inferior_pancreatic_nodes', 'Inferior pancreatic nodes', 'node_abdominal',
    'Along the lower border of the pancreas. Drain the inferior pancreas and adjacent retroperitoneum.'),
  _mid('superior_pancreaticoduodenal_nodes', 'Superior pancreaticoduodenal nodes', 'node_abdominal',
    'In the groove between the pancreas head and the duodenum, beside the superior pancreaticoduodenal artery. Drain the head of the pancreas and proximal duodenum — important in Whipple oncological dissection.'),
  _mid('cystic_node', 'Cystic node (of Lund)', 'node_abdominal',
    'A small node beside the cystic duct in Calot\'s triangle. Drains the gallbladder; classic surgical landmark in cholecystectomy.'),
  _mid('inferior_diaphragmatic_nodes', 'Inferior diaphragmatic nodes', 'node_abdominal',
    'Beneath the diaphragm on its abdominal surface. Drain the superior surface of the liver to the coeliac and parasternal chains.'),
  ..._bi('inferior_epigastric_nodes', 'Inferior epigastric nodes', 'node_abdominal',
    'Along the inferior epigastric vessels behind the rectus abdominis. Drain the lower anterior abdominal wall to the external iliac chain.'),
  _mid('intermediate_lumbar_nodes', 'Intermediate lumbar nodes', 'node_abdominal',
    'Between the lateral aortic and retro-aortic groups along the lumbar spine. Final relay before the lumbar trunks form.'),

  // ── Pelvic nodes ─────────────────────────────────────────────────────
  _mid('medial_common_iliac_nodes', 'Medial common iliac nodes', 'node_abdominal',
    'Along the medial side of the common iliac vessels. Receive efferents from the internal and external iliac chains, relaying to the lateral aortic chain.'),
  _mid('lateral_common_iliac_nodes', 'Lateral common iliac nodes', 'node_abdominal',
    'Along the lateral side of the common iliac vessels. The principal collector for the pelvic chains, draining to the lumbar trunks.'),
  _mid('intermediate_common_iliac_nodes', 'Intermediate common iliac nodes', 'node_abdominal',
    'Between the medial and lateral common iliac groups in the bifurcation triangle. Relay station between internal iliac and lumbar chains.'),
  ..._bi('medial_external_iliac_nodes', 'Medial external iliac nodes', 'node_abdominal',
    'Medial to the external iliac vessels along the pelvic brim. Drain the deep inguinal nodes, lower anterior abdominal wall, and adductor compartment.'),
  ..._bi('intermediate_external_iliac_nodes', 'Intermediate external iliac nodes', 'node_abdominal',
    'Between the medial and lateral external iliac groups. The principal collector of lymph ascending from the deep inguinal chain.'),
  ..._bi('lateral_lacunar_node', 'Lateral lacunar node', 'node_abdominal',
    'Lateral to the femoral vessels in the lacuna vasorum beneath the inguinal ligament. The transition point between deep inguinal and external iliac chains.'),
  ..._bi('medial_lacunar_node', 'Medial lacunar (Cloquet\'s) node', 'node_abdominal',
    'The most superior of the deep inguinal nodes, in the femoral canal medial to the femoral vein. Classic surgical landmark and a sentinel for lower-limb and genital malignancies.'),
  ..._bi('intermediate_lacunar_node', 'Intermediate lacunar node', 'node_abdominal',
    'Between the medial and lateral lacunar nodes. Part of the deep inguinal chain just under the inguinal ligament.'),
  ..._bi('obturator_nodes', 'Obturator nodes', 'node_abdominal',
    'In the obturator fossa along the obturator vessels. Drain the bladder, prostate or cervix, and medial thigh — critical staging group in pelvic malignancy.'),
  _mid('subaortic_nodes', 'Subaortic nodes', 'node_abdominal',
    'In the bifurcation of the aorta into common iliacs at L4. The interface between the lumbar and common iliac chains.'),
  _mid('median_sacral_nodes', 'Median sacral nodes', 'node_abdominal',
    'In the hollow of the sacrum along the median sacral artery. Drain the posterior pelvis and rectum.'),
  ..._bi('lateral_sacral_nodes', 'Lateral sacral nodes', 'node_abdominal',
    'Beside the sacral foramina along the lateral sacral vessels. Drain the lateral pelvic wall and pelvic floor.'),
  ..._bi('lateral_vesical_nodes', 'Lateral vesical nodes', 'node_abdominal',
    'Beside the urinary bladder on its lateral wall. Drain the bladder, prostate or trigone, and pelvic floor.'),
  _mid('prevesical_nodes', 'Prevesical nodes', 'node_abdominal',
    'In the retropubic space in front of the bladder. Drain the anterior bladder wall and umbilical region.'),
  _mid('postvesical_nodes', 'Postvesical nodes', 'node_abdominal',
    'Behind the bladder in the recto-vesical (or vesico-uterine) pouch. Drain the trigone, seminal vesicles or upper vagina.'),
  _mid('pararectal_nodes', 'Pararectal nodes', 'node_abdominal',
    'Alongside the rectum in the perirectal fat. The first relay for rectal lymph, draining to the internal iliac and inferior mesenteric chains.'),
  ..._bi('superior_gluteal_nodes', 'Superior gluteal nodes', 'node_abdominal',
    'Around the superior gluteal vessels at the greater sciatic foramen. Drain the buttock and pelvic floor to the internal iliac chain.'),
  ..._bi('inferior_gluteal_nodes', 'Inferior gluteal nodes', 'node_abdominal',
    'Around the inferior gluteal vessels at the greater sciatic foramen. Drain the lower buttock and posterior thigh.'),

  // ── Lower limb & inguinal ────────────────────────────────────────────
  ..._bi('inferior_superficial_inguinal_nodes', 'Inferior superficial inguinal nodes', 'node_inguinal',
    'Below the inguinal ligament along the great saphenous vein. Drain the superficial lymphatics of the lower limb (except the lateral foot, which goes to popliteal) — first sentinel in lower-limb melanoma.'),
  ..._bi('superolateral_superficial_inguinal_nodes', 'Superolateral superficial inguinal nodes', 'node_inguinal',
    'Lateral group below the inguinal ligament. Drain the lateral lower trunk wall, buttock, and lateral lower limb.'),
  ..._bi('superomedial_superficial_inguinal_nodes', 'Superomedial superficial inguinal nodes', 'node_inguinal',
    'Medial group below the inguinal ligament. Drain the perineum, external genitalia, anal canal below the dentate line, and lower vagina — clinically critical in vulvar and penile cancer.'),
  ..._bi('proximal_deep_inguinal_node', 'Proximal deep inguinal node', 'node_inguinal',
    'The deepest and highest of the deep inguinal chain, medial to the femoral vein at the femoral canal. The sentinel "node of Cloquet" — gateway to the external iliac chain.'),
  ..._bi('intermediate_deep_inguinal_node', 'Intermediate deep inguinal node', 'node_inguinal',
    'In the femoral canal beneath the cribriform fascia along the femoral vein. Drains efferents from the superficial inguinal chain and from the popliteal nodes.'),
  ..._bi('deep_popliteal_nodes', 'Deep popliteal nodes', 'node_inguinal',
    'Around the popliteal vessels in the popliteal fossa. The first relay for the deep lymphatics of the leg and the lateral side of the foot, relaying upward to the deep inguinal chain.'),
  ..._bi('superficial_popliteal_nodes', 'Superficial popliteal nodes', 'node_inguinal',
    'A small node along the short saphenous vein at the popliteal fossa. Drains the lateral side of the foot and posterolateral leg.'),
  ..._bi('anterior_tibial_node', 'Anterior tibial node', 'node_inguinal',
    'A solitary node beside the anterior tibial vessels at the upper interosseous membrane. Drains the anterior compartment of the leg to the popliteal chain.'),
  ..._bi('posterior_tibial_node', 'Posterior tibial node', 'node_inguinal',
    'Beside the posterior tibial vessels in the posterior compartment of the leg. Drains the deep posterior compartment to the popliteal chain.'),
  ..._bi('fibular_node', 'Fibular (peroneal) node', 'node_inguinal',
    'Beside the fibular vessels in the lateral compartment of the leg. Drains the lateral side of the leg to the popliteal chain.'),
];

// ── Lymphatic vessels ──────────────────────────────────────────────────────

const VESSELS: LymphaticData[] = [
  {
    id: 'cisterna_chyli',
    name: 'Cisterna chyli',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'A sac-like lymphatic reservoir at the L1–L2 level, lying to the right of the aorta. It receives lymph from the intestinal trunk (fat-rich chyle from the gut) and the two lumbar trunks (from lower limbs and pelvis), and gives rise to the thoracic duct.',
  },
  {
    id: 'thoracic_duct',
    name: 'Thoracic duct',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'The largest lymphatic vessel in the body (~38–45 cm). It originates at the cisterna chyli (L1–L2), ascends through the aortic hiatus of the diaphragm, runs in the posterior mediastinum, crosses to the left at T4–T5, and drains into the left venous angle (junction of the left internal jugular and subclavian veins). It carries lymph from the entire body below the diaphragm plus the left half above.',
  },
  {
    id: 'right_lymphatic_duct',
    name: 'Right lymphatic duct',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'A short (~1 cm) vessel formed by the convergence of the right jugular, subclavian, and bronchomediastinal trunks. It drains lymph from the right upper quadrant of the body (right arm, right side of head and thorax) into the right venous angle.',
  },
  {
    id: 'left_jugular_trunk',
    name: 'Left jugular trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains the deep cervical lymph nodes on the left side of the neck, emptying into the thoracic duct near its terminus at the left venous angle.',
  },
  {
    id: 'right_jugular_trunk',
    name: 'Right jugular trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains the deep cervical lymph nodes on the right side of the neck, converging with the right subclavian and bronchomediastinal trunks to form the right lymphatic duct.',
  },
  {
    id: 'left_subclavian_trunk',
    name: 'Left subclavian trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains lymph from the left axillary nodes (including the breast and left arm) into the thoracic duct at the left venous angle.',
  },
  {
    id: 'right_subclavian_trunk',
    name: 'Right subclavian trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains lymph from the right axillary nodes (right arm and right breast) into the right lymphatic duct.',
  },
  {
    id: 'left_bronchomediastinal_trunk',
    name: 'Left bronchomediastinal trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains the left lung, left heart, and left mediastinal nodes. It empties into the thoracic duct near the left venous angle.',
  },
  {
    id: 'right_bronchomediastinal_trunk',
    name: 'Right bronchomediastinal trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains the right lung, right heart, and right mediastinal nodes. It converges with the right jugular and subclavian trunks to form the right lymphatic duct.',
  },
  {
    id: 'intestinal_trunk',
    name: 'Intestinal trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains chyle-rich lymph from the mesenteric (intestinal) nodes into the cisterna chyli. After a fat-containing meal, this vessel carries a milky emulsion of dietary lipids and fat-soluble vitamins.',
  },
  {
    id: 'left_lumbar_trunk',
    name: 'Left lumbar trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains the left lower limb, left iliac nodes, left kidney, and left adrenal gland. It runs upward to enter the cisterna chyli from the left.',
  },
  {
    id: 'right_lumbar_trunk',
    name: 'Right lumbar trunk',
    region: 'vessels',
    kind: 'duct',
    tier: 'vessel',
    description:
      'Drains the right lower limb, right iliac nodes, right kidney, and right adrenal gland. It runs upward to enter the cisterna chyli from the right.',
  },
];

// ── Combined export ────────────────────────────────────────────────────────

export const ALL_LYMPHATIC: LymphaticData[] = [
  ...PRIMARY_ORGANS,
  ...SECONDARY_ORGANS,
  ...LYMPH_NODES,
  ...SPECIFIC_NODES,
  ...VESSELS,
];

export const PRIMARY_LYMPHATIC   = PRIMARY_ORGANS;
export const SECONDARY_LYMPHATIC = [...SECONDARY_ORGANS, ...LYMPH_NODES, ...SPECIFIC_NODES];
export const VESSEL_LYMPHATIC    = VESSELS;

// ── Runtime lookup ───────────────────────────────────────────────────────

const _map = new Map<string, LymphaticData>(
  ALL_LYMPHATIC.map((entry) => [entry.id, entry]),
);

/**
 * Generic kind-level descriptions, used as the fallback when a clicked mesh
 * slug isn't curated in ALL_LYMPHATIC. Every node-cluster GLB leaf hits one
 * of these — the regional groups in Z-Anatomy's source use specific node
 * names (e.g. occipital_nodes_l, brachial_nodes_r) that aren't in the
 * curated catalog. The fallback preserves the educational thread by
 * surfacing the region-level summary, with the mesh's own pretty name.
 */
const KIND_GENERICS: Record<LymphaticKind, { region: LymphaticRegion; tier: LymphaticTier; description: string }> = {
  thymus: {
    region: 'organs',
    tier: 'primary',
    description:
      'Thymus tissue — bi-lobed gland in the superior mediastinum behind the sternum, the primary site of T-lymphocyte maturation. The gland involutes after puberty.',
  },
  spleen: {
    region: 'organs',
    tier: 'secondary',
    description:
      'Spleen — the largest lymphoid organ, in the left upper quadrant beneath the diaphragm. Filters blood, destroys aged red blood cells, and mounts immune responses to blood-borne antigens.',
  },
  tonsil: {
    region: 'organs',
    tier: 'secondary',
    description:
      'Tonsillar tissue — part of Waldeyer\'s ring of mucosal lymphoid tissue surrounding the entrance to the upper aerodigestive tract. Samples antigens entering through the mouth, nose, and throat.',
  },
  node_head_neck: {
    region: 'nodes',
    tier: 'secondary',
    description:
      'A node belonging to the head-and-neck lymphatic chain. These nodes drain the scalp, face, oral cavity, pharynx, larynx, thyroid, and cervical viscera, ultimately relaying to the deep cervical chain along the internal jugular vein. Enlargement is often the first sign of upper-respiratory infection or head-and-neck malignancy.',
  },
  node_axillary: {
    region: 'nodes',
    tier: 'secondary',
    description:
      'A node belonging to the axillary group, organised into pectoral, subscapular, humeral, central, and apical levels. Drains the entire upper limb, lateral thoracic wall, and most of the breast — making this group a critical staging site in breast cancer.',
  },
  node_mediastinal: {
    region: 'nodes',
    tier: 'secondary',
    description:
      'A node within the mediastinum (paratracheal, tracheobronchial, intrapulmonary, parasternal, intercostal, prevertebral, or pericardial). Drains the lungs, oesophagus, heart, and thoracic wall, and is a key staging site for lung cancer and lymphoma.',
  },
  node_abdominal: {
    region: 'nodes',
    tier: 'secondary',
    description:
      'A node of the abdomen or pelvis (pre-aortic, lateral aortic, retro-aortic, mesenteric, coeliac, splenic, pancreatic, gastric, colic, common iliac, internal iliac, external iliac, sacral, vesical, or rectal). Drains the gut, liver, spleen, kidneys, adrenals, and pelvic viscera, relaying to the cisterna chyli and thoracic duct.',
  },
  node_inguinal: {
    region: 'nodes',
    tier: 'secondary',
    description:
      'A node of the inguinal region or lower limb (superficial inguinal, deep inguinal, popliteal, fibular, or tibial). Drains the lower limb, perineum, external genitalia, and gluteal region, relaying to external iliac nodes and on to the lumbar trunks.',
  },
  duct: {
    region: 'vessels',
    tier: 'vessel',
    description:
      'A lymphatic vessel — a duct or trunk conveying lymph from regional node beds toward one of the two terminal venous angles (left or right venous angle, where the internal jugular and subclavian veins meet).',
  },
};

/**
 * Map a slug to its likely kind by pattern-matching keywords. Used by the
 * fallback path of getLymphaticById when the slug is not in the curated map.
 * Patterns are checked top-down — first match wins, so more-specific
 * patterns must come before more-general ones.
 */
function classifyKindFromSlug(slug: string): LymphaticKind {
  // Vessels (most distinctive — always have "duct"/"trunk"/"cisterna" tokens).
  if (/(^|_)cisterna(_|$)|thoracic_duct|right_lymphatic_duct|(jugular|subclavian|bronchomediastinal|intestinal|lumbar)_trunk/.test(slug)) return 'duct';
  // Organs.
  if (/(^|_)spleen(_|$)|splenic(_|$)/.test(slug) && !/_node/.test(slug)) return 'spleen';
  if (/thymus|lobe_of_thymus/.test(slug)) return 'thymus';
  if (/tonsil/.test(slug)) return 'tonsil';
  // Inguinal / lower-limb nodes (specific keywords first).
  if (/inguinal|popliteal|(^|_)fibular_node|(^|_)tibial_node/.test(slug)) return 'node_inguinal';
  // Axillary / upper-limb nodes.
  if (/axillary|(^|_)brachial_node|(^|_)cubital|interpectoral|infraclavicular|supratrochlear/.test(slug)) return 'node_axillary';
  // Mediastinal / thoracic nodes. Note: only "superior_diaphragmatic" lives
  // here — Z-Anatomy classifies "inferior_diaphragmatic" under abdominal
  // nodes (sub-diaphragmatic, draining the upper liver surface).
  if (/mediastinal|tracheobronchial|intrapulmonary|prevertebral|parasternal|intercostal|azygos|ligamentum_arteriosum|pericardial|superior_diaphragmatic|(juxta_)?oesophageal|brachiocephalic|paratracheal_thoracic/.test(slug)) return 'node_mediastinal';
  // Head-and-neck nodes. Pretracheal nodes (anterior to trachea, drain
  // thyroid) belong here, matching Z-Anatomy's source grouping; only
  // paratracheal_thoracic crosses into mediastinal.
  if (/(^|_)cervical|jugular(?!_trunk)|supraclavicular|retropharyngeal|thyroid_node|paratracheal_cervical|pretracheal|jugulodigastric|occipital|mastoid|parotid|submandibular|submental|bucinator|(^|_)mandibular_node|infra_auricular|pre_auricular|nasolabial/.test(slug)) return 'node_head_neck';
  // Abdominal / pelvic nodes — broad fallback. Includes inferior_diaphragmatic
  // (sub-diaphragmatic, drains liver superior surface).
  if (/iliac|lacunar|obturator|sacral|vesical|rectal|gluteal|epigastric|coeliac|celiac|mesenteric|pancreatic|gastric|omental|splenic|colic|appendicular|ileocolic|sigmoid|aortic|caval|pyloric|cystic|caec|lumbar_node|inferior_diaphragmatic|prepericardial|postvesical|prevesical|paracolic/.test(slug)) return 'node_abdominal';
  // Last-resort: an uncategorised "_nodes" slug — assume abdominal-bucket
  // (largest single group, gives the user a still-relevant blurb).
  return 'node_abdominal';
}

/**
 * Strict exact-match lookup. Returns undefined when no curated entry exists.
 * Use this in callers that need to distinguish curated entries from synthesized
 * fallbacks (e.g. an info panel that wants to render a "deep-dive" badge only
 * for curated entries).
 */
export function getLymphaticByIdStrict(id: string): LymphaticData | undefined {
  return _map.get(id);
}

/**
 * Lookup with a kind-level fallback. If the slug is curated, returns the
 * curated entry; otherwise synthesizes a LymphaticData with the slug's
 * derived kind, a prettified display name, and the kind-level generic
 * description. Always returns a value for any slug a clickable mesh might
 * carry, so info panels never have to handle undefined.
 */
export function getLymphaticById(id: string): LymphaticData | undefined {
  const exact = _map.get(id);
  if (exact) return exact;
  if (!id) return undefined;
  const kind = classifyKindFromSlug(id);
  const generic = KIND_GENERICS[kind];
  return {
    id,
    name: prettifyLymphaticName(id),
    region: generic.region,
    kind,
    tier: generic.tier,
    description: generic.description,
  };
}

/**
 * Prettify a raw mesh name OR a slug into a display label. Handles both the
 * Z-Anatomy raw form (e.g. "Palatine tonsil.l") and our slug form (e.g.
 * "palatine_tonsil_l" or "occipital_nodes_r"). Trailing `_l` / `_r` slug
 * suffixes are converted to "(L)" / "(R)".
 */
export function prettifyLymphaticName(raw: string): string {
  return raw
    // Raw-mesh-name side suffix: ".r"/".l" → " (R)"/" (L)"
    .replace(/\.(r|l)\s*$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    // Slug side suffix: "_r"/"_l" at end → " (R)"/" (L)"
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** Return the educational tier label for display in the UI. */
export function tierLabel(tier: LymphaticTier): string {
  switch (tier) {
    case 'primary':   return 'Primary Lymphoid Organ';
    case 'secondary': return 'Secondary Lymphoid Organ';
    case 'vessel':    return 'Lymphatic Vessel';
  }
}
