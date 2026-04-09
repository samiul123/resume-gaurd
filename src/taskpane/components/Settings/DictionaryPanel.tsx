import { useState } from 'react';
import { Pencil, Trash2, Check, X, Plus } from 'lucide-react';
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
    <div className="px-3 py-3 space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={newSkill}
          onChange={e => setNewSkill(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Add custom skill…"
          className="flex-1 text-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 rounded px-3 py-2 focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={handleAdd}
          className="flex items-center justify-center bg-emerald-600 text-white p-2 rounded hover:bg-emerald-700 transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="text-[9px] text-zinc-400 dark:text-zinc-600 text-center py-4 px-3">
          No custom entries yet.
        </p>
      ) : (
        <ul className="space-y-1">
          {entries.map(entry => (
            <li
              key={entry.id}
              className="flex items-center gap-2 py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
            >
              {editId === entry.id ? (
                <>
                  <input
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSaveEdit(entry.id)}
                    className="flex-1 text-[10px] bg-zinc-100 dark:bg-zinc-800 border border-emerald-500 text-zinc-900 dark:text-white rounded px-2 py-1 focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEdit(entry.id)}
                    className="text-emerald-500 hover:text-emerald-600 p-1"
                  >
                    <Check size={12} />
                  </button>
                  <button
                    onClick={() => setEditId(null)}
                    className="text-zinc-400 hover:text-zinc-600 p-1"
                  >
                    <X size={12} />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-[10px] font-medium text-zinc-900 dark:text-white">
                    {entry.canonical}
                  </span>
                  <button
                    onClick={() => { setEditId(entry.id); setEditValue(entry.canonical); }}
                    className="text-zinc-300 dark:text-zinc-600 hover:text-zinc-500 dark:hover:text-zinc-400 p-1 transition-colors"
                  >
                    <Pencil size={11} />
                  </button>
                  <button
                    onClick={() => removeEntry(entry.id)}
                    className="text-zinc-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 p-1 transition-colors"
                  >
                    <Trash2 size={11} />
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
