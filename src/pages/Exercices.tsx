import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Check, X, Lightbulb, RotateCcw, Play, Clock,
  ClipboardCheck, Code2, ChevronRight, Target, BookOpen, ChevronDown,
  Lock, Eye, EyeOff, Edit3, Bug,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeBlock } from '../components/ui/CodeBlock';
import { getMergedExercises, getMergedLessons } from '../lib/contentStore';
import { ConceptTable } from '../components/ui/ConceptTable';
import { useProgressStore } from '../store/progressStore';
import { useSettingsStore } from '../store/settingsStore';
import { exercises as staticExercises } from '../data/exercises';
import type { Exercise, LessonType } from '../data/types';
import { ConceptAccordion } from '../components/exercices/ConceptAccordion';
import { ResumeStrip }      from '../components/exercices/ResumeStrip';
import { ExerciseModal }    from '../components/exercices/ExerciseModal';
import { ExerciseRow }      from '../components/exercices/ExerciseRow';

type Tab = 'qcm' | 'completer' | 'problemes' | 'bugs';

/** Tab a given exercise belongs to. */
function tabFor(ex: Exercise): Tab | null {
  switch (ex.type) {
    case 'mcq':         return 'qcm';
    case 'fill-blanks': return 'completer';
    case 'problem':     return 'problemes';
    case 'bug-fix':     return 'bugs';
    default:            return null;
  }
}

/**
 * Groups a list of exercises by concept, preserving the order in which
 * concepts appear in the lessons array (so accordions follow the
 * pedagogical sequence).  Concepts not in `lessons` are pushed to the end.
 *
 * Within each group, exercises are sorted by difficulty (facile → moyen →
 * difficile) — this gives the student a natural easy-to-hard progression.
 */
const DIFFICULTY_ORDER: Record<string, number> = { facile: 0, moyen: 1, difficile: 2 };

/** Per-group metadata for the accordion header: difficulty breakdown +
 *  cumulative estimated time. */
function groupMeta(items: Exercise[]): {
  mix: { facile: number; moyen: number; difficile: number };
  totalMinutes: number;
} {
  const mix = { facile: 0, moyen: 0, difficile: 0 };
  let totalMinutes = 0;
  for (const ex of items) {
    if (ex.difficulty === 'facile')    mix.facile++;
    if (ex.difficulty === 'moyen')     mix.moyen++;
    if (ex.difficulty === 'difficile') mix.difficile++;
    totalMinutes += ex.estimatedMinutes || 0;
  }
  return { mix, totalMinutes };
}

function groupByConcept(
  exercises: Exercise[],
  lessons: LessonType[],
): { conceptId: string; conceptTitle: string; items: Exercise[] }[] {
  const order = new Map<string, number>();
  lessons.forEach((l, i) => order.set(l.id, i));

  const buckets = new Map<string, Exercise[]>();
  for (const ex of exercises) {
    const key = ex.concept || 'general';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(ex);
  }

  return [...buckets.entries()]
    .map(([conceptId, items]) => ({
      conceptId,
      // Easy → Medium → Hard within each concept
      items: [...items].sort(
        (a, b) => (DIFFICULTY_ORDER[a.difficulty] ?? 9) - (DIFFICULTY_ORDER[b.difficulty] ?? 9),
      ),
    }))
    .sort((a, b) => {
      const ai = order.get(a.conceptId) ?? 1e6;
      const bi = order.get(b.conceptId) ?? 1e6;
      return ai - bi;
    })
    .map(({ conceptId, items }) => ({
      conceptId,
      conceptTitle: '', // resolved by caller via getLessonTitle
      items,
    }));
}

/**
 * Pseudocode equality, tolerant to whitespace + case in keywords.
 * The student is allowed to indent freely, change spacing, or use any
 * casing of keywords (Si/SI/si).  Identifier names + literals are compared
 * case-sensitively because pseudocode is otherwise.
 */
function normalizeForCompare(src: string): string {
  return src
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(line => line.replace(/\s+/g, ' ').trim())     // collapse runs of whitespace
    .filter(line => line.length > 0)                    // drop empty lines
    .join('\n')
    .replace(/\b(algorithme|var|debut|fin|si|alors|sinon|finsi|tantque|faire|fintantque|pour|de|a|finpour|repeter|jusqua|lire|ecrire|et|ou|non|mod|div|entier|reel|chaine|booleen|caractere|vrai|faux)\b/gi,
             m => m.toLowerCase());
}
function pseudoCodeEqual(a: string, b: string): boolean {
  return normalizeForCompare(a) === normalizeForCompare(b);
}

const todayKey = () => new Date().toISOString().split('T')[0];

