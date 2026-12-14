'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_VESSELS,
  getVesselById,
  prettifyVesselSlug,
  getVesselSide,
  type VesselData,
  type VesselRegion,
} from '@/data/vesselMetadata';
import {
  X,
  HeartPulse,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
  Info,
} from 'lucide-react';

/**
 * VesselInfoPanel — right-side panel for the cardiovascular system.
 *
 * Two tabs (mirroring MuscleInfoPanel's structure):
 *   1. "Details" — name, region/type pills, curated description, raw
 *      slug for power users.
 *   2. "Browse"  — curated catalogue grouped by region (heart / arteries
 *      / veins) with search.
 *
 * For uncurated meshes the Details tab shows a prettified name + a hint
 * that this branch isn't annotated yet. We avoid 404s by always
 * displaying *something* — the GLB ships hundreds of vessels and only
 * 17 currently carry curated descriptions.
 */

const REGION_LABEL: Record<VesselRegion, string> = {
  heart: 'Heart',
  arteries: 'Arteries',
  veins: 'Veins',
};

const REGION_ACCENT: Record<VesselRegion, string> = {
  heart: 'text-rose-300 bg-rose-500/15 border-rose-500/20',
  arteries: 'text-red-300 bg-red-500/15 border-red-500/20',
  veins: 'text-blue-300 bg-blue-500/15 border-blue-500/20',
};

function DetailsTab({
  vessel,
  fallbackName,
  rawId,
}: {
  vessel: VesselData | null;
  fallbackName: string;
  rawId: string;
}) {
  const side = getVesselSide(rawId);
  const sideLabel = side === 'center' ? 'midline' : side;

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        {vessel ? (
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span
              className={`px-2 py-0.5 text-[10px] rounded-full border ${REGION_ACCENT[vessel.region]}`}
            >
              {REGION_LABEL[vessel.region]}
            </span>
            <span className="px-2 py-0.5 bg-purple-500/15 text-purple-300 text-[10px] rounded-full border border-purple-500/20 capitalize">
              {vessel.type.replace(/_/g, ' ')}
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

        {vessel ? (
          <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Info size={12} className="text-cyan-400" />
              <span className="text-cyan-300 text-[10px] font-semibold tracking-wider uppercase">
                Anatomical role
              </span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              {vessel.description}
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
              This vessel — <span className="text-gray-200">{fallbackName}</span> —
              is part of the cardiovascular tree but doesn&apos;t have a
              curated description yet. The full mesh inventory ships in{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                public/models/circulatory/index.json
              </code>
              , and curated entries live in{' '}
              <code className="text-[10px] text-gray-300 bg-[#1e293b] px-1 rounded">
                src/data/vesselMetadata.ts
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
  const selectedVesselId = useAnatomyStore((s) => s.selectedVesselId);

  const grouped = useMemo(() => {
    const out: Record<VesselRegion, VesselData[]> = {
      heart: [],
      arteries: [],
      veins: [],
    };
    for (const v of ALL_VESSELS) out[v.region].push(v);
    return out;
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return ALL_VESSELS.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.type.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            placeholder="Search vessels (name, role…)"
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
              No vessels match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="py-1">
              {filtered.map((v) => (
                <li key={v.id}>
                  <button
                    onClick={() => onSelect(v.id)}
                    className={`w-full text-left px-4 py-1.5 text-xs transition-colors ${
                      selectedVesselId === v.id
                        ? 'bg-rose-500/10 text-rose-200'
                        : 'text-gray-300 hover:bg-[#1e293b]/50'
                    }`}
                  >
                    <span className="block truncate">{v.name}</span>
                    <span className="text-[10px] text-gray-500 capitalize">
                      {REGION_LABEL[v.region]} · {v.type.replace(/_/g, ' ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : (
          (Object.entries(grouped) as [VesselRegion, VesselData[]][]).map(
            ([region, vessels]) => (
              <BrowseGroup
                key={region}
                region={region}
                vessels={vessels}
                onSelect={onSelect}
                selectedVesselId={selectedVesselId}
              />
            ),
          )
        )}
      </div>
    </div>
  );
}

function BrowseGroup({
  region,
  vessels,
  onSelect,
  selectedVesselId,
}: {
  region: VesselRegion;
  vessels: VesselData[];
  onSelect: (id: string) => void;
  selectedVesselId: string | null;
}) {
  const [open, setOpen] = useState(true);
  if (vessels.length === 0) return null;
  return (
    <div className="border-b border-[#1e293b]">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400 hover:bg-[#1e293b]/30"
      >
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        {REGION_LABEL[region]}
        <span className="text-[10px] text-gray-600 ml-auto">{vessels.length}</span>
      </button>
      {open && (
        <ul className="pb-1">
          {vessels.map((v) => (
            <li key={v.id}>
              <button
                onClick={() => onSelect(v.id)}
                className={`w-full text-left pl-7 pr-3 py-1 text-[11px] transition-colors ${
                  selectedVesselId === v.id
                    ? 'bg-rose-500/10 text-rose-200'
                    : 'text-gray-400 hover:bg-[#1e293b]/40 hover:text-gray-200'
                }`}
              >
                {v.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function VesselInfoPanel() {
  const selectedVesselId = useAnatomyStore((s) => s.selectedVesselId);
  const setSelectedVesselId = useAnatomyStore((s) => s.setSelectedVesselId);
  const showPanel = useAnatomyStore((s) => s.showVesselInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowVesselInfoPanel);
  const cardiovascularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'cardiovascular')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  const vessel = useMemo(
    () => (selectedVesselId ? (getVesselById(selectedVesselId) ?? null) : null),
    [selectedVesselId],
  );

  // Auto-jump to Details when something is selected. This is a side effect
  // (calling setTab), so it belongs in useEffect — using useMemo here would
  // run the setState during render and trigger React's "cannot update state
  // during render" warning under strict mode.
  useEffect(() => {
    if (selectedVesselId) setTab('details');
  }, [selectedVesselId]);

  if (!cardiovascularEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedVesselId(null);
  };

  const fallbackName = selectedVesselId
    ? prettifyVesselSlug(selectedVesselId)
    : '';

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <HeartPulse size={14} className="text-rose-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {vessel ? vessel.name : selectedVesselId ? fallbackName : 'Vessels'}
              </h3>
            </div>
            {!selectedVesselId && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a vessel in the 3D model or browse below.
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
            disabled={!selectedVesselId}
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
        </div>
      </div>

      {tab === 'details' && selectedVesselId ? (
        <DetailsTab
          vessel={vessel}
          fallbackName={fallbackName}
          rawId={selectedVesselId}
        />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedVesselId(id)} />
      )}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {ALL_VESSELS.length} curated · 676 mesh inventory · click to highlight
      </div>
    </div>
  );
}
