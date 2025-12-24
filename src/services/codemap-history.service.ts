
import { Injectable, signal } from '@angular/core';
import { CodeMap } from '../models/codemap.model';

const HISTORY_KEY = 'codemap_history';
const MAX_HISTORY_ITEMS = 10;

@Injectable({
  providedIn: 'root',
})
export class CodemapHistoryService {
  history = signal<CodeMap[]>(this.loadHistoryFromStorage());

  private loadHistoryFromStorage(): CodeMap[] {
    try {
      const storedHistory = localStorage.getItem(HISTORY_KEY);
      return storedHistory ? JSON.parse(storedHistory) : [];
    } catch (e) {
      console.error('Failed to load history from localStorage', e);
      return [];
    }
  }

  addToHistory(codemap: CodeMap) {
    this.history.update(currentHistory => {
      // Avoid duplicates based on ID
      const newHistory = currentHistory.filter(item => item.id !== codemap.id);
      newHistory.unshift(codemap);
      
      // Limit history size
      if (newHistory.length > MAX_HISTORY_ITEMS) {
        newHistory.pop();
      }
      
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
      } catch (e) {
        console.error('Failed to save history to localStorage', e);
      }

      return newHistory;
    });
  }

  clearHistory() {
    this.history.set([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch (e) {
      console.error('Failed to clear history from localStorage', e);
    }
  }
}
