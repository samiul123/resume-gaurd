import { CheckCircle } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import IssueCard from './IssueCard';
import type { Issue } from '../types';

interface IssueListProps {
  filterType: Issue['type'] | null;
}

export default function IssueList({ filterType }: IssueListProps) {
  const issues = useIssueStore(s => s.issues);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);

  const visible = issues.filter(issue => {
    if (filterType && issue.type !== filterType) return false;
    if (ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))) return false;
    return true;
  });

  if (visible.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 bg-white dark:bg-zinc-900">
        <div className="w-[42px] h-[42px] rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/40 flex items-center justify-center">
          <CheckCircle size={20} className="text-emerald-600 dark:text-emerald-400" />
        </div>
        <span className="text-[11px] font-semibold text-zinc-900 dark:text-white">All clear</span>
        <span className="text-[9px] text-zinc-400 dark:text-zinc-600">No issues found in this document</span>
      </div>
    );
  }

  // Sort: errors first, then warnings, then info
  const sorted = [
    ...visible.filter(i => i.severity === 'error'),
    ...visible.filter(i => i.severity === 'warning'),
    ...visible.filter(i => i.severity === 'info'),
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-zinc-900">
      <div className="flex flex-col gap-5 px-3 py-3">
        {sorted.map(issue => (
          <IssueCard key={issue.id} issue={issue} />
        ))}
      </div>
      <div className="h-3" />
    </div>
  );
}
