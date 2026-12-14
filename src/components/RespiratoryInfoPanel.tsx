'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_RESPIRATORY,
  getRespiratoryById,
  prettifyRespiratorySlug,
  getRespiratorySide,
  type RespiratoryData,
  type RespiratoryRegion,
} from '@/data/respiratoryMetadata';
import {
  X,
  Wind,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
  Info,
  Eye,
  EyeOff,
  Focus,
  RotateCcw,
} from 'lucide-react';

/**
 * Sub-grouping of curated parts within each region. Lets the panel
 * render a parent → children hierarchy (e.g. "Larynx" → cartilages,
 * "Right lung" → three lobes, "Bronchial tree (right)" → main +
 * lobar bronchi). The keys map to ids in `ALL_RESPIRATORY`; any id
 * not listed here falls into an "Other" bucket at the bottom of its
 * region. Order inside each subgroup matches the order users
 * typically encounter the structures during inspiration.
 */
type SubgroupSpec = {
  key: string;
  label: string;
  region: RespiratoryRegion;
  childIds: string[];
};

const SUBGROUPS: SubgroupSpec[] = [
  {
    key: 'nasal',
    region: 'upper',
    label: 'Nasal cavity',
    childIds: ['mucosa_of_nasal_cavity'],
  },
  {
    key: 'pharynx',
    region: 'upper',
    label: 'Pharynx',
    childIds: ['nasopharynx', 'oropharynx', 'laryngopharynx'],
  },
  {
    key: 'larynx',
    region: 'upper',
    label: 'Larynx (cartilages)',
    childIds: [
      'epiglottis',
      'thyroid_cartilage',
      'cricoid_cartilage',
      'arytenoid_cartilage_r',
      'arytenoid_cartilage_l',
      'corniculate_cartilage_r',
      'corniculate_cartilage_l',
    ],
  },
  {
    key: 'trachea',
    region: 'lower',
    label: 'Trachea',
    childIds: ['trachea'],
  },
  {
    key: 'right_tree',
    region: 'lower',
    label: 'Right bronchial tree',
    childIds: [
      'right_main_bronchus',
      'right_superior_lobar_bronchus',
      'intermediate_bronchus_r',
      'middle_lobar_bronchus_r',
      'right_inferior_lobar_bronchus',
    ],
  },
  {
    key: 'left_tree',
    region: 'lower',
    label: 'Left bronchial tree',
    childIds: [
      'left_main_bronchus',
      'left_superior_lobar_bronchus',
      'left_inferior_lobar_bronchus',
    ],
  },
  {
    key: 'right_lung',
    region: 'lungs',
    label: 'Right lung (3 lobes)',
    childIds: [
      'superior_lobe_of_right_lung',
      'middle_lobe_of_right_lung',
      'inferior_lobe_of_right_lung',
    ],
  },
  {
    key: 'left_lung',
    region: 'lungs',
    label: 'Left lung (2 lobes)',
    childIds: ['superior_lobe_of_left_lung', 'inferior_lobe_of_left_lung'],
  },
  {
    key: 'pleura',
    region: 'lungs',
    label: 'Pleural sac',
    childIds: ['pleura'],
  },
];

/**
 * RespiratoryInfoPanel — right-side panel for the respiratory system.
 *
 * Two tabs (mirroring VesselInfoPanel's structure):
 *   1. "Details" — name, region/type pills, curated description, raw
 *      slug for power users.
 *   2. "Browse"  — curated catalogue grouped by region (upper / lower /
 *      lungs) with search.
 *
 * For uncurated meshes the Details tab shows a prettified name + a hint
 * that this branch isn't annotated yet. We avoid 404s by always
 * displaying *something* — the GLBs ship hundreds of distal airway
 * branches and only the top-level structures carry curated descriptions.
 */

const REGION_LABEL: Record<RespiratoryRegion, string> = {
  upper: 'Upper Airway',
  lower: 'Lower Airway',
  lungs: 'Lungs & Diaphragm',
};

