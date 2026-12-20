import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { getArticularByIdStrict } from '@/data/articularMetadata';
import { getBoneById } from '@/data/boneMetadata';
import { getDigestiveById } from '@/data/digestiveMetadata';
import { getEndocrineByIdStrict } from '@/data/endocrineMetadata';
import { getFasciaByIdStrict } from '@/data/fasciaMetadata';
import { getIntegumentaryByIdStrict } from '@/data/integumentaryMetadata';
import { getLymphaticByIdStrict } from '@/data/lymphaticMetadata';
import { getNeetMuscleByCatalogId } from '@/data/muscleNeetCatalog';
import { getNephronByIdStrict } from '@/data/nephronMetadata';
import { getNervousById } from '@/data/nervousMetadata';
import { getNeuronByIdStrict } from '@/data/neuronMetadata';
import { getReproductiveByIdStrict } from '@/data/reproductiveMetadata';
import { getRespiratoryById } from '@/data/respiratoryMetadata';
import { getUrinaryByIdStrict } from '@/data/urinaryMetadata';
import { getVesselById } from '@/data/vesselMetadata';
import { currentlyFound, openPanels } from '@/lib/showStructure';
import { allStructures, partsIn, type SystemId } from '@/lib/structures';
import { useAnatomyStore } from '@/store/useAnatomyStore';

const state = () => useAnatomyStore.getState();
const set = useAnatomyStore.setState;
const isOn = (system: string) => state().systems.find((s) => s.id === system)!.enabled;

/** Picks a search result. */
function show(system: SystemId, title: string) {
  const structure = allStructures().find((s) => s.system === system && s.title === title);
  assert.ok(structure, `no "${title}"`);
  state().showStructure(structure);
}

beforeEach(() => set(useAnatomyStore.getInitialState(), true));

test('switches on the body system and the region the part is in', () => {
  set({ visibleDigestiveRegions: ['pancreas'] });
  assert.ok(!isOn('digestive'));
  show('digestive', 'Stomach');
  assert.ok(isOn('digestive'));
  assert.deepEqual(state().visibleDigestiveRegions, ['pancreas', 'alimentary']);
  assert.ok(isOn('skeletal') && !isOn('nervous'), 'other systems stay as they were');
});

test('selects the part and opens its panel, and no other', () => {
  set({ selectedBoneId: 'femur_l', showBoneInfoPanel: true });
  show('digestive', 'Stomach');
  assert.equal(state().selectedDigestiveId, 'stomach');
  assert.ok(state().showDigestiveInfoPanel);
  assert.equal(state().selectedBoneId, null);
  assert.ok(!state().showBoneInfoPanel);
});

test('nerves: switches on the region and the kind of nerve', () => {
  set({ visibleNervousRegions: [], visibleNervousSubregions: [] });
  show('nervous', 'Cochlea (left)');
  assert.deepEqual(state().visibleNervousRegions, ['sense']);
  assert.deepEqual(state().visibleNervousSubregions, ['sense_ear']);
});

test('joints: switches on the joint and the kind of part', () => {
  set({ visibleArticularRegions: [], visibleArticularKinds: ['bursa'] });
  show('articular', 'Medial meniscus (right)');
  assert.deepEqual(state().visibleArticularRegions, ['knee']);
  assert.deepEqual(state().visibleArticularKinds, ['bursa', 'meniscus']);
});

test('switches to the sex that has the part, and only then', () => {
  show('reproductive', 'Uterus');
  assert.equal(state().gender, 'female');
  show('digestive', 'Stomach');
  show('reproductive', 'Reproductive system');
  assert.equal(state().gender, 'female');
  show('endocrine', 'Testis — left (endocrine role)');
  assert.equal(state().gender, 'male');
});

test('switches to a skin sample that has the part, and only then', () => {
  set({ skinSampleSite: 'thick' });
  show('integumentary', 'Hair follicle');
  assert.equal(state().skinSampleSite, 'thin');
  set({ skinSampleSite: 'scalp' });
  show('integumentary', 'Hair follicle');
  show('integumentary', 'Papillary dermis');
  assert.equal(state().skinSampleSite, 'scalp');
  show('integumentary', 'Pacinian corpuscle');
  assert.equal(state().skinSampleSite, 'thick');
});

