'use client';

import { useAnatomyStore, CAMERA_PRESETS } from '@/store/useAnatomyStore';
import { X } from 'lucide-react';

const shortcuts = [
  { keys: ['R'], description: 'Reset view (overview)' },
  { keys: ['G'], description: 'Toggle male/female' },
  { keys: ['X'], description: 'Toggle X-ray mode' },
  { keys: ['C'], description: 'Cross-section on/off' },
  { keys: ['V'], description: 'Explode view on/off' },
  { keys: ['B'], description: 'White background on/off' },
  { keys: ['['], description: 'Decrease skin opacity' },
  { keys: [']'], description: 'Increase skin opacity' },
  { keys: ['1'], description: CAMERA_PRESETS[0].name },
  { keys: ['2'], description: CAMERA_PRESETS[1].name },
  { keys: ['3'], description: CAMERA_PRESETS[2].name },
  { keys: ['4'], description: CAMERA_PRESETS[3].name },
  { keys: ['5'], description: CAMERA_PRESETS[4].name },
  { keys: ['6'], description: CAMERA_PRESETS[5].name },
  { keys: ['7'], description: CAMERA_PRESETS[6].name },
  { keys: ['8'], description: CAMERA_PRESETS[7].name },
  { keys: ['9'], description: CAMERA_PRESETS[8].name },
  { keys: ['?'], description: 'Toggle this help panel' },
  { keys: ['Esc'], description: 'Close panels' },
  { keys: ['Scroll'], description: 'Zoom in/out' },
  { keys: ['Click + Drag'], description: 'Rotate model' },
  { keys: ['Right-click + Drag'], description: 'Pan view' },
];

export default function ShortcutsHelp() {
  const showShortcutsHelp = useAnatomyStore((s) => s.showShortcutsHelp);
  const setShowShortcutsHelp = useAnatomyStore((s) => s.setShowShortcutsHelp);

  if (!showShortcutsHelp) return null;

  return (
    <div className="absolute top-16 right-4 z-40 w-72 bg-[#1a2235]/95 backdrop-blur-md border border-[#2a3a50] rounded-xl shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a3a50]">
        <h3 className="text-sm font-semibold text-white">Keyboard Shortcuts</h3>
        <button
          onClick={() => setShowShortcutsHelp(false)}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <X size={16} />
        </button>
      </div>
      <div className="px-4 py-3 max-h-[60vh] overflow-y-auto">
        {shortcuts.map((s, i) => (
          <div
            key={i}
            className="flex items-center justify-between py-1.5 border-b border-[#2a3a50]/30 last:border-0"
          >
            <span className="text-xs text-gray-400">{s.description}</span>
            <div className="flex gap-1">
              {s.keys.map((k) => (
                <kbd
                  key={k}
                  className="text-[10px] text-gray-300 bg-[#111827] border border-[#2a3a50] px-1.5 py-0.5 rounded min-w-[22px] text-center"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
