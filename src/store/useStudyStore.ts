import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ErrorNote, MockHistoryEntry, StudyState, ThemeMode, VocabItem } from '../types';
import { reviewSrs } from './sm2';

const STORAGE_KEY = 'lucas_ielts_state_v1';

const todayIso = () => new Date().toISOString().slice(0, 10);

export function createDefaultState(): StudyState {
  const today = todayIso();
  return {
    version: 1,
    theme: 'paper',
    immersionMode: false,
    accent: 'en-GB',
    speechRate: 0.92,
    dailyGoal: 20,
    targetBand: 8.0,
    examDate: '',
    skillBands: { L: 6.0, R: 6.0, W: 5.5, S: 5.5 },
    xp: 0,
    streakDays: 1,
    lastActiveDate: today,
    reviewedToday: 0,
    reviewedTodayDate: today,
    srs: {},
    starredIds: [],
    customWords: [],
    customTips: {},
    completedListening: [],
    completedReading: [],
    completedWriting: [],
    writingDrafts: {},
    readingHighlights: {},
    readingNotes: {},
    errorNotes: [],
    mockHistory: [],
    completedPlanWeeks: []
  };
}

function migrateLegacyState(): StudyState {
  const base = createDefaultState();
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) {
      const parsed = JSON.parse(existing) as Partial<StudyState>;
      const merged: StudyState = { ...base, ...parsed };
      if (merged.reviewedTodayDate !== todayIso()) {
        merged.reviewedToday = 0;
        merged.reviewedTodayDate = todayIso();
      }
      return merged;
    }

    // One-time seamless migration from legacy HTML app (lexiband_75_v2 & companions)
    const legacyRaw = localStorage.getItem('lexiband_75_v2');
    if (legacyRaw) {
      const leg = JSON.parse(legacyRaw);
      if (leg.srs && typeof leg.srs === 'object') base.srs = leg.srs;
      if (Array.isArray(leg.starred)) base.starredIds = leg.starred;
      if (Array.isArray(leg.customWords)) base.customWords = leg.customWords;
      if (typeof leg.xp === 'number') base.xp = leg.xp;
      if (leg.bands && typeof leg.bands === 'object') {
        base.skillBands = {
          L: Number(leg.bands.L) || 6.0,
          R: Number(leg.bands.R) || 6.0,
          W: Number(leg.bands.W) || 5.5,
          S: Number(leg.bands.S) || 5.5
        };
      }
    }

    const legacyErrors = localStorage.getItem('lexiband_v42_errors');
    if (legacyErrors) {
      const arr = JSON.parse(legacyErrors);
      if (Array.isArray(arr)) {
        base.errorNotes = arr.map((e: Record<string, unknown>, idx: number) => ({
          id: Number(e.id) || Date.now() + idx,
          skill: (['Listening', 'Reading', 'Writing', 'Speaking'].includes(String(e.skill))
            ? String(e.skill)
            : 'Writing') as ErrorNote['skill'],
          wrong: String(e.wrong || ''),
          fix: String(e.fix || ''),
          note: String(e.note || ''),
          resolved: Boolean(e.done),
          createdAt: Date.now()
        }));
      }
    }

    const legacyNotes = localStorage.getItem('lexiband_v39_read_notes');
    if (legacyNotes) {
      const parsedNotes = JSON.parse(legacyNotes);
      if (parsedNotes && typeof parsedNotes === 'object') base.readingNotes = parsedNotes;
    }

    const legacyTips = localStorage.getItem('lexiband_v41_custom_tips');
    if (legacyTips) {
      const parsedTips = JSON.parse(legacyTips);
      if (parsedTips && typeof parsedTips === 'object') base.customTips = parsedTips;
    }
  } catch {
    // Fallback safely to default state
  }
  return base;
}

