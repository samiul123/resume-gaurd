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
  const info = visible.filter(i => i.severity === 'info').length;

  const stats = [
    { label: 'Errors', value: errors, color: 'text-red-500 dark:text-[#ff453a]', bg: 'bg-red-50 dark:bg-[#2c2c2e]' },
    { label: 'Warnings', value: warnings, color: 'text-amber-500 dark:text-[#ffd60a]', bg: 'bg-amber-50 dark:bg-[#2c2c2e]' },
    { label: 'Info', value: info, color: 'text-blue-500 dark:text-[#0a84ff]', bg: 'bg-blue-50 dark:bg-[#2c2c2e]' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 px-3 py-2.5 bg-white dark:bg-[#1c1c1e] border-b border-gray-100 dark:border-[#3a3a3c] shrink-0">
      {stats.map(({ label, value, color, bg }) => (
        <div key={label} className={`flex flex-col items-center py-2 rounded-xl ${bg}`}>
          <span className={`text-lg font-bold leading-none ${color}`}>{value}</span>
          <span className="text-[10px] text-gray-900 dark:text-white mt-1 font-medium">{label}</span>
        </div>
      ))}
    </div>
  );
}
