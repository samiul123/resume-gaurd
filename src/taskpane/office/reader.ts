import type { ParsedDocument, ParsedParagraph, ParsedSection, SectionType } from '../types';

const SECTION_KEYWORDS: Record<string, SectionType> = {
  experience: 'experience',
  'work experience': 'experience',
  employment: 'experience',
  education: 'education',
  skills: 'skills',
  'technical skills': 'skills',
  projects: 'projects',
  summary: 'summary',
  objective: 'summary',
  certifications: 'certifications',
  certificates: 'certifications',
};

const URL_REGEX = /https?:\/\/[^\s,)>\]"']+/g;

export async function readDocument(): Promise<ParsedDocument> {
  return Word.run(async context => {
    const paragraphs = context.document.body.paragraphs;
    paragraphs.load('items');
    await context.sync();

    for (const p of paragraphs.items) {
      p.load('text,style,alignment');
      p.font.load('bold,italic,size,name');
    }
    await context.sync();

    const parsed: ParsedParagraph[] = paragraphs.items.map((p, index) => ({
      index,
      text: p.text.trim(),
      isBold: p.font.bold ?? false,
      isItalic: p.font.italic ?? false,
      fontSize: p.font.size ?? null,
      fontName: p.font.name ?? null,
      alignment: p.alignment,
      styleName: p.style,
      hyperlinks: (p.text.match(URL_REGEX) ?? []) as string[],
    }));

    return {
      paragraphs: parsed,
      sections: detectSections(parsed),
    };
  });
}

function detectSections(paragraphs: ParsedParagraph[]): ParsedSection[] {
  const sections: ParsedSection[] = [];
  let current: ParsedSection | null = null;

  for (const para of paragraphs) {
    if (!para.text) continue;

    const key = para.text.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const sectionType = SECTION_KEYWORDS[key];
    const looksLikeHeading =
      para.isBold || para.styleName.toLowerCase().includes('heading');

    if (sectionType && looksLikeHeading) {
      if (current) sections.push(current);
      current = { type: sectionType, title: para.text, titleIndex: para.index, paragraphs: [] };
    } else if (current) {
      current.paragraphs.push(para);
    }
  }

  if (current) sections.push(current);
  return sections;
}
