import type { Issue, IgnoreRule, ParsedDocument, ParsedParagraph } from '../types';
import { issueId } from '../utils';

interface FontSignature {
  isBold: boolean;
  isItalic: boolean;
  fontSize: number | null;
  fontName: string | null;
}

function sig(p: ParsedParagraph): FontSignature {
  return { isBold: p.isBold, isItalic: p.isItalic, fontSize: p.fontSize, fontName: p.fontName };
}

function sigsEqual(a: FontSignature, b: FontSignature): boolean {
  return (
    a.isBold === b.isBold &&
    a.isItalic === b.isItalic &&
    a.fontSize === b.fontSize &&
    a.fontName === b.fontName
  );
}

function modal(sigs: FontSignature[]): FontSignature | null {
  if (sigs.length === 0) return null;
  const counts = new Map<string, { s: FontSignature; n: number }>();
  for (const s of sigs) {
    const k = JSON.stringify(s);
    const entry = counts.get(k) ?? { s, n: 0 };
    entry.n++;
    counts.set(k, entry);
  }
  let best: FontSignature | null = null;
  let max = 0;
  for (const { s, n } of counts.values()) {
    if (n > max) { max = n; best = s; }
  }
  return best;
}

export function checkFormat(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Issue[] {
  const issues: Issue[] = [];
  if (ignoreRules.some(r => r.issueType === 'format')) return issues;

  // Section title consistency
  const titleParas = doc.sections
    .map(s => doc.paragraphs.find(p => p.index === s.titleIndex))
    .filter((p): p is ParsedParagraph => p !== undefined);

  const titleModal = modal(titleParas.map(sig));
  if (titleModal && titleParas.length > 1) {
    for (const p of titleParas) {
      if (!sigsEqual(sig(p), titleModal)) {
        issues.push({
          id: issueId('format', 'warning', 'title-style', p.text),
          type: 'format',
          severity: 'warning',
          title: 'Section title formatting inconsistency',
          description: `"${p.text}" differs from the dominant section title style.`,
          location: p.text,
        });
      }
    }
  }

  return issues;
}
