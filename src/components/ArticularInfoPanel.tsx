'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_ARTICULAR,
  ARTICULAR_COLORS,
  ARTICULAR_REGION_LABEL,
  ARTICULAR_KIND_LABEL,
  getArticularById,
  getArticularByIdStrict,
  prettifyArticularName,
  type ArticularData,
  type ArticularRegion,
  type ArticularKind,
} from '@/data/articularMetadata';
import {
  X,
  Bone,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
  Info,
  Eye,
  EyeOff,
  Focus,
  RotateCcw,
  Activity,
} from 'lucide-react';

/**
 * ArticularInfoPanel — right-side panel for the articular system (Phase 13).
 *
 * Two tabs:
 *   • Details — name + region/kind/side pills, description, facts
 *   • Browse  — full catalogue grouped by region (shoulder → foot), with
 *               hide/isolate controls + full-text search.
 *
 * With 32 curated entries and 250+ raw leaves, the Browse list only
 * shows the curated set; the user reaches uncatalogued structures by
 * clicking them in the 3-D viewport (the fallback synthesises an entry
 * on the fly).
 */

const REGION_ACCENT: Record<ArticularRegion, string> = {
  shoulder: 'text-amber-300 bg-amber-500/15 border-amber-500/20',
  elbow:    'text-orange-300 bg-orange-500/15 border-orange-500/20',
  wrist:    'text-rose-300 bg-rose-500/15 border-rose-500/20',
  hand:     'text-pink-300 bg-pink-500/15 border-pink-500/20',
  pelvis:   'text-purple-300 bg-purple-500/15 border-purple-500/20',
  hip:      'text-violet-300 bg-violet-500/15 border-violet-500/20',
  knee:     'text-indigo-300 bg-indigo-500/15 border-indigo-500/20',
  ankle:    'text-blue-300 bg-blue-500/15 border-blue-500/20',
  foot:     'text-cyan-300 bg-cyan-500/15 border-cyan-500/20',
};

const REGION_ORDER: ArticularRegion[] = [
  'shoulder', 'elbow', 'wrist', 'hand', 'pelvis', 'hip', 'knee', 'ankle', 'foot',
];

const KIND_ORDER: ArticularKind[] = [
  'capsule', 'cartilage', 'labrum_disc', 'meniscus', 'ligament', 'bursa', 'synovial', 'retinaculum',
];

