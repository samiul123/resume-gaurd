import { RefreshCw, Settings, ArrowLeft } from 'lucide-react';
import { useSettingsStore } from '../store/useSettingsStore';

interface TopBarProps {
  onRescan: () => void;
  scanning: boolean;
  onSettingsToggle: () => void;
  showingSettings: boolean;
}

export default function TopBar({ onRescan, scanning, onSettingsToggle, showingSettings }: TopBarProps) {
  const liveScanEnabled = useSettingsStore(s => s.settings.liveScanEnabled);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-[#3a3a3c] bg-white dark:bg-[#2c2c2e] shrink-0">
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full shrink-0 ${liveScanEnabled ? 'bg-green-500 animate-pulse' : 'bg-gray-400 dark:bg-[#98989d]'}`} />
        {/* <span className="font-semibold text-gray-800 dark:text-white text-sm tracking-tight">Resume Guard</span> */}
        {liveScanEnabled ? (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 animate-pulse">
            Watching
          </span>
        ) : (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-[#3a3a3c] text-gray-500 dark:text-[#98989d]">
            Paused
          </span>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={onRescan}
          disabled={scanning}
          className="p-1.5 rounded-lg text-gray-400 dark:text-[#98989d] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-[#3a3a3c] disabled:opacity-40 transition-colors"
          aria-label="Rescan"
        >
          <RefreshCw size={15} className={scanning ? 'animate-spin' : ''} />
        </button>
        <button
          onClick={onSettingsToggle}
          className="p-1.5 rounded-lg text-gray-400 dark:text-[#98989d] hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#3a3a3c] transition-colors"
          aria-label={showingSettings ? 'Back' : 'Settings'}
        >
          {showingSettings ? <ArrowLeft size={16} /> : <Settings size={16} />}
        </button>
      </div>
    </div>
  );
}
