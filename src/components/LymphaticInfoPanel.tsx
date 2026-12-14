'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_LYMPHATIC,
  LYMPHATIC_COLORS,
  getLymphaticById,
  getLymphaticByIdStrict,
  prettifyLymphaticName,
  tierLabel,
  type LymphaticData,
  type LymphaticRegion,
  type LymphaticTier,
} from '@/data/lymphaticMetadata';
import {
  X,
  Droplets,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
  Info,
  Eye,
  EyeOff,
  Focus,
  RotateCcw,
  Star,
} from 'lucide-react';

/**
 * LymphaticInfoPanel — right-side panel for the lymphatic system.
 *
 * Two tabs (mirrors DigestiveInfoPanel / RespiratoryInfoPanel):
 *   1. "Details" — name, tier + kind + region pills, kind colour chip,
 *      curated or kind-level fallback description.
 *   2. "Browse"  — every entry in ALL_LYMPHATIC, grouped by region with
 *      sub-grouping inside Nodes by clinical chain (head & neck,
 *      axillary, mediastinal, abdominal / pelvic, inguinal / lower limb).
 *      Search across name, description, and tier.
 *
 * Uncurated mesh slugs (the ~12 leaves where getLymphaticByIdStrict
 * returns undefined and only the kind-level fallback fires) get a
 * "Region-level description" badge in the Details tab so the user
 * knows the prose is generic rather than specifically curated.
 */

// ─── Visual config ─────────────────────────────────────────────────────

const REGION_LABEL: Record<LymphaticRegion, string> = {
  organs:  'Lymphoid Organs',
  nodes:   'Lymph Nodes',
  vessels: 'Vessels & Ducts',
};

const REGION_ACCENT: Record<LymphaticRegion, string> = {
  organs:  'text-green-300 bg-green-500/15 border-green-500/20',
  nodes:   'text-emerald-300 bg-emerald-500/15 border-emerald-500/20',
  vessels: 'text-teal-300 bg-teal-500/15 border-teal-500/20',
};

const TIER_ACCENT: Record<LymphaticTier, string> = {
  primary:   'text-green-200 bg-green-600/20 border-green-500/30',
  secondary: 'text-emerald-200 bg-emerald-600/20 border-emerald-500/30',
  vessel:    'text-teal-200 bg-teal-600/20 border-teal-500/30',
};

const KIND_LABEL: Record<string, string> = {
  thymus: 'Thymus',
  spleen: 'Spleen',
  tonsil: 'Tonsil',
  node_head_neck: 'Head & neck node',
  node_axillary: 'Axillary node',
  node_mediastinal: 'Mediastinal node',
  node_abdominal: 'Abdominal / pelvic node',
  node_inguinal: 'Inguinal / lower-limb node',
  duct: 'Lymphatic vessel',
};

// ─── Sub-group spec (inside the Nodes region) ──────────────────────────
//
// The 158 node leaves come from 7 source groups in the Z-Anatomy FBX,
// classified into 5 LymphaticKinds. We surface the kinds as collapsible
// subgroups inside the Nodes region. Organs and Vessels are flat lists.

type SubgroupSpec = {
  key: string;
  label: string;
  match: (entry: LymphaticData) => boolean;
};

const NODE_SUBGROUPS: SubgroupSpec[] = [
  { key: 'node_head_neck',   label: 'Head & neck',          match: (e) => e.kind === 'node_head_neck' },
  { key: 'node_axillary',    label: 'Axillary / upper limb', match: (e) => e.kind === 'node_axillary' },
  { key: 'node_mediastinal', label: 'Mediastinal / thoracic', match: (e) => e.kind === 'node_mediastinal' },
  { key: 'node_abdominal',   label: 'Abdominal & pelvic',   match: (e) => e.kind === 'node_abdominal' },
  { key: 'node_inguinal',    label: 'Inguinal / lower limb', match: (e) => e.kind === 'node_inguinal' },
];

const ORGAN_SUBGROUPS: SubgroupSpec[] = [
  { key: 'primary',   label: 'Primary lymphoid organs',   match: (e) => e.region === 'organs' && e.tier === 'primary' },
  { key: 'secondary', label: 'Secondary lymphoid organs', match: (e) => e.region === 'organs' && e.tier === 'secondary' },
];

const VESSEL_SUBGROUPS: SubgroupSpec[] = [
  { key: 'all_vessels', label: 'Ducts & trunks', match: (e) => e.region === 'vessels' },
];

