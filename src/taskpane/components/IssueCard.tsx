import { useState } from 'react';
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

const SEVERITY_STYLES: Record<Issue['severity'], string> = {
  error: 'border-l-red-500 bg-red-50',
  warning: 'border-l-yellow-500 bg-yellow-50',
  info: 'border-l-blue-500 bg-blue-50',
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
      await fixOccurrence(issue.searchText, issue.replacement, currentIndex);
      const newTotal = total - 1;
      if (newTotal === 0) {
        setHighlighted(false);
        dismiss(issue.id);
      } else {
        const nextIndex = Math.min(currentIndex, newTotal - 1);
        setTotal(newTotal);
        setCurrentIndex(nextIndex);
        await scrollToOccurrence(issue.searchText, nextIndex);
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
    <div className={`border-l-4 p-3 mb-2 relative rounded-sm ${SEVERITY_STYLES[issue.severity]}`}>
      <div className="flex justify-between items-start gap-2">
        <div
          className={`flex-1 min-w-0 ${issue.searchText ? 'cursor-pointer' : ''}`}
          onClick={handleCardClick}
        >
          <div className="font-medium text-gray-900 text-xs leading-snug">{issue.title}</div>
          {issue.description && (
            <div className="text-gray-600 text-xs mt-0.5 leading-snug">{issue.description}</div>
          )}
          <div className="text-gray-400 text-xs mt-0.5 truncate">{issue.location}</div>
        </div>
        <div className="flex gap-1 items-center shrink-0">
          <button
            onClick={handleDismiss}
            className="text-gray-400 hover:text-gray-600 text-sm leading-none px-0.5"
            aria-label="Dismiss"
          >
            ×
          </button>
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="text-gray-400 hover:text-gray-600 text-xs px-0.5"
            aria-label="More options"
          >
            ⋯
          </button>
        </div>
      </div>

      {/* Navigation + fix controls — shown after card is clicked */}
      {highlighted && canNavigate && total > 0 && (
        <div className="flex items-center gap-1 mt-2 pt-2 border-t border-gray-200">
          <button
            onClick={handlePrev}
            className="text-gray-500 hover:text-gray-800 text-xs px-1"
            aria-label="Previous"
          >
            ‹
          </button>
          <span className="text-xs text-gray-500">{currentIndex + 1}/{total}</span>
          <button
            onClick={handleNext}
            className="text-gray-500 hover:text-gray-800 text-xs px-1"
            aria-label="Next"
          >
            ›
          </button>
          {canFix && (
            <div className="flex gap-1 ml-auto">
              <button
                onClick={handleFixOne}
                disabled={fixing}
                className="text-xs bg-blue-600 text-white px-1.5 py-0.5 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                Fix this
              </button>
              <button
                onClick={handleFixAll}
                disabled={fixing}
                className="text-xs bg-blue-800 text-white px-1.5 py-0.5 rounded hover:bg-blue-900 disabled:opacity-50"
              >
                Fix all
              </button>
            </div>
          )}
        </div>
      )}

      {menuOpen && (
        <div className="absolute right-2 top-8 bg-white border border-gray-200 rounded shadow-lg z-10 py-1 min-w-max">
          <button
            onClick={handleAlwaysIgnore}
            className="block w-full text-left px-3 py-1.5 text-xs hover:bg-gray-100"
          >
            Always ignore this
          </button>
        </div>
      )}
    </div>
  );
}
