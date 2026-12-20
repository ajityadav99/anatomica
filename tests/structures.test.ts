import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_DIGESTIVE } from '@/data/digestiveMetadata';
import { ALL_ENDOCRINE } from '@/data/endocrineMetadata';
import { ALL_INTEGUMENTARY } from '@/data/integumentaryMetadata';
import { ALL_LYMPHATIC } from '@/data/lymphaticMetadata';
import modelParts from '@/data/modelParts.json';
import { ALL_NERVOUS } from '@/data/nervousMetadata';
import { ALL_REPRODUCTIVE } from '@/data/reproductiveMetadata';
import { partId, partTitle } from '@/lib/partNames';
import { allStructures, partsInBody, partsOf, titleOf, type SystemId } from '@/lib/structures';

const named = (system: SystemId, title: string) => {
  const rows = allStructures().filter((s) => s.system === system && s.title === title);
  assert.equal(rows.length, 1, `"${title}" is listed ${rows.length} times`);
  return rows[0];
};
const parts = (system: SystemId, id: string | string[] | null) => [...partsOf(system, id)].sort();

// ─── What an id stands for ──────────────────────────────────────────

test('a part stands for itself', () => {
  assert.deepEqual(parts('digestive', 'stomach'), ['stomach']);
  assert.deepEqual(parts('skeletal', 'femur_l'), ['femur_l']);
});

test('an id without a side stands for both sides', () => {
  assert.deepEqual(parts('nervous', 'hippocampus'), ['hippocampus_l', 'hippocampus_r']);
});

test('a sided id falls back to a part that has no side', () => {
  assert.deepEqual(parts('lymphatic', 'paratracheal_cervical_nodes_l'), ['paratracheal_cervical_nodes']);
});

test('an organ made of many parts stands for all of them', () => {
  const cerebellum = partsOf('nervous', 'cerebellum');
  assert.ok(cerebellum.has('declive') && cerebellum.has('flocculus_l') && cerebellum.has('flocculus_r'));
  assert.ok(!cerebellum.has('pons_l'));
});

test('one side of an organ stands for the parts on that side only', () => {
  const lobe = partsOf('nervous', 'frontal_lobe_l');
  assert.ok(lobe.has('precentral_gyrus_l'));
  assert.ok(!lobe.has('precentral_gyrus_r'));
  assert.ok(!lobe.has('postcentral_gyrus_l'));
});

test('a muscle from the catalogue stands for all its pieces on both sides', () => {
  assert.deepEqual(parts('muscular', 'biceps_brachii'), [
    'bicipital_aponeurosis_l', 'bicipital_aponeurosis_r',
    'common_tendon_of_biceps_brachii_l', 'common_tendon_of_biceps_brachii_r',
    'long_head_of_biceps_brachii_l', 'long_head_of_biceps_brachii_r',
    'short_head_of_biceps_brachii_l', 'short_head_of_biceps_brachii_r',
  ]);
});

test('a part goes by the name it has in the list, not by its id', () => {
  assert.equal(titleOf('nervous', 'lat_fis_post_l'), 'Lateral sulcus (posterior branch) (left)');
  assert.equal(titleOf('digestive', 'stomach'), 'Stomach');
  assert.equal(titleOf('digestive', 'no_such_part'), 'no such part');
  for (const { system, id, title, entry } of allStructures()) {
    if (id !== null && !entry) assert.equal(titleOf(system, id), title);
  }
});

test('some parts are there in one sex only, or in one skin sample only', () => {
  const has = (gender: 'male' | 'female', skinSampleSite: 'thin' | 'thick', system: SystemId, title: string, part: string) =>
    partsInBody(named(system, title), { gender, skinSampleSite }).includes(part);
  assert.ok(has('male', 'thin', 'reproductive', 'Reproductive system', 'prostate'));
  assert.ok(!has('male', 'thin', 'reproductive', 'Reproductive system', 'uterus'));
  assert.ok(has('female', 'thin', 'reproductive', 'Reproductive system', 'uterus'));
  assert.ok(has('male', 'thick', 'integumentary', 'Integumentary system', 'pacinian_corpuscle'));
  assert.ok(!has('male', 'thick', 'integumentary', 'Integumentary system', 'hair_follicle'));
  assert.ok(has('female', 'thick', 'digestive', 'Stomach', 'stomach'));
});

test('several ids stand for all their parts together, and no id for none', () => {
  assert.deepEqual(parts('digestive', ['stomach', 'esophagus']), ['oesophagus', 'stomach']);
  assert.deepEqual(parts('digestive', null), []);
});

test('every written entry has a part to show, apart from the few the models lack', () => {
  const lists: [SystemId, { id: string }[]][] = [
    ['nervous', ALL_NERVOUS], ['digestive', ALL_DIGESTIVE], ['lymphatic', ALL_LYMPHATIC],
    ['endocrine', ALL_ENDOCRINE], ['reproductive', ALL_REPRODUCTIVE], ['integumentary', ALL_INTEGUMENTARY],
  ];
  const lacking = lists.flatMap(([system, list]) =>
    list.filter(({ id }) => partsOf(system, id).size === 0).map(({ id }) => `${system} ${id}`));
  assert.deepEqual(lacking, [
    'nervous cranial_pia', 'nervous cervical_plexus_r', 'nervous posterior_chamber_of_eyeball',
    'digestive hard_palate',
    'lymphatic bone_marrow_ref', 'lymphatic pharyngeal_tonsil', 'lymphatic lingual_tonsil',
    'lymphatic tubal_tonsil_r', 'lymphatic tubal_tonsil_l',
    'endocrine ovary',
    'integumentary nail_plate',
  ]);
});

// ─── The list the search looks through ──────────────────────────────

