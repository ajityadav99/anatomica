import { classifyArticularKind, classifyArticularRegion, ALL_ARTICULAR, type ArticularKind } from '@/data/articularMetadata';
import { ALL_BONES } from '@/data/boneMetadata';
import { ALL_DIGESTIVE, DIGESTIVE_ALIASES } from '@/data/digestiveMetadata';
import { ALL_ENDOCRINE } from '@/data/endocrineMetadata';
import { ALL_FASCIA, FASCIA_LAYER } from '@/data/fasciaMetadata';
import { ALL_INTEGUMENTARY, SKIN_SAMPLE_PROFILES, type SkinSampleSite } from '@/data/integumentaryMetadata';
import { ALL_LYMPHATIC } from '@/data/lymphaticMetadata';
import modelParts from '@/data/modelParts.json';
import { NEET_MUSCLES, getMeshIdsForCatalogId, getNeetMuscleByMeshId } from '@/data/muscleNeetCatalog';
import { ALL_NEPHRON } from '@/data/nephronMetadata';
import { ALL_NERVOUS, type NervousRegion } from '@/data/nervousMetadata';
import { ALL_NEURON } from '@/data/neuronMetadata';
import { ALL_REPRODUCTIVE } from '@/data/reproductiveMetadata';
import { ALL_RESPIRATORY } from '@/data/respiratoryMetadata';
import { ALL_URINARY } from '@/data/urinaryMetadata';
import { ALL_VESSELS } from '@/data/vesselMetadata';
import type { Gender, NervousSubregion } from '@/store/useAnatomyStore';
import { nervousKind, nervousSubregion } from './nervousKinds';
import { partId, partTitle } from './partNames';

/**
 * ANATOMICA — everything in the body that has a name
 *
 * The search looks through `allStructures`: each part in the 3D models, each
 * written entry, and whole organs and regions made of many parts.
 *
 * `partsOf` says which 3D parts an id stands for. Written entries often cover
 * more than one part (the cerebellum is drawn as 31), or leave out the side.
 */

/** A body system, or one of the magnified samples that has details of its own. */
export type SystemId =
  | 'skeletal' | 'muscular' | 'cardiovascular' | 'respiratory' | 'digestive'
  | 'nervous' | 'neuron' | 'lymphatic' | 'urinary' | 'nephron' | 'reproductive'
  | 'endocrine' | 'integumentary' | 'articular' | 'fascia';

export interface Structure {
  system: SystemId;
  /** What gets selected. Null for a whole organ or region without details of its own. */
  id: string | null;
  title: string;
  /** Where it belongs, such as "Nervous · Brain". */
  where: string;
  /** Other names for it. */
  also: string[];
  /** The description it has in the app, if somebody wrote one. */
  entry: Entry | null;
  /** The 3D parts it is made of. Empty if the models don't have it. */
  parts: string[];
}

/** One part in the 3D models, and what has to be switched on to see it. */
export interface Part {
  /** Null for a part that is only one of many, such as a single dendrite. */
  title: string | null;
  /** The sidebar switch that shows it. Null if it has none. */
  region: string | null;
  /** Nerves have a second row of switches. */
  subregion?: NervousSubregion | null;
  /** Joints can also be filtered by kind. */
  kind?: ArticularKind;
  /** Only drawn for this sex. */
  gender?: Gender;
  /** Only drawn in these skin samples. */
  skin?: SkinSampleSite[];
  /** Its group in the model. */
  group?: string;
}

