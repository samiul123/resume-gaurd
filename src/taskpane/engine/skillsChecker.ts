import type { Issue, DictEntry, IgnoreRule, ParsedDocument } from '../types';
import { normalise, similarity, issueId } from '../utils';
import nlp from 'compromise';
import canonicalSkillsData from '../data/canonical-skills.json';

interface SkillEntry { name: string; properNoun: boolean }
const canonicalSkills = canonicalSkillsData as SkillEntry[];

const BASE_MAP = new Map<string, string>(canonicalSkills.map(s => [normalise(s.name), s.name]));
/** Normalised keys of skills that are proper nouns (trademarks / brand names). */
const PROPER_NOUN_NORMS = new Set<string>(
  canonicalSkills.filter(s => s.properNoun).map(s => normalise(s.name))
);

function buildDict(userEntries: DictEntry[]): Map<string, string> {
  const dict = new Map(BASE_MAP);
  for (const e of userEntries) dict.set(e.normalised, e.canonical);
  return dict;
}

/** Max n-gram length — covers the longest multi-word skill in the dictionary
 *  (e.g. "Ruby on Rails", "Apache HTTP Server"). */
const MAX_NGRAM = 3;

/** Greedy longest-match extraction of known skills.
 *  At each position, tries 3-gram → 2-gram → 1-gram and takes the first that
 *  hits the dict. Returns raw phrases ("Spring Boot", "React") for the forms set. */
function extractMatches(text: string, dict: Map<string, string>): string[] {
  const tokens: string[] = [];
  const chunks = text.split(/[,;|•()\[\]{}/]+/).map(c => c.trim()).filter(Boolean);
  for (const chunk of chunks) {
    const words = chunk.split(/\s+/).map(w => w.replace(/[.!?]+$/, '')).filter(w => w.length > 1);
    let i = 0;
    while (i < words.length) {
      let matched = false;
      for (let n = Math.min(MAX_NGRAM, words.length - i); n >= 1; n--) {
        const phrase = words.slice(i, i + n).join(' ');
        if (dict.has(normalise(phrase))) {
          tokens.push(phrase);
          i += n;
          matched = true;
          break;
        }
      }
      if (!matched) i++;
    }
  }
  return tokens;
}


/** Lowercase the first character only — used to ignore sentence-position capitalisation
 *  for common nouns (e.g. "Microservices" vs "microservices") while preserving
 *  meaningful internal caps ("JavaScript" vs "javascript"). */
const lc1 = (s: string) => (s.length === 0 ? s : s[0].toLowerCase() + s.slice(1));

function sectionForPara(doc: ParsedDocument, paraIndex: number): string {
  const section = doc.sections.find(s => s.paragraphs.some(p => p.index === paraIndex));
  return section ? section.title : 'Document';
}

function locationsForText(doc: ParsedDocument, searchText: string): string[] {
  return doc.paragraphs
    .filter(p => p.text.includes(searchText))
    .map(p => sectionForPara(doc, p.index));
}