test('every named part in the model files is in the list', () => {
  const listed = new Set(allStructures().map((s) => `${s.system} ${s.id}`));
  const inModels: Record<string, Record<string, Record<string, string[]>>> = modelParts;
  const missing = Object.entries(inModels).flatMap(([system, regions]) =>
    Object.values(regions).flatMap((groups) => Object.values(groups).flat())
      .filter((name) => partTitle(name) && !listed.has(`${system} ${partId(name)}`))
      .map((name) => `${system} ${name}`));
  assert.deepEqual(missing, []);
});

test('rows show a readable name, with its side', () => {
  assert.equal(named('skeletal', 'Femur (left)').id, 'femur_l');
  assert.equal(named('nervous', 'Hippocampus (left)').id, 'hippocampus_l');
  assert.equal(named('nervous', 'Vagus nerve (CN X) (right)').id, 'vagus_nerve_x_r');
  assert.equal(named('nervous', 'Optic nerve (CN II) (left)').id, 'optic_nerve_ii_l');
  assert.equal(named('nervous', 'Accessory nerve (CN XI) (left)').id, 'accessory_nerve_xi_l');
  assert.equal(named('muscular', 'Long head of biceps brachii (left)').id, 'long_head_of_biceps_brachii_l');
  assert.equal(named('cardiovascular', 'Femoral artery (right)').id, 'femoral_artery_r');
  assert.equal(named('endocrine', 'Suprarenal (adrenal) gland — left').id, 'suprarenal_gland_l');
  const unreadable = allStructures().filter((s) => /[_?*]|\.[rl]\b|\s{2}/.test(s.title));
  assert.deepEqual(unreadable.map((s) => s.title), []);
});

test('rows know other names for the structure', () => {
  assert.ok(named('skeletal', 'Patella (left)').also.includes('Patella'));
  assert.ok(named('muscular', 'Long head of biceps brachii (left)').also.includes('Biceps brachii'));
  assert.ok(named('muscular', 'Supraspinatus').also.includes('Rotator cuff'));
});

test('rows say where the structure belongs', () => {
  assert.equal(named('skeletal', 'Femur (left)').where, 'Skeletal · Lower limbs');
  assert.equal(named('muscular', 'Biceps brachii').where, 'Muscular · Upper limbs');
  assert.equal(named('nervous', 'Cochlea (left)').where, 'Nervous · Ear');
  assert.equal(named('articular', 'Medial meniscus (right)').where, 'Articular · Knee');
  assert.equal(named('fascia', 'Epimysium').where, 'Fascia · Limb sample');
  assert.equal(named('nephron', 'Glomerulus').where, 'Urinary (nephron) · description only, not in the 3D model');
});

test('joint parts belong to the joint they are drawn at', () => {
  const joints = {
    'Flexor retinaculum of ankle (right)': 'Ankle',
    'Inferior fibular retinaculum (right)': 'Ankle',
    'Tibionavicular ligament (right)': 'Ankle',
    'Annular ligaments of 1st toe A1-A5 (right)': 'Foot',
    'Collateral ligaments of distal interphalangeal joints (right)': 'Foot',
    'Articular capsules of proximal interphalangeal (right)': 'Foot',
    'Subtendinous bursa of tibialis anterior (right)': 'Foot',
    'Collateral ligaments of interphalangeal joints (right)': 'Hand',
    'Collateral ligaments of distal phalangeal joints (right)': 'Hand',
    'Trapezoid ligament (part of coracoclavicular ligament) (right)': 'Shoulder',
    'Transverse humeral ligament (right)': 'Shoulder',
    'Articular disc of sternoclavicular joint (right)': 'Shoulder',
    'Subtendinous bursa of triceps brachii (right)': 'Elbow',
    'Subfascial prepatellar bursa (right)': 'Knee',
    'Subtendinous bursa of sartorius (right)': 'Knee',
    'Subcutaneous bursa of tuberosity of tibia (right)': 'Knee',
    'Ischiofemoral ligament (right)': 'Hip',
  };
  for (const [title, joint] of Object.entries(joints)) assert.equal(named('articular', title).where, `Articular · ${joint}`, title);
  assert.deepEqual(allStructures().filter((s) => s.system === 'articular' && s.where === 'Articular').map((s) => s.title), []);
});

test('no two rows look the same', () => {
  const seen = new Set<string>();
  const twice = allStructures().map((s) => `${s.title} | ${s.where}`).filter((row) => seen.has(row) || !seen.add(row));
  assert.deepEqual(twice, []);
});

test('whole organs and regions are listed as well as their parts', () => {
  const heart = named('cardiovascular', 'Heart');
  assert.equal(heart.id, null);
  assert.ok(heart.parts.includes('left_ventricle') && heart.parts.includes('left_coronary_artery'));
  assert.ok(named('skeletal', 'Skull').parts.includes('mandible'));
  assert.ok(named('digestive', 'Teeth').parts.includes('upper_canine_r'));
  assert.ok(named('nervous', 'Brain').parts.includes('declive'));
  assert.ok(named('nervous', 'Nervous system').parts.includes('median_nerve_r'));
});

test('an organ with a description of its own is not listed a second time', () => {
  assert.equal(named('nervous', 'Cerebellum').id, 'cerebellum');
  assert.equal(named('lymphatic', 'Thymus').id, 'thymus');
});

test('a structure drawn inside a bigger one says so', () => {
  const fundus = named('digestive', 'Fundus of stomach');
  assert.deepEqual(fundus.parts, ['stomach']);
  assert.equal(fundus.where, 'Digestive · shown as part of the stomach');
});

test('a structure the models lack says so', () => {
  const ovary = named('endocrine', 'Ovary');
  assert.deepEqual(ovary.parts, []);
  assert.equal(ovary.where, 'Endocrine · description only, not in the 3D model');
});
