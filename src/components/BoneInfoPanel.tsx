'use client';

import { useState, useMemo } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { getBoneById, type BoneData, type QuizQuestion } from '@/data/boneMetadata';
import {
  X,
  Bone,
  MapPin,
  Link2,
  Stethoscope,
  GraduationCap,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Dumbbell,
} from 'lucide-react';

/**
 * BoneInfoPanel — Slide-out panel showing detailed bone information
 * when a bone is selected in the 3D viewport.
 *
 * Sections:
 *  - Identity (name, latin, classification, region)
 *  - Landmarks
 *  - Articulations
 *  - Muscle Attachments
 *  - Clinical Notes
 *  - NEET Tips
 *  - Quiz
 */

function QuizCard({ quiz }: { quiz: QuizQuestion[] }) {
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  if (quiz.length === 0) return null;

  const q = quiz[currentQ];
  const isCorrect = selectedAnswer === q.correctIndex;

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return; // already answered
    setSelectedAnswer(index);
    setShowExplanation(true);
  };

  const handleNext = () => {
    setSelectedAnswer(null);
    setShowExplanation(false);
    setCurrentQ((prev) => (prev + 1) % quiz.length);
  };

  return (
    <div className="mt-3 bg-[#0d1525] rounded-lg p-3 border border-[#2a3a50]">
      <div className="flex items-center gap-2 mb-2">
        <GraduationCap size={14} className="text-amber-400" />
        <span className="text-amber-400 text-[10px] font-semibold tracking-wider uppercase">
          NEET Quiz ({currentQ + 1}/{quiz.length})
        </span>
      </div>

      <p className="text-gray-200 text-xs mb-3">{q.question}</p>

      <div className="space-y-1.5">
        {q.options.map((option, i) => {
          let optionStyle = 'border-[#2a3a50] text-gray-400 hover:border-cyan-500/40 hover:text-gray-200';
          if (selectedAnswer !== null) {
            if (i === q.correctIndex) {
              optionStyle = 'border-green-500/60 bg-green-500/10 text-green-300';
            } else if (i === selectedAnswer && !isCorrect) {
              optionStyle = 'border-red-500/60 bg-red-500/10 text-red-300';
            } else {
              optionStyle = 'border-[#1e293b] text-gray-600';
            }
          }

          return (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              disabled={selectedAnswer !== null}
              className={`w-full text-left px-3 py-2 rounded border text-xs transition-colors ${optionStyle}`}
            >
              <span className="font-medium mr-2 text-gray-500">
                {String.fromCharCode(65 + i)}.
              </span>
              {option}
              {selectedAnswer !== null && i === q.correctIndex && (
                <CheckCircle2 size={12} className="inline ml-2 text-green-400" />
              )}
              {selectedAnswer !== null && i === selectedAnswer && !isCorrect && i !== q.correctIndex && (
                <XCircle size={12} className="inline ml-2 text-red-400" />
              )}
            </button>
          );
        })}
      </div>

      {showExplanation && (
        <div className={`mt-2 p-2 rounded text-xs ${isCorrect ? 'bg-green-500/10 border border-green-500/20 text-green-200' : 'bg-amber-500/10 border border-amber-500/20 text-amber-200'}`}>
          <p className="font-semibold mb-1">{isCorrect ? 'Correct!' : 'Incorrect'}</p>
          <p className="text-gray-300">{q.explanation}</p>
        </div>
      )}

      {selectedAnswer !== null && quiz.length > 1 && (
        <button
          onClick={handleNext}
          className="mt-2 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          Next question →
        </button>
      )}
    </div>
  );
}

