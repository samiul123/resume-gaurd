import type { Issue, IgnoreRule, ParsedDocument, ParsedParagraph } from '../types';
import { issueId } from '../utils';
import { classifyLocation, staticLocationResolver } from './locationResolver';
import nlp from 'compromise';

interface FontSignature {
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  isAllCaps: boolean;
  fontSize: number | null;
  fontName: string | null;
  alignment: string;
}

// Section titles may derive bold/size from a Word paragraph style rather than direct
// character formatting, so p.font.bold returns null (→ false) even when the title
// renders bold.  Including styleName catches style-level deviations too.
interface TitleSignature extends FontSignature {
  styleName: string;
}

function sig(p: ParsedParagraph): FontSignature {
  return {
    isBold: p.isBold,
    isItalic: p.isItalic,
    isUnderline: p.isUnderline,
    isAllCaps: p.isAllCaps,
    fontSize: p.fontSize,
    fontName: p.fontName,
    alignment: p.alignment,
  };
}

function titleSig(p: ParsedParagraph): TitleSignature {
  return { ...sig(p), styleName: p.styleName };
}

function sigsEqual(a: FontSignature, b: FontSignature): boolean {
  return (
    a.isBold === b.isBold &&
    a.isItalic === b.isItalic &&
    a.isUnderline === b.isUnderline &&
    a.isAllCaps === b.isAllCaps &&
    a.fontSize === b.fontSize &&
    a.fontName === b.fontName &&
    a.alignment === b.alignment
  );
}

function titleSigsEqual(a: TitleSignature, b: TitleSignature): boolean {
  return sigsEqual(a, b) && a.styleName === b.styleName;
}

/** Produces a human-readable list of what differs, e.g. "bold (regular vs bold), size (11pt vs 12pt)". */
function describeDiff(actual: FontSignature, expected: FontSignature): string {
  const parts: string[] = [];

  if (actual.isBold !== expected.isBold)
    parts.push(`weight (${actual.isBold ? 'bold' : 'regular'} vs ${expected.isBold ? 'bold' : 'regular'})`);

  if (actual.isItalic !== expected.isItalic)
    parts.push(`style (${actual.isItalic ? 'italic' : 'non-italic'} vs ${expected.isItalic ? 'italic' : 'non-italic'})`);

  if (actual.isUnderline !== expected.isUnderline)
    parts.push(`underline (${actual.isUnderline ? 'underlined' : 'not underlined'} vs ${expected.isUnderline ? 'underlined' : 'not underlined'})`);

  if (actual.isAllCaps !== expected.isAllCaps)
    parts.push(`caps (${actual.isAllCaps ? 'all caps' : 'mixed case'} vs ${expected.isAllCaps ? 'all caps' : 'mixed case'})`);

  if (actual.fontSize !== expected.fontSize && actual.fontSize !== null && expected.fontSize !== null)
    parts.push(`size (${actual.fontSize}pt vs ${expected.fontSize}pt)`);

  if (actual.fontName !== expected.fontName && actual.fontName && expected.fontName)
    parts.push(`font ('${actual.fontName}' vs '${expected.fontName}')`);

  if (actual.alignment !== expected.alignment)
    parts.push(`alignment (${actual.alignment} vs ${expected.alignment})`);

  return parts.length > 0 ? parts.join(', ') : 'unknown property';
}

function describeTitleDiff(actual: TitleSignature, expected: TitleSignature): string {
  const base = describeDiff(actual, expected);
  if (actual.styleName !== expected.styleName) {
    const styleNote = `paragraph style ('${actual.styleName}' vs '${expected.styleName}')`;
    return base !== 'unknown property' ? `${base}, ${styleNote}` : styleNote;
  }
  return base;
}

function modal<T>(sigs: T[]): T | null {
  if (sigs.length === 0) return null;
  const counts = new Map<string, { s: T; n: number }>();
  for (const s of sigs) {
    const k = JSON.stringify(s);
    const entry = counts.get(k) ?? { s, n: 0 };
    entry.n++;
    counts.set(k, entry);
  }
  let best: T | null = null;
  let max = 0;
  for (const { s, n } of counts.values()) {
    if (n > max) { max = n; best = s; }
  }
  return best;
}

const BULLET_START = /^[•\-–—*]\s/;
// "May" is the same in full and abbreviated form — excluded from the abbreviated regex
// to avoid ambiguity; it will still be caught if it appears alongside other abbreviated months.
const FULL_MONTH_RE = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/;
const ABBR_MONTH_RE = /\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/;

