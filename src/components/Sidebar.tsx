'use client';

import { useMemo } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import type { NervousSubregion } from '@/store/useAnatomyStore';
import { ALL_BONES, getBonesByRegion, searchBones, REGION_NAMES, type BoneRegion } from '@/data/boneMetadata';
import {
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Bone,
} from 'lucide-react';

/** Group bones by subRegion within a region */
function groupBonesBySubRegion(region: BoneRegion) {
  const bones = getBonesByRegion(region);
  const groups: Record<string, typeof bones> = {};
  for (const bone of bones) {
    const key = bone.subRegion;
    if (!groups[key]) groups[key] = [];
    groups[key].push(bone);
  }
  return groups;
}

export default function Sidebar() {
  const sidebarOpen = useAnatomyStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAnatomyStore((s) => s.setSidebarOpen);
  const systems = useAnatomyStore((s) => s.systems);
  const toggleSystem = useAnatomyStore((s) => s.toggleSystem);
  const expandedSystems = useAnatomyStore((s) => s.expandedSystems);
  const toggleExpanded = useAnatomyStore((s) => s.toggleExpanded);
  const searchQuery = useAnatomyStore((s) => s.searchQuery);
  const selectedBoneId = useAnatomyStore((s) => s.selectedBoneId);
  const setSelectedBoneId = useAnatomyStore((s) => s.setSelectedBoneId);
  const visibleBoneRegions = useAnatomyStore((s) => s.visibleBoneRegions);
  const toggleBoneRegion = useAnatomyStore((s) => s.toggleBoneRegion);
  const visibleMuscleRegions = useAnatomyStore((s) => s.visibleMuscleRegions);
  const toggleMuscleRegion = useAnatomyStore((s) => s.toggleMuscleRegion);
  const visibleCardiovascularRegions = useAnatomyStore(
    (s) => s.visibleCardiovascularRegions,
  );
  const toggleCardiovascularRegion = useAnatomyStore(
    (s) => s.toggleCardiovascularRegion,
  );
  const setShowVesselInfoPanel = useAnatomyStore(
    (s) => s.setShowVesselInfoPanel,
  );
  const visibleRespiratoryRegions = useAnatomyStore(
    (s) => s.visibleRespiratoryRegions,
  );
  const toggleRespiratoryRegion = useAnatomyStore(
    (s) => s.toggleRespiratoryRegion,
  );
  const setShowRespiratoryInfoPanel = useAnatomyStore(
    (s) => s.setShowRespiratoryInfoPanel,
  );
  const visibleDigestiveRegions = useAnatomyStore(
    (s) => s.visibleDigestiveRegions,
  );
  const toggleDigestiveRegion = useAnatomyStore(
    (s) => s.toggleDigestiveRegion,
  );
  const setShowDigestiveInfoPanel = useAnatomyStore(
    (s) => s.setShowDigestiveInfoPanel,
  );
  const visibleNervousRegions = useAnatomyStore(
    (s) => s.visibleNervousRegions,
  );
  const toggleNervousRegion = useAnatomyStore(
    (s) => s.toggleNervousRegion,
  );
  const visibleNervousSubregions = useAnatomyStore(
    (s) => s.visibleNervousSubregions,
  );
  const toggleNervousSubregion = useAnatomyStore(
    (s) => s.toggleNervousSubregion,
  );
  const visibleLymphaticRegions = useAnatomyStore(
    (s) => s.visibleLymphaticRegions,
  );
  const toggleLymphaticRegion = useAnatomyStore(
    (s) => s.toggleLymphaticRegion,
  );
  const setShowLymphaticInfoPanel = useAnatomyStore(
    (s) => s.setShowLymphaticInfoPanel,
  );
  const visibleUrinaryRegions = useAnatomyStore(
    (s) => s.visibleUrinaryRegions,
  );
  const toggleUrinaryRegion = useAnatomyStore(
    (s) => s.toggleUrinaryRegion,
  );
  const setShowUrinaryInfoPanel = useAnatomyStore(
    (s) => s.setShowUrinaryInfoPanel,
  );
  const ureterPeristalsisEnabled = useAnatomyStore(
    (s) => s.ureterPeristalsisEnabled,
  );
  const toggleUreterPeristalsis = useAnatomyStore(
    (s) => s.toggleUreterPeristalsis,
  );
  // Phase 16: nephron histology inset toggle (sits beside body when
  // urinary system is on).
  const nephronInsetVisible = useAnatomyStore((s) => s.nephronInsetVisible);
  const toggleNephronInset = useAnatomyStore((s) => s.toggleNephronInset);
  const setShowNephronInfoPanel = useAnatomyStore(
    (s) => s.setShowNephronInfoPanel,
  );
  // Phase 16: neuron + synapse histology inset toggle (sits beside body
  // when nervous system is on).
  const neuronInsetVisible = useAnatomyStore((s) => s.neuronInsetVisible);
  const toggleNeuronInset = useAnatomyStore((s) => s.toggleNeuronInset);
  const setShowNeuronInfoPanel = useAnatomyStore(
    (s) => s.setShowNeuronInfoPanel,
  );
  // Phase 17: alveolar gas-exchange inset toggle (sits left of body when the
  // respiratory system is on).
  const alveolarInsetVisible = useAnatomyStore((s) => s.alveolarInsetVisible);
  const toggleAlveolarInset = useAnatomyStore((s) => s.toggleAlveolarInset);
  const visibleReproductiveRegions = useAnatomyStore(
    (s) => s.visibleReproductiveRegions,
  );
  const toggleReproductiveRegion = useAnatomyStore(
    (s) => s.toggleReproductiveRegion,
  );
  const setShowReproductiveInfoPanel = useAnatomyStore(
    (s) => s.setShowReproductiveInfoPanel,
  );
  const visibleEndocrineRegions = useAnatomyStore(
    (s) => s.visibleEndocrineRegions,
  );
  const toggleEndocrineRegion = useAnatomyStore(
    (s) => s.toggleEndocrineRegion,
  );
  const setShowEndocrineInfoPanel = useAnatomyStore(
    (s) => s.setShowEndocrineInfoPanel,
  );
  const visibleIntegumentaryRegions = useAnatomyStore(
    (s) => s.visibleIntegumentaryRegions,
  );
  const toggleIntegumentaryRegion = useAnatomyStore(
    (s) => s.toggleIntegumentaryRegion,
  );
  const setShowIntegumentaryInfoPanel = useAnatomyStore(
    (s) => s.setShowIntegumentaryInfoPanel,
  );
  const skinSampleSite = useAnatomyStore((s) => s.skinSampleSite);
  const setSkinSampleSite = useAnatomyStore((s) => s.setSkinSampleSite);
  const sweatPulseEnabled = useAnatomyStore((s) => s.sweatPulseEnabled);
  const toggleSweatPulse = useAnatomyStore((s) => s.toggleSweatPulse);
  const visibleArticularRegions = useAnatomyStore(
    (s) => s.visibleArticularRegions,
  );
  const toggleArticularRegion = useAnatomyStore(
    (s) => s.toggleArticularRegion,
  );
  const setShowArticularInfoPanel = useAnatomyStore(
    (s) => s.setShowArticularInfoPanel,
  );
  const visibleFasciaRegions = useAnatomyStore((s) => s.visibleFasciaRegions);
  const toggleFasciaRegion = useAnatomyStore((s) => s.toggleFasciaRegion);
  const setShowFasciaInfoPanel = useAnatomyStore((s) => s.setShowFasciaInfoPanel);
  const fasciaSampleLimb = useAnatomyStore((s) => s.fasciaSampleLimb);
  const setFasciaSampleLimb = useAnatomyStore((s) => s.setFasciaSampleLimb);
  const gender = useAnatomyStore((s) => s.gender);

  // UI ids on the muscular system's children map to MuscleRegion keys in
  // `visibleMuscleRegions` by stripping the `_muscles` suffix. Keeping the
  // child id distinct from the region key avoids collisions with the
  // skeletal system which reuses `upper_limb` / `lower_limb` / etc.
  const MUSCLE_CHILD_TO_REGION: Record<string, string> = {
    head_neck_muscles: 'head_neck',
    trunk_muscles: 'trunk',
    upper_limb_muscles: 'upper_limb',
    lower_limb_muscles: 'lower_limb',
  };

  // Respiratory child ids in the systems tree map to the
  // `visibleRespiratoryRegions` keys via this table. Keeping the child
  // id distinct from the region key avoids collisions with skeletal /
  // cardiovascular which reuse `lungs`-adjacent words.
  const RESP_CHILD_TO_REGION: Record<string, 'upper' | 'lower' | 'lungs'> = {
    upper_resp: 'upper',
    lower_resp: 'lower',
    lungs: 'lungs',
  };

  // Digestive child ids in the systems tree map to the
  // `visibleDigestiveRegions` keys via this table. Child ids
  // (`alimentary` / `liver_gb` / `pancreas`) stay user-friendly while
  // the region keys (`alimentary` / `hepatobiliary` / `pancreas`) match
  // the preprocessor's GLB partition.
  const DIGESTIVE_CHILD_TO_REGION: Record<string, 'alimentary' | 'hepatobiliary' | 'pancreas'> = {
    alimentary: 'alimentary',
    liver_gb: 'hepatobiliary',
    pancreas: 'pancreas',
  };

  // Nervous-system child ids (cns / cranial_nerves / pns / special_senses)
  // map to the `visibleNervousRegions` keys (central / cranial /
  // peripheral / sense). Each region row has its own expansion that
  // shows the sub-toggle list defined in NERVOUS_SUBTOGGLES below.
  const NERVOUS_CHILD_TO_REGION: Record<
    string,
    'central' | 'cranial' | 'peripheral' | 'sense'
  > = {
    cns: 'central',
    cranial_nerves: 'cranial',
    pns: 'peripheral',
    special_senses: 'sense',
  };

  // Per-region sub-toggle lists. Each entry is a (key, label) pair —
  // `key` is the NervousSubregion store key, `label` is what shows in
  // the sidebar. Cranial nerves have no sub-toggles in the coarse
  // hierarchy the user signed off on; the array is empty so the region
  // row renders without an expand-arrow.
  const NERVOUS_SUBTOGGLES: Record<
    'central' | 'cranial' | 'peripheral' | 'sense',
    Array<{ key: NervousSubregion; label: string }>
  > = {
    central: [
      { key: 'cns_brain',    label: 'Brain' },
      { key: 'cns_cord',     label: 'Spinal cord' },
      { key: 'cns_meninges', label: 'Meninges & ventricles' },
    ],
    cranial: [],
    peripheral: [
      { key: 'pns_spinal_nerves', label: 'Spinal nerves' },
      { key: 'pns_plexuses',      label: 'Plexuses' },
      { key: 'pns_autonomic',     label: 'Autonomic chain' },
      { key: 'pns_ganglia',       label: 'Ganglia & roots' },
    ],
    sense: [
      { key: 'sense_eye', label: 'Eye' },
      { key: 'sense_ear', label: 'Ear' },
    ],
  };

  // Lymphatic child ids map to `visibleLymphaticRegions` keys.
  const LYMPHATIC_CHILD_TO_REGION: Record<string, 'organs' | 'nodes' | 'vessels'> = {
    lymph_organs:   'organs',
    lymph_nodes:    'nodes',
    lymph_vessels:  'vessels',
  };

  // Urinary child ids already match the `visibleUrinaryRegions` keys
  // (`kidneys` / `ureters` / `bladder`) — the preprocessor partitions
  // the GLBs on exactly these names, so no mapping table is needed.
  const URINARY_CHILD_TO_REGION: Record<string, 'kidneys' | 'ureters' | 'bladder'> = {
    kidneys: 'kidneys',
    ureters: 'ureters',
    bladder: 'bladder',
  };

  // Reproductive system — unlike the other systems, the `systems` tree's
  // children (`male_repro` / `female_repro`) describe a *gender* axis,
  // not the GLB regional partition. The 3-D model is partitioned into
  // gonads / ducts / external for male and uterine / tubes_ovaries / vaginal
  // for female, so the sidebar renders the appropriate three-region toggle
  // set based on the current gender flag (see the reproductive branch
  // below for the actual inlined arrays).

  // Endocrine system — like reproductive, the `systems` tree's children
  // describe the GLB regional partition directly. Each region groups the
  // glands that sit in that body region:
  //   cranial  — hypothalamus + anterior/posterior pituitary + pineal
  //   cervical — thyroid + four parathyroids
  //   thoracic — thymus (both lobes)
  //   abdominal — adrenals + pancreas (islets) + testes (male-only)
  const ENDOCRINE_REGIONS: Array<{
    key: 'cranial' | 'cervical' | 'thoracic' | 'abdominal';
    label: string;
  }> = [
    { key: 'cranial',   label: 'Hypothalamus, Pituitary & Pineal' },
    { key: 'cervical',  label: 'Thyroid & Parathyroids' },
    { key: 'thoracic',  label: 'Thymus' },
    { key: 'abdominal', label: 'Adrenals, Pancreas & Gonads' },
  ];

  // Integumentary system — five region toggles for the five layers /
  // groups of the magnified cross-section block. Unlike most other
  // systems these are not driven by `system.children` (the children are
  // the broader "Skin Layers / Appendages / Sensory" grouping). The
  // five granular toggles let the user hide e.g. just the epidermis to
  // expose the dermal papillae, or just the appendages to focus on the
  // layer stack alone.
  const INTEGUMENTARY_REGIONS: Array<{
    key: 'epidermis' | 'dermis' | 'hypodermis' | 'appendages' | 'sensory';
    label: string;
  }> = [
    { key: 'epidermis',  label: 'Epidermis (5 sub-layers)' },
    { key: 'dermis',     label: 'Dermis (papillary + reticular)' },
    { key: 'hypodermis', label: 'Hypodermis (subcutaneous fat)' },
    { key: 'appendages', label: 'Appendages & blood vessels' },
    { key: 'sensory',    label: 'Sensory receptors' },
  ];

  // Skin sample site presets for the magnified cross-section. Driven by
  // `skinSampleSite` store slice; consumed by IntegumentarySystem.tsx.
  const SKIN_SITES: Array<{
    key: 'thick' | 'thin' | 'scalp';
    label: string;
  }> = [
    { key: 'thick', label: 'Thick (palm)' },
    { key: 'thin',  label: 'Thin (trunk)' },
    { key: 'scalp', label: 'Scalp' },
  ];

  // Articular system regions — 9 buckets matching the renderer's
  // `classifyArticularRegion`. Source files cover the limbs and pelvic
  // girdle; axial joints (spine sutures, costal joints) aren't yet in
  // the downstream GLBs from Open3Dmodel.
  const ARTICULAR_REGIONS: Array<{
    key:
      | 'shoulder' | 'elbow' | 'wrist' | 'hand' | 'pelvis'
      | 'hip' | 'knee' | 'ankle' | 'foot';
    label: string;
  }> = [
    { key: 'shoulder', label: 'Shoulder' },
    { key: 'elbow',    label: 'Elbow' },
    { key: 'wrist',    label: 'Wrist' },
    { key: 'hand',     label: 'Hand & fingers' },
    { key: 'pelvis',   label: 'Pelvic girdle' },
    { key: 'hip',      label: 'Hip' },
    { key: 'knee',     label: 'Knee' },
    { key: 'ankle',    label: 'Ankle' },
    { key: 'foot',     label: 'Foot & toes' },
  ];

  // Search results
  const searchResults = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) return null;
    return searchBones(searchQuery).slice(0, 20);
  }, [searchQuery]);

  const builtCount = systems.filter((s) => s.built).length;

  if (!sidebarOpen) {
    return (
      <button
        onClick={() => setSidebarOpen(true)}
        className="absolute left-0 top-16 z-30 bg-[#111827]/90 border border-[#1e293b] rounded-r-lg p-2 hover:bg-[#1e293b] transition-colors"
        title="Open sidebar"
      >
        <PanelLeftOpen size={18} className="text-gray-400" />
      </button>
    );
  }

  return (
    <div className="w-72 h-full bg-[#111827]/95 backdrop-blur-sm border-r border-[#1e293b] flex flex-col z-20 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e293b]">
        <div>
          <h2 className="text-sm font-semibold text-white tracking-wide">ORGAN SYSTEMS</h2>
          <p className="text-[10px] text-gray-500 mt-0.5">Human Body Atlas</p>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="text-gray-400 hover:text-white transition-colors p-1"
          title="Close sidebar"
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      {/* Search results overlay */}
      {searchResults && (
        <div className="border-b border-[#1e293b] max-h-64 overflow-y-auto">
          <div className="px-3 py-2 text-[10px] text-gray-500 uppercase tracking-wider">
            Search Results ({searchResults.length})
          </div>
          {searchResults.length === 0 ? (
            <p className="px-3 py-2 text-xs text-gray-600">No bones found</p>
          ) : (
            searchResults.map((bone) => (
              <button
                key={bone.id}
                onClick={() => setSelectedBoneId(bone.id)}
                className={`w-full text-left px-3 py-2 text-xs hover:bg-[#1e293b]/60 transition-colors flex items-center gap-2 ${
                  selectedBoneId === bone.id ? 'bg-cyan-500/10 text-cyan-300' : 'text-gray-300'
                }`}
              >
                <Bone size={10} className="text-gray-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="truncate">{bone.name}</p>
                  <p className="text-[10px] text-gray-500 italic truncate">{bone.latin}</p>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* System tree */}
      <div className="flex-1 overflow-y-auto py-2 scrollbar-thin">
        {systems.map((system) => (
          <div key={system.id} className="px-2 mb-0.5">
            {/* System header row */}
            <div className="flex items-center group rounded-lg hover:bg-[#1e293b]/60 transition-colors">
              {/* Expand/collapse */}
              <button
                onClick={() => toggleExpanded(system.id)}
                className="p-2 text-gray-500 hover:text-gray-300"
              >
                {expandedSystems.includes(system.id) ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>

              {/* System name */}
              <span
                className={`flex-1 text-sm py-2 cursor-pointer ${
                  system.built
                    ? system.enabled
                      ? 'text-cyan-400 font-medium'
                      : 'text-gray-300'
                    : 'text-gray-500'
                }`}
                onClick={() => toggleExpanded(system.id)}
              >
                {system.name}
              </span>

              {/* Visibility toggle / Lock */}
              {system.built ? (
                <button
                  onClick={() => toggleSystem(system.id)}
                  className="p-2 text-gray-500 hover:text-gray-300 transition-colors"
                  title={system.enabled ? 'Hide system' : 'Show system'}
                >
                  {system.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              ) : (
                <span className="p-2 text-gray-600" title="Not yet built">
                  <Lock size={14} />
                </span>
              )}
            </div>

            {/* Children — for skeletal system, show bone regions with actual bones */}
            {expandedSystems.includes(system.id) && (
              <div className="ml-6 border-l border-[#1e293b] pl-3 pb-1">
                {system.id === 'skeletal' && system.built ? (
                  // Render skeletal sub-regions with clickable bones
                  system.children.map((child) => {
                    const regionKey = child.id as BoneRegion;
                    const isRegionVisible = visibleBoneRegions.includes(regionKey);
                    const isExpanded = expandedSystems.includes(`bone_${child.id}`);
                    const regionBones = getBonesByRegion(regionKey);

                    return (
                      <div key={child.id}>
                        <div className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors">
                          <button
                            onClick={() => toggleExpanded(`bone_${child.id}`)}
                            className="p-0.5 text-gray-600 hover:text-gray-400"
                          >
                            {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
                          </button>
                          <span
                            className={`flex-1 text-xs cursor-pointer ${isRegionVisible ? 'text-gray-200' : 'text-gray-600'}`}
                            onClick={() => toggleExpanded(`bone_${child.id}`)}
                          >
                            {child.name}
                            <span className="text-[10px] text-gray-600 ml-1">({regionBones.length})</span>
                          </span>
                          <button
                            onClick={() => toggleBoneRegion(regionKey)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>

                        {/* Individual bones in this region */}
                        {isExpanded && (
                          <div className="ml-4 border-l border-[#1e293b]/50 pl-2 py-0.5">
                            {regionBones.map((bone) => (
                              <button
                                key={bone.id}
                                onClick={() => setSelectedBoneId(selectedBoneId === bone.id ? null : bone.id)}
                                className={`w-full text-left flex items-center py-1 px-1.5 rounded text-[11px] transition-colors ${
                                  selectedBoneId === bone.id
                                    ? 'bg-cyan-500/15 text-cyan-300'
                                    : 'text-gray-500 hover:bg-[#1e293b]/30 hover:text-gray-300'
                                }`}
                              >
                                <span
                                  className={`w-1 h-1 rounded-full mr-1.5 flex-shrink-0 ${
                                    selectedBoneId === bone.id ? 'bg-cyan-400' : 'bg-gray-700'
                                  }`}
                                />
                                <span className="truncate">{bone.name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : system.id === 'cardiovascular' && system.built ? (
                  // Cardiovascular system — heart / arteries / veins child
                  // toggles drive `visibleCardiovascularRegions`. Child ids
                  // already match the region keys (`heart`, `arteries`,
                  // `veins`) so no mapping needed. A small "Browse all"
                  // link surfaces the VesselInfoPanel even when no vessel
                  // is selected.
                  <>
                    {system.children.map((child) => {
                      const regionKey = child.id as
                        | 'heart'
                        | 'arteries'
                        | 'veins';
                      const isRegionVisible =
                        visibleCardiovascularRegions.includes(regionKey);
                      return (
                        <div
                          key={child.id}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${
                              isRegionVisible
                                ? regionKey === 'veins'
                                  ? 'bg-blue-400'
                                  : 'bg-rose-400'
                                : 'bg-gray-700'
                            }`}
                          />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => toggleCardiovascularRegion(regionKey)}
                          >
                            {child.name}
                          </span>
                          <button
                            onClick={() => toggleCardiovascularRegion(regionKey)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => setShowVesselInfoPanel(true)}
                      className="mt-1 ml-1 text-[10px] text-rose-400/80 hover:text-rose-300 transition-colors"
                    >
                      Browse vessels →
                    </button>
                  </>
                ) : system.id === 'respiratory' && system.built ? (
                  // Respiratory system — upper / lower / lungs child
                  // toggles drive `visibleRespiratoryRegions`. Child ids
                  // are mapped via RESP_CHILD_TO_REGION (the child ids
                  // are `upper_resp` / `lower_resp` / `lungs`, while the
                  // region keys are the shorter `upper` / `lower` /
                  // `lungs`). A small "Browse all" link surfaces the
                  // RespiratoryInfoPanel even when no part is selected.
                  <>
                    {system.children.map((child) => {
                      const regionKey = RESP_CHILD_TO_REGION[child.id];
                      const isRegionVisible = regionKey
                        ? visibleRespiratoryRegions.includes(regionKey)
                        : false;
                      return (
                        <div
                          key={child.id}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${
                              isRegionVisible
                                ? regionKey === 'lungs'
                                  ? 'bg-amber-400'
                                  : 'bg-rose-400'
                                : 'bg-gray-700'
                            }`}
                          />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => regionKey && toggleRespiratoryRegion(regionKey)}
                          >
                            {child.name}
                          </span>
                          <button
                            onClick={() => regionKey && toggleRespiratoryRegion(regionKey)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => setShowRespiratoryInfoPanel(true)}
                      className="mt-1 ml-1 text-[10px] text-rose-400/80 hover:text-rose-300 transition-colors"
                    >
                      Browse respiratory →
                    </button>
                    {/* Phase 17: Alveolar–capillary gas-exchange inset.
                        Opens the magnified O₂/CO₂ interface beside the body.
                        The exchange animation itself rides the Breathe
                        toggle; this just shows/hides the magnified view. */}
                    <button
                      onClick={() => toggleAlveolarInset()}
                      className={`mt-1 ml-1 flex items-center gap-1.5 text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                        alveolarInsetVisible
                          ? 'text-cyan-200 bg-cyan-500/15 border-cyan-500/30 hover:bg-cyan-500/25'
                          : 'text-gray-500 bg-[#0d1525] border-[#2a3a50] hover:text-gray-300'
                      }`}
                      title="Show the magnified alveolar–capillary interface — where O₂/CO₂ exchange happens"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          alveolarInsetVisible ? 'bg-cyan-300' : 'bg-gray-700'
                        }`}
                      />
                      Gas exchange inset: {alveolarInsetVisible ? 'On' : 'Off'}
                    </button>
                  </>
                ) : system.id === 'digestive' && system.built ? (
                  // Digestive system — alimentary / hepatobiliary /
                  // pancreas child toggles drive `visibleDigestiveRegions`.
                  // Child ids are mapped via DIGESTIVE_CHILD_TO_REGION
                  // (the child id `liver_gb` shows as "Liver &
                  // Gallbladder" but the region key is `hepatobiliary`).
                  // A small "Browse all" link surfaces the
                  // DigestiveInfoPanel even when no part is selected.
                  <>
                    {system.children.map((child) => {
                      const regionKey = DIGESTIVE_CHILD_TO_REGION[child.id];
                      const isRegionVisible = regionKey
                        ? visibleDigestiveRegions.includes(regionKey)
                        : false;
                      return (
                        <div
                          key={child.id}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${
                              isRegionVisible
                                ? regionKey === 'hepatobiliary'
                                  ? 'bg-rose-400'
                                  : regionKey === 'pancreas'
                                    ? 'bg-orange-400'
                                    : 'bg-amber-400'
                                : 'bg-gray-700'
                            }`}
                          />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => regionKey && toggleDigestiveRegion(regionKey)}
                          >
                            {child.name}
                          </span>
                          <button
                            onClick={() => regionKey && toggleDigestiveRegion(regionKey)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => setShowDigestiveInfoPanel(true)}
                      className="mt-1 ml-1 text-[10px] text-amber-400/80 hover:text-amber-300 transition-colors"
                    >
                      Browse digestive →
                    </button>
                  </>
                ) : system.id === 'nervous' && system.built ? (
                  // Nervous system — two-tier visibility hierarchy.
                  // Tier 1: the four region masters (CNS / Cranial /
                  //         Peripheral / Sense) drive `visibleNervousRegions`,
                  //         which gates whether the regional GLB renders
                  //         at all.
                  // Tier 2: nine sub-toggles (Brain / Cord / Meninges /
                  //         Spinal nerves / Plexuses / Autonomic chain /
                  //         Ganglia / Eye / Ear) drive
                  //         `visibleNervousSubregions`, which hides
                  //         specific anatomical units within an already-
                  //         visible region. Independent toggles
                  //         (mix-and-match) — clicking one doesn't
                  //         affect the others.
                  // Cranial Nerves has no Tier 2 toggles (its sub-array
                  // is empty), so its row renders without an
                  // expand-arrow and is gated by the region master alone.
                  <>
                    {system.children.map((child) => {
                      const regionKey = NERVOUS_CHILD_TO_REGION[child.id];
                      if (!regionKey) return null;
                      const isRegionVisible =
                        visibleNervousRegions.includes(regionKey);
                      const subToggles = NERVOUS_SUBTOGGLES[regionKey];
                      const hasSubToggles = subToggles.length > 0;
                      const isRegionExpanded =
                        expandedSystems.includes(`nervous_${regionKey}`);
                      return (
                        <div key={child.id}>
                          <div className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors">
                            {hasSubToggles ? (
                              <button
                                onClick={() =>
                                  toggleExpanded(`nervous_${regionKey}`)
                                }
                                className="p-0.5 text-gray-600 hover:text-gray-400"
                                title={
                                  isRegionExpanded
                                    ? 'Collapse'
                                    : 'Expand sub-toggles'
                                }
                              >
                                {isRegionExpanded ? (
                                  <ChevronDown size={10} />
                                ) : (
                                  <ChevronRight size={10} />
                                )}
                              </button>
                            ) : (
                              // Spacer so the row aligns with the
                              // chevron-bearing siblings.
                              <span className="w-[14px] h-[14px] inline-block" />
                            )}
                            <span
                              className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${
                                isRegionVisible
                                  ? regionKey === 'cranial'
                                    ? 'bg-amber-400'
                                    : regionKey === 'sense'
                                      ? 'bg-cyan-400'
                                      : 'bg-yellow-300'
                                  : 'bg-gray-700'
                              }`}
                            />
                            <span
                              className={`flex-1 text-xs cursor-pointer ${
                                isRegionVisible
                                  ? 'text-gray-200'
                                  : 'text-gray-600'
                              }`}
                              onClick={() => toggleNervousRegion(regionKey)}
                            >
                              {child.name}
                              {hasSubToggles && (
                                <span className="text-[10px] text-gray-600 ml-1">
                                  ({subToggles.length})
                                </span>
                              )}
                            </span>
                            <button
                              onClick={() => toggleNervousRegion(regionKey)}
                              className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                              title={
                                isRegionVisible
                                  ? 'Hide region'
                                  : 'Show region'
                              }
                            >
                              {isRegionVisible ? (
                                <Eye size={10} />
                              ) : (
                                <EyeOff size={10} />
                              )}
                            </button>
                          </div>

                          {/* Tier-2 sub-toggles — render only when the
                              region row is expanded AND the region itself
                              has sub-toggles. Hiding the row when the
                              region master is off would be misleading
                              (the user would think the sub-toggles
                              vanished), so we keep them rendered but
                              dim — clicking one still mutates the store
                              so the state is preserved when the region
                              master is flipped back on. */}
                          {hasSubToggles && isRegionExpanded && (
                            <div className="ml-4 border-l border-[#1e293b]/50 pl-2 py-0.5">
                              {subToggles.map(({ key, label }) => {
                                const isSubVisible =
                                  visibleNervousSubregions.includes(key);
                                return (
                                  <div
                                    key={key}
                                    className="flex items-center py-1 rounded hover:bg-[#1e293b]/30 transition-colors"
                                  >
                                    <span
                                      className={`w-1 h-1 rounded-full ml-1 mr-2 flex-shrink-0 ${
                                        isSubVisible && isRegionVisible
                                          ? 'bg-yellow-200'
                                          : 'bg-gray-700'
                                      }`}
                                    />
                                    <span
                                      className={`flex-1 text-[11px] cursor-pointer ${
                                        isSubVisible && isRegionVisible
                                          ? 'text-gray-300'
                                          : 'text-gray-600'
                                      }`}
                                      onClick={() =>
                                        toggleNervousSubregion(key)
                                      }
                                    >
                                      {label}
                                    </span>
                                    <button
                                      onClick={() =>
                                        toggleNervousSubregion(key)
                                      }
                                      className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                                      title={
                                        isSubVisible
                                          ? 'Hide'
                                          : 'Show'
                                      }
                                    >
                                      {isSubVisible ? (
                                        <Eye size={10} />
                                      ) : (
                                        <EyeOff size={10} />
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {/* Phase 16: Neuron + Synapse histology inset. Opens
                        the magnified inset (procedural geometry) AND its
                        InfoPanel. Action-potential animation toggle lives
                        inside the panel's toolbar. */}
                    <button
                      onClick={() => {
                        toggleNeuronInset();
                        if (!neuronInsetVisible) setShowNeuronInfoPanel(true);
                      }}
                      className={`mt-1 ml-1 flex items-center gap-1.5 text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                        neuronInsetVisible
                          ? 'text-purple-200 bg-purple-500/15 border-purple-500/30 hover:bg-purple-500/25'
                          : 'text-gray-500 bg-[#0d1525] border-[#2a3a50] hover:text-gray-300'
                      }`}
                      title="Show the magnified neuron + synapse — functional unit of the nervous system"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          neuronInsetVisible ? 'bg-purple-300' : 'bg-gray-700'
                        }`}
                      />
                      Neuron + synapse: {neuronInsetVisible ? 'On' : 'Off'}
                    </button>
                  </>
                ) : system.id === 'lymphatic' && system.built ? (
                  // Lymphatic system — three region toggles (organs / nodes / vessels)
                  // drive `visibleLymphaticRegions`. The header badges show the
                  // educational primary/secondary classification for quick reference.
                  <>
                    {/* Primary / Secondary classification badges */}
                    <div className="flex gap-1 mt-0.5 mb-1.5 ml-1 flex-wrap">
                      <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-green-900/50 text-green-300 border border-green-800/60">
                        Primary: Thymus · Bone Marrow
                      </span>
                      <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-emerald-900/40 text-emerald-300 border border-emerald-800/50">
                        Secondary: Spleen · Nodes · Tonsils
                      </span>
                    </div>

                    {system.children.map((child) => {
                      const regionKey = LYMPHATIC_CHILD_TO_REGION[child.id];
                      const isRegionVisible = regionKey
                        ? visibleLymphaticRegions.includes(regionKey)
                        : false;
                      const dotColor = isRegionVisible
                        ? regionKey === 'organs'
                          ? 'bg-green-400'
                          : regionKey === 'nodes'
                            ? 'bg-emerald-300'
                            : 'bg-teal-300'
                        : 'bg-gray-700';
                      return (
                        <div
                          key={child.id}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${dotColor}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => regionKey && toggleLymphaticRegion(regionKey)}
                          >
                            {child.name}
                          </span>
                          <button
                            onClick={() => regionKey && toggleLymphaticRegion(regionKey)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => setShowLymphaticInfoPanel(true)}
                      className="mt-1 ml-1 text-[10px] text-green-400/80 hover:text-green-300 transition-colors"
                    >
                      Browse lymphatic →
                    </button>
                  </>
                ) : system.id === 'urinary' && system.built ? (
                  // Urinary system — kidneys / ureters / bladder child
                  // toggles drive `visibleUrinaryRegions`. Child ids
                  // already match the region keys (see
                  // URINARY_CHILD_TO_REGION). A peristalsis toggle row
                  // mirrors the heartbeat / breathing flags of the other
                  // systems, and a "Browse all" link surfaces the
                  // UrinaryInfoPanel even when no part is selected.
                  <>
                    {system.children.map((child) => {
                      const regionKey = URINARY_CHILD_TO_REGION[child.id];
                      const isRegionVisible = regionKey
                        ? visibleUrinaryRegions.includes(regionKey)
                        : false;
                      const dotColor = isRegionVisible
                        ? regionKey === 'kidneys'
                          ? 'bg-amber-400'
                          : regionKey === 'ureters'
                            ? 'bg-orange-300'
                            : 'bg-yellow-300'
                        : 'bg-gray-700';
                      return (
                        <div
                          key={child.id}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${dotColor}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => regionKey && toggleUrinaryRegion(regionKey)}
                          >
                            {child.name}
                          </span>
                          <button
                            onClick={() => regionKey && toggleUrinaryRegion(regionKey)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    {/* Ureteric peristalsis animation toggle */}
                    <button
                      onClick={() => toggleUreterPeristalsis()}
                      className={`mt-1 ml-1 flex items-center gap-1.5 text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                        ureterPeristalsisEnabled
                          ? 'text-amber-200 bg-amber-500/15 border-amber-500/30 hover:bg-amber-500/25'
                          : 'text-gray-500 bg-[#0d1525] border-[#2a3a50] hover:text-gray-300'
                      }`}
                      title="Toggle the slow peristaltic pulse on the ureters"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          ureterPeristalsisEnabled ? 'bg-amber-300' : 'bg-gray-700'
                        }`}
                      />
                      Ureter peristalsis: {ureterPeristalsisEnabled ? 'On' : 'Off'}
                    </button>
                    {/* Phase 16: Nephron histology inset toggle. Opening
                        the inset auto-opens its InfoPanel so the user
                        knows where to look on the right edge. */}
                    <button
                      onClick={() => {
                        toggleNephronInset();
                        // If we're about to turn the inset ON, surface the
                        // info panel too. The InfoPanel itself short-circuits
                        // to null while the inset is hidden, so this is
                        // safe to set unconditionally.
                        if (!nephronInsetVisible) setShowNephronInfoPanel(true);
                      }}
                      className={`mt-1 ml-1 flex items-center gap-1.5 text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                        nephronInsetVisible
                          ? 'text-amber-200 bg-amber-500/15 border-amber-500/30 hover:bg-amber-500/25'
                          : 'text-gray-500 bg-[#0d1525] border-[#2a3a50] hover:text-gray-300'
                      }`}
                      title="Show the magnified nephron — functional unit of the kidney"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          nephronInsetVisible ? 'bg-amber-300' : 'bg-gray-700'
                        }`}
                      />
                      Nephron inset: {nephronInsetVisible ? 'On' : 'Off'}
                    </button>
                    <button
                      onClick={() => setShowUrinaryInfoPanel(true)}
                      className="mt-1 ml-1 block text-[10px] text-amber-400/80 hover:text-amber-300 transition-colors"
                    >
                      Browse urinary →
                    </button>
                  </>
                ) : system.id === 'reproductive' && system.built ? (
                  // Reproductive system — sex-aware sub-toggles.
                  // Male body: gonads / ducts / external (Z-Anatomy source).
                  // Female body (Phase 14): uterine / tubes_ovaries / vaginal
                  //   (procedural geometry — see FemaleReproductiveSystem.tsx).
                  // The InfoPanel browse list shows the catalogue for both
                  // sexes regardless of the gender toggle so users can
                  // study either side without flipping.
                  <>
                    {(gender === 'male' ? (
                      ([
                        { key: 'gonads' as const,   label: 'Gonads',             dot: 'bg-sky-400' },
                        { key: 'ducts' as const,    label: 'Ducts & Glands',     dot: 'bg-indigo-300' },
                        { key: 'external' as const, label: 'External Genitalia', dot: 'bg-violet-300' },
                      ])
                    ) : (
                      ([
                        { key: 'uterine' as const,       label: 'Uterus & Cervix',   dot: 'bg-rose-300' },
                        { key: 'tubes_ovaries' as const, label: 'Tubes & Ovaries',   dot: 'bg-pink-300' },
                        { key: 'vaginal' as const,       label: 'Vagina',            dot: 'bg-fuchsia-300' },
                      ])
                    )).map(({ key, label, dot }) => {
                      const isRegionVisible = visibleReproductiveRegions.includes(key);
                      const dotColor = isRegionVisible ? dot : 'bg-gray-700';
                      return (
                        <div
                          key={key}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${dotColor}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => toggleReproductiveRegion(key)}
                          >
                            {label}
                          </span>
                          <button
                            onClick={() => toggleReproductiveRegion(key)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <p className="text-[10px] text-fuchsia-300/60 leading-snug ml-1 mt-1">
                      {gender === 'male'
                        ? 'Switch the gender toggle to see the female anatomy.'
                        : 'Female geometry: Maastricht 3D Female Pelvis (Visible Human histology). CC BY-NC-SA — keeps Anatomica non-commercial.'}
                    </p>
                    <button
                      onClick={() => setShowReproductiveInfoPanel(true)}
                      className="mt-1 ml-1 block text-[10px] text-sky-400/80 hover:text-sky-300 transition-colors"
                    >
                      Browse reproductive →
                    </button>
                  </>
                ) : system.id === 'endocrine' && system.built ? (
                  // Endocrine system — cranial / cervical / thoracic /
                  // abdominal region toggles drive `visibleEndocrineRegions`.
                  // The system itself is gender-neutral, but the testis
                  // leaves inside the abdominal region are male-only
                  // geometry (gender-gated in EndocrineSystem.tsx); a
                  // small note flags that for a female body. The ovary
                  // catalogue entry is browsable from the InfoPanel.
                  <>
                    {gender !== 'male' && (
                      <p className="text-[10px] text-cyan-300/70 leading-snug ml-1 mb-1.5">
                        Testes hidden for a female body. The ovary now
                        renders via the procedural female reproductive geometry (Phase 14).
                      </p>
                    )}
                    {ENDOCRINE_REGIONS.map(({ key, label }) => {
                      const isRegionVisible =
                        visibleEndocrineRegions.includes(key);
                      const dotColor = isRegionVisible
                        ? key === 'cranial'
                          ? 'bg-purple-300'
                          : key === 'cervical'
                            ? 'bg-rose-300'
                            : key === 'thoracic'
                              ? 'bg-pink-300'
                              : 'bg-amber-300'
                        : 'bg-gray-700';
                      return (
                        <div
                          key={key}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${dotColor}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => toggleEndocrineRegion(key)}
                          >
                            {label}
                          </span>
                          <button
                            onClick={() => toggleEndocrineRegion(key)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => setShowEndocrineInfoPanel(true)}
                      className="mt-1 ml-1 block text-[10px] text-cyan-400/80 hover:text-cyan-300 transition-colors"
                    >
                      Browse endocrine →
                    </button>
                  </>
                ) : system.id === 'integumentary' && system.built ? (
                  // Integumentary system — five region toggles (epidermis /
                  // dermis / hypodermis / appendages / sensory) drive
                  // `visibleIntegumentaryRegions`, plus a 3-way segmented
                  // selector for the skin sample site (thick / thin / scalp)
                  // and a sweat-pulse animation toggle. Mirrors the
                  // urinary system pattern with peristalsis.
                  <>
                    <p className="text-[10px] text-rose-300/70 leading-snug ml-1 mb-1.5">
                      Magnified cross-section rendered beside the body — skin
                      is mm-thick at body scale.
                    </p>
                    {INTEGUMENTARY_REGIONS.map(({ key, label }) => {
                      const isRegionVisible =
                        visibleIntegumentaryRegions.includes(key);
                      const dotColor = isRegionVisible
                        ? key === 'epidermis'
                          ? 'bg-amber-300'
                          : key === 'dermis'
                            ? 'bg-rose-300'
                            : key === 'hypodermis'
                              ? 'bg-yellow-300'
                              : key === 'appendages'
                                ? 'bg-orange-300'
                                : 'bg-violet-300'
                        : 'bg-gray-700';
                      return (
                        <div
                          key={key}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${dotColor}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => toggleIntegumentaryRegion(key)}
                          >
                            {label}
                          </span>
                          <button
                            onClick={() => toggleIntegumentaryRegion(key)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}

                    {/* Skin sample site segmented control */}
                    <div className="mt-2 ml-1">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">
                        Sample site
                      </p>
                      <div className="grid grid-cols-3 gap-1 bg-[#0d1525] p-0.5 rounded border border-[#1e293b]">
                        {SKIN_SITES.map(({ key, label }) => {
                          const isActive = skinSampleSite === key;
                          return (
                            <button
                              key={key}
                              onClick={() => setSkinSampleSite(key)}
                              className={`px-1.5 py-1 text-[10px] rounded transition-colors ${
                                isActive
                                  ? 'bg-rose-500/15 text-rose-200'
                                  : 'text-gray-500 hover:text-gray-200'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Sweat pulse animation toggle */}
                    <button
                      onClick={() => toggleSweatPulse()}
                      className={`mt-2 ml-1 flex items-center gap-1.5 text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                        sweatPulseEnabled
                          ? 'text-rose-200 bg-rose-500/15 border-rose-500/30 hover:bg-rose-500/25'
                          : 'text-gray-500 bg-[#0d1525] border-[#2a3a50] hover:text-gray-300'
                      }`}
                      title="Toggle the subtle eccrine sweat-gland 'secretion' pulse"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          sweatPulseEnabled ? 'bg-rose-300' : 'bg-gray-700'
                        }`}
                      />
                      Sweat pulse: {sweatPulseEnabled ? 'On' : 'Off'}
                    </button>

                    <button
                      onClick={() => setShowIntegumentaryInfoPanel(true)}
                      className="mt-1 ml-1 block text-[10px] text-rose-400/80 hover:text-rose-300 transition-colors"
                    >
                      Browse integumentary →
                    </button>
                  </>
                ) : system.id === 'articular' && system.built ? (
                  // Articular system — 9 region toggles (shoulder /
                  // elbow / wrist / hand / pelvis / hip / knee / ankle /
                  // foot) drive `visibleArticularRegions`. Region
                  // classification happens at runtime in the renderer
                  // by `classifyArticularRegion` reading mesh names.
                  // Per-kind toggles (capsules, ligaments, bursae, etc.)
                  // are in the InfoPanel's Browse tab.
                  <>
                    <p className="text-[10px] text-amber-300/70 leading-snug ml-1 mb-1.5">
                      Joint capsules, ligaments, cartilages, menisci,
                      bursae and retinacula across the limbs and pelvis.
                    </p>
                    {ARTICULAR_REGIONS.map(({ key, label }) => {
                      const isRegionVisible =
                        visibleArticularRegions.includes(key);
                      const dotColor = isRegionVisible
                        ? 'bg-amber-300'
                        : 'bg-gray-700';
                      return (
                        <div
                          key={key}
                          className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${dotColor}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${
                              isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                            }`}
                            onClick={() => toggleArticularRegion(key)}
                          >
                            {label}
                          </span>
                          <button
                            onClick={() => toggleArticularRegion(key)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide region' : 'Show region'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => setShowArticularInfoPanel(true)}
                      className="mt-1 ml-1 block text-[10px] text-amber-400/80 hover:text-amber-300 transition-colors"
                    >
                      Browse articular →
                    </button>
                  </>
                ) : system.id === 'fascia' && system.built ? (
                  // Fascia system — procedural limb cross-section.
                  // Five visibility groups (superficial / deep / septa /
                  // sheaths / context) and a 3-way sample selector
                  // (arm / thigh / leg).
                  <>
                    <p className="text-[10px] text-amber-300/70 leading-snug ml-1 mb-1.5">
                      Magnified limb cross-section showing the
                      connective-tissue investment of muscles and bones.
                    </p>
                    {([
                      { key: 'superficial' as const, label: 'Superficial fascia + fat' },
                      { key: 'deep'        as const, label: 'Deep (investing) fascia' },
                      { key: 'septa'       as const, label: 'Intermuscular septa' },
                      { key: 'sheaths'     as const, label: 'Epi/Peri/Endomysium' },
                      { key: 'context'     as const, label: 'Bone & muscle (reference)' },
                    ]).map(({ key, label }) => {
                      const isRegionVisible = visibleFasciaRegions.includes(key);
                      return (
                        <div key={key} className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors">
                          <span className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${isRegionVisible ? 'bg-amber-300' : 'bg-gray-700'}`} />
                          <span
                            className={`flex-1 text-xs cursor-pointer ${isRegionVisible ? 'text-gray-200' : 'text-gray-600'}`}
                            onClick={() => toggleFasciaRegion(key)}
                          >
                            {label}
                          </span>
                          <button
                            onClick={() => toggleFasciaRegion(key)}
                            className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                            title={isRegionVisible ? 'Hide' : 'Show'}
                          >
                            {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                          </button>
                        </div>
                      );
                    })}

                    {/* Sample limb segmented control */}
                    <div className="mt-2 ml-1">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">
                        Sample limb
                      </p>
                      <div className="grid grid-cols-3 gap-1 bg-[#0d1525] p-0.5 rounded border border-[#1e293b]">
                        {(['arm', 'thigh', 'leg'] as const).map((s) => {
                          const isActive = fasciaSampleLimb === s;
                          return (
                            <button
                              key={s}
                              onClick={() => setFasciaSampleLimb(s)}
                              className={`px-1.5 py-1 text-[10px] rounded transition-colors capitalize ${
                                isActive ? 'bg-amber-500/15 text-amber-200' : 'text-gray-500 hover:text-gray-200'
                              }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      onClick={() => setShowFasciaInfoPanel(true)}
                      className="mt-1 ml-1 block text-[10px] text-amber-400/80 hover:text-amber-300 transition-colors"
                    >
                      Browse fascia →
                    </button>
                  </>
                ) : system.id === 'muscular' && system.built ? (
                  // Muscular system — per-region eye toggles drive the
                  // `visibleMuscleRegions` store slice so users can isolate
                  // one region at a time (matches the skeletal system UX).
                  system.children.map((child) => {
                    const regionKey = MUSCLE_CHILD_TO_REGION[child.id];
                    const isRegionVisible = regionKey
                      ? visibleMuscleRegions.includes(regionKey)
                      : false;
                    return (
                      <div
                        key={child.id}
                        className="flex items-center py-1.5 rounded hover:bg-[#1e293b]/30 transition-colors"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ml-1 mr-2 flex-shrink-0 ${
                            isRegionVisible ? 'bg-cyan-400' : 'bg-gray-700'
                          }`}
                        />
                        <span
                          className={`flex-1 text-xs cursor-pointer ${
                            isRegionVisible ? 'text-gray-200' : 'text-gray-600'
                          }`}
                          onClick={() => regionKey && toggleMuscleRegion(regionKey)}
                        >
                          {child.name}
                        </span>
                        <button
                          onClick={() => regionKey && toggleMuscleRegion(regionKey)}
                          className="p-1 text-gray-600 hover:text-gray-400 transition-colors"
                          title={isRegionVisible ? 'Hide region' : 'Show region'}
                        >
                          {isRegionVisible ? <Eye size={10} /> : <EyeOff size={10} />}
                        </button>
                      </div>
                    );
                  })
                ) : (
                  // Non-skeletal systems (original behavior)
                  system.children.map((child) => (
                    <div
                      key={child.id}
                      className={`flex items-center py-1.5 px-2 rounded text-xs ${
                        child.built
                          ? 'text-gray-300 hover:bg-[#1e293b]/40 cursor-pointer'
                          : 'text-gray-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-2 flex-shrink-0 ${
                          child.built ? 'bg-cyan-500' : 'bg-gray-700'
                        }`}
                      />
                      {child.name}
                      {!child.built && (
                        <Lock size={10} className="ml-auto text-gray-700" />
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer info */}
      <div className="px-4 py-3 border-t border-[#1e293b] text-[10px] text-gray-600">
        <p>Phase 15 — Articular · Female Reproductive · Fascia</p>
        <p className="mt-0.5">{builtCount} / {systems.length} systems built · {ALL_BONES.length} bones loaded</p>
      </div>
    </div>
  );
}
