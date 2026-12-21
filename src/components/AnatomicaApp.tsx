'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { rememberBackground } from '@/lib/backgrounds';
import Sidebar from './Sidebar';
import Toolbar from './Toolbar';
import MovementControls from './MovementControls';
import KeyboardHandler from './KeyboardHandler';
import ShortcutsHelp from './ShortcutsHelp';
import GenderIndicator from './GenderIndicator';
import BoneInfoPanel from './BoneInfoPanel';
import BoneHoverTooltip from './BoneHoverTooltip';
import MuscleInfoPanel from './MuscleInfoPanel';
import VesselInfoPanel from './VesselInfoPanel';
import VesselHoverTooltip from './VesselHoverTooltip';
import RespiratoryInfoPanel from './RespiratoryInfoPanel';
import RespiratoryHoverTooltip from './RespiratoryHoverTooltip';
import RespiratoryAssetWarning from './RespiratoryAssetWarning';
import DigestiveInfoPanel from './DigestiveInfoPanel';
import DigestiveHoverTooltip from './DigestiveHoverTooltip';
import DigestiveAssetWarning from './DigestiveAssetWarning';
import LymphaticInfoPanel from './LymphaticInfoPanel';
import NervousInfoPanel from './NervousInfoPanel';
import NeuronInfoPanel from './NeuronInfoPanel';
import UrinaryInfoPanel from './UrinaryInfoPanel';
import NephronInfoPanel from './NephronInfoPanel';
import ReproductiveInfoPanel from './ReproductiveInfoPanel';
import EndocrineInfoPanel from './EndocrineInfoPanel';
import IntegumentaryInfoPanel from './IntegumentaryInfoPanel';
import IntegumentaryHoverTooltip from './IntegumentaryHoverTooltip';
import ArticularInfoPanel from './ArticularInfoPanel';
import ArticularHoverTooltip from './ArticularHoverTooltip';
import FasciaInfoPanel from './FasciaInfoPanel';
import FasciaHoverTooltip from './FasciaHoverTooltip';
import LearnPanel from './LearnPanel';
import LessonPlayer from './LessonPlayer';
import QuizMode from './QuizMode';
import BloodFlowLegend from './BloodFlowLegend';
import BodyViewPanel from './BodyViewPanel';
import FoundLabel from './FoundLabel';

// Keys for localStorage persistence of Learn-mode completion progress.
const LS_LESSONS_KEY = 'anatomica.learn.completedLessons';
const LS_QUIZZES_KEY = 'anatomica.learn.completedQuizzes';

/**
 * useLearnProgressPersistence — small effect-only hook that:
 *   1. Hydrates `completedLessonIds` + `completedQuizIds` from
 *      localStorage on mount (SSR-safe — runs only client-side).
 *   2. Persists those arrays whenever they change.
 *
 * Kept in AnatomicaApp.tsx (rather than the store) so the store stays
 * pure and SSR-renderable.
 */
function useLearnProgressPersistence() {
  const hydrate = useAnatomyStore((s) => s.hydrateLearnProgress);
  const completedLessons = useAnatomyStore((s) => s.completedLessonIds);
  const completedQuizzes = useAnatomyStore((s) => s.completedQuizIds);

  // One-time hydration on mount.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const lRaw = window.localStorage.getItem(LS_LESSONS_KEY);
      const qRaw = window.localStorage.getItem(LS_QUIZZES_KEY);
      const lessons = lRaw ? (JSON.parse(lRaw) as string[]) : [];
      const quizzes = qRaw ? (JSON.parse(qRaw) as string[]) : [];
      if (Array.isArray(lessons) && Array.isArray(quizzes)) {
        hydrate(lessons, quizzes);
      }
    } catch {
      // localStorage may be unavailable (private mode, quota). Silent —
      // progress just won't persist this session.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist on every change.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        LS_LESSONS_KEY,
        JSON.stringify(completedLessons),
      );
    } catch {/* ignore */}
  }, [completedLessons]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        LS_QUIZZES_KEY,
        JSON.stringify(completedQuizzes),
      );
    } catch {/* ignore */}
  }, [completedQuizzes]);
}

// Dynamic import for 3D viewport (must be client-side only)
const Viewport3D = dynamic(() => import('./Viewport3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#0a0e1a] flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Loading 3D Engine...</p>
        <p className="text-gray-600 text-xs mt-1">Initializing Anatomica viewport</p>
      </div>
    </div>
  ),
});

