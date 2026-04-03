import { useSettingsStore } from '../../store/useSettingsStore';
import type { Settings } from '../../types';

type BoolKey = 'liveScanEnabled' | 'officialSpellingsEnabled' | 'linkValidationEnabled' | 'showPassedChecks';

const TOGGLES: { key: BoolKey; label: string; description: string }[] = [
  {
    key: 'liveScanEnabled',
    label: 'Live scan while typing',
    description: 'Re-check affected sections as you make edits',
  },
  {
    key: 'officialSpellingsEnabled',
    label: 'Official skill spellings',
    description: 'Validate skills against canonical names (JavaScript, TypeScript, PostgreSQL…)',
  },
  {
    key: 'linkValidationEnabled',
    label: 'Link validation',
    description: 'Check all hyperlinks on scan — may take a few extra seconds',
  },
  {
    key: 'showPassedChecks',
    label: 'Show passed checks',
    description: 'Include green-lit items in the issues panel',
  },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-blue-500' : 'bg-gray-200 dark:bg-[#3a3a3c]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export default function GeneralSettings() {
  const { settings, updateSettings } = useSettingsStore();

  function toggle(key: BoolKey, value: boolean) {
    updateSettings({ [key]: value } as Partial<Settings>);
  }

  return (
    <div className="space-y-1">
      {TOGGLES.map(({ key, label, description }) => (
        <div key={key} className="flex items-center justify-between gap-3 py-3 border-b border-gray-100 dark:border-[#3a3a3c] last:border-0">
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-800 dark:text-white">{label}</div>
            <div className="text-xs text-gray-400 dark:text-[#98989d] mt-0.5 leading-snug">{description}</div>
          </div>
          <Toggle checked={settings[key]} onChange={v => toggle(key, v)} />
        </div>
      ))}
    </div>
  );
}
