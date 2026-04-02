import { useState } from 'react';
import { useDictStore } from '../../store/useDictStore';
import { normalise } from '../../utils';

export default function DictionaryPanel() {
  const { entries, addEntry, removeEntry, updateEntry } = useDictStore();
  const [newSkill, setNewSkill] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  function handleAdd() {
    const canonical = newSkill.trim();
    if (!canonical) return;
    addEntry({
      id: crypto.randomUUID(),
      canonical,
      normalised: normalise(canonical),
      addedAt: new Date().toISOString(),
    });
    setNewSkill('');
  }

  function handleSaveEdit(id: string) {
    const canonical = editValue.trim();
    if (canonical) updateEntry(id, canonical);
    setEditId(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={newSkill}
          onChange={e => setNewSkill(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Add custom skill…"
          className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-400"
        />
        <button
          onClick={handleAdd}
          className="text-sm bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
        >
          Add
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-gray-400">No custom entries yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {entries.map(entry => (
            <li key={entry.id} className="flex items-center gap-2">
              {editId === entry.id ? (
                <>
                  <input
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSaveEdit(entry.id)}
                    className="flex-1 text-sm border border-gray-300 rounded px-2 py-0.5 focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEdit(entry.id)}
                    className="text-xs text-blue-600 hover:text-blue-800"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditId(null)}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm">{entry.canonical}</span>
                  <button
                    onClick={() => { setEditId(entry.id); setEditValue(entry.canonical); }}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => removeEntry(entry.id)}
                    className="text-xs text-red-400 hover:text-red-600"
                  >
                    ×
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
