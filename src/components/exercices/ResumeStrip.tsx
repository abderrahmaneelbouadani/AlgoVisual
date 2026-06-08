import { motion } from 'framer-motion';
import { Sparkles, Play, ArrowRight, Trophy, ClipboardCheck, Code2, Edit3, Bug } from 'lucide-react';
import type { Exercise } from '../../data/types';

interface ResumeStripProps {
  /**
   * "Reprendre" — an exercise that was attempted (mistakes recorded OR a
   * partial score) but never marked complete.  Null if there's nothing
   * pending.
   */
  resume: Exercise | null;
  /**
   * "Recommandé" — the next exercise the student should tackle.
   * Null only when everything in the catalogue is already done.
   */
  recommended: Exercise | null;
  /**
   * Total exercises completed across the whole catalogue.  Used to show a
   * "tout terminé" celebration when there's nothing left.
   */
  totalCompleted: number;
  totalCount: number;
  isDark: boolean;
  /** Called when the student clicks one of the cards.  Parent jumps to the right tab + opens the matching accordion. */
  onJump: (ex: Exercise) => void;
}

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  mcq:           ClipboardCheck,
  'fill-blanks': Edit3,
  problem:       Code2,
  'bug-fix':     Bug,
};

const TYPE_LABEL: Record<string, string> = {
  mcq:           'QCM',
  'fill-blanks': 'Compléter',
  problem:       'Problème',
  'bug-fix':     'Trouve le bug',
};

export function ResumeStrip({
  resume, recommended, totalCompleted, totalCount, isDark, onJump,
}: ResumeStripProps) {
  // All-done celebration
  if (!resume && !recommended && totalCompleted > 0 && totalCompleted === totalCount) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mb-4 rounded-xl border-2 p-4 flex items-center gap-3 ${
          isDark
            ? 'bg-gradient-to-r from-[#34D399]/10 to-[#6366F1]/10 border-[#34D399]/30'
            : 'bg-gradient-to-r from-emerald-50 to-indigo-50 border-emerald-200'
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-[#34D399]/20 flex items-center justify-center shrink-0">
          <Trophy className="w-5 h-5 text-[#34D399]" />
        </div>
        <div>
          <h3 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Bravo, vous avez terminé tous les exercices !
          </h3>
          <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Revenez quand de nouveaux exercices seront ajoutés par votre professeur.
          </p>
        </div>
      </motion.div>
    );
  }

  // Brand-new student or empty catalogue → don't show the strip
  if (!resume && !recommended) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-3"
    >
      {resume && (
        <ResumeCard
          variant="resume"
          exercise={resume}
          isDark={isDark}
          onClick={() => onJump(resume)}
        />
      )}
      {recommended && (
        <ResumeCard
          variant="recommended"
          exercise={recommended}
          isDark={isDark}
          // Span both columns when there's no Reprendre card to balance the row
          fullWidth={!resume}
          onClick={() => onJump(recommended)}
        />
      )}
    </motion.div>
  );
}

/* ── one card ─────────────────────────────────────────────────────────────── */
function ResumeCard({
  variant, exercise, isDark, fullWidth, onClick,
}: {
  variant: 'resume' | 'recommended';
  exercise: Exercise;
  isDark: boolean;
  fullWidth?: boolean;
  onClick: () => void;
}) {
  const isResume = variant === 'resume';
  const Icon = TYPE_ICON[exercise.type] ?? ClipboardCheck;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left rounded-xl border p-4 transition-all hover:shadow-lg hover:-translate-y-0.5 ${
        fullWidth ? 'md:col-span-2' : ''
      } ${
        isResume
          ? isDark
            ? 'bg-gradient-to-br from-[#F59E0B]/10 to-[#F87171]/5 border-[#F59E0B]/30 hover:border-[#F59E0B]/60'
            : 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200 hover:border-amber-400'
          : isDark
            ? 'bg-gradient-to-br from-[#6366F1]/10 to-[#34D399]/5 border-[#6366F1]/30 hover:border-[#6366F1]/60'
            : 'bg-gradient-to-br from-indigo-50 to-emerald-50 border-indigo-200 hover:border-indigo-400'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
          isResume
            ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
            : 'bg-[#6366F1]/20 text-[#818CF8]'
        }`}>
          {isResume ? <Play className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        </div>

        <div className="flex-1 min-w-0">
          <p className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${
            isResume ? 'text-[#F59E0B]' : 'text-[#818CF8]'
          }`}>
            {isResume ? '↺ Reprendre' : '✨ Recommandé pour vous'}
          </p>
          <h3 className={`font-semibold text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {exercise.title}
          </h3>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className={`flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded ${
              isDark ? 'bg-[#1A1D2E] text-gray-400' : 'bg-white/70 text-gray-600'
            }`}>
              <Icon className="w-3 h-3" />
              {TYPE_LABEL[exercise.type] ?? exercise.type}
            </span>
            <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
              exercise.difficulty === 'facile'
                ? isDark ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-green-50 text-green-700'
                : exercise.difficulty === 'moyen'
                ? isDark ? 'bg-[#FBBF24]/10 text-[#FBBF24]' : 'bg-yellow-50 text-yellow-700'
                : isDark ? 'bg-[#F87171]/10 text-[#F87171]' : 'bg-red-50 text-red-700'
            }`}>
              {exercise.difficulty}
            </span>
          </div>
        </div>

        <ArrowRight className={`w-5 h-5 shrink-0 mt-1 transition-transform group-hover:translate-x-1 ${
          isResume ? 'text-[#F59E0B]' : 'text-[#818CF8]'
        }`} />
      </div>
    </button>
  );
}
