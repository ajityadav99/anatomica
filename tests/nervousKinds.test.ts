import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nervousKind, nervousSubregion } from '@/lib/nervousKinds';

const switchFor = (region: Parameters<typeof nervousKind>[0], group: string, name: string) =>
  nervousSubregion(region, nervousKind(region, group, name));

test('each nerve part belongs to the sidebar switch people expect', () => {
  assert.equal(switchFor('central', 'Cerebrum', 'Angular gyrus.l'), 'cns_brain');
  assert.equal(switchFor('central', 'Cerebellum', 'Culmen'), 'cns_brain');
  assert.equal(switchFor('central', 'Spinal cord', 'Spinotectal tract'), 'cns_cord');
  assert.equal(switchFor('peripheral', 'Spinal nerves', 'Median nerve.r'), 'pns_spinal_nerves');
  assert.equal(switchFor('peripheral', 'Ganglia', 'Spinal ganglion.r'), 'pns_ganglia');
  assert.equal(switchFor('sense', 'Internal ear', 'Cochlea.r'), 'sense_ear');
  assert.equal(switchFor('sense', 'Eyeball', 'Lens.l'), 'sense_eye');
});

test('a telling name counts for more than the group the part is in', () => {
  assert.equal(switchFor('peripheral', 'Spinal nerves', 'Middle trunk of brachial plexus.r'), 'pns_plexuses');
  assert.equal(switchFor('central', 'Cerebrum', 'Lateral ventricle.l'), 'cns_meninges');
  assert.equal(switchFor('peripheral', 'Autonomic', 'Ganglia of sympathetic trunk.r'), 'pns_ganglia');
});

test('cranial nerves have no switch of their own', () => {
  assert.equal(switchFor('cranial', 'Cranial nerves', 'Vagus nerve (X).r'), null);
});
