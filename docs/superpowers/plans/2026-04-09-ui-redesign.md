# UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Resume Guard task pane with a Dark Studio / light-mode theme, Geist font, emerald accents, merged header, airy issue cards, and system-aware dark mode toggle.

**Architecture:** Pure visual layer changes — no engine, store (except adding `theme` field), or Office.js code changes. Every component keeps its existing props and logic; only Tailwind class strings change. `SummaryRow.tsx` is deleted and its stat counts are inlined into `TopBar.tsx`.

**Tech Stack:** React 18, TypeScript, Tailwind CSS (darkMode: 'class' already configured), Zustand, `@fontsource/geist`

---

## File Map

| File | Action | What changes |
|---|---|---|
| `package.json` | modify | add `@fontsource/geist` |
| `tailwind.config.js` | modify | add `scanSlide` keyframe + animation |
| `src/taskpane/index.css` | modify | set Geist as base font |
| `src/taskpane/types.ts` | modify | add `theme` field to `Settings` |
| `src/taskpane/store/useSettingsStore.ts` | modify | add `theme: 'system'` default |
| `src/taskpane/App.tsx` | modify | respect stored `theme` in dark-mode effect; update root bg classes |
| `src/taskpane/components/Sidebar.tsx` | modify | update root bg class; remove `<SummaryRow />` import+usage |
| `src/taskpane/components/SummaryRow.tsx` | **delete** | logic absorbed into TopBar |
| `src/taskpane/components/TopBar.tsx` | rewrite | merged header with inline stats, scan bar, new classes |
| `src/taskpane/components/TabBar.tsx` | modify | new color classes |
| `src/taskpane/components/IssueList.tsx` | modify | flat list, new empty state, remove severity section headers |
| `src/taskpane/components/IssueCard.tsx` | modify | new color/spacing classes, remove severity dot |
| `src/taskpane/components/ScanModal.tsx` | modify | new color classes |
| `src/taskpane/components/Settings/SettingsPanel.tsx` | modify | new tab bar classes |
| `src/taskpane/components/Settings/GeneralSettings.tsx` | modify | new toggle colors, add Appearance (theme) control |
| `src/taskpane/components/Settings/DictionaryPanel.tsx` | modify | new input/list classes |
| `src/taskpane/components/Settings/IgnoredRulesPanel.tsx` | modify | new list classes |

**Not touched:** `engine/`, `office/`, `store/useIssueStore.ts`, `store/useDictStore.ts`, `components/NewSkillPopup.tsx`, `types.ts` (except `Settings`), `manifest.xml`, `vite.config.ts`

---

## Task 1: Install Geist font and configure Tailwind animation

**Files:**
- Modify: `package.json` (via npm)
- Modify: `tailwind.config.js`
- Modify: `src/taskpane/index.css`
- Modify: `src/taskpane/index.tsx`

- [ ] **Step 1: Install the font package**

```bash
npm install @fontsource/geist
```

Expected output: package added to `node_modules/@fontsource/geist`.

- [ ] **Step 2: Import font weights in `src/taskpane/index.tsx`**

Replace the existing content of `src/taskpane/index.tsx` with:

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '@fontsource/geist/400.css';
import '@fontsource/geist/500.css';
import '@fontsource/geist/600.css';
import '@fontsource/geist/700.css';
import './index.css';

