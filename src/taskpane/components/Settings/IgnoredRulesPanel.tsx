import { Trash2 } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';

export default function IgnoredRulesPanel() {
  const { ignoreRules, removeIgnoreRule } = useSettingsStore();

  if (ignoreRules.length === 0) {
    return <p className="text-xs text-gray-400 dark:text-[#636366] text-center py-4">No ignored rules.</p>;
  }

  return (
    <ul className="space-y-1">
      {ignoreRules.map(rule => (
        <li key={rule.id} className="flex items-center justify-between gap-2 py-2 border-b border-gray-100 dark:border-[#3a3a3c] last:border-0">
          <div className="min-w-0">
            <span className="text-xs font-medium text-gray-700 dark:text-white truncate block">{rule.value}</span>
            <span className="text-xs text-gray-400 dark:text-[#636366] capitalize">{rule.issueType}</span>
          </div>
          <button
            onClick={() => removeIgnoreRule(rule.id)}
            className="flex items-center self-center text-gray-300 dark:text-[#636366] hover:text-red-500 dark:hover:text-red-400 p-1 shrink-0 transition-colors"
          >
            <Trash2 size={16} />
          </button>
        </li>
      ))}
    </ul>
  );
}
