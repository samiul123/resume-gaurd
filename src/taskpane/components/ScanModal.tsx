import { Shield } from 'lucide-react';

interface ScanModalProps {
  onScan: () => void;
  onDismiss: () => void;
}

export default function ScanModal({ onScan, onDismiss }: ScanModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-[#2c2c2e] rounded-2xl shadow-2xl p-6 w-full max-w-xs">
        <div className="flex flex-col items-center text-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
            <Shield size={24} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white text-base">Resume Guard detected a resume</h2>
            <p className="text-gray-500 dark:text-[#98989d] text-xs mt-1 leading-relaxed">
              Would you like to run a full consistency scan?
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onDismiss}
            className="flex-1 px-3 py-2 text-sm font-medium text-gray-600 dark:text-[#98989d] bg-gray-100 dark:bg-[#3a3a3c] rounded-xl hover:bg-gray-200 dark:hover:bg-[#48484a] transition-colors"
          >
            Not now
          </button>
          <button
            onClick={onScan}
            className="flex-1 px-3 py-2 text-sm font-medium bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            Scan now
          </button>
        </div>
      </div>
    </div>
  );
}
