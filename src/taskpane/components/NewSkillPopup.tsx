import { useState } from 'react';
import { useIssueStore } from '../store/useIssueStore';
import { useDictStore } from '../store/useDictStore';
import { normalise } from '../utils';

export default function NewSkillPopup() {
  const [dismissed, setDismissed] = useState(false);
  const issues = useIssueStore(s => s.issues);
  const addEntry = useDictStore(s => s.addEntry);

  // Surface the first unresolved info-level skill issue as a prompt
  const prompt = issues.find(i => i.type === 'skill' && i.severity === 'info' && !dismissed);
  if (!prompt) return null;

  function handleAdd() {
    if (!prompt) return;
    // Extract raw skill name from title: 'Unknown skill: "Foo"'
    const match = prompt.title.match(/"([^"]+)"/);
    const raw = match ? match[1] : prompt.title;
    addEntry({
      id: crypto.randomUUID(),
      canonical: raw,
      normalised: normalise(raw),
      addedAt: new Date().toISOString(),
    });
    setDismissed(true);
  }

  return (
    <div className="absolute bottom-4 left-3 right-3 bg-white border border-blue-200 rounded-lg shadow-lg p-3 z-40">
      <div className="text-xs font-medium text-gray-800 mb-1">{prompt.title}</div>
      <div className="text-xs text-gray-600 mb-2">{prompt.description}</div>
      <div className="flex gap-2 justify-end">
        <button
          onClick={() => setDismissed(true)}
          className="text-xs text-gray-500 hover:text-gray-700"
        >
          Dismiss
        </button>
        <button
          onClick={handleAdd}
          className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
        >
          Add to dictionary
        </button>
      </div>
    </div>
  );
}
