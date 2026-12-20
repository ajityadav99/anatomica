'use client';

import { useEffect, useMemo, useState } from 'react';
import { openPanels } from '@/lib/showStructure';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_NEURON,
  NEURON_COLORS,
  NEURON_KIND_LABEL,
  NEURON_ZONE_LABEL,
  NEURON_ATTRIBUTION,
  getNeuronById,
  getNeuronByIdStrict,
  prettifyNeuronName,
  type NeuronData,
} from '@/data/neuronMetadata';
import {
  X,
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
  Brain,
  ExternalLink,
  Zap,
} from 'lucide-react';

/**
 * NeuronInfoPanel — right-side panel for the neuron + synapse insets
 * (Phase 16). Mirrors NephronInfoPanel: two-tab pattern (Details +
 * Browse), parts grouped by zone (cell_body / dendrites / axon /
 * synapse). Footer carries the optional Versal CC BY 4.0 attribution.
 *
 * Stacks left of the panels that are open already, such as UrinaryInfoPanel
 * and NephronInfoPanel — three nested histology panels would push the user
 * out of the viewport, so the panel is self-gating: it only renders when the
 * neuron inset is on.
 */

type NeuronZone = NeuronData['zone'];

const ZONE_ACCENT: Record<NeuronZone, string> = {
  cell_body: 'text-purple-300 bg-purple-500/15 border-purple-500/20',
  dendrites: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/20',
  axon:      'text-cyan-300 bg-cyan-500/15 border-cyan-500/20',
  synapse:   'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/20',
};

// ─── Details tab ───────────────────────────────────────────────────────

