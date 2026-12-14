'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  getVesselById,
  prettifyVesselSlug,
  getVesselSide,
} from '@/data/vesselMetadata';

/**
 * VesselHoverTooltip — follows the mouse cursor showing the name of
 * the cardiovascular mesh under the pointer. Mirrors the look-and-feel
 * of BoneHoverTooltip but pulls from the vessel store + metadata.
 *
 * When the hovered slug exists in the curated catalogue the panel
 * shows the curated display name + region/type. For uncurated meshes
 * we fall back to a prettified slug ("right_common_carotid_artery"
 * → "Right common carotid artery") so the user always sees a
 * readable label, even for the long tail of un-annotated branches.
 */
export default function VesselHoverTooltip() {
  const hoveredVesselId = useAnatomyStore((s) => s.hoveredVesselId);
  const cardiovascularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'cardiovascular')?.enabled ?? false,
  );
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const data = useMemo(() => {
    if (!hoveredVesselId) return null;
    const curated = getVesselById(hoveredVesselId);
    if (curated) {
      return {
        name: curated.name,
        sub: `${curated.region} · ${curated.type.replace(/_/g, ' ')}`,
        curated: true,
      };
    }
    const side = getVesselSide(hoveredVesselId);
    const sideLabel =
      side === 'right' ? 'right side' : side === 'left' ? 'left side' : '';
    return {
      name: prettifyVesselSlug(hoveredVesselId),
      sub: sideLabel,
      curated: false,
    };
  }, [hoveredVesselId]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (!cardiovascularEnabled || !data) return null;

  return (
    <div
      className="fixed z-50 pointer-events-none px-3 py-2 bg-[#1a2235]/95 backdrop-blur-sm border border-rose-500/30 rounded-lg shadow-xl"
      style={{
        left: mousePos.x + 16,
        top: mousePos.y + 16,
      }}
    >
      <p className="text-rose-300 text-xs font-semibold">{data.name}</p>
      {data.sub && (
        <p className="text-gray-500 text-[10px] mt-0.5 capitalize">{data.sub}</p>
      )}
      {!data.curated && (
        <p className="text-gray-600 text-[9px] italic mt-0.5">
          (auto-named — click for details)
        </p>
      )}
    </div>
  );
}
