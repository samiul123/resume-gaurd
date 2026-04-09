import { Trash2 } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';

export default function IgnoredRulesPanel() {
  const { ignoreRules, removeIgnoreRule } = useSettingsStore();

  if (ignoreRules.length === 0) {
    return (
      <p className="text-[9px] text-zinc-400 dark:text-zinc-600 text-center py-4 px-3">
        No ignored rules.
      </p>
    );
  }

  return (
    <ul className="px-3 py-2 space-y-1">
      {ignoreRules.map(rule => (
        <li
          key={rule.id}
          className="flex items-center justify-between gap-2 py-2.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
        >
          <div className="min-w-0">
            <span className="text-[10px] font-medium text-zinc-900 dark:text-white truncate block">
              {rule.value}
            </span>
            <span className="text-[8px] text-zinc-400 dark:text-zinc-600 capitalize">
              {rule.issueType}
            </span>
          </div>
          <button
            onClick={() => removeIgnoreRule(rule.id)}
            className="text-zinc-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 p-1 shrink-0 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}
