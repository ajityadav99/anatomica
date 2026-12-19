'use client';

import { useId, useRef, type ReactNode } from 'react';
import { Expand, FlipHorizontal2, Scissors, X } from 'lucide-react';
import { currentSpreadScope, useAnatomyStore } from '@/store/useAnatomyStore';
import { spreadScopes } from '@/lib/bodySpread';
import { CUT_PLANES, type CutPlane } from '@/lib/cutPlanes';

/** Controls for the cross-section and explode views, shown while one is on. */
export default function BodyViewPanel() {
  const cutting = useAnatomyStore((s) => s.showCrossSections);
  const exploding = useAnatomyStore((s) => s.explodeMode);
  if (cutting) return <CutControls />;
  if (exploding) return <SpreadControls />;
  return null;
}

function Card({
  title,
  icon,
  onClose,
  children,
}: {
  title: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  // With the sidebar closed, its button sits in this corner.
  const sidebarOpen = useAnatomyStore((s) => s.sidebarOpen);
  return (
    <section
      aria-label={title}
      className={`absolute top-4 ${sidebarOpen ? 'left-4' : 'left-14'} z-30 w-72 max-w-[calc(100%-4.5rem)]
        rounded-xl border border-[#1e293b] bg-[#111827]/95 p-4 shadow-xl backdrop-blur-md`}
    >
      <div className="mb-3 flex items-center gap-2 text-cyan-400">
        {icon}
        <h3 className="flex-1 text-sm font-semibold text-white">{title}</h3>
        <button
          onClick={onClose}
          className="rounded p-1 text-gray-400 transition-colors hover:bg-[#1e293b] hover:text-white"
          aria-label={`Close ${title.toLowerCase()}`}
        >
          <X size={16} />
        </button>
      </div>
      {children}
    </section>
  );
}

function Slider({
  label,
  value,
  valueText,
  from,
  to,
  onChange,
}: {
  label: string;
  value: number;
  valueText: string;
  from: string;
  to: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.002}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={valueText}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#1e293b]
          [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400
          [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(6,182,212,0.4)]
          [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full
          [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-cyan-400"
      />
      <div className="mt-1.5 flex justify-between text-[11px] text-gray-400">
        <span>{from}</span>
        <span>{to}</span>
      </div>
    </div>
  );
}

function CutControls() {
  const plane = useAnatomyStore((s) => s.cutPlane);
  const setPlane = useAnatomyStore((s) => s.setCutPlane);
  const depth = useAnatomyStore((s) => s.cutDepths[s.cutPlane]);
  const setDepth = useAnatomyStore((s) => s.setCutDepth);
  const flipped = useAnatomyStore((s) => s.cutFlipped);
  const toggleFlipped = useAnatomyStore((s) => s.toggleCutFlipped);
  const setShowCrossSections = useAnatomyStore((s) => s.setShowCrossSections);
  const { name, fromLabel, toLabel } = CUT_PLANES[plane];

  return (
    <Card
      title="Cross-section"
      icon={<Scissors size={16} />}
      onClose={() => setShowCrossSections(false)}
    >
      <div
        role="group"
        aria-label="Direction of the cut"
        className="mb-4 grid grid-cols-3 gap-1 rounded-lg bg-[#0d1525] p-1"
      >
        {(Object.keys(CUT_PLANES) as CutPlane[]).map((id) => (
          <button
            key={id}
            onClick={() => setPlane(id)}
            aria-pressed={id === plane}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              id === plane ? 'bg-cyan-500/25 text-cyan-200' : 'text-gray-400 hover:text-white'
            }`}
          >
            {CUT_PLANES[id].name}
          </button>
        ))}
      </div>
      <Slider
        label={`Position of the ${name.toLowerCase()} cut`}
        value={depth}
        valueText={`${Math.round(depth * 100)}% from ${fromLabel.toLowerCase()} to ${toLabel.toLowerCase()}`}
        from={fromLabel}
        to={toLabel}
        onChange={setDepth}
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[11px] leading-snug text-gray-400">
          Slide, or drag the blue arrows on the body.
        </p>
        <button
          onClick={toggleFlipped}
          aria-pressed={flipped}
          title="Show the other side of the cut"
          className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            flipped
              ? 'border-cyan-500/40 bg-cyan-500/25 text-cyan-200'
              : 'border-[#1e293b] text-gray-300 hover:bg-[#1e293b] hover:text-white'
          }`}
        >
          <FlipHorizontal2 size={14} />
          Flip
        </button>
      </div>
    </Card>
  );
}

function SpreadControls() {
  const scope = useAnatomyStore(currentSpreadScope);
  const setScope = useAnatomyStore((s) => s.setExplodeScope);
  const systems = useAnatomyStore((s) => s.systems);
  const boneRegions = useAnatomyStore((s) => s.visibleBoneRegions);
  const intensity = useAnatomyStore((s) => s.explodeIntensity);
  const setIntensity = useAnatomyStore((s) => s.setExplodeIntensity);
  const alone = useAnatomyStore((s) => s.explodeAlone);
  const setAlone = useAnatomyStore((s) => s.setExplodeAlone);
  const setExplodeMode = useAnatomyStore((s) => s.setExplodeMode);
  const skinOn = useAnatomyStore((s) => s.skinOpacity > 0.005);
  const selectId = useId();
  const byMouse = useRef(false);
  const choices = spreadScopes(systems, boneRegions);
  const percent = `${Math.round(intensity * 100)}%`;
  const wholeBody = scope === 'body';

  return (
    <Card title="Explode view" icon={<Expand size={16} />} onClose={() => setExplodeMode(false)}>
      <div className="mb-4 flex items-center gap-3">
        <label htmlFor={selectId} className="text-xs text-gray-400">
          Spread
        </label>
        <select
          id={selectId}
          value={scope}
          onPointerDown={() => { byMouse.current = true; }}
          onKeyDown={() => { byMouse.current = false; }}
          onChange={(e) => {
            setScope(e.target.value);
            // A list keeps the keyboard after a click, and would take V and Esc.
            if (byMouse.current) e.target.blur();
          }}
          className="min-w-0 flex-1 cursor-pointer rounded-lg border border-[#1e293b] bg-[#0d1525] px-2 py-1.5 text-xs text-gray-200 focus:border-cyan-500/50 focus:outline-none"
        >
          {choices.systems.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
          {choices.bones.length > 0 && (
            <optgroup label="Only these bones">
              {choices.bones.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <span className="w-9 text-right text-xs tabular-nums text-gray-300">{percent}</span>
      </div>
      <Slider
        label="How far apart the parts are"
        value={intensity}
        valueText={percent}
        from="Together"
        to="Fully spread"
        onChange={setIntensity}
      />
      {!wholeBody && (
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-xs text-gray-300">
          <input
            type="checkbox"
            checked={alone}
            onChange={(e) => setAlone(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer accent-cyan-400"
          />
          Hide the rest of the body
        </label>
      )}
      {skinOn && (wholeBody || !alone) && (
        <p className="mt-3 text-[11px] leading-snug text-gray-400">
          The skin is hidden while the parts are apart.
        </p>
      )}
    </Card>
  );
}
