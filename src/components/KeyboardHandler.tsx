'use client';

import { useEffect } from 'react';
import { currentlyFound } from '@/lib/showStructure';
import { useAnatomyStore, CAMERA_PRESETS } from '@/store/useAnatomyStore';

/**
 * Global keyboard shortcut handler.
 *
 * Shortcuts:
 *   R - Reset view (overview)
 *   1-9 - Camera preset views
 *   G - Toggle gender
 *   X - Toggle X-ray mode
 *   C - Cross-section on/off
 *   V - Explode view on/off
 *   B - White or dark background
 *   [ / ] - Decrease / Increase skin opacity
 *   ? or / - Toggle shortcuts help
 *   Escape - Close panels / deselect bone / leave the cross-section or explode view /
 *            stop marking the search result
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
  const found = useAnatomyStore(currentlyFound);
  const clearFound = useAnatomyStore((s) => s.clearFound);
  const showCrossSections = useAnatomyStore((s) => s.showCrossSections);
  const setShowCrossSections = useAnatomyStore((s) => s.setShowCrossSections);
  const explodeMode = useAnatomyStore((s) => s.explodeMode);
  const setExplodeMode = useAnatomyStore((s) => s.setExplodeMode);
  const toggleBackground = useAnatomyStore((s) => s.toggleBackground);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Leave browser shortcuts such as Ctrl+C alone
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Don't intercept typing (sliders and tick boxes don't take letters)
      const target = e.target as HTMLElement;
      const takesLetters = !(target instanceof HTMLInputElement && ['range', 'checkbox'].includes(target.type));
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) && takesLetters) return;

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

      // Cross-section and explode views
      if (key === 'c') {
        e.preventDefault();
        setShowCrossSections(!showCrossSections);
        return;
      }
      if (key === 'v') {
        e.preventDefault();
        setExplodeMode(!explodeMode);
        return;
      }
      if (key === 'b') {
        e.preventDefault();
        toggleBackground();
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
        } else if (showShortcutsHelp) {
          setShowShortcutsHelp(false);
        } else if (showCrossSections) {
          setShowCrossSections(false);
        } else if (found) {
          clearFound();
        } else {
          setExplodeMode(false);
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setCameraPreset, triggerResetView, toggleGender, toggleXrayMode, showShortcutsHelp, setShowShortcutsHelp, selectedBoneId, setSelectedBoneId, setShowBoneInfoPanel, skinOpacity, setSkinOpacity, found, clearFound, showCrossSections, setShowCrossSections, explodeMode, setExplodeMode, toggleBackground]);

  return null;
}