test('opens the magnified neuron and the nephron for their parts', () => {
  show('neuron', 'Axon');
  assert.ok(isOn('nervous') && state().neuronInsetVisible);
  assert.equal(state().selectedNeuronId, 'axon');
  show('nephron', 'Glomerulus');
  assert.ok(isOn('urinary') && state().nephronInsetVisible);
  assert.equal(state().selectedNephronId, 'glomerulus');
});

test('brings the part back if it was hidden, also behind an isolated one', () => {
  set({ hiddenDigestiveIds: ['liver', 'stomach'], isolatedDigestiveId: 'liver' });
  show('digestive', 'Stomach');
  assert.deepEqual(state().hiddenDigestiveIds, ['liver']);
  assert.equal(state().isolatedDigestiveId, null);
});

test('brings the part back if something bigger that has it was hidden', () => {
  set({ hiddenNervousIds: ['cerebral_hemisphere', 'cerebellum'] });
  show('nervous', 'Angular gyrus (left)');
  assert.deepEqual(state().hiddenNervousIds, ['cerebellum']);
});

test('keeps the part isolated if it already was', () => {
  set({ isolatedDigestiveId: 'stomach', isolatedMuscleCatalogId: 'biceps_brachii' });
  show('digestive', 'Stomach');
  assert.equal(state().isolatedDigestiveId, 'stomach');
  show('muscular', 'Long head of biceps brachii (left)');
  assert.equal(state().isolatedMuscleCatalogId, 'biceps_brachii');
});

test('muscles: one shape opens the panel of its muscle', () => {
  show('muscular', 'Long head of biceps brachii (left)');
  assert.equal(state().selectedMuscleId, 'long_head_of_biceps_brachii_l');
  assert.equal(state().selectedMuscleCatalogId, 'biceps_brachii');
  show('muscular', 'Biceps brachii');
  assert.equal(state().selectedMuscleId, null);
  assert.equal(state().selectedMuscleCatalogId, 'biceps_brachii');
  assert.ok(state().showMuscleInfoPanel);
});

test('every structure with a description opens a panel that has it', () => {
  // How the panel of each system looks up what it shows.
  const inPanel: Record<SystemId, () => { id: string } | undefined> = {
    skeletal: () => getBoneById(state().selectedBoneId!),
    muscular: () => getNeetMuscleByCatalogId(state().selectedMuscleCatalogId!),
    cardiovascular: () => getVesselById(state().selectedVesselId!),
    respiratory: () => getRespiratoryById(state().selectedRespiratoryId!),
    digestive: () => getDigestiveById(state().selectedDigestiveId!),
    nervous: () => getNervousById(state().selectedNervousId!),
    neuron: () => getNeuronByIdStrict(state().selectedNeuronId!),
    lymphatic: () => getLymphaticByIdStrict(state().selectedLymphaticId!),
    urinary: () => getUrinaryByIdStrict(state().selectedUrinaryId!),
    nephron: () => getNephronByIdStrict(state().selectedNephronId!),
    reproductive: () => getReproductiveByIdStrict(state().selectedReproductiveId!),
    endocrine: () => getEndocrineByIdStrict(state().selectedEndocrineId!),
    integumentary: () => getIntegumentaryByIdStrict(state().selectedIntegumentaryId!),
    articular: () => getArticularByIdStrict(state().selectedArticularId!),
    fascia: () => getFasciaByIdStrict(state().selectedFasciaId!),
  };
  // Some cranial nerves have two entries: one for the right side, one for both.
  const about = (entry?: { id: string }) => entry?.id.replace(/_[lr]$/, '');
  const missing = allStructures().filter((structure) => {
    if (!structure.entry) return false;
    state().showStructure(structure);
    return about(inPanel[structure.system]()) !== about(structure.entry);
  });
  assert.deepEqual(missing.map(({ system, title }) => `${system}: ${title}`), []);
});

