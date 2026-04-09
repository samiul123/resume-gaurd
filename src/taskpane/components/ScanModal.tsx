import { Shield } from 'lucide-react';

interface ScanModalProps {
  onScan: () => void;
  onDismiss: () => void;
}

export default function ScanModal({ onScan, onDismiss }: ScanModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-2xl p-5 w-full max-w-[240px]">
        <div className="flex flex-col items-center text-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/30 flex items-center justify-center">
            <Shield size={20} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-white text-[12px]">
              Resume detected
            </h2>
            <p className="text-zinc-500 text-[10px] mt-1 leading-relaxed">
              Run a full consistency scan on this document?
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onDismiss}
            className="flex-1 px-3 py-2 text-[10px] font-semibold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-600 transition-colors"
          >
            Not now
          </button>
          <button
            onClick={onScan}
            className="flex-1 px-3 py-2 text-[10px] font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
          >
            Scan now
          </button>
        </div>
      </div>
    </div>
  );
}
