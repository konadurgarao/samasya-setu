import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Inbox, RefreshCw, X } from 'lucide-react';

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`glass-card rounded-2xl p-5 overflow-hidden relative ${className}`}>
      <div className="h-4 w-28 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse mb-3" />
      <div className="h-8 w-20 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse mb-2" />
      <div className="h-3 w-full rounded-lg bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'No data available', description = '', action }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card rounded-2xl p-10 text-center flex flex-col items-center justify-center"
    >
      <div className="w-16 h-16 rounded-2xl bg-[#287C78] border border-[#287C78]/25 flex items-center justify-center text-[#287C78] mb-4">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white">{title}</h3>
      {description && <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ message = 'Something went wrong while loading data.', onRetry }) {
  return (
    <div className="glass-card rounded-2xl p-8 border-rose-500/30 text-center flex flex-col items-center">
      <div className="w-14 h-14 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-3">
        <AlertCircle className="w-7 h-7" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">Unable to Load</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 smart-btn-primary text-sm">
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmText = 'Confirm', danger = false, loading = false }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[999] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-md w-full p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">{title}</h3>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{message}</p>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                disabled={loading}
                onClick={onConfirm}
                className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${
                  danger
                    ? 'bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-500/25'
                    : 'smart-btn-primary'
                }`}
              >
                {loading ? 'Processing...' : confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
