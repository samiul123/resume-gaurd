import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import type { Issue } from '../types';

export type ActiveTab = 'all' | Issue['type'];

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'skill', label: 'Skills' },
  { id: 'format', label: 'Format' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'duplicate', label: 'Dupes' },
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
    return id === 'all' ? visible.length : visible.filter(i => i.type === id).length;
  }

  return (
    <div className="flex border-b border-gray-100 dark:border-[#3a3a3c] overflow-x-auto scrollbar-hide shrink-0 bg-white dark:bg-[#2c2c2e] px-1">
      {TABS.map(tab => {
        const n = count(tab.id);
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-1 px-2.5 py-2.5 text-xs whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              active
                ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-semibold'
                : 'border-transparent text-gray-400 dark:text-[#98989d] hover:text-gray-600 dark:hover:text-white'
            }`}
          >
            {tab.label}
            {n > 0 && (
              <span className={`text-[10px] font-medium ${active ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-[#636366]'}`}>
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