const SYSTEMS: Record<SystemId, { name: string; regions: Record<string, string> }> = {
  skeletal: { name: 'Skeletal', regions: {
    skull: 'Skull', vertebral: 'Spine', thoracic_cage: 'Rib cage',
    upper_limb: 'Upper limbs', lower_limb: 'Lower limbs', pelvic_girdle: 'Pelvis',
  } },
  muscular: { name: 'Muscular', regions: {
    head_neck: 'Head and neck', trunk: 'Trunk', upper_limb: 'Upper limbs', lower_limb: 'Lower limbs',
  } },
  cardiovascular: { name: 'Cardiovascular', regions: { heart: 'Heart', arteries: 'Arteries', veins: 'Veins' } },
  respiratory: { name: 'Respiratory', regions: { upper: 'Upper airways', lower: 'Lower airways', lungs: 'Lungs' } },
  digestive: { name: 'Digestive', regions: {
    alimentary: 'Alimentary canal', hepatobiliary: 'Liver and gallbladder', pancreas: 'Pancreas',
  } },
  nervous: { name: 'Nervous', regions: {
    cns_brain: 'Brain', cns_cord: 'Spinal cord', cns_meninges: 'Meninges and ventricles',
    cranial: 'Cranial nerves',
    pns_spinal_nerves: 'Spinal nerves', pns_plexuses: 'Plexuses', pns_autonomic: 'Autonomic nerves', pns_ganglia: 'Ganglia',
    sense_eye: 'Eye', sense_ear: 'Ear',
  } },
  neuron: { name: 'Nervous', regions: { sample: 'Magnified neuron' } },
  lymphatic: { name: 'Lymphatic', regions: { organs: 'Lymphoid organs', nodes: 'Lymph nodes', vessels: 'Lymphatic vessels' } },
  urinary: { name: 'Urinary', regions: { kidneys: 'Kidneys', ureters: 'Ureters', bladder: 'Bladder and urethra' } },
  nephron: { name: 'Urinary (nephron)', regions: {} },
  reproductive: { name: 'Reproductive', regions: {
    gonads: 'Male', ducts: 'Male', external: 'Male', uterine: 'Female', tubes_ovaries: 'Female', vaginal: 'Female',
  } },
  endocrine: { name: 'Endocrine', regions: { cranial: 'Head', cervical: 'Neck', thoracic: 'Chest', abdominal: 'Abdomen and pelvis' } },
  integumentary: { name: 'Integumentary', regions: {
    epidermis: 'Epidermis', dermis: 'Dermis', hypodermis: 'Hypodermis', appendages: 'Appendages and vessels', sensory: 'Sensory receptors',
  } },
  articular: { name: 'Articular', regions: {
    shoulder: 'Shoulder', elbow: 'Elbow', wrist: 'Wrist', hand: 'Hand', pelvis: 'Pelvis',
    hip: 'Hip', knee: 'Knee', ankle: 'Ankle', foot: 'Foot',
  } },
  fascia: { name: 'Fascia', regions: {
    superficial: 'Limb sample', deep: 'Limb sample', septa: 'Limb sample', sheaths: 'Limb sample', context: 'Limb sample',
  } },
};

const SYSTEM_IDS = Object.keys(SYSTEMS) as SystemId[];

// ─── The written entries ────────────────────────────────────────────

export interface Entry {
  id: string;
  name: string;
  latin?: string;
  /** A muscle's group, such as "Rotator cuff". */
  group?: string;
  /** Places on a bone. */
  landmarks?: string[];
}

const ENTRIES: Record<SystemId, Entry[]> = {
  skeletal: ALL_BONES,
  muscular: NEET_MUSCLES,
  cardiovascular: ALL_VESSELS,
  respiratory: ALL_RESPIRATORY,
  digestive: ALL_DIGESTIVE,
  nervous: ALL_NERVOUS,
  neuron: ALL_NEURON,
  lymphatic: ALL_LYMPHATIC,
  urinary: ALL_URINARY,
  nephron: ALL_NEPHRON,
  reproductive: ALL_REPRODUCTIVE,
  endocrine: ALL_ENDOCRINE,
  integumentary: ALL_INTEGUMENTARY,
  articular: ALL_ARTICULAR,
  fascia: ALL_FASCIA,
};

const entryMaps = new Map<SystemId, Map<string, Entry>>();

function entriesOf(system: SystemId): Map<string, Entry> {
  let entries = entryMaps.get(system);
  if (!entries) entryMaps.set(system, entries = new Map(ENTRIES[system].map((entry) => [entry.id, entry])));
  return entries;
}

const withoutSide = (id: string) => id.replace(/_[lr]$/, '');

/** The written entry about a part, if there is one. */
function entryAbout(system: SystemId, id: string): Entry | undefined {
  if (system === 'muscular') return getNeetMuscleByMeshId(id);
  const entries = entriesOf(system);
  return entries.get(withoutSide(id)) ?? entries.get(id)
    ?? (system === 'digestive' ? entries.get(DIGESTIVE_ALIASES[id]) : undefined);
}