function isBullet(p: ParsedParagraph): boolean {
  return BULLET_START.test(p.text) || p.styleName.toLowerCase().includes('list');
}

function isEntryHeader(p: ParsedParagraph): boolean {
  return p.isBold && !isBullet(p) && p.text.length > 0;
}

function preview(text: string, len = 60): string {
  return `"${text.slice(0, len)}${text.length > len ? '…' : ''}"`;
}

// ── 1. Section title font style consistency ────────────────────────────────

function checkSectionTitleStyle(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  const titleParas = doc.sections
    .map(s => doc.paragraphs.find(p => p.index === s.titleIndex))
    .filter((p): p is ParsedParagraph => p !== undefined);

  if (titleParas.length < 2) return issues;

  const titleModal = modal(titleParas.map(titleSig));
  if (!titleModal) return issues;

  for (const p of titleParas) {
    const ts = titleSig(p);
    if (!titleSigsEqual(ts, titleModal)) {
      const diff = describeTitleDiff(ts, titleModal);
      issues.push({
        id: issueId('format', 'warning', 'title-style', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Section title formatting inconsistency',
        description: `${preview(p.text)} differs in ${diff}.`,
        location: p.text,
      });
    }
  }

  return issues;
}

// ── 2. Role title font style consistency ──────────────────────────────────

function checkRoleTitleStyle(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  const entryHeaders = doc.sections
    .filter(s => s.type === 'experience' || s.type === 'projects')
    .flatMap(s => s.paragraphs.filter(isEntryHeader));

  if (entryHeaders.length < 2) return issues;

  const roleModal = modal(entryHeaders.map(sig));
  if (!roleModal) return issues;

  for (const p of entryHeaders) {
    const s = sig(p);
    if (!sigsEqual(s, roleModal)) {
      const diff = describeDiff(s, roleModal);
      issues.push({
        id: issueId('format', 'warning', 'role-style', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Role title formatting inconsistency',
        description: `${preview(p.text)} differs in ${diff}.`,
        location: p.text.slice(0, 80),
      });
    }
  }

  return issues;
}

// ── 3. Company summary font style consistency ─────────────────────────────

function checkCompanySummaryStyle(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];
  const summaryParas: ParsedParagraph[] = [];

  for (const section of doc.sections.filter(s => s.type === 'experience')) {
    const paras = section.paragraphs;
    for (let i = 0; i < paras.length - 1; i++) {
      const p = paras[i];
      const next = paras[i + 1];
      // Summary: non-bold, non-bullet paragraph immediately after an entry header
      if (isEntryHeader(p) && !next.isBold && !isBullet(next) && next.text.length > 0 && next.text.length < 250) {
        summaryParas.push(next);
      }
    }
  }

  if (summaryParas.length < 2) return issues;

  const summaryModal = modal(summaryParas.map(sig));
  if (!summaryModal) return issues;

  for (const p of summaryParas) {
    const s = sig(p);
    if (!sigsEqual(s, summaryModal)) {
      const diff = describeDiff(s, summaryModal);
      issues.push({
        id: issueId('format', 'warning', 'summary-style', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Company summary formatting inconsistency',
        description: `${preview(p.text)} differs in ${diff}.`,
        location: p.text.slice(0, 80),
      });
    }
  }

  return issues;
}

// ── 4. Date format consistency (full month vs abbreviated) ────────────────

function checkDateFormat(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  const relParas = doc.sections
    .filter(s => s.type === 'experience' || s.type === 'projects' || s.type === 'education')
    .flatMap(s => s.paragraphs);

  // A paragraph with a full month name that also matches the abbr regex (e.g. "Jan" inside
  // "January") is counted as full only — strip those from the abbreviated list.
  const fullMonthParas = relParas.filter(p => FULL_MONTH_RE.test(p.text));
  const abbrMonthParas = relParas.filter(
    p => ABBR_MONTH_RE.test(p.text) && !FULL_MONTH_RE.test(p.text),
  );

  if (fullMonthParas.length === 0 || abbrMonthParas.length === 0) return issues;

  const dominant = fullMonthParas.length >= abbrMonthParas.length ? 'full' : 'abbreviated';
  const minority = dominant === 'full' ? abbrMonthParas : fullMonthParas;

  for (const p of minority) {
    issues.push({
      id: issueId('format', 'warning', 'date-format', p.text),
      type: 'format',
      severity: 'warning',
      title: 'Inconsistent date format',
      description:
        dominant === 'full'
          ? `${preview(p.text)} uses an abbreviated month — most dates use full month names.`
          : `${preview(p.text)} uses a full month name — most dates use abbreviated months.`,
      location: p.text.slice(0, 80),
    });
  }

  return issues;
}

// ── 5. Location format consistency ────────────────────────────────────────

interface ClassifiedLocation {
  text: string;
  para: ParsedParagraph;
  cluster: 'code' | 'country' | 'bare-capital' | 'bare-us-city';
  abbreviated?: boolean; // only set for cluster === 'code'
  canonical?: string;    // only set for cluster === 'country' — canonicalized country name
}

async function classifyEntryLocations(paras: ParsedParagraph[]): Promise<ClassifiedLocation[]> {
  const results: ClassifiedLocation[] = [];

  for (const p of paras) {
    // Locations may be separated from the company name by a pipe OR a tab stop
    // (right-aligned text on the same line, e.g. "Stibo DX\tSan Francisco").
    const segments = p.text.split(/[|\t]/);
    for (const seg of segments) {
      const trimmed = seg.trim();
      if (!trimmed) continue;
      const c = await classifyLocation(trimmed, staticLocationResolver);
      if (c.kind === 'unknown') continue;
      results.push({
        text: trimmed,
        para: p,
        cluster: c.kind,
        abbreviated: c.kind === 'code' ? c.abbreviated : undefined,
        canonical:   c.kind === 'country' ? c.canonical : undefined,
      });
    }
  }

  return results;
}

async function checkLocationFormat(doc: ParsedDocument): Promise<Issue[]> {
  const issues: Issue[] = [];

  const entryHeaders = doc.sections
    .filter(s => s.type === 'experience' || s.type === 'projects' || s.type === 'education')
    .flatMap(s => s.paragraphs.filter(isEntryHeader));

  // Include header paragraphs (above the first section) so the contact line
  // location (e.g. "New York, NY" next to the candidate's name) participates
  // in the same cluster checks as entry-level locations.
  const firstSectionIndex = doc.sections.length > 0
    ? doc.sections[0].titleIndex
    : doc.paragraphs.length;
  const headerParas = doc.paragraphs.filter(p => p.index < firstSectionIndex);

  const locations = await classifyEntryLocations([...headerParas, ...entryHeaders]);
  if (locations.length < 2) return issues;

  // ── Cluster A: code entries (US / Canada / Australia) ──────────────────
  const codeEntries = locations.filter(l => l.cluster === 'code');
  if (codeEntries.length >= 2) {
    const abbrCount = codeEntries.filter(l => l.abbreviated).length;
    const fullCount  = codeEntries.filter(l => !l.abbreviated).length;
    if (abbrCount > 0 && fullCount > 0) {
      const dominant = abbrCount >= fullCount ? 'abbreviated' : 'full';
      const minority = codeEntries.filter(l => dominant === 'abbreviated' ? !l.abbreviated : l.abbreviated);
      for (const { text, para } of minority) {
        issues.push({
          id: issueId('format', 'warning', 'location-code', para.text),
          type: 'format',
          severity: 'warning',
          title: 'Inconsistent location format',
          description:
            dominant === 'abbreviated'
              ? `${preview(text, 40)} uses a full state/province name — most locations use two-letter codes.`
              : `${preview(text, 40)} uses a two-letter code — most locations use full state/province names.`,
          location: para.text.slice(0, 80),
        });
      }
    }
  }

  // Bare US cities always flagged — state is always expected
  for (const l of locations.filter(loc => loc.cluster === 'bare-us-city')) {
    issues.push({
      id: issueId('format', 'warning', 'location-missing-state', l.para.text),
      type: 'format',
      severity: 'warning',
      title: 'Location missing state',
      description: `${preview(l.text, 40)} is missing a state.`,
      location: l.para.text.slice(0, 80),
    });
  }

  // ── Cluster B: international entries (City, Country) ───────────────────

  // Bare capitals always flagged — country is always expected
  for (const { text, para } of locations.filter(l => l.cluster === 'bare-capital')) {
    issues.push({
      id: issueId('format', 'warning', 'location-missing-country', para.text),
      type: 'format',
      severity: 'warning',
      title: 'Location missing country',
      description: `${preview(text, 40)} is missing a country name.`,
      location: para.text.slice(0, 80),
    });
  }

  // Flag country abbreviation inconsistency: "London, UK" vs "Berlin, United Kingdom"
  const countryEntries = locations.filter(l => l.cluster === 'country' && l.canonical);
  const canonicalGroups = new Map<string, ClassifiedLocation[]>();
  for (const l of countryEntries) {
    const key = l.canonical!;
    const group = canonicalGroups.get(key) ?? [];
    group.push(l);
    canonicalGroups.set(key, group);
  }
  for (const group of canonicalGroups.values()) {
    if (group.length < 2) continue;
    // Collect distinct written forms for this canonical country
    const forms = [...new Set(group.map(l => {
      const commaIdx = l.text.indexOf(',');
      return commaIdx >= 0 ? l.text.slice(commaIdx + 1).trim() : l.text.trim();
    }))];
    if (forms.length < 2) continue; // all written the same — fine
    // Dominant form = most common
    const formCounts = forms.map(f => ({
      form: f,
      count: group.filter(l => l.text.includes(f)).length,
    }));
    formCounts.sort((a, b) => b.count - a.count);
    const dominant = formCounts[0].form;
    for (const l of group) {
      const written = l.text.indexOf(',') >= 0
        ? l.text.slice(l.text.indexOf(',') + 1).trim()
        : l.text.trim();
      if (written !== dominant) {
        issues.push({
          id: issueId('format', 'warning', 'location-country-abbr', l.para.text),
          type: 'format',
          severity: 'warning',
          title: 'Inconsistent country name',
          description: `${preview(l.text, 40)} uses "${written}" — other entries use "${dominant}".`,
          location: l.para.text.slice(0, 80),
        });
      }
    }
  }

  return issues;
}

// ── 6. Period consistency ─────────────────────────────────────────────────

/** Returns true if the text reads as a grammatical sentence (contains a verb). */
function isSentence(text: string): boolean {
  return nlp(text).verbs().length > 0;
}

function collectPeriodLines(doc: ParsedDocument): ParsedParagraph[] {
  const lines: ParsedParagraph[] = [];

  // Experience + Projects: non-bold, non-empty paragraphs that are sentences.
  // Using compromise to detect verbs — title/tech-stack lines ("Software Engineer,
  // Python, TypeScript") have no verbs and are excluded automatically.
  for (const section of doc.sections.filter(s => s.type === 'experience' || s.type === 'projects')) {
    for (const p of section.paragraphs) {
      if (p.text.trim().length === 0) continue;
      if (isEntryHeader(p)) continue;
      // Pipe is never used in a grammatical sentence — always a title/tech list.
      if (p.text.includes('|')) continue;
      if (!isSentence(p.text)) continue;
      lines.push(p);
    }
  }

  // Summary: all non-empty paragraphs (typically 1-3 sentences)
  for (const section of doc.sections.filter(s => s.type === 'summary')) {
    for (const p of section.paragraphs) {
      if (p.text.trim().length > 0 && isSentence(p.text)) lines.push(p);
    }
  }

  return lines;
}

function endsWithPeriod(text: string): boolean {
  // Strip trailing whitespace, then check last char.
  // Ignore lines ending with URLs — periods after links are ambiguous.
  const t = text.trimEnd();
  return t.endsWith('.');
}

function checkPeriodConsistency(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];
  const lines = collectPeriodLines(doc);
  if (lines.length < 2) return issues;

  const withPeriod    = lines.filter(p => endsWithPeriod(p.text));
  const withoutPeriod = lines.filter(p => !endsWithPeriod(p.text));

  if (withPeriod.length === 0 || withoutPeriod.length === 0) return issues;

  const dominant = withPeriod.length >= withoutPeriod.length ? 'period' : 'no-period';
  const minority  = dominant === 'period' ? withoutPeriod : withPeriod;

  for (const p of minority) {
    issues.push({
      id: issueId('format', 'warning', 'period-consistency', p.text),
      type: 'format',
      severity: 'warning',
      title: 'Inconsistent line ending',
      description:
        dominant === 'period'
          ? `${preview(p.text)} is missing a period — most lines end with one.`
          : `${preview(p.text)} ends with a period — most lines don't.`,
      location: p.text.slice(0, 80),
    });
  }

  return issues;
}

// ── Public entry point ────────────────────────────────────────────────────

export async function checkFormat(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Promise<Issue[]> {
  if (ignoreRules.some(r => r.issueType === 'format')) return [];

  return [
    ...checkSectionTitleStyle(doc),
    ...checkRoleTitleStyle(doc),
    ...checkCompanySummaryStyle(doc),
    ...checkDateFormat(doc),
    ...checkPeriodConsistency(doc),
    ...await checkLocationFormat(doc),
  ];
}