test('tells which details panels are open', () => {
  assert.deepEqual(openPanels(state()), []);
  show('neuron', 'Axon');
  assert.deepEqual(openPanels(state()), ['neuron']);
  // The panel of a system that is switched off does not show.
  set({ showUrinaryInfoPanel: true, showNephronInfoPanel: true });
  assert.deepEqual(openPanels(state()), ['neuron']);
  set({ systems: state().systems.map((s) => ({ ...s, enabled: true })), nephronInsetVisible: false });
  assert.deepEqual(openPanels(state()), ['neuron', 'urinary']);
  set({ nephronInsetVisible: true });
  assert.deepEqual(openPanels(state()), ['neuron', 'urinary', 'nephron']);
});

test('a whole organ is shown complete, without a panel', () => {
  set({ selectedVesselId: 'aortic_arch', showVesselInfoPanel: true, visibleCardiovascularRegions: [] });
  show('cardiovascular', 'Heart');
  assert.deepEqual(state().visibleCardiovascularRegions, ['heart']);
  assert.equal(state().selectedVesselId, null);
  assert.ok(!state().showVesselInfoPanel);
  assert.equal(currentlyFound(state())?.title, 'Heart');
});

test('makes room: closes the cut and explode views and the lesson list', () => {
  set({ explodeMode: true, showLearnPanel: true, activeCameraPreset: '2' });
  show('digestive', 'Stomach');
  assert.ok(!state().explodeMode && !state().showLearnPanel);
  assert.equal(state().activeCameraPreset, null);
});

test('a part counts as found until something else is picked', () => {
  show('digestive', 'Stomach');
  assert.equal(currentlyFound(state())?.title, 'Stomach');
  state().setSelectedBoneId('femur_l');
  assert.equal(currentlyFound(state()), null);

  show('digestive', 'Stomach');
  state().setSelectedDigestiveId(null);
  assert.equal(currentlyFound(state()), null);

  show('cardiovascular', 'Heart');
  state().triggerResetView();
  assert.equal(currentlyFound(state()), null);

  show('cardiovascular', 'Heart');
  state().setExplodeMode(true);
  assert.equal(currentlyFound(state()), null);
});

test('there is only something to wait for if the structure has a 3D part', () => {
  show('digestive', 'Stomach');
  assert.equal(state().locating, 'loading');
  show('nephron', 'Glomerulus');
  assert.equal(state().locating, null);
});

test('picking the same result again counts as a new find', () => {
  show('digestive', 'Stomach');
  const before = state().found;
  show('digestive', 'Stomach');
  assert.notEqual(state().found, before);
});

test('every part of every structure is switched on, even if all was off', () => {
  const regions = {
    skeletal: 'visibleBoneRegions', muscular: 'visibleMuscleRegions', cardiovascular: 'visibleCardiovascularRegions',
    respiratory: 'visibleRespiratoryRegions', digestive: 'visibleDigestiveRegions', nervous: 'visibleNervousRegions',
    lymphatic: 'visibleLymphaticRegions', urinary: 'visibleUrinaryRegions', reproductive: 'visibleReproductiveRegions',
    endocrine: 'visibleEndocrineRegions', integumentary: 'visibleIntegumentaryRegions',
    articular: 'visibleArticularRegions', fascia: 'visibleFasciaRegions',
  } as const;
  const allOff = {
    systems: state().systems.map((s) => ({ ...s, enabled: false })),
    ...Object.fromEntries(Object.values(regions).map((key) => [key, []])),
  };
  for (const structure of allStructures()) {
    const { system, parts, title } = structure;
    set(allOff);
    state().showStructure(structure);
    assert.equal(state().systems.filter((s) => s.enabled).length, 1, title);
    if (!(system in regions)) continue;
    const visible: string[] = state()[regions[system as keyof typeof regions]];
    const missing = parts.filter((id) => !visible.includes(partsIn(system).get(id)!.region!));
    assert.deepEqual(missing, [], title);
  }
});
