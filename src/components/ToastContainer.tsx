import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[100] flex flex-col gap-2.5 pointer-events-none"
      role="region"
      aria-label="Notifications"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const styles =
            toast.type === 'success'
              ? {
                  border: 'border-[#00D084]/40',
                  iconColor: 'text-[#00D084]',
                  Icon: CheckCircle2,
                }
              : toast.type === 'error'
              ? {
                  border: 'border-red-500/45',
                  iconColor: 'text-red-400',
                  Icon: AlertCircle,
                }
              : toast.type === 'warning'
              ? {
                  border: 'border-[#F59E0B]/45',
                  iconColor: 'text-[#F59E0B]',
                  Icon: AlertTriangle,
                }
              : {
                  border: 'border-[#2E3D37]',
                  iconColor: 'text-emerald-300',
                  Icon: Info,
                };

          const IconComponent = styles.Icon;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl bg-[#111715]/95 backdrop-blur-md border ${styles.border} px-4 py-3.5 shadow-2xl shadow-black/60`}
            >
              <IconComponent className={`w-5 h-5 shrink-0 mt-0.5 ${styles.iconColor}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#F1F5F3] leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-[#94A69E] mt-0.5 leading-relaxed">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#6E8078] hover:text-[#F1F5F3] p-1 rounded-lg transition-colors shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
