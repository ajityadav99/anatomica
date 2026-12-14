'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_ENDOCRINE,
  ENDOCRINE_COLORS,
  ENDOCRINE_REGION_LABEL,
  ENDOCRINE_KIND_LABEL,
  getEndocrineById,
  getEndocrineByIdStrict,
  prettifyEndocrineName,
  type EndocrineData,
  type EndocrineRegion,
} from '@/data/endocrineMetadata';
import {
  X,
  Sparkles,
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
  Lock,
  FlaskConical,
} from 'lucide-react';

/**
 * EndocrineInfoPanel — right-side panel for the endocrine system
 * (Phase 10).
 *
 * Two tabs (mirrors ReproductiveInfoPanel / UrinaryInfoPanel):
 *   1. "Details" — name, region + kind + side pills, kind colour chip,
 *      hormones secreted (chips), curated description, NEET / exam hooks,
 *      plus a "not yet modelled" note for un-modelled catalogue entries
 *      (currently just the ovary).
 *   2. "Browse"  — all 17 catalogue entries grouped by region (cranial /
 *      cervical / thoracic / abdominal). Each row has hide + isolate
 *      controls; un-modelled rows render as locked. Search across name,
 *      description, hormones, kind.
 */

// ─── Visual config ─────────────────────────────────────────────────────

const REGION_ACCENT: Record<EndocrineRegion, string> = {
  cranial:    'text-purple-300 bg-purple-500/15 border-purple-500/20',
  cervical:   'text-rose-300 bg-rose-500/15 border-rose-500/20',
  thoracic:   'text-pink-300 bg-pink-500/15 border-pink-500/20',
  abdominal:  'text-amber-300 bg-amber-500/15 border-amber-500/20',
};

// ─── Side helper ───────────────────────────────────────────────────────

