import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';

export default function SummaryRow() {
  const issues = useIssueStore(s => s.issues);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);

  const visible = issues.filter(
    issue => !ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))
  );

  const errors = visible.filter(i => i.severity === 'error').length;
  const warnings = visible.filter(i => i.severity === 'warning').length;
  const infos = visible.filter(i => i.severity === 'info').length;

  return (
    <div className="flex gap-4 px-3 py-1.5 bg-gray-50 border-b border-gray-200 text-xs shrink-0">
      <span className="text-red-600 font-medium">
        {errors} error{errors !== 1 ? 's' : ''}
      </span>
      <span className="text-yellow-600 font-medium">
        {warnings} warning{warnings !== 1 ? 's' : ''}
      </span>
      <span className="text-blue-600 font-medium">{infos} info</span>
    </div>
  );
}
