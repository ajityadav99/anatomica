'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_FASCIA,
  FASCIA_COLORS,
  FASCIA_KIND_LABEL,
  getFasciaById,
  getFasciaByIdStrict,
  prettifyFasciaName,
  type FasciaData,
} from '@/data/fasciaMetadata';
import {
  X,
  Layers,
  Info,
  Eye,
  EyeOff,
  Focus,
  RotateCcw,
  Search,
  Activity,
  Layers3,
  Stethoscope,
} from 'lucide-react';

/**
 * FasciaInfoPanel — three-tab panel for the fascia system.
 *  • Details — selected layer's description, facts and clinical pearl
 *  • Browse  — flat list of all 12 catalogued layers + search
 *  • Sample  — switch between mid-arm / mid-thigh / mid-leg cross-section
 */

const SITE_LABEL: Record<'arm' | 'thigh' | 'leg', { label: string; example: string }> = {
  arm:   { label: 'Mid-arm',   example: 'Humerus level' },
  thigh: { label: 'Mid-thigh', example: 'Femur level' },
  leg:   { label: 'Mid-leg',   example: 'Tibia + fibula level' },
};

function DetailsTab({ part, isCurated, rawId }: { part: FasciaData; isCurated: boolean; rawId: string }) {
  const kindColor = FASCIA_COLORS[part.kind];
  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded-full border border-[#2a3a50]">
            <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: kindColor }} />
            {FASCIA_KIND_LABEL[part.kind]}
          </span>
        </div>
        {part.latin && <p className="text-[11px] italic text-gray-500 mb-2">{part.latin}</p>}

        <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <Info size={12} className="text-amber-400" />
            <span className="text-amber-300 text-[10px] font-semibold tracking-wider uppercase">
              {isCurated ? 'Anatomical role' : 'Auto-classified'}
            </span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">{part.description}</p>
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

        {part.clinicalPearl && (
          <div className="mt-3 bg-rose-500/10 border border-rose-500/30 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Stethoscope size={12} className="text-rose-300" />
              <span className="text-rose-200 text-[10px] font-semibold tracking-wider uppercase">
                Clinical pearl
              </span>
            </div>
            <p className="text-[11px] text-gray-200 leading-snug">{part.clinicalPearl}</p>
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
  const selectedId = useAnatomyStore((s) => s.selectedFasciaId);
  const hiddenIds = useAnatomyStore((s) => s.hiddenFasciaIds);
  const isolatedId = useAnatomyStore((s) => s.isolatedFasciaId);
  const toggleVisibility = useAnatomyStore((s) => s.toggleFasciaVisibility);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedFasciaId);
  const resetVisibility = useAnatomyStore((s) => s.resetFasciaVisibility);
  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return ALL_FASCIA;
    return ALL_FASCIA.filter((r) =>
      r.name.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.kind.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1e293b] flex items-center gap-2">
        <button
          onClick={() => resetVisibility()}
          disabled={hiddenIds.length === 0 && !isolatedId}
          className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-[#0d1525] border border-[#2a3a50] text-gray-300 hover:text-white hover:border-amber-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <RotateCcw size={10} />
          Show all
        </button>
        {isolatedId && (
          <button
            onClick={() => setIsolated(null)}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-orange-500/15 border border-orange-500/30 text-orange-200 hover:bg-orange-500/25 transition-colors"
          >
            <Focus size={10} />
            Isolated · exit
          </button>
        )}
      </div>
      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search fascia, septum, epimysium…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-amber-500/60"
          />
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto scrollbar-thin py-1">
        {filtered.map((r) => {
          const selected = selectedId === r.id;
          const hidden = hiddenSet.has(r.id);
          const isolated = isolatedId === r.id;
          const baseClass = selected
            ? 'bg-amber-500/10 text-amber-200'
            : isolated
              ? 'bg-orange-500/10 text-orange-200'
              : hidden ? 'text-gray-600' : 'text-gray-300 hover:bg-[#1e293b]/40 hover:text-gray-100';
          return (
            <li key={r.id} className="flex items-center group">
              <button
                onClick={() => onSelect(r.id)}
                className={`flex-1 text-left pl-4 pr-2 py-1.5 text-[11px] transition-colors ${baseClass}`}
              >
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: FASCIA_COLORS[r.kind] }} />
                  <span className={`block truncate ${hidden ? 'line-through' : ''}`}>{r.name}</span>
                </span>
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); toggleVisibility(r.id); }}
                disabled={!!isolatedId}
                className={`px-1.5 py-1 transition-colors ${isolatedId ? 'text-gray-700 cursor-not-allowed' : hidden ? 'text-amber-400' : 'text-gray-500 hover:text-amber-300'}`}
              >
                {hidden ? <EyeOff size={11} /> : <Eye size={11} />}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setIsolated(isolated ? null : r.id); }}
                className={`px-1.5 py-1 transition-colors ${isolated ? 'text-orange-300' : 'text-gray-500 hover:text-orange-300'}`}
              >
                <Focus size={11} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SampleTab() {
  const sample = useAnatomyStore((s) => s.fasciaSampleLimb);
  const setSample = useAnatomyStore((s) => s.setFasciaSampleLimb);

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-3 space-y-3">
      <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-2">Sample limb</p>
      <div className="grid grid-cols-3 gap-1 bg-[#0d1525] p-0.5 rounded border border-[#1e293b]">
        {(['arm', 'thigh', 'leg'] as const).map((s) => {
          const isActive = s === sample;
          const info = SITE_LABEL[s];
          return (
            <button
              key={s}
              onClick={() => setSample(s)}
              className={`flex flex-col items-start gap-0.5 px-2 py-2 rounded text-[10px] transition-colors text-left ${
                isActive ? 'bg-amber-500/15 text-amber-200' : 'text-gray-400 hover:text-gray-200 hover:bg-[#1e293b]/40'
              }`}
            >
              <span className="font-semibold">{info.label}</span>
              <span className="text-[9px] text-gray-500 leading-tight">{info.example}</span>
            </button>
          );
        })}
      </div>
      <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
        <p className="text-xs text-gray-300 leading-relaxed">
          Layered limb cross-section showing the fascial investment of a representative limb segment.
          Switch sample to compare the proportionally thicker fascia of the thigh against the thinner
          arm or leg. All layers in the metadata are present in each sample.
        </p>
      </div>
    </div>
  );
}

