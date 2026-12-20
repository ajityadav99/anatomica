import { getNeetMuscleByMeshId } from '@/data/muscleNeetCatalog';
import type { AnatomyState } from '@/store/useAnatomyStore';
import { partsIn, partsInBody, partsOf, type Structure, type SystemId } from './structures';

/**
 * ANATOMICA — showing a search result
 *
 * Works out what to change in the app so that a structure can be seen: its
 * body system and region on, the right sex, nothing hiding it, and the part
 * itself selected so its panel opens.
 */

type Key = keyof AnatomyState;

/** Where the app keeps the state of each system. */
interface Slice {
  /** Its switch in the list of body systems. */
  system: string;
  selected: Key;
  panel: Key;
  /** Its switch, for a magnified sample. */
  inset?: Key;
  regions?: Key;
  hidden?: Key;
  isolated?: Key;
}

const SLICES: Record<SystemId, Slice> = {
  skeletal: {
    system: 'skeletal', selected: 'selectedBoneId', panel: 'showBoneInfoPanel', regions: 'visibleBoneRegions',
  },
  muscular: {
    system: 'muscular', selected: 'selectedMuscleCatalogId', panel: 'showMuscleInfoPanel', regions: 'visibleMuscleRegions',
    isolated: 'isolatedMuscleCatalogId',
  },
  cardiovascular: {
    system: 'cardiovascular', selected: 'selectedVesselId', panel: 'showVesselInfoPanel', regions: 'visibleCardiovascularRegions',
  },
  respiratory: {
    system: 'respiratory', selected: 'selectedRespiratoryId', panel: 'showRespiratoryInfoPanel', regions: 'visibleRespiratoryRegions',
    hidden: 'hiddenRespiratoryIds', isolated: 'isolatedRespiratoryId',
  },
  digestive: {
    system: 'digestive', selected: 'selectedDigestiveId', panel: 'showDigestiveInfoPanel', regions: 'visibleDigestiveRegions',
    hidden: 'hiddenDigestiveIds', isolated: 'isolatedDigestiveId',
  },
  nervous: {
    system: 'nervous', selected: 'selectedNervousId', panel: 'showNervousInfoPanel', regions: 'visibleNervousRegions',
    hidden: 'hiddenNervousIds', isolated: 'isolatedNervousId',
  },
  neuron: {
    system: 'nervous', selected: 'selectedNeuronId', panel: 'showNeuronInfoPanel', inset: 'neuronInsetVisible',
    hidden: 'hiddenNeuronIds', isolated: 'isolatedNeuronId',
  },
  lymphatic: {
    system: 'lymphatic', selected: 'selectedLymphaticId', panel: 'showLymphaticInfoPanel', regions: 'visibleLymphaticRegions',
    hidden: 'hiddenLymphaticIds', isolated: 'isolatedLymphaticId',
  },
  urinary: {
    system: 'urinary', selected: 'selectedUrinaryId', panel: 'showUrinaryInfoPanel', regions: 'visibleUrinaryRegions',
    hidden: 'hiddenUrinaryIds', isolated: 'isolatedUrinaryId',
  },
  nephron: {
    system: 'urinary', selected: 'selectedNephronId', panel: 'showNephronInfoPanel', inset: 'nephronInsetVisible',
    hidden: 'hiddenNephronIds', isolated: 'isolatedNephronId',
  },
  reproductive: {
    system: 'reproductive', selected: 'selectedReproductiveId', panel: 'showReproductiveInfoPanel', regions: 'visibleReproductiveRegions',
    hidden: 'hiddenReproductiveIds', isolated: 'isolatedReproductiveId',
  },
  endocrine: {
    system: 'endocrine', selected: 'selectedEndocrineId', panel: 'showEndocrineInfoPanel', regions: 'visibleEndocrineRegions',
    hidden: 'hiddenEndocrineIds', isolated: 'isolatedEndocrineId',
  },
  integumentary: {
    system: 'integumentary', selected: 'selectedIntegumentaryId', panel: 'showIntegumentaryInfoPanel', regions: 'visibleIntegumentaryRegions',
    hidden: 'hiddenIntegumentaryIds', isolated: 'isolatedIntegumentaryId',
  },
  articular: {
    system: 'articular', selected: 'selectedArticularId', panel: 'showArticularInfoPanel', regions: 'visibleArticularRegions',
    hidden: 'hiddenArticularIds', isolated: 'isolatedArticularId',
  },
  fascia: {
    system: 'fascia', selected: 'selectedFasciaId', panel: 'showFasciaInfoPanel', regions: 'visibleFasciaRegions',
    hidden: 'hiddenFasciaIds', isolated: 'isolatedFasciaId',
  },
};

