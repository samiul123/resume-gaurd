import type { Issue, IgnoreRule, ParsedDocument } from '../types';
import { similarity, issueId } from '../utils';

const EXACT_THRESHOLD = 1.0;
const NEAR_THRESHOLD = 0.85;
const MIN_CHARS = 15;

export function checkDuplicates(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Issue[] {
  const issues: Issue[] = [];
  if (ignoreRules.some(r => r.issueType === 'duplicate')) return issues;

  const bullets = doc.sections
    .filter(s => s.type === 'experience' || s.type === 'projects')
    .flatMap(s =>
      s.paragraphs
        .filter(p => p.text.length >= MIN_CHARS)
        .map(p => ({ text: p.text, section: s.title, index: p.index }))
    );

  for (let i = 0; i < bullets.length; i++) {
    for (let j = i + 1; j < bullets.length; j++) {
      const sim = similarity(bullets[i].text, bullets[j].text);
      const preview = (t: string) => `"${t.slice(0, 60)}${t.length > 60 ? '…' : ''}"`;

      if (sim >= EXACT_THRESHOLD) {
        issues.push({
          id: issueId('duplicate', 'error', bullets[i].text, bullets[j].text),
          type: 'duplicate',
          severity: 'error',
          title: 'Exact duplicate bullet',
          description: `${preview(bullets[i].text)} appears more than once.`,
          location: `${bullets[i].section} / ${bullets[j].section}`,
          paragraphIndex: bullets[i].index,
        });
      } else if (sim >= NEAR_THRESHOLD) {
        issues.push({
          id: issueId('duplicate', 'warning', bullets[i].text, bullets[j].text),
          type: 'duplicate',
          severity: 'warning',
          title: 'Near-duplicate bullet',
          description: `${Math.round(sim * 100)}% similar — consider consolidating.`,
          location: `${bullets[i].section} / ${bullets[j].section}`,
          paragraphIndex: bullets[i].index,
        });
      }
    }
  }

  return issues;
}