const REGION_ACCENT: Record<RespiratoryRegion, string> = {
  upper: 'text-rose-300 bg-rose-500/15 border-rose-500/20',
  lower: 'text-pink-300 bg-pink-500/15 border-pink-500/20',
  lungs: 'text-amber-300 bg-amber-500/15 border-amber-500/20',
};

function DetailsTab({
  part,
  fallbackName,
  rawId,
}: {
  part: RespiratoryData | null;
  fallbackName: string;
  rawId: string;
}) {
  const side = getRespiratorySide(rawId);
  const sideLabel = side === 'center' ? 'midline' : side;

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {part ? (
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span
              className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}
            >
              {REGION_LABEL[part.region]}
            </span>
            <span className="px-2 py-0.5 bg-purple-500/15 text-purple-300 text-[10px] rounded-full border border-purple-500/20 capitalize">
              {part.type.replace(/_/g, ' ')}
            </span>
            <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
              {sideLabel}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
              {sideLabel}
            </span>
            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-300 text-[10px] rounded-full border border-amber-500/20">
              Uncurated branch
            </span>
          </div>
        )}

        {part ? (
          <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Info size={12} className="text-cyan-400" />
              <span className="text-cyan-300 text-[10px] font-semibold tracking-wider uppercase">
                Anatomical role
              </span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              {part.description}
            </p>
          </div>
        ) : (
          <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Info size={12} className="text-amber-400" />
              <span className="text-amber-300 text-[10px] font-semibold tracking-wider uppercase">
                Untitled branch
              </span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              This structure — <span className="text-gray-200">{fallbackName}</span> —
              is part of the respiratory tree but doesn&apos;t have a
              curated description yet. Curated entries live in{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/respiratoryMetadata.ts
              </code>
              .
            </p>
          </div>
        )}
      </div>

      <div className="px-4 pb-3 text-[10px] text-gray-600">
        <span className="text-gray-500">Mesh slug:</span>{' '}
        <code className="text-gray-400">{rawId}</code>
      </div>
    </div>
  );
}

