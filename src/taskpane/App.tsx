import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ScanModal from './components/ScanModal';
import { useIssueStore } from './store/useIssueStore';
import { useSettingsStore } from './store/useSettingsStore';
import { startWatcher, stopWatcher } from './office/watcher';
import { runScan } from './engine';

type AppState = 'scan-prompt' | 'scanning' | 'done' | 'dismissed';

export default function App() {
  const [appState, setAppState] = useState<AppState>('scan-prompt');
  const setIssues = useIssueStore(s => s.setIssues);
  const settings = useSettingsStore(s => s.settings);

  const handleScan = useCallback(
    async (showLoading = true) => {
      if (showLoading) setAppState('scanning');
      const issues = await runScan(settings);
      setIssues(issues);
      if (showLoading) setAppState('done');
    },
    [settings, setIssues]
  );

  // Keep a stable ref so the watcher callback never goes stale
  const handleScanRef = useRef(handleScan);
  handleScanRef.current = handleScan;

  useEffect(() => {
    if (settings.liveScanEnabled && appState === 'done') {
      startWatcher(() => handleScanRef.current(false));
    } else {
      stopWatcher();
    }
  }, [settings.liveScanEnabled, appState]);


  // Respect stored theme preference, fall back to system
  useEffect(() => {
    const apply = (dark: boolean) =>
      document.documentElement.classList.toggle('dark', dark);

    // Guard against undefined (pre-existing localStorage without theme key)
    if (settings.theme === 'dark') {
      apply(true);
      return;
    }
    if (settings.theme === 'light') {
      apply(false);
      return;
    }

    // 'system'
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme]);

  const zoomMap = { small: 0.85, medium: 1, large: 1.15 };
  const zoom = zoomMap[settings.fontSize ?? 'medium'];

  return (
    <div
      className="h-screen flex flex-col bg-white dark:bg-zinc-900 text-sm"
      style={{ zoom }}
    >
      {appState === 'scan-prompt' && (
        <ScanModal
          onScan={() => handleScan()}
          onDismiss={() => setAppState('dismissed')}
        />
      )}
      <Sidebar onRescan={() => handleScan()} scanning={appState === 'scanning'} />
    </div>
  );
}
