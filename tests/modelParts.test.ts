import assert from 'node:assert/strict';
import { test } from 'node:test';
import modelParts from '@/data/modelParts.json';
import { listModelParts } from '../tools/list-model-parts.mjs';

const namesIn = (groups: Record<string, string[]>) => Object.values(groups).flat();

test('the saved list matches the model files (if not: npm run list-parts)', () => {
  assert.deepEqual(modelParts, listModelParts());
});

test('only muscles are listed from the files that also hold bones and vessels', () => {
  const upper = namesIn(modelParts.muscular.upper_limb);
  assert.ok(upper.includes('Brachialis muscle.r'));
  assert.ok(!upper.includes('Humerus.r'));
  assert.ok(!upper.includes('Brachial artery.r'));
});

test('muscles drawn on both sides from a one-sided model are listed on both', () => {
  const trunk = namesIn(modelParts.muscular.trunk);
  assert.ok(trunk.includes('External abdominal oblique muscle.r'));
  assert.ok(trunk.includes('External abdominal oblique muscle.l'));
  assert.equal(trunk.filter((name) => name.startsWith('Diaphragm')).length, 1);
});

test('hand muscles come from the hand model, not from the arm model too', () => {
  const upper = namesIn(modelParts.muscular.upper_limb);
  assert.ok(upper.includes('Lumbrical muscles of hand.r'));
  assert.ok(!upper.includes('1st lumbrical of hand.r'));
});

test('parts are sorted under the region that shows them and their group', () => {
  assert.ok(modelParts.nervous.sense['Internal ear'].includes('Cochlea.r'));
  assert.ok(modelParts.digestive.alimentary['Anterior teeth'].includes('Upper canine.r'));
  assert.ok(modelParts.reproductive.uterine[''].includes('uterus'));
});
