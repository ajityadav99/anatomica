'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_NERVOUS,
  NERVOUS_COLORS,
  getNervousById,
  type NervousData,
  type NervousRegion,
  type NervousType,
} from '@/data/nervousMetadata';
import {
  X,
  Brain,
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
 * NervousInfoPanel — right-side panel for the nervous system.
 *
 * Two tabs (mirrors LymphaticInfoPanel / DigestiveInfoPanel):
 *   1. "Details" — name, region pill, type pill, side, kind colour chip,
 *      curated description, or a "branch not yet annotated" fallback for
 *      uncurated meshes.
 *   2. "Browse"  — every entry in ALL_NERVOUS, grouped by region with
 *      sub-grouping inside each region by NervousType. Search across
 *      name, description, and type.
 *
 * Z-Anatomy ships ~580 leaves; only ~75 are curated in nervousMetadata.ts.
 * The other ~500 still highlight + hover-label correctly — they just
 * don't have a curated description, and the Details tab tells the user
 * so when they click one.
 */

// ─── Visual config ─────────────────────────────────────────────────────

const REGION_LABEL: Record<NervousRegion, string> = {
  central:    'Central NS',
  cranial:    'Cranial Nerves',
  peripheral: 'Peripheral NS',
  sense:      'Special Senses',
};

const REGION_ACCENT: Record<NervousRegion, string> = {
  central:    'text-rose-300 bg-rose-500/15 border-rose-500/20',
  cranial:    'text-amber-300 bg-amber-500/15 border-amber-500/20',
  peripheral: 'text-yellow-300 bg-yellow-500/15 border-yellow-500/20',
  sense:      'text-sky-300 bg-sky-500/15 border-sky-500/20',
};

const TYPE_LABEL: Record<NervousType, string> = {
  brain: 'Cerebrum',
  cerebellum: 'Cerebellum',
  brainstem: 'Brainstem',
  spinal_cord: 'Spinal cord',
  meninges: 'Meninges',
  ventricle: 'Ventricle',
  cranial_nerve: 'Cranial nerve',
  spinal_nerve: 'Spinal nerve',
  plexus: 'Plexus',
  peripheral_nerve: 'Peripheral nerve',
  ganglion: 'Ganglion',
  autonomic: 'Autonomic',
  eye: 'Eye',
  ear: 'Ear',
};

// Sub-grouping inside each region by NervousType. Order chosen to read
// anatomically top-down within each region.
const REGION_TYPE_ORDER: Record<NervousRegion, NervousType[]> = {
  central:    ['brain', 'cerebellum', 'brainstem', 'spinal_cord', 'meninges', 'ventricle'],
  cranial:    ['cranial_nerve'],
  peripheral: ['spinal_nerve', 'plexus', 'peripheral_nerve', 'ganglion', 'autonomic'],
  sense:      ['eye', 'ear'],
};

// ─── Helpers ───────────────────────────────────────────────────────────

function getSide(slug: string): 'left' | 'right' | 'center' {
  if (/_l$/i.test(slug)) return 'left';
  if (/_r$/i.test(slug)) return 'right';
  return 'center';
}

function prettifyNervousSlug(raw: string): string {
  return raw
    .replace(/_(r|l)$/i, (_, s) => (s === 'r' ? ' (R)' : ' (L)'))
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function kindColor(type: NervousType): string {
  return (NERVOUS_COLORS as unknown as Record<string, string>)[type] ?? '#888';
}

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  fallbackName,
  rawId,
}: {
  part: NervousData | null;
  fallbackName: string;
  rawId: string;
}) {
  const side = getSide(rawId);
  const sideLabel = side === 'center' ? 'midline' : side;

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {/* Pills row */}
        {part ? (
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span
              className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}
            >
              {REGION_LABEL[part.region]}
            </span>
            <span className="px-2 py-0.5 bg-purple-500/15 text-purple-300 text-[10px] rounded-full border border-purple-500/20 capitalize">
              {TYPE_LABEL[part.type]}
            </span>
            <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
              {sideLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: kindColor(part.type) }}
              />
              {part.type.replace(/_/g, ' ')}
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

        {/* Description card */}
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
              is part of the nervous system but doesn&apos;t have a curated
              description yet. The Z-Anatomy GLBs ship ~580 leaves; only
              the ~75 "headline" structures are annotated. To add a
              curated entry, edit{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/nervousMetadata.ts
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

// ─── Browse tab ────────────────────────────────────────────────────────

function BrowseTab({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const selectedId = useAnatomyStore((s) => s.selectedNervousId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenNervousIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedNervousId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleNervousVisibility);
  const setHidden = useAnatomyStore((s) => s.setNervousHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedNervousId);
  const resetVisibility = useAnatomyStore((s) => s.resetNervousVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_NERVOUS.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q),
    );
  }, [q]);

  const subgroupHiddenState = (childIds: string[]) => {
    const total = childIds.length;
    const hiddenCount = childIds.filter((id) => hiddenSet.has(id)).length;
    return { total, hiddenCount, allHidden: total > 0 && hiddenCount === total };
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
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
            placeholder="Search nerves, brain, ganglia…"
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
          (['central', 'cranial', 'peripheral', 'sense'] as NervousRegion[]).map((region) => (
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
  region: NervousRegion;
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
    () => ALL_NERVOUS.filter((e) => e.region === region),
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
          className="px-2 py-2 text-gray-500 hover:text-amber-300 transition-colors"
          title={allHidden ? `Show all ${REGION_LABEL[region]}` : `Hide all ${REGION_LABEL[region]}`}
        >
          {allHidden ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
      {open && (
        <div className="pb-1">
          {REGION_TYPE_ORDER[region].map((type) => {
            const entries = allEntries.filter((e) => e.type === type);
            if (entries.length === 0) return null;
            return (
              <TypeSubgroup
                key={type}
                type={type}
                entries={entries}
                selectedId={selectedId}
                hiddenSet={hiddenSet}
                isolatedId={isolatedId}
                onSelect={onSelect}
                onToggleVisibility={onToggleVisibility}
                onIsolate={onIsolate}
                onSetHidden={onSetHidden}
                subgroupHiddenState={subgroupHiddenState}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function TypeSubgroup({
  type,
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
  type: NervousType;
  entries: NervousData[];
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
          <span className="font-medium">{TYPE_LABEL[type]}</span>
          <span className="text-[10px] text-gray-600 ml-1">{entries.length}</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of ids) onSetHidden(id, target);
          }}
          className="px-2 py-1 text-gray-500 hover:text-amber-300 transition-colors"
          title={allHidden ? `Show all ${TYPE_LABEL[type]}` : `Hide all ${TYPE_LABEL[type]}`}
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
  part: NervousData;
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
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: kindColor(part.type) }}
          />
          <span className={`block truncate ${hidden ? 'line-through' : ''}`}>
            {part.name}
          </span>
        </span>
        {showRegion && (
          <span className="text-[10px] text-gray-500 capitalize block pl-3">
            {REGION_LABEL[part.region]} · {TYPE_LABEL[part.type]}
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

// ─── Main panel ────────────────────────────────────────────────────────

export default function NervousInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedNervousId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedNervousId);
  const showPanel = useAnatomyStore((s) => s.showNervousInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowNervousInfoPanel);
  const nervousEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'nervous')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  const part = useMemo(
    () => (selectedId ? (getNervousById(selectedId) ?? null) : null),
    [selectedId],
  );

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!nervousEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyNervousSlug(selectedId) : '';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Brain size={14} className="text-amber-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {part ? part.name : selectedId ? fallbackName : 'Nervous'}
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
        {ALL_NERVOUS.length} curated · click to highlight
      </div>
    </div>
  );
}