Office.onReady(() => {
  const root = document.getElementById('root');
  if (!root) throw new Error('Root element not found');
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
```

- [ ] **Step 3: Set Geist as the base font in `src/taskpane/index.css`**

Replace the existing content of `src/taskpane/index.css` with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body {
  font-family: 'Geist', system-ui, -apple-system, sans-serif;
}
```

- [ ] **Step 4: Add the scan-bar animation to `tailwind.config.js`**

Replace the existing content of `tailwind.config.js` with:

```js
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      keyframes: {
        scanSlide: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(400%)' },
        },
      },
      animation: {
        scan: 'scanSlide 1.5s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwind-scrollbar-hide')],
};
```

- [ ] **Step 5: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/taskpane/index.tsx src/taskpane/index.css tailwind.config.js package.json package-lock.json
git commit -m "feat(ui): install Geist font and add scan-bar animation token"
```

---

## Task 2: Add `theme` to Settings — store + App.tsx

**Files:**
- Modify: `src/taskpane/types.ts`
- Modify: `src/taskpane/store/useSettingsStore.ts`
- Modify: `src/taskpane/App.tsx`

- [ ] **Step 1: Add `theme` to the `Settings` interface in `src/taskpane/types.ts`**

Find the `Settings` interface and replace it:

```ts
export interface Settings {
  autoScanDirs: string[];
  liveScanEnabled: boolean;
  officialSpellingsEnabled: boolean;
  linkValidationEnabled: boolean;
  showPassedChecks: boolean;
  theme: 'system' | 'dark' | 'light';
}
```

- [ ] **Step 2: Add `theme` default in `src/taskpane/store/useSettingsStore.ts`**

Replace the `DEFAULT_SETTINGS` constant:

```ts
const DEFAULT_SETTINGS: Settings = {
  autoScanDirs: [],
  liveScanEnabled: true,
  officialSpellingsEnabled: true,
  linkValidationEnabled: true,
  showPassedChecks: false,
  theme: 'system',
};
```

- [ ] **Step 3: Update the dark-mode effect in `src/taskpane/App.tsx`**

The current `App.tsx` has a `useEffect` that reads `window.matchMedia` unconditionally. Replace `App.tsx` with a version that respects the stored `theme`:

```tsx
import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ScanModal from './components/ScanModal';
import { useIssueStore } from './store/useIssueStore';
import { useSettingsStore } from './store/useSettingsStore';
import { startWatcher, stopWatcher } from './office/watcher';
import { runScan } from './engine';

type AppState = 'scan-prompt' | 'scanning' | 'done';

export default function App() {
  const [appState, setAppState] = useState<AppState>('scan-prompt');
  const setIssues = useIssueStore(s => s.setIssues);
  const settings = useSettingsStore(s => s.settings);

  const handleScan = useCallback(
    async (showLoading = true) => {
      if (showLoading) setAppState('scanning');
      const issues = await runScan(settings);
      setIssues(issues);
      setAppState('done');
    },
    [settings, setIssues]
  );

  const handleScanRef = useRef(handleScan);
  handleScanRef.current = handleScan;

  useEffect(() => {
    if (settings.liveScanEnabled) {
      startWatcher(() => handleScanRef.current(false));
    } else {
      stopWatcher();
    }
  }, [settings.liveScanEnabled]);

  // Respect stored theme preference, fall back to system
  useEffect(() => {
    const apply = (dark: boolean) =>
      document.documentElement.classList.toggle('dark', dark);

    if (settings.theme === 'dark') {
      apply(true);
      return;
    }
    if (settings.theme === 'light') {
      apply(false);
      return;
    }

    // 'system'
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme]);

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-zinc-900 text-sm">
      {appState === 'scan-prompt' && (
        <ScanModal
          onScan={() => handleScan()}
          onDismiss={() => setAppState('done')}
        />
      )}
      <Sidebar onRescan={() => handleScan()} scanning={appState === 'scanning'} />
    </div>
  );
}
```

- [ ] **Step 4: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/taskpane/types.ts src/taskpane/store/useSettingsStore.ts src/taskpane/App.tsx
git commit -m "feat(ui): add theme field to Settings for dark/light/system mode"
```

---

## Task 3: Sidebar shell

**Files:**
- Modify: `src/taskpane/components/Sidebar.tsx`

- [ ] **Step 1: Update `Sidebar.tsx`**

Remove the `SummaryRow` import and usage, update the root bg class. Replace the full file:

```tsx
import { useState } from 'react';
import TopBar from './TopBar';
import TabBar from './TabBar';
import IssueList from './IssueList';
import { SettingsPanel } from './Settings/SettingsPanel';
import type { ActiveTab } from './TabBar';

interface SidebarProps {
  onRescan: () => void;
  scanning: boolean;
}

export default function Sidebar({ onRescan, scanning }: SidebarProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('all');

  return (
    <div className="flex flex-col flex-1 overflow-hidden relative bg-white dark:bg-zinc-900">
      <TopBar
        onRescan={onRescan}
        scanning={scanning}
        onSettingsToggle={() => setShowSettings(s => !s)}
        showingSettings={showSettings}
      />
      {showSettings ? (
        <SettingsPanel />
      ) : (
        <>
          <TabBar activeTab={activeTab} onChange={setActiveTab} />
          <IssueList filterType={activeTab === 'all' ? null : activeTab} />
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Delete `SummaryRow.tsx`**

```bash
git rm src/taskpane/components/SummaryRow.tsx
```

- [ ] **Step 3: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors (SummaryRow is no longer imported anywhere).

- [ ] **Step 4: Commit**

```bash
git add src/taskpane/components/Sidebar.tsx
git commit -m "feat(ui): remove SummaryRow, update Sidebar shell bg"
```

---

## Task 4: Merged Header (TopBar rewrite)

**Files:**
- Rewrite: `src/taskpane/components/TopBar.tsx`

The new TopBar reads issue counts directly from `useIssueStore` and `useSettingsStore` (same stores SummaryRow was using). It renders a single header row: name + status on the left, inline counts + icon buttons on the right. When `scanning` is true it shows an animated scan bar below the header row.

- [ ] **Step 1: Rewrite `src/taskpane/components/TopBar.tsx`**

```tsx
import { RefreshCw, Settings, ArrowLeft } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';

interface TopBarProps {
  onRescan: () => void;
  scanning: boolean;
  onSettingsToggle: () => void;
  showingSettings: boolean;
}

export default function TopBar({
  onRescan,
  scanning,
  onSettingsToggle,
  showingSettings,
}: TopBarProps) {
  const liveScanEnabled = useSettingsStore(s => s.settings.liveScanEnabled);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);
  const issues = useIssueStore(s => s.issues);

  const visible = issues.filter(
    issue => !ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))
  );
  const errors = visible.filter(i => i.severity === 'error').length;
  const warnings = visible.filter(i => i.severity === 'warning').length;
  const info = visible.filter(i => i.severity === 'info').length;
  const total = visible.length;

  return (
    <div className="shrink-0">
      {/* Main header row */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-200 dark:border-zinc-800">
        {/* Left: name + status */}
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[11px] font-bold text-zinc-900 dark:text-white tracking-tight truncate">
            Resume Guard
          </span>
          {scanning ? (
            <span className="text-[9px] font-medium text-zinc-400 dark:text-zinc-500">
              Scanning…
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
              <span
                className={`w-[5px] h-[5px] rounded-full shrink-0 ${
                  liveScanEnabled ? 'bg-emerald-500' : 'bg-zinc-400'
                }`}
              />
              {liveScanEnabled ? 'Watching' : 'Paused'}
            </span>
          )}
        </div>

        {/* Right: inline counts + icon buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Stat counts */}
          {!scanning && (
            <div className="flex items-center gap-2">
              {total === 0 ? (
                <span className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400">
                  0{' '}
                  <span className="text-[8px] font-normal text-zinc-400 dark:text-zinc-600">
                    issues
                  </span>
                </span>
              ) : (
                <>
                  {errors > 0 && (
                    <span className="flex items-baseline gap-0.5">
                      <span className="text-[13px] font-bold text-red-500 dark:text-red-400 leading-none">
                        {errors}
                      </span>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-600 [@media(max-width:260px)]:hidden">
                        err
                      </span>
                    </span>
                  )}
                  {warnings > 0 && (
                    <span className="flex items-baseline gap-0.5">
                      <span className="text-[13px] font-bold text-amber-500 dark:text-amber-400 leading-none">
                        {warnings}
                      </span>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-600 [@media(max-width:260px)]:hidden">
                        warn
                      </span>
                    </span>
                  )}
                  {info > 0 && (
                    <span className="flex items-baseline gap-0.5">
                      <span className="text-[13px] font-bold text-blue-500 dark:text-blue-400 leading-none">
                        {info}
                      </span>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-600 [@media(max-width:260px)]:hidden">
                        info
                      </span>
                    </span>
                  )}
                </>
              )}
            </div>
          )}

          {/* Icon buttons */}
          <button
            onClick={onRescan}
            disabled={scanning}
            className="w-[22px] h-[22px] flex items-center justify-center rounded-[5px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40 transition-colors"
            aria-label="Rescan"
          >
            <RefreshCw size={12} className={scanning ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={onSettingsToggle}
            className="w-[22px] h-[22px] flex items-center justify-center rounded-[5px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            aria-label={showingSettings ? 'Back' : 'Settings'}
          >
            {showingSettings ? <ArrowLeft size={12} /> : <Settings size={12} />}
          </button>
        </div>
      </div>

      {/* Animated scan bar — shown only while scanning */}
      {scanning && (
        <div className="h-0.5 bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
          <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-500 to-transparent animate-scan" />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/taskpane/components/TopBar.tsx
git commit -m "feat(ui): rewrite TopBar as merged header with inline stat counts and scan bar"
```

---

## Task 5: TabBar

**Files:**
- Modify: `src/taskpane/components/TabBar.tsx`

- [ ] **Step 1: Update classes in `src/taskpane/components/TabBar.tsx`**

Replace the full file:

```tsx
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import type { Issue } from '../types';

export type ActiveTab = 'all' | Issue['type'];

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'skill', label: 'Skills' },
  { id: 'format', label: 'Format' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'duplicate', label: 'Dupes' },
  { id: 'length', label: 'Length' },
  { id: 'link', label: 'Links' },
];

interface TabBarProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

export default function TabBar({ activeTab, onChange }: TabBarProps) {
  const issues = useIssueStore(s => s.issues);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);

  const visible = issues.filter(
    issue => !ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))
  );

  function count(id: ActiveTab): number {
    return id === 'all' ? visible.length : visible.filter(i => i.type === id).length;
  }

  return (
    <div className="flex border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto scrollbar-hide shrink-0 bg-white dark:bg-zinc-900">
      {TABS.map(tab => {
        const n = count(tab.id);
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-1 px-2.5 py-[7px] text-[9px] whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              active
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                : 'border-transparent text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400'
            }`}
          >
            {tab.label}
            {n > 0 && (
              <span
                className={`text-[9px] font-medium ${
                  active
                    ? 'text-emerald-600'
                    : 'text-zinc-300 dark:text-zinc-700'
                }`}
              >
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/taskpane/components/TabBar.tsx
git commit -m "feat(ui): restyle TabBar with emerald active tab and zinc inactive"
```

---

## Task 6: IssueList

**Files:**
- Modify: `src/taskpane/components/IssueList.tsx`

The new IssueList is a flat list (no severity section headers) sorted errors → warnings → info, with airy `gap-5` spacing and an updated empty state.

- [ ] **Step 1: Rewrite `src/taskpane/components/IssueList.tsx`**

```tsx
import { CheckCircle } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import IssueCard from './IssueCard';
import type { Issue } from '../types';

interface IssueListProps {
  filterType: Issue['type'] | null;
}

export default function IssueList({ filterType }: IssueListProps) {
  const issues = useIssueStore(s => s.issues);
  const ignoreRules = useSettingsStore(s => s.ignoreRules);

  const visible = issues.filter(issue => {
    if (filterType && issue.type !== filterType) return false;
    if (ignoreRules.some(r => r.issueType === issue.type && issue.title.includes(r.value))) return false;
    return true;
  });

  if (visible.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 bg-white dark:bg-zinc-900">
        <div className="w-[42px] h-[42px] rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/40 flex items-center justify-center">
          <CheckCircle size={20} className="text-emerald-600 dark:text-emerald-400" />
        </div>
        <span className="text-[11px] font-semibold text-zinc-900 dark:text-white">All clear</span>
        <span className="text-[9px] text-zinc-400 dark:text-zinc-600">No issues found in this document</span>
      </div>
    );
  }

  // Sort: errors first, then warnings, then info
  const sorted = [
    ...visible.filter(i => i.severity === 'error'),
    ...visible.filter(i => i.severity === 'warning'),
    ...visible.filter(i => i.severity === 'info'),
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-zinc-900">
      <div className="flex flex-col gap-5 px-3 py-3">
        {sorted.map(issue => (
          <IssueCard key={issue.id} issue={issue} />
        ))}
      </div>
      <div className="h-3" />
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/taskpane/components/IssueList.tsx
git commit -m "feat(ui): flatten IssueList, update empty state, airy gap-5 spacing"
```

---

## Task 7: IssueCard

**Files:**
- Modify: `src/taskpane/components/IssueCard.tsx`

This is the most class-heavy change. Key differences from current: remove the severity dot, update card bg and border colors for both modes, tinted bg when highlighted, updated fix-row and context menu colors.

- [ ] **Step 1: Rewrite `src/taskpane/components/IssueCard.tsx`**

```tsx
import { useState } from 'react';
import { ChevronLeft, ChevronRight, X, MoreHorizontal } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  highlightOccurrences,
  clearHighlights,
  scrollToOccurrence,
  fixOccurrence,
  fixAllOccurrences,
} from '../office/writer';
import type { Issue } from '../types';

const SEVERITY_BORDER: Record<Issue['severity'], string> = {
  error: 'border-l-red-500 dark:border-l-red-400',
  warning: 'border-l-amber-500 dark:border-l-amber-400',
  info: 'border-l-blue-500 dark:border-l-blue-400',
};

const HIGHLIGHTED_BG: Record<Issue['severity'], string> = {
  error: 'bg-red-50 dark:bg-red-950/40',
  warning: 'bg-amber-50 dark:bg-amber-950/40',
  info: 'bg-blue-50 dark:bg-blue-950/40',
};

interface IssueCardProps {
  issue: Issue;
}

export default function IssueCard({ issue }: IssueCardProps) {
  const dismiss = useIssueStore(s => s.dismissIssue);
  const addIgnoreRule = useSettingsStore(s => s.addIgnoreRule);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [highlighted, setHighlighted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [locationQueue, setLocationQueue] = useState<string[]>(issue.locations ?? []);

  const canNavigate = !!issue.searchText;
  const canFix = !!(issue.searchText && issue.replacement);

  async function handleCardClick() {
    if (!issue.searchText) return;
    if (highlighted) {
      await scrollToOccurrence(issue.searchText, currentIndex);
      return;
    }
    const count = await highlightOccurrences(issue.searchText);
    if (count > 0) {
      setTotal(count);
      setCurrentIndex(0);
      setHighlighted(true);
      await scrollToOccurrence(issue.searchText, 0);
    }
  }

  async function handlePrev() {
    if (!issue.searchText) return;
    const prev = (currentIndex - 1 + total) % total;
    setCurrentIndex(prev);
    await scrollToOccurrence(issue.searchText, prev);
  }

  async function handleNext() {
    if (!issue.searchText) return;
    const next = (currentIndex + 1) % total;
    setCurrentIndex(next);
    await scrollToOccurrence(issue.searchText, next);
  }

  async function handleFixOne() {
    if (!issue.searchText || !issue.replacement) return;
    setFixing(true);
    try {
      const newTotal = total - 1;
      if (newTotal === 0) {
        await fixOccurrence(issue.searchText, issue.replacement, currentIndex);
        setHighlighted(false);
        dismiss(issue.id);
      } else {
        const nextIndex = Math.min(currentIndex, newTotal - 1);
        setTotal(newTotal);
        setCurrentIndex(nextIndex);
        setLocationQueue(q => q.filter((_, i) => i !== currentIndex));
        await fixOccurrence(issue.searchText, issue.replacement, currentIndex, nextIndex);
      }
    } finally {
      setFixing(false);
    }
  }

  async function handleFixAll() {
    if (!issue.searchText || !issue.replacement) return;
    setFixing(true);
    try {
      await fixAllOccurrences(issue.searchText, issue.replacement);
      await clearHighlights(issue.replacement);
      setHighlighted(false);
      dismiss(issue.id);
    } finally {
      setFixing(false);
    }
  }

  async function handleDismiss() {
    if (highlighted && issue.searchText) {
      await clearHighlights(issue.searchText);
    }
    dismiss(issue.id);
  }

  function handleAlwaysIgnore() {
    if (highlighted && issue.searchText) {
      clearHighlights(issue.searchText);
    }
    addIgnoreRule({
      id: crypto.randomUUID(),
      issueType: issue.type,
      value: issue.title,
      addedAt: new Date().toISOString(),
    });
    dismiss(issue.id);
    setMenuOpen(false);
  }

  const cardBg = highlighted ? HIGHLIGHTED_BG[issue.severity] : 'bg-zinc-100 dark:bg-zinc-800';

  return (
    <div
      className={`border-l-2 rounded-r-md relative ${SEVERITY_BORDER[issue.severity]} ${cardBg}`}
    >
      <div className="flex justify-between items-start gap-2 p-2.5">
        <div
          className={`flex items-start gap-2 flex-1 min-w-0 ${issue.searchText ? 'cursor-pointer' : ''}`}
          onClick={handleCardClick}
        >
          <div className="min-w-0">
            <div className="font-semibold text-zinc-900 dark:text-white text-[10px] leading-snug">
              {issue.title}
            </div>
            {issue.description && (
              <div className="text-zinc-500 text-[9px] mt-0.5 leading-snug">
                {issue.description}
              </div>
            )}
            <div className="text-zinc-400 dark:text-zinc-600 text-[8px] mt-1 italic">
              {locationQueue[currentIndex] ?? issue.location}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={handleDismiss}
            className="w-[18px] h-[18px] flex items-center justify-center rounded text-zinc-300 dark:text-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 transition-colors"
            aria-label="Dismiss"
          >
            <X size={11} />
          </button>
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="w-[18px] h-[18px] flex items-center justify-center rounded text-zinc-300 dark:text-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 transition-colors"
            aria-label="More options"
          >
            <MoreHorizontal size={11} />
          </button>
        </div>
      </div>

      {highlighted && canNavigate && total > 0 && (
        <div className="flex items-center gap-1 mx-2.5 mb-2.5 pt-[7px] border-t border-zinc-200 dark:border-zinc-700">
          <div className="flex items-center gap-0.5">
            <button
              onClick={handlePrev}
              className="w-[18px] h-[18px] flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-medium tabular-nums px-1">
              {currentIndex + 1}/{total}
            </span>
            <button
              onClick={handleNext}
              className="w-[18px] h-[18px] flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
              aria-label="Next"
            >
              <ChevronRight size={13} />
            </button>
          </div>
          {canFix && (
            <div className="flex gap-1 ml-auto">
              <button
                onClick={handleFixOne}
                disabled={fixing}
                className="text-[9px] font-semibold bg-emerald-600 text-white px-2.5 py-1 rounded hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                Fix
              </button>
              <button
                onClick={handleFixAll}
                disabled={fixing}
                className="text-[9px] font-semibold bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 px-2.5 py-1 rounded hover:bg-zinc-300 dark:hover:bg-zinc-600 disabled:opacity-50 transition-colors"
              >
                Fix all
              </button>
            </div>
          )}
        </div>
      )}

      {menuOpen && (
        <div className="absolute right-2 top-8 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl z-10 py-1 min-w-max">
          <button
            onClick={handleAlwaysIgnore}
            className="block w-full text-left px-3 py-1.5 text-[10px] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            Always ignore this
          </button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/taskpane/components/IssueCard.tsx
git commit -m "feat(ui): restyle IssueCard — remove severity dot, emerald fix button, dual-mode colors"
```

---

## Task 8: ScanModal

**Files:**
- Modify: `src/taskpane/components/ScanModal.tsx`

- [ ] **Step 1: Rewrite `src/taskpane/components/ScanModal.tsx`**

```tsx
import { Shield } from 'lucide-react';

interface ScanModalProps {
  onScan: () => void;
  onDismiss: () => void;
}

export default function ScanModal({ onScan, onDismiss }: ScanModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-2xl p-5 w-full max-w-[240px]">
        <div className="flex flex-col items-center text-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/30 flex items-center justify-center">
            <Shield size={20} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-white text-[12px]">
              Resume detected
            </h2>
            <p className="text-zinc-500 text-[10px] mt-1 leading-relaxed">
              Run a full consistency scan on this document?
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onDismiss}
            className="flex-1 px-3 py-2 text-[10px] font-semibold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-600 transition-colors"
          >
            Not now
          </button>
          <button
            onClick={onScan}
            className="flex-1 px-3 py-2 text-[10px] font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
          >
            Scan now
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/taskpane/components/ScanModal.tsx
git commit -m "feat(ui): restyle ScanModal with emerald icon and dual-mode colors"
```

---

## Task 9: Settings panels

**Files:**
- Modify: `src/taskpane/components/Settings/SettingsPanel.tsx`
- Modify: `src/taskpane/components/Settings/GeneralSettings.tsx`
- Modify: `src/taskpane/components/Settings/DictionaryPanel.tsx`
- Modify: `src/taskpane/components/Settings/IgnoredRulesPanel.tsx`

- [ ] **Step 1: Restyle `SettingsPanel.tsx`**

```tsx
import { useState } from 'react';
import GeneralSettings from './GeneralSettings';
import DictionaryPanel from './DictionaryPanel';
import IgnoredRulesPanel from './IgnoredRulesPanel';

type SettingsTab = 'general' | 'dictionary' | 'ignored';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'dictionary', label: 'Dictionary' },
  { id: 'ignored', label: 'Ignored Rules' },
];

export function SettingsPanel() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-white dark:bg-zinc-900">
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 shrink-0 bg-white dark:bg-zinc-900 overflow-x-auto scrollbar-hide">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-[7px] text-[9px] whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                : 'border-transparent text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'general' && <GeneralSettings />}
        {activeTab === 'dictionary' && <DictionaryPanel />}
        {activeTab === 'ignored' && <IgnoredRulesPanel />}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Restyle `GeneralSettings.tsx` and add Appearance control**

```tsx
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
    </div>
  );
}
```

- [ ] **Step 3: Restyle `DictionaryPanel.tsx`**

```tsx
import { useState } from 'react';
import { Pencil, Trash2, Check, X, Plus } from 'lucide-react';
import { useDictStore } from '../../store/useDictStore';
import { normalise } from '../../utils';

export default function DictionaryPanel() {
  const { entries, addEntry, removeEntry, updateEntry } = useDictStore();
  const [newSkill, setNewSkill] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  function handleAdd() {
    const canonical = newSkill.trim();
    if (!canonical) return;
    addEntry({
      id: crypto.randomUUID(),
      canonical,
      normalised: normalise(canonical),
      addedAt: new Date().toISOString(),
    });
    setNewSkill('');
  }

  function handleSaveEdit(id: string) {
    const canonical = editValue.trim();
    if (canonical) updateEntry(id, canonical);
    setEditId(null);
  }

  return (
    <div className="px-3 py-3 space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={newSkill}
          onChange={e => setNewSkill(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Add custom skill…"
          className="flex-1 text-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 rounded px-3 py-2 focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={handleAdd}
          className="flex items-center justify-center bg-emerald-600 text-white p-2 rounded hover:bg-emerald-700 transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="text-[9px] text-zinc-400 dark:text-zinc-600 text-center py-4">
          No custom entries yet.
        </p>
      ) : (
        <ul className="space-y-1">
          {entries.map(entry => (
            <li
              key={entry.id}
              className="flex items-center gap-2 py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
            >
              {editId === entry.id ? (
                <>
                  <input
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSaveEdit(entry.id)}
                    className="flex-1 text-[10px] bg-zinc-100 dark:bg-zinc-800 border border-emerald-500 text-zinc-900 dark:text-white rounded px-2 py-1 focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEdit(entry.id)}
                    className="text-emerald-500 hover:text-emerald-600 p-1"
                  >
                    <Check size={12} />
                  </button>
                  <button
                    onClick={() => setEditId(null)}
                    className="text-zinc-400 hover:text-zinc-600 p-1"
                  >
                    <X size={12} />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-[10px] font-medium text-zinc-900 dark:text-white">
                    {entry.canonical}
                  </span>
                  <button
                    onClick={() => { setEditId(entry.id); setEditValue(entry.canonical); }}
                    className="text-zinc-300 dark:text-zinc-600 hover:text-zinc-500 dark:hover:text-zinc-400 p-1 transition-colors"
                  >
                    <Pencil size={11} />
                  </button>
                  <button
                    onClick={() => removeEntry(entry.id)}
                    className="text-zinc-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 p-1 transition-colors"
                  >
                    <Trash2 size={11} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Restyle `IgnoredRulesPanel.tsx`**

```tsx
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
```

- [ ] **Step 5: Verify typecheck and lint pass**

```bash
npm run typecheck && npm run lint
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/taskpane/components/Settings/
git commit -m "feat(ui): restyle Settings panels — emerald toggles, theme selector, dual-mode colors"
```

---

## Task 10: Final build verification

- [ ] **Step 1: Run a production build**

```bash
npm run build
```

Expected: build completes with no errors. Warnings about bundle size are acceptable.

- [ ] **Step 2: Visually verify in Word**

Sideload the add-in (`npm run dev` → Insert → Add-ins → Upload My Add-in → `manifest.xml`) and confirm:

- Font is Geist (not system-ui)
- Header is a single row with name/status left, stat counts right
- Active tab has emerald underline
- Issue cards are dark (zinc-800) with colored left border, no severity dot
- Fix button is emerald
- ScanModal has emerald Shield icon and emerald "Scan now" button
- Settings toggles are emerald when on
- Theme segmented control in Settings changes the pane between light/dark
- At narrow pane width (~200px), header stat labels (`err`/`warn`/`info`) hide; numbers stay

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat(ui): complete UI redesign — Geist, dark studio, emerald accent, merged header"
```

---

## Self-Review

**Spec coverage check:**

| Spec requirement | Task |
|---|---|
| Geist font | Task 1 |
| `darkMode: 'class'` already set | ✓ pre-existing |
| Scan-bar animation | Task 1 (tailwind keyframe) + Task 4 (TopBar) |
| `theme` field in Settings | Task 2 |
| System preference detection + manual override | Task 2 (App.tsx) + Task 9 (GeneralSettings) |
| App shell bg classes | Task 2 |
| Sidebar bg class | Task 3 |
| SummaryRow deleted | Task 3 |
| Merged header with inline counts | Task 4 |
| Stat labels hidden at <260px | Task 4 |
| TabBar emerald active tab | Task 5 |
| IssueList flat list + airy gap-5 | Task 6 |
| IssueList empty state | Task 6 |
| IssueCard severity dot removed | Task 7 |
| IssueCard tinted bg when highlighted | Task 7 |
| IssueCard dual-mode colors | Task 7 |
| Fix button emerald | Task 7 |
| ScanModal dual-mode colors | Task 8 |
| Settings tab bar restyle | Task 9 |
| Toggle color → emerald | Task 9 |
| Theme segmented control | Task 9 |
| DictionaryPanel restyle | Task 9 |
| IgnoredRulesPanel restyle | Task 9 |
| Responsiveness (tabs scroll, header collapses) | Task 4 + Task 5 (overflow-x-auto already present) |
| NewSkillPopup — out of scope | ✓ not touched |

No gaps found.
