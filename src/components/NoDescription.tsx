import { Info } from 'lucide-react';

/** What a panel says about a part that nobody has described yet. */
export default function NoDescription({ name, system }: { name: string; system: string }) {
  return (
    <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-3">
      <div className="flex items-center gap-2 mb-2">
        <Info size={12} className="text-amber-400" />
        <span className="text-amber-300 text-[10px] font-semibold tracking-wider uppercase">
          No description yet
        </span>
      </div>
      <p className="text-xs text-gray-400 leading-relaxed">
        <span className="text-gray-200">{name}</span> is part of the {system} system.
      </p>
    </div>
  );
}
