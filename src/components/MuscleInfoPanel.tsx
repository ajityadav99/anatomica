'use client';

import { useMemo, useState, useEffect } from 'react';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import type { QuizQuestion } from '@/data/boneMetadata';
import {
  NEET_MUSCLES,
  REGION_LABELS,
  getNeetMuscleByCatalogId,
  groupNeetCatalog,
  type MuscleRegion,
  type NeetMuscle,
} from '@/data/muscleNeetCatalog';
import {
  X,
  Search,
  Dumbbell,
  MapPin,
  ArrowDownToLine,
  Activity,
  Zap,
  Stethoscope,
  GraduationCap,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Layers,
} from 'lucide-react';

/**
 * MuscleInfoPanel — right-side panel for the muscular system.
 *
 * Two tabs:
 *   1. "Details" — shown when a muscle is selected: name + full NEET card
 *   2. "Browse"  — searchable list, grouped by region → anatomical group
 *
 * Includes an "Isolate" button that hides every muscle in the 3D viewport
 * except the currently-selected one. State is persisted in the Zustand
 * store so the 3D viewport can reactively hide / show meshes.
 */

function QuizCard({ quiz }: { quiz: QuizQuestion[] }) {
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  if (quiz.length === 0) return null;
  const q = quiz[currentQ];
  const isCorrect = selectedAnswer === q.correctIndex;

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return;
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
          let optionStyle =
            'border-[#2a3a50] text-gray-400 hover:border-cyan-500/40 hover:text-gray-200';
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
              {selectedAnswer !== null &&
                i === selectedAnswer &&
                !isCorrect &&
                i !== q.correctIndex && (
                  <XCircle size={12} className="inline ml-2 text-red-400" />
                )}
            </button>
          );
        })}
      </div>
      {showExplanation && (
        <div
          className={`mt-2 p-2 rounded text-xs ${
            isCorrect
              ? 'bg-green-500/10 border border-green-500/20 text-green-200'
              : 'bg-amber-500/10 border border-amber-500/20 text-amber-200'
          }`}
        >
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

function Section({
  title,
  icon,
  children,
  defaultOpen = true,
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
        {open ? (
          <ChevronDown size={12} className="text-gray-500" />
        ) : (
          <ChevronRight size={12} className="text-gray-500" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-3 text-xs text-gray-400 leading-relaxed">
          {children}
        </div>
      )}
    </div>
  );
}

function DetailsTab({ muscle }: { muscle: NeetMuscle }) {
  const isolatedId = useAnatomyStore((s) => s.isolatedMuscleCatalogId);
  const setIsolated = useAnatomyStore((s) => s.setIsolatedMuscleCatalogId);
  const isIsolated = isolatedId === muscle.id;
  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="px-4 py-3">
        <div className="flex flex-wrap gap-1.5 mb-2">
          <span className="px-2 py-0.5 bg-cyan-500/15 text-cyan-300 text-[10px] rounded-full border border-cyan-500/20">
            {REGION_LABELS[muscle.region]}
          </span>
          <span className="px-2 py-0.5 bg-purple-500/15 text-purple-300 text-[10px] rounded-full border border-purple-500/20">
            {muscle.group}
          </span>
        </div>
        <button
          onClick={() => setIsolated(isIsolated ? null : muscle.id)}
          className={`mt-1 w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded text-xs transition-colors border ${
            isIsolated
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
              : 'bg-[#0d1525] text-gray-400 border-[#2a3a50] hover:text-gray-200 hover:border-cyan-500/40'
          }`}
        >
          {isIsolated ? <EyeOff size={12} /> : <Eye size={12} />}
          {isIsolated ? 'Exit isolate (show all)' : 'Isolate this muscle'}
        </button>
      </div>

      <Section title="Origin" icon={<MapPin size={12} />} iconColor="text-blue-400">
        <p>{muscle.origin}</p>
      </Section>
      <Section
        title="Insertion"
        icon={<ArrowDownToLine size={12} />}
        iconColor="text-indigo-400"
      >
        <p>{muscle.insertion}</p>
      </Section>
      <Section title="Action" icon={<Activity size={12} />} iconColor="text-emerald-400">
        <p>{muscle.action}</p>
      </Section>
      <Section
        title="Nerve supply"
        icon={<Zap size={12} />}
        iconColor="text-yellow-400"
      >
        <p>{muscle.nerve}</p>
      </Section>
      {muscle.bloodSupply && (
        <Section
          title="Blood supply"
          icon={<Activity size={12} />}
          iconColor="text-rose-400"
          defaultOpen={false}
        >
          <p>{muscle.bloodSupply}</p>
        </Section>
      )}
      {muscle.clinicalNotes && (
        <Section
          title="Clinical notes"
          icon={<Stethoscope size={12} />}
          iconColor="text-green-400"
        >
          <p>{muscle.clinicalNotes}</p>
        </Section>
      )}
      {muscle.neetTips && (
        <Section
          title="NEET exam tips"
          icon={<GraduationCap size={12} />}
          iconColor="text-amber-400"
        >
          <div className="bg-amber-500/5 border border-amber-500/15 rounded p-2">
            <p>{muscle.neetTips}</p>
          </div>
        </Section>
      )}
      {muscle.quiz && muscle.quiz.length > 0 && (
        <div className="px-4 py-2">
          <QuizCard quiz={muscle.quiz} />
        </div>
      )}
    </div>
  );
}

function BrowseTab({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const selectedCatalogId = useAnatomyStore((s) => s.selectedMuscleCatalogId);
  const grouped = useMemo(() => groupNeetCatalog(), []);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    return NEET_MUSCLES.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.latin.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q) ||
        (m.action?.toLowerCase().includes(q) ?? false),
    );
  }, [q]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1e293b]">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            placeholder="Search muscles (name, action…)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1.5 bg-[#0d1525] border border-[#2a3a50] rounded text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-cyan-500/60"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered ? (
          filtered.length === 0 ? (
            <p className="px-4 py-3 text-[11px] text-gray-500">
              No muscles match "{query}".
            </p>
          ) : (
            <ul className="py-1">
              {filtered.map((m) => (
                <li key={m.id}>
                  <button
                    onClick={() => onSelect(m.id)}
                    className={`w-full text-left px-4 py-1.5 text-xs transition-colors ${
                      selectedCatalogId === m.id
                        ? 'bg-cyan-500/10 text-cyan-200'
                        : 'text-gray-300 hover:bg-[#1e293b]/50'
                    }`}
                  >
                    <span className="block truncate">{m.name}</span>
                    <span className="text-[10px] text-gray-500">
                      {REGION_LABELS[m.region]} · {m.group}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : (
          (Object.entries(grouped) as [MuscleRegion, Record<string, NeetMuscle[]>][]).map(
            ([region, groups]) => (
              <RegionGroup
                key={region}
                region={region}
                groups={groups}
                onSelect={onSelect}
                selectedCatalogId={selectedCatalogId}
              />
            ),
          )
        )}
      </div>
    </div>
  );
}

function RegionGroup({
  region,
  groups,
  onSelect,
  selectedCatalogId,
}: {
  region: MuscleRegion;
  groups: Record<string, NeetMuscle[]>;
  onSelect: (id: string) => void;
  selectedCatalogId: string | null;
}) {
  const [open, setOpen] = useState(true);
  const groupEntries = Object.entries(groups);
  if (groupEntries.length === 0) return null;
  return (
    <div className="border-b border-[#1e293b]">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400 hover:bg-[#1e293b]/30"
      >
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        {REGION_LABELS[region]}
      </button>
      {open &&
        groupEntries.map(([groupName, muscles]) => (
          <MuscleGroupItem
            key={groupName}
            groupName={groupName}
            muscles={muscles}
            onSelect={onSelect}
            selectedCatalogId={selectedCatalogId}
          />
        ))}
    </div>
  );
}

function MuscleGroupItem({
  groupName,
  muscles,
  onSelect,
  selectedCatalogId,
}: {
  groupName: string;
  muscles: NeetMuscle[];
  onSelect: (id: string) => void;
  selectedCatalogId: string | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 pl-5 pr-3 py-1.5 text-[11px] text-gray-400 hover:bg-[#1e293b]/30"
      >
        {open ? (
          <ChevronDown size={10} className="text-gray-600" />
        ) : (
          <ChevronRight size={10} className="text-gray-600" />
        )}
        <span className="flex-1 text-left">{groupName}</span>
        <span className="text-[10px] text-gray-600">{muscles.length}</span>
      </button>
      {open && (
        <ul className="pb-1">
          {muscles.map((m) => (
            <li key={m.id}>
              <button
                onClick={() => onSelect(m.id)}
                className={`w-full text-left pl-9 pr-3 py-1 text-[11px] transition-colors ${
                  selectedCatalogId === m.id
                    ? 'bg-cyan-500/10 text-cyan-200'
                    : 'text-gray-400 hover:bg-[#1e293b]/40 hover:text-gray-200'
                }`}
              >
                {m.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MuscleInfoPanel() {
  const selectedCatalogId = useAnatomyStore((s) => s.selectedMuscleCatalogId);
  const setSelectedCatalogId = useAnatomyStore((s) => s.setSelectedMuscleCatalogId);
  const showPanel = useAnatomyStore((s) => s.showMuscleInfoPanel);
  const setShowPanel = useAnatomyStore((s) => s.setShowMuscleInfoPanel);
  const isolatedId = useAnatomyStore((s) => s.isolatedMuscleCatalogId);
  const setIsolatedId = useAnatomyStore((s) => s.setIsolatedMuscleCatalogId);
  const muscularEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'muscular')?.enabled ?? false,
  );

  const [tab, setTab] = useState<'details' | 'browse'>('browse');

  // Auto-jump to Details tab when something is selected.
  useEffect(() => {
    if (selectedCatalogId) setTab('details');
  }, [selectedCatalogId]);

  const muscle = useMemo(
    () => (selectedCatalogId ? getNeetMuscleByCatalogId(selectedCatalogId) : null),
    [selectedCatalogId],
  );

  // Clear isolate when panel/system closes so users don't end up with
  // invisibly-hidden muscles on a fresh session.
  useEffect(() => {
    if (!muscularEnabled && isolatedId) setIsolatedId(null);
  }, [muscularEnabled, isolatedId, setIsolatedId]);

  if (!muscularEnabled || !showPanel) return null;

  const handleClose = () => {
    setShowPanel(false);
    setSelectedCatalogId(null);
    setIsolatedId(null);
  };

  return (
    <div className="absolute right-0 top-0 w-80 h-full bg-[#111827]/98 backdrop-blur-md border-l border-[#1e293b] z-40 flex flex-col overflow-hidden animate-slide-in-right">
      <div className="px-4 py-3 border-b border-[#1e293b] flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Dumbbell size={14} className="text-rose-400" />
              <h3 className="text-sm font-semibold text-white truncate">
                {muscle ? muscle.name : 'Muscles'}
              </h3>
            </div>
            {muscle && (
              <p className="text-[11px] text-gray-400 italic mt-0.5 truncate">
                {muscle.latin}
              </p>
            )}
            {!muscle && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                Click a muscle in the 3D model or browse below.
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-gray-500 hover:text-white transition-colors flex-shrink-0"
            aria-label="Close panel"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-1 mt-3 bg-[#0d1525] rounded p-0.5 border border-[#1e293b]">
          <button
            onClick={() => setTab('details')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'details'
                ? 'bg-cyan-500/15 text-cyan-200'
                : 'text-gray-500 hover:text-gray-300'
            }`}
            disabled={!muscle}
          >
            <Layers size={11} />
            Details
          </button>
          <button
            onClick={() => setTab('browse')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1 text-[11px] rounded transition-colors ${
              tab === 'browse'
                ? 'bg-cyan-500/15 text-cyan-200'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Search size={11} />
            Browse
          </button>
        </div>
      </div>

      {tab === 'details' && muscle ? (
        <DetailsTab muscle={muscle} />
      ) : (
        <BrowseTab onSelect={(id) => setSelectedCatalogId(id)} />
      )}

      <div className="px-4 py-2 border-t border-[#1e293b] text-[10px] text-gray-600 flex-shrink-0">
        {NEET_MUSCLES.length} NEET-focused muscles · click to highlight
      </div>
    </div>
  );
}
