'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import {
  getQuizById,
  SELECTED_ID_KEY,
  SET_SELECTED_ID_KEY,
  type Question,
  type IdentifyQuestion,
  type MultipleChoiceQuestion,
  type TrueFalseQuestion,
  type MatchPairsQuestion,
  type SelectableSystem,
} from '@/data/lessonsData';
import {
  X,
  ChevronRight,
  RotateCcw,
  Check,
  AlertTriangle,
  Award,
  Brain,
  HelpCircle,
  MousePointerClick,
  Sparkles,
} from 'lucide-react';

/**
 * QuizMode — overlay shown when `learnMode === 'quiz'`.
 *
 * Handles four question types defined in `lessonsData.ts`:
 *   • identify       — user clicks a target structure in the 3-D scene
 *   • multiple_choice — pick one of 2-5 options
 *   • true_false      — pick True or False
 *   • match           — for each left item, pick its right-column partner
 *                       from a dropdown (drag-drop avoided to keep zero
 *                       additional dependencies)
 *
 * Flow per question:
 *   1. The component sets up the scene (enables required systems, sets
 *      the camera preset) on entry.
 *   2. User submits an answer (different UI per type).
 *   3. submitQuizAnswer records the answer + correctness in the store.
 *   4. A feedback panel reveals the explanation; user clicks Next.
 *   5. Once past the last question, the score screen takes over.
 */