/** An entry's name as a title: "CN II — Optic nerve" → "Optic nerve (CN II)". */
const entryTitle = ({ name }: Entry) => name
  .replace(/\((Left|Right)\)$/, (side) => side.toLowerCase())
  .replace(/^(CN [IVX]+) — (.+)$/, '$2 ($1)');

// ─── The parts in the 3D models ─────────────────────────────────────

const FEMALE_REGIONS = ['uterine', 'tubes_ovaries', 'vaginal'];

/** Parts that only some of the skin samples have. */
const SKIN_ONLY: Record<string, 'hasLucidum' | 'hasMeissner' | 'hasPacinian' | 'hasHairFollicles' | 'hasNail'> = {
  stratum_lucidum: 'hasLucidum', meissner_corpuscle: 'hasMeissner', pacinian_corpuscle: 'hasPacinian',
  hair_shaft: 'hasHairFollicles', hair_follicle: 'hasHairFollicles', arrector_pili: 'hasHairFollicles', sebaceous_gland: 'hasHairFollicles',
  nail_plate: 'hasNail',
};
const SKIN_SITES = Object.keys(SKIN_SAMPLE_PROFILES) as SkinSampleSite[];

/** The neuron is drawn by the app, with several of some parts. */
const NEURON_PARTS = ['soma', 'nucleus', 'axon_hillock', 'axon', 'axon_terminal', 'presynaptic_terminal', 'synaptic_cleft', 'postsynaptic_membrane'];
const NEURON_REPEATS = { dendrite: 5, myelin: 6, node: 5, vesicle: 8, receptor: 6 };

function readParts(system: SystemId): [string, Part][] {
  if (system === 'skeletal') {
    return ALL_BONES.map((bone) => [bone.id, { title: bone.name, region: bone.region, group: bone.subRegion }]);
  }
  if (system === 'integumentary') {
    return ALL_INTEGUMENTARY
      .map(({ id, name, region }): [string, Part] => {
        const needs = SKIN_ONLY[id];
        return [id, { title: name, region, skin: needs && SKIN_SITES.filter((site) => SKIN_SAMPLE_PROFILES[site][needs]) }];
      })
      .filter(([, { skin }]) => skin?.length !== 0);
  }
  if (system === 'fascia') return ALL_FASCIA.map((entry) => [entry.id, { title: entry.name, region: FASCIA_LAYER[entry.kind] }]);
  if (system === 'neuron') {
    return [
      ...NEURON_PARTS.map((id): [string, Part] => [id, { title: id, region: 'sample' }]),
      ...Object.entries(NEURON_REPEATS).flatMap(([group, count]) =>
        Array.from({ length: count }, (_, i): [string, Part] => [`${group}_${i + 1}`, { title: null, region: 'sample', group }])),
    ];
  }
  if (system === 'nephron') return []; // its model was never added, so there is only text

  const regions: Record<string, Record<string, string[]>> = modelParts[system];
  return Object.entries(regions).flatMap(([region, groups]) =>
    Object.entries(groups).flatMap(([group, names]) =>
      names.map((name): [string, Part] => {
        const part: Part = { title: partTitle(name), region, group };
        if (system === 'nervous') part.subregion = nervousSubregion(region as NervousRegion, nervousKind(region as NervousRegion, group, name));
        if (system === 'articular') {
          part.region = classifyArticularRegion(name);
          part.kind = classifyArticularKind(name);
        }
        if (system === 'reproductive') part.gender = FEMALE_REGIONS.includes(region) ? 'female' : 'male';
        if (system === 'endocrine' && group === 'Abdominopelvic Glands' && /testis/i.test(name)) part.gender = 'male';
        return [partId(name), part];
      })));
}

const partMaps = new Map<SystemId, Map<string, Part>>();

/** Every part of a system, by id. */
export function partsIn(system: SystemId): ReadonlyMap<string, Part> {
  let parts = partMaps.get(system);
  if (!parts) {
    partMaps.set(system, parts = new Map());
    // A few hand muscles are drawn twice; the first one counts.
    for (const [id, part] of readParts(system)) if (id && !parts.has(id)) parts.set(id, part);
  }
  return parts;
}

/** The name of a part as written in the models. */
export function titleOf(system: SystemId, id: string): string {
  return partsIn(system).get(id)?.title ?? id.replaceAll('_', ' ');
}

/** What the body on screen looks like, as far as it decides which parts it has. */
export interface Body {
  gender: Gender;
  skinSampleSite: SkinSampleSite;
}

