import { useSettingsStore } from '../../store/useSettingsStore';

export default function IgnoredRulesPanel() {
  const { ignoreRules, removeIgnoreRule } = useSettingsStore();

  if (ignoreRules.length === 0) {
    return <p className="text-xs text-gray-400">No ignored rules.</p>;
  }

  return (
    <ul className="space-y-2">
      {ignoreRules.map(rule => (
        <li key={rule.id} className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-sm text-gray-700 truncate block">{rule.value}</span>
            <span className="text-xs text-gray-400">{rule.issueType}</span>
          </div>
          <button
            onClick={() => removeIgnoreRule(rule.id)}
            className="text-xs text-red-400 hover:text-red-600 shrink-0"
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
