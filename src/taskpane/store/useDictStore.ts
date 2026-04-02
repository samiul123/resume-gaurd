import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DictEntry } from '../types';
import { normalise } from '../utils';

interface DictState {
  entries: DictEntry[];
  addEntry: (entry: DictEntry) => void;
  removeEntry: (id: string) => void;
  updateEntry: (id: string, canonical: string) => void;
}

export const useDictStore = create<DictState>()(
  persist(
    set => ({
      entries: [],
      addEntry: entry => set(state => ({ entries: [...state.entries, entry] })),
      removeEntry: id => set(state => ({ entries: state.entries.filter(e => e.id !== id) })),
      updateEntry: (id, canonical) =>
        set(state => ({
          entries: state.entries.map(e =>
            e.id === id ? { ...e, canonical, normalised: normalise(canonical) } : e
          ),
        })),
    }),
    { name: 'resume-guard-dict' }
  )
);
