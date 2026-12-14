'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  ALL_LESSONS,
  ALL_QUIZZES,
  type Lesson,
  type Quiz,
} from '@/data/lessonsData';
import {
  X,
  GraduationCap,
  Brain,
  Clock,
  CheckCircle2,
  PlayCircle,
  Library,
  Sparkles,
} from 'lucide-react';

/**
 * LearnPanel — modal library of lessons and quizzes. Triggered from the
 * Toolbar "Learn" button (and via `showLearnPanel` store slice).
 *
 * Two tabs:
 *   • Lessons  — narrated guided tours with camera + selection driven.
 *   • Quizzes  — interactive checks of understanding.
 *
 * Each card shows completion status (a checkmark badge if the user has
 * already finished it), the system it belongs to, an estimated duration
 * (lessons) or question count (quizzes), and a Start button.
 *
 * Completion state is persisted across sessions via localStorage; the
 * hydration / persistence effects live in AnatomicaApp so this panel
 * stays purely presentational + dispatches to the store.
 */
export default function LearnPanel() {
  const showPanel = useAnatomyStore((s) => s.showLearnPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowLearnPanel);
  const startLesson = useAnatomyStore((s) => s.startLesson);
  const startQuiz = useAnatomyStore((s) => s.startQuiz);
  const completedLessons = useAnatomyStore((s) => s.completedLessonIds);
  const completedQuizzes = useAnatomyStore((s) => s.completedQuizIds);

  const [tab, setTab] = useState<'lessons' | 'quizzes'>('lessons');

  // Esc to close.
  useEffect(() => {
    if (!showPanel) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowPanel(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [showPanel, setShowPanel]);

  const stats = useMemo(
    () => ({
      lessonProgress: `${completedLessons.length} / ${ALL_LESSONS.length}`,
      quizProgress: `${completedQuizzes.length} / ${ALL_QUIZZES.length}`,
    }),
    [completedLessons, completedQuizzes],
  );

  if (!showPanel) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={() => setShowPanel(false)}
    >
      <div
        className="w-[640px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-4rem)] bg-[#111827]/98 backdrop-blur-md border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-slide-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1e293b] flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Library size={16} className="text-cyan-300" />
              <h2 className="text-base font-semibold text-white">Learn mode</h2>
              <Sparkles size={12} className="text-amber-300" />
            </div>
            <p className="text-[11px] text-gray-500 mt-1">
              Guided lessons and quizzes to learn the body, system by system.
              Click a card to start.
            </p>
          </div>
          <button
            onClick={() => setShowPanel(false)}
            className="p-1 text-gray-500 hover:text-white transition-colors"
            aria-label="Close learn panel"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-[#1e293b] flex items-center gap-2">
          <div className="flex gap-1 bg-[#0d1525] rounded p-0.5 border border-[#1e293b]">
            <button
              onClick={() => setTab('lessons')}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded transition-colors ${
                tab === 'lessons'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <GraduationCap size={12} />
              Lessons
              <span className="ml-1 text-[10px] text-gray-500">
                {stats.lessonProgress}
              </span>
            </button>
            <button
              onClick={() => setTab('quizzes')}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded transition-colors ${
                tab === 'quizzes'
                  ? 'bg-violet-500/20 text-violet-200'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Brain size={12} />
              Quizzes
              <span className="ml-1 text-[10px] text-gray-500">
                {stats.quizProgress}
              </span>
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4 space-y-3">
          {tab === 'lessons'
            ? ALL_LESSONS.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  completed={completedLessons.includes(lesson.id)}
                  onStart={() => startLesson(lesson.id)}
                />
              ))
            : ALL_QUIZZES.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  completed={completedQuizzes.includes(quiz.id)}
                  onStart={() => startQuiz(quiz.id)}
                />
              ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#1e293b] bg-[#0d1525] text-[10px] text-gray-500 flex items-center justify-between">
          <span>Esc to close · Progress saved to this device</span>
          <span className="text-cyan-400/60">
            {ALL_LESSONS.length} lessons · {ALL_QUIZZES.length} quizzes available
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── CARDS ───────────────────────────────────────────────────────────

function LessonCard({
  lesson,
  completed,
  onStart,
}: {
  lesson: Lesson;
  completed: boolean;
  onStart: () => void;
}) {
  return (
    <div className="bg-[#0d1525] border border-[#2a3a50] hover:border-cyan-500/40 rounded-lg transition-colors overflow-hidden">
      <div className="px-4 py-3 flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/10 border border-cyan-500/20 flex items-center justify-center">
          <GraduationCap size={18} className="text-cyan-300" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white truncate">
              {lesson.title}
            </h3>
            {completed && (
              <CheckCircle2
                size={13}
                className="text-emerald-400 flex-shrink-0"
              />
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">{lesson.subtitle}</p>
          <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
            {lesson.description}
          </p>
          <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={10} />
              ~{lesson.estimatedMinutes} min
            </span>
            <span className="capitalize">{lesson.systemId}</span>
            <span>{lesson.steps.length} steps</span>
          </div>
        </div>
        <button
          onClick={onStart}
          className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-cyan-100 bg-cyan-500/25 border border-cyan-500/40 hover:bg-cyan-500/40 transition-colors"
        >
          <PlayCircle size={12} />
          {completed ? 'Replay' : 'Start'}
        </button>
      </div>
    </div>
  );
}

function QuizCard({
  quiz,
  completed,
  onStart,
}: {
  quiz: Quiz;
  completed: boolean;
  onStart: () => void;
}) {
  return (
    <div className="bg-[#0d1525] border border-[#2a3a50] hover:border-violet-500/40 rounded-lg transition-colors overflow-hidden">
      <div className="px-4 py-3 flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500/20 to-purple-500/10 border border-violet-500/20 flex items-center justify-center">
          <Brain size={18} className="text-violet-300" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white truncate">
              {quiz.title}
            </h3>
            {completed && (
              <CheckCircle2
                size={13}
                className="text-emerald-400 flex-shrink-0"
              />
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">{quiz.subtitle}</p>
          <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
            {quiz.description}
          </p>
          <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-500">
            <span>{quiz.questions.length} questions</span>
            <span className="capitalize">{quiz.systemId}</span>
            <span>{quiz.passingScorePct}% to pass</span>
          </div>
        </div>
        <button
          onClick={onStart}
          className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-violet-100 bg-violet-500/25 border border-violet-500/40 hover:bg-violet-500/40 transition-colors"
        >
          <PlayCircle size={12} />
          {completed ? 'Retake' : 'Start'}
        </button>
      </div>
    </div>
  );
}
