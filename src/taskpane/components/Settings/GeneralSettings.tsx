import { useSettingsStore } from '../../store/useSettingsStore';
import type { Settings } from '../../types';

type BoolKey = 'liveScanEnabled' | 'officialSpellingsEnabled' | 'linkValidationEnabled' | 'showPassedChecks';

const TOGGLES: { key: BoolKey; label: string }[] = [
  { key: 'liveScanEnabled', label: 'Live scan while editing' },
  { key: 'officialSpellingsEnabled', label: 'Skill spelling checks' },
  { key: 'linkValidationEnabled', label: 'Hyperlink validation' },
  { key: 'showPassedChecks', label: 'Show passed checks' },
];

export default function GeneralSettings() {
  const { settings, updateSettings } = useSettingsStore();

  function toggle(key: BoolKey, value: boolean) {
    updateSettings({ [key]: value } as Partial<Settings>);
  }

  return (
    <div className="space-y-3">
      {TOGGLES.map(({ key, label }) => (
        <label key={key} className="flex items-center justify-between cursor-pointer select-none">
          <span className="text-sm text-gray-700">{label}</span>
          <input
            type="checkbox"
            checked={settings[key]}
            onChange={e => toggle(key, e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
        </label>
      ))}
    </div>
  );
}
