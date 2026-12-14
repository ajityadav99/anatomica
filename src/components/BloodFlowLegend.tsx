'use client';

import { Pause, Play } from 'lucide-react';
import { useRef } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  BLOOD_OXYGENATED,
  BLOOD_DEOXYGENATED,
  BLOOD_CAPILLARY,
} from '@/data/bloodFlowPaths';

/**
 * ANATOMICA — Blood-flow legend + playback control (Phase 17b)
 *
 * Small HTML overlay that explains the blood-flow particle colour coding and
 * lets a learner control playback (slow / freeze the flow to study the
 * capillary handoff). Self-mounts only when the cardiovascular system AND the
 * blood-flow traces are both on, so it never clutters the viewport for other
 * systems.
 *
 * The pulmonary note is the teaching payload: it pre-empts the single most
 * common cardiovascular misconception ("arteries = red, veins = blue") by
 * stating the loop is inverted there.
 */
export default function BloodFlowLegend() {
  const cardiovascularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'cardiovascular')?.enabled ?? false,
  );
  const bloodFlowEnabled = useAnatomyStore((s) => s.bloodFlowEnabled);
  const bloodFlowSpeed = useAnatomyStore((s) => s.bloodFlowSpeed);
  const setBloodFlowSpeed = useAnatomyStore((s) => s.setBloodFlowSpeed);

  // Remember the speed to restore when un-pausing (so Play resumes where the
  // learner left off rather than snapping back to 1×).
  const lastSpeedRef = useRef(1);
  const paused = bloodFlowSpeed === 0;

  if (!cardiovascularEnabled || !bloodFlowEnabled) return null;

  const togglePause = () => {
    if (paused) {
      setBloodFlowSpeed(lastSpeedRef.current || 1);
    } else {
      lastSpeedRef.current = bloodFlowSpeed;
      setBloodFlowSpeed(0);
    }
  };

  const rows: Array<{ color: string; label: string }> = [
    { color: BLOOD_OXYGENATED, label: 'Oxygenated' },
    { color: BLOOD_DEOXYGENATED, label: 'Deoxygenated' },
    { color: BLOOD_CAPILLARY, label: 'Capillary exchange' },
  ];

  return (
    <div className="absolute bottom-4 left-4 z-20 select-none rounded-lg border border-[#1e293b] bg-[#0d1525]/85 px-3 py-2.5 backdrop-blur-sm shadow-lg">
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
        Blood flow
      </div>

      <div className="flex flex-col gap-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: r.color,
                boxShadow: `0 0 6px ${r.color}`,
              }}
            />
            <span className="text-[11px] text-gray-300">{r.label}</span>
          </div>
        ))}
      </div>

      {/* Playback control: pause/play + speed slider. */}
      <div className="mt-2.5 flex items-center gap-2 border-t border-[#1e293b] pt-2">
        <button
          onClick={togglePause}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-[#1e293b] text-gray-300 transition-colors hover:bg-[#1e293b] hover:text-white"
          title={paused ? 'Resume blood flow' : 'Freeze blood flow'}
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
        </button>
        <input
          type="range"
          min={0}
          max={2}
          step={0.05}
          value={bloodFlowSpeed}
          onChange={(e) => setBloodFlowSpeed(parseFloat(e.target.value))}
          className="h-1 w-24 cursor-pointer accent-rose-400"
          title="Blood-flow speed"
        />
        <span className="w-8 text-right text-[10px] tabular-nums text-gray-400">
          {bloodFlowSpeed.toFixed(2)}×
        </span>
      </div>

      <div className="mt-2 max-w-[12rem] text-[9px] leading-snug text-gray-500">
        Pulmonary loop is inverted: the pulmonary artery carries deoxygenated
        (blue) blood, the pulmonary veins oxygenated (red).
      </div>
    </div>
  );
}