export default function Exercices() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Start with static exercises immediately; async-load admin-added ones
  const [exercises, setExercises] = useState<Exercise[]>(staticExercises);
  const [lessons]   = useState<LessonType[]>(() => getMergedLessons());

  useEffect(() => {
    getMergedExercises().then(setExercises).catch(() => {/* keep static */});
  }, []);
  const [tab, setTab] = useState<Tab>('qcm');
  const [modalExercise, setModalExercise] = useState<Exercise | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [conceptOpen, setConceptOpen] = useState(false);
  const [showSolutions, setShowSolutions] = useState<Record<string, boolean>>({});
  const [showStarters,  setShowStarters]  = useState<Record<string, boolean>>({});

  const {
    completedExercises, markExerciseComplete, isExerciseComplete,
    isLessonComplete, recordActivity, awardBadge, hasBadge,
    mistakes, scores,
  } = useProgressStore();
  const isDark = useSettingsStore((s) => s.theme) === 'dark';
  const setCode = useSettingsStore((s) => s.setCode);


  const qcmExercises  = exercises.filter((e) => e.type === 'mcq');
  const fillExercises = exercises.filter((e) => e.type === 'fill-blanks');
  const problemExercises = exercises.filter((e) => e.type === 'problem');
  const bugFixExercises  = exercises.filter((e) => e.type === 'bug-fix');

  const validIds = new Set(exercises.map(e => e.id));
  const totalDone  = completedExercises.filter(id => validIds.has(id)).length;
  const totalCount = exercises.length;

  /* ── Helpers used by both the ResumeStrip math AND the render below.
       MUST stay above the useMemo calls that reference them, otherwise
       the consts would be in the Temporal Dead Zone on first render. */
  const getConceptLesson = (conceptId: string): LessonType | undefined =>
    lessons.find(l => l.id === conceptId);

  /**
   * Returns the human-readable lesson title.
   * For static lessons titleKey is an i18n key → t() translates it.
   * For admin-added lessons titleKey is already a plain string → t() returns it as-is.
   * Falls back to the raw conceptId if no lesson is found.
   */
  const getLessonTitle = (conceptId: string): string => {
    const l = getConceptLesson(conceptId);
    if (!l) return conceptId;
    const translated = t(l.titleKey);
    // If t() couldn't find the key it echoes it back; that's fine for admin lessons.
    return translated;
  };

  /**
   * Lock-by-lesson was producing a poor UX: every fresh student couldn't open
   * any exercise until they manually marked the matching course complete.
   * Exercises are now always accessible — students are free to attempt them
   * before, after, or alongside the lesson.  (We keep the function signature
   * so the rest of the codebase doesn't need to change.)
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const isLocked = (_conceptId: string): boolean => false;
  // Silence the unused-import warning for isLessonComplete; we still use it
  // elsewhere (e.g. progress badges).
  void isLessonComplete;

  /* ── Accordion state — keyed by `${tab}::${conceptId}` so collapsed/expanded
       state survives tab switches.  We auto-open the FIRST concept of every
       tab on mount so the page never looks "empty" — the user can collapse
       things from there if they prefer. */
  // All accordions start CLOSED — students choose what to look at.
  const [openConcepts, setOpenConcepts] = useState<Set<string>>(new Set());
  const accordionKey = (tab: Tab, conceptId: string) => `${tab}::${conceptId}`;
  const isConceptOpen = (tab: Tab, conceptId: string) =>
    openConcepts.has(accordionKey(tab, conceptId));
  const toggleConcept = (tab: Tab, conceptId: string) => {
    setOpenConcepts(prev => {
      const next = new Set(prev);
      const k = accordionKey(tab, conceptId);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
  };

  /* ── ResumeStrip data ───────────────────────────────────────────────────────
     • Reprendre   → an exercise that has been touched (mistake or partial score)
                     but not marked complete and not locked.
     • Recommandé  → first non-completed, non-locked exercise in pedagogical
                     order, falling back to any difficulty.  Excludes the one
                     already shown in Reprendre. */
  const resumeExercise = useMemo<Exercise | null>(() => {
    if (!exercises.length) return null;
    return exercises.find(ex =>
      !isExerciseComplete(ex.id) &&
      !isLocked(ex.concept) &&
      ((mistakes[ex.id] ?? 0) > 0 || (scores[ex.id] ?? 0) > 0)
    ) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises, completedExercises, mistakes, scores]);

  const recommendedExercise = useMemo<Exercise | null>(() => {
    if (!exercises.length) return null;
    // Sort by lesson order then by difficulty
    const conceptOrder = new Map<string, number>();
    lessons.forEach((l, i) => conceptOrder.set(l.id, i));
    const diffOrder: Record<string, number> = { facile: 0, moyen: 1, difficile: 2 };
    const sorted = [...exercises].sort((a, b) => {
      const ca = conceptOrder.get(a.concept) ?? 1e6;
      const cb = conceptOrder.get(b.concept) ?? 1e6;
      if (ca !== cb) return ca - cb;
      return (diffOrder[a.difficulty] ?? 9) - (diffOrder[b.difficulty] ?? 9);
    });
    return sorted.find(ex =>
      !isExerciseComplete(ex.id) &&
      ex.id !== resumeExercise?.id &&
      !isLocked(ex.concept)
    ) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises, completedExercises, resumeExercise, lessons]);

  /* Navigation order within the modal: all exercises of the same type as the
     one currently open, sorted by (concept pedagogical order, then difficulty
     easy → hard).  Drives the Précédent / Suivant footer. */
  const currentTabList = useMemo(() => {
    if (!modalExercise) return [] as Exercise[];
    const conceptOrder = new Map<string, number>();
    lessons.forEach((l, i) => conceptOrder.set(l.id, i));
    const list = exercises.filter(e => e.type === modalExercise.type);
    return [...list].sort((a, b) => {
      const ca = conceptOrder.get(a.concept) ?? 1e6;
      const cb = conceptOrder.get(b.concept) ?? 1e6;
      if (ca !== cb) return ca - cb;
      return (DIFFICULTY_ORDER[a.difficulty] ?? 9) - (DIFFICULTY_ORDER[b.difficulty] ?? 9);
    });
  }, [modalExercise, exercises, lessons]);
  const currentIdx = modalExercise
    ? currentTabList.findIndex(e => e.id === modalExercise.id)
    : -1;
  const prevModalEx = currentIdx > 0 ? currentTabList[currentIdx - 1] : null;
  const nextModalEx = currentIdx >= 0 && currentIdx < currentTabList.length - 1
    ? currentTabList[currentIdx + 1]
    : null;


  /** Generic "open this exercise in the fullscreen modal" — used by every tab.
      QCM-specific state (answer / result / concept-panel) is reset here so the
      modal always opens in a clean state. */
  const openExercise = (ex: Exercise) => {
    setModalExercise(ex);
    setSelectedAnswer(null);
    setShowResult(false);
    setConceptOpen(false);
  };
  const closeModal = () => {
    setModalExercise(null);
    setSelectedAnswer(null);
    setShowResult(false);
  };
  /** Click on a Resume / Recommandé card → switch tab + open the matching concept. */
  const jumpToExercise = (ex: Exercise) => {
    const targetTab = tabFor(ex);
    if (!targetTab) return;
    setTab(targetTab);
    setOpenConcepts(prev => {
      const next = new Set(prev);
      next.add(accordionKey(targetTab, ex.concept || 'general'));
      return next;
    });
    // Open the exercise in the modal regardless of type
    setTimeout(() => openExercise(ex), 50);
  };

  /* Auto-open an exercise modal when ?open=ID is in the URL.  Used by the
     Visualiseur's "Retour à l'exercice" banner to return students to the
     exact exercise they were working on.  Runs every time exercises change
     (handles the async-loaded admin-added ones too), but only triggers once
     for a given id thanks to the param being cleared after use. */
  useEffect(() => {
    const id = searchParams.get('open');
    if (!id) return;
    const ex = exercises.find((e) => e.id === id);
    if (!ex) return;
    // Switch tab + open the exercise.
    const targetTab = tabFor(ex);
    if (targetTab) setTab(targetTab);
    openExercise(ex);
    // Drop the param so refreshes don't keep reopening the modal.
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('open');
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises, searchParams]);

  const getDifficultyBg = (d: string) =>
    d === 'facile'
      ? isDark ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-green-50 text-green-700'
      : d === 'moyen'
      ? isDark ? 'bg-[#FBBF24]/10 text-[#FBBF24]' : 'bg-yellow-50 text-yellow-700'
      : isDark ? 'bg-[#F87171]/10 text-[#F87171]' : 'bg-red-50 text-red-700';

  // Award all-exercises badge if every exercise is now complete
  const checkAllExercisesBadge = (justCompletedId: string) => {
    const allIds = exercises.map(e => e.id);
    const doneAfter = new Set([...completedExercises, justCompletedId]);
    if (allIds.every(id => doneAfter.has(id))) awardBadge('all-exercises');
  };

  const handleQcmSubmit = () => {
    if (selectedAnswer === null || !modalExercise) return;
    const correct = selectedAnswer === modalExercise.correctAnswer;
    markExerciseComplete(modalExercise.id, correct ? 100 : 40);
    recordActivity(todayKey());
    // first-qcm badge on first QCM attempt
    if (!hasBadge('first-qcm')) awardBadge('first-qcm');
    checkAllExercisesBadge(modalExercise.id);
    setShowResult(true);
  };

  const handleSolveInVisualiser = (ex: Exercise) => {
    if (ex.starterCode) setCode(ex.starterCode);
    markExerciseComplete(ex.id, 50);
    recordActivity(todayKey());
    checkAllExercisesBadge(ex.id);
    // Remember which exercise the student came from so the Visualiseur can
    // surface a "Retour à l'exercice" link, and so coming back to /exercices
    // reopens this exact exercise in the modal.
    try { sessionStorage.setItem('vis-from-exercise', ex.id); } catch { /* sessionStorage may be unavailable */ }
    navigate('/visualiseur');
  };

  const markBugFixDone = (ex: Exercise, score: number) => {
    markExerciseComplete(ex.id, score);
    recordActivity(todayKey());
    checkAllExercisesBadge(ex.id);
  };

  const toggleSolution = (id: string) =>
    setShowSolutions(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleStarter = (id: string) =>
    setShowStarters(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className={`min-h-screen p-4 md:p-6 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Exercices
            </h1>
            <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {totalDone} / {totalCount} complétés
            </p>
          </div>

          {/* Progress ring */}
          <div className="w-16 h-16 relative">
            <svg className="w-full h-full -rotate-90">
              <circle cx="32" cy="32" r="28"
                stroke={isDark ? '#1A1D2E' : '#e5e7eb'} strokeWidth="4" fill="none" />
              <circle cx="32" cy="32" r="28"
                stroke="#6366F1" strokeWidth="4" fill="none"
                strokeDasharray={`${totalCount ? (totalDone / totalCount) * 176 : 0} 176`}
                strokeLinecap="round" />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {totalDone}/{totalCount}
            </span>
          </div>
        </div>

        {/* "Reprendre" / "Recommandé" hero strip — personalised, hides itself
            when there's nothing actionable. */}
        <ResumeStrip
          resume={resumeExercise}
          recommended={recommendedExercise}
          totalCompleted={totalDone}
          totalCount={totalCount}
          isDark={isDark}
          onJump={jumpToExercise}
        />

        {/* Tabs — horizontally scrollable strip on narrow screens.
            The outer wrapper hides the scrollbar and constrains width to the
            viewport; the inner flex row can grow as wide as it likes. */}
        <div className="mb-6 -mx-1 overflow-x-auto scrollbar-none">
          <div className={`flex gap-1 p-1 rounded-xl w-max mx-1 ${isDark ? 'bg-[#131620]' : 'bg-gray-100'}`}>
          {([
            { key: 'qcm',       icon: ClipboardCheck, label: 'QCM',         count: qcmExercises.length },
            { key: 'completer', icon: Edit3,           label: 'Compléter',   count: fillExercises.length },
            { key: 'problemes', icon: Code2,           label: 'Problèmes',   count: problemExercises.length },
            { key: 'bugs',      icon: Bug,             label: 'Trouve le bug', count: bugFixExercises.length },
          ] as const).map(({ key, icon: Icon, label, count }) => (
            <button
              key={key}
              onClick={() => { setTab(key); setModalExercise(null); }}
              className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                tab === key
                  ? 'bg-[#6366F1] text-white shadow'
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              <span className={`px-1.5 py-0.5 text-xs rounded-full ${tab === key ? 'bg-white/20' : isDark ? 'bg-[#1A1D2E]' : 'bg-gray-200'}`}>
                {count}
              </span>
            </button>
          ))}
          </div>
        </div>

        {/* ── QCM TAB ─────────────────────────────────────────────────────────── */}
        {tab === 'qcm' && (
          <div className="space-y-2">
            {qcmExercises.length === 0 && (
              <div className={`h-32 rounded-xl border-2 border-dashed flex items-center justify-center text-sm ${isDark ? 'border-gray-700 text-gray-500' : 'border-gray-200 text-gray-400'}`}>
                Aucun QCM pour l'instant
              </div>
            )}
            {groupByConcept(qcmExercises, lessons).map(({ conceptId, items }) => {
              const completed = items.filter(e => isExerciseComplete(e.id)).length;
              const mastered  = items.filter(e => (scores[e.id] ?? 0) >= 80).length;
              const meta = groupMeta(items);
              return (
                <ConceptAccordion
                  key={conceptId}
                  conceptId={conceptId}
                  conceptTitle={getLessonTitle(conceptId)}
                  total={items.length}
                  completed={completed}
                  masteredCount={mastered}
                  difficultyMix={meta.mix}
                  totalMinutes={meta.totalMinutes}
                  isOpen={isConceptOpen('qcm', conceptId)}
                  onToggle={() => toggleConcept('qcm', conceptId)}
                  isDark={isDark}
                >
                  <div className="space-y-2">
                    {items.map((ex, idx) => (
                      <ExerciseRow
                        key={ex.id}
                        ex={ex}
                        index={idx + 1}
                        isDark={isDark}
                        isComplete={isExerciseComplete(ex.id)}
                        isLocked={isLocked(ex.concept)}
                        isActive={modalExercise?.id === ex.id}
                        bestScore={scores[ex.id]}
                        onClick={() => openExercise(ex)}
                      />
                    ))}
                  </div>
                </ConceptAccordion>
              );
            })}
          </div>
        )}

        {/* ── COMPLÉTER TAB ────────────────────────────────────────────────────── */}
        {tab === 'completer' && (
          <div className="space-y-2">
            {fillExercises.length === 0 && (
              <div className={`h-48 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 ${isDark ? 'border-gray-700 text-gray-500' : 'border-gray-200 text-gray-400'}`}>
                <Edit3 className="w-8 h-8" />
                <p className="text-sm">Aucun exercice de complétion pour l'instant</p>
              </div>
            )}
            {groupByConcept(fillExercises, lessons).map(({ conceptId, items }) => {
              const completed = items.filter(e => isExerciseComplete(e.id)).length;
              const mastered  = items.filter(e => (scores[e.id] ?? 0) >= 80).length;
              const meta = groupMeta(items);
              return (
                <ConceptAccordion
                  key={conceptId}
                  conceptId={conceptId}
                  conceptTitle={getLessonTitle(conceptId)}
                  total={items.length}
                  completed={completed}
                  masteredCount={mastered}
                  difficultyMix={meta.mix}
                  totalMinutes={meta.totalMinutes}
                  isOpen={isConceptOpen('completer', conceptId)}
                  onToggle={() => toggleConcept('completer', conceptId)}
                  isDark={isDark}
                >
                  <div className="space-y-2">
                    {items.map((ex, idx) => (
                      <ExerciseRow
                        key={ex.id}
                        ex={ex}
                        index={idx + 1}
                        isDark={isDark}
                        isComplete={isExerciseComplete(ex.id)}
                        isLocked={isLocked(ex.concept)}
                        isActive={modalExercise?.id === ex.id}
                        bestScore={scores[ex.id]}
                        onClick={() => openExercise(ex)}
                      />
                    ))}
                  </div>
                </ConceptAccordion>
              );
            })}
          </div>
        )}

        {/* ── PROBLÈMES TAB ────────────────────────────────────────────────────── */}
        {tab === 'problemes' && (
          <div className="space-y-2">
            {problemExercises.length === 0 && (
              <div className={`h-48 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 ${isDark ? 'border-gray-700 text-gray-500' : 'border-gray-200 text-gray-400'}`}>
                <Code2 className="w-8 h-8" />
                <p className="text-sm">Aucun problème pour l'instant</p>
              </div>
            )}
            {groupByConcept(problemExercises, lessons).map(({ conceptId, items }) => {
              const completedInGroup = items.filter(e => isExerciseComplete(e.id)).length;
              const mastered = items.filter(e => (scores[e.id] ?? 0) >= 80).length;
              const meta = groupMeta(items);
              return (
                <ConceptAccordion
                  key={conceptId}
                  conceptId={conceptId}
                  conceptTitle={getLessonTitle(conceptId)}
                  total={items.length}
                  completed={completedInGroup}
                  masteredCount={mastered}
                  difficultyMix={meta.mix}
                  totalMinutes={meta.totalMinutes}
                  isOpen={isConceptOpen('problemes', conceptId)}
                  onToggle={() => toggleConcept('problemes', conceptId)}
                  isDark={isDark}
                >
                  <div className="space-y-2">
                    {items.map((ex, idx) => (
                      <ExerciseRow
                        key={ex.id}
                        ex={ex}
                        index={idx + 1}
                        isDark={isDark}
                        isComplete={isExerciseComplete(ex.id)}
                        isLocked={isLocked(ex.concept)}
                        isActive={modalExercise?.id === ex.id}
                        bestScore={scores[ex.id]}
                        onClick={() => openExercise(ex)}
                      />
                    ))}
                  </div>
                </ConceptAccordion>
              );
            })}
          </div>
        )}

        {/* ── TROUVE LE BUG TAB ────────────────────────────────────────────────── */}
        {tab === 'bugs' && (
          <div className="space-y-2">
            {bugFixExercises.length === 0 && (
              <div className={`h-48 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 ${isDark ? 'border-gray-700 text-gray-500' : 'border-gray-200 text-gray-400'}`}>
                <Bug className="w-8 h-8" />
                <p className="text-sm">Aucun exercice « Trouve le bug » pour l'instant</p>
              </div>
            )}
            {groupByConcept(bugFixExercises, lessons).map(({ conceptId, items }) => {
              const completedInGroup = items.filter(e => isExerciseComplete(e.id)).length;
              const mastered = items.filter(e => (scores[e.id] ?? 0) >= 80).length;
              const meta = groupMeta(items);
              return (
                <ConceptAccordion
                  key={conceptId}
                  conceptId={conceptId}
                  conceptTitle={getLessonTitle(conceptId)}
                  total={items.length}
                  completed={completedInGroup}
                  masteredCount={mastered}
                  difficultyMix={meta.mix}
                  totalMinutes={meta.totalMinutes}
                  isOpen={isConceptOpen('bugs', conceptId)}
                  onToggle={() => toggleConcept('bugs', conceptId)}
                  isDark={isDark}
                >
                  <div className="space-y-2">
                    {items.map((ex, idx) => (
                      <ExerciseRow
                        key={ex.id}
                        ex={ex}
                        index={idx + 1}
                        isDark={isDark}
                        isComplete={isExerciseComplete(ex.id)}
                        isLocked={isLocked(ex.concept)}
                        isActive={modalExercise?.id === ex.id}
                        bestScore={scores[ex.id]}
                        onClick={() => openExercise(ex)}
                      />
                    ))}
                  </div>
                </ConceptAccordion>
              );
            })}
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* SHARED EXERCISE MODAL — opens for any exercise type                  */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      <ExerciseModal
        open={modalExercise !== null}
        onClose={closeModal}
        isDark={isDark}
        title={modalExercise?.title ?? ''}
        position={modalExercise && currentIdx >= 0
          ? { current: currentIdx + 1, total: currentTabList.length }
          : undefined}
        onPrev={prevModalEx ? () => openExercise(prevModalEx) : undefined}
        onNext={nextModalEx ? () => openExercise(nextModalEx) : undefined}
        meta={modalExercise && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getDifficultyBg(modalExercise.difficulty)}`}>
              {modalExercise.difficulty}
            </span>
            {modalExercise.tags.map((t) => (
              <span key={t} className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-[#1A1D2E] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>
                {t}
              </span>
            ))}
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              <Clock className="w-3 h-3 inline mr-0.5" />{modalExercise.estimatedMinutes} min
            </span>
            {isExerciseComplete(modalExercise.id) && (
              <span className="flex items-center gap-1 px-2 py-0.5 text-xs bg-[#34D399]/15 text-[#34D399] rounded-full">
                <Check className="w-3 h-3" /> Fait
              </span>
            )}
          </div>
        )}
      >
        {/* ── QCM body ── */}
        {modalExercise?.type === 'mcq' && (
          <div className="space-y-4">
            <p className={`text-sm sm:text-base ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
              {modalExercise.question}
            </p>

            {modalExercise.options && (
              <div className="space-y-2">
                {modalExercise.options.map((opt, i) => (
                  <button
                    key={i}
                    disabled={showResult}
                    onClick={() => !showResult && setSelectedAnswer(i)}
                    className={`w-full p-3 rounded-lg text-left border transition-all ${
                      showResult
                        ? i === modalExercise.correctAnswer
                          ? 'border-[#34D399] bg-[#34D399]/10'
                          : i === selectedAnswer
                          ? 'border-[#F87171] bg-[#F87171]/10'
                          : isDark ? 'border-gray-700 opacity-40' : 'border-gray-200 opacity-40'
                        : i === selectedAnswer
                        ? 'border-[#6366F1] bg-[#6366F1]/10'
                        : isDark
                        ? 'border-gray-700 bg-[#1A1D2E] hover:border-gray-600'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-medium shrink-0 ${
                        showResult && i === modalExercise.correctAnswer ? 'border-[#34D399] text-[#34D399]' :
                        showResult && i === selectedAnswer ? 'border-[#F87171] text-[#F87171]' :
                        i === selectedAnswer ? 'border-[#6366F1] text-[#6366F1]' :
                        isDark ? 'border-gray-600 text-gray-400' : 'border-gray-300 text-gray-500'
                      }`}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className={`flex-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{opt}</span>
                      {showResult && i === modalExercise.correctAnswer && <Check className="w-4 h-4 text-[#34D399] shrink-0" />}
                      {showResult && i === selectedAnswer && i !== modalExercise.correctAnswer && <X className="w-4 h-4 text-[#F87171] shrink-0" />}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {showResult && modalExercise.explanation && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-lg ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'}`}
              >
                <div className="flex gap-2">
                  <Lightbulb className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                  <div>
                    <p className={`text-sm font-medium mb-1 ${selectedAnswer === modalExercise.correctAnswer ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                      {selectedAnswer === modalExercise.correctAnswer ? 'Bonne réponse !' : 'Mauvaise réponse'}
                    </p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {modalExercise.explanation}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {!showResult ? (
                <Button onClick={handleQcmSubmit} disabled={selectedAnswer === null}>
                  Valider
                </Button>
              ) : (
                <Button onClick={() => {
                  // Find next QCM in the same sorted list and open it
                  const sorted = qcmExercises.slice().sort(
                    (a, b) => (DIFFICULTY_ORDER[a.difficulty] ?? 9) - (DIFFICULTY_ORDER[b.difficulty] ?? 9),
                  );
                  const idx = sorted.findIndex((e) => e.id === modalExercise.id);
                  const next = sorted[idx + 1];
                  if (next) openExercise(next); else closeModal();
                }}>
                  {qcmExercises.findIndex((e) => e.id === modalExercise.id) < qcmExercises.length - 1
                    ? 'Suivant' : 'Terminé'}
                </Button>
              )}
              <Button variant="ghost" onClick={() => { setSelectedAnswer(null); setShowResult(false); }}>
                <RotateCcw className="w-4 h-4" /> Réinitialiser
              </Button>
            </div>

            <ConceptPanel
              lesson={getConceptLesson(modalExercise.concept)}
              open={conceptOpen}
              onToggle={() => setConceptOpen(v => !v)}
              isDark={isDark}
            />
          </div>
        )}

        {/* ── Fill-blanks body ── */}
        {modalExercise?.type === 'fill-blanks' && (
          <FillBlankCard
            ex={modalExercise}
            isDark={isDark}
            locked={isLocked(modalExercise.concept)}
            lessonName={getLessonTitle(modalExercise.concept)}
            isComplete={isExerciseComplete(modalExercise.id)}
            lesson={getConceptLesson(modalExercise.concept)}
            onComplete={() => {
              markExerciseComplete(modalExercise.id, 100);
              recordActivity(todayKey());
              if (!hasBadge('first-fill')) awardBadge('first-fill');
              checkAllExercisesBadge(modalExercise.id);
            }}
            difficultyBg={getDifficultyBg(modalExercise.difficulty)}
          />
        )}

        {/* ── Problem body ── */}
        {modalExercise?.type === 'problem' && (() => {
          const ex = modalExercise;
          const done   = isExerciseComplete(ex.id);
          const locked = isLocked(ex.concept);
          const lesson = getConceptLesson(ex.concept);
          const solutionVisible = showSolutions[ex.id] ?? false;
          return (
            <div className="space-y-4">
              <p className={`text-sm sm:text-base ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                {ex.question}
              </p>

              {ex.objective && (
                <div className={`flex gap-2 p-3 rounded-lg ${isDark ? 'bg-[#6366F1]/10 border border-[#6366F1]/20' : 'bg-indigo-50 border border-indigo-100'}`}>
                  <Target className="w-4 h-4 text-[#818CF8] shrink-0 mt-0.5" />
                  <p className={`text-xs ${isDark ? 'text-[#818CF8]' : 'text-indigo-700'}`}>{ex.objective}</p>
                </div>
              )}

              {ex.constraints && ex.constraints.length > 0 && (
                <ul className="space-y-1">
                  {ex.constraints.map((c, i) => (
                    <li key={i} className={`flex items-start gap-2 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      <span className="text-[#6366F1] font-bold mt-0.5">•</span>
                      {c}
                    </li>
                  ))}
                </ul>
              )}

              {lesson && <ConceptPanel lesson={lesson} open={false} isDark={isDark} compact />}

              {ex.starterCode && (
                <div>
                  <button
                    onClick={() => toggleStarter(ex.id)}
                    className={`flex items-center gap-2 text-xs font-medium ${isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    {showStarters[ex.id]
                      ? <><ChevronDown className="w-3.5 h-3.5" /> Cacher le code de départ</>
                      : <><ChevronRight className="w-3.5 h-3.5" /> Voir le code de départ</>}
                  </button>
                  {showStarters[ex.id] && (
                    <div className="mt-2"><CodeBlock code={ex.starterCode} /></div>
                  )}
                </div>
              )}

              {done && ex.solution && (
                <div>
                  <button
                    onClick={() => toggleSolution(ex.id)}
                    className={`flex items-center gap-2 text-xs font-medium ${isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'}`}
                  >
                    {solutionVisible
                      ? <><EyeOff className="w-3.5 h-3.5" /> Cacher la solution</>
                      : <><Eye className="w-3.5 h-3.5" /> Voir la solution</>}
                  </button>
                  {solutionVisible && (
                    <div className="mt-2"><CodeBlock code={ex.solution} /></div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2">
                {locked ? (
                  <div className={`flex items-center gap-2 p-3 rounded-lg ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'}`}>
                    <Lock className={`w-4 h-4 shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Terminez d'abord la leçon :{' '}
                      <Link to="/cours" className="underline text-[#818CF8]">
                        {getLessonTitle(ex.concept)}
                      </Link>
                    </p>
                  </div>
                ) : (
                  <Button className="w-full" onClick={() => handleSolveInVisualiser(ex)}>
                    <Play className="w-4 h-4" />
                    Résoudre dans le Visualiseur
                  </Button>
                  /* "Marquer comme terminé" is handled by the shared shortcut
                     at the bottom of the modal — same button, same styling
                     for every exercise type. */
                )}
              </div>
            </div>
          );
        })()}

        {/* ── Bug-fix body ── */}
        {modalExercise?.type === 'bug-fix' && (
          <BugFixCard
            ex={modalExercise}
            idx={0}
            isDark={isDark}
            locked={isLocked(modalExercise.concept)}
            lessonName={getLessonTitle(modalExercise.concept)}
            isComplete={isExerciseComplete(modalExercise.id)}
            onComplete={(score) => markBugFixDone(modalExercise, score)}
            difficultyBg={getDifficultyBg(modalExercise.difficulty)}
          />
        )}

        {/* ── "Marquer comme terminé" shortcut — for students who already master
            the exercise and want to skip the validation flow.  Awards full
            points (100 → max points for the difficulty).  Hidden when the
            exercise is already complete. */}
        {modalExercise && !isExerciseComplete(modalExercise.id) && (
          <div className={`mt-6 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                markExerciseComplete(modalExercise.id, 100);
                recordActivity(todayKey());
                checkAllExercisesBadge(modalExercise.id);
                closeModal();
              }}
            >
              <Check className="w-4 h-4" />
              Marquer comme terminé
            </Button>
          </div>
        )}
      </ExerciseModal>
    </div>
  );
}

/* ── Fill-blank card ──────────────────────────────────────────────────────── */
/* ── Bug-fix card ─────────────────────────────────────────────────────────── */
interface BugFixCardProps {
  ex: Exercise;
  idx: number;
  isDark: boolean;
  locked: boolean;
  lessonName: string;
  isComplete: boolean;
  onComplete: (score: number) => void;
  difficultyBg: string;
}

function BugFixCard({ ex, idx, isDark, locked, lessonName, isComplete, onComplete, difficultyBg }: BugFixCardProps) {
  const [code,        setCode]        = useState(ex.buggyCode ?? '');
  const [feedback,    setFeedback]    = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [hintShown,   setHintShown]   = useState(false);
  const [solutionShown, setSolutionShown] = useState(false);
  const [hintsUsed,   setHintsUsed]   = useState(0);

  const handleCheck = () => {
    if (!ex.solution) return;
    if (pseudoCodeEqual(code, ex.solution)) {
      setFeedback('correct');
      // 100 points, –20 if hint used, –30 if solution peeked first
      const score = Math.max(40, 100 - hintsUsed * 20 - (solutionShown ? 30 : 0));
      if (!isComplete) onComplete(score);
    } else {
      setFeedback('wrong');
    }
  };

  const handleReset = () => {
    setCode(ex.buggyCode ?? '');
    setFeedback('idle');
  };

  const showHint = () => {
    setHintShown(true);
    if (!hintShown) setHintsUsed(n => n + 1);
  };

  return (
    <Card className={`h-full flex flex-col ${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyBg}`}>
              {ex.difficulty}
            </span>
            {ex.tags.map((t) => (
              <span key={t} className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-[#1A1D2E] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>{t}</span>
            ))}
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              <Clock className="w-3 h-3 inline mr-0.5" />{ex.estimatedMinutes} min
            </span>
          </div>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {idx + 1}. {ex.title}
          </h3>
        </div>
        {isComplete && (
          <span className="flex items-center gap-1 px-2 py-1 text-xs bg-[#34D399]/15 text-[#34D399] rounded-full shrink-0">
            <Check className="w-3 h-3" /> Fait
          </span>
        )}
      </div>

      <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{ex.question}</p>

      {locked ? (
        <div className={`flex items-center gap-2 p-3 rounded-lg ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'}`}>
          <Lock className={`w-4 h-4 shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Terminez d'abord la leçon : <Link to="/cours" className="underline text-[#818CF8]">{lessonName}</Link>
          </p>
        </div>
      ) : (
        <>
          <textarea
            value={code}
            onChange={(e) => { setCode(e.target.value); if (feedback !== 'idle') setFeedback('idle'); }}
            spellCheck={false}
            rows={Math.min(14, (code.match(/\n/g)?.length ?? 6) + 2)}
            className={`w-full p-3 rounded-lg border font-mono text-xs leading-relaxed ${
              isDark
                ? 'bg-[#0d0f1a] border-gray-700 text-gray-200 focus:border-[#6366F1]'
                : 'bg-gray-50 border-gray-200 text-gray-800 focus:border-[#6366F1]'
            } focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20`}
          />

          {/* Feedback banner */}
          {feedback === 'correct' && (
            <div className={`mt-3 p-3 rounded-lg flex items-start gap-2 text-sm ${isDark ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-green-50 text-green-700'}`}>
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Correct !</strong>
                {ex.explanation && <p className="text-xs mt-1 opacity-90">{ex.explanation}</p>}
              </div>
            </div>
          )}
          {feedback === 'wrong' && (
            <div className={`mt-3 p-3 rounded-lg flex items-start gap-2 text-sm ${isDark ? 'bg-[#F87171]/10 text-[#F87171]' : 'bg-red-50 text-red-700'}`}>
              <X className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Pas tout à fait.</strong>
                <p className="text-xs mt-1 opacity-90">Compare ligne par ligne avec le code original — il y a au moins un caractère différent.</p>
              </div>
            </div>
          )}

          {/* Hint */}
          {ex.bugHint && (
            <div className="mt-3">
              {hintShown ? (
                <div className={`p-3 rounded-lg flex items-start gap-2 text-xs ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-800'}`}>
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{ex.bugHint}</span>
                </div>
              ) : (
                <button onClick={showHint}
                  className={`flex items-center gap-2 text-xs font-medium ${isDark ? 'text-amber-400 hover:text-amber-300' : 'text-amber-700 hover:text-amber-800'}`}>
                  <Lightbulb className="w-3.5 h-3.5" /> Afficher un indice
                </button>
              )}
            </div>
          )}

          {/* Solution reveal — available after success or as give-up */}
          {ex.solution && (isComplete || feedback === 'wrong') && (
            <div className="mt-3">
              <button onClick={() => setSolutionShown(s => !s)}
                className={`flex items-center gap-2 text-xs font-medium transition-colors ${
                  isDark ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'
                }`}>
                {solutionShown
                  ? <><EyeOff className="w-3.5 h-3.5" /> Cacher la solution</>
                  : <><Eye className="w-3.5 h-3.5" /> Voir la solution</>}
              </button>
              {solutionShown && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2 overflow-hidden">
                  <CodeBlock code={ex.solution!} />
                </motion.div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="mt-auto flex flex-col gap-2 pt-3">
            <Button className="w-full" onClick={handleCheck} disabled={feedback === 'correct'}>
              <Check className="w-4 h-4" />
              {feedback === 'correct' ? 'Validé' : 'Vérifier ma correction'}
            </Button>
            {feedback !== 'idle' && (
              <Button variant="ghost" className="w-full" onClick={handleReset}>
                <RotateCcw className="w-4 h-4" />
                Réinitialiser
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

interface FillBlankCardProps {
  ex: Exercise;
  isDark: boolean;
  locked: boolean;
  lessonName: string;
  isComplete: boolean;
  onComplete: () => void;
  lesson?: LessonType;
  difficultyBg: string;
}

function FillBlankCard({ ex, isDark, locked, lessonName, isComplete, onComplete, lesson, difficultyBg }: FillBlankCardProps) {
  const [answers,   setAnswers]   = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [conceptOpen, setConceptOpen] = useState(false);

  const blanks = ex.blanks ?? [];
  const allCorrect = blanks.every(b => (answers[b.id] ?? '').trim().toLowerCase() === b.answer.toLowerCase());

  const handleSubmit = () => {
    setSubmitted(true);
    if (allCorrect) onComplete();
  };

  const handleReset = () => { setAnswers({}); setSubmitted(false); };

  const parts = (ex.template ?? '').split(/\[(\d+)\]/g);

  return (
    <Card className={`h-full flex flex-col ${isDark ? 'bg-[#131620] border-gray-700' : 'bg-white'}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyBg}`}>
              {ex.difficulty}
            </span>
            {ex.tags.map((t) => (
              <span key={t} className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-[#1A1D2E] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>{t}</span>
            ))}
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              <Clock className="w-3 h-3 inline mr-0.5" />{ex.estimatedMinutes} min
            </span>
          </div>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{ex.title}</h3>
        </div>
        {isComplete && (
          <span className="flex items-center gap-1 px-2 py-1 text-xs bg-[#34D399]/15 text-[#34D399] rounded-full shrink-0">
            <Check className="w-3 h-3" /> Fait
          </span>
        )}
      </div>

      <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{ex.question}</p>

      {/* Template with inputs */}
      {locked ? (
        <div className={`flex items-center gap-2 p-3 rounded-lg ${isDark ? 'bg-[#1A1D2E]' : 'bg-gray-50'}`}>
          <Lock className={`w-4 h-4 shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Terminez d'abord la leçon :{' '}
            <Link to="/cours" className="underline text-[#818CF8]">{lessonName}</Link>
          </p>
        </div>
      ) : (
        <>
          <pre
            className={`p-3 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed mb-3 ${
              isDark ? 'bg-[#0c0e14] text-gray-300' : 'bg-gray-50 text-gray-800'
            }`}
          >
            {parts.map((part, i) => {
              if (i % 2 === 1) {
                const blankId = part;
                const blank = blanks.find(b => b.id === blankId);
                const userVal = answers[blankId] ?? '';
                const correct = userVal.trim().toLowerCase() === (blank?.answer ?? '').toLowerCase();
                if (submitted) {
                  return (
                    <span key={i} className={`px-1.5 py-0.5 rounded font-semibold ${
                      correct
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {userVal || '___'}{!correct && ` (→ ${blank?.answer})`}
                    </span>
                  );
                }
                return (
                  <input
                    key={i}
                    type="text"
                    value={userVal}
                    onChange={e => setAnswers(prev => ({ ...prev, [blankId]: e.target.value }))}
                    onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
                    className={`inline w-20 text-center font-mono text-sm rounded border outline-none px-1 py-0.5 ${
                      isDark
                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-300 focus:border-amber-400'
                        : 'bg-amber-50 border-amber-300 text-amber-700 focus:border-amber-500'
                    }`}
                    placeholder="..."
                  />
                );
              }
              return <span key={i}>{part}</span>;
            })}
          </pre>

          {submitted && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3 rounded-lg mb-3 ${
                allCorrect
                  ? isDark ? 'bg-green-500/10 border border-green-500/20' : 'bg-green-50 border border-green-200'
                  : isDark ? 'bg-red-500/10 border border-red-500/20' : 'bg-red-50 border border-red-200'
              }`}
            >
              <p className={`text-sm font-medium mb-1 ${allCorrect ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                {allCorrect ? '✅ Toutes les réponses sont correctes !' : '❌ Certaines réponses sont incorrectes.'}
              </p>
              {ex.explanation && (
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{ex.explanation}</p>
              )}
            </motion.div>
          )}

          <div className="flex gap-2">
            {!submitted ? (
              <Button onClick={handleSubmit} disabled={blanks.some(b => !(answers[b.id] ?? '').trim())}>
                <Check className="w-4 h-4" /> Valider
              </Button>
            ) : !allCorrect ? (
              <Button onClick={handleReset}>
                <RotateCcw className="w-4 h-4" /> Réessayer
              </Button>
            ) : null}
            {submitted && (
              <Button variant="ghost" onClick={handleReset}>
                <RotateCcw className="w-4 h-4" /> Recommencer
              </Button>
            )}
          </div>
        </>
      )}

      {lesson && (
        <div className="mt-3">
          <ConceptPanel
            lesson={lesson}
            open={conceptOpen}
            onToggle={() => setConceptOpen(v => !v)}
            isDark={isDark}
            compact
          />
        </div>
      )}
    </Card>
  );
}

/* ── Concept panel ────────────────────────────────────────────────────────── */
interface ConceptPanelProps {
  lesson?: LessonType;
  open?: boolean;
  onToggle?: () => void;
  isDark: boolean;
  compact?: boolean;
}

function ConceptPanel({ lesson, open: openProp, onToggle, isDark, compact = false }: ConceptPanelProps) {
  const { t } = useTranslation();
  const [localOpen, setLocalOpen] = useState(false);
  const isOpen = onToggle ? openProp : localOpen;
  const toggle = onToggle ?? (() => setLocalOpen(v => !v));

  if (!lesson) return null;

  // t() translates i18n keys for static lessons; for admin-added lessons whose
  // titleKey is already plain text, t() echoes it back unchanged.
  const displayTitle = t(lesson.titleKey);

  return (
    <div className={`rounded-lg border ${isDark ? 'border-gray-700' : 'border-gray-200'} ${compact ? 'mb-3' : ''}`}>
      <button
        onClick={toggle}
        className={`w-full flex items-center justify-between p-3 text-left ${isDark ? 'hover:bg-[#1A1D2E]' : 'hover:bg-gray-50'} rounded-lg transition-colors`}
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#818CF8] shrink-0" />
          <span className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Rappel du cours — {displayTitle}
          </span>
        </div>
        {isOpen
          ? <ChevronDown className="w-4 h-4 text-gray-400" />
          : <ChevronRight className="w-4 h-4 text-gray-400" />}
      </button>

      {isOpen && (
        <div className={`px-3 pb-3 space-y-3 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          {lesson.concepts.map((c, i) => (
            <div key={i} className="pt-3">
              <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{c.title}</p>
              {c.content && (
                <p className={`text-xs whitespace-pre-line leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{c.content}</p>
              )}
              {c.syntax && (
                <div className="mt-2">
                  <span className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Syntaxe</span>
                  <CodeBlock code={c.syntax} className="mt-1" />
                </div>
              )}
              {c.example && (
                <div className="mt-2">
                  <span className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Exemple</span>
                  <CodeBlock code={c.example} className="mt-1" />
                </div>
              )}
              {c.table && (
                <ConceptTable headers={c.table.headers} rows={c.table.rows} isDark={isDark} />
              )}
              {c.code && !c.syntax && !c.example && (
                <CodeBlock code={c.code} className="mt-2" />
              )}
              {c.note && (
                <p className={`mt-2 text-xs italic border-l-2 pl-2 leading-relaxed ${isDark ? 'border-gray-600 text-gray-500' : 'border-gray-300 text-gray-500'}`}>
                  {c.note}
                </p>
              )}
            </div>
          ))}
          {lesson.examples.length > 0 && (
            <div className="pt-1">
              <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Exemples</p>
              <div className="space-y-1">
                {lesson.examples.slice(0, 3).map((ex, i) => (
                  <CodeBlock key={i} code={ex} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
