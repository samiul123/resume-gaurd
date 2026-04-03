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

const SEVERITY_DOT: Record<Issue['severity'], string> = {
  error: 'bg-red-500 dark:bg-[#ff453a]',
  warning: 'bg-amber-400 dark:bg-[#ffd60a]',
  info: 'bg-blue-500 dark:bg-[#0a84ff]',
};

const SEVERITY_BORDER: Record<Issue['severity'], string> = {
  error: 'border-l-red-500 dark:border-l-[#ff453a]',
  warning: 'border-l-amber-400 dark:border-l-[#ffd60a]',
  info: 'border-l-blue-500 dark:border-l-[#0a84ff]',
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

  return (
    <div className={`border-l-[3px] rounded-r-lg p-3 mb-2 relative bg-white dark:bg-[#2c2c2e] shadow-sm ${SEVERITY_BORDER[issue.severity]}`}>
      <div className="flex justify-between items-start gap-2">
        <div
          className={`flex items-start gap-2 flex-1 min-w-0 ${issue.searchText ? 'cursor-pointer' : ''}`}
          onClick={handleCardClick}
        >
          <span className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${SEVERITY_DOT[issue.severity]}`} />
          <div className="min-w-0">
            <div className="font-semibold text-gray-800 dark:text-white text-xs leading-snug">{issue.title}</div>
            {issue.description && (
              <div className="text-gray-500 dark:text-[#98989d] text-xs mt-0.5 leading-snug">{issue.description}</div>
            )}
            <div className="text-gray-400 dark:text-[#636366] text-[10px] mt-1 italic">
              {locationQueue[currentIndex] ?? issue.location}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={handleDismiss}
            className="p-1 rounded-md text-gray-300 dark:text-[#636366] hover:text-gray-500 dark:hover:text-[#98989d] hover:bg-gray-100 dark:hover:bg-[#3a3a3c] transition-colors"
            aria-label="Dismiss"
          >
            <X size={12} />
          </button>
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="p-1 rounded-md text-gray-300 dark:text-[#636366] hover:text-gray-500 dark:hover:text-[#98989d] hover:bg-gray-100 dark:hover:bg-[#3a3a3c] transition-colors"
            aria-label="More options"
          >
            <MoreHorizontal size={12} />
          </button>
        </div>
      </div>

      {highlighted && canNavigate && total > 0 && (
        <div className="flex items-center gap-1 mt-2 pt-2 border-t border-gray-100 dark:border-[#3a3a3c]">
          <div className="flex items-center gap-0.5">
            <button
              onClick={handlePrev}
              className="p-0.5 rounded text-gray-400 dark:text-[#98989d] hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#3a3a3c] transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-xs text-gray-400 dark:text-[#98989d] font-medium tabular-nums">{currentIndex + 1}/{total}</span>
            <button
              onClick={handleNext}
              className="p-0.5 rounded text-gray-400 dark:text-[#98989d] hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#3a3a3c] transition-colors"
              aria-label="Next"
            >
              <ChevronRight size={14} />
            </button>
          </div>
          {canFix && (
            <div className="flex gap-1 ml-auto">
              <button
                onClick={handleFixOne}
                disabled={fixing}
                className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
              >
                Fix
              </button>
              <button
                onClick={handleFixAll}
                disabled={fixing}
                className="text-xs bg-gray-700 dark:bg-[#3a3a3c] text-white px-2 py-0.5 rounded-md hover:bg-gray-800 dark:hover:bg-[#48484a] disabled:opacity-50 transition-colors font-medium"
              >
                Fix all
              </button>
            </div>
          )}
        </div>
      )}

      {menuOpen && (
        <div className="absolute right-2 top-8 bg-white dark:bg-[#3a3a3c] border border-gray-100 dark:border-[#48484a] rounded-lg shadow-lg z-10 py-1 min-w-max">
          <button
            onClick={handleAlwaysIgnore}
            className="block w-full text-left px-3 py-1.5 text-xs text-gray-600 dark:text-[#98989d] hover:bg-gray-50 dark:hover:bg-[#48484a] transition-colors"
          >
            Always ignore this
          </button>
        </div>
      )}
    </div>
  );
}
