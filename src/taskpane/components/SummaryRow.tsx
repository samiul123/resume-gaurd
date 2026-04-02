import { useIssueStore } from '../store/useIssueStore';

export default function SummaryRow() {
  const issues = useIssueStore(s => s.issues);
  const errors = issues.filter(i => i.severity === 'error').length;
  const warnings = issues.filter(i => i.severity === 'warning').length;
  const infos = issues.filter(i => i.severity === 'info').length;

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