function BrowseTab({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const selectedId = useAnatomyStore((s) => s.selectedRespiratoryId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenRespiratoryIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedRespiratoryId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleRespiratoryVisibility);
  const setHidden = useAnatomyStore((s) => s.setRespiratoryHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedRespiratoryId);
  const resetVisibility = useAnatomyStore((s) => s.resetRespiratoryVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  // Build the region → subgroup → child[] tree from SUBGROUPS, then add
  // an "Other" subgroup per region for catalog entries that aren't
  // explicitly placed (defensive — we want zero leaks if the catalog
  // adds new ids without updating SUBGROUPS).
  const tree = useMemo(() => {
    const claimed = new Set(SUBGROUPS.flatMap((g) => g.childIds));
    const out: Record<RespiratoryRegion, SubgroupSpec[]> = {
      upper: [],
      lower: [],
      lungs: [],
    };
    for (const sg of SUBGROUPS) {
      const live = sg.childIds.filter((id) => ALL_RESPIRATORY.some((p) => p.id === id));
      if (live.length > 0) out[sg.region].push({ ...sg, childIds: live });
    }
    for (const region of ['upper', 'lower', 'lungs'] as const) {
      const orphans = ALL_RESPIRATORY.filter(
        (p) => p.region === region && !claimed.has(p.id),
      ).map((p) => p.id);
      if (orphans.length > 0) {
        out[region].push({
          key: `${region}_other`,
          region,
          label: 'Other structures',
          childIds: orphans,
        });
      }
    }
    return out;
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_RESPIRATORY.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q),
    );
  }, [q]);

  // Resolve a list of child slugs that actually have meshes, for use in
  // the subgroup-level "hide all" / "show all" / "isolate any" logic.
  const subgroupHiddenState = (childIds: string[]) => {
    const total = childIds.length;
    const hiddenCount = childIds.filter((id) => hiddenSet.has(id)).length;
    return { total, hiddenCount, allHidden: hiddenCount === total };
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Visibility toolbar — global "Show all" + isolate-state notice. */}
      <div className="px-3 py-2 border-b border-[#1e293b] flex items-center gap-2">
        <button
          onClick={() => resetVisibility()}
          disabled={hiddenIds.length === 0 && !isolatedId}
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-rose-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Restore every part and exit isolate mode"
        >
          <RotateCcw size={10} />
          Show all
        </button>
        {isolatedId && (
          <button
            onClick={() => setIsolated(null)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-amber-500/15 border border-amber-500/30 text-amber-200 hover:bg-amber-500/25 transition-colors"
            title="Exit isolate mode"
          >
            <Focus size={10} />
            Isolated · exit
          </button>
        )}
        <span className="ml-auto text-[10px] text-gray-600">
          {hiddenIds.length > 0 && !isolatedId
            ? `${hiddenIds.length} hidden`
            : isolatedId
              ? 'Isolate on'
              : 'All visible'}
        </span>
      </div>

      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            placeholder="Search airways, lungs…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-rose-500/60"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered ? (
          filtered.length === 0 ? (
            <p className="px-4 py-3 text-[11px] text-gray-500">
              No structures match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="py-1">
              {filtered.map((r) => (
                <PartRow
                  key={r.id}
                  part={r}
                  selected={selectedId === r.id}
                  hidden={hiddenSet.has(r.id)}
                  isolated={isolatedId === r.id}
                  isolateActive={!!isolatedId}
                  onSelect={onSelect}
                  onToggleVisibility={toggleVisibility}
                  onIsolate={setIsolated}
                  showRegion
                />
              ))}
            </ul>
          )
        ) : (
          (Object.entries(tree) as [RespiratoryRegion, SubgroupSpec[]][]).map(
            ([region, subgroups]) => (
              <RegionGroup
                key={region}
                region={region}
                subgroups={subgroups}
                selectedId={selectedId}
                hiddenSet={hiddenSet}
                isolatedId={isolatedId}
                onSelect={onSelect}
                onToggleVisibility={toggleVisibility}
                onIsolate={setIsolated}
                onSetHidden={setHidden}
                subgroupHiddenState={subgroupHiddenState}
              />
            ),
          )
        )}
      </div>
    </div>
  );
}

/**
 * One region (upper / lower / lungs) — collapsible, contains an
 * ordered list of subgroups. The region header gets a bulk show/hide
 * action so the user can blank an entire region in one click without
 * having to use the sidebar's region toggle (which gates the whole
 * render path; this approach keeps the meshes loaded so isolate / un-
 * hide reacts instantly).
 */
