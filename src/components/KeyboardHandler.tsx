'use client';

import { useEffect } from 'react';
import { useAnatomyStore, CAMERA_PRESETS } from '@/store/useAnatomyStore';

/**
 * Global keyboard shortcut handler.
 *
 * Shortcuts:
 *   R - Reset view (overview)
 *   1-9 - Camera preset views
 *   G - Toggle gender
 *   X - Toggle X-ray mode
 *   [ / ] - Decrease / Increase skin opacity
 *   ? or / - Toggle shortcuts help
 *   Escape - Close panels / deselect bone
 *   Arrow keys - Pan (handled by OrbitControls natively)
 */
export default function KeyboardHandler() {
  const setCameraPreset = useAnatomyStore((s) => s.setCameraPreset);
  const triggerResetView = useAnatomyStore((s) => s.triggerResetView);
  const toggleGender = useAnatomyStore((s) => s.toggleGender);
  const showShortcutsHelp = useAnatomyStore((s) => s.showShortcutsHelp);
  const setShowShortcutsHelp = useAnatomyStore((s) => s.setShowShortcutsHelp);
  const toggleXrayMode = useAnatomyStore((s) => s.toggleXrayMode);
  const selectedBoneId = useAnatomyStore((s) => s.selectedBoneId);
  const setSelectedBoneId = useAnatomyStore((s) => s.setSelectedBoneId);
  const setShowBoneInfoPanel = useAnatomyStore((s) => s.setShowBoneInfoPanel);
  const skinOpacity = useAnatomyStore((s) => s.skinOpacity);
  const setSkinOpacity = useAnatomyStore((s) => s.setSkinOpacity);
  const searchQuery = useAnatomyStore((s) => s.searchQuery);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in an input
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();

      // Reset view
      if (key === 'r') {
        e.preventDefault();
        triggerResetView();
        return;
      }

      // Camera presets 1-9
      if (/^[1-9]$/.test(key)) {
        e.preventDefault();
        setCameraPreset(key);
        return;
      }

      // Gender toggle
      if (key === 'g') {
        e.preventDefault();
        toggleGender();
        return;
      }

      // X-ray mode toggle
      if (key === 'x') {
        e.preventDefault();
        toggleXrayMode();
        return;
      }

      // Shortcuts help
      if (key === '?' || (key === '/' && !e.shiftKey)) {
        e.preventDefault();
        setShowShortcutsHelp(!showShortcutsHelp);
        return;
      }

      // Skin opacity: [ decreases, ] increases (10% steps)
      if (key === '[') {
        e.preventDefault();
        setSkinOpacity(skinOpacity - 0.1);
        return;
      }
      if (key === ']') {
        e.preventDefault();
        setSkinOpacity(skinOpacity + 0.1);
        return;
      }

      // Escape to close panels / deselect bone
      if (key === 'escape') {
        if (selectedBoneId) {
          setSelectedBoneId(null);
          setShowBoneInfoPanel(false);
        } else {
          setShowShortcutsHelp(false);
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setCameraPreset, triggerResetView, toggleGender, toggleXrayMode, showShortcutsHelp, setShowShortcutsHelp, selectedBoneId, setSelectedBoneId, setShowBoneInfoPanel, skinOpacity, setSkinOpacity, searchQuery]);

  return null;
}
