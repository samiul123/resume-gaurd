import type { ParsedDocument, ParsedParagraph, ParsedSection, SectionType } from '../types';

const SECTION_KEYWORDS: Record<string, SectionType> = {
  experience: 'experience',
  'work experience': 'experience',
  'professional experience': 'experience',
  'relevant experience': 'experience',
  'work history': 'experience',
  'employment history': 'experience',
  employment: 'experience',
  education: 'education',
  'educational background': 'education',
  skills: 'skills',
  'technical skills': 'skills',
  'core competencies': 'skills',
  'key skills': 'skills',
  projects: 'projects',
  'personal projects': 'projects',
  'side projects': 'projects',
  summary: 'summary',
  'professional summary': 'summary',
  'career summary': 'summary',
  profile: 'summary',
  'career objective': 'summary',
  objective: 'summary',
  certifications: 'certifications',
  certificates: 'certifications',
  'licenses and certifications': 'certifications',
};

const URL_REGEX = /https?:\/\/[^\s,)>\]"']+/g;

export async function readDocument(): Promise<ParsedDocument> {
  return Word.run(async context => {
    const paragraphs = context.document.body.paragraphs;
    paragraphs.load('items');
    await context.sync();

    for (const p of paragraphs.items) {
      p.load('text,style,alignment,leftIndent');
      p.font.load('bold,italic,underline,allCaps,size,name');
    }
    await context.sync();

    const parsed: ParsedParagraph[] = paragraphs.items.map((p, index) => ({
      index,
      text: p.text.trim(),
      isBold: p.font.bold,
      isItalic: p.font.italic,
      isUnderline: p.font.underline !== 'None' && p.font.underline !== null,
      isAllCaps: p.font.allCaps ?? false,
      fontSize: p.font.size ?? null,
      fontName: p.font.name ?? null,
      alignment: p.alignment,
      leftIndent: p.leftIndent ?? 0,
      styleName: p.style,
      hyperlinks: (p.text.match(URL_REGEX) ?? []) as string[],
    }));

    return {
      paragraphs: parsed,
      sections: detectSections(parsed),
    };
  });
}

// ── Casing helpers ────────────────────────────────────────────────────────

type CasingPattern = 'all-caps' | 'title-case' | 'sentence-case' | 'other';

function detectCasing(text: string): CasingPattern {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return 'other';

  const allCaps = words.every(w => w === w.toUpperCase() && /[A-Z]/.test(w));
  if (allCaps) return 'all-caps';

  const titleCase = words.every(w => /^[A-Z]/.test(w));
  if (titleCase) return 'title-case';

  const sentenceCase = /^[A-Z]/.test(words[0]) && words.slice(1).every(w => /^[a-z]/.test(w));
  if (sentenceCase) return 'sentence-case';

  return 'other';
}

function modalCasing(patterns: CasingPattern[]): CasingPattern {
  const counts: Record<CasingPattern, number> = {
    'all-caps': 0, 'title-case': 0, 'sentence-case': 0, 'other': 0,
  };
  for (const p of patterns) counts[p]++;
  return (Object.entries(counts) as [CasingPattern, number][])
    .sort((a, b) => b[1] - a[1])[0][0];
}

// ── Section detection ─────────────────────────────────────────────────────

function detectSections(paragraphs: ParsedParagraph[]): ParsedSection[] {
  // First pass: collect casing of all recognized section titles to determine
  // the modal pattern. Unrecognized headings must match this pattern to be
  // treated as section breaks — prevents role titles and location lines
  // (e.g. "San Francisco", "Software Engineer") from splitting sections.
  const recognizedCasings: CasingPattern[] = [];
  for (const para of paragraphs) {
    if (!para.text) continue;
    const key = para.text.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    if (SECTION_KEYWORDS[key]) {
      recognizedCasings.push(detectCasing(para.text));
    }
  }
  const dominantCasing = recognizedCasings.length > 0
    ? modalCasing(recognizedCasings)
    : 'all-caps'; // safe fallback: only break on all-caps if no recognized sections found

  // Second pass: build section list
  const sections: ParsedSection[] = [];
  let current: ParsedSection | null = null;

  for (const para of paragraphs) {
    if (!para.text) continue;

    const key = para.text.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const sectionType = SECTION_KEYWORDS[key];
    const looksLikeHeading =
      para.isBold === true || para.styleName.toLowerCase().includes('heading');

    // Role/project title lines are bold but contain pipes or commas (tech stack inline).
    // Real section headings are short and plain.
    const noSeparators = !para.text.includes('|') && !para.text.includes(',');

    // Recognized section keywords are always treated as titles (even if bold was removed),
    // so the format checker can detect and flag the style deviation.
    const isKnownKeyword = sectionType !== undefined && noSeparators;
    const looksLikeSectionTitle = noSeparators && (looksLikeHeading || isKnownKeyword);

    // For unrecognized headings, additionally require that the casing matches
    // the dominant pattern of recognized sections. This prevents role-title lines
    // like "San Francisco" (title-case) being mistaken for section headings when
    // the document uses all-caps section titles like "EXPERIENCE".
    const matchesDominantCasing = detectCasing(para.text) === dominantCasing;
    const isUnrecognizedSectionBreak = looksLikeSectionTitle && matchesDominantCasing;

    if (sectionType && looksLikeSectionTitle) {
      if (current) sections.push(current);
      current = { type: sectionType, title: para.text, titleIndex: para.index, paragraphs: [] };
    } else if (!sectionType && isUnrecognizedSectionBreak && current !== null) {
      // Unrecognised heading that matches the dominant section casing — treat as a break.
      // Guard (current !== null): bold lines before the first recognised section
      // (name, contact block) are intentionally excluded.
      sections.push(current);
      current = { type: 'other', title: para.text, titleIndex: para.index, paragraphs: [] };
    } else if (current) {
      current.paragraphs.push(para);
    }
  }

  if (current) sections.push(current);
  return sections;
}