/** The parts of a structure that this body has. */
export function partsInBody({ system, parts }: Structure, body: Body): string[] {
  return parts.filter((id) => {
    const { gender, skin } = partsIn(system).get(id)!;
    return (!gender || gender === body.gender) && (!skin || skin.includes(body.skinSampleSite));
  });
}

// ─── What an id stands for ──────────────────────────────────────────

/** "@Cerebrum" is every part in that region or group; "pons" is that part, on both sides. */
type Refs = string[];

/**
 * Written entries that go by another name in the models, or cover several
 * parts. An id that ends in _l or _r takes the parts on that side only, if it
 * is listed here without its ending.
 */
const STANDS_FOR: Partial<Record<SystemId, Record<string, Refs>>> = {
  cardiovascular: {
    inferior_vena_cava: ['inferior_vena_cava_thoracic_part', 'inferior_vena_cava_abdominal_part'],
  },
  digestive: {
    mouth: ['@Mouth'],
    esophagus: ['oesophagus'],
    common_bile_duct: ['bile_duct'],
    main_pancreatic_duct: ['pancreatic_duct'],
    right_lobe_of_liver: [
      'anterior_medial_segment_of_liver_v', 'anterior_lateral_segment_of_liver_vi',
      'posterior_lateral_segment_of_liver_vii', 'posterior_medial_segment_of_liver_viii',
    ],
    left_lobe_of_liver: [
      'left_posterior_lateral_segment_of_liver_ii', 'left_anterior_lateral_segment_of_liver_iii', 'left_medial_segment_of_liver_iv',
    ],
    caudate_lobe: ['posterior_segment_of_liver_i'],
    quadrate_lobe: ['left_medial_segment_of_liver_iv'],
  },
  nervous: {
    cerebral_hemisphere: ['@Cerebrum'],
    cerebellum: ['@Cerebellum'],
    spinal_cord: ['@Spinal cord'],
    frontal_lobe: [
      'precentral_gyrus', 'superior_frontal_gyrus', 'middle_frontal_gyrus',
      'opercular_part_of_inferior_frontal_gyrus', 'triangular_part_of_inferior_frontal_gyrus', 'orbital_part_of_inferior_frontal_gyrus',
      'orbital_gyri', 'orbital_gyri_frontomarginal_gyrus_and_sulcus', 'transverse_frontopolar_gyrus_and_sulcus',
      'straight_gyrus_gyrus_rectus', 'paracentral_gyrus_and_sulcus', 'paracentral_sulcus',
      'precentral_sulcus_inferior_part', 'precentral_sulcus_superior_part', 'superior_frontal_sulcus', 'inferior_frontal_sulcus',
      'orbital_sulci_h_shaped_orbital_sulci', 'orbital_sulci_lateral_orbital_sulcus', 'olfactory_sulcus',
    ],
    parietal_lobe: [
      'postcentral_gyrus', 'postcentral_sulcus', 'superior_parietal_lobule', 'supramarginal_gyrus', 'angular_gyrus', 'precuneus',
      'intraparietal_sulcus', 'subparietal_sulcus', 'sulcus_interm_prim_jensen',
    ],
    temporal_lobe: [
      'temporal_pole', 'superior_temporal_gyrus_lateral_part', 'middle_temporal_gyrus', 'inferior_temporal_gyrus',
      'transverse_temporal_gyri', 'temporal_plane', 'lateral_occipitotemporal_gyrus',
      'superior_temporal_sulcus', 'inferior_temporal_sulcus', 'occipitotemporal_sulcus_lateral_part',
      'collateral_sulcus', 'posterior_transverse_collateral_sulcus',
    ],
    occipital_lobe: [
      'occipital_pole', 'superior_occipital_gyri', 'lateral_occipital_gyrus_middle_occipital_gyrus', 'inferior_occipital_gyrus_and_sulcus',
      'lingual_gyrus', 'cuneus', 'calcarine_sulcus', 'parieto_occipital_sulcus',
      'lunate_sulcus', 'transverse_occipital_sulcus', 'anterior_occipital_sulcus',
    ],
    insula: ['insula_subcentral_gyrus_and_ant_and_post_sulci', 'circular_sulcus_of_insula'],
    limbic_lobe: [
      'cingulate_gyrus_and_sulcus_middle_anterior_part', 'cingulate_gyrus_and_sulcus_middle_posterior_part',
      'cingulate_gyrus_and_sulcus_posterior_dorsal_part', 'cingulate_gyrus_posteroventral_part', 'cingulate_sulcus_marginal_part',
      'medial_occipitotemporal_gyrus_parahippocampal', 'hippocampus',
    ],
    diencephalon: [
      'thalamus', 'hypothalamus', 'habenula', 'lateral_geniculate_body', 'medial_geniculate_body', 'mamillary_body', 'stria_medullaris_thalami',
    ],
    corpus_striatum: ['caudate_nucleus', 'putamen', 'lentiform_nucleus', 'globus_pallidus'],
    cerebellar_peduncles: ['superior_cerebellar_peduncle'],
    cerebral_peduncle: ['base_of_peduncle'],
    tegmentum_of_midbrain: ['midbrain'],
    tectum_of_midbrain: ['superior_colliculus', 'inferior_colliculus'],
    intermediate_zone_of_spinal_cord: ['lateral_intermediate_substance', 'intermediomedial_nucleus', 'intermediolateral_nucleus'],
    cranial_dura: ['falx_cerebri', 'tentorium_cerebelli'],
    brachial_plexus_r: ['@pns_plexuses'],
    lumbar_plexus_r: [
      'iliohypogastric_nerve', 'ilio_inguinal_nerve', 'genitofemoral_nerve', 'lateral_femoral_cutaneous_nerve', 'obturator_nerve', 'femoral_nerve',
    ],
    sacral_plexus_r: [
      'sciatic_nerve', 'superior_gluteal_nerve', 'nerve_to_piriformis_muscle', 'nerve_to_quadratus_femoris_muscle',
      'posterior_femoral_cutaneous_nerve', 'pudendal_nerve',
    ],
    thoracolumbar_part_of_autonomic_division_r: ['@Autonomic'],
  },
  neuron: {
    dendrite: ['@dendrite'],
    myelin_sheath: ['@myelin'],
    node_of_ranvier: ['@node'],
    synaptic_vesicle: ['@vesicle'],
    postsynaptic_receptor: ['@receptor'],
  },
  lymphatic: {
    thymus: ['@Thymus'],
    cervical_lymph_nodes: ['@Neck nodes'],
    submandibular_lymph_nodes: ['submandibular_nodes'],
    axillary_lymph_nodes: [
      'anterior_axillary_nodes', 'posterior_axillary_nodes', 'lateral_axillary_nodes', 'central_axillary_nodes', 'apical_axillary_nodes',
    ],
    mediastinal_lymph_nodes: [
      'superior_tracheobronchial_nodes', 'inferior_tracheobronchial_nodes', 'paratracheal_thoracic_nodes', 'brachiocephalic_nodes',
      'juxta_oesophageal_nodes', 'node_of_arch_of_azygos_vein', 'node_of_ligamentum_arteriosum', 'prepericardial_nodes', 'lateral_pericardial_nodes',
    ],
    mesenteric_lymph_nodes: [
      'juxta_intestinal_mesenteric_nodes', 'central_superior_mesenteric_nodes', 'paracolic_superior_mesenteric_nodes', 'ileocolic_nodes',
    ],
    inguinal_lymph_nodes: [
      'superomedial_superficial_inguinal_nodes', 'superolateral_superficial_inguinal_nodes', 'inferior_superficial_inguinal_nodes',
      'proximal_deep_inguinal_node', 'intermediate_deep_inguinal_node',
    ],
  },
};