export default function FasciaInfoPanel() {
  const selectedId = useAnatomyStore((s) => s.selectedFasciaId);
  const setSelectedId = useAnatomyStore((s) => s.setSelectedFasciaId);
  const showPanel = useAnatomyStore((s) => s.showFasciaInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowFasciaInfoPanel);
  const fasciaEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'fascia')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse' | 'sample'>('browse');

  const resolved = useMemo(() => {
    if (!selectedId) return null;
    const exact = getFasciaByIdStrict(selectedId);
    const fallback = getFasciaById(selectedId);
    return fallback ? { entry: fallback, isCurated: !!exact } : null;
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) setTab('details');
  }, [selectedId]);

  if (!fasciaEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedId(null);
  };

  const headerName = resolved ? resolved.entry.name : selectedId ? prettifyFasciaName(selectedId) : 'Fascia';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Layers3 size={14} className="text-amber-300" />
              <h3 className="text-sm font-semibold text-white truncate">{headerName}</h3>
            </div>
            {!selectedId && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a layer in the limb cross-section or browse below.
              </p>
            )}
          </div>
          <button onClick={handleClose} className="p-1 text-gray-500 hover:text-white transition-colors flex-shrink-0">
            <X size={16} />
          </button>
        </div>
        <div className="flex gap-1 mt-3 bg-[#0d1525] rounded p-0.5 border border-[#1e293b]">
          <button onClick={() => setTab('details')} disabled={!selectedId}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'details' ? 'bg-amber-500/15 text-amber-200' : 'text-gray-500 hover:text-gray-300'
            }`}>
            <Layers size={11} />Details
          </button>
          <button onClick={() => setTab('browse')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'browse' ? 'bg-amber-500/15 text-amber-200' : 'text-gray-500 hover:text-gray-300'
            }`}>
            <Search size={11} />Browse
          </button>
          <button onClick={() => setTab('sample')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'sample' ? 'bg-amber-500/15 text-amber-200' : 'text-gray-500 hover:text-gray-300'
            }`}>
            <Layers3 size={11} />Sample
          </button>
        </div>
      </div>

      {tab === 'details' && selectedId && resolved ? (
        <DetailsTab part={resolved.entry} isCurated={resolved.isCurated} rawId={selectedId} />
      ) : tab === 'sample' ? <SampleTab /> : <BrowseTab onSelect={(id) => setSelectedId(id)} />}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {ALL_FASCIA.length} layers curated · procedural cross-section
      </div>
    </div>
  );
}
