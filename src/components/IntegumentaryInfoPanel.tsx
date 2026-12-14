'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_INTEGUMENTARY,
  INTEGUMENTARY_COLORS,
  INTEGUMENTARY_REGION_LABEL,
  INTEGUMENTARY_KIND_LABEL,
  SKIN_SAMPLE_PROFILES,
  getIntegumentaryById,
  getIntegumentaryByIdStrict,
  prettifyIntegumentaryName,
  type IntegumentaryData,
  type IntegumentaryRegion,
  type SkinSampleSite,
} from '@/data/integumentaryMetadata';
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
  Sun,
} from 'lucide-react';

/**
 * IntegumentaryInfoPanel — right-side panel for the integumentary system
 * (Phase 11).
 *
 * Three tabs:
 *   1. "Details"  — name, region + kind pills, kind colour chip, the
 *                   curated description, and bite-sized facts.
 *   2. "Browse"   — all 24 catalogued parts grouped by region, with hide
 *                   + isolate controls and full-text search.
 *   3. "Sample"   — segmented control to swap between thick / thin /
 *                   scalp skin profiles; surfaces the SKIN_SAMPLE_PROFILES
 *                   summary text so the user understands what each
 *                   profile represents.
 *
 * Pattern mirrors UrinaryInfoPanel exactly so the rest of the app
 * (KeyboardHandler, layout, etc.) treats it identically.
 */

// ─── Visual config ─────────────────────────────────────────────────────

const REGION_ACCENT: Record<IntegumentaryRegion, string> = {
  epidermis:  'text-amber-300 bg-amber-500/15 border-amber-500/20',
  dermis:     'text-rose-300 bg-rose-500/15 border-rose-500/20',
  hypodermis: 'text-yellow-300 bg-yellow-500/15 border-yellow-500/20',
  appendages: 'text-orange-300 bg-orange-500/15 border-orange-500/20',
  sensory:    'text-violet-300 bg-violet-500/15 border-violet-500/20',
};

