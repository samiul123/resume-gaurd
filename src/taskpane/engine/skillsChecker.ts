import type { Issue, DictEntry, IgnoreRule, ParsedDocument } from '../types';
import { normalise } from '../utils';
import canonicalSkillsData from '../data/canonical-skills.json';

const canonicalSkills = canonicalSkillsData as string[];
const BASE_MAP = new Map<string, string>(canonicalSkills.map(s => [normalise(s), s]));

function buildDict(userEntries: DictEntry[]): Map<string, string> {
  const dict = new Map(BASE_MAP);
  for (const e of userEntries) dict.set(e.normalised, e.canonical);
  return dict;
}

function tokenize(text: string): string[] {
  return text
    .split(/[,;|•()\[\]{}]+/)
    .flatMap(chunk => chunk.trim().split(/\s+/))
    .filter(w => w.length > 1);
}

export function checkSkills(
  doc: ParsedDocument,
  userDict: DictEntry[],
  ignoreRules: IgnoreRule[]
): Issue[] {
  const issues: Issue[] = [];
  const dict = buildDict(userDict);

  // Collect all occurrences: normalised → set of raw forms seen
  const occurrences = new Map<string, Set<string>>();
  for (const para of doc.paragraphs) {
    for (const token of tokenize(para.text)) {
      const norm = normalise(token);
      if (!dict.has(norm)) continue;
      const forms = occurrences.get(norm) ?? new Set<string>();
      forms.add(token);
      occurrences.set(norm, forms);
    }
  }

  for (const [norm, forms] of occurrences) {
    const canonical = dict.get(norm)!;
    const isIgnored = ignoreRules.some(
      r => r.issueType === 'skill' && normalise(r.value) === norm
    );
    if (isIgnored) continue;

    if (forms.size > 1) {
      issues.push({
        id: crypto.randomUUID(),
        type: 'skill',
        severity: 'error',
        title: 'Inconsistent skill spelling',
        description: `Used interchangeably: ${[...forms].map(f => `"${f}"`).join(', ')}. Canonical: "${canonical}"`,
        location: 'Document',
      });
    } else if (!forms.has(canonical)) {
      const [form] = forms;
      issues.push({
        id: crypto.randomUUID(),
        type: 'skill',
        severity: 'warning',
        title: `Non-canonical spelling: "${form}"`,
        description: `Standard spelling is "${canonical}"`,
        location: 'Document',
      });
    }
  }

  return issues;
}
