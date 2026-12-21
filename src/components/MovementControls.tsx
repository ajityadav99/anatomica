'use client';

import { useAnatomyStore, CAMERA_PRESETS } from '@/store/useAnatomyStore';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  MoveUp,
  MoveDown,
  Home,
} from 'lucide-react';

/**
 * On-screen movement / panning / zoom / rotation buttons.
 * Sends synthetic events to the OrbitControls via the camera store.
 *
 * Since we can't directly call OrbitControls methods from outside the Canvas,
 * we dispatch keyboard events that the KeyboardHandler picks up.
 */

function ControlButton({
  children,
  title,
  onAction,
  size = 'normal',
}: {
  children: React.ReactNode;
  title: string;
  onAction: () => void;
  size?: 'normal' | 'small';
}) {
  const sz = size === 'small' ? 'w-8 h-8' : 'w-9 h-9';
  return (
    <button
      onClick={onAction}
      className={`${sz} flex items-center justify-center rounded-lg bg-[#1a2235]/95 border border-[#2a3a50] text-gray-400 hover:text-white hover:bg-[#2a3a50] hover:border-cyan-500/30 transition-all active:scale-95 backdrop-blur-sm`}
      title={title}
    >
      {children}
    </button>
  );
}

export default function MovementControls() {
  const setCameraPreset = useAnatomyStore((s) => s.setCameraPreset);
  const triggerResetView = useAnatomyStore((s) => s.triggerResetView);

  // Dispatch keyboard events for OrbitControls (handled by KeyboardHandler)
  const dispatchKey = (key: string) => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true })
    );
    setTimeout(() => {
      window.dispatchEvent(
        new KeyboardEvent('keyup', { key, bubbles: true })
      );
    }, 100);
  };

  return (
    <div className="absolute bottom-6 right-6 z-20 flex flex-col items-end gap-3">
      {/* Zoom controls */}
      <div className="flex flex-col gap-1">
        <ControlButton title="Zoom in (+)" onAction={() => dispatchKey('=')}>
          <ZoomIn size={16} />
        </ControlButton>
        <ControlButton title="Zoom out (-)" onAction={() => dispatchKey('-')}>
          <ZoomOut size={16} />
        </ControlButton>
      </div>

      {/* Pan / move directional pad */}
      <div className="grid grid-cols-3 gap-1">
        <div />
        <ControlButton title="Pan up" onAction={() => dispatchKey('ArrowUp')}>
          <ArrowUp size={16} />
        </ControlButton>
        <div />
        <ControlButton title="Pan left" onAction={() => dispatchKey('ArrowLeft')}>
          <ArrowLeft size={16} />
        </ControlButton>
        <ControlButton title="Reset view (R)" onAction={triggerResetView} size="small">
          <Home size={14} />
        </ControlButton>
        <ControlButton title="Pan right" onAction={() => dispatchKey('ArrowRight')}>
          <ArrowRight size={16} />
        </ControlButton>
        <div />
        <ControlButton title="Pan down" onAction={() => dispatchKey('ArrowDown')}>
          <ArrowDown size={16} />
        </ControlButton>
        <div />
      </div>

      {/* Rotation buttons */}
      <div className="flex gap-1">
        <ControlButton title="Rotate left (Q)" onAction={() => dispatchKey('q')}>
          <RotateCcw size={16} />
        </ControlButton>
        <ControlButton title="Rotate right (E)" onAction={() => dispatchKey('e')}>
          <RotateCw size={16} />
        </ControlButton>
      </div>

      {/* Up/Down elevation */}
      <div className="flex gap-1">
        <ControlButton title="Move up (W)" onAction={() => dispatchKey('w')}>
          <MoveUp size={16} />
        </ControlButton>
        <ControlButton title="Move down (S)" onAction={() => dispatchKey('s')}>
          <MoveDown size={16} />
        </ControlButton>
      </div>
    </div>
  );
}
