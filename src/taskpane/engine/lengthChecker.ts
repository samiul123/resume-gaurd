import type { Issue, IgnoreRule, ParsedDocument } from '../types';
import { issueId } from '../utils';

const HARD_CAP = 30;
const MODAL_CUTOFF = 20;
const CONSISTENCY_WARN = 25;
const CONSISTENCY_RATIO = 0.8;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function checkLength(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Issue[] {
  const issues: Issue[] = [];
  if (ignoreRules.some(r => r.issueType === 'length')) return issues;

  const relevantSections = doc.sections.filter(
    s => s.type === 'experience' || s.type === 'projects'
  );

  for (const section of relevantSections) {
    const bullets = section.paragraphs.filter(p => p.text.length > 5);
    if (bullets.length === 0) continue;

    const counts = bullets.map(p => wordCount(p.text));
    const shortRatio = counts.filter(c => c <= MODAL_CUTOFF).length / counts.length;

    for (let i = 0; i < bullets.length; i++) {
      const wc = counts[i];

      if (wc > HARD_CAP) {
        issues.push({
          id: issueId('length', 'warning', 'too-long', section.title, bullets[i].text),
          type: 'length',
          severity: 'warning',
          title: 'Bullet too long',
          description: `${wc} words — aim for under ${HARD_CAP}.`,
          location: section.title,
          paragraphIndex: bullets[i].index,
        });
      } else if (shortRatio >= CONSISTENCY_RATIO && wc > CONSISTENCY_WARN) {
        issues.push({
          id: issueId('length', 'warning', 'inconsistency', section.title, bullets[i].text),
          type: 'length',
          severity: 'warning',
          title: 'Bullet length inconsistency',
          description: `${wc} words — most bullets here are ≤${MODAL_CUTOFF} words.`,
          location: section.title,
          paragraphIndex: bullets[i].index,
        });
      }
    }
  }

  return issues;
}
