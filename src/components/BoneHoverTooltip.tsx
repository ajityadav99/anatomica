'use client';

import { useMemo, useEffect, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { getBoneById } from '@/data/boneMetadata';

/**
 * BoneHoverTooltip — Follows the mouse cursor showing
 * the name and type of the bone being hovered over.
 */
export default function BoneHoverTooltip() {
  const hoveredBoneId = useAnatomyStore((s) => s.hoveredBoneId);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const bone = useMemo(() => {
    if (!hoveredBoneId) return null;
    return getBoneById(hoveredBoneId) ?? null;
  }, [hoveredBoneId]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (!bone) return null;

  const classLabel =
    bone.classification.charAt(0).toUpperCase() + bone.classification.slice(1);

  return (
    <div
      className="fixed z-50 pointer-events-none px-3 py-2 bg-[#1a2235]/95 backdrop-blur-sm border border-cyan-500/30 rounded-lg shadow-xl"
      style={{
        left: mousePos.x + 16,
        top: mousePos.y + 16,
      }}
    >
      <p className="text-cyan-300 text-xs font-semibold">{bone.name}</p>
      <p className="text-gray-400 text-[10px] italic">{bone.latin}</p>
      <p className="text-gray-500 text-[10px] mt-0.5">
        {classLabel} bone · {bone.region.replace(/_/g, ' ')}
      </p>
    </div>
  );
}
