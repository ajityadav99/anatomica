'use client';

import { useEffect, useMemo } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  getLessonById,
  SET_SELECTED_ID_KEY,
  type LessonStep,
  type SelectableSystem,
} from '@/data/lessonsData';
import {
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react';

/**
 * LessonPlayer — full-canvas overlay shown when `learnMode === 'lesson'`.
 *
 * Each lesson step carries a declarative `setup` describing the viewer
 * state that should be in effect at that step (which systems are
 * visible, what's selected, which camera preset, etc.). This component
 * applies that setup imperatively on the store when the step changes,
 * then renders a bottom narration card with Prev / Next / Restart / Exit
 * controls.
 *
 * The narration card is anchored bottom-centre and has a transparent
 * 3-D background, so the user can still rotate / inspect the viewport
 * while reading. Selection / hover / region toggles all keep working;
 * the lesson layer just drives the *initial* setup of each step.
 */
export default function LessonPlayer() {
  const learnMode = useAnatomyStore((s) => s.learnMode);
  const activeLessonId = useAnatomyStore((s) => s.activeLessonId);
  const stepIndex = useAnatomyStore((s) => s.lessonStepIndex);
  const nextStep = useAnatomyStore((s) => s.nextLessonStep);
  const prevStep = useAnatomyStore((s) => s.prevLessonStep);
  const goToStep = useAnatomyStore((s) => s.goToLessonStep);
  const exitLesson = useAnatomyStore((s) => s.exitLesson);
  const markCompleted = useAnatomyStore((s) => s.markLessonCompleted);

  const lesson = useMemo(
    () => (activeLessonId ? getLessonById(activeLessonId) : undefined),
    [activeLessonId],
  );
  const step: LessonStep | undefined = lesson?.steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = lesson ? stepIndex === lesson.steps.length - 1 : false;

  // Apply each step's setup imperatively when the step changes.
  // Reading via `getState()` avoids re-subscribing to every slice.
  useEffect(() => {
    if (learnMode !== 'lesson' || !step) return;
    const store = useAnatomyStore.getState();
    const s = step.setup;

    // Ensure-enabled / ensure-disabled systems: toggle only when the
    // current state differs from the desired state, to avoid double
    // toggles.
    const setSystemTo = (systemId: string, target: boolean) => {
      const current = store.systems.find((sys) => sys.id === systemId);
      if (current && current.enabled !== target) {
        store.toggleSystem(systemId);
      }
    };
    s.enabledSystems?.forEach((id) => setSystemTo(id, true));
    s.disabledSystems?.forEach((id) => setSystemTo(id, false));

    // Selection — either set a specific (system, id) or clear it.
    if (s.selection !== undefined) {
      if (s.selection === null) {
        // Clear every selection so the InfoPanel collapses.
        (Object.values(SET_SELECTED_ID_KEY) as string[]).forEach((setter) => {
          const fn = (store as unknown as Record<string, unknown>)[setter];
          if (typeof fn === 'function') (fn as (id: string | null) => void)(null);
        });
      } else {
        const setter = SET_SELECTED_ID_KEY[s.selection.system as SelectableSystem];
        const fn = (store as unknown as Record<string, unknown>)[setter];
        if (typeof fn === 'function')
          (fn as (id: string) => void)(s.selection.id);
      }
    }

    if (s.cameraPreset !== undefined) store.setCameraPreset(s.cameraPreset);
    if (s.skinOpacity !== undefined) store.setSkinOpacity(s.skinOpacity);
    if (s.xrayMode !== undefined) store.setXrayMode(s.xrayMode);
    if (s.skinSampleSite !== undefined) store.setSkinSampleSite(s.skinSampleSite);
    // Phase 16 — histology insets. Each new inset gets one line here.
    if (s.nephronInsetVisible !== undefined) store.setNephronInsetVisible(s.nephronInsetVisible);
    if (s.neuronInsetVisible !== undefined) store.setNeuronInsetVisible(s.neuronInsetVisible);
  }, [step, learnMode]);

  // Mark complete when the user advances past the last step.
  const handleNext = () => {
    if (isLast && lesson) {
      markCompleted(lesson.id);
    }
    nextStep();
  };

  // Hotkeys: ArrowLeft/Right, Esc.
  useEffect(() => {
    if (learnMode !== 'lesson') return;
    const handler = (e: KeyboardEvent) => {
      // Ignore when an input is focused (lessons don't have inputs but
      // the global search bar might be active).
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevStep();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        exitLesson();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // We intentionally include handleNext (recreated each render) — the
    // listener is removed and re-added every render which is fine for
    // a short-lived overlay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learnMode, isLast, stepIndex]);

  if (learnMode !== 'lesson' || !lesson) return null;

  const total = lesson.steps.length;
  // stepIndex can exceed `total - 1` after the user clicks "Finish" on
  // the last step — that's the signal to show the completion screen.
  const isCompleted = stepIndex > total - 1 || !step;
  const progressPct = ((Math.min(stepIndex, total - 1) + 1) / total) * 100;

  return (
    <>
      {/* Top progress / breadcrumb strip */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-[#111827]/95 backdrop-blur-md border border-[#1e293b] rounded-full px-4 py-1.5 flex items-center gap-3 shadow-xl">
        <GraduationCap size={14} className="text-cyan-300 flex-shrink-0" />
        <span className="text-[11px] text-gray-300 truncate max-w-[280px]">
          {lesson.title}
        </span>
        <span className="text-[10px] text-gray-500 tabular-nums">
          {Math.min(stepIndex + 1, total)} / {total}
        </span>
        <div className="w-24 h-1 bg-[#1e293b] rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all"
            style={{ width: `${Math.min(progressPct, 100)}%` }}
          />
        </div>
        <button
          onClick={exitLesson}
          className="ml-1 text-gray-500 hover:text-rose-300 transition-colors"
          title="Exit lesson (Esc)"
        >
          <X size={14} />
        </button>
      </div>

      {/* Bottom narration card */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-[640px] max-w-[calc(100vw-2rem)] bg-[#111827]/97 backdrop-blur-md border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden animate-slide-in-up">
        {!isCompleted && step ? (
          <>
            <div className="px-5 py-3 border-b border-[#1e293b] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <h3 className="text-sm font-semibold text-white truncate">
                {step.title}
              </h3>
              <span className="ml-auto text-[10px] text-gray-500 uppercase tracking-wider">
                Step {stepIndex + 1}
              </span>
            </div>
            <div className="px-5 py-4 max-h-[35vh] overflow-y-auto scrollbar-thin">
              {step.narration.split('\n\n').map((para, i) => (
                <p
                  key={i}
                  className="text-[13px] text-gray-300 leading-relaxed mb-2 last:mb-0"
                >
                  {para}
                </p>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-[#1e293b] bg-[#0d1525] flex items-center gap-2">
              <button
                onClick={prevStep}
                disabled={isFirst}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-gray-300 bg-[#1e293b] hover:bg-[#2a3a50] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={12} />
                Prev
              </button>
              <button
                onClick={() => goToStep(0)}
                disabled={isFirst}
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-gray-400 hover:text-gray-200 disabled:opacity-40 transition-colors"
                title="Restart lesson"
              >
                <RotateCcw size={12} />
              </button>
              <span className="flex-1 text-[10px] text-gray-600 text-center hidden sm:block">
                ← / → to navigate · Esc to exit
              </span>
              <button
                onClick={handleNext}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-cyan-100 bg-cyan-500/30 border border-cyan-500/40 hover:bg-cyan-500/40 transition-colors"
              >
                {isLast ? 'Finish' : 'Next'}
                <ChevronRight size={12} />
              </button>
            </div>
          </>
        ) : (
          // Completion screen — shown after the user advances past the
          // last step. Auto-mark-as-completed is fired in handleNext.
          <div className="px-6 py-8 text-center">
            <CheckCircle2 size={36} className="text-emerald-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white mb-1">
              Lesson complete
            </h3>
            <p className="text-[12px] text-gray-400 mb-4">
              You finished &ldquo;{lesson.title}&rdquo;. Try a quiz next, or
              explore freely.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => goToStep(0)}
                className="px-3 py-1.5 rounded-lg text-xs text-gray-300 bg-[#1e293b] hover:bg-[#2a3a50] transition-colors"
              >
                Review from start
              </button>
              <button
                onClick={exitLesson}
                className="px-3 py-1.5 rounded-lg text-xs text-cyan-100 bg-cyan-500/30 border border-cyan-500/40 hover:bg-cyan-500/40 transition-colors"
              >
                Exit
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
