import type { Issue, Settings } from '../types';
import { readDocument } from '../office/reader';
import { useDictStore } from '../store/useDictStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { checkSkills } from './skillsChecker';
import { checkTimeline } from './timelineChecker';
import { checkFormat } from './formatChecker';
import { checkDuplicates } from './duplicateChecker';
import { checkLength } from './lengthChecker';
import { checkLinks } from './linkChecker';

export async function runScan(settings: Settings): Promise<Issue[]> {
  const doc = await readDocument();
  const dictEntries = useDictStore.getState().entries;
  const ignoreRules = useSettingsStore.getState().ignoreRules;

  const results = await Promise.all([
    Promise.resolve(
      settings.officialSpellingsEnabled ? checkSkills(doc, dictEntries, ignoreRules) : []
    ),
    Promise.resolve(checkTimeline(doc, ignoreRules)),
    Promise.resolve(checkFormat(doc, ignoreRules)),
    Promise.resolve(checkDuplicates(doc, ignoreRules)),
    Promise.resolve(checkLength(doc, ignoreRules)),
    settings.linkValidationEnabled ? checkLinks(doc, ignoreRules) : Promise.resolve([]),
  ]);

  return results.flat();
}