function sideLabel(side: ArticularData['side']): string {
  return side === 'center' ? 'midline' : side;
}

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: ArticularData;
  isCurated: boolean;
  rawId: string;
}) {
  const kindColor = ARTICULAR_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}>
            {ARTICULAR_REGION_LABEL[part.region]}
          </span>
          <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
            {sideLabel(part.side)}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: kindColor }} />
            {ARTICULAR_KIND_LABEL[part.kind]}
          </span>
        </div>

        {part.latin && (
          <p className="text-[11px] italic text-gray-500 mb-2">{part.latin}</p>
        )}

        <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            {isCurated ? (
              <>
                <Info size={12} className="text-amber-400" />
                <span className="text-amber-300 text-[10px] font-semibold tracking-wider uppercase">
                  Anatomical role
                </span>
              </>
            ) : (
              <>
                <Info size={12} className="text-orange-400" />
                <span className="text-orange-300 text-[10px] font-semibold tracking-wider uppercase">
                  Auto-classified
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">{part.description}</p>
          {!isCurated && (
            <p className="mt-2 text-[10px] text-gray-500 italic">
              This leaf isn&apos;t in the curated catalogue yet — kind / region inferred from the name.
              Add a curated entry in{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/articularMetadata.ts
              </code>.
            </p>
          )}
        </div>

        {part.facts && part.facts.length > 0 && (
          <div className="mt-3 bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Activity size={12} className="text-emerald-400" />
              <span className="text-emerald-300 text-[10px] font-semibold tracking-wider uppercase">
                Quick facts
              </span>
            </div>
            <ul className="space-y-1">
              {part.facts.map((tip, i) => (
                <li key={i} className="text-[11px] text-gray-300 leading-snug flex gap-1.5">
                  <span className="text-emerald-500/70 flex-shrink-0">•</span>
                  <span className="whitespace-pre-wrap">{tip}</span>
                </li>
              ))}
            </ul>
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

// ─── Part row + region group ──────────────────────────────────────────

function PartRow({
  part,
  selected,
  hidden,
  isolated,
  isolateActive,
  onSelect,
  onToggleVisibility,
  onIsolate,
  indent = 1,
}: {
  part: ArticularData;
  selected: boolean;
  hidden: boolean;
  isolated: boolean;
  isolateActive: boolean;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  indent?: 0 | 1;
}) {
  const padLeft = indent === 1 ? 'pl-7' : 'pl-4';
  const baseClass = selected
    ? 'bg-amber-500/10 text-amber-200'
    : isolated
      ? 'bg-orange-500/10 text-orange-200'
      : hidden
        ? 'text-gray-600'
        : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  const kindColor = ARTICULAR_COLORS[part.kind];
  return (
    <li className="flex items-center group">
      <button
        onClick={() => onSelect(part.id)}
        className={`flex-1 text-left ${padLeft} pr-2 py-1.5 text-[11px] transition-colors ${baseClass}`}
      >
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: kindColor }} />
          <span className={`block truncate ${hidden ? 'line-through' : ''}`}>{part.name}</span>
        </span>
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onToggleVisibility(part.id); }}
        disabled={isolateActive}
        className={`px-1.5 py-1 transition-colors ${
          isolateActive
            ? 'text-gray-700 cursor-not-allowed'
            : hidden ? 'text-amber-400 hover:text-amber-200' : 'text-gray-500 hover:text-amber-300'
        }`}
        title={isolateActive ? 'Hide disabled in isolate mode' : hidden ? `Show ${part.name}` : `Hide ${part.name}`}
      >
        {hidden ? <EyeOff size={11} /> : <Eye size={11} />}
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onIsolate(isolated ? null : part.id); }}
        className={`px-1.5 py-1 transition-colors ${isolated ? 'text-orange-300' : 'text-gray-500 hover:text-orange-300'}`}
        title={isolated ? 'Exit isolate' : `Isolate ${part.name}`}
      >
        <Focus size={11} />
      </button>
    </li>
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
}: {
  region: ArticularRegion;
  selectedId: string | null;
  hiddenSet: Set<string>;
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  onSetHidden: (id: string, hidden: boolean) => void;
}) {
  const [open, setOpen] = useState(true);
  const entries = useMemo(() => ALL_ARTICULAR.filter((e) => e.region === region), [region]);
  if (entries.length === 0) return null;
  const ids = entries.map((e) => e.id);
  const allHidden = ids.length > 0 && ids.every((id) => hiddenSet.has(id));

  return (
    <div className="border-b border-[#1e293b]">
      <div className="flex items-center group hover:bg-[#1e293b]/30">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 flex items-center gap-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400"
        >
          {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          {ARTICULAR_REGION_LABEL[region]}
          <span className="text-[10px] text-gray-600 ml-1 normal-case font-normal">{entries.length}</span>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); const target = !allHidden; for (const id of ids) onSetHidden(id, target); }}
          className="px-2 py-2 text-gray-500 hover:text-amber-300 transition-colors"
          title={allHidden ? `Show all ${ARTICULAR_REGION_LABEL[region]}` : `Hide all ${ARTICULAR_REGION_LABEL[region]}`}
        >
          {allHidden ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
      {open && (
        <ul className="pb-1">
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
            />
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Browse tab ────────────────────────────────────────────────────────

function BrowseTab({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const selectedId = useAnatomyStore((s) => s.selectedArticularId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenArticularIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedArticularId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleArticularVisibility);
  const setHidden = useAnatomyStore((s) => s.setArticularHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedArticularId);
  const resetVisibility = useAnatomyStore((s) => s.resetArticularVisibility);
  const visibleKinds = useAnatomyStore((s) => s.visibleArticularKinds);
  const toggleKind = useAnatomyStore((s) => s.toggleArticularKind);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_ARTICULAR.filter((r) =>
      r.name.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.kind.toLowerCase().includes(q) ||
      r.region.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1e293b] flex items-center gap-2">
        <button
          onClick={() => resetVisibility()}
          disabled={hiddenIds.length === 0 && !isolatedId}
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-amber-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Restore every structure and exit isolate mode"
        >
          <RotateCcw size={10} />
          Show all
        </button>
        {isolatedId && (
          <button
            onClick={() => setIsolated(null)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-orange-500/15 border border-orange-500/30 text-orange-200 hover:bg-orange-500/25 transition-colors"
            title="Exit isolate mode"
          >
            <Focus size={10} />
            Isolated · exit
          </button>
        )}
        <span className="ml-auto text-[10px] text-gray-600">
          {hiddenIds.length > 0 && !isolatedId
            ? `${hiddenIds.length} hidden`
            : isolatedId ? 'Isolate on' : 'All visible'}
        </span>
      </div>

      {/* Per-kind toggles — hide entire categories across regions */}
      <div className="px-3 py-2 border-b border-[#1e293b]">
        <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-1.5">
          Show kinds
        </p>
        <div className="flex flex-wrap gap-1">
          {KIND_ORDER.map((kind) => {
            const isActive = visibleKinds.includes(kind);
            const color = ARTICULAR_COLORS[kind];
            return (
              <button
                key={kind}
                onClick={() => toggleKind(kind)}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded border transition-colors ${
                  isActive
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                    : 'border-[#2a3a50] bg-[#0d1525] text-gray-600 line-through'
                }`}
                title={`Toggle visibility of all ${ARTICULAR_KIND_LABEL[kind].toLowerCase()}s`}
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                {ARTICULAR_KIND_LABEL[kind]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search ACL, meniscus, capsule…"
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
              No curated structures match &ldquo;{query}&rdquo;. Try clicking the structure directly in the 3-D model.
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
                  indent={0}
                />
              ))}
            </ul>
          )
        ) : (
          REGION_ORDER.map((region) => (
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
            />
          ))
        )}
      </div>
    </div>
  );
}

// ─── Main panel ────────────────────────────────────────────────────────

export default function ArticularInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedArticularId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedArticularId);
  const showPanel = useAnatomyStore((s) => s.showArticularInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowArticularInfoPanel);
  const articularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'articular')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getArticularByIdStrict(selectedId);
    const fallback = getArticularById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!articularEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const headerName = resolved
    ? resolved.entry.name
    : selectedId ? prettifyArticularName(selectedId) : 'Articular';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Bone size={14} className="text-amber-300" />
              <h3 className="text-sm font-semibold text-white truncate">{headerName}</h3>
            </div>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a joint structure in the 3-D model or browse below.
              </p>
            )}
          </div>
          <button onClick={handleClose} className="p-1 text-gray-500 hover:text-white transition-colors flex-shrink-0" aria-label="Close panel">
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-1 mt-3 bg-[#0d1525] rounded p-0.5 border border-[#1e293b]">
          <button
            onClick={() => setTab('details')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'details' ? 'bg-amber-500/15 text-amber-200' : 'text-gray-500 hover:text-gray-300'
            }`}
            disabled={!selectedId}
          >
            <Layers size={11} />
            Details
          </button>
          <button
            onClick={() => setTab('browse')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'browse' ? 'bg-amber-500/15 text-amber-200' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Search size={11} />
            Browse
          </button>
        </div>
      </div>

      {tab === 'details' && selectedId && resolved ? (
        <DetailsTab part={resolved.entry} isCurated={resolved.isCurated} rawId={selectedId} />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedId(id)} />
      )}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {ALL_ARTICULAR.length} curated · 250+ structures loaded
      </div>
    </div>
  );
}
