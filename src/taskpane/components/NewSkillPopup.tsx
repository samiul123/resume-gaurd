import { useState } from 'react';
import { useIssueStore } from '../store/useIssueStore';
import { useDictStore } from '../store/useDictStore';
import { normalise } from '../utils';

export default function NewSkillPopup() {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const issues = useIssueStore(s => s.issues);
  const addEntry = useDictStore(s => s.addEntry);

  // Surface the first unresolved info-level skill issue as a prompt
  const prompt = issues.find(
    i => i.type === 'skill' && i.severity === 'info' && !dismissedIds.has(i.id)
  );
  if (!prompt) return null;

  // Parse raw token from title: 'Unknown skill: "Foo"'
  const rawMatch = prompt.title.match(/"([^"]+)"/);
  const raw = rawMatch ? rawMatch[1] : prompt.title;

  // Parse suggested canonical from description: 'Did you mean "Bar"?'
  const suggestMatch = prompt.description.match(/Did you mean "([^"]+)"/);
  const canonical = suggestMatch ? suggestMatch[1] : raw;

  function dismiss() {
    setDismissedIds(prev => new Set([...prev, prompt!.id]));
  }

  function handleAdd() {
    addEntry({
      id: crypto.randomUUID(),
      canonical,
      normalised: normalise(canonical),
      addedAt: new Date().toISOString(),
    });
    dismiss();
  }

  return (
    <div className="absolute bottom-4 left-3 right-3 bg-white border border-blue-200 rounded-lg shadow-lg p-3 z-40">
      <div className="text-xs font-medium text-gray-800 mb-1">{prompt.title}</div>
      <div className="text-xs text-gray-600 mb-2">
        {suggestMatch ? (
          <>Did you mean <span className="font-medium text-gray-800">"{canonical}"</span>?</>
        ) : (
          prompt.description
        )}
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={dismiss} className="text-xs text-gray-500 hover:text-gray-700">
          Dismiss
        </button>
        <button
          onClick={handleAdd}
          className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
        >
          Add "{canonical}"
        </button>
      </div>
    </div>
  );
}
