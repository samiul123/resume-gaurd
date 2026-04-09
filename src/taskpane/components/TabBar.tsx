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
    <div className="flex border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto scrollbar-hide shrink-0 bg-white dark:bg-zinc-900">
      {TABS.map(tab => {
        const n = count(tab.id);
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-1 px-2.5 py-[7px] text-[9px] whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              active
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                : 'border-transparent text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400'
            }`}
          >
            {tab.label}
            {n > 0 && (
              <span
                className={`text-[9px] font-medium ${
                  active
                    ? 'text-emerald-600'
                    : 'text-zinc-300 dark:text-zinc-700'
                }`}
              >
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
