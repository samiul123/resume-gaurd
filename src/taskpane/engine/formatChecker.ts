import type { Issue, IgnoreRule, ParsedDocument, ParsedParagraph } from '../types';
import { issueId } from '../utils';
import { classifyLocation, staticLocationResolver } from './locationResolver';
import nlp from 'compromise';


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
  return (
    BULLET_START.test(p.text) ||
    p.styleName.toLowerCase().includes('list') ||
    p.leftIndent > 0
  );
}

function isEntryHeader(p: ParsedParagraph): boolean {
  return p.isBold === true && !isBullet(p) && p.text.length > 0;
}

function preview(text: string, len = 60): string {
  return `"${text.slice(0, len)}${text.length > len ? '…' : ''}"`;
}

// ── Section title signature helpers ──────────────────────────────────────

interface TitleSignature {
  isBold: boolean | null;
  isItalic: boolean | null;
  isUnderline: boolean;
  isAllCaps: boolean;
  fontSize: number | null;
  fontName: string | null;
  alignment: string;
  styleName: string;
}

function titleSig(p: ParsedParagraph): TitleSignature {
  return {
    isBold: p.isBold,
    isItalic: p.isItalic,
    isUnderline: p.isUnderline,
    isAllCaps: p.isAllCaps,
    fontSize: p.fontSize,
    fontName: p.fontName,
    alignment: p.alignment,
    styleName: p.styleName,
  };
}

function titleSigsEqual(a: TitleSignature, b: TitleSignature): boolean {
  return (
    a.isBold === b.isBold &&
    a.isItalic === b.isItalic &&
    a.isUnderline === b.isUnderline &&
    a.isAllCaps === b.isAllCaps &&
    a.fontSize === b.fontSize &&
    a.fontName === b.fontName &&
    a.alignment === b.alignment &&
    a.styleName === b.styleName
  );
}

function describeTitleDiff(actual: TitleSignature, expected: TitleSignature): string {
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
  if (actual.styleName !== expected.styleName)
    parts.push(`paragraph style ('${actual.styleName}' vs '${expected.styleName}')`);
  return parts.length > 0 ? parts.join(', ') : 'unknown property';
}

// ── 1. Section title font style consistency ───────────────────────────────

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
      issues.push({
        id: issueId('format', 'warning', 'title-style', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Section title formatting inconsistency',
        description: `${preview(p.text)} differs in ${describeTitleDiff(ts, titleModal)}.`,
        location: p.text,
        paragraphIndex: p.index,
      });
    }
  }

  return issues;
}

// ── 2. Date format consistency (full month vs abbreviated) ────────────────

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
      paragraphIndex: p.index,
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
          paragraphIndex: para.index,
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
      paragraphIndex: l.para.index,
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
      paragraphIndex: para.index,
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
          paragraphIndex: l.para.index,
        });
      }
    }
  }

  return issues;
}

// ── 6. Period consistency ─────────────────────────────────────────────────

/** Returns true if the text reads as a grammatical sentence (contains a verb).
 *  Used by the period-consistency check which needs to catch sentences that
 *  start with noun phrases (e.g. company summaries). */
function isSentence(text: string): boolean {
  return nlp(text).verbs().length > 0;
}

/**
 * Returns true if the text is a resume bullet sentence — i.e. it begins with
 * a conjugated action verb.
 *
 * Resume bullets follow a strict pattern: past tense ("Designed", "Built")
 * for completed roles or present-participle/gerund ("Building", "Managing")
 * for ongoing ones. Title and header lines always start with a noun phrase
 * ("Software Engineer", "Application Status Classifier", "Stibo DX").
 *
 * Checking only the first word avoids false positives from proper nouns that
 * contain common English verb forms mid-phrase (e.g. "Hugging Face",
 * "Amazon Redshift", "Spring Boot") — a whole-text scan tags those as verbs.
 */
function startsLikeBullet(text: string): boolean {
  const firstWord = text.trim().split(/\s+/)[0];
  if (!firstWord) return false;
  const tok = nlp(firstWord);
  return tok.has('#PastTense') || tok.has('#Gerund');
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
      paragraphIndex: p.index,
    });
  }

  return issues;
}

