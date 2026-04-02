import type { Issue, DictEntry, IgnoreRule, ParsedDocument } from '../types';
import { normalise, similarity } from '../utils';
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

  // --- Unknown skill suggestions (info issues for popup) ---
  // Scope to Skills sections only to avoid false positives in prose bullets
  const seenUnknown = new Set<string>();
  for (const section of doc.sections) {
    if (section.type !== 'skills') continue;
    for (const para of section.paragraphs) {
      for (const token of tokenize(para.text)) {
        const norm = normalise(token);
        if (norm.length < 3) continue;
        if (dict.has(norm)) continue;        // already known
        if (seenUnknown.has(norm)) continue; // already queued
        const isIgnored = ignoreRules.some(
          r => r.issueType === 'skill' && normalise(r.value) === norm
        );
        if (isIgnored) continue;

        // Find closest canonical by normalised similarity
        let bestSim = 0;
        let bestCanonical = '';
        for (const [cNorm, cCanonical] of dict) {
          const sim = similarity(norm, cNorm);
          if (sim > bestSim) {
            bestSim = sim;
            bestCanonical = cCanonical;
          }
        }

        if (bestSim > 0.8) {
          seenUnknown.add(norm);
          issues.push({
            id: crypto.randomUUID(),
            type: 'skill',
            severity: 'info',
            title: `Unknown skill: "${token}"`,
            description: `Did you mean "${bestCanonical}"? Add it to your dictionary or dismiss.`,
            location: section.title,
          });
        }
      }
    }
  }

  return issues;
}
