'use client';

import { useEffect, useMemo, useState } from 'react';
import { openPanels } from '@/lib/showStructure';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_NEPHRON,
  NEPHRON_COLORS,
  NEPHRON_KIND_LABEL,
  NEPHRON_ATTRIBUTION,
  getNephronById,
  getNephronByIdStrict,
  prettifyNephronName,
  type NephronData,
} from '@/data/nephronMetadata';
import {
  X,
  Droplet,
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
  Microscope,
  ExternalLink,
} from 'lucide-react';

/**
 * NephronInfoPanel — right-side panel for the magnified nephron inset
 * (Phase 16, histology). Mirrors UrinaryInfoPanel's two-tab pattern
 * (Details + Browse), but organises the 10 leaves by `zone` instead of
 * by `region` since the nephron is a single functional unit rather than
 * a multi-organ system.
 *
 * Mounts beside UrinaryInfoPanel in AnatomicaApp. Both panels can be
 * open at once — the user can browse a kidney part in the urinary panel
 * and a tubule segment in this panel without losing either selection.
 *
 * Footer carries the required CC BY 4.0 attribution to Novsred (the
 * Sketchfab author).
 */

type NephronZone = NephronData['zone'];

// ─── Visual config ─────────────────────────────────────────────────────

const ZONE_LABEL: Record<NephronZone, string> = {
  vascular:   'Vascular pole',
  corpuscle:  'Renal corpuscle',
  tubule:     'Tubular segments',
  collecting: 'Collecting duct',
};

const ZONE_ACCENT: Record<NephronZone, string> = {
  vascular:   'text-rose-300 bg-rose-500/15 border-rose-500/20',
  corpuscle:  'text-amber-300 bg-amber-500/15 border-amber-500/20',
  tubule:     'text-yellow-300 bg-yellow-500/15 border-yellow-500/20',
  collecting: 'text-violet-300 bg-violet-500/15 border-violet-500/20',
};

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: NephronData;
  isCurated: boolean;
  rawId: string;
}) {
  const kindColor = NEPHRON_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {/* Pills row — zone + kind chip with colour cue */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span
            className={`px-2 py-0.5 text-[10px] rounded-full border ${ZONE_ACCENT[part.zone]}`}
          >
            {ZONE_LABEL[part.zone]}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: kindColor }}
            />
            {NEPHRON_KIND_LABEL[part.kind]}
          </span>
        </div>

        {/* Description card */}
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
              This leaf isn&apos;t curated yet — the text above describes
              its kind. Edit{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/nephronMetadata.ts
              </code>{' '}
              to add a specific entry.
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
  part: NephronData;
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
  const kindColor = NEPHRON_COLORS[part.kind];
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
          isolated ? 'text-orange-300' : 'text-gray-500 hover:text-orange-300'
        }`}
        title={isolated ? 'Exit isolate' : `Isolate ${part.name}`}
      >
        <Focus size={11} />
      </button>
    </li>
  );
}

// ─── Zone group ────────────────────────────────────────────────────────

function ZoneGroup({
  zone,
  selectedId,
  hiddenSet,
  isolatedId,
  onSelect,
  onToggleVisibility,
  onIsolate,
  onSetHidden,
}: {
  zone: NephronZone;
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
    () => ALL_NEPHRON.filter((e) => e.zone === zone),
    [zone],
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
          {ZONE_LABEL[zone]}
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
          className="px-2 py-2 text-gray-500 hover:text-amber-300 transition-colors"
          title={
            allHidden
              ? `Show all ${ZONE_LABEL[zone]}`
              : `Hide all ${ZONE_LABEL[zone]}`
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
  const selectedId = useAnatomyStore((s) => s.selectedNephronId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenNephronIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedNephronId);
  // The nephron slice doesn't carry a per-leaf toggle for visibility on
  // the toolbar, so we drive hide/show via setNephronHidden directly.
  const setHidden = useAnatomyStore((s) => s.setNephronHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedNephronId);

  const toggleVisibility = (id: string) => {
    setHidden(id, !hiddenIds.includes(id));
  };
  const resetVisibility = () => {
    for (const id of hiddenIds) setHidden(id, false);
    setIsolated(null);
  };
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_NEPHRON.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q),
    );
  }, [q]);

  const ZONES_IN_ORDER: NephronZone[] = ['vascular', 'corpuscle', 'tubule', 'collecting'];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Visibility toolbar */}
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
            placeholder="Search glomerulus, loop of Henle, ADH…"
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
                  indent={0}
                />
              ))}
            </ul>
          )
        ) : (
          ZONES_IN_ORDER.map((zone) => (
            <ZoneGroup
              key={zone}
              zone={zone}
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

export default function NephronInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedNephronId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedNephronId);
  const showPanel = useAnatomyStore((s) => s.showNephronInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowNephronInfoPanel);
  const urinaryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'urinary')?.enabled ?? false,
  );
  const insetVisible = useAnatomyStore((s) => s.nephronInsetVisible);
  const hasNeighbour = useAnatomyStore((s) => openPanels(s).some((id) => id !== 'nephron' && id !== 'neuron'));

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  // Resolved entry — getNephronById always returns *something* for any
  // non-empty slug (synthesized fallback when uncurated). The strict
  // variant tells us whether to show the kind-level fallback badge.
  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getNephronByIdStrict(selectedId);
    const fallback = getNephronById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  // The nephron panel is only meaningful when both the urinary system is
  // on AND the inset itself is visible. Otherwise the user couldn't see
  // the structures the panel is referring to.
  if (!urinaryEnabled || !insetVisible || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyNephronName(selectedId) : '';
  const headerName = resolved
    ? resolved.entry.name
    : selectedId
      ? fallbackName
      : 'Nephron';

  return (
    <div className={`absolute ${hasNeighbour ? 'right-80' : 'right-0'} top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right`}>
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Microscope size={14} className="text-amber-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {headerName}
              </h3>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5 uppercase tracking-wider">
              Histology inset · 10 leaves
            </p>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-1">
                Click a part of the magnified inset to the right of the body, or browse below.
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

      {tab === 'details' && selectedId && resolved ? (
        <DetailsTab
          part={resolved.entry}
          isCurated={resolved.isCurated}
          rawId={selectedId}
        />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedId(id)} />
      )}

      {/* Required CC BY 4.0 attribution — Sketchfab model by Novsred. */}
      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0 leading-snug">
        <div>
          Model:{' '}
          <a
            href={NEPHRON_ATTRIBUTION.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-400/80 hover:text-amber-300 inline-flex items-center gap-0.5"
          >
            {NEPHRON_ATTRIBUTION.title}
            <ExternalLink size={9} />
          </a>{' '}
          by {NEPHRON_ATTRIBUTION.author}
        </div>
        <div>
          Licensed under <span className="text-gray-500">{NEPHRON_ATTRIBUTION.license}</span>{' '}
          · {ALL_NEPHRON.length} curated leaves
        </div>
      </div>
    </div>
  );
}

// Suppress unused — kept available for downstream sidebars / search.
void Droplet;
