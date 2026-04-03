import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import type { Issue } from '../types';

export type ActiveTab = 'all' | Issue['type'];

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'skill', label: 'Skills' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'format', label: 'Format' },
  { id: 'duplicate', label: 'Dupe' },
  { id: 'length', label: 'Length' },
  { id: 'link', label: 'Links' },
];

interface TabBarProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

export default function TabBar({ activeTab, onChange }: TabBarProps) {
  const issues = useIssueStore(s => s.issues);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);

  const visible = issues.filter(
    issue => !ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))
  );

  function count(id: ActiveTab): number {
    return id === 'all'
      ? visible.length
      : visible.filter(i => i.type === id).length;
  }

  return (
    <div className="flex border-b border-gray-200 overflow-x-auto shrink-0">
      {TABS.map(tab => {
        const n = count(tab.id);
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`px-2 py-1.5 text-xs whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              active
                ? 'border-blue-600 text-blue-600 font-medium'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
            {n > 0 && (
              <span className={`ml-1 rounded-full px-1 ${active ? 'bg-blue-100' : 'bg-gray-100'}`}>
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
