import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open:        boolean;
  title:       string;
  message:     string | React.ReactNode;
  /** Defaults to "Supprimer". */
  confirmLabel?: string;
  /** Defaults to "Annuler". */
  cancelLabel?:  string;
  /** Visual variant — danger uses a red confirm button. */
  variant?:    'danger' | 'default';
  isDark:      boolean;
  onConfirm:   () => void;
  onCancel:    () => void;
}

/**
 * Replacement for native window.confirm — same flow, but on-brand styling
 * and works inside the React tree (themed, animatable, reachable on mobile).
 *
 * Closes via:
 *   • Click the cancel / confirm button
 *   • Click the backdrop
 *   • Press Esc
 */
export function ConfirmDialog({
  open, title, message, confirmLabel = 'Supprimer', cancelLabel = 'Annuler',
  variant = 'danger', isDark, onConfirm, onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onCancel}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ scale: 0.92, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 12, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl shadow-2xl border overflow-hidden ${
              isDark ? 'bg-[#131620] border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            {/* Header */}
            <div className="flex items-start gap-3 px-5 pt-5 pb-2">
              <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                variant === 'danger'
                  ? 'bg-red-500/15 text-red-500'
                  : 'bg-[#6366F1]/15 text-[#818CF8]'
              }`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 id="confirm-dialog-title"
                  className={`font-semibold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {title}
                </h3>
              </div>
              <button
                onClick={onCancel}
                aria-label="Fermer"
                className={`shrink-0 p-1.5 rounded-lg ${
                  isDark ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Message */}
            <div className={`px-5 pb-5 text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              {message}
            </div>

            {/* Actions */}
            <div className={`flex items-center gap-2 justify-end px-5 py-3 border-t ${
              isDark ? 'border-gray-700 bg-[#0d0f1a]' : 'border-gray-100 bg-gray-50'
            }`}>
              <button
                onClick={onCancel}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cancelLabel}
              </button>
              <button
                autoFocus
                onClick={onConfirm}
                className={`px-4 py-2 text-sm font-semibold rounded-lg text-white transition-colors ${
                  variant === 'danger'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#6366F1] hover:bg-[#5558E3]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
