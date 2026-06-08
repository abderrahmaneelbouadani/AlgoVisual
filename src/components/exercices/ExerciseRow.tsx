import { Check, Lock, ChevronRight, Clock } from 'lucide-react';
import type { Exercise } from '../../data/types';
import { maxPoints, scoreToPoints } from '../../utils/scoring';

interface ExerciseRowProps {
  ex:           Exercise;
  index:        number;       // 1-based position within the concept group
  isDark:       boolean;
  isComplete:   boolean;
  isLocked:     boolean;
  /** Set when this row corresponds to the open modal — gives a subtle hi-light. */
  isActive?:    boolean;
  /** Optional badge with the user's best score on this exercise. */
  bestScore?:   number;
  onClick:      () => void;
}

const DIFF_COLOR: Record<string, string> = {
  facile:    'text-[#34D399]',
  moyen:     'text-[#FBBF24]',
  difficile: 'text-[#F87171]',
};

/**
 * Compact list item used inside concept accordions.
 * Single-line on mobile, two-line on desktop.  Tapping anywhere on the row
 * fires `onClick` — which the parent uses to open the exercise modal.
 *
 * Locked state shows a padlock icon and disables the click.
 */
export function ExerciseRow({
  ex, index, isDark, isComplete, isLocked, isActive, bestScore, onClick,
}: ExerciseRowProps) {
  return (
    <button
      type="button"
      onClick={isLocked ? undefined : onClick}
      disabled={isLocked}
      aria-disabled={isLocked}
      className={`w-full text-left p-3 rounded-lg border transition-all ${
        isLocked
          ? isDark
            ? 'border-gray-800 bg-[#0d0f1a] cursor-not-allowed opacity-60'
            : 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-70'
          : isActive
            ? 'border-[#6366F1] bg-[#6366F1]/10'
            : isDark
              ? 'border-gray-700 bg-[#0d0f1a] hover:border-[#6366F1]/50 hover:bg-[#1A1D2E]'
              : 'border-gray-200 bg-gray-50 hover:border-[#6366F1] hover:bg-white'
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Index badge */}
        <div className={`shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-xs font-semibold ${
          isComplete
            ? 'bg-[#34D399]/15 text-[#34D399]'
            : isDark
              ? 'bg-[#1A1D2E] text-gray-500'
              : 'bg-white text-gray-500'
        }`}>
          {isComplete ? <Check className="w-3.5 h-3.5" /> : index}
        </div>

        {/* Title + meta */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {ex.title}
          </p>
          <div className="flex items-center gap-2 mt-0.5 text-xs flex-wrap">
            <span className={`font-medium ${DIFF_COLOR[ex.difficulty] ?? 'text-gray-500'}`}>
              {ex.difficulty}
            </span>
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>
              <Clock className="w-3 h-3 inline mr-0.5" />{ex.estimatedMinutes} min
            </span>
            {/* Difficulty-weighted points badge: shows what's earned vs what's
                possible (e.g. 8/10 pts on a facile, 40/50 on a difficile).
                Always shown so the student knows the max points up for grabs. */}
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
              bestScore === undefined
                ? isDark ? 'bg-[#1A1D2E] text-gray-500' : 'bg-gray-100 text-gray-500'
                : bestScore >= 80 ? 'bg-[#34D399]/15 text-[#34D399]'
                : bestScore >= 50 ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                                 : 'bg-[#F87171]/15 text-[#F87171]'
            }`}>
              {scoreToPoints(bestScore, ex.difficulty)}/{maxPoints(ex.difficulty)}&nbsp;pts
            </span>
          </div>
        </div>

        {/* Trailing icon */}
        {isLocked
          ? <Lock className={`w-4 h-4 shrink-0 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
          : <ChevronRight className={`w-4 h-4 shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />}
      </div>
    </button>
  );
}
