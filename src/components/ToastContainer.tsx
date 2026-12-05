import { AnimatePresence, motion } from 'motion/react';
import { Award, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useAuth();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 end-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isAchievement = toast.kind === 'achievement';
          const Icon = isAchievement
            ? Award
            : toast.kind === 'success'
            ? CheckCircle2
            : toast.kind === 'warning'
            ? AlertTriangle
            : Info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto rounded-xl border p-3.5 shadow-xl backdrop-blur-md flex items-start gap-3 ${
                isAchievement
                  ? 'border-amber-400/40 bg-gradient-to-r from-[#191538] to-[#111938] text-white'
                  : 'border-slate-200 dark:border-indigo-500/30 bg-white/95 dark:bg-[#0F162E]/95 text-slate-900 dark:text-slate-100'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isAchievement
                    ? 'text-amber-400'
                    : toast.kind === 'success'
                    ? 'text-emerald-500'
                    : toast.kind === 'warning'
                    ? 'text-amber-500'
                    : 'text-violet-500'
                }`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold leading-snug">{toast.title}</p>
                {toast.description && (
                  <p
                    className={`mt-0.5 text-[11px] leading-relaxed ${
                      isAchievement
                        ? 'text-slate-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