function DetailsTab({
  part,
  isCurated,
  rawId,
}: {
  part: NeuronData;
  isCurated: boolean;
  rawId: string;
}) {
  const kindColor = NEURON_COLORS[part.kind];

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className={`px-2 py-0.5 text-[10px] rounded-full border ${ZONE_ACCENT[part.zone]}`}>
            {NEURON_ZONE_LABEL[part.zone]}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: kindColor }} />
            {NEURON_KIND_LABEL[part.kind]}
          </span>
        </div>

        <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            {isCurated ? (
              <>
                <Info size={12} className="text-purple-400" />
                <span className="text-purple-300 text-[10px] font-semibold tracking-wider uppercase">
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
          <p className="text-xs text-gray-300 leading-relaxed">{part.description}</p>
        </div>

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

// ─── Row + group ──────────────────────────────────────────────────────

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
  part: NeuronData;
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
    ? 'bg-purple-500/10 text-purple-200'
    : isolated
      ? 'bg-orange-500/10 text-orange-200'
      : hidden
        ? 'text-gray-600'
        : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
  const kindColor = NEURON_COLORS[part.kind];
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
            : hidden ? 'text-purple-400 hover:text-purple-200' : 'text-gray-500 hover:text-purple-300'
        }`}
        title={isolateActive ? 'Hide is disabled while isolate mode is active' : hidden ? `Show ${part.name}` : `Hide ${part.name}`}
      >
        {hidden ? <EyeOff size={11} /> : <Eye size={11} />}
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onIsolate(isolated ? null : part.id); }}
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
  zone: NeuronZone;
  selectedId: string | null;
  hiddenSet: Set<string>;
  isolatedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onIsolate: (id: string | null) => void;
  onSetHidden: (id: string, hidden: boolean) => void;
}) {
  const [open, setOpen] = useState(true);
  const entries = useMemo(() => ALL_NEURON.filter((e) => e.zone === zone), [zone]);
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
          {NEURON_ZONE_LABEL[zone]}
          <span className="text-[10px] text-gray-600 ml-1 normal-case font-normal">{entries.length}</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const target = !allHidden;
            for (const id of ids) onSetHidden(id, target);
          }}
          className="px-2 py-2 text-gray-500 hover:text-purple-300 transition-colors"
          title={allHidden ? `Show all ${NEURON_ZONE_LABEL[zone]}` : `Hide all ${NEURON_ZONE_LABEL[zone]}`}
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
  const selectedId = useAnatomyStore((s) => s.selectedNeuronId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenNeuronIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedNeuronId);
  const setHidden = useAnatomyStore((s) => s.setNeuronHidden);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedNeuronId);
  const apEnabled = useAnatomyStore((s) => s.actionPotentialEnabled);
  const toggleAp = useAnatomyStore((s) => s.toggleActionPotential);

  const toggleVisibility = (id: string) => setHidden(id, !hiddenIds.includes(id));
  const resetVisibility = () => {
    for (const id of hiddenIds) setHidden(id, false);
    setIsolated(null);
  };
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_NEURON.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.kind.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q),
    );
  }, [q]);

  const ZONES: NeuronZone[] = ['cell_body', 'dendrites', 'axon', 'synapse'];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1e293b] flex items-center gap-2">
        <button
          onClick={() => resetVisibility()}
          disabled={hiddenIds.length === 0 && !isolatedId}
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-purple-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Restore every part and exit isolate mode"
        >
          <RotateCcw size={10} />
          Show all
        </button>
        <button
          onClick={() => toggleAp()}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] rounded border transition-colors ${
            apEnabled
              ? 'text-cyan-200 bg-cyan-500/15 border-cyan-500/30 hover:bg-cyan-500/25'
              : 'text-gray-500 bg-[#0d1525] border-[#2a3a50] hover:text-gray-300'
          }`}
          title="Toggle the looping action-potential pulse animation"
        >
          <Zap size={10} />
          AP: {apEnabled ? 'On' : 'Off'}
        </button>
        <span className="ml-auto text-[10px] text-gray-600">
          {hiddenIds.length > 0 && !isolatedId
            ? `${hiddenIds.length} hidden`
            : isolatedId ? 'Isolate on' : 'All visible'}
        </span>
      </div>

      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search soma, axon, synapse, NMDA…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-purple-500/60"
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
          ZONES.map((zone) => (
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

export default function NeuronInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedNeuronId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedNeuronId);
  const showPanel = useAnatomyStore((s) => s.showNeuronInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowNeuronInfoPanel);
  const nervousEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'nervous')?.enabled ?? false,
  );
  const insetVisible = useAnatomyStore((s) => s.neuronInsetVisible);
  // How many panels are open at the right side: one of a body system, and the nephron's.
  const neighbours = useAnatomyStore((s) => {
    const open = openPanels(s);
    return Number(open.some((id) => id !== 'nephron' && id !== 'neuron')) + Number(open.includes('nephron'));
  });

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getNeuronByIdStrict(selectedId);
    const fallback = getNeuronById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!nervousEnabled || !insetVisible || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const fallbackName = selectedId ? prettifyNeuronName(selectedId) : '';
  const headerName = resolved
    ? resolved.entry.name
    : selectedId ? fallbackName : 'Neuron + Synapse';

  return (
    // Sit further left than the panels that are open already, so they don't
    // collide. The user can have urinary, nephron, and neuron panels all open
    // at once without losing any content.
    <div className={`absolute ${['right-0', 'right-80', 'right-[40rem]'][neighbours]} top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right`}>
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Brain size={14} className="text-purple-400" />
              <h3 className="text-sm font-semibold text-white truncate">{headerName}</h3>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5 uppercase tracking-wider">
              Histology inset · 13 leaves · 1 Hz AP loop
            </p>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-1">
                Click a part of the neuron or its synapse callout, or browse below.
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
              tab === 'details' ? 'bg-purple-500/15 text-purple-200' : 'text-gray-500 hover:text-gray-300'
            }`}
            disabled={!selectedId}
          >
            <Layers size={11} />
            Details
          </button>
          <button
            onClick={() => setTab('browse')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'browse' ? 'bg-purple-500/15 text-purple-200' : 'text-gray-500 hover:text-gray-300'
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

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0 leading-snug">
        <div>
          Optional overlay:{' '}
          <a
            href={NEURON_ATTRIBUTION.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-purple-400/80 hover:text-purple-300 inline-flex items-center gap-0.5"
          >
            {NEURON_ATTRIBUTION.title}
            <ExternalLink size={9} />
          </a>{' '}
          by {NEURON_ATTRIBUTION.author}
        </div>
        <div>
          {NEURON_ATTRIBUTION.license} · {ALL_NEURON.length} curated leaves ·
          procedural geometry primary
        </div>
      </div>
    </div>
  );
}