export function checkSkills(
  doc: ParsedDocument,
  userDict: DictEntry[],
  ignoreRules: IgnoreRule[]
): Issue[] {
  const issues: Issue[] = [];
  const dict = buildDict(userDict);

  // Collect occurrences from ALL paragraphs (used for inconsistency check)
  const occurrences = new Map<string, { forms: Set<string>; firstParaIndex: number }>();
  for (const para of doc.paragraphs) {
    for (const token of extractMatches(para.text, dict)) {
      const norm = normalise(token);
      const entry = occurrences.get(norm) ?? { forms: new Set<string>(), firstParaIndex: para.index };
      entry.forms.add(token);
      occurrences.set(norm, entry);
    }
  }

  // Collect occurrences from Skills sections only (used for common-noun non-canonical check)
  const skillsOccurrences = new Map<string, Set<string>>();
  for (const section of doc.sections) {
    if (section.type !== 'skills') continue;
    for (const para of section.paragraphs) {
      for (const token of extractMatches(para.text, dict)) {
        const norm = normalise(token);
        const forms = skillsOccurrences.get(norm) ?? new Set<string>();
        forms.add(token);
        skillsOccurrences.set(norm, forms);
      }
    }
  }

  for (const [norm, { forms, firstParaIndex }] of occurrences) {
    const canonical = dict.get(norm)!;
    const isIgnored = ignoreRules.some(
      r => r.issueType === 'skill' && normalise(r.value) === norm
    );
    if (isIgnored) continue;

    // User-added dictionary entries are treated as proper nouns (explicit user choice)
    const isProper = PROPER_NOUN_NORMS.has(norm) || userDict.some(e => e.normalised === norm);

    // --- Inconsistency check (all sections) ---
    // Proper nouns: strict comparison — "Java" vs "java" are genuinely different
    // Common nouns: lc1 comparison — "Microservices" vs "microservices" are the same
    const effectiveForms = isProper ? forms : new Set([...forms].map(lc1));

    if (effectiveForms.size > 1) {
      const [firstForm] = forms;
      issues.push({
        id: issueId('skill', 'error', 'inconsistent', firstForm),
        type: 'skill',
        severity: 'error',
        title: 'Inconsistent skill spelling',
        description: `Used interchangeably: ${[...forms].map(f => `"${f}"`).join(', ')}. Canonical: "${canonical}"`,
        location: sectionForPara(doc, firstParaIndex),
        locations: locationsForText(doc, firstForm),
        searchText: firstForm,
        replacement: canonical,
      });
      continue; // don't also emit non-canonical for the same skill
    }

    // --- Non-canonical check ---
    // Proper nouns: check everywhere — "java" in experience bullets should be flagged
    // Common nouns: check Skills sections only — "microservices" in prose is grammatically fine
    const formsToCheck = isProper ? forms : (skillsOccurrences.get(norm) ?? new Set<string>());
    if (formsToCheck.size > 0 && !formsToCheck.has(canonical)) {
      const [form] = formsToCheck;
      issues.push({
        id: issueId('skill', 'warning', 'noncanonical', form),
        type: 'skill',
        severity: 'warning',
        title: `Non-canonical spelling: "${form}"`,
        description: `Standard spelling is "${canonical}"`,
        location: sectionForPara(doc, firstParaIndex),
        locations: locationsForText(doc, form),
        searchText: form,
        replacement: canonical,
      });
    }
  }

  // --- Misspelling check ---
  // Skills section + pipe-separated lines: check all tokens.
  // Prose bullets: only check capitalized tokens — skill names in resumes are always
  // capitalized, so "test", "code", "data" (lowercase prose) are safely excluded.
  const seenMisspelling = new Set<string>();
  for (const para of doc.paragraphs) {
    const terms: { text: string; tags: string[] }[] = nlp(para.text).json()[0]?.terms ?? [];
    const isPipeLine = para.text.includes('|');
    const inSkillsSection = doc.sections.some(
      s => s.type === 'skills' && s.paragraphs.some(p => p.index === para.index)
    );
    // Function words that should never appear inside a skill n-gram.
    const functionWords = new Set<string>(
      terms
        .filter(t => t.tags.includes('Conjunction') || t.tags.includes('Determiner') || t.tags.includes('Preposition'))
        .map(t => t.text)
    );

    const chunks = para.text.split(/[,;|•()\[\]{}/]+/).map(c => c.trim()).filter(Boolean);
    for (const chunk of chunks) {
      const words = chunk.split(/\s+/).map(w => w.replace(/[.!?]+$/, '')).filter(w => w.length > 1);
      let i = 0;
      while (i < words.length) {
        // In prose bullets, skip lowercase-starting words — only capitalized tokens are checked
        const isCapitalized = words[i].length > 0 && words[i][0] !== words[i][0].toLowerCase();
        if (!isPipeLine && !inSkillsSection && !isCapitalized) { i++; continue; }
        let advanced = false;
        for (let n = Math.min(MAX_NGRAM, words.length - i); n >= 1; n--) {
          const slice = words.slice(i, i + n);
          // Skip n-grams containing conjunctions, determiners, or prepositions —
          // prevents "microservices and" matches while allowing broken fragments like "React ative".
          if (slice.some(w => functionWords.has(w))) continue;
          const token = slice.join(' ');
          const norm = normalise(token);
          if (norm.length < 3) continue;
          if (dict.has(norm)) { i += n; advanced = true; break; } // exact match — skip
          if (seenMisspelling.has(norm)) { i += n; advanced = true; break; }
          const isIgnored = ignoreRules.some(
            r => r.issueType === 'skill' && normalise(r.value) === norm
          );
          if (isIgnored) continue;

          let bestSim = 0;
          let bestCanonical = '';
          for (const [cNorm, cCanonical] of dict) {
            // Skip if lengths are too different — avoids prefix false positives
            // e.g. "Cloud" vs "Cloudflare", "data" vs "Datadog"
            const lenRatio = Math.min(norm.length, cNorm.length) / Math.max(norm.length, cNorm.length);
            if (lenRatio < 0.65) continue;
            const sim = similarity(norm, cNorm);
            if (sim > bestSim) { bestSim = sim; bestCanonical = cCanonical; }
          }

          if (bestSim > 0.8) {
            seenMisspelling.add(norm);
            issues.push({
              id: issueId('skill', 'warning', 'misspelling', token),
              type: 'skill',
              severity: 'warning',
              title: `Possible misspelling: "${token}"`,
              description: `Did you mean "${bestCanonical}"?`,
              location: sectionForPara(doc, para.index),
              locations: locationsForText(doc, token),
              searchText: token,
              replacement: bestCanonical,
            });
            i += n;
            advanced = true;
            break;
          }
        }
        if (!advanced) i++;
      }
    }
  }

  return issues;
}
