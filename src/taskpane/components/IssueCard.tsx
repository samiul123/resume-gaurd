import { useState } from 'react';
import { useIssueStore } from '../store/useIssueStore';
import { useSettingsStore } from '../store/useSettingsStore';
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

  async function handleFix() {
    if (!issue.fix) return;
    setFixing(true);
    try {
      await issue.fix();
      dismiss(issue.id);
    } finally {
      setFixing(false);
    }
  }

  function handleAlwaysIgnore() {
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
        <div className="flex-1 min-w-0">
          <div className="font-medium text-gray-900 text-xs leading-snug">{issue.title}</div>
          {issue.description && (
            <div className="text-gray-600 text-xs mt-0.5 leading-snug">{issue.description}</div>
          )}
          <div className="text-gray-400 text-xs mt-0.5 truncate">{issue.location}</div>
        </div>
        <div className="flex gap-1 items-center shrink-0">
          {issue.fix && (
            <button
              onClick={handleFix}
              disabled={fixing}
              className="text-xs bg-blue-600 text-white px-1.5 py-0.5 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              Fix
            </button>
          )}
          <button
            onClick={() => dismiss(issue.id)}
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