/** Entries the models only have as part of something bigger. */
const INSIDE: Partial<Record<SystemId, Record<string, string>>> = {
  digestive: {
    fundus_of_stomach: 'stomach', body_of_stomach: 'stomach', pyloric_antrum: 'stomach', pylorus: 'stomach',
    ileum: 'jejunum', cecum: 'ascending_colon',
    cystic_duct: 'bile_duct', common_hepatic_duct: 'bile_duct',
    head_of_pancreas: 'pancreas', body_of_pancreas: 'pancreas', tail_of_pancreas: 'pancreas',
  },
  reproductive: { cervix_uteri: 'uterus', fimbriae: 'fallopian_tube' },
};

function partsFor(system: SystemId, refs: Refs, side?: string): string[] {
  const parts = partsIn(system);
  const ids = refs.flatMap((ref) => {
    if (!ref.startsWith('@')) return [...partsOf(system, ref)];
    const place = ref.slice(1);
    return [...parts].filter(([, part]) => [part.region, part.subregion, part.group].includes(place)).map(([id]) => id);
  });
  return side ? ids.filter((id) => id === withoutSide(id) || id.endsWith(`_${side}`)) : ids;
}

function find(system: SystemId, id: string): string[] {
  const parts = partsIn(system);
  if (parts.has(id)) return [id];
  const bothSides = [`${id}_l`, `${id}_r`].filter((sided) => parts.has(sided));
  if (bothSides.length > 0) return bothSides;
  if (system === 'muscular') return [...getMeshIdsForCatalogId(id)].filter((piece) => parts.has(piece));

  const refs = STANDS_FOR[system]?.[id] ?? INSIDE[system]?.[id];
  if (refs) return partsFor(system, [refs].flat());
  const base = withoutSide(id);
  return base === id ? [] : partsFor(system, [STANDS_FOR[system]?.[base] ?? INSIDE[system]?.[base] ?? base].flat(), id.slice(-1));
}

