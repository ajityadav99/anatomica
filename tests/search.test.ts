import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMON_NAMES } from '@/data/commonNames';
import { searchDescriptions, searchStructures } from '@/lib/search';
import { allStructures } from '@/lib/structures';

const titles = (query: string, count: number) => searchStructures(query).slice(0, count).map((s) => s.title);
const first = (query: string) => titles(query, 1)[0];

test('a structure is found by its name, in any body system', () => {
  for (const name of [
    'Femur (left)', 'Biceps brachii', 'Femoral artery (right)', 'Trachea', 'Stomach', 'Hippocampus (right)', 'Spleen',
    'Urinary bladder', 'Uterus', 'Pineal gland', 'Stratum corneum', 'Medial meniscus (right)', 'Epimysium',
  ]) assert.equal(first(name), name);
});

test('the start of a name is enough', () => {
  assert.deepEqual(titles('hippoc', 2), ['Hippocampus (left)', 'Hippocampus (right)']);
});

test('the words can come in any order', () => {
  assert.deepEqual(titles('left femur', 1), ['Femur (left)']);
  assert.deepEqual(titles('right nerve median', 1), ['Median nerve (right)']);
});

test('capitals, punctuation and small words make no difference', () => {
  assert.equal(first('BOWMANS capsule'), 'Bowman\'s capsule');
  assert.equal(first('the head of the pancreas'), 'Head of pancreas');
  assert.equal(first('Suprarenal adrenal gland left'), 'Suprarenal (adrenal) gland — left');
});

test('a name written as one word finds the name with a hyphen', () => {
  assert.equal(first('ilioinguinal'), 'Ilio-inguinal nerve (left)');
});

test('the exact name comes before longer names', () => {
  assert.equal(first('heart'), 'Heart');
  assert.deepEqual(titles('kidney', 3), ['Kidney (left)', 'Kidney (right)', 'Kidneys']);
  assert.equal(first('ear'), 'Ear');
});

test('a whole organ comes before its parts', () => {
  assert.equal(first('lung'), 'Lungs');
  assert.equal(first('knee'), 'Knee joint');
  assert.equal(first('leg muscles'), 'Lower limb muscles');
});

test('a structure that can be shown comes before one that is only described', () => {
  assert.equal(first('ovary'), 'Ovary (left)');
});

test('everyday names and short names find the anatomical ones', () => {
  const examples = {
    'kneecap': 'Patella (left)',
    'collar bone': 'Clavicle (left)',
    'windpipe': 'Trachea',
    'food pipe': 'Esophagus',
    'womb': 'Uterus',
    'eardrum': 'Tympanic membrane (left)',
    'Achilles': 'Calcaneal tendon (left)',
    'ACL': 'Anterior cruciate ligament (right)',
    'abs': 'Rectus abdominis',
    'tooth': 'Teeth',
    'eyes': 'Eye',
    'skin': 'Integumentary system',
    'bone': 'Skeletal system',
    'nerve cell': 'Neuron',
  };
  for (const [everyday, title] of Object.entries(examples)) assert.equal(first(everyday), title, everyday);
});

test('other spellings find the same structure', () => {
  assert.equal(first('oesophagus'), 'Esophagus');
  assert.equal(first('caecum'), 'Cecum');
  assert.equal(first('superficial peroneal nerve'), 'Superficial fibular nerve (left)');
  assert.equal(first('celiac nodes'), 'Coeliac nodes');
});

test('every everyday name belongs to something', () => {
  const texts = allStructures().flatMap((s) => [s.title, s.where]);
  const unused = COMMON_NAMES.filter(([pattern]) => !texts.some((text) => pattern.test(text)));
  assert.deepEqual(unused.map(([pattern]) => String(pattern)), []);
});

test('a landmark finds its bone, after structures with that name', () => {
  assert.deepEqual(titles('olecranon', 2), ['Ulna (left)', 'Ulna (right)']);
  assert.equal(first('neck'), 'Neck muscles');
  assert.ok(titles('greater trochanter', 2).includes('Femur (left)'));
});

test('whole words count for more than the start of a word', () => {
  assert.deepEqual(titles('cn x', 2), ['Vagus nerve (CN X) (left)', 'Vagus nerve (CN X) (right)']);
});

test('a place finds everything in it', () => {
  const brain = searchStructures('brain').map((s) => s.title);
  assert.equal(brain[0], 'Brain');
  assert.ok(brain.includes('Precuneus (left)'));
  assert.ok(!brain.includes('Femur (left)'));
  assert.ok(titles('nephron', 12).includes('Glomerulus'));
});

test('every structure can be found by typing its title', () => {
  // One side is enough, as the other has the same name.
  const names = allStructures().map((s) => s.title).filter((title) => !title.endsWith('(right)'));
  assert.deepEqual(names.filter((title) => !titles(title, 12).includes(title)), []);
});

test('descriptions can be searched too', () => {
  assert.deepEqual(searchStructures('osteoporosis'), []);
  const found = searchDescriptions('Osteoporosis');
  assert.ok(found.length > 0);
  assert.ok(found.every((s) => /osteoporosis/i.test(JSON.stringify(s.entry))));
});

test('nothing is found for nonsense, or before anything is typed', () => {
  for (const typed of ['qqzzx', '   ', '(']) {
    assert.deepEqual(searchStructures(typed), []);
    assert.deepEqual(searchDescriptions(typed), []);
  }
});
