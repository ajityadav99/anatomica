'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_REPRODUCTIVE,
  REPRODUCTIVE_COLORS,
  REPRODUCTIVE_REGION_LABEL,
  REPRODUCTIVE_KIND_LABEL,
  getReproductiveById,
  getReproductiveByIdStrict,
  prettifyReproductiveName,
  type ReproductiveData,
  type ReproductiveRegion,
} from '@/data/reproductiveMetadata';
import {
  X,
  Dna,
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
 * ReproductiveInfoPanel — right-side panel for the (male) reproductive
 * system (Phase 9).
 *
 * Two tabs (mirrors UrinaryInfoPanel / LymphaticInfoPanel):
 *   1. "Details" — name, region + kind + side pills, kind colour chip,
 *      curated description, and NEET / exam bullet hooks.
 *   2. "Browse"  — all 14 leaves grouped by region (gonads / ducts /
 *      external), each row with hide + isolate controls. Search across
 *      name, description, and kind.
 *
 * With only 14 leaves the catalogue is 100 % curated, so the
 * "region-level description" fallback badge effectively never fires —
 * but the strict / fallback split is wired anyway to stay consistent
 * with the other systems and survive future preprocessor changes.
 *
 * Note: this panel is gated on the reproductive system being enabled,
 * but NOT on gender — a user can still browse the catalogue with the
 * panel open. The 3-D geometry itself is gender-gated in
 * ReproductiveSystem.tsx.
 */

// ─── Visual config ─────────────────────────────────────────────────────

const REGION_ACCENT: Record<ReproductiveRegion, string> = {
  gonads:   'text-sky-300 bg-sky-500/15 border-sky-500/20',
  ducts:    'text-indigo-300 bg-indigo-500/15 border-indigo-500/20',
  external: 'text-violet-300 bg-violet-500/15 border-violet-500/20',
  uterine:       'text-rose-300 bg-rose-500/15 border-rose-500/20',
  tubes_ovaries: 'text-pink-300 bg-pink-500/15 border-pink-500/20',
  vaginal:       'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/20',
};

// ─── Side helper ───────────────────────────────────────────────────────

function sideLabel(side: ReproductiveData['side']): string {
  return side === 'center' ? 'midline' : side;
}

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: ReproductiveData;
  isCurated: boolean;
  rawId: string;
}) {
  const kindColor = REPRODUCTIVE_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {/* Pills row */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span
            className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}
          >
            {REPRODUCTIVE_REGION_LABEL[part.region]}
          </span>
          <span className="px-2 py-0.5 bg-[#1e293b] text-gray-400 text-[10px] rounded-full border border-[#2a3a50] capitalize">
            {sideLabel(part.side)}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: kindColor }}
            />
            {REPRODUCTIVE_KIND_LABEL[part.kind]}
          </span>
        </div>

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
              This leaf isn&apos;t in the curated catalogue yet — the text
              above describes its kind-level role. To add a curated entry,
              edit{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/reproductiveMetadata.ts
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
  part: ReproductiveData;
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
    ? 'bg-sky-500/10 text-sky-200'
    : isolated
      ? 'bg-violet-500/10 text-violet-200'
      : hidden
        ? 'text-gray-600'
        : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  const kindColor = REPRODUCTIVE_COLORS[part.kind];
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
        </span>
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
              ? 'text-sky-400 hover:text-sky-200'
              : 'text-gray-500 hover:text-sky-300'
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
          isolated ? 'text-violet-300' : 'text-gray-500 hover:text-violet-300'
        }`}
        title={isolated ? 'Exit isolate' : `Isolate ${part.name}`}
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
  region: ReproductiveRegion;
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
    () => ALL_REPRODUCTIVE.filter((e) => e.region === region),
    [region],
  );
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
          {REPRODUCTIVE_REGION_LABEL[region]}
          <span className="text-[10px] text-gray-600 ml-1 normal-case font-normal">
            {entries.length}
          </span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of ids) onSetHidden(id, target);
          }}
          className="px-2 py-2 text-gray-500 hover:text-sky-300 transition-colors"
          title={
            allHidden
              ? `Show all ${REPRODUCTIVE_REGION_LABEL[region]}`
              : `Hide all ${REPRODUCTIVE_REGION_LABEL[region]}`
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
  const selectedId = useAnatomyStore((s) => s.selectedReproductiveId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenReproductiveIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedReproductiveId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleReproductiveVisibility);
  const setHidden = useAnatomyStore((s) => s.setReproductiveHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedReproductiveId);
  const resetVisibility = useAnatomyStore((s) => s.resetReproductiveVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_REPRODUCTIVE.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Gender note — the catalogue is browsable regardless of gender,
          but the 3-D geometry only renders for a male body. */}
      <div className="px-3 py-1.5 border-b border-[#1e293b] bg-sky-500/[0.04]">
        <p className="text-[10px] text-sky-300/70 leading-snug">
          Male reproductive anatomy. The 3-D model is shown only when the
          gender toggle is set to male.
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
            placeholder="Search testis, prostate, vas deferens…"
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
          (['gonads', 'ducts', 'external'] as ReproductiveRegion[]).map((region) => (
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

export default function ReproductiveInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedReproductiveId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedReproductiveId);
  const showPanel = useAnatomyStore((s) => s.showReproductiveInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowReproductiveInfoPanel);
  const reproductiveEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'reproductive')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  // Resolved entry — getReproductiveById always returns *something* for
  // any non-empty slug (synthesized fallback when uncurated). The strict
  // variant tells us whether to show the "Region-level description" badge.
  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getReproductiveByIdStrict(selectedId);
    const fallback = getReproductiveById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!reproductiveEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyReproductiveName(selectedId) : '';
  const headerName = resolved
    ? resolved.entry.name
    : selectedId
      ? fallbackName
      : 'Reproductive';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Dna size={14} className="text-sky-400" />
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
                ? 'bg-sky-500/15 text-sky-200'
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
                ? 'bg-sky-500/15 text-sky-200'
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
        {ALL_REPRODUCTIVE.length} curated · click to highlight
      </div>
    </div>
  );
}
