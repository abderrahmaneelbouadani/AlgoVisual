import { ChevronDown, BookOpen, Clock, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConceptAccordionProps {
  conceptId:     string;
  conceptTitle:  string;
  total:         number;
  completed:     number;
  isOpen:        boolean;
  onToggle:      () => void;
  isDark:        boolean;
  children:      React.ReactNode;
  /**
   * 'progress' (default) — student view: shows "completed/total" + progress bar
   * 'count'    —  admin view:  shows just "n exercice(s)" without a bar
   */
  mode?: 'progress' | 'count';
  /** Difficulty breakdown of the items inside. Only counts > 0 are rendered. */
  difficultyMix?: { facile: number; moyen: number; difficile: number };
  /** Sum of `estimatedMinutes` of the items inside. Rendered as "~Xmin". */
  totalMinutes?: number;
  /** How many items inside have a score ≥ 80.  Drives the 3rd mastery star.
   *  Only meaningful when mode === 'progress'. */
  masteredCount?: number;
}

/**
 * One collapsible section of the Exercices page.
 *   • Header   — title + progress bar + "n/total" + chevron
 *   • Body     — caller-supplied list of exercise cards (rendered only when open)
 *
 * Locked exercises are still placed inside their concept; this component is
 * presentational — it doesn't filter, it just lays out what the parent passes.
 */
export function ConceptAccordion({
  conceptId,
  conceptTitle,
  total,
  completed,
  isOpen,
  onToggle,
  isDark,
  children,
  mode = 'progress',
  difficultyMix,
  totalMinutes,
  masteredCount = 0,
}: ConceptAccordionProps) {
  const allDone = total > 0 && completed === total;
  const allMastered = total > 0 && masteredCount === total;
  const isCountMode = mode === 'count';

  // Mastery stars:  0 ★☆☆☆  → 1 ★ at least one done
  //                 2 ★★ all done (any score)
  //                 3 ★★★ all mastered (every score ≥ 80)
  const starsEarned = !isCountMode
    ? (allMastered ? 3 : allDone ? 2 : completed > 0 ? 1 : 0)
    : 0;

  // Show the difficulty/time meta row only when at least one signal is present.
  const hasMeta = !!difficultyMix && (
    difficultyMix.facile + difficultyMix.moyen + difficultyMix.difficile > 0
  ) || (totalMinutes !== undefined && totalMinutes > 0);

  return (
    <div
      className={`rounded-xl border overflow-hidden transition-colors ${
        isDark ? 'bg-[#131620] border-gray-700' : 'bg-white border-gray-200'
      }`}
    >
      {/* Header — clickable */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`concept-${conceptId}`}
        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
          isDark ? 'hover:bg-[#1A1D2E]' : 'hover:bg-gray-50'
        }`}
      >
        {/* Icon — green-tinted only in student "progress" mode + all done */}
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            !isCountMode && allDone
              ? 'bg-[#34D399]/15 text-[#34D399]'
              : isDark
                ? 'bg-[#6366F1]/15 text-[#818CF8]'
                : 'bg-indigo-50 text-indigo-600'
          }`}
        >
          <BookOpen className="w-4 h-4" />
        </div>

        {/* Title + progress / count */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className={`font-semibold text-sm sm:text-base truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {conceptTitle}
            </h3>
            <span className={`text-xs font-medium shrink-0 ${
              !isCountMode && allDone ? 'text-[#34D399]' : isDark ? 'text-gray-400' : 'text-gray-500'
            }`}>
              {isCountMode
                ? `${total} exercice${total > 1 ? 's' : ''}`
                : <>{completed}/{total} {allDone && '✓'}</>}
            </span>
          </div>

          {/* Mastery stars — only in 'progress' mode.
              ☆☆☆ = nothing done · ★☆☆ = some done · ★★☆ = all done ·
              ★★★ = all mastered (every score ≥ 80). */}
          {!isCountMode && (
            <div className="mt-2 flex items-center gap-0.5" aria-label={`${starsEarned} étoiles sur 3`}>
              {[1, 2, 3].map((i) => {
                const earned = i <= starsEarned;
                return (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 transition-colors ${
                      earned
                        ? allMastered
                          ? 'text-[#F59E0B] fill-[#F59E0B]'
                          : 'text-[#6366F1] fill-[#6366F1]'
                        : isDark ? 'text-gray-700' : 'text-gray-300'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* Difficulty mix + total time — appears below progress bar / count.
              Each non-zero difficulty gets a tiny colour-coded pill; time shows
              when total estimated minutes > 0. */}
          {hasMeta && (
            <div className={`mt-2 flex items-center flex-wrap gap-x-3 gap-y-1 text-[10px] sm:text-[11px] ${
              isDark ? 'text-gray-400' : 'text-gray-500'
            }`}>
              {difficultyMix?.facile ? (
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                  {difficultyMix.facile} facile
                </span>
              ) : null}
              {difficultyMix?.moyen ? (
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24]" />
                  {difficultyMix.moyen} moyen
                </span>
              ) : null}
              {difficultyMix?.difficile ? (
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F87171]" />
                  {difficultyMix.difficile} difficile
                </span>
              ) : null}
              {totalMinutes !== undefined && totalMinutes > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  ~{totalMinutes}&nbsp;min
                </span>
              )}
            </div>
          )}
        </div>

        {/* Chevron */}
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform ${
            isDark ? 'text-gray-500' : 'text-gray-400'
          } ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Body */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={`concept-${conceptId}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className={`px-3 pb-3 pt-1 border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
