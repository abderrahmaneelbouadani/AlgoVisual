import { useEffect } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface ExerciseModalProps {
  /** Anything truthy = open. We accept the exercise itself so we can re-mount the body when it changes. */
  open: boolean;
  onClose: () => void;
  isDark: boolean;
  /** Header label (usually the exercise title). */
  title: string;
  /** Optional secondary line (e.g. type icon + difficulty chips). */
  meta?: React.ReactNode;
  /** The actual exercise UI (QcmDetail / FillBlankCard / ProblemDetail / BugFixCard). */
  children: React.ReactNode;
  /** Position info for the Précédent / Suivant nav. e.g. {current: 2, total: 5}.
   *  Hide the nav if omitted. */
  position?: { current: number; total: number };
  /** Called when the student wants to jump to the previous/next exercise of
   *  the same type.  If the callback is undefined the corresponding button is
   *  disabled (and greyed). */
  onPrev?: () => void;
  onNext?: () => void;
}

/**
 * Generic full-screen modal used for every exercise type.
 *   • Mobile  — slides up from the bottom; user can drag down 80+ px to dismiss
 *   • Desktop — centered card with backdrop; click outside or press Esc to close
 *
 * The body scrolls inside; the header stays pinned so the close button is
 * always reachable.
 */
export function ExerciseModal({
  open, onClose, isDark, title, meta, children,
  position, onPrev, onNext,
}: ExerciseModalProps) {
  // Esc closes · ← / → navigate between exercises if callbacks are wired
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape')    onClose();
      if (e.key === 'ArrowLeft'  && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    // Prevent body scroll while modal is open
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, onPrev, onNext]);

  // Drag-down dismiss (mobile)
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 80 && info.velocity.y > 200) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center sm:justify-center"
        >
          <motion.div
            key="panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:w-[680px] max-h-[92vh] sm:max-h-[88vh] sm:rounded-2xl rounded-t-2xl
              flex flex-col overflow-hidden shadow-2xl border ${
              isDark ? 'bg-[#131620] border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            {/* Drag handle (mobile only) */}
            <div className="sm:hidden pt-2 pb-1 flex justify-center cursor-grab active:cursor-grabbing">
              <div className={`w-10 h-1.5 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
            </div>

            {/* Header */}
            <div className={`flex items-start gap-3 px-4 sm:px-6 py-3 border-b ${
              isDark ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <div className="flex-1 min-w-0">
                {meta && <div className="mb-1">{meta}</div>}
                <h2 className={`text-base sm:text-lg font-semibold truncate ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  {title}
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Fermer"
                className={`shrink-0 p-2 rounded-lg transition-colors ${
                  isDark ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body — scrollable */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {children}
            </div>

            {/* Footer nav — Précédent / position / Suivant.
                Only renders when the caller passes a position.  Keyboard nav
                (← / →) is also wired in the useEffect above. */}
            {position && (
              <div className={`flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-t ${
                isDark ? 'border-gray-700 bg-[#0d0f1a]' : 'border-gray-200 bg-gray-50'
              }`}>
                <button
                  onClick={onPrev}
                  disabled={!onPrev}
                  aria-label="Exercice précédent"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    onPrev
                      ? isDark ? 'bg-[#1A1D2E] text-gray-200 hover:bg-[#21253A]' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                      : isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Précédent</span>
                </button>

                <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {position.current} / {position.total}
                </span>

                <button
                  onClick={onNext}
                  disabled={!onNext}
                  aria-label="Exercice suivant"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    onNext
                      ? 'bg-[#6366F1] hover:bg-[#5558E3] text-white'
                      : isDark ? 'bg-[#1A1D2E] text-gray-600 cursor-not-allowed' : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                  }`}
                >
                  <span className="hidden sm:inline">Suivant</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