const REGION_ORDER: IntegumentaryRegion[] = [
  'epidermis',
  'dermis',
  'hypodermis',
  'appendages',
  'sensory',
];

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: IntegumentaryData;
  isCurated: boolean;
  rawId: string;
}) {
  const kindColor = INTEGUMENTARY_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {/* Pills row */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span
            className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[part.region]}`}
          >
            {INTEGUMENTARY_REGION_LABEL[part.region]}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: kindColor }}
            />
            {INTEGUMENTARY_KIND_LABEL[part.kind]}
          </span>
          {part.prominentIn && (
            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-300 text-[10px] rounded-full border border-sky-500/20">
              {part.prominentIn}
            </span>
          )}
        </div>

        {/* Latin name if any */}
        {part.latin && (
          <p className="text-[11px] italic text-gray-500 mb-2">{part.latin}</p>
        )}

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
                  Kind-level fallback
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            {part.description}
          </p>
          {!isCurated && (
            <p className="mt-2 text-[10px] text-gray-500 italic">
              This mesh isn&apos;t in the curated catalogue yet — the text
              above is the kind-level fallback. Add a curated entry in{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/integumentaryMetadata.ts
              </code>
              .
            </p>
          )}
        </div>

        {/* Facts hooks */}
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
  part: IntegumentaryData;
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
    ? 'bg-rose-500/10 text-rose-200'
    : isolated
      ? 'bg-orange-500/10 text-orange-200'
      : hidden
        ? 'text-gray-600'
        : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  const kindColor = INTEGUMENTARY_COLORS[part.kind];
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
          isolated ? 'text-orange-300' : 'text-gray-500 hover:text-orange-300'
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
  region: IntegumentaryRegion;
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
    () => ALL_INTEGUMENTARY.filter((e) => e.region === region),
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
          {INTEGUMENTARY_REGION_LABEL[region]}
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
          className="px-2 py-2 text-gray-500 hover:text-rose-300 transition-colors"
          title={
            allHidden
              ? `Show all ${INTEGUMENTARY_REGION_LABEL[region]}`
              : `Hide all ${INTEGUMENTARY_REGION_LABEL[region]}`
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
  const selectedId = useAnatomyStore((s) => s.selectedIntegumentaryId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenIntegumentaryIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedIntegumentaryId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleIntegumentaryVisibility);
  const setHidden = useAnatomyStore((s) => s.setIntegumentaryHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedIntegumentaryId);
  const resetVisibility = useAnatomyStore((s) => s.resetIntegumentaryVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_INTEGUMENTARY.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        (r.latin?.toLowerCase().includes(q) ?? false),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Visibility toolbar */}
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
            placeholder="Search epidermis, Meissner, hair…"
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

// ─── Sample tab ────────────────────────────────────────────────────────
//
// Segmented selector for the three skin profile presets (thick / thin /
// scalp). Switching the profile rebuilds the procedural skin block so
// the user can compare textbook reference sites without leaving the
// system view.

function SampleTab() {
  const skinSampleSite = useAnatomyStore((s) => s.skinSampleSite);
  const setSkinSampleSite = useAnatomyStore((s) => s.setSkinSampleSite);
  const sweatPulse = useAnatomyStore((s) => s.sweatPulseEnabled);
  const toggleSweatPulse = useAnatomyStore((s) => s.toggleSweatPulse);

  const sites: SkinSampleSite[] = ['thick', 'thin', 'scalp'];
  const active = SKIN_SAMPLE_PROFILES[skinSampleSite];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-3 space-y-3">
      <div>
        <p className="text-[10px] font-semibold tracking-wider uppercase text-gray-500 mb-2">
          Skin sample site
        </p>
        <div className="grid grid-cols-3 gap-1 bg-[#0d1525] p-0.5 rounded border border-[#1e293b]">
          {sites.map((site) => {
            const p = SKIN_SAMPLE_PROFILES[site];
            const isActive = site === skinSampleSite;
            return (
              <button
                key={site}
                onClick={() => setSkinSampleSite(site)}
                className={`flex flex-col items-start gap-0.5 px-2 py-2 rounded text-[10px] transition-colors text-left ${
                  isActive
                    ? 'bg-rose-500/15 text-rose-200'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-[#1e293b]/40'
                }`}
              >
                <span className="font-semibold">{p.label}</span>
                <span className="text-[9px] text-gray-500 leading-tight">
                  {p.bodyExample}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active profile summary */}
      <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
        <div className="flex items-center gap-2 mb-2">
          <Sun size={12} className="text-rose-300" />
          <span className="text-rose-300 text-[10px] font-semibold tracking-wider uppercase">
            {active.label}
          </span>
        </div>
        <p className="text-xs text-gray-300 leading-relaxed">{active.summary}</p>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
          <dt className="text-gray-500">Epidermis</dt>
          <dd className="text-gray-300 text-right tabular-nums">
            {active.epidermisThickness.toFixed(1)} cm magnified
          </dd>
          <dt className="text-gray-500">Dermis</dt>
          <dd className="text-gray-300 text-right tabular-nums">
            {active.dermisThickness.toFixed(1)} cm magnified
          </dd>
          <dt className="text-gray-500">Hypodermis</dt>
          <dd className="text-gray-300 text-right tabular-nums">
            {active.hypodermisThickness.toFixed(1)} cm magnified
          </dd>
          <dt className="text-gray-500">Stratum lucidum</dt>
          <dd className="text-right">
            {active.hasLucidum ? (
              <span className="text-emerald-300">present</span>
            ) : (
              <span className="text-gray-600">absent</span>
            )}
          </dd>
          <dt className="text-gray-500">Hair follicles</dt>
          <dd className="text-right">
            {active.hasHairFollicles ? (
              <span className="text-emerald-300">{active.follicleCount}</span>
            ) : (
              <span className="text-gray-600">none</span>
            )}
          </dd>
          <dt className="text-gray-500">Meissner / Pacinian</dt>
          <dd className="text-right">
            {active.hasMeissner || active.hasPacinian ? (
              <span className="text-emerald-300">
                {[active.hasMeissner && 'Meissner', active.hasPacinian && 'Pacinian']
                  .filter(Boolean)
                  .join(' + ')}
              </span>
            ) : (
              <span className="text-gray-600">free endings only</span>
            )}
          </dd>
          <dt className="text-gray-500">Eccrine glands</dt>
          <dd className="text-gray-300 text-right tabular-nums">
            {active.eccrineCount}
          </dd>
        </dl>
      </div>

      {/* Sweat pulse toggle */}
      <button
        onClick={() => toggleSweatPulse()}
        className={`w-full flex items-center justify-between px-3 py-2 rounded border transition-colors text-[11px] ${
          sweatPulse
            ? 'bg-rose-500/15 text-rose-200 border-rose-500/30 hover:bg-rose-500/25'
            : 'bg-[#0d1525] text-gray-400 border-[#2a3a50] hover:text-gray-200'
        }`}
        title="Toggle the subtle eccrine gland 'secretion' pulse animation"
      >
        <span className="flex items-center gap-2">
          <Activity size={12} />
          Sweat pulse
        </span>
        <span
          className={`text-[10px] tracking-wider uppercase ${
            sweatPulse ? 'text-rose-300' : 'text-gray-500'
          }`}
        >
          {sweatPulse ? 'On' : 'Off'}
        </span>
      </button>
    </div>
  );
}

// ─── Main panel ────────────────────────────────────────────────────────

export default function IntegumentaryInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedIntegumentaryId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedIntegumentaryId);
  const showPanel = useAnatomyStore((s) => s.showIntegumentaryInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowIntegumentaryInfoPanel);
  const integumentaryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'integumentary')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse' | 'sample'>('browse');

  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getIntegumentaryByIdStrict(selectedId);
    const fallback = getIntegumentaryById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  // Auto-jump to Details when something is selected.
  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!integumentaryEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyIntegumentaryName(selectedId) : '';
  const headerName = resolved
    ? resolved.entry.name
    : selectedId
      ? fallbackName
      : 'Integumentary';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-rose-300" />
              <h3 className="text-sm font-semibold text-white truncate">
                {headerName}
              </h3>
            </div>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a layer in the cross-section or browse below.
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
          <button
            onClick={() => setTab('sample')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'sample'
                ? 'bg-rose-500/15 text-rose-200'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Sun size={11} />
            Sample
          </button>
        </div>
      </div>

      {tab === 'details' && selectedId && resolved ? (
        <DetailsTab
          part={resolved.entry}
          isCurated={resolved.isCurated}
          rawId={selectedId}
        />
      ) : tab === 'sample' ? (
        <SampleTab />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedId(id)} />
      )}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {ALL_INTEGUMENTARY.length} structures curated · click a layer to inspect
      </div>
    </div>
  );
}