export default function AnatomicaApp() {
  useLearnProgressPersistence();
  // Bring back the last background, and keep the next change
  useEffect(() => {
    return rememberBackground(useAnatomyStore);
  }, []);

  // Render the interactive shell only after the component has mounted on the
  // client. The server render and the first client render both produce the
  // loader below, so they match exactly — no hydration. Browser extensions
  // (password managers / form fillers) inject attributes like `fdprocessedid`
  // onto <input>/<button> elements after the HTML loads; gating on mount means
  // React fully owns those elements client-side before the extension touches
  // them, eliminating the resulting hydration mismatch warnings.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-screen h-screen overflow-hidden bg-[#0a0e1a] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400 text-sm">Loading Anatomica...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#0a0e1a] flex flex-col">
      {/* Top toolbar */}
      <Toolbar />

      {/* Main content: sidebar + viewport */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Sidebar */}
        <Sidebar />

        {/* 3D Viewport (min-w-0 lets it shrink when the sidebar opens) */}
        <div className="flex-1 min-w-0 relative">
          <Viewport3D />

          {/* Overlay controls */}
          <MovementControls />
          <GenderIndicator />
          <ShortcutsHelp />

          {/* Cross-section / explode view controls, or the search result (top left) */}
          <BodyViewPanel />
          <FoundLabel />

          {/* Phase 1: Bone info panel (right side) */}
          <BoneInfoPanel />

          {/* Phase 2: Muscle info panel (right side) */}
          <MuscleInfoPanel />

          {/* Phase 3: Vessel info panel (right side) */}
          <VesselInfoPanel />

          {/* Phase 4: Respiratory info panel (right side) */}
          <RespiratoryInfoPanel />

          {/* Phase 5: Digestive info panel (right side) */}
          <DigestiveInfoPanel />

          {/* Phase 6: Nervous info panel (right side) */}
          <NervousInfoPanel />

          {/* Phase 16: Neuron + Synapse histology inset info panel.
              Sits further left of the other panels that are open, so it
              doesn't collide with them. */}
          <NeuronInfoPanel />

          {/* Phase 7: Lymphatic info panel (right side) */}
          <LymphaticInfoPanel />

          {/* Phase 8: Urinary info panel (right side) */}
          <UrinaryInfoPanel />

          {/* Phase 16: Nephron histology inset info panel — opens to the
              left of UrinaryInfoPanel (right-80 offset) when the nephron
              inset is visible and a structure is selected. Self-mounts
              only when both urinary system and the inset are on. */}
          <NephronInfoPanel />

          {/* Phase 9: Reproductive info panel (right side) */}
          <ReproductiveInfoPanel />

          {/* Phase 10: Endocrine info panel (right side) */}
          <EndocrineInfoPanel />

          {/* Phase 11: Integumentary info panel (right side) */}
          <IntegumentaryInfoPanel />

          {/* Phase 13: Articular info panel (right side) */}
          <ArticularInfoPanel />

          {/* Phase 15: Fascia info panel (right side) */}
          <FasciaInfoPanel />

          {/* Phase 17: Blood-flow oxygenation legend (bottom-left) — shows
              only when cardiovascular + blood-flow traces are both on. */}
          <BloodFlowLegend />

          {/* Hover tooltips */}
          <BoneHoverTooltip />
          <VesselHoverTooltip />
          <RespiratoryHoverTooltip />
          <DigestiveHoverTooltip />
          <IntegumentaryHoverTooltip />
          <ArticularHoverTooltip />
          <FasciaHoverTooltip />

          {/* Phase 4: Asset-missing warning — only shows when respiratory
              is enabled but the regional GLBs haven't been built yet. */}
          <RespiratoryAssetWarning />

          {/* Phase 5: Asset-missing warning for the digestive GLBs. */}
          <DigestiveAssetWarning />

          {/* Phase 12: Learn mode — library, lesson player, quiz mode.
              All three are conditionally rendered based on the store's
              learn-mode state, so only one is visible at any time. */}
          <LearnPanel />
          <LessonPlayer />
          <QuizMode />
        </div>
      </div>

      {/* Bottom branding bar */}
      <div className="h-6 bg-[#0d1117] border-t border-[#1e293b] flex items-center justify-center gap-4 px-4">
        <span className="text-[10px] text-gray-600 tracking-widest">
          ANATOMICA · Biodigital Human Anatomy Platform · Phase 15 · 13 systems · Learn Mode
        </span>
        <span className="text-[9px] text-gray-700">
          Muscle meshes:{' '}
          <a
            href="https://anatomytool.org/open3dmodel-create"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-gray-500"
          >
            AnatomyTOOL
          </a>
          {' · '}
          Cardiovascular, respiratory, digestive &amp; head/neck/hand/foot meshes:{' '}
          <a
            href="https://www.z-anatomy.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-gray-500"
          >
            Z-Anatomy
          </a>{' '}
          (both CC&nbsp;BY-SA&nbsp;4.0)
        </span>
      </div>

      {/* Global keyboard handler */}
      <KeyboardHandler />
    </div>
  );
}