function CollapsibleSection({
  title,
  icon,
  children,
  defaultOpen = false,
  iconColor = 'text-cyan-400',
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  iconColor?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-[#1e293b]">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-gray-300 hover:bg-[#1e293b]/40 transition-colors"
      >
        <span className={iconColor}>{icon}</span>
        <span className="flex-1 text-left">{title}</span>
        {open ? <ChevronDown size={12} className="text-gray-500" /> : <ChevronRight size={12} className="text-gray-500" />}
      </button>
      {open && (
        <div className="px-4 pb-3 text-xs text-gray-400 leading-relaxed">
          {children}
        </div>
      )}
    </div>
  );
}

export default function BoneInfoPanel() {
  const selectedBoneId = useAnatomyStore((s) => s.selectedBoneId);
  const showPanel = useAnatomyStore((s) => s.showBoneInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowBoneInfoPanel);
  const setSelectedBoneId = useAnatomyStore((s) => s.setSelectedBoneId);

  const bone = useMemo(() => {
    if (!selectedBoneId) return null;
    return getBoneById(selectedBoneId) ?? null;
  }, [selectedBoneId]);

  if (!showPanel || !bone) return null;

  const classificationLabel =
    bone.classification.charAt(0).toUpperCase() + bone.classification.slice(1);

  const handleClose = () => {
    setShowPanel(false);
    setSelectedBoneId(null);
  };

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{bone.name}</h3>
            <p className="text-[11px] text-gray-400 italic mt-0.5">{bone.latin}</p>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-gray-500 hover:text-white transition-colors flex-shrink-0 ml-2"
          >
            <X size={16} />
          </button>
        </div>

        {/* Classification badges */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          <span className="px-2 py-0.5 bg-cyan-500/15 text-cyan-300 text-[10px] rounded-full border border-cyan-500/20">
            {classificationLabel} bone
          </span>
          <span className="px-2 py-0.5 bg-purple-500/15 text-purple-300 text-[10px] rounded-full border border-purple-500/20">
            {bone.region.replace('_', ' ')}
          </span>
          {bone.side && (
            <span className="px-2 py-0.5 bg-amber-500/15 text-amber-300 text-[10px] rounded-full border border-amber-500/20">
              {bone.side}
            </span>
          )}
          {bone.paired && (
            <span className="px-2 py-0.5 bg-gray-500/15 text-gray-400 text-[10px] rounded-full border border-gray-500/20">
              paired
            </span>
          )}
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Landmarks */}
        {bone.landmarks.length > 0 && (
          <CollapsibleSection
            title={`Landmarks (${bone.landmarks.length})`}
            icon={<MapPin size={12} />}
            defaultOpen={true}
          >
            <div className="flex flex-wrap gap-1">
              {bone.landmarks.map((l, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 bg-[#1e293b] text-gray-300 text-[10px] rounded"
                >
                  {l}
                </span>
              ))}
            </div>
          </CollapsibleSection>
        )}

        {/* Articulations */}
        {bone.articulations.length > 0 && (
          <CollapsibleSection
            title={`Articulations (${bone.articulations.length})`}
            icon={<Link2 size={12} />}
            iconColor="text-blue-400"
          >
            <ul className="space-y-1">
              {bone.articulations.map((a, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </CollapsibleSection>
        )}

        {/* Muscle Attachments */}
        {bone.muscleAttachments.length > 0 && (
          <CollapsibleSection
            title={`Muscle Attachments (${bone.muscleAttachments.length})`}
            icon={<Dumbbell size={12} />}
            iconColor="text-rose-400"
          >
            <div className="flex flex-wrap gap-1">
              {bone.muscleAttachments.map((m, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 bg-rose-500/10 text-rose-300 text-[10px] rounded border border-rose-500/15"
                >
                  {m}
                </span>
              ))}
            </div>
          </CollapsibleSection>
        )}

        {/* Clinical Notes */}
        {bone.clinicalNotes && (
          <CollapsibleSection
            title="Clinical Notes"
            icon={<Stethoscope size={12} />}
            iconColor="text-green-400"
            defaultOpen={true}
          >
            <p>{bone.clinicalNotes}</p>
          </CollapsibleSection>
        )}

        {/* NEET Tips */}
        {bone.neetTips && (
          <CollapsibleSection
            title="NEET Exam Tips"
            icon={<GraduationCap size={12} />}
            iconColor="text-amber-400"
            defaultOpen={true}
          >
            <div className="bg-amber-500/5 border border-amber-500/15 rounded p-2">
              <p>{bone.neetTips}</p>
            </div>
          </CollapsibleSection>
        )}

        {/* Quiz */}
        {bone.quiz.length > 0 && (
          <div className="px-4 py-2">
            <QuizCard quiz={bone.quiz} />
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        <p>Click another bone or press Escape to close</p>
      </div>
    </div>
  );
}
