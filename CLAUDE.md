# Resume Guard — Claude Code Instructions

This file is read automatically by Claude Code in VS Code (and the CLI) when opened
from this repo root. It contains the full project spec, architecture, and coding rules.
No other context file is needed.

---

## Project summary

Resume Guard is a **Microsoft Word Add-in** (Office.js task pane sidebar) that checks
resumes for consistency issues in real time — skill spelling, timeline problems, formatting
deviations, duplicate bullets, and broken links. It runs entirely inside Word with no file
upload and no internet requirement for core checks.

---

## Core constraints

- **Platform:** Microsoft Word Add-in (Office.js API), task pane sidebar, ~320px wide
- **Stack:** TypeScript + React 18 + Tailwind CSS + Vite
- **English-only:** All parsing, pattern detection, and dictionary logic targets English resumes only
- **Offline-first:** All v1 checks run locally. No external calls except link validation (URLs only, no document content leaves the machine)
- **No LLM in v1:** Every check is deterministic — rules, regex, string similarity, Office.js formatting API
- **User in control:** Every suggestion can be dismissed (session) or permanently ignored. Every fix is undoable via a single Ctrl+Z using Word's native undo stack
- **Manifest:** Office Add-in XML manifest v1.3

---

## Commands

```bash
npm run dev        # Start Vite dev server + sideload add-in in Word
npm run build      # Production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

To sideload during development:
1. Run `npm run dev`
2. In Word → Insert → Add-ins → Upload My Add-in → select `manifest.xml`

---

## Full V1 feature list

### 1. Skill spelling consistency
- Cross-document check: same skill written differently across sections is flagged
- Canonical validation: checked against bundled JSON dictionary (~200KB)
- User dictionary: add / edit / delete custom entries, stored in localStorage
- New skill pop-up: non-blocking sidebar prompt when unknown skill token detected; suggests canonical spelling if Levenshtein similarity > 80%
- Ignore rule: user can permanently suppress a specific flag via "Always ignore this"

### 2. Timeline validation
- Reverse-chronological order check within Experience / Projects sections
- Overlap detection between concurrent roles (warning not error — contract work is valid)
- Date formats handled: "January 2022", "Jan 2022", "01/2022", "2022", "Present", "Current"
- Uses chrono-node for parsing

### 3. Formatting pattern detection (pattern-based, no hardcoded style rules)
- Section title consistency: detect modal format (e.g. ALL CAPS + Bold), flag deviations
- Role title font style consistency across experience entries
- Company summary font style consistency
- Company location format consistency (e.g. "City, ST" vs "City")
- Date format: full month vs abbreviated month, and date font style

### 4. Duplicate bullet point detection
- Exact duplicates → error
- Near-duplicates (Levenshtein similarity > 85%) → warning
- Covers Experience + Projects sections

### 5. Bullet point length
- Hard cap: > 30 words → warning regardless of context
- Consistency rule: if 80%+ of bullets in a section are ≤ 20 words, flag any bullet > 25 words

### 6. Hyperlink validation
- Parallel fetch with 5-second timeout
- HTTP 4xx / 5xx / DNS failure → error
- HTTP 3xx redirects followed automatically; final URL reported
- Known login-wall domains (LinkedIn, GitHub private repos) → info note, not error

### 7. Scan trigger & permissions
- On open: modal prompt "Scan now / Not now"
- Trusted directory setting: auto-scan without prompt (path stored in localStorage)

### 8. Live scan while editing
- Office.js `onChanged` listener on document body
- Debounced 1.5 seconds after last change
- Section-scoped re-scan only (not full document)

### 9. Ignore / dismiss
- Session dismiss: × button on issue card, removes from list, no document change
- Permanent ignore: "Always ignore this" in issue ⋯ action menu, stored in localStorage
- Ignore list visible and fully reversible in Settings → Ignored Rules panel

### 10. Fix undo
- Every fix wrapped in its own `Word.run()` context — gives each fix a discrete undo entry
- Participates in Word's native undo stack — single Ctrl+Z reverts one fix
- No custom undo implementation needed

---

## Project file structure

```
resume-guard/
├── manifest.xml
├── CLAUDE.md
├── src/
│   └── taskpane/
│       ├── index.tsx                        # React entry point
│       ├── App.tsx                          # Root: Office.js init + ScanModal
│       ├── types.ts                         # All shared interfaces
│       ├── components/
│       │   ├── Sidebar.tsx
│       │   ├── TopBar.tsx
│       │   ├── SummaryRow.tsx
│       │   ├── TabBar.tsx
│       │   ├── IssueList.tsx
│       │   ├── IssueCard.tsx
│       │   ├── NewSkillPopup.tsx
│       │   ├── ScanModal.tsx
│       │   └── Settings/
│       │       ├── SettingsPanel.tsx
│       │       ├── GeneralSettings.tsx
│       │       ├── DictionaryPanel.tsx
│       │       └── IgnoredRulesPanel.tsx
│       ├── engine/
│       │   ├── index.ts
│       │   ├── skillsChecker.ts
│       │   ├── timelineChecker.ts
│       │   ├── formatChecker.ts
│       │   ├── duplicateChecker.ts
│       │   ├── lengthChecker.ts
│       │   └── linkChecker.ts
│       ├── store/
│       │   ├── useIssueStore.ts
│       │   ├── useDictStore.ts
│       │   └── useSettingsStore.ts
│       ├── office/
│       │   ├── reader.ts
│       │   ├── writer.ts
│       │   └── watcher.ts
│       └── data/
│           └── canonical-skills.json
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## Key TypeScript interfaces (all defined in src/taskpane/types.ts)

