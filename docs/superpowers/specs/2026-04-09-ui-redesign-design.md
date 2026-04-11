# Resume Guard — UI Redesign Design Spec

**Date:** 2026-04-09
**Status:** Approved

---

## Summary

Redesign the Resume Guard Word Add-in task pane (320px wide) with a modern, minimalist aesthetic supporting both **light and dark modes**. The dark mode uses a Dark Studio palette with emerald accents; the light mode uses a clean white base with the same emerald accents. All changes are purely visual — no engine logic, store, or Office.js code is touched.

---

## Design Decisions

### Dark mode tokens

| Token | Value |
|---|---|
| Base bg | `#18181b` (zinc-900) |
| Card / input bg | `#27272a` (zinc-800) |
| Border / hover bg | `#3f3f46` (zinc-700) |
| Muted text | `#71717a` (zinc-500) |
| Subtle text | `#52525b` (zinc-600) |

### Light mode tokens

| Token | Value |
|---|---|
| Base bg | `#ffffff` (white) |
| Card / input bg | `#f4f4f5` (zinc-100) |
| Border / hover bg | `#e4e4e7` (zinc-200) |
| Muted text | `#71717a` (zinc-500) |
| Subtle text | `#a1a1aa` (zinc-400) |

### Shared tokens (both modes)

| Token | Value |
|---|---|
| Accent primary | `#059669` (emerald-600) |
| Accent light | `#34d399` (emerald-400) |
| Error | `#ef4444` / dark: `#f87171` |
| Warning | `#f59e0b` / dark: `#fbbf24` |
| Info | `#3b82f6` / dark: `#60a5fa` |
| Corner radius — cards | 6px (`rounded-md`) right corners only; left is flat |
| Corner radius — buttons | 4px (`rounded`) |
| Corner radius — modal / panels | 10px (`rounded-xl`) |
| Font | **Geist** (`@fontsource/geist`) |
| Density | Airy — `gap-5` between cards, `py-2.5 px-3` card padding |

### Mode detection

Use Tailwind's `class` dark mode strategy (`darkMode: 'class'` in `tailwind.config.js`). The `dark` class is toggled on `<html>` by reading `window.matchMedia('(prefers-color-scheme: dark)')` on init and listening for changes. A manual override toggle in Settings can override the system preference (stored in `localStorage`).

---

## Component-by-component changes

### 1. TopBar + SummaryRow → Merged Header

**Current:** Two separate rows — TopBar (status dot + Watching badge + icons) and SummaryRow (3-col grid of stat tiles).

**New:** Single header row, `px-3 py-2.5`, `border-b border-zinc-200 dark:border-zinc-800`.

- **Left:** App name `"Resume Guard"` (`text-[11px] font-bold text-zinc-900 dark:text-white tracking-tight`) stacked above status (`text-[9px] text-emerald-600 dark:text-emerald-400 font-medium` with a `5px` solid emerald dot).
- **Right:** Inline stat counts — `3 err / 5 warn / 2 info` — each as `<num> <label>` pairs (`num`: `text-[13px] font-bold`, `label`: `text-[8px] text-zinc-400 dark:text-zinc-600`). Colors: error = `text-red-500 dark:text-red-400`, warning = `text-amber-500 dark:text-amber-400`, info = `text-blue-500 dark:text-blue-400`. Icon buttons: `22×22px`, `bg-zinc-100 dark:bg-zinc-800 rounded-[5px]`, hover `bg-zinc-200 dark:bg-zinc-700`.
- When `issues.length === 0`: show `0 issues` in `text-emerald-600 dark:text-emerald-400` instead of three separate counts.
- Scanning state: status text `"Scanning…"` in `text-zinc-400 dark:text-zinc-500`; rescan button `opacity-40`; 2px animated scan bar (`bg-zinc-100 dark:bg-zinc-800`, fill `via-emerald-500`) directly below the header.

**Files changed:** `TopBar.tsx` (restructured JSX), `SummaryRow.tsx` (deleted — logic absorbed into `TopBar.tsx` or inlined in `Sidebar.tsx`).

### 2. TabBar

- Background: `bg-white dark:bg-zinc-900`.
- Active tab: `text-emerald-600 dark:text-emerald-400 font-bold border-b-2 border-emerald-600 dark:border-emerald-600`, `margin-bottom: -1px`.
- Inactive tab: `text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400`.
- Count badges: active = `text-emerald-600`, inactive = `text-zinc-300 dark:text-zinc-700`. Hidden when count is 0.
- Padding: `px-2.5 py-[7px]`.

**Files changed:** `TabBar.tsx`.

### 3. IssueCard

- Outer wrapper: remove `mb-2`; gaps handled by `IssueList` (`flex flex-col gap-5`).
- Card bg: `bg-zinc-100 dark:bg-zinc-800 rounded-r-md` (right corners 6px, left flat).
- Left border: `border-l-2` — `border-red-500 dark:border-red-400` / `border-amber-500 dark:border-amber-400` / `border-blue-500 dark:border-blue-400`.
- Highlighted (active) card: `bg-red-50 dark:bg-red-950/40` / `bg-amber-50 dark:bg-amber-950/40` / `bg-blue-50 dark:bg-blue-950/40`.
- Title: `text-[10px] font-semibold text-zinc-900 dark:text-white`.
- Description: `text-[9px] text-zinc-500`.
- Location: `text-[8px] text-zinc-400 dark:text-zinc-600 italic`.
- Dismiss `✕` and `⋯` buttons: `18×18px text-zinc-300 dark:text-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 rounded`.
- Severity dot: removed (border already communicates severity).
- Fix row (when highlighted):
  - Separator: `border-t border-zinc-200 dark:border-zinc-700 mt-[7px] pt-[7px]`.
  - Nav prev/next: `18×18px bg-zinc-200 dark:bg-zinc-700 rounded text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white`.
  - Count: `text-[9px] text-zinc-400 dark:text-zinc-500 font-medium tabular-nums px-1`.
  - Fix button: `bg-emerald-600 text-white text-[9px] font-semibold px-2.5 py-1 rounded hover:bg-emerald-700`.
  - Fix all button: `bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 text-[9px] font-semibold px-2.5 py-1 rounded hover:bg-zinc-300 dark:hover:bg-zinc-600`.
