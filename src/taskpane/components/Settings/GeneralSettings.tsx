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

const THEME_OPTIONS: { value: Settings['theme']; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const FONT_SIZE_OPTIONS: { value: Settings['fontSize']; label: string }[] = [
  { value: 'small', label: 'S' },
  { value: 'medium', label: 'M' },
  { value: 'large', label: 'L' },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-emerald-600' : 'bg-zinc-200 dark:bg-zinc-700'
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
    <div className="px-3 py-2">
      <div className="text-[8px] font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-widest py-2">
        Scanning
      </div>
      {TOGGLES.map(({ key, label, description }) => (
        <div
          key={key}
          className="flex items-center justify-between gap-3 py-2.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-zinc-900 dark:text-white">{label}</div>
            <div className="text-[9px] text-zinc-400 dark:text-zinc-500 mt-0.5 leading-snug">
              {description}
            </div>
          </div>
          <Toggle checked={settings[key]} onChange={v => toggle(key, v)} />
        </div>
      ))}

      <div className="text-[8px] font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-widest pt-4 pb-2">
        Appearance
      </div>
      <div className="flex items-center justify-between gap-3 py-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-medium text-zinc-900 dark:text-white">Theme</div>
          <div className="text-[9px] text-zinc-400 dark:text-zinc-500 mt-0.5 leading-snug">
            Follow system or force light/dark
          </div>
        </div>
        <div className="flex rounded overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
          {THEME_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => updateSettings({ theme: opt.value })}
              className={`px-2 py-1 text-[9px] font-medium transition-colors ${
                settings.theme === opt.value
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 py-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-medium text-zinc-900 dark:text-white">Font size</div>
          <div className="text-[9px] text-zinc-400 dark:text-zinc-500 mt-0.5 leading-snug">
            Scale the add-in UI
          </div>
        </div>
        <div className="flex rounded overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
          {FONT_SIZE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => updateSettings({ fontSize: opt.value })}
              className={`px-2.5 py-1 text-[9px] font-medium transition-colors ${
                settings.fontSize === opt.value
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
