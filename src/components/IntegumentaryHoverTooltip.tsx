'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  INTEGUMENTARY_REGION_LABEL,
  INTEGUMENTARY_KIND_LABEL,
  getIntegumentaryById,
  getIntegumentaryByIdStrict,
  prettifyIntegumentaryName,
} from '@/data/integumentaryMetadata';

/**
 * IntegumentaryHoverTooltip — follows the mouse cursor showing the name
 * of the integumentary structure under the pointer. Mirrors the pattern
 * of DigestiveHoverTooltip / RespiratoryHoverTooltip.
 *
 * Each procedural mesh in IntegumentarySystem carries an
 * `integumentaryId` slug; we resolve that to the curated metadata and
 * show name + region badge + Latin name (if available). When the slug
 * isn't in the curated catalogue we fall back to a prettified version
 * so the user always sees a readable label.
 */
export default function IntegumentaryHoverTooltip() {
  const hoveredId = useAnatomyStore((s) => s.hoveredIntegumentaryId);
  const integumentaryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'integumentary')?.enabled ?? false,
  );
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const data = useMemo(() => {
    if (!hoveredId) return null;
    const curated = getIntegumentaryByIdStrict(hoveredId);
    if (curated) {
      return {
        name: curated.name,
        latin: curated.latin,
        region: INTEGUMENTARY_REGION_LABEL[curated.region],
        kind: INTEGUMENTARY_KIND_LABEL[curated.kind],
        curated: true,
      };
    }
    const fallback = getIntegumentaryById(hoveredId);
    return {
      name: prettifyIntegumentaryName(hoveredId),
      latin: undefined,
      region: fallback ? INTEGUMENTARY_REGION_LABEL[fallback.region] : '',
      kind: '',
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

  if (!integumentaryEnabled || !data) return null;

  return (
    <div
      className="fixed z-50 pointer-events-none px-3 py-2 bg-[#1a2235]/95 backdrop-blur-sm border border-rose-500/30 rounded-lg shadow-xl max-w-[260px]"
      style={{
        left: mousePos.x + 16,
        top: mousePos.y + 16,
      }}
    >
      <p className="text-rose-200 text-xs font-semibold">{data.name}</p>
      {data.latin && (
        <p className="text-gray-500 text-[10px] italic mt-0.5">{data.latin}</p>
      )}
      {(data.region || data.kind) && (
        <p className="text-gray-500 text-[10px] mt-0.5">
          {data.region}
          {data.kind && data.kind !== data.name && ` · ${data.kind}`}
        </p>
      )}
      {!data.curated && (
        <p className="text-gray-600 text-[9px] italic mt-0.5">
          (auto-named — click for details)
        </p>
      )}
    </div>
  );
}