```typescript
interface Issue {
  id: string;
  type: 'skill' | 'timeline' | 'format' | 'duplicate' | 'length' | 'link';
  severity: 'error' | 'warning' | 'info';
  title: string;
  description: string;
  location: string;
  fix?: () => Promise<void>;
}

interface DictEntry {
  id: string;
  normalised: string;   // lookup key: lowercase, stripped punctuation
  canonical: string;    // display form e.g. "JavaScript"
  addedAt: string;
}

interface IgnoreRule {
  id: string;
  issueType: Issue['type'];
  value: string;
  addedAt: string;
}

interface Settings {
  autoScanDirs: string[];
  liveScanEnabled: boolean;
  officialSpellingsEnabled: boolean;
  linkValidationEnabled: boolean;
  showPassedChecks: boolean;
}
```

---

## Normalisation function (used everywhere for skill matching)

```typescript
// "Node.js" → "nodejs", "ReactJS" → "reactjs", "Postgres" → "postgres"
function normalise(skill: string): string {
  return skill.toLowerCase().replace(/[\s.\-_]/g, '');
}
```

---

## Coding rules — always follow these

- **Office.js reads** only go through `office/reader.ts`
- **Office.js writes** only go through `office/writer.ts`
- **Each fix is its own `Word.run()` call** — never batch multiple fixes; preserves discrete undo entries
- **Engine files are pure** — receive plain data, return `Issue[]`, never import from `office/`
- **State is Zustand** — no Redux, no React Context for global state
- **No `any` types** — strict TypeScript throughout
- **Tailwind only** for styling
- **Always `load()` then `await context.sync()`** before reading any Office.js property

---

## Office.js gotchas

- Forgetting to `load()` before reading is the #1 runtime error
- `paragraph.font` = paragraph-level formatting; use `paragraph.getTextRanges()` for run-level
- The add-in runs in an iframe — localStorage is scoped to the add-in origin, not the document
- `onChanged` fires very frequently — always debounce before triggering re-scan

---

## What is NOT in v1

- No LLM / AI (deferred to v3)
- No grammar checking (Word does this natively)
- No multi-language support (English only)
- No cloud sync (localStorage only)
- No bulk fix (individual fixes only, to preserve undo granularity)
- No Google Docs / LibreOffice support

