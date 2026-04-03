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
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={newSkill}
          onChange={e => setNewSkill(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="Add custom skill…"
          className="flex-1 text-xs bg-gray-100 dark:bg-[#3a3a3c] border border-gray-200 dark:border-[#48484a] text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-[#636366] rounded-lg px-3 py-2 focus:outline-none focus:border-blue-400 dark:focus:border-blue-500"
        />
        <button
          onClick={handleAdd}
          className="flex items-center justify-center bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={16} />
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-gray-400 dark:text-[#636366] text-center py-4">No custom entries yet.</p>
      ) : (
        <ul className="space-y-1">
          {entries.map(entry => (
            <li key={entry.id} className="flex items-center gap-2 py-1.5 border-b border-gray-100 dark:border-[#3a3a3c] last:border-0">
              {editId === entry.id ? (
                <>
                  <input
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSaveEdit(entry.id)}
                    className="flex-1 text-xs bg-gray-100 dark:bg-[#3a3a3c] border border-blue-400 text-gray-800 dark:text-white rounded-lg px-2 py-1 focus:outline-none"
                    autoFocus
                  />
                  <button onClick={() => handleSaveEdit(entry.id)} className="text-green-500 hover:text-green-600 p-1">
                    <Check size={12} />
                  </button>
                  <button onClick={() => setEditId(null)} className="text-gray-400 hover:text-gray-600 p-1">
                    <X size={12} />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-xs text-gray-700 dark:text-white">{entry.canonical}</span>
                  <button
                    onClick={() => { setEditId(entry.id); setEditValue(entry.canonical); }}
                    className="text-gray-300 dark:text-[#636366] hover:text-gray-500 dark:hover:text-[#98989d] p-1 transition-colors"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    onClick={() => removeEntry(entry.id)}
                    className="text-gray-300 dark:text-[#636366] hover:text-red-500 dark:hover:text-red-400 p-1 transition-colors"
                  >
                    <Trash2 size={12} />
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