interface StudyContextValue {
  state: StudyState;
  setTheme: (theme: ThemeMode) => void;
  toggleImmersion: () => void;
  setAccent: (accent: StudyState['accent']) => void;
  setSpeechRate: (rate: number) => void;
  updateBands: (bands: StudyState['skillBands']) => void;
  setTargetBand: (band: number) => void;
  setExamDate: (date: string) => void;
  rateVocabCard: (id: string, rating: 1 | 2 | 3 | 4) => void;
  toggleStarred: (id: string) => void;
  addCustomWord: (word: VocabItem) => void;
  saveCustomTip: (id: string, tip: string) => void;
  markCompleted: (kind: 'listening' | 'reading' | 'writing', id: string) => void;
  saveWritingDraft: (promptId: string, text: string) => void;
  addReadingHighlight: (lessonId: string, phrase: string) => void;
  clearReadingHighlights: (lessonId: string) => void;
  saveReadingNote: (lessonId: string, note: string) => void;
  addErrorNote: (note: Omit<ErrorNote, 'id' | 'resolved' | 'createdAt'>) => void;
  toggleErrorResolved: (id: number) => void;
  deleteErrorNote: (id: number) => void;
  recordMockResult: (entry: MockHistoryEntry) => void;
  togglePlanWeek: (weekKey: string) => void;
  addXp: (amount: number) => void;
  importBackup: (partial: Partial<StudyState>) => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudyState>(() => migrateLegacyState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota full
    }
  }, [state]);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', state.theme);
    if (state.theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
  }, [state.theme]);

  const touchActivity = (prev: StudyState): Partial<StudyState> => {
    const today = todayIso();
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    let streakDays = prev.streakDays;
    if (prev.lastActiveDate !== today) {
      streakDays = prev.lastActiveDate === yesterday ? prev.streakDays + 1 : 1;
    }
    const reviewedToday = prev.reviewedTodayDate === today ? prev.reviewedToday : 0;
    return { lastActiveDate: today, streakDays, reviewedToday, reviewedTodayDate: today };
  };

  const setTheme = useCallback((theme: ThemeMode) => setState((s) => ({ ...s, theme })), []);
  const toggleImmersion = useCallback(() => setState((s) => ({ ...s, immersionMode: !s.immersionMode })), []);
  const setAccent = useCallback((accent: StudyState['accent']) => setState((s) => ({ ...s, accent })), []);
  const setSpeechRate = useCallback((speechRate: number) => setState((s) => ({ ...s, speechRate })), []);
  const updateBands = useCallback((skillBands: StudyState['skillBands']) => setState((s) => ({ ...s, skillBands })), []);
  const setTargetBand = useCallback((targetBand: number) => setState((s) => ({ ...s, targetBand })), []);
  const setExamDate = useCallback((examDate: string) => setState((s) => ({ ...s, examDate })), []);

  const rateVocabCard = useCallback((id: string, rating: 1 | 2 | 3 | 4) => {
    setState((s) => {
      const act = touchActivity(s);
      const nextRec = reviewSrs(s.srs[id], rating);
      return {
        ...s,
        ...act,
        xp: s.xp + (rating >= 3 ? 10 : 4),
        reviewedToday: (act.reviewedToday ?? s.reviewedToday) + 1,
        srs: { ...s.srs, [id]: nextRec }
      };
    });
  }, []);

  const toggleStarred = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      starredIds: s.starredIds.includes(id)
        ? s.starredIds.filter((x) => x !== id)
        : [...s.starredIds, id]
    }));
  }, []);

  const addCustomWord = useCallback((word: VocabItem) => {
    setState((s) => ({ ...s, customWords: [word, ...s.customWords] }));
  }, []);

  const saveCustomTip = useCallback((id: string, tip: string) => {
    setState((s) => ({ ...s, customTips: { ...s.customTips, [id]: tip } }));
  }, []);

  const markCompleted = useCallback((kind: 'listening' | 'reading' | 'writing', id: string) => {
    setState((s) => {
      const key =
        kind === 'listening'
          ? 'completedListening'
          : kind === 'reading'
            ? 'completedReading'
            : 'completedWriting';
      const arr = s[key];
      if (arr.includes(id)) return s;
      return { ...s, ...touchActivity(s), xp: s.xp + 25, [key]: [...arr, id] };
    });
  }, []);

  const saveWritingDraft = useCallback((promptId: string, text: string) => {
    setState((s) => ({ ...s, writingDrafts: { ...s.writingDrafts, [promptId]: text } }));
  }, []);

  const addReadingHighlight = useCallback((lessonId: string, phrase: string) => {
    const clean = phrase.trim();
    if (clean.length < 2) return;
    setState((s) => {
      const existing = s.readingHighlights[lessonId] || [];
      if (existing.includes(clean)) return s;
      return {
        ...s,
        readingHighlights: { ...s.readingHighlights, [lessonId]: [...existing, clean] }
      };
    });
  }, []);

  const clearReadingHighlights = useCallback((lessonId: string) => {
    setState((s) => ({
      ...s,
      readingHighlights: { ...s.readingHighlights, [lessonId]: [] }
    }));
  }, []);

  const saveReadingNote = useCallback((lessonId: string, note: string) => {
    setState((s) => ({ ...s, readingNotes: { ...s.readingNotes, [lessonId]: note } }));
  }, []);

  const addErrorNote = useCallback((note: Omit<ErrorNote, 'id' | 'resolved' | 'createdAt'>) => {
    setState((s) => ({
      ...s,
      errorNotes: [
        { ...note, id: Date.now(), resolved: false, createdAt: Date.now() },
        ...s.errorNotes
      ]
    }));
  }, []);

  const toggleErrorResolved = useCallback((id: number) => {
    setState((s) => ({
      ...s,
      errorNotes: s.errorNotes.map((n) => (n.id === id ? { ...n, resolved: !n.resolved } : n))
    }));
  }, []);

  const deleteErrorNote = useCallback((id: number) => {
    setState((s) => ({ ...s, errorNotes: s.errorNotes.filter((n) => n.id !== id) }));
  }, []);

  const recordMockResult = useCallback((entry: MockHistoryEntry) => {
    setState((s) => ({
      ...s,
      ...touchActivity(s),
      xp: s.xp + 50,
      skillBands: {
        L: entry.listening,
        R: entry.reading,
        W: entry.writing,
        S: entry.speaking
      },
      mockHistory: [entry, ...s.mockHistory].slice(0, 30)
    }));
  }, []);

  const togglePlanWeek = useCallback((weekKey: string) => {
    setState((s) => ({
      ...s,
      completedPlanWeeks: s.completedPlanWeeks.includes(weekKey)
        ? s.completedPlanWeeks.filter((x) => x !== weekKey)
        : [...s.completedPlanWeeks, weekKey]
    }));
  }, []);

  const addXp = useCallback((amount: number) => {
    setState((s) => ({ ...s, ...touchActivity(s), xp: s.xp + amount }));
  }, []);

  const importBackup = useCallback((partial: Partial<StudyState>) => {
    setState((s) => ({ ...s, ...partial }));
  }, []);

  return React.createElement(
    StudyContext.Provider,
    {
      value: {
        state,
        setTheme,
        toggleImmersion,
        setAccent,
        setSpeechRate,
        updateBands,
        setTargetBand,
        setExamDate,
        rateVocabCard,
        toggleStarred,
        addCustomWord,
        saveCustomTip,
        markCompleted,
        saveWritingDraft,
        addReadingHighlight,
        clearReadingHighlights,
        saveReadingNote,
        addErrorNote,
        toggleErrorResolved,
        deleteErrorNote,
        recordMockResult,
        togglePlanWeek,
        addXp,
        importBackup
      }
    },
    children
  );
};

export function useStudyStore(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudyStore must be used inside StudyProvider');
  return ctx;
}
