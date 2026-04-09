import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Settings, IgnoreRule } from '../types';

const DEFAULT_SETTINGS: Settings = {
  autoScanDirs: [],
  liveScanEnabled: true,
  officialSpellingsEnabled: true,
  linkValidationEnabled: true,
  showPassedChecks: false,
  theme: 'system',
  fontSize: 'medium',
};

interface SettingsState {
  settings: Settings;
  ignoreRules: IgnoreRule[];
  updateSettings: (patch: Partial<Settings>) => void;
  addIgnoreRule: (rule: IgnoreRule) => void;
  removeIgnoreRule: (id: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    set => ({
      settings: DEFAULT_SETTINGS,
      ignoreRules: [],
      updateSettings: patch =>
        set(state => ({ settings: { ...state.settings, ...patch } })),
      addIgnoreRule: rule =>
        set(state => ({ ignoreRules: [...state.ignoreRules, rule] })),
      removeIgnoreRule: id =>
        set(state => ({ ignoreRules: state.ignoreRules.filter(r => r.id !== id) })),
    }),
    { name: 'resume-guard-settings' }
  )
);