const NONE: ReadonlySet<string> = new Set();
const found = new Map<string, ReadonlySet<string>>();

/** The 3D parts an id stands for; several ids stand for all their parts together. */
export function partsOf(system: SystemId, id: string | readonly string[] | null): ReadonlySet<string> {
  if (id === null) return NONE;
  if (typeof id !== 'string') return new Set(id.flatMap((one) => [...partsOf(system, one)]));
  const key = `${system} ${id}`;
  let parts = found.get(key);
  if (!parts) found.set(key, parts = new Set(find(system, id)));
  return parts;
}

// ─── The list the search looks through ──────────────────────────────

/** Whole organs, regions and groups that people look for by one name. */
const WHOLES: Partial<Record<SystemId, Record<string, Refs>>> = {
  skeletal: {
    'Skull': ['@skull'],
    'Cranium (braincase)': ['@cranium'],
    'Facial bones': ['@face'],
    'Ear bones (ossicles)': ['@auditory_ossicle'],
    'Spine (vertebral column)': ['@vertebral'],
    'Cervical vertebrae': ['@cervical'],
    'Thoracic vertebrae': ['@thoracic'],
    'Lumbar vertebrae': ['@lumbar'],
    'Rib cage': ['@thoracic_cage'],
    'Ribs': ['@true', '@false', '@floating'],
    'True ribs': ['@true'],
    'False ribs': ['@false', '@floating'],
    'Floating ribs': ['@floating'],
    'Costal cartilages': ['@costal_cartilage'],
    'Sternum': ['@sternum'],
    'Shoulder girdle': ['@shoulder_girdle'],
    'Upper limb bones': ['@upper_limb'],
    'Forearm bones': ['@forearm'],
    'Wrist bones (carpals)': ['@wrist'],
    'Hand bones': ['@hand'],
    'Pelvis': ['@pelvic_girdle', 'sacrum', 'coccyx'],
    'Lower limb bones': ['@lower_limb'],
    'Lower leg bones': ['@leg'],
    'Foot bones': ['@foot'],
  },
  muscular: {
    'Head and neck muscles': ['@head_neck'],
    'Eye muscles': ['@Extra-ocular'],
    'Scalp muscles': ['@Epicranius'],
    'Facial muscles': ['@Facial'],
    'Chewing muscles': ['@Masticatory'],
    'Tongue muscles': ['@Tongue'],
    'Soft palate muscles': ['@Soft palate'],
    'Neck muscles': ['@Neck', '@Suprahyoid', '@Infrahyoid'],
    'Pharynx muscles': ['@Pharyngeal'],
    'Larynx muscles': ['@Laryngeal'],
    'Trunk muscles': ['@trunk'],
    'Chest wall muscles': ['@Thorax'],
    'Abdominal muscles': ['@Abdomen'],
    'Back muscles': ['@Back'],
    'Upper limb muscles': ['@upper_limb'],
    'Shoulder muscles': ['@Pectoral girdle'],
    'Rotator cuff': ['supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis'],
    'Upper arm muscles': ['@Arm'],
    'Forearm muscles': ['@Forearm'],
    'Hand muscles': ['@Hand', '@Hand and wrist'],
    'Lower limb muscles': ['@lower_limb'],
    'Gluteal muscles': ['gluteus_maximus', 'gluteus_medius', 'gluteus_minimus'],
    'Quadriceps': ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'],
    'Hamstrings': ['biceps_femoris', 'semitendinosus', 'semimembranosus'],
    'Adductors of the thigh': ['adductor_longus', 'adductor_brevis', 'adductor_magnus', 'gracilis', 'pectineus'],
    'Calf muscles': ['gastrocnemius', 'soleus'],
    'Foot muscles': ['@Foot'],
  },
  cardiovascular: {
    'Heart': ['@heart'],
    'Coronary vessels': ['@Coronary'],
    'Aortic valve': ['left_coronary_leaflet', 'right_coronary_leaflet', 'non_coronary_leaflet'],
    'Pulmonary valve': [
      'anterior_semilunar_leaflet_of_pulmonary_valve', 'left_semilunar_leaflet_of_pulmonary_valve', 'right_semilunar_leaflet_of_pulmonary_valve',
    ],
    'Mitral valve (left atrioventricular valve)': ['posterior_leaflet_of_left_atrioventricular_valve'],
    'Tricuspid valve (right atrioventricular valve)': [
      'septal_leaflet_of_right_atrioventricular_valve', 'inferior_leaflet_of_right_atrioventricular_valve',
    ],
    'Aorta': ['ascending_aorta', 'aortic_arch', 'thoracic_aorta', 'abdominal_aorta'],
    'Arteries': ['@arteries'],
    'Veins': ['@veins'],
    'Pulmonary vessels': ['@Pulmonary'],
  },
  respiratory: {
    'Upper airways': ['@upper'],
    'Pharynx': ['@Pharynx'],
    'Larynx': ['@Larynx', '@Laryngeal cartilages'],
    'Lower airways (bronchial tree)': ['@lower'],
    'Lungs': ['@Right', '@Left'],
    'Right lung': ['@Right'],
    'Left lung': ['@Left'],
  },
  digestive: {
    'Alimentary canal': ['@alimentary'],
    'Teeth': ['@Anterior teeth', '@Posterior teeth'],
    'Salivary glands': ['parotid_gland', 'accessory_parotid_gland', 'submandibular_gland', 'sublingual_gland'],
    'Small intestine': ['@Small intestine'],
    'Large intestine': ['@Large intestine'],
  },
  nervous: {
    'Central nervous system': ['@central'],
    'Brain': ['@cns_brain'],
    'Brainstem': ['@Brainstem'],
    'Meninges': ['spinal_dura', 'falx_cerebri', 'tentorium_cerebelli'],
    'Ventricles of the brain': ['lateral_ventricle', 'third_ventricle', 'fourth_ventricle', 'aqueduct_of_midbrain'],
    'Cranial nerves': ['@cranial'],
    'Peripheral nervous system': ['@peripheral'],
    'Spinal nerves': ['@pns_spinal_nerves'],
    'Autonomic nerves': ['@pns_autonomic'],
    'Eye': ['@sense_eye'],
    'Eyeball': ['@Eyeball'],
    'Tear glands and ducts': ['lacrimal_gland', 'lacrimal_canaliculus', 'ampulla_of_lacrimal_canaliculus', 'lacrimal_sac', 'nasolacrimal_duct'],
    'Ear': ['@sense_ear'],
    'Inner ear': ['@Internal ear'],
  },
  neuron: {
    'Neuron': ['@sample'],
    'Synapse': ['presynaptic_terminal', 'synaptic_vesicle', 'synaptic_cleft', 'postsynaptic_membrane', 'postsynaptic_receptor'],
  },
  lymphatic: {
    'Lymph nodes': ['@nodes'],
    'Lymph nodes of the head': ['@Head nodes'],
    'Lymph nodes of the upper limb': ['@Upper limb nodes'],
    'Lymph nodes of the chest': ['@Thoracic nodes'],
    'Lymph nodes of the abdomen': ['@Abdominal nodes'],
    'Lymph nodes of the pelvis': ['@Pelvic nodes'],
    'Lymph nodes of the lower limb': ['@Lower limb nodes'],
    'Lymphatic vessels': ['@vessels'],
    'Tonsils': ['palatine_tonsil'],
  },
  urinary: {
    'Kidneys': ['@kidneys'],
    'Ureters': ['@ureters'],
  },
  reproductive: {
    'Male reproductive organs': ['@gonads', '@ducts', '@external'],
    'Testes': ['testis'],
    'Penis': ['@external'],
    'Female reproductive organs': ['@uterine', '@tubes_ovaries', '@vaginal'],
    'Ovaries': ['ovary'],
    'Vulva': ['clitoris', 'vestibular_bulb', 'bartholin'],
  },
  endocrine: {
    'Pituitary gland': ['adenohypophysis', 'neurohypophysis'],
    'Parathyroid glands': ['superior_parathyroid_gland', 'inferior_parathyroid_gland'],
    'Thymus': ['left_lobe_of_thymus', 'right_lobe_of_thymus'],
    'Adrenal glands': ['suprarenal_gland'],
  },
  integumentary: {
    'Epidermis': ['@epidermis'],
    'Dermis': ['@dermis'],
    'Skin receptors': ['@sensory'],
  },
  articular: {
    'Shoulder joint': ['@shoulder'],
    'Elbow joint': ['@elbow'],
    'Wrist joint': ['@wrist'],
    'Hand joints': ['@hand'],
    'Pelvic joints': ['@pelvis'],
    'Hip joint': ['@hip'],
    'Knee joint': ['@knee'],
    'Ankle joint': ['@ankle'],
    'Foot joints': ['@foot'],
  },
};