function sideLabel(side: EndocrineData['side']): string {
  return side === 'center' ? 'midline' : side;
}

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: EndocrineData;
  isCurated: boolean;
  rawId: string;
}) {
  const kindColor = ENDOCRINE_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {/* Pills row */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span
            className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}
          >
            {ENDOCRINE_REGION_LABEL[part.region]}
          </span>
          <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
            {sideLabel(part.side)}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: kindColor }}
            />
            {ENDOCRINE_KIND_LABEL[part.kind]}
          </span>
          {!part.modeled && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-500/10 text-orange-300 text-[10px] rounded-full border border-orange-500/30">
              <Lock size={9} />
              not yet modelled
            </span>
          )}
        </div>

        {/* Hormones */}
        {part.hormones.length > 0 && (
          <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3 mb-3">
            <div className="flex items-center gap-2 mb-2">
              <FlaskConical size={12} className="text-cyan-400" />
              <span className="text-cyan-300 text-[10px] font-semibold tracking-wider uppercase">
                Hormones
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {part.hormones.map((h) => (
                <span
                  key={h}
                  className="px-2 py-0.5 bg-cyan-500/10 text-cyan-200 text-[11px] rounded border border-cyan-500/20"
                >
                  {h}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Description card */}
        <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            {isCurated ? (
              <>
                <Info size={12} className="text-sky-400" />
                <span className="text-sky-300 text-[10px] font-semibold tracking-wider uppercase">
                  Anatomical role
                </span>
              </>
            ) : (
              <>
                <Info size={12} className="text-orange-400" />
                <span className="text-orange-300 text-[10px] font-semibold tracking-wider uppercase">
                  Kind-level description
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            {part.description}
          </p>
          {!isCurated && (
            <p className="mt-2 text-[10px] text-gray-500 italic">
              This leaf isn&apos;t in the curated catalogue yet — the text
              above describes its kind-level role. To add a curated entry,
              edit{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/endocrineMetadata.ts
              </code>
              .
            </p>
          )}
        </div>

        {/* NEET / exam hooks */}
        {part.neet && part.neet.length > 0 && (
          <div className="mt-3 bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Activity size={12} className="text-emerald-400" />
              <span className="text-emerald-300 text-[10px] font-semibold tracking-wider uppercase">
                NEET / exam hooks
              </span>
            </div>
            <ul className="space-y-1">
              {part.neet.map((tip, i) => (
                <li
                  key={i}
                  className="text-[11px] text-gray-300 leading-snug flex gap-1.5"
                >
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
        {!part.modeled && (
          <span className="ml-2 text-orange-400/70">· no 3-D mesh</span>
        )}
      </div>
    </div>
  );
}

// ─── Part row ──────────────────────────────────────────────────────────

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
  part: EndocrineData;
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
  const isUnmodeled = !part.modeled;
  const baseClass = selected
    ? 'bg-sky-500/10 text-sky-200'
    : isolated
      ? 'bg-violet-500/10 text-violet-200'
      : hidden
        ? 'text-gray-600'
        : isUnmodeled
          ? 'text-gray-500 hover:bg-[#1e293b]/30 hover:text-gray-300'
          : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  const kindColor = ENDOCRINE_COLORS[part.kind];
  return (
    <li className="flex items-center group">
      <button
        onClick={() => onSelect(part.id)}
        className={`flex-1 text-left ${padLeft} pr-2 py-1.5 text-[11px] transition-colors ${baseClass}`}
      >
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: kindColor }}
          />
          <span className={`block truncate ${hidden ? 'line-through' : ''}`}>
            {part.name}
          </span>
          {isUnmodeled && (
            <Lock size={9} className="text-orange-400/60 flex-shrink-0" />
          )}
        </span>
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleVisibility(part.id);
        }}
        disabled={isolateActive || isUnmodeled}
        className={`px-1.5 py-1 transition-colors ${
          isolateActive || isUnmodeled
            ? 'text-gray-700 cursor-not-allowed'
            : hidden
              ? 'text-sky-400 hover:text-sky-200'
              : 'text-gray-500 hover:text-sky-300'
        }`}
        title={
          isUnmodeled
            ? 'No 3-D mesh — catalogue entry only'
            : isolateActive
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
          if (isUnmodeled) return;
          onIsolate(isolated ? null : part.id);
        }}
        disabled={isUnmodeled}
        className={`px-1.5 py-1 transition-colors ${
          isUnmodeled
            ? 'text-gray-700 cursor-not-allowed'
            : isolated
              ? 'text-violet-300'
              : 'text-gray-500 hover:text-violet-300'
        }`}
        title={
          isUnmodeled
            ? 'No 3-D mesh to isolate'
            : isolated
              ? 'Exit isolate'
              : `Isolate ${part.name}`
        }
      >
        <Focus size={11} />
      </button>
    </li>
  );
}

// ─── Region group ──────────────────────────────────────────────────────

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
  region: EndocrineRegion;
  selectedId: string | null;
  hiddenSet: Set<string>;
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  onSetHidden: (id: string, hidden: boolean) => void;
}) {
  const [open, setOpen] = useState(true);
  const entries = useMemo(
    () => ALL_ENDOCRINE.filter((e) => e.region === region),
    [region],
  );
  if (entries.length === 0) return null;
  // "Hide all" / "Show all" only considers modeled leaves — un-modelled
  // catalogue entries have no mesh visibility to toggle.
  const modeledIds = entries.filter((e) => e.modeled).map((e) => e.id);
  const allHidden =
    modeledIds.length > 0 && modeledIds.every((id) => hiddenSet.has(id));

  return (
    <div className="border-b border-[#1e293b]">
      <div className="flex items-center group hover:bg-[#1e293b]/30">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 flex items-center gap-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400"
        >
          {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          {ENDOCRINE_REGION_LABEL[region]}
          <span className="text-[10px] text-gray-600 ml-1 normal-case font-normal">
            {entries.length}
          </span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of modeledIds) onSetHidden(id, target);
          }}
          disabled={modeledIds.length === 0}
          className="px-2 py-2 text-gray-500 hover:text-sky-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title={
            allHidden
              ? `Show all ${ENDOCRINE_REGION_LABEL[region]}`
              : `Hide all ${ENDOCRINE_REGION_LABEL[region]}`
          }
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
  const selectedId = useAnatomyStore((s) => s.selectedEndocrineId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenEndocrineIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedEndocrineId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleEndocrineVisibility);
  const setHidden = useAnatomyStore((s) => s.setEndocrineHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedEndocrineId);
  const resetVisibility = useAnatomyStore((s) => s.resetEndocrineVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_ENDOCRINE.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        r.hormones.some((h) => h.toLowerCase().includes(q)),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Cross-system note — several endocrine organs render in two
          systems at once, which is anatomically correct. */}
      <div className="px-3 py-1.5 border-b border-[#1e293b] bg-cyan-500/[0.04]">
        <p className="text-[10px] text-cyan-300/70 leading-snug">
          Several endocrine organs are shared with other systems
          (thymus/lymphatic, pancreas/digestive, testes/reproductive) and
          render in both when enabled — they belong to both.
        </p>
      </div>

      {/* Visibility toolbar */}
      <div className="px-3 py-2 border-b border-[#1e293b] flex items-center gap-2">
        <button
          onClick={() => resetVisibility()}
          disabled={hiddenIds.length === 0 && !isolatedId}
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-sky-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Restore every part and exit isolate mode"
        >
          <RotateCcw size={10} />
          Show all
        </button>
        {isolatedId && (
          <button
            onClick={() => setIsolated(null)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-violet-500/15 border border-violet-500/30 text-violet-200 hover:bg-violet-500/25 transition-colors"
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
            placeholder="Search thyroid, insulin, PTH, ACTH…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-sky-500/60"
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
                  indent={0}
                />
              ))}
            </ul>
          )
        ) : (
          (['cranial', 'cervical', 'thoracic', 'abdominal'] as EndocrineRegion[]).map((region) => (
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

export default function EndocrineInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedEndocrineId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedEndocrineId);
  const showPanel = useAnatomyStore((s) => s.showEndocrineInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowEndocrineInfoPanel);
  const endocrineEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'endocrine')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  // Resolved entry — getEndocrineById always returns *something* for any
  // non-empty slug (synthesized fallback when uncurated). The strict
  // variant tells us whether to show the "Kind-level description" badge.
  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getEndocrineByIdStrict(selectedId);
    const fallback = getEndocrineById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!endocrineEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyEndocrineName(selectedId) : '';
  const headerName = resolved
    ? resolved.entry.name
    : selectedId
      ? fallbackName
      : 'Endocrine';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-cyan-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {headerName}
              </h3>
            </div>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a gland in the 3D model or browse below.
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
                ? 'bg-cyan-500/15 text-cyan-200'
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
                ? 'bg-cyan-500/15 text-cyan-200'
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
        {ALL_ENDOCRINE.length} entries · {ALL_ENDOCRINE.filter((e) => e.modeled).length} modelled · click to highlight
      </div>
    </div>
  );
}
