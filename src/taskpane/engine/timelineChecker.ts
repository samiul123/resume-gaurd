import { parseDate } from 'chrono-node';
import type { Issue, IgnoreRule, ParsedDocument, ParsedSection } from '../types';
import { issueId } from '../utils';

interface DateRange {
  start: Date;
  end: Date | null; // null = Present
  rawText: string;
  paraIndex: number;
}

const PRESENT_RE = /\b(?:present|current|now)\b/i;
const RANGE_RE = /(.+?)\s*[–—-]\s*(.+)/;

function extractRanges(section: ParsedSection): DateRange[] {
  const ranges: DateRange[] = [];
  for (const para of section.paragraphs) {
    const match = para.text.match(RANGE_RE);
    if (!match) continue;
    const [, startStr, endStr] = match;
    const start = parseDate(startStr);
    if (!start) continue;
    const isPresent = PRESENT_RE.test(endStr);
    const end = isPresent ? null : parseDate(endStr);
    if (isPresent || end) {
      ranges.push({ start, end, rawText: para.text.trim(), paraIndex: para.index });
    }
  }
  return ranges;
}

export function checkTimeline(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Issue[] {
  const issues: Issue[] = [];
  const ignored = ignoreRules.some(r => r.issueType === 'timeline');

  const targetSections = doc.sections.filter(
    s => s.type === 'experience' || s.type === 'projects'
  );

  for (const section of targetSections) {
    const ranges = extractRanges(section);
    if (ranges.length < 2) continue;

    // Reverse-chronological order: each entry's start should be ≤ the previous
    for (let i = 1; i < ranges.length; i++) {
      if (!ignored && ranges[i].start > ranges[i - 1].start) {
        issues.push({
          id: issueId('timeline', 'error', 'order', section.title, ranges[i].rawText),
          type: 'timeline',
          severity: 'error',
          title: 'Timeline not in reverse-chronological order',
          description: `"${ranges[i].rawText}" starts later than "${ranges[i - 1].rawText}" but appears after it.`,
          location: section.title,
          paragraphIndex: ranges[i].paraIndex,
        });
      }
    }

    // Overlap detection (warning — contract work is valid)
    for (let i = 0; i < ranges.length; i++) {
      for (let j = i + 1; j < ranges.length; j++) {
        const a = ranges[i];
        const b = ranges[j];
        const aEnd = a.end ?? new Date();
        const bEnd = b.end ?? new Date();
        if (!ignored && a.start < bEnd && b.start < aEnd) {
          issues.push({
            id: issueId('timeline', 'warning', 'overlap', section.title, a.rawText, b.rawText),
            type: 'timeline',
            severity: 'warning',
            title: 'Overlapping date ranges',
            description: `"${a.rawText}" and "${b.rawText}" overlap. Valid for contract/part-time work.`,
            location: section.title,
            paragraphIndex: a.paraIndex,
            paragraphIndex2: b.paraIndex,
          });
        }
      }
    }
  }

  return issues;
}
