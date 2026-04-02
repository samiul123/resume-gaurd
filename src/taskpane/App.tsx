import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ScanModal from './components/ScanModal';
import NewSkillPopup from './components/NewSkillPopup';
import { useIssueStore } from './store/useIssueStore';
import { useSettingsStore } from './store/useSettingsStore';
import { startWatcher } from './office/watcher';
import { runScan } from './engine';

type AppState = 'scan-prompt' | 'scanning' | 'done';

export default function App() {
  const [appState, setAppState] = useState<AppState>('scan-prompt');
  const setIssues = useIssueStore(s => s.setIssues);
  const settings = useSettingsStore(s => s.settings);

  const handleScan = useCallback(
    async (showLoading = true) => {
      if (showLoading) setAppState('scanning');
      const issues = await runScan(settings);
      setIssues(issues);
      setAppState('done');
    },
    [settings, setIssues]
  );

  // Keep a stable ref so the watcher callback never goes stale
  const handleScanRef = useRef(handleScan);
  handleScanRef.current = handleScan;

  useEffect(() => {
    if (settings.liveScanEnabled) {
      startWatcher(() => handleScanRef.current(false));
    }
  }, [settings.liveScanEnabled]);

  return (
    <div className="h-screen flex flex-col bg-white text-sm font-sans">
      {appState === 'scan-prompt' && (
        <ScanModal
          onScan={() => handleScan()}
          onDismiss={() => setAppState('done')}
        />
      )}
      <Sidebar onRescan={() => handleScan()} scanning={appState === 'scanning'} />
      <NewSkillPopup />
    </div>
  );
}
