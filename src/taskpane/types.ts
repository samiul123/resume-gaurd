export interface Issue {
  id: string;
  type: 'skill' | 'timeline' | 'format' | 'duplicate' | 'length' | 'link';
  severity: 'error' | 'warning' | 'info';
  title: string;
  description: string;
  location: string;
  locations?: string[];
  searchText?: string;
  replacement?: string;
  paragraphIndex?: number;   // 0-based paragraph index for click-to-navigate (format, duplicate, length, link, timeline)
  paragraphIndex2?: number;  // second paragraph for timeline overlap cycling
  fix?: () => Promise<void>;
}

export interface DictEntry {
  id: string;
  normalised: string; // lookup key: lowercase, stripped punctuation
  canonical: string;  // display form e.g. "JavaScript"
  addedAt: string;
}

export interface IgnoreRule {
  id: string;
  issueType: Issue['type'];
  value: string;
  addedAt: string;
}

export interface Settings {
  autoScanDirs: string[];
  liveScanEnabled: boolean;
  officialSpellingsEnabled: boolean;
  linkValidationEnabled: boolean;
  showPassedChecks: boolean;
  theme: 'system' | 'dark' | 'light';
  fontSize: 'small' | 'medium' | 'large';
}

export type SectionType =
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'summary'
  | 'certifications'
  | 'other';

export interface ParsedParagraph {
  index: number;
  text: string;
  isBold: boolean | null;    // null = mixed bold within the paragraph (Office.js signal)
  isItalic: boolean | null;  // null = mixed italic within the paragraph
  isUnderline: boolean;
  isAllCaps: boolean;
  fontSize: number | null;
  fontName: string | null;
  alignment: string;
  leftIndent: number;   // paragraph left indent in points; > 0 for list/bullet paragraphs
  styleName: string;
  hyperlinks: string[];
}

export interface ParsedSection {
  type: SectionType;
  title: string;
  titleIndex: number;
  paragraphs: ParsedParagraph[];
}

export interface ParsedDocument {
  paragraphs: ParsedParagraph[];
  sections: ParsedSection[];
}

export interface NewSkillPrompt {
  raw: string;
  suggested: string | null;
}
