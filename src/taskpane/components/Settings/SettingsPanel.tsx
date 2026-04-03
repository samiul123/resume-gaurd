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
    <div className="flex flex-col flex-1 overflow-hidden bg-white dark:bg-[#1c1c1e]">
      <div className="flex border-b border-gray-100 dark:border-[#3a3a3c] shrink-0 px-1 bg-white dark:bg-[#2c2c2e]">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2.5 text-xs border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-semibold'
                : 'border-transparent text-gray-400 dark:text-[#98989d] hover:text-gray-600 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'general' && <GeneralSettings />}
        {activeTab === 'dictionary' && <DictionaryPanel />}
        {activeTab === 'ignored' && <IgnoredRulesPanel />}
      </div>
    </div>
  );
}