const REGION_SUBGROUPS: Record<LymphaticRegion, SubgroupSpec[]> = {
  organs:  ORGAN_SUBGROUPS,
  nodes:   NODE_SUBGROUPS,
  vessels: VESSEL_SUBGROUPS,
};

// ─── Side helper ───────────────────────────────────────────────────────

function getSide(slug: string): 'left' | 'right' | 'center' {
  if (/_l$/i.test(slug)) return 'left';
  if (/_r$/i.test(slug)) return 'right';
  return 'center';
}

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: LymphaticData;
  isCurated: boolean;
  rawId: string;
}) {
  const side = getSide(rawId);
  const sideLabel = side === 'center' ? 'midline' : side;
  const kindColor = LYMPHATIC_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {/* Pills row */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span
            className={`px-2 py-0.5 text-[10px] rounded-full border ${TIER_ACCENT[part.tier]}`}
          >
            {tierLabel(part.tier)}
          </span>
          <span
            className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}
          >
            {REGION_LABEL[part.region]}
          </span>
          <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
            {sideLabel}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: kindColor }}
            />
            {KIND_LABEL[part.kind] ?? part.kind}
          </span>
        </div>

        {/* Description card */}
        <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            {isCurated ? (
              <>
                <Info size={12} className="text-cyan-400" />
                <span className="text-cyan-300 text-[10px] font-semibold tracking-wider uppercase">
                  Anatomical role
                </span>
              </>
            ) : (
              <>
                <Info size={12} className="text-emerald-400" />
                <span className="text-emerald-300 text-[10px] font-semibold tracking-wider uppercase">
                  Region-level description
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            {part.description}
          </p>
          {!isCurated && (
            <p className="mt-2 text-[10px] text-gray-500 italic">
              This specific node isn&apos;t in the curated catalogue yet — the
              text above describes its kind-level chain. To add a curated
              entry, edit{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/lymphaticMetadata.ts
              </code>
              .
            </p>
          )}
        </div>
      </div>

      <div className="px-4 pb-3 text-[10px] text-gray-600">
        <span className="text-gray-500">Mesh slug:</span>{' '}
        <code className="text-gray-400">{rawId}</code>
      </div>
    </div>
  );
}

// ─── Browse tab ────────────────────────────────────────────────────────

function BrowseTab({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const selectedId = useAnatomyStore((s) => s.selectedLymphaticId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenLymphaticIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedLymphaticId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleLymphaticVisibility);
  const setHidden = useAnatomyStore((s) => s.setLymphaticHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedLymphaticId);
  const resetVisibility = useAnatomyStore((s) => s.resetLymphaticVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  // Catalogue entries with mesh-backed slugs are the truly clickable
  // set. We don't filter out the headline generic entries (cervical_
  // lymph_nodes etc.) — they're educational anchors visible in Browse
  // even though no mesh maps to them.
  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_LYMPHATIC.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.tier.toLowerCase().includes(q),
    );
  }, [q]);

  const subgroupHiddenState = (childIds: string[]) => {
    const total = childIds.length;
    const hiddenCount = childIds.filter((id) => hiddenSet.has(id)).length;
    return { total, hiddenCount, allHidden: total > 0 && hiddenCount === total };
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Visibility toolbar */}
      <div className="px-3 py-2 border-b border-[#1e293b] flex items-center gap-2">
        <button
          onClick={() => resetVisibility()}
          disabled={hiddenIds.length === 0 && !isolatedId}
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-emerald-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Restore every part and exit isolate mode"
        >
          <RotateCcw size={10} />
          Show all
        </button>
        {isolatedId && (
          <button
            onClick={() => setIsolated(null)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/25 transition-colors"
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

      {/* Search input */}
      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            placeholder="Search nodes, organs, vessels…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-emerald-500/60"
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
          (['organs', 'nodes', 'vessels'] as LymphaticRegion[]).map((region) => (
            <RegionGroup
              key={region}
              region={region}
              selectedId={selectedId}
              hiddenSet={hiddenSet}
              isolatedId={isolatedId}
              onSelect={onSelect}
              onToggleVisibility={toggleVisibility}
              onIsolate={setIsolated}
              onSetHidden={setHidden}
              subgroupHiddenState={subgroupHiddenState}
            />
          ))
        )}
      </div>
    </div>
  );
}