export default function QuizMode() {
  const learnMode = useAnatomyStore((s) => s.learnMode);
  const activeQuizId = useAnatomyStore((s) => s.activeQuizId);
  const questionIndex = useAnatomyStore((s) => s.quizQuestionIndex);
  const answers = useAnatomyStore((s) => s.quizAnswers);
  const feedback = useAnatomyStore((s) => s.quizFeedback);
  const submitAnswer = useAnatomyStore((s) => s.submitQuizAnswer);
  const nextQuestion = useAnatomyStore((s) => s.nextQuizQuestion);
  const exitQuiz = useAnatomyStore((s) => s.exitQuiz);
  const restartQuiz = useAnatomyStore((s) => s.restartQuiz);
  const markCompleted = useAnatomyStore((s) => s.markQuizCompleted);

  const quiz = useMemo(
    () => (activeQuizId ? getQuizById(activeQuizId) : undefined),
    [activeQuizId],
  );
  const total = quiz?.questions.length ?? 0;
  const question: Question | undefined = quiz?.questions[questionIndex];
  const isPastEnd = quiz && questionIndex >= total;

  // Apply per-question setup (identify questions need the right systems
  // enabled and the camera positioned). Triggered on question change.
  useEffect(() => {
    if (learnMode !== 'quiz' || !question) return;
    if (question.type !== 'identify') return;
    const store = useAnatomyStore.getState();
    const setSystemTo = (systemId: string, target: boolean) => {
      const current = store.systems.find((sys) => sys.id === systemId);
      if (current && current.enabled !== target) store.toggleSystem(systemId);
    };
    question.enabledSystems?.forEach((id) => setSystemTo(id, true));
    if (question.cameraPreset) store.setCameraPreset(question.cameraPreset);

    // Clear any pre-existing selection so the user starts fresh.
    (Object.values(SET_SELECTED_ID_KEY) as string[]).forEach((setter) => {
      const fn = (store as unknown as Record<string, unknown>)[setter];
      if (typeof fn === 'function') (fn as (id: string | null) => void)(null);
    });
  }, [question, learnMode]);

  // Esc to exit at any time.
  useEffect(() => {
    if (learnMode !== 'quiz') return;
    const handler = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        exitQuiz();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [learnMode, exitQuiz]);

  if (learnMode !== 'quiz' || !quiz) return null;

  // ── End-of-quiz score screen ─────────────────────────────────────
  if (isPastEnd) {
    const correctCount = quiz.questions.reduce(
      (acc, q) => acc + (feedback[q.id] === 'correct' ? 1 : 0),
      0,
    );
    const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const passed = pct >= quiz.passingScorePct;
    if (passed) markCompleted(quiz.id);

    return (
      <ScoreScreen
        title={quiz.title}
        correctCount={correctCount}
        total={total}
        pct={pct}
        passed={passed}
        passingScorePct={quiz.passingScorePct}
        onRetry={restartQuiz}
        onExit={exitQuiz}
      />
    );
  }

  if (!question) return null;

  const submitted = answers[question.id] !== undefined;

  return (
    <>
      {/* Top progress strip */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-[#111827]/95 backdrop-blur-md border border-[#1e293b] rounded-full px-4 py-1.5 flex items-center gap-3 shadow-xl">
        <Brain size={14} className="text-violet-300 flex-shrink-0" />
        <span className="text-[11px] text-gray-300 truncate max-w-[280px]">
          {quiz.title}
        </span>
        <span className="text-[10px] text-gray-500 tabular-nums">
          {questionIndex + 1} / {total}
        </span>
        <div className="w-24 h-1 bg-[#1e293b] rounded-full overflow-hidden">
          <div
            className="h-full bg-violet-400 transition-all"
            style={{ width: `${((questionIndex + 1) / total) * 100}%` }}
          />
        </div>
        <button
          onClick={exitQuiz}
          className="ml-1 text-gray-500 hover:text-rose-300 transition-colors"
          title="Exit quiz (Esc)"
        >
          <X size={14} />
        </button>
      </div>

      {/* Question card — bottom-anchored so the 3-D viewport stays usable
          for identify questions. */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-[640px] max-w-[calc(100vw-2rem)] bg-[#111827]/97 backdrop-blur-md border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden animate-slide-in-up">
        <div className="px-5 py-3 border-b border-[#1e293b] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
          <h3 className="text-sm font-semibold text-white">
            Question {questionIndex + 1}
          </h3>
          <span className="ml-auto text-[10px] text-gray-500 uppercase tracking-wider">
            {questionTypeLabel(question.type)}
          </span>
        </div>

        <div className="px-5 py-4 max-h-[45vh] overflow-y-auto scrollbar-thin">
          <p className="text-[14px] text-gray-200 leading-relaxed mb-4">
            {question.prompt}
          </p>

          {/* Type-specific answer UI */}
          {question.type === 'multiple_choice' && (
            <MultipleChoiceBody
              question={question}
              submitted={submitted}
              answer={answers[question.id] as number | undefined}
              onSubmit={(idx) =>
                submitAnswer(question.id, idx, idx === question.correctIndex)
              }
            />
          )}
          {question.type === 'true_false' && (
            <TrueFalseBody
              question={question}
              submitted={submitted}
              answer={answers[question.id] as boolean | undefined}
              onSubmit={(ans) =>
                submitAnswer(question.id, ans, ans === question.correct)
              }
            />
          )}
          {question.type === 'identify' && (
            <IdentifyBody
              question={question}
              submitted={submitted}
              feedback={feedback[question.id]}
              onSubmit={(id) =>
                submitAnswer(question.id, id, id === question.targetId)
              }
            />
          )}
          {question.type === 'match' && (
            <MatchBody
              question={question}
              submitted={submitted}
              onSubmit={(mapping, correct) =>
                submitAnswer(question.id, mapping, correct)
              }
            />
          )}

          {/* Feedback strip — shown only after submit */}
          {submitted && (
            <FeedbackStrip
              correct={feedback[question.id] === 'correct'}
              explanation={question.explanation}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-[#1e293b] bg-[#0d1525] flex items-center gap-2">
          <span className="flex-1 text-[10px] text-gray-600 hidden sm:block">
            {submitted
              ? 'Click Next when ready'
              : question.type === 'identify'
                ? 'Click a structure in the 3-D model to answer.'
                : 'Pick an answer above.'}
          </span>
          {submitted && (
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-violet-100 bg-violet-500/30 border border-violet-500/40 hover:bg-violet-500/40 transition-colors"
            >
              {questionIndex === total - 1 ? 'See score' : 'Next'}
              <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// ─── HELPERS ─────────────────────────────────────────────────────────

function questionTypeLabel(t: Question['type']): string {
  switch (t) {
    case 'identify':        return 'Identify';
    case 'multiple_choice': return 'Multiple choice';
    case 'true_false':      return 'True / False';
    case 'match':           return 'Match pairs';
  }
}

// ─── QUESTION BODIES ─────────────────────────────────────────────────

function MultipleChoiceBody({
  question,
  submitted,
  answer,
  onSubmit,
}: {
  question: MultipleChoiceQuestion;
  submitted: boolean;
  answer: number | undefined;
  onSubmit: (idx: number) => void;
}) {
  return (
    <div className="space-y-2">
      {question.options.map((opt, i) => {
        const picked = answer === i;
        const isCorrect = i === question.correctIndex;
        const showState = submitted;
        const cls = showState
          ? isCorrect
            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
            : picked
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
              : 'border-[#1e293b] bg-[#0d1525] text-gray-500'
          : picked
            ? 'border-violet-500/50 bg-violet-500/15 text-violet-100'
            : 'border-[#2a3a50] bg-[#0d1525] text-gray-300 hover:border-violet-500/40 hover:text-white';
        return (
          <button
            key={i}
            onClick={() => !submitted && onSubmit(i)}
            disabled={submitted}
            className={`w-full text-left px-3 py-2 rounded-lg text-[13px] border transition-colors flex items-center gap-2 ${cls}`}
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#1e293b] text-[10px] font-semibold text-gray-400 flex-shrink-0">
              {String.fromCharCode(65 + i)}
            </span>
            <span className="flex-1">{opt}</span>
            {showState && isCorrect && (
              <Check size={12} className="text-emerald-300 flex-shrink-0" />
            )}
            {showState && picked && !isCorrect && (
              <X size={12} className="text-rose-300 flex-shrink-0" />
            )}
          </button>
        );
      })}
    </div>
  );
}

function TrueFalseBody({
  question,
  submitted,
  answer,
  onSubmit,
}: {
  question: TrueFalseQuestion;
  submitted: boolean;
  answer: boolean | undefined;
  onSubmit: (ans: boolean) => void;
}) {
  const buttons: Array<{ value: boolean; label: string }> = [
    { value: true,  label: 'True' },
    { value: false, label: 'False' },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {buttons.map((b) => {
        const picked = answer === b.value;
        const isCorrect = b.value === question.correct;
        const showState = submitted;
        const cls = showState
          ? isCorrect
            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
            : picked
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-100'
              : 'border-[#1e293b] bg-[#0d1525] text-gray-500'
          : picked
            ? 'border-violet-500/50 bg-violet-500/15 text-violet-100'
            : 'border-[#2a3a50] bg-[#0d1525] text-gray-300 hover:border-violet-500/40 hover:text-white';
        return (
          <button
            key={b.label}
            onClick={() => !submitted && onSubmit(b.value)}
            disabled={submitted}
            className={`px-3 py-3 rounded-lg text-[14px] font-semibold border transition-colors ${cls}`}
          >
            {b.label}
          </button>
        );
      })}
    </div>
  );
}

function IdentifyBody({
  question,
  submitted,
  feedback,
  onSubmit,
}: {
  question: IdentifyQuestion;
  submitted: boolean;
  feedback: 'correct' | 'wrong' | undefined;
  onSubmit: (id: string) => void;
}) {
  // Subscribe to the relevant selectedXyzId so we know when the user
  // clicks a structure in the 3-D scene.
  const selectorKey = SELECTED_ID_KEY[question.system as SelectableSystem];
  const selectedId = useAnatomyStore(
    (s) => (s as unknown as Record<string, string | null>)[selectorKey] ?? null,
  );

  // When user picks something, submit (only if not already submitted).
  useEffect(() => {
    if (!submitted && selectedId !== null) {
      onSubmit(selectedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, submitted]);

  return (
    <div className="px-3 py-3 rounded-lg border border-violet-500/30 bg-violet-500/5 flex items-start gap-2">
      <MousePointerClick
        size={14}
        className="text-violet-300 mt-0.5 flex-shrink-0"
      />
      <div className="text-[12px] text-gray-300 leading-snug">
        {submitted ? (
          feedback === 'correct' ? (
            <span className="text-emerald-200">
              <strong>Correct!</strong> You picked the right structure.
            </span>
          ) : (
            <span className="text-rose-200">
              <strong>Not quite.</strong> See the explanation below for the right answer.
            </span>
          )
        ) : (
          <>
            Click any structure in the 3-D viewport. The answer will register
            as soon as you make a selection. Use the camera presets in the
            toolbar (or 1-9 keys) if you need to rotate.
          </>
        )}
      </div>
    </div>
  );
}

function MatchBody({
  question,
  submitted,
  onSubmit,
}: {
  question: MatchPairsQuestion;
  submitted: boolean;
  onSubmit: (mapping: Record<string, string>, correct: boolean) => void;
}) {
  // Stable shuffled set of right-column options (only shuffled once
  // per mount of this component to avoid jitter on every render).
  const rightOptions = useMemo(() => {
    const rights = question.pairs.map((p) => p.right);
    // Fisher-Yates shuffle on a copy.
    for (let i = rights.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rights[i], rights[j]] = [rights[j], rights[i]];
    }
    return rights;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const [picks, setPicks] = useState<Record<string, string>>({});

  const allFilled = question.pairs.every(
    (p) => picks[p.left] !== undefined && picks[p.left] !== '',
  );

  function checkAndSubmit() {
    const correct = question.pairs.every((p) => picks[p.left] === p.right);
    onSubmit(picks, correct);
  }

  return (
    <div className="space-y-2">
      {question.pairs.map((p) => {
        const pick = picks[p.left];
        const isRight = submitted && pick === p.right;
        const isWrong = submitted && pick !== p.right;
        return (
          <div
            key={p.left}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
              isRight
                ? 'border-emerald-500/50 bg-emerald-500/10'
                : isWrong
                  ? 'border-rose-500/50 bg-rose-500/10'
                  : 'border-[#2a3a50] bg-[#0d1525]'
            }`}
          >
            <span className="text-[12px] text-gray-200 flex-1 truncate">
              {p.left}
            </span>
            <span className="text-gray-500 text-[10px]">→</span>
            <select
              value={pick ?? ''}
              onChange={(e) =>
                setPicks((prev) => ({ ...prev, [p.left]: e.target.value }))
              }
              disabled={submitted}
              className="flex-1 bg-[#1e293b] text-[12px] text-gray-200 border border-[#2a3a50] rounded px-2 py-1 disabled:opacity-80 focus:outline-none focus:border-violet-500/60"
            >
              <option value="" disabled>
                Select…
              </option>
              {rightOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {submitted && isWrong && (
              <span className="text-[10px] text-emerald-300 whitespace-nowrap">
                (was: {p.right})
              </span>
            )}
          </div>
        );
      })}
      {!submitted && (
        <button
          onClick={checkAndSubmit}
          disabled={!allFilled}
          className="w-full mt-1 px-3 py-2 rounded-lg text-[12px] font-semibold text-violet-100 bg-violet-500/25 border border-violet-500/40 hover:bg-violet-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Submit pairs
        </button>
      )}
    </div>
  );
}

// ─── FEEDBACK ────────────────────────────────────────────────────────

function FeedbackStrip({
  correct,
  explanation,
}: {
  correct: boolean;
  explanation: string;
}) {
  return (
    <div
      className={`mt-4 px-3 py-3 rounded-lg border flex items-start gap-2 ${
        correct
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : 'border-rose-500/40 bg-rose-500/10'
      }`}
    >
      {correct ? (
        <Check size={14} className="text-emerald-300 mt-0.5 flex-shrink-0" />
      ) : (
        <AlertTriangle size={14} className="text-rose-300 mt-0.5 flex-shrink-0" />
      )}
      <div className="text-[12px] leading-relaxed text-gray-200">
        <strong
          className={correct ? 'text-emerald-200' : 'text-rose-200'}
        >
          {correct ? 'Correct.' : 'Not quite.'}
        </strong>{' '}
        {explanation}
      </div>
    </div>
  );
}

// ─── SCORE SCREEN ────────────────────────────────────────────────────

function ScoreScreen({
  title,
  correctCount,
  total,
  pct,
  passed,
  passingScorePct,
  onRetry,
  onExit,
}: {
  title: string;
  correctCount: number;
  total: number;
  pct: number;
  passed: boolean;
  passingScorePct: number;
  onRetry: () => void;
  onExit: () => void;
}) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
      <div className="pointer-events-auto w-[440px] max-w-[calc(100vw-2rem)] bg-[#111827]/97 backdrop-blur-md border border-[#1e293b] rounded-xl shadow-2xl overflow-hidden animate-slide-in-up">
        <div className="px-6 py-6 text-center">
          {passed ? (
            <>
              <Award size={42} className="text-amber-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white mb-1">
                Quiz passed!
              </h3>
            </>
          ) : (
            <>
              <HelpCircle size={42} className="text-rose-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white mb-1">
                Worth another try
              </h3>
            </>
          )}
          <p className="text-[12px] text-gray-500 mb-4">{title}</p>

          <div className="bg-[#0d1525] border border-[#2a3a50] rounded-lg p-4 mb-4">
            <div className="flex items-baseline justify-center gap-1 mb-1">
              <span
                className={`text-4xl font-bold tabular-nums ${
                  passed ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {pct}
              </span>
              <span className="text-base text-gray-500">%</span>
            </div>
            <p className="text-[11px] text-gray-400">
              {correctCount} of {total} correct
            </p>
            <p className="text-[10px] text-gray-600 mt-1">
              passing threshold: {passingScorePct}%
            </p>
          </div>

          {passed && (
            <p className="text-[11px] text-emerald-300/80 mb-4 flex items-center justify-center gap-1">
              <Sparkles size={11} />
              Saved to your progress
            </p>
          )}

          <div className="flex items-center justify-center gap-2">
            <button
              onClick={onRetry}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-gray-300 bg-[#1e293b] hover:bg-[#2a3a50] transition-colors"
            >
              <RotateCcw size={12} />
              Try again
            </button>
            <button
              onClick={onExit}
              className="px-3 py-1.5 rounded-lg text-xs text-violet-100 bg-violet-500/30 border border-violet-500/40 hover:bg-violet-500/40 transition-colors"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
