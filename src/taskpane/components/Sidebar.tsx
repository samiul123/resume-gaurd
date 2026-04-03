import { useState } from 'react';
import TopBar from './TopBar';
import SummaryRow from './SummaryRow';
import TabBar from './TabBar';
import IssueList from './IssueList';
import { SettingsPanel } from './Settings/SettingsPanel';
import type { ActiveTab } from './TabBar';

interface SidebarProps {
  onRescan: () => void;
  scanning: boolean;
}

export default function Sidebar({ onRescan, scanning }: SidebarProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('all');

  return (
    <div className="flex flex-col flex-1 overflow-hidden relative bg-white dark:bg-[#1c1c1e]">
      <TopBar
        onRescan={onRescan}
        scanning={scanning}
        onSettingsToggle={() => setShowSettings(s => !s)}
        showingSettings={showSettings}
      />
      {showSettings ? (
        <SettingsPanel />
      ) : (
        <>
          <SummaryRow />
          <TabBar activeTab={activeTab} onChange={setActiveTab} />
          <IssueList filterType={activeTab === 'all' ? null : activeTab} />
        </>
      )}
    </div>
  );
}