// ── 7. Font family consistency ────────────────────────────────────────────
//
// Two sub-checks:
//   A. Cross-paragraph (whole document, including header and contact line):
//      every paragraph's fontName must match the modal. The name and contact
//      line are included so a stray font in the header is caught.
//   B. Within-paragraph (all paragraphs): when a paragraph contains characters
//      in multiple font families Office.js returns null for font.name at the
//      paragraph level — we treat that as the mixed-formatting signal. This
//      catches a single word set to a different typeface anywhere, including
//      individual characters inside the header name line.
//      Guard: only fires when a document-wide modal exists so that documents
//      where every paragraph inherits its font from a Word style (all null) do
//      not produce false positives.

function checkFontFamilyConsistency(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  // ── A. Cross-paragraph: whole document ───────────────────────────────
  const parasWithFont = doc.paragraphs.filter(
    p => p.text.trim().length > 0 && p.fontName !== null,
  );
  const modalFont = modal(parasWithFont.map(p => p.fontName!));

  if (modalFont) {
    for (const p of parasWithFont) {
      if (p.fontName !== modalFont) {
        issues.push({
          id: issueId('format', 'warning', 'font-family', p.text),
          type: 'format',
          severity: 'warning',
          title: 'Inconsistent font family',
          description: `${preview(p.text)} uses '${p.fontName}' — most text uses '${modalFont}'.`,
          location: p.text.slice(0, 80),
          paragraphIndex: p.index,
        });
      }
    }

    // ── B. Within-paragraph: paragraphs with null fontName contain mixed font
    // families. Paragraphs that contain hyperlinks are excluded because Word's
    // Hyperlink character style triggers the null signal even though it does not
    // change the visible font — flagging those would be a false positive the user
    // cannot fix without stripping hyperlink formatting.
    for (const p of doc.paragraphs.filter(
      p => p.text.trim().length > 0 && p.fontName === null && p.hyperlinks.length === 0,
    )) {
      issues.push({
        id: issueId('format', 'warning', 'font-family-mixed', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Mixed font families in paragraph',
        description: `${preview(p.text)} contains text in more than one font family.`,
        location: p.text.slice(0, 80),
        paragraphIndex: p.index,
      });
    }
  }

  return issues;
}

// ── 8. Font size consistency ───────────────────────────────────────────────
//
// Scope: body paragraphs (from the first section title onwards) PLUS the
// contact line (header paragraphs after the very first non-empty paragraph).
// The name line (first non-empty paragraph) is intentionally excluded — it is
// expected to be larger than the rest of the document.
//
// Two sub-checks:
//   A. Cross-paragraph: every in-scope paragraph's fontSize must match the modal.
//   B. Within-paragraph: fontSize === null means mixed sizes within the paragraph
//      (Office.js returns null when a paragraph's characters have different sizes).
//      This catches a single character whose size was changed anywhere in scope.

function checkBodyFontSizeConsistency(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  const firstSectionIndex = doc.sections.length > 0 ? doc.sections[0].titleIndex : 0;

  // The name line is the first non-empty paragraph before the first section.
  const namePara = doc.paragraphs.find(p => p.index < firstSectionIndex && p.text.trim().length > 0);
  const nameIndex = namePara?.index ?? -1;

  // Contact line = header paragraphs that are not the name line.
  const contactParas = doc.paragraphs.filter(
    p => p.index < firstSectionIndex && p.index !== nameIndex && p.text.trim().length > 0,
  );

  const bodyParas = [
    ...contactParas,
    ...doc.paragraphs.filter(p => p.index >= firstSectionIndex && p.text.trim().length > 0),
  ];

  // Modal computed only from paragraphs with uniform, explicit font sizes.
  const bodyWithSize = bodyParas.filter(p => p.fontSize !== null);
  if (bodyWithSize.length < 2) return issues;

  const modalSize = modal(bodyWithSize.map(p => p.fontSize!));
  if (modalSize === null) return issues;

  // ── A. Cross-paragraph deviations ────────────────────────────────────
  for (const p of bodyWithSize) {
    if (p.fontSize !== modalSize) {
      issues.push({
        id: issueId('format', 'warning', 'font-size', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Inconsistent font size',
        description: `${preview(p.text)} is ${p.fontSize}pt — most body text is ${modalSize}pt.`,
        location: p.text.slice(0, 80),
        paragraphIndex: p.index,
      });
    }
  }

  // ── B. Within-paragraph mixed sizes — same exclusion as font-family sub-check B:
  // skip paragraphs with hyperlinks because Word's Hyperlink character style
  // triggers a null font.size signal even when no actual size change exists.
  for (const p of bodyParas.filter(p => p.fontSize === null && p.hyperlinks.length === 0)) {
    issues.push({
      id: issueId('format', 'warning', 'font-size-mixed', p.text),
      type: 'format',
      severity: 'warning',
      title: 'Mixed font sizes in paragraph',
      description: `${preview(p.text)} contains characters at different sizes (expected ${modalSize}pt throughout).`,
      location: p.text.slice(0, 80),
      paragraphIndex: p.index,
    });
  }

  return issues;
}

// ── Bold consistency ──────────────────────────────────────────────────────
//
// Bold is permitted only on:
//   • The name line (first non-empty paragraph before the first section)
//   • Section title paragraphs
//   • Entry headers (role titles, project titles, university names) in
//     experience / projects / education / certifications sections
//
// Every other paragraph is flagged when:
//   isBold === true  → whole paragraph unexpectedly bold
//   isBold === null  → some characters inside are bold (character-level deviation)

function checkBoldConsistency(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  const firstSectionIndex = doc.sections.length > 0 ? doc.sections[0].titleIndex : 0;

  // Name line: first non-empty paragraph before the first section.
  const namePara = doc.paragraphs.find(p => p.index < firstSectionIndex && p.text.trim().length > 0);

  // Allowed-bold index set.
  const allowedIndices = new Set<number>();
  if (namePara) allowedIndices.add(namePara.index);
  for (const s of doc.sections) {
    allowedIndices.add(s.titleIndex);
    if (s.type === 'experience' || s.type === 'projects' || s.type === 'education' || s.type === 'certifications') {
      // Non-bullet paragraphs with any bold (true = fully bold like "Stibo DX";
      // null = mixed bold like "Project Name | Tech Stack | Date") are entry headers.
      // isBullet() now uses leftIndent > 0 so Word list-style paragraphs are correctly
      // excluded even when the bullet character is not part of p.text.
      // Non-bullet paragraphs with bold are entry headers.
      // For mixed-bold (null) lines, startsLikeBullet() adds a grammar layer:
      // title lines start with a noun; bullet content that slipped through
      // indent detection starts with a past-tense/gerund verb → not allowed.
      for (const p of s.paragraphs) {
        if (p.text.length === 0 || isBullet(p)) continue;
        if (p.isBold === true || (p.isBold === null && !startsLikeBullet(p.text))) {
          allowedIndices.add(p.index);
        }
      }
    }
  }

  for (const p of doc.paragraphs) {
    if (p.text.trim().length === 0 || allowedIndices.has(p.index)) continue;

    if (p.isBold === true) {
      issues.push({
        id: issueId('format', 'warning', 'bold-unexpected', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Unexpected bold text',
        description: `${preview(p.text)} is bold — bold should be reserved for the name, section titles, and role/project/university headers.`,
        location: p.text.slice(0, 80),
        paragraphIndex: p.index,
      });
    } else if (p.isBold === null) {
      issues.push({
        id: issueId('format', 'warning', 'bold-mixed', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Unexpected bold text',
        description: `${preview(p.text)} contains bold characters — bold should only appear on structural lines.`,
        location: p.text.slice(0, 80),
        paragraphIndex: p.index,
      });
    }
  }

  return issues;
}

// ── Italic consistency ────────────────────────────────────────────────────
//
// Italic is not permitted anywhere in a standard resume.
//   isItalic === true  → whole paragraph italic
//   isItalic === null  → some characters italic (character-level deviation)

function checkItalicConsistency(doc: ParsedDocument): Issue[] {
  const issues: Issue[] = [];

  for (const p of doc.paragraphs) {
    if (p.text.trim().length === 0) continue;
    if (p.isItalic === true || p.isItalic === null) {
      issues.push({
        id: issueId('format', 'warning', 'italic', p.text),
        type: 'format',
        severity: 'warning',
        title: 'Italic text detected',
        description: `${preview(p.text)} uses italic formatting — standard resumes avoid italic throughout.`,
        location: p.text.slice(0, 80),
        paragraphIndex: p.index,
      });
    }
  }

  return issues;
}

// ── Public entry point ────────────────────────────────────────────────────

export async function checkFormat(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Promise<Issue[]> {
  if (ignoreRules.some(r => r.issueType === 'format')) return [];

  return [
    ...checkSectionTitleStyle(doc),
    ...checkDateFormat(doc),
    ...checkPeriodConsistency(doc),
    ...checkFontFamilyConsistency(doc),
    ...checkBodyFontSizeConsistency(doc),
    ...checkBoldConsistency(doc),
    ...checkItalicConsistency(doc),
    ...await checkLocationFormat(doc),
  ];
}
