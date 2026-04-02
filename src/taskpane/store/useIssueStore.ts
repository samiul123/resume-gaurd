import { create } from 'zustand';
import type { Issue } from '../types';

interface IssueState {
  issues: Issue[];
  setIssues: (issues: Issue[]) => void;
  dismissIssue: (id: string) => void;
  clearIssues: () => void;
}

export const useIssueStore = create<IssueState>(set => ({
  issues: [],
  setIssues: issues => set({ issues }),
  dismissIssue: id => set(state => ({ issues: state.issues.filter(i => i.id !== id) })),
  clearIssues: () => set({ issues: [] }),
}));
