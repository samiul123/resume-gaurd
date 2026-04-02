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
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex border-b border-gray-200 shrink-0">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 text-xs border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-600 font-medium'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'general' && <GeneralSettings />}
        {activeTab === 'dictionary' && <DictionaryPanel />}
        {activeTab === 'ignored' && <IgnoredRulesPanel />}
      </div>
    </div>
  );
}
