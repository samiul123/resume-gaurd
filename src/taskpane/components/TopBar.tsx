import { RefreshCw, Settings, ArrowLeft } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';

interface TopBarProps {
  onRescan: () => void;
  scanning: boolean;
  onSettingsToggle: () => void;
  showingSettings: boolean;
}

export default function TopBar({
  onRescan,
  scanning,
  onSettingsToggle,
  showingSettings,
}: TopBarProps) {
  const liveScanEnabled = useSettingsStore(s => s.settings.liveScanEnabled);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);
  const issues = useIssueStore(s => s.issues);

  const visible = issues.filter(
    issue => !ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))
  );
  const errors = visible.filter(i => i.severity === 'error').length;
  const warnings = visible.filter(i => i.severity === 'warning').length;
  const info = visible.filter(i => i.severity === 'info').length;
  const total = visible.length;

  return (
    <div className="shrink-0">
      {/* Main header row */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-200 dark:border-zinc-800">
        {/* Left: name + status */}
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[11px] font-bold text-zinc-900 dark:text-white tracking-tight truncate">
            Resume Guard
          </span>
          {scanning ? (
            <span className="text-[9px] font-medium text-zinc-400 dark:text-zinc-500">
              Scanning…
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
              <span
                className={`w-[5px] h-[5px] rounded-full shrink-0 ${
                  liveScanEnabled ? 'bg-emerald-500' : 'bg-zinc-400'
                }`}
              />
              {liveScanEnabled ? 'Watching' : 'Paused'}
            </span>
          )}
        </div>

        {/* Right: inline counts + icon buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Stat counts */}
          {!scanning && (
            <div className="flex items-center gap-2">
              {total === 0 ? (
                <span className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400">
                  0{' '}
                  <span className="text-[8px] font-normal text-zinc-400 dark:text-zinc-600">
                    issues
                  </span>
                </span>
              ) : (
                <>
                  {errors > 0 && (
                    <span className="flex items-baseline gap-0.5">
                      <span className="text-[13px] font-bold text-red-500 dark:text-red-400 leading-none">
                        {errors}
                      </span>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-600 [@media(max-width:260px)]:hidden">
                        err
                      </span>
                    </span>
                  )}
                  {warnings > 0 && (
                    <span className="flex items-baseline gap-0.5">
                      <span className="text-[13px] font-bold text-amber-500 dark:text-amber-400 leading-none">
                        {warnings}
                      </span>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-600 [@media(max-width:260px)]:hidden">
                        warn
                      </span>
                    </span>
                  )}
                  {info > 0 && (
                    <span className="flex items-baseline gap-0.5">
                      <span className="text-[13px] font-bold text-blue-500 dark:text-blue-400 leading-none">
                        {info}
                      </span>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-600 [@media(max-width:260px)]:hidden">
                        info
                      </span>
                    </span>
                  )}
                </>
              )}
            </div>
          )}

          {/* Icon buttons */}
          <button
            onClick={onRescan}
            disabled={scanning}
            className="w-[22px] h-[22px] flex items-center justify-center rounded-[5px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40 transition-colors"
            aria-label="Rescan"
          >
            <RefreshCw size={12} className={scanning ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={onSettingsToggle}
            className="w-[22px] h-[22px] flex items-center justify-center rounded-[5px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            aria-label={showingSettings ? 'Back' : 'Settings'}
          >
            {showingSettings ? <ArrowLeft size={12} /> : <Settings size={12} />}
          </button>
        </div>
      </div>

      {/* Animated scan bar — shown only while scanning */}
      {scanning && (
        <div className="h-0.5 bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
          <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-500 to-transparent animate-scan" />
        </div>
      )}
    </div>
  );
}
