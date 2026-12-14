'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  FASCIA_KIND_LABEL,
  getFasciaById,
  getFasciaByIdStrict,
  prettifyFasciaName,
} from '@/data/fasciaMetadata';

export default function FasciaHoverTooltip() {
  const hoveredId = useAnatomyStore((s) => s.hoveredFasciaId);
  const fasciaEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'fascia')?.enabled ?? false,
  );
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const data = useMemo(() => {
    if (!hoveredId) return null;
    const curated = getFasciaByIdStrict(hoveredId);
    if (curated) {
      return {
        name: curated.name,
        latin: curated.latin,
        kind: FASCIA_KIND_LABEL[curated.kind],
        curated: true,
      };
    }
    const fallback = getFasciaById(hoveredId);
    return {
      name: prettifyFasciaName(hoveredId),
      latin: undefined,
      kind: fallback ? FASCIA_KIND_LABEL[fallback.kind] : '',
      curated: false,
    };
  }, [hoveredId]);

  useEffect(() => {
    const h = (e: MouseEvent) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', h);
    return () => window.removeEventListener('mousemove', h);
  }, []);

  if (!fasciaEnabled || !data) return null;

  return (
    <div
      className="fixed z-50 pointer-events-none px-3 py-2 bg-[#1a2235]/95 backdrop-blur-sm border border-amber-500/30 rounded-lg shadow-xl max-w-[260px]"
      style={{ left: mousePos.x + 16, top: mousePos.y + 16 }}
    >
      <p className="text-amber-200 text-xs font-semibold">{data.name}</p>
      {data.latin && <p className="text-gray-500 text-[10px] italic mt-0.5">{data.latin}</p>}
      {data.kind && <p className="text-gray-500 text-[10px] mt-0.5">{data.kind}</p>}
    </div>
  );
}
