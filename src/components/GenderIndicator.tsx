'use client';

import { useAnatomyStore } from '@/store/useAnatomyStore';

/**
 * Small bottom-left indicator showing current gender and coordinate system info.
 */
export default function GenderIndicator() {
  const gender = useAnatomyStore((s) => s.gender);

  return (
    <div className="absolute bottom-6 left-6 z-20">
      <div className="bg-[#111827]/80 backdrop-blur-sm border border-[#1e293b] rounded-lg px-3 py-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              gender === 'male' ? 'bg-blue-400' : 'bg-pink-400'
            }`}
          />
          <span className="text-[11px] text-gray-400">
            {gender === 'male' ? 'Male' : 'Female'} · Adult
          </span>
        </div>
        <p className="text-[9px] text-gray-600 mt-1">
          Coordinate: Pelvis origin · Y-up · 1u = 1cm
        </p>
      </div>
    </div>
  );
}