function RegionGroup({
  region,
  selectedId,
  hiddenSet,
  isolatedId,
  onSelect,
  onToggleVisibility,
  onIsolate,
  onSetHidden,
  subgroupHiddenState,
}: {
  region: LymphaticRegion;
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
  const allEntries = useMemo(
    () => ALL_LYMPHATIC.filter((e) => e.region === region),
    [region],
  );
  const allIds = useMemo(() => allEntries.map((e) => e.id), [allEntries]);
  if (allEntries.length === 0) return null;
  const { allHidden } = subgroupHiddenState(allIds);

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
            {allEntries.length}
          </span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of allIds) onSetHidden(id, target);
          }}
          className="px-2 py-2 text-gray-500 hover:text-emerald-300 transition-colors"
          title={allHidden ? `Show all ${REGION_LABEL[region]}` : `Hide all ${REGION_LABEL[region]}`}
        >
          {allHidden ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
      {open && (
        <div className="pb-1">
          {REGION_SUBGROUPS[region].map((sg) => (
            <Subgroup
              key={sg.key}
              subgroup={sg}
              entries={allEntries.filter((e) => sg.match(e))}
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
  entries,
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
  entries: LymphaticData[];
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
  const [open, setOpen] = useState(false);
  if (entries.length === 0) return null;
  const ids = entries.map((e) => e.id);
  const { allHidden } = subgroupHiddenState(ids);

  // Single-entry subgroup — render flat so users don't chase a pointless chevron.
  if (entries.length === 1) {
    const r = entries[0];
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
          <span className="text-[10px] text-gray-600 ml-1">{entries.length}</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of ids) onSetHidden(id, target);
          }}
          className="px-2 py-1 text-gray-500 hover:text-emerald-300 transition-colors"
          title={allHidden ? `Show all ${subgroup.label}` : `Hide all ${subgroup.label}`}
        >
          {allHidden ? <EyeOff size={11} /> : <Eye size={11} />}
        </button>
      </div>
      {open && (
        <ul>
          {entries.map((r) => (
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
  part: LymphaticData;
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
    ? 'bg-emerald-500/10 text-emerald-200'
    : isolated
      ? 'bg-teal-500/10 text-teal-200'
      : hidden
        ? 'text-gray-600'
        : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  const kindColor = LYMPHATIC_COLORS[part.kind];
  return (
    <li className="flex items-center group">
      <button
        onClick={() => onSelect(part.id)}
        className={`flex-1 text-left ${padLeft} pr-2 py-1 text-[11px] transition-colors ${baseClass}`}
      >
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: kindColor }}
          />
          <span className={`block truncate ${hidden ? 'line-through' : ''}`}>
            {part.name}
          </span>
          {part.tier === 'primary' && (
            <Star size={9} className="text-green-300 flex-shrink-0" aria-label="Primary lymphoid organ" />
          )}
        </span>
        {showRegion && (
          <span className="text-[10px] text-gray-500 capitalize block pl-3">
            {REGION_LABEL[part.region]} · {tierLabel(part.tier)}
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
              ? 'text-emerald-400 hover:text-emerald-200'
              : 'text-gray-500 hover:text-emerald-300'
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
            ? 'text-teal-300'
            : 'text-gray-500 hover:text-teal-300'
        }`}
        title={isolated ? 'Exit isolate' : `Isolate ${part.name}`}
      >
        <Focus size={11} />
      </button>
    </li>
  );
}

// ─── Main panel ────────────────────────────────────────────────────────

export default function LymphaticInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedLymphaticId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedLymphaticId);
  const showPanel = useAnatomyStore((s) => s.showLymphaticInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowLymphaticInfoPanel);
  const lymphaticEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'lymphatic')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  // Resolved entry — getLymphaticById always returns *something* for any
  // non-empty slug (synthesized fallback when uncurated). We use the
  // strict variant to know whether to show the "Region-level description"
  // badge in the Details tab.
  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getLymphaticByIdStrict(selectedId);
    const fallback = getLymphaticById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!lymphaticEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyLymphaticName(selectedId) : '';
  const headerName = resolved ? resolved.entry.name : selectedId ? fallbackName : 'Lymphatic';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Droplets size={14} className="text-emerald-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {headerName}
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
                ? 'bg-emerald-500/15 text-emerald-200'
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
                ? 'bg-emerald-500/15 text-emerald-200'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Search size={11} />
            Browse
          </button>
        </div>
      </div>

      {tab === 'details' && selectedId && resolved ? (
        <DetailsTab
          part={resolved.entry}
          isCurated={resolved.isCurated}
          rawId={selectedId}
        />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedId(id)} />
      )}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {ALL_LYMPHATIC.length} curated · click to highlight
      </div>
    </div>
  );
}