- Context menu: `bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl`.

**Files changed:** `IssueCard.tsx`.

### 4. IssueList

- Container: `flex flex-col gap-5 px-3 py-3 overflow-y-auto`.
- Empty state: emerald checkmark icon in `42×42px bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/40 rounded-full`, title `text-[11px] font-semibold text-zinc-900 dark:text-white`, subtitle `text-[9px] text-zinc-400 dark:text-zinc-600`.

**Files changed:** `IssueList.tsx`.

### 5. ScanModal

- Overlay: `bg-black/60 dark:bg-black/70`.
- Modal: `bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-2xl p-5 w-full max-w-[240px]`.
- Icon: `40×40px bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/30 rounded-full` with `Shield` icon `text-emerald-600 dark:text-emerald-400 size-5`.
- Title: `text-[12px] font-bold text-zinc-900 dark:text-white`.
- Description: `text-[10px] text-zinc-500 leading-relaxed`.
- "Not now": `bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 rounded-lg text-[10px] font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-600`.
- "Scan now": `bg-emerald-600 text-white rounded-lg text-[10px] font-semibold hover:bg-emerald-700`.

**Files changed:** `ScanModal.tsx`.

### 6. Settings panels

- Header row: same merged header structure but shows `"Settings"` as title (no stats), and a back arrow `←` icon button instead of rescan + gear.
- Section labels: `text-[8px] font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-widest px-3 py-2`.
- Rows: `flex justify-between items-center px-3 py-2.5 border-b border-zinc-100 dark:border-zinc-800`.
- Toggle on: `bg-emerald-600`; toggle off: `bg-zinc-200 dark:bg-zinc-700`.
- Dictionary / Ignored rules items: `text-[10px] font-medium text-zinc-900 dark:text-white` primary, `text-[8px] text-zinc-400 dark:text-zinc-600` secondary. Remove button: `text-[9px] text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400`.

**Files changed:** `SettingsPanel.tsx`, `GeneralSettings.tsx`, `DictionaryPanel.tsx`, `IgnoredRulesPanel.tsx`.

### 7. Sidebar shell

- Root: `bg-white dark:bg-zinc-900 flex flex-col flex-1 overflow-hidden relative`.
- No changes to component composition — `showSettings` toggle, `activeTab` state, etc. stay identical.

**Files changed:** `Sidebar.tsx` (bg class only).

---

## Font loading

Add `@fontsource/geist` as a dev dependency (no external network call at runtime in Word):

```bash
npm install @fontsource/geist
```

Import in `index.tsx`:

```ts
import '@fontsource/geist/400.css';
import '@fontsource/geist/500.css';
import '@fontsource/geist/600.css';
import '@fontsource/geist/700.css';
```

Set in `index.css` (or Tailwind config):

```css
html, body { font-family: 'Geist', system-ui, sans-serif; }
```

---

## Tailwind config additions

- Set `darkMode: 'class'` in `tailwind.config.js`.
- The emerald, red, amber, blue, zinc scales are all built-in Tailwind — no custom color tokens needed.

---

## Responsiveness

The Word task pane can be resized by the user (minimum ~200px, typical 320px, can be wider). The layout must adapt gracefully:

### TabBar overflow
- Already uses `overflow-x-auto scrollbar-hide` — keep this. At narrow widths tabs scroll horizontally rather than wrapping or truncating.

### Merged header
- At widths below ~260px the inline stat counts (`3 err / 5 warn / 2 info`) may crowd the right side. Use `min-w-0 shrink` on the stats group and hide the `err/warn/info` labels below 260px with a `[@media(max-width:260px)]:hidden` class, showing only the numbers.
- App name truncates with `truncate` if needed.

### Issue cards
- Cards are full-width block elements — they naturally fill whatever width is available. No change needed.
- Description text uses `leading-snug` and wraps naturally. No max-width cap.

### Scan modal
- `max-w-[240px] w-full mx-auto` — already constrained. Centers in any pane width.

### Settings rows
- Full-width `flex justify-between` — already fluid. No change needed.

### Minimum supported pane width: 200px
At 200px the header collapses to name + status dot only (stats hidden), and tabs scroll. Everything else flows naturally.

---

## What does NOT change

- Component file names and imports
- All engine files (`engine/`)
- All store files (`store/`)
- All Office.js files (`office/`)
- `types.ts`
- Manifest, build config, linting rules
- `NewSkillPopup.tsx` (not reviewed; keep existing styles, update colors to match palette as a follow-up)

---

## Removed

- `SummaryRow.tsx` — stat counts move inline into the merged header. Delete after header is updated.

---

## Open questions (non-blocking)

- `NewSkillPopup.tsx` — not in scope for this redesign. Update colors to match in a follow-up.
- Dark mode toggle in Settings (manual override of system preference) — `useSettingsStore` will need a `theme: 'system' | 'dark' | 'light'` field added. Scope this into the implementation plan.
