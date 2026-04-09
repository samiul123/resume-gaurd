import { useState } from 'react';
import { ChevronLeft, ChevronRight, X, MoreHorizontal } from 'lucide-react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  highlightOccurrences,
  clearHighlights,
  scrollToOccurrence,
  fixOccurrence,
  fixAllOccurrences,
} from '../office/writer';
import type { Issue } from '../types';

const SEVERITY_BORDER: Record<Issue['severity'], string> = {
  error: 'border-l-red-500 dark:border-l-red-400',
  warning: 'border-l-amber-500 dark:border-l-amber-400',
  info: 'border-l-blue-500 dark:border-l-blue-400',
};

const HIGHLIGHTED_BG: Record<Issue['severity'], string> = {
  error: 'bg-red-50 dark:bg-red-950/40',
  warning: 'bg-amber-50 dark:bg-amber-950/40',
  info: 'bg-blue-50 dark:bg-blue-950/40',
};

interface IssueCardProps {
  issue: Issue;
}

export default function IssueCard({ issue }: IssueCardProps) {
  const dismiss = useIssueStore(s => s.dismissIssue);
  const addIgnoreRule = useSettingsStore(s => s.addIgnoreRule);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [highlighted, setHighlighted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [locationQueue, setLocationQueue] = useState<string[]>(issue.locations ?? []);

  const canNavigate = !!issue.searchText;
  const canFix = !!(issue.searchText && issue.replacement);

  async function handleCardClick() {
    if (!issue.searchText) return;
    if (highlighted) {
      await scrollToOccurrence(issue.searchText, currentIndex);
      return;
    }
    const count = await highlightOccurrences(issue.searchText);
    if (count > 0) {
      setTotal(count);
      setCurrentIndex(0);
      setHighlighted(true);
      await scrollToOccurrence(issue.searchText, 0);
    }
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
    if (highlighted && issue.searchText) {
      await clearHighlights(issue.searchText);
    }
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

  const cardBg = highlighted ? HIGHLIGHTED_BG[issue.severity] : 'bg-zinc-100 dark:bg-zinc-800';

  return (
    <div
      className={`border-l-2 rounded-r-md relative ${SEVERITY_BORDER[issue.severity]} ${cardBg}`}
    >
      <div className="flex justify-between items-start gap-2 p-2.5">
        <div
          className={`flex items-start gap-2 flex-1 min-w-0 ${issue.searchText ? 'cursor-pointer' : ''}`}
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
            <div className="text-zinc-400 dark:text-zinc-600 text-[8px] mt-1 italic">
              {locationQueue[currentIndex] ?? issue.location}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={handleDismiss}
            className="w-[18px] h-[18px] flex items-center justify-center rounded text-zinc-300 dark:text-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 transition-colors"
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
              className="w-[18px] h-[18px] flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-medium tabular-nums px-1">
              {currentIndex + 1}/{total}
            </span>
            <button
              onClick={handleNext}
              className="w-[18px] h-[18px] flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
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
                className="text-[9px] font-semibold bg-emerald-600 text-white px-2.5 py-1 rounded hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                Fix
              </button>
              <button
                onClick={handleFixAll}
                disabled={fixing}
                className="text-[9px] font-semibold bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 px-2.5 py-1 rounded hover:bg-zinc-300 dark:hover:bg-zinc-600 disabled:opacity-50 transition-colors"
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
            className="block w-full text-left px-3 py-1.5 text-[10px] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            Always ignore this
          </button>
        </div>
      )}
    </div>
  );
}
