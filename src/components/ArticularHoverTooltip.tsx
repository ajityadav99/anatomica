'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ARTICULAR_REGION_LABEL,
  ARTICULAR_KIND_LABEL,
  getArticularById,
  getArticularByIdStrict,
  prettifyArticularName,
} from '@/data/articularMetadata';

/**
 * ArticularHoverTooltip — cursor-following tooltip showing the name +
 * region + kind of the joint structure under the pointer. Mirrors the
 * other hover tooltips.
 */
export default function ArticularHoverTooltip() {
  const hoveredId = useAnatomyStore((s) => s.hoveredArticularId);
  const articularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'articular')?.enabled ?? false,
  );
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const data = useMemo(() => {
    if (!hoveredId) return null;
    const curated = getArticularByIdStrict(hoveredId);
    if (curated) {
      return {
        name: curated.name,
        latin: curated.latin,
        region: ARTICULAR_REGION_LABEL[curated.region],
        kind: ARTICULAR_KIND_LABEL[curated.kind],
        curated: true,
      };
    }
    const fallback = getArticularById(hoveredId);
    return {
      name: prettifyArticularName(hoveredId),
      latin: undefined,
      region: fallback ? ARTICULAR_REGION_LABEL[fallback.region] : '',
      kind: fallback ? ARTICULAR_KIND_LABEL[fallback.kind] : '',
      curated: false,
    };
  }, [hoveredId]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (!articularEnabled || !data) return null;

  return (
    <div
      className="fixed z-50 pointer-events-none px-3 py-2 bg-[#1a2235]/95 backdrop-blur-sm border border-amber-500/30 rounded-lg shadow-xl max-w-[280px]"
      style={{ left: mousePos.x + 16, top: mousePos.y + 16 }}
    >
      <p className="text-amber-200 text-xs font-semibold">{data.name}</p>
      {data.latin && (
        <p className="text-gray-500 text-[10px] italic mt-0.5">{data.latin}</p>
      )}
      {(data.region || data.kind) && (
        <p className="text-gray-500 text-[10px] mt-0.5">
          {data.region}
          {data.kind && ` · ${data.kind}`}
        </p>
      )}
      {!data.curated && (
        <p className="text-gray-600 text-[9px] italic mt-0.5">
          (auto-classified — click for details)
        </p>
      )}
    </div>
  );
}
