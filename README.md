# Resume Guard

A Microsoft Word Add-in that checks your resume for consistency issues in real time — without leaving Word, without uploading your file, and without an internet connection.

---

## What is this?

Resume Guard runs as a task pane sidebar inside Microsoft Word. It performs deterministic, rule-based analysis on your open document and flags problems across six categories: skill spelling, timeline ordering, formatting consistency, duplicate bullets, bullet length, and broken links.

Every fix is one-click and undoable via Ctrl+Z. Every flag can be dismissed for the session or permanently ignored.

![Resume Guard in action](docs/Resume_Guard.png?v=2)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Platform | Microsoft Word Add-in (Office.js API, manifest v1.3) |
| UI | React 18 + Tailwind CSS |
| Language | TypeScript (strict) |
| Build | Vite |
| State | Zustand |
| NLP | compromise |
| Date parsing | chrono-node |

All checks are deterministic — no LLM, no external API calls (except link validation, which sends only URLs, never document content).

---

## Features

### Skill Spelling Consistency
- Flags the same skill written differently across sections (e.g. `NodeJS` vs `Node.js`)
- Validates against a bundled canonical dictionary (~200KB)
- Suggests the canonical spelling when Levenshtein similarity > 80%
- User dictionary: add, edit, and delete custom entries stored in localStorage
- Any flag can be permanently suppressed via "Always ignore this"

### Timeline Validation
- Checks reverse-chronological ordering within Experience and Projects sections
- Detects overlapping date ranges between roles (warning, not error — contract work is valid)
- Handles multiple date formats: `January 2022`, `Jan 2022`, `01/2022`, `2022`, `Present`, `Current`

### Formatting Consistency
- **Font family** — flags any paragraph deviating from the document modal; catches mixed fonts within a single paragraph
- **Font size** — body and contact line must share a consistent size; character-level size deviations are caught
- **Bold** — permitted only on the name, section titles, and entry headers (role/project/university lines); flags unexpected bold anywhere else, including a single bolded word inside a bullet
- **Italic** — flagged unconditionally across the entire document
- **Section title style** — all section headings must share the same font signature
- **Date format** — full month names (`January`) vs abbreviated (`Jan`) must be consistent
- **Period consistency** — bullet and summary lines must consistently end with or without a period
- **Location format** — state abbreviations (`NY` vs `New York`), missing states, and inconsistent country names are flagged

### Duplicate Bullet Detection
- Exact duplicates flagged as errors
- Near-duplicates (Levenshtein similarity > 85%) flagged as warnings
- Covers Experience and Projects sections

### Bullet Length
- Bullets over 30 words are flagged regardless of context
- If 80%+ of bullets in a section are ≤ 20 words, any bullet over 25 words is also flagged

### Hyperlink Validation
- Parallel fetch with 5-second timeout
- HTTP 4xx / 5xx / DNS failure → error
- Redirects followed automatically; final URL reported
- Known login-wall domains (LinkedIn, private GitHub repos) → info note, not error

### Live Scan
- Re-scans automatically as you type, debounced at 1.5 seconds
- Section-scoped — only the changed section is re-analysed

---

## Planned (v3)

- AI-powered suggestions via LLM integration for impact, phrasing, and tailoring advice

---

## How to Use

### Requirements
- Microsoft Word (desktop, Windows or Mac)
- Node.js 18+

### Development

```bash
npm install
npm run dev
```

Then in Word: **Insert → Add-ins → Upload My Add-in** → select `manifest.xml`

### Other Commands

```bash
npm run build      # Production build
npm run lint       # ESLint
npm run typecheck  # Type check without emitting
```

### In Word

1. Open any resume document
2. Resume Guard will prompt to scan on open — click **Scan now**
3. Issues appear grouped by severity in the sidebar
4. Click an issue to see details; use the action menu (`⋯`) to apply a fix or permanently ignore it
5. Enable **Live Scan** in Settings to re-scan automatically as you edit
6. Manage your custom skill dictionary and ignored rules in the **Settings** panel
