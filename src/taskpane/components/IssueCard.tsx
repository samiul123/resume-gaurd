import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X, MoreHorizontal } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  highlightOccurrences,
  clearHighlights,
  scrollToOccurrence,
  fixOccurrence,
  fixAllOccurrences,
  selectParagraph,
  highlightUrl,
  clearSelection,
} from '../office/writer';
import type { Issue } from '../types';

const SEVERITY_BORDER: Record<Issue['severity'], string> = {
  error: 'border-l-red-500 dark:border-l-red-400',
  warning: 'border-l-amber-500 dark:border-l-amber-400',
  info: 'border-l-blue-500 dark:border-l-blue-400',
};

const HIGHLIGHTED_BG: Record<Issue['severity'], string> = {
  error: 'bg-red-50 dark:bg-zinc-700',
  warning: 'bg-amber-50 dark:bg-zinc-700',
  info: 'bg-blue-50 dark:bg-zinc-700',
};

interface IssueCardProps {
  issue: Issue;
}

export default function IssueCard({ issue }: IssueCardProps) {
  const dismiss = useIssueStore(s => s.dismissIssue);
  const activeIssueId = useIssueStore(s => s.activeIssueId);
  const setActiveIssueId = useIssueStore(s => s.setActiveIssueId);
  const addIgnoreRule = useSettingsStore(s => s.addIgnoreRule);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [highlighted, setHighlighted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [locationQueue, setLocationQueue] = useState<string[]>(issue.locations ?? []);
  const [paraStep, setParaStep] = useState(0); // 0 or 1, cycles timeline paragraphs

  // Clear Word highlights when this card unmounts (e.g. tab switch)
  useEffect(() => {
    return () => {
      if (!highlightedRef.current) return;
      if (issue.searchText) {
        clearHighlights(issue.searchText);
      } else {
        clearSelection();
      }
    };
  // eslint-disable-next-line
  }, []);

  // When another card becomes active, clear this card's highlight silently
  const highlightedRef = useRef(highlighted);
  highlightedRef.current = highlighted;

  useEffect(() => {
    if (activeIssueId === issue.id || !highlightedRef.current) return;
    // Another card was activated — clean up our highlight without touching store
    if (issue.searchText) {
      clearHighlights(issue.searchText);
    } else {
      clearSelection();
    }
    setHighlighted(false);
    setParaStep(0);
  }, [activeIssueId, issue.id, issue.searchText, issue.type]);

  const canNavigate = !!issue.searchText && issue.type !== 'link';
  const canFix = !!(issue.searchText && issue.replacement);

  async function handleCardClick() {
    setActiveIssueId(issue.id);

    // ── Skill path ────────────────────────────────────────────────────────
    if (issue.searchText && issue.type !== 'link') {
      if (highlighted) {
        await scrollToOccurrence(issue.searchText, currentIndex);
        return;
      }
      // Optimistic UI: show highlight immediately, then do Office work
      setHighlighted(true);
      const count = await highlightOccurrences(issue.searchText);
      if (count > 0) {
        setTotal(count);
        setCurrentIndex(0);
        await scrollToOccurrence(issue.searchText, 0);
      } else {
        setHighlighted(false);
      }
      return;
    }

    // ── Link path: highlight URL text; fall back to paragraph select ──────
    if (issue.type === 'link' && issue.searchText) {
      if (highlighted) {
        await clearHighlights(issue.searchText);
        setHighlighted(false);
        return;
      }
      setHighlighted(true);
      const count = await highlightUrl(issue.searchText);
      if (count === 0 && issue.paragraphIndex !== undefined) {
        await selectParagraph(issue.paragraphIndex);
      }
      return;
    }

    // ── Paragraph-based path (format, duplicate, length, timeline) ────────
    if (issue.paragraphIndex === undefined) return;

    if (highlighted) {
      if (issue.paragraphIndex2 !== undefined) {
        // Timeline overlap: cycle between the two entry paragraphs
        const nextStep = (paraStep + 1) % 2;
        setParaStep(nextStep);
        await selectParagraph(nextStep === 0 ? issue.paragraphIndex : issue.paragraphIndex2);
      } else {
        await clearSelection();
        setHighlighted(false);
      }
      return;
    }

    setParaStep(0);
    setHighlighted(true);
    await selectParagraph(issue.paragraphIndex);
  }

  async function handlePrev() {
    if (!issue.searchText) return;
    const prev = (currentIndex - 1 + total) % total;
    setCurrentIndex(prev);
    await scrollToOccurrence(issue.searchText, prev);
  }

  async function handleNext() {
    if (!issue.searchText) return;
    const next = (currentIndex + 1) % total;
    setCurrentIndex(next);
    await scrollToOccurrence(issue.searchText, next);
  }

  async function handleFixOne() {
    if (!issue.searchText || !issue.replacement) return;
    setFixing(true);
    try {
      const newTotal = total - 1;
      if (newTotal === 0) {
        await fixOccurrence(issue.searchText, issue.replacement, currentIndex);
        setHighlighted(false);
        dismiss(issue.id);
      } else {
        const nextIndex = Math.min(currentIndex, newTotal - 1);
        setTotal(newTotal);
        setCurrentIndex(nextIndex);
        setLocationQueue(q => q.filter((_, i) => i !== currentIndex));
        await fixOccurrence(issue.searchText, issue.replacement, currentIndex, nextIndex);
      }
    } finally {
      setFixing(false);
    }
  }

  async function handleFixAll() {
    if (!issue.searchText || !issue.replacement) return;
    setFixing(true);
    try {
      await fixAllOccurrences(issue.searchText, issue.replacement);
      await clearHighlights(issue.replacement);
      setHighlighted(false);
      dismiss(issue.id);
    } finally {
      setFixing(false);
    }
  }

  async function handleDismiss() {
    if (highlighted) {
      if (issue.searchText) {
        await clearHighlights(issue.searchText);
      } else {
        await clearSelection();
      }
    }
    setActiveIssueId(null);
    dismiss(issue.id);
  }

  function handleAlwaysIgnore() {
    if (highlighted && issue.searchText) {
      clearHighlights(issue.searchText);
    }
    addIgnoreRule({
      id: crypto.randomUUID(),
      issueType: issue.type,
      value: issue.title,
      addedAt: new Date().toISOString(),
    });
    dismiss(issue.id);
    setMenuOpen(false);
  }

  const isNavigable = !!(issue.searchText || issue.paragraphIndex !== undefined);
  const cardBg = highlighted
    ? HIGHLIGHTED_BG[issue.severity]
    : isNavigable
      ? 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors'
      : 'bg-zinc-100 dark:bg-zinc-800';

  return (
    <div
      className={`border-l-2 rounded-r-md relative select-none ${SEVERITY_BORDER[issue.severity]} ${cardBg} ${isNavigable ? 'cursor-pointer' : ''}`}
    >
      <div className="flex justify-between items-start gap-2 p-2.5">
        <div
          className="flex items-start gap-2 flex-1 min-w-0"
          onClick={handleCardClick}
        >
          <div className="min-w-0">
            <div className="font-semibold text-zinc-900 dark:text-white text-[10px] leading-snug">
              {issue.title}
            </div>
            {issue.description && (
              <div className="text-zinc-500 dark:text-zinc-400 text-[9px] mt-0.5 leading-snug">
                {issue.description}
              </div>
            )}
            <div className="text-zinc-400 dark:text-zinc-600 text-[8px] mt-1 italic truncate">
              {locationQueue[currentIndex] ?? issue.location}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={handleDismiss}
            className="w-[18px] h-[18px] flex items-center justify-center rounded text-zinc-300 dark:text-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 transition-colors cursor-pointer"
            aria-label="Dismiss"
          >
            <X size={11} />
          </button>
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="w-[18px] h-[18px] flex items-center justify-center rounded text-zinc-300 dark:text-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 transition-colors"
            aria-label="More options"
          >
            <MoreHorizontal size={11} />
          </button>
        </div>
      </div>

      {highlighted && canNavigate && total > 0 && (
        <div className="flex items-center gap-1 mx-2.5 mb-2.5 pt-[7px] border-t border-zinc-200 dark:border-zinc-700">
          <div className="flex items-center gap-0.5">
            <button
              onClick={handlePrev}
              className="w-[18px] h-[18px] flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-medium tabular-nums px-1">
              {currentIndex + 1}/{total}
            </span>
            <button
              onClick={handleNext}
              className="w-[18px] h-[18px] flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight size={13} />
            </button>
          </div>
          {canFix && (
            <div className="flex gap-1 ml-auto">
              <button
                onClick={handleFixOne}
                disabled={fixing}
                className="text-[9px] font-semibold bg-emerald-600 text-white px-2.5 py-1 rounded hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Fix
              </button>
              <button
                onClick={handleFixAll}
                disabled={fixing}
                className="text-[9px] font-semibold bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 px-2.5 py-1 rounded hover:bg-zinc-300 dark:hover:bg-zinc-600 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Fix all
              </button>
            </div>
          )}
        </div>
      )}

      {menuOpen && (
        <div className="absolute right-2 top-8 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl z-10 py-1 min-w-max">
          <button
            onClick={handleAlwaysIgnore}
            className="block w-full text-left px-3 py-1.5 text-[10px] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            Always ignore this
          </button>
        </div>
      )}
    </div>
  );
}