/** The systems whose details panel is open. */
export function openPanels(state: AnatomyState): SystemId[] {
  return (Object.keys(SLICES) as SystemId[]).filter((id) => {
    const { system, panel, inset } = SLICES[id];
    const isOn = state.systems.some((s) => s.id === system && s.enabled) && (!inset || state[inset]);
    return isOn && state[panel];
  });
}

/** What was there, and what is new. */
const plus = <T>(had: readonly T[], more: readonly (T | null | undefined)[]): T[] =>
  [...new Set([...had, ...more.filter((one): one is T => one != null)])];

/** The ids that are selected once a structure is picked. */
function selectionFor({ system, id }: Structure): Partial<AnatomyState> {
  const selection: Record<string, string | boolean | null> = { selectedMuscleId: null };
  for (const slice of Object.values(SLICES)) selection[slice.selected] = null;
  const { selected } = SLICES[system];
  if (system === 'muscular' && id !== null && partsIn(system).has(id)) {
    // Its panel is about the whole muscle, also when one head is picked.
    selection.selectedMuscleId = id;
    selection[selected] = getNeetMuscleByMeshId(id)?.id ?? null;
  } else {
    selection[selected] = id;
  }
  return selection;
}

/** Everything that has to change to see a structure. */
export function showing(state: AnatomyState, structure: Structure): Partial<AnatomyState> {
  const slice = SLICES[structure.system];
  const parts = structure.parts.map((id) => partsIn(structure.system).get(id)!);
  const selection = selectionFor(structure);
  const change: Record<string, unknown> = {
    ...selection,
    systems: state.systems.map((s) => (s.id === slice.system ? { ...s, enabled: true } : s)),
  };
  for (const { selected, panel } of Object.values(SLICES)) {
    change[panel] = selection[selected] !== null;
  }

  if (slice.inset) change[slice.inset] = true;
  if (slice.regions) change[slice.regions] = plus(state[slice.regions] as string[], parts.map((part) => part.region));
  if (slice.hidden) {
    const hides = (id: string) => structure.parts.some((part) => partsOf(structure.system, id).has(part));
    change[slice.hidden] = (state[slice.hidden] as string[]).filter((id) => !hides(id));
  }
  if (slice.isolated) {
    const left = partsOf(structure.system, state[slice.isolated] as string | null);
    if (!structure.parts.every((id) => left.has(id))) change[slice.isolated] = null;
  }

  if (structure.system === 'nervous') {
    change.visibleNervousSubregions = plus(state.visibleNervousSubregions, parts.map((part) => part.subregion));
  }
  if (structure.system === 'articular') {
    change.visibleArticularKinds = plus(state.visibleArticularKinds, parts.map((part) => part.kind));
  }

  // Switch to a body or a skin sample that has the part, if this one has nothing of it.
  if (parts.length > 0 && partsInBody(structure, state).length === 0) {
    const { gender, skin } = parts[0];
    if (gender) change.gender = gender;
    if (skin) change.skinSampleSite = skin[0];
  }
  return change;
}

/** The last search result, as long as nothing else has been picked since. */
export function currentlyFound(state: AnatomyState): Structure | null {
  if (!state.found) return null;
  const selection = Object.entries(selectionFor(state.found));
  return selection.every(([key, id]) => state[key as Key] === id) ? state.found : null;
}