function structuresIn(system: SystemId): Structure[] {
  const { name: systemName, regions } = SYSTEMS[system];
  const parts = partsIn(system);
  const rows: Structure[] = [];

  const placeOf = (id: string) => {
    const part = parts.get(id);
    return regions[part?.subregion ?? part?.region ?? ''];
  };
  const add = (id: string | null, title: string, its: string[], place?: string, entry?: Entry, partName?: string | null) => {
    const names = [partName, entry && withoutSideWords(entryTitle(entry)), entry?.latin, entry?.group];
    rows.push({
      system, id, title, parts: its, entry: entry ?? null,
      where: place ? `${systemName} · ${place}` : systemName,
      also: [...new Set(names)].filter((name): name is string => !!name && name !== title),
    });
  };

  // A part takes the name of its entry. Muscles keep their own, as one entry covers all heads of a muscle.
  const shown = new Set<Entry>();
  for (const [id, part] of parts) {
    const entry = entryAbout(system, id);
    if (!part.title) continue;
    if (!entry || system === 'muscular') add(id, part.title, [id], placeOf(id), entry);
    else add(id, withSide(entryTitle(entry), id), [id], placeOf(id), entry, part.title);
    if (entry && system !== 'muscular') shown.add(entry);
  }

  for (const entry of entriesOf(system).values()) {
    if (shown.has(entry) || parts.has(entry.id)) continue;
    const its = [...partsOf(system, entry.id)];
    const bigger = INSIDE[system]?.[entry.id] ?? INSIDE[system]?.[withoutSide(entry.id)];
    const place = its.length === 0 ? 'description only, not in the 3D model'
      : bigger ? `shown as part of the ${bigger.replaceAll('_', ' ')}`
      : placeOf(its[0]);
    add(entry.id, entryTitle(entry), its, place, entry);
  }

  const titles = new Set(rows.map((row) => row.title));
  for (const [title, refs] of Object.entries(WHOLES[system] ?? {})) {
    if (titles.has(title)) continue;
    rows.push({ system, id: null, title, where: `${systemName} system`, also: [], entry: null, parts: partsFor(system, refs) });
  }
  if (system !== 'neuron' && system !== 'nephron') {
    rows.push({ system, id: null, title: `${systemName} system`, where: 'Whole system', also: [], entry: null, parts: [...parts.keys()] });
  }
  return rows;
}

const withoutSideWords = (title: string) => title.replace(/ \((left|right)\)$/, '');

/** "Hippocampus" for the left part → "Hippocampus (left)". */
function withSide(name: string, id: string): string {
  if (!/_[lr]$/.test(id) || /\b(left|right)\b/i.test(name)) return name;
  return `${name} (${id.endsWith('_l') ? 'left' : 'right'})`;
}

let structures: Structure[] | undefined;

/** Everything that has a name, in no special order. Made on first use. */
export function allStructures(): Structure[] {
  return (structures ??= SYSTEM_IDS.flatMap(structuresIn));
}
