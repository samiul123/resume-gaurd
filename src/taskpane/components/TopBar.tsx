interface TopBarProps {
  onRescan: () => void;
  scanning: boolean;
  onSettingsToggle: () => void;
  showingSettings: boolean;
}

export default function TopBar({ onRescan, scanning, onSettingsToggle, showingSettings }: TopBarProps) {
  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 bg-white shrink-0">
      <span className="font-semibold text-gray-800 text-sm">Resume Guard</span>
      <div className="flex gap-2 items-center">
        <button
          onClick={onRescan}
          disabled={scanning}
          className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-50"
        >
          {scanning ? 'Scanning…' : 'Rescan'}
        </button>
        <button
          onClick={onSettingsToggle}
          className="text-xs text-gray-500 hover:text-gray-700"
          aria-label={showingSettings ? 'Back' : 'Settings'}
        >
          {showingSettings ? '← Back' : '⚙'}
        </button>
      </div>
    </div>
  );
}
