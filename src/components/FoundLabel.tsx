'use client';

import { Loader2, Search, X } from 'lucide-react';
import { currentlyFound } from '@/lib/showStructure';
import { useAnatomyStore } from '@/store/useAnatomyStore';

/** Says which search result is marked in the 3D view, until it is closed. */
export default function FoundLabel() {
  const found = useAnatomyStore(currentlyFound);
  const locating = useAnatomyStore((s) => s.locating);
  const clearFound = useAnatomyStore((s) => s.clearFound);
  // With the sidebar closed, its button sits in this corner.
  const sidebarOpen = useAnatomyStore((s) => s.sidebarOpen);
  if (!found) return null;

  return (
    <div
      role="status"
      className={`absolute top-4 ${sidebarOpen ? 'left-4' : 'left-14'} z-30 max-w-[min(18rem,calc(100%-4.5rem))]
        flex items-start gap-2 rounded-xl border border-[#1e293b] bg-[#111827]/95 py-2 pl-3 pr-2 shadow-xl backdrop-blur-md`}
    >
      {locating
        ? <Loader2 size={14} className="mt-0.5 shrink-0 animate-spin text-cyan-400" />
        : <Search size={14} className="mt-0.5 shrink-0 text-cyan-400" />}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-white">{found.title}</p>
        <p className="text-[11px] text-gray-400">
          {locating === 'slow'
            ? 'The 3D model takes long to load. Check your internet connection.'
            : found.where}
        </p>
      </div>
      <button
        onClick={clearFound}
        className="rounded p-1 text-gray-400 transition-colors hover:bg-[#1e293b] hover:text-white"
        aria-label="Stop marking it"
        title="Stop marking it (Esc)"
      >
        <X size={14} />
      </button>
    </div>
  );
}
