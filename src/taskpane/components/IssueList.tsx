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
      <div className="flex-1 flex flex-col items-center justify-center gap-2 bg-gray-50 dark:bg-[#1c1c1e]">
        <CheckCircle size={28} className="text-green-400" />
        <span className="text-sm font-medium text-gray-600 dark:text-white">All clear</span>
        <span className="text-xs text-gray-400 dark:text-[#98989d]">No issues found</span>
      </div>
    );
  }

  const errors = visible.filter(i => i.severity === 'error');
  const warnings = visible.filter(i => i.severity === 'warning');
  const infos = visible.filter(i => i.severity === 'info');

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-[#1c1c1e]">
      {errors.length > 0 && (
        <section>
          <div className="px-3 pt-3 pb-1">
            <span className="text-[10px] font-bold tracking-widest text-red-500 dark:text-[#ff453a] uppercase">Errors</span>
          </div>
          <div className="px-3">
            {errors.map(issue => <IssueCard key={issue.id} issue={issue} />)}
          </div>
        </section>
      )}
      {warnings.length > 0 && (
        <section>
          <div className="px-3 pt-3 pb-1">
            <span className="text-[10px] font-bold tracking-widest text-amber-500 dark:text-[#ffd60a] uppercase">Warnings</span>
          </div>
          <div className="px-3">
            {warnings.map(issue => <IssueCard key={issue.id} issue={issue} />)}
          </div>
        </section>
      )}
      {infos.length > 0 && (
        <section>
          <div className="px-3 pt-3 pb-1">
            <span className="text-[10px] font-bold tracking-widest text-blue-500 dark:text-[#0a84ff] uppercase">Info</span>
          </div>
          <div className="px-3">
            {infos.map(issue => <IssueCard key={issue.id} issue={issue} />)}
          </div>
        </section>
      )}
      <div className="h-3" />
    </div>
  );
}
