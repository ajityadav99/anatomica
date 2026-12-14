'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_DIGESTIVE,
  getDigestiveById,
  prettifyDigestiveSlug,
  getDigestiveSide,
  type DigestiveData,
  type DigestiveRegion,
} from '@/data/digestiveMetadata';
import {
  X,
  Utensils,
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
 * render a parent → children hierarchy that follows the natural flow
 * of food and bile through the gut. The keys map to ids in
 * `ALL_DIGESTIVE`; any id not listed here falls into an "Other"
 * bucket at the bottom of its region (defensive — keeps the UI
 * complete if the catalog adds new ids without updating SUBGROUPS).
 */
type SubgroupSpec = {
  key: string;
  label: string;
  region: DigestiveRegion;
  childIds: string[];
};

const SUBGROUPS: SubgroupSpec[] = [
  // ── Alimentary canal — proximal to distal ─────────────────────
  {
    key: 'oral_cavity',
    region: 'alimentary',
    label: 'Oral cavity',
    childIds: ['mouth', 'tongue', 'hard_palate', 'soft_palate'],
  },
  {
    key: 'salivary_glands',
    region: 'alimentary',
    label: 'Salivary glands',
    childIds: [
      'parotid_gland_r',
      'parotid_gland_l',
      'submandibular_gland_r',
      'submandibular_gland_l',
      'sublingual_gland_r',
      'sublingual_gland_l',
    ],
  },
  {
    key: 'esophagus',
    region: 'alimentary',
    label: 'Esophagus',
    childIds: ['esophagus'],
  },
  {
    key: 'stomach',
    region: 'alimentary',
    label: 'Stomach',
    childIds: [
      'stomach',
      'fundus_of_stomach',
      'body_of_stomach',
      'pyloric_antrum',
      'pylorus',
    ],
  },
  {
    key: 'small_intestine',
    region: 'alimentary',
    label: 'Small intestine',
    childIds: ['duodenum', 'jejunum', 'ileum'],
  },
  {
    key: 'large_intestine',
    region: 'alimentary',
    label: 'Large intestine',
    childIds: [
      'cecum',
      'vermiform_appendix',
      'ascending_colon',
      'transverse_colon',
      'descending_colon',
      'sigmoid_colon',
    ],
  },
  {
    key: 'rectum_and_anus',
    region: 'alimentary',
    label: 'Rectum & anal canal',
    childIds: ['rectum', 'anal_canal'],
  },

  // ── Hepatobiliary ─────────────────────────────────────────────
  {
    key: 'liver_lobes',
    region: 'hepatobiliary',
    label: 'Liver (lobes)',
    childIds: [
      'liver',
      'right_lobe_of_liver',
      'left_lobe_of_liver',
      'caudate_lobe',
      'quadrate_lobe',
    ],
  },
  {
    key: 'biliary_tract',
    region: 'hepatobiliary',
    label: 'Biliary tract',
    childIds: [
      'gallbladder',
      'common_hepatic_duct',
      'cystic_duct',
      'common_bile_duct',
    ],
  },

  // ── Pancreas ──────────────────────────────────────────────────
  {
    key: 'pancreas_parts',
    region: 'pancreas',
    label: 'Pancreas (parts)',
    childIds: [
      'pancreas',
      'head_of_pancreas',
      'body_of_pancreas',
      'tail_of_pancreas',
    ],
  },
  {
    key: 'pancreatic_duct',
    region: 'pancreas',
    label: 'Pancreatic duct',
    childIds: ['main_pancreatic_duct'],
  },
];

/**
 * DigestiveInfoPanel — right-side panel for the digestive system.
 *
 * Two tabs (mirroring RespiratoryInfoPanel's structure):
 *   1. "Details" — name, region/type pills, curated description, raw
 *      slug for power users.
 *   2. "Browse"  — curated catalogue grouped by region (alimentary /
 *      hepatobiliary / pancreas) with search.
 *
 * For uncurated meshes the Details tab shows a prettified name + a hint
 * that this branch isn't annotated yet. The GLBs ship hundreds of
 * peritoneal folds and serosal patches we don't curate individually.
 */

const REGION_LABEL: Record<DigestiveRegion, string> = {
  alimentary: 'Alimentary Canal',
  hepatobiliary: 'Liver & Biliary',
  pancreas: 'Pancreas',
};

const REGION_ACCENT: Record<DigestiveRegion, string> = {
  alimentary: 'text-amber-300 bg-amber-500/15 border-amber-500/20',
  hepatobiliary: 'text-rose-300 bg-rose-500/15 border-rose-500/20',
  pancreas: 'text-orange-300 bg-orange-500/15 border-orange-500/20',
};

function DetailsTab({
  part,
  fallbackName,
  rawId,
}: {
  part: DigestiveData | null;
  fallbackName: string;
  rawId: string;
}) {
  const side = getDigestiveSide(rawId);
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

        {part && part.latin && (
          <p className="text-gray-500 text-[11px] italic mb-2">
            {part.latin}
          </p>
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
              is part of the digestive tract but doesn&apos;t have a
              curated description yet. Curated entries live in{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/digestiveMetadata.ts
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
  const selectedId = useAnatomyStore((s) => s.selectedDigestiveId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenDigestiveIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedDigestiveId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleDigestiveVisibility);
  const setHidden = useAnatomyStore((s) => s.setDigestiveHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedDigestiveId);
  const resetVisibility = useAnatomyStore((s) => s.resetDigestiveVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  // Build the region → subgroup → child[] tree from SUBGROUPS, then
  // append an "Other" subgroup per region for catalog entries that
  // aren't explicitly placed.
  const tree = useMemo(() => {
    const claimed = new Set(SUBGROUPS.flatMap((g) => g.childIds));
    const out: Record<DigestiveRegion, SubgroupSpec[]> = {
      alimentary: [],
      hepatobiliary: [],
      pancreas: [],
    };
    for (const sg of SUBGROUPS) {
      const live = sg.childIds.filter((id) => ALL_DIGESTIVE.some((p) => p.id === id));
      if (live.length > 0) out[sg.region].push({ ...sg, childIds: live });
    }
    for (const region of ['alimentary', 'hepatobiliary', 'pancreas'] as const) {
      const orphans = ALL_DIGESTIVE.filter(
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
    return ALL_DIGESTIVE.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        (r.latin?.toLowerCase().includes(q) ?? false),
    );
  }, [q]);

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
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-amber-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
            placeholder="Search organs, ducts, glands…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-amber-500/60"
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
          (Object.entries(tree) as [DigestiveRegion, SubgroupSpec[]][]).map(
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
  region: DigestiveRegion;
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
          className="px-2 py-2 text-gray-500 hover:text-amber-300 transition-colors"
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
        .map((id) => ALL_DIGESTIVE.find((p) => p.id === id))
        .filter((p): p is DigestiveData => p !== undefined),
    [subgroup.childIds],
  );
  if (childParts.length === 0) return null;

  // A single-child subgroup has nothing to collapse — render flat so
  // the user doesn't have to chase a pointless ▸ chevron.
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
          className="px-2 py-1 text-gray-500 hover:text-amber-300 transition-colors"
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
  part: DigestiveData;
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
    ? 'bg-amber-500/10 text-amber-200'
    : isolated
      ? 'bg-orange-500/10 text-orange-200'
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
              ? 'text-amber-400 hover:text-amber-200'
              : 'text-gray-500 hover:text-amber-300'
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
            ? 'text-orange-300'
            : 'text-gray-500 hover:text-orange-300'
        }`}
        title={isolated ? 'Exit isolate' : `Isolate ${part.name}`}
      >
        <Focus size={11} />
      </button>
    </li>
  );
}

export default function DigestiveInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedDigestiveId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedDigestiveId);
  const showPanel = useAnatomyStore((s) => s.showDigestiveInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowDigestiveInfoPanel);
  const digestiveEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'digestive')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  const part = useMemo(
    () => (selectedId ? (getDigestiveById(selectedId) ?? null) : null),
    [selectedId],
  );

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!digestiveEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyDigestiveSlug(selectedId) : '';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Utensils size={14} className="text-amber-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {part ? part.name : selectedId ? fallbackName : 'Digestive'}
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
                ? 'bg-amber-500/15 text-amber-200'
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
                ? 'bg-amber-500/15 text-amber-200'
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
        {ALL_DIGESTIVE.length} curated · click to highlight
      </div>
    </div>
  );
}
