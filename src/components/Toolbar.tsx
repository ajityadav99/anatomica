'use client';

import { useAnatomyStore, CAMERA_PRESETS } from '@/store/useAnatomyStore';
import {
  RotateCcw,
  Search,
  Scissors,
  Expand,
  Keyboard,
  User,
  Scan,
  Eye,
  EyeOff,
  Shirt,
  HeartPulse,
  Wind,
  Utensils,
  Sparkles,
  GraduationCap,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

// On narrower screens the labels give way to their icons, so that every button
// stays in reach. The tooltips say what each one does.
const FROM_1280 = 'hidden xl:inline';
const FROM_1536 = 'hidden 2xl:inline';

export default function Toolbar() {
  const gender = useAnatomyStore((s) => s.gender);
  const toggleGender = useAnatomyStore((s) => s.toggleGender);
  const triggerResetView = useAnatomyStore((s) => s.triggerResetView);
  const setCameraPreset = useAnatomyStore((s) => s.setCameraPreset);
  const searchQuery = useAnatomyStore((s) => s.searchQuery);
  const setSearchQuery = useAnatomyStore((s) => s.setSearchQuery);
  const showCrossSections = useAnatomyStore((s) => s.showCrossSections);
  const setShowCrossSections = useAnatomyStore((s) => s.setShowCrossSections);
  const explodeMode = useAnatomyStore((s) => s.explodeMode);
  const setExplodeMode = useAnatomyStore((s) => s.setExplodeMode);
  const showShortcutsHelp = useAnatomyStore((s) => s.showShortcutsHelp);
  const setShowShortcutsHelp = useAnatomyStore((s) => s.setShowShortcutsHelp);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const toggleXrayMode = useAnatomyStore((s) => s.toggleXrayMode);
  const skinOpacity = useAnatomyStore((s) => s.skinOpacity);
  const setSkinOpacity = useAnatomyStore((s) => s.setSkinOpacity);
  const toggleSkin = useAnatomyStore((s) => s.toggleSkin);
  const skinVisible = skinOpacity > 0.005;
  const modestyMode = useAnatomyStore((s) => s.modestyMode);
  const toggleModesty = useAnatomyStore((s) => s.toggleModesty);
  const heartbeatEnabled = useAnatomyStore((s) => s.heartbeatEnabled);
  const setHeartbeatEnabled = useAnatomyStore((s) => s.setHeartbeatEnabled);
  const setBloodFlowEnabled = useAnatomyStore((s) => s.setBloodFlowEnabled);
  const setBloodFlowSpeed = useAnatomyStore((s) => s.setBloodFlowSpeed);
  // Single "Pulse" control now governs BOTH the heart's contraction and the
  // blood-flow particle traces, toggled in lockstep. Turning it on also
  // un-freezes the flow (restores speed to 1×) if the legend slider had it
  // paused, so the user never lands in an "on but nothing moving" state.
  const togglePulseAndFlow = () => {
    const next = !heartbeatEnabled;
    setHeartbeatEnabled(next);
    setBloodFlowEnabled(next);
    if (next && useAnatomyStore.getState().bloodFlowSpeed === 0) {
      setBloodFlowSpeed(1);
    }
  };
  const cardiovascularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'cardiovascular')?.enabled ?? false,
  );
  const breathingEnabled = useAnatomyStore((s) => s.breathingEnabled);
  const setBreathingEnabled = useAnatomyStore((s) => s.setBreathingEnabled);
  const setOxygenExchangeEnabled = useAnatomyStore((s) => s.setOxygenExchangeEnabled);
  const setAlveolarInsetVisible = useAnatomyStore((s) => s.setAlveolarInsetVisible);
  const respiratoryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'respiratory')?.enabled ?? false,
  );
  // Single "Breathe" control now governs the entire respiratory demonstration
  // in lockstep: the lungs' tidal motion, the alveolar O₂/CO₂ gas exchange,
  // AND the magnified gas-exchange inset's visibility. One click reveals the
  // full mechanism; one click hides it. The sidebar still has an independent
  // "Gas exchange inset" toggle for users who want to show/hide just the
  // inset without stopping the breath.
  const toggleBreathAndExchange = () => {
    const next = !breathingEnabled;
    setBreathingEnabled(next);
    setOxygenExchangeEnabled(next);
    setAlveolarInsetVisible(next);
  };
  const peristalsisEnabled = useAnatomyStore((s) => s.peristalsisEnabled);
  const togglePeristalsis = useAnatomyStore((s) => s.togglePeristalsis);
  const digestiveEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'digestive')?.enabled ?? false,
  );
  const sweatPulseEnabled = useAnatomyStore((s) => s.sweatPulseEnabled);
  const toggleSweatPulse = useAnatomyStore((s) => s.toggleSweatPulse);
  const integumentaryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'integumentary')?.enabled ?? false,
  );
  const setShowLearnPanel = useAnatomyStore((s) => s.setShowLearnPanel);
  const learnMode = useAnatomyStore((s) => s.learnMode);

  const [showPresets, setShowPresets] = useState(false);
  const presetsRef = useRef<HTMLDivElement>(null);

  // Close presets dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (presetsRef.current && !presetsRef.current.contains(e.target as Node)) {
        setShowPresets(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="h-14 bg-[#111827]/95 backdrop-blur-sm border-b border-[#1e293b] flex items-center px-4 gap-2 whitespace-nowrap z-30">
      {/* Logo */}
      <div className="flex items-center mr-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
          A
        </div>
        <span className="ml-2 text-white font-semibold tracking-wider text-sm hidden xl:block">
          ANATOMICA
        </span>
      </div>

      <div className="h-8 w-px bg-[#1e293b] mx-1" />

      {/* Gender toggle */}
      <button
        onClick={toggleGender}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          gender === 'male'
            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            : 'bg-pink-500/20 text-pink-400 border border-pink-500/30'
        }`}
        title="Toggle gender (G)"
      >
        <User size={14} />
        <span className={FROM_1280}>{gender === 'male' ? 'Male' : 'Female'}</span>
      </button>

      <div className="h-8 w-px bg-[#1e293b] mx-1" />

      {/* X-ray mode toggle */}
      <button
        onClick={toggleXrayMode}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          xrayMode
            ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
            : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title="Toggle X-ray mode (X)"
      >
        <Scan size={14} />
        <span className={FROM_1536}>X-Ray</span>
      </button>

      {/* Pulse toggle — single control for the cardiovascular animation. It
          drives BOTH the heart's systolic/diastolic contraction AND the
          colour-coded blood-flow particle traces, in lockstep (they share the
          cardiac clock, so the arterial surge rides each heartbeat). Only
          meaningful when the cardiovascular system is on; dims otherwise. The
          blood-flow speed/pause slider lives in the on-screen legend. */}
      <button
        onClick={togglePulseAndFlow}
        disabled={!cardiovascularEnabled}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          !cardiovascularEnabled
            ? 'text-gray-700 border border-transparent cursor-not-allowed'
            : heartbeatEnabled
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title={
          cardiovascularEnabled
            ? heartbeatEnabled
              ? 'Pause heartbeat & blood flow'
              : 'Resume heartbeat & blood flow'
            : 'Heartbeat & blood flow: enable the cardiovascular system to use'
        }
      >
        <HeartPulse size={14} />
        <span className={FROM_1536}>Pulse</span>
      </button>

      {/* Breathe toggle — single control for the respiratory animation. It
          drives BOTH the lungs' tidal motion AND the alveolar O₂/CO₂ gas
          exchange (main-scene cue + inset particles), in lockstep — they
          share the respiratory clock, so exchange surges on each inhalation.
          Only meaningful when the respiratory system is on; dims otherwise. */}
      <button
        onClick={toggleBreathAndExchange}
        disabled={!respiratoryEnabled}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          !respiratoryEnabled
            ? 'text-gray-700 border border-transparent cursor-not-allowed'
            : breathingEnabled
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title={
          respiratoryEnabled
            ? breathingEnabled
              ? 'Pause breathing, gas exchange & inset'
              : 'Start breathing, gas exchange & open inset'
            : 'Breathing & gas exchange: enable the respiratory system to use'
        }
      >
        <Wind size={14} />
        <span className={FROM_1536}>Breathe</span>
      </button>

      {/* Peristalsis toggle — sibling of heartbeat & breathing. Only
          meaningful when the digestive system is enabled; otherwise
          dims to the same disabled state for visual consistency. */}
      <button
        onClick={togglePeristalsis}
        disabled={!digestiveEnabled}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          !digestiveEnabled
            ? 'text-gray-700 border border-transparent cursor-not-allowed'
            : peristalsisEnabled
              ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40 shadow-[0_0_10px_rgba(249,115,22,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title={
          digestiveEnabled
            ? peristalsisEnabled
              ? 'Pause peristalsis'
              : 'Resume peristalsis'
            : 'Peristalsis: enable the digestive system to use'
        }
      >
        <Utensils size={14} />
        <span className={FROM_1536}>Peristalsis</span>
      </button>

      {/* Sweat pulse toggle — sibling of heartbeat / breathing /
          peristalsis. Only meaningful when the integumentary system is
          enabled; otherwise dims to the same disabled state for visual
          consistency. */}
      <button
        onClick={toggleSweatPulse}
        disabled={!integumentaryEnabled}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          !integumentaryEnabled
            ? 'text-gray-700 border border-transparent cursor-not-allowed'
            : sweatPulseEnabled
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title={
          integumentaryEnabled
            ? sweatPulseEnabled
              ? 'Pause sweat pulse'
              : 'Resume sweat pulse'
            : 'Sweat pulse: enable the integumentary system to use'
        }
      >
        <Sparkles size={14} />
        <span className={FROM_1536}>Sweat</span>
      </button>

      <div className="h-8 w-px bg-[#1e293b] mx-1" />

      {/* Skin show/hide toggle + opacity slider. Skin is visible by default. */}
      <button
        onClick={toggleSkin}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          skinVisible
            ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
            : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title={skinVisible ? 'Hide skin' : 'Show skin'}
        aria-pressed={skinVisible}
      >
        {skinVisible ? <Eye size={14} /> : <EyeOff size={14} />}
        <span className={FROM_1280}>Skin</span>
      </button>
      {/* Modesty toggle: underwear off by default */}
      {(
        <button
          onClick={toggleModesty}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            modestyMode
              ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-[#1e293b] border border-transparent'
          } ${skinVisible ? '' : 'opacity-50'}`}
          title={modestyMode ? 'Remove underwear' : 'Put on underwear'}
          aria-pressed={modestyMode}
        >
          <Shirt size={14} />
          <span className={FROM_1536}>Underwear</span>
        </button>
      )}
      <div className="flex items-center gap-2 px-2" title="Skin opacity: 0 % invisible, 100 % half-opaque (drag to adjust)">
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(skinOpacity * 100)}
          onChange={(e) => setSkinOpacity(Number(e.target.value) / 100)}
          className="w-20 h-1 appearance-none bg-[#1e293b] rounded-full cursor-pointer
            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
            [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400
            [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(6,182,212,0.4)]
            [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:bg-cyan-400 [&::-moz-range-thumb]:border-0"
        />
        <span className="text-[10px] text-gray-500 w-7 text-right tabular-nums">
          {Math.round(skinOpacity * 100)}%
        </span>
      </div>

      <div className="h-8 w-px bg-[#1e293b] mx-1" />

      {/* Learn-mode entry — opens the lesson + quiz library. Shines
          subtly when a lesson or quiz is currently active so the user
          can tell at a glance that they're in Learn mode. */}
      <button
        onClick={() => setShowLearnPanel(true)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          learnMode !== 'off'
            ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
            : 'text-gray-300 hover:text-white hover:bg-[#1e293b] border border-transparent'
        }`}
        title="Open lessons and quizzes"
      >
        <GraduationCap size={14} />
        <span className={FROM_1280}>Learn</span>
      </button>

      <div className="h-8 w-px bg-[#1e293b] mx-1" />

      {/* Camera presets dropdown */}
      <div className="relative" ref={presetsRef}>
        <button
          onClick={() => setShowPresets(!showPresets)}
          className="px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-[#1e293b] transition-colors"
          title="Camera views"
        >
          Views
        </button>
        {showPresets && (
          <div className="absolute top-full mt-1 left-0 bg-[#1a2235] border border-[#2a3a50] rounded-lg shadow-xl py-1 min-w-48 z-50">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.key}
                onClick={() => {
                  setCameraPreset(preset.key);
                  setShowPresets(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs text-gray-300 hover:bg-[#2a3a50] hover:text-white transition-colors"
              >
                <span>{preset.name}</span>
                <kbd className="text-[10px] text-gray-500 bg-[#111827] px-1.5 py-0.5 rounded">
                  {preset.key}
                </kbd>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Reset view */}
      <button
        onClick={triggerResetView}
        className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1e293b] transition-colors"
        title="Reset view (R)"
      >
        <RotateCcw size={16} />
      </button>

      {/* Cross-section toggle */}
      <button
        onClick={() => setShowCrossSections(!showCrossSections)}
        className={`p-2 rounded-lg transition-colors ${
          showCrossSections
            ? 'text-cyan-400 bg-cyan-500/10 border border-cyan-500/20'
            : 'text-gray-500 hover:text-gray-300 hover:bg-[#1e293b]'
        }`}
        title="Cross-section (C)"
        aria-pressed={showCrossSections}
      >
        <Scissors size={16} />
      </button>

      {/* Explode toggle */}
      <button
        onClick={() => setExplodeMode(!explodeMode)}
        className={`p-2 rounded-lg transition-colors ${
          explodeMode
            ? 'text-cyan-400 bg-cyan-500/10 border border-cyan-500/20'
            : 'text-gray-500 hover:text-gray-300 hover:bg-[#1e293b]'
        }`}
        title="Explode view (V)"
        aria-pressed={explodeMode}
      >
        <Expand size={16} />
      </button>

      <div className="h-8 w-px bg-[#1e293b] mx-1" />

      {/* Search bar */}
      <div className="relative flex-1 max-w-xs">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          placeholder="Search bones & structures..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-[#0d1525] border border-[#1e293b] rounded-lg pl-9 pr-3 py-1.5 text-xs text-gray-300 placeholder-gray-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
        />
      </div>

      {/* Keyboard shortcuts help */}
      <button
        onClick={() => setShowShortcutsHelp(!showShortcutsHelp)}
        className={`ml-auto p-2 rounded-lg transition-colors ${
          showShortcutsHelp
            ? 'text-cyan-400 bg-cyan-500/10'
            : 'text-gray-500 hover:text-gray-300 hover:bg-[#1e293b]'
        }`}
        title="Keyboard shortcuts (?)"
      >
        <Keyboard size={16} />
      </button>
    </div>
  );
}
