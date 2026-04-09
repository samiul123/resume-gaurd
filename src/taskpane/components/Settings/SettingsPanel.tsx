import { useState } from 'react';
import GeneralSettings from './GeneralSettings';
import DictionaryPanel from './DictionaryPanel';
import IgnoredRulesPanel from './IgnoredRulesPanel';

type SettingsTab = 'general' | 'dictionary' | 'ignored';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'dictionary', label: 'Dictionary' },
  { id: 'ignored', label: 'Ignored Rules' },
];

export function SettingsPanel() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-white dark:bg-zinc-900">
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 shrink-0 bg-white dark:bg-zinc-900 overflow-x-auto scrollbar-hide">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-[7px] text-[9px] whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                : 'border-transparent text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'general' && <GeneralSettings />}
        {activeTab === 'dictionary' && <DictionaryPanel />}
        {activeTab === 'ignored' && <IgnoredRulesPanel />}
      </div>
    </div>
  );
}
