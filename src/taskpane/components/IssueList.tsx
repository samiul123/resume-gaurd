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
    if (
      ignoreRules.some(
        r => r.issueType === issue.type && issue.title.includes(r.value)
      )
    )
      return false;
    return true;
  });

  if (visible.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
        No issues found
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3">
      {visible.map(issue => (
        <IssueCard key={issue.id} issue={issue} />
      ))}
    </div>
  );
}