function RegionGroup({
  region,
  subgroups,
  selectedId,
  hiddenSet,
  isolatedId,
  onSelect,
  onToggleVisibility,
  onIsolate,
  onSetHidden,
  subgroupHiddenState,
}: {
  region: RespiratoryRegion;
  subgroups: SubgroupSpec[];
  selectedId: string | null;
  hiddenSet: Set<string>;
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  onSetHidden: (id: string, hidden: boolean) => void;
  subgroupHiddenState: (childIds: string[]) => {
    total: number;
    hiddenCount: number;
    allHidden: boolean;
  };
}) {
  const [open, setOpen] = useState(true);
  const allChildIds = useMemo(
    () => subgroups.flatMap((g) => g.childIds),
    [subgroups],
  );
  if (allChildIds.length === 0) return null;
  const { allHidden } = subgroupHiddenState(allChildIds);
  return (
    <div className="border-b border-[#1e293b]">
      <div className="flex items-center group hover:bg-[#1e293b]/30">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 flex items-center gap-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400"
        >
          {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          {REGION_LABEL[region]}
          <span className="text-[10px] text-gray-600 ml-1 normal-case font-normal">
            {allChildIds.length}
          </span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of allChildIds) onSetHidden(id, target);
          }}
          className="px-2 py-2 text-gray-500 hover:text-rose-300 transition-colors"
          title={allHidden ? `Show all ${REGION_LABEL[region]}` : `Hide all ${REGION_LABEL[region]}`}
        >
          {allHidden ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
      {open && (
        <div className="pb-1">
          {subgroups.map((sg) => (
            <Subgroup
              key={sg.key}
              subgroup={sg}
              selectedId={selectedId}
              hiddenSet={hiddenSet}
              isolatedId={isolatedId}
              onSelect={onSelect}
              onToggleVisibility={onToggleVisibility}
              onIsolate={onIsolate}
              onSetHidden={onSetHidden}
              subgroupHiddenState={subgroupHiddenState}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * One subgroup (e.g. "Larynx (cartilages)", "Right lung (3 lobes)") —
 * collapsible parent with its own bulk show/hide + isolate-the-whole-
 * subgroup affordance. Children are rendered as PartRow.
 */
function Subgroup({
  subgroup,
  selectedId,
  hiddenSet,
  isolatedId,
  onSelect,
  onToggleVisibility,
  onIsolate,
  onSetHidden,
  subgroupHiddenState,
}: {
  subgroup: SubgroupSpec;
  selectedId: string | null;
  hiddenSet: Set<string>;
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  onSetHidden: (id: string, hidden: boolean) => void;
  subgroupHiddenState: (childIds: string[]) => {
    total: number;
    hiddenCount: number;
    allHidden: boolean;
  };
}) {
  const [open, setOpen] = useState(true);
  const { allHidden } = subgroupHiddenState(subgroup.childIds);
  const childParts = useMemo(
    () =>
      subgroup.childIds
        .map((id) => ALL_RESPIRATORY.find((p) => p.id === id))
        .filter((p): p is RespiratoryData => p !== undefined),
    [subgroup.childIds],
  );
  if (childParts.length === 0) return null;

  // A single-child subgroup has nothing to collapse — render as a flat
  // row so the user doesn't have to chase a pointless ▸ chevron.
  if (childParts.length === 1) {
    const r = childParts[0];
    return (
      <PartRow
        part={r}
        selected={selectedId === r.id}
        hidden={hiddenSet.has(r.id)}
        isolated={isolatedId === r.id}
        isolateActive={!!isolatedId}
        onSelect={onSelect}
        onToggleVisibility={onToggleVisibility}
        onIsolate={onIsolate}
        indent={1}
      />
    );
  }

  return (
    <div>
      <div className="flex items-center group hover:bg-[#1e293b]/20">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 flex items-center gap-1.5 pl-5 pr-2 py-1 text-[11px] text-gray-300"
        >
          {open ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
          <span className="font-medium">{subgroup.label}</span>
          <span className="text-[10px] text-gray-600 ml-1">{childParts.length}</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of subgroup.childIds) onSetHidden(id, target);
          }}
          className="px-2 py-1 text-gray-500 hover:text-rose-300 transition-colors"
          title={allHidden ? `Show all ${subgroup.label}` : `Hide all ${subgroup.label}`}
        >
          {allHidden ? <EyeOff size={11} /> : <Eye size={11} />}
        </button>
      </div>
      {open && (
        <ul>
          {childParts.map((r) => (
            <PartRow
              key={r.id}
              part={r}
              selected={selectedId === r.id}
              hidden={hiddenSet.has(r.id)}
              isolated={isolatedId === r.id}
              isolateActive={!!isolatedId}
              onSelect={onSelect}
              onToggleVisibility={onToggleVisibility}
              onIsolate={onIsolate}
              indent={2}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Single curated part row. Three click targets: the name area selects
 * the part (existing behaviour); the eye icon hides / shows it; the
 * focus icon isolates it (or exits isolate when clicking the already-
 * isolated row). When isolate is active globally, hiding is irrelevant
 * (only the isolated mesh renders) so we dim the eye toggle.
 */
function PartRow({
  part,
  selected,
  hidden,
  isolated,
  isolateActive,
  onSelect,
  onToggleVisibility,
  onIsolate,
  indent = 0,
  showRegion = false,
}: {
  part: RespiratoryData;
  selected: boolean;
  hidden: boolean;
  isolated: boolean;
  isolateActive: boolean;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  indent?: 0 | 1 | 2;
  showRegion?: boolean;
}) {
  const padLeft = indent === 2 ? 'pl-9' : indent === 1 ? 'pl-7' : 'pl-4';
  const baseClass = selected
    ? 'bg-rose-500/10 text-rose-200'
    : isolated
      ? 'bg-amber-500/10 text-amber-200'
      : hidden
        ? 'text-gray-600'
        : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  return (
    <li className="flex items-center group">
      <button
        onClick={() => onSelect(part.id)}
        className={`flex-1 text-left ${padLeft} pr-2 py-1 text-[11px] transition-colors ${baseClass}`}
      >
        <span className={`block truncate ${hidden ? 'line-through' : ''}`}>
          {part.name}
        </span>
        {showRegion && (
          <span className="text-[10px] text-gray-500 capitalize">
            {REGION_LABEL[part.region]} · {part.type.replace(/_/g, ' ')}
          </span>
        )}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleVisibility(part.id);
        }}
        disabled={isolateActive}
        className={`px-1.5 py-1 transition-colors ${
          isolateActive
            ? 'text-gray-700 cursor-not-allowed'
            : hidden
              ? 'text-rose-400 hover:text-rose-200'
              : 'text-gray-500 hover:text-rose-300'
        }`}
        title={
          isolateActive
            ? 'Hide is disabled while isolate mode is active'
            : hidden
              ? `Show ${part.name}`
              : `Hide ${part.name}`
        }
      >
        {hidden ? <EyeOff size={11} /> : <Eye size={11} />}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onIsolate(isolated ? null : part.id);
        }}
        className={`px-1.5 py-1 transition-colors ${
          isolated
            ? 'text-amber-300'
            : 'text-gray-500 hover:text-amber-300'
        }`}
        title={isolated ? 'Exit isolate' : `Isolate ${part.name}`}
      >
        <Focus size={11} />
      </button>
    </li>
  );
}

export default function RespiratoryInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedRespiratoryId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedRespiratoryId);
  const showPanel = useAnatomyStore((s) => s.showRespiratoryInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowRespiratoryInfoPanel);
  const respiratoryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'respiratory')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  const part = useMemo(
    () => (selectedId ? (getRespiratoryById(selectedId) ?? null) : null),
    [selectedId],
  );

  // Auto-jump to Details when something is selected. This is a side
  // effect (calling setTab), so it belongs in useEffect — using useMemo
  // here would run the setState during render and trigger React's
  // "cannot update state during render" warning under strict mode.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!respiratoryEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId
    ? prettifyRespiratorySlug(selectedId)
    : '';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Wind size={14} className="text-rose-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {part ? part.name : selectedId ? fallbackName : 'Respiratory'}
              </h3>
            </div>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a structure in the 3D model or browse below.
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-gray-500 hover:text-white transition-colors flex-shrink-0"
            aria-label="Close panel"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-1 mt-3 bg-[#0d1525] rounded p-0.5 border border-[#1e293b]">
          <button
            onClick={() => setTab('details')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'details'
                ? 'bg-rose-500/15 text-rose-200'
                : 'text-gray-500 hover:text-gray-300'
            }`}
            disabled={!selectedId}
          >
            <Layers size={11} />
            Details
          </button>
          <button
            onClick={() => setTab('browse')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'browse'
                ? 'bg-rose-500/15 text-rose-200'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Search size={11} />
            Browse
          </button>
        </div>
      </div>

      {tab === 'details' && selectedId ? (
        <DetailsTab
          part={part}
          fallbackName={fallbackName}
          rawId={selectedId}
        />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedId(id)} />
      )}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {ALL_RESPIRATORY.length} curated · click to highlight
      </div>
    </div>
  );
}
