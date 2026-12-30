export type ThemeMode = 'paper' | 'sepia' | 'dark';
export type NavSection =
  | 'dashboard'
  | 'vocabulary'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'speaking'
  | 'mocktest'
  | 'reference';

export interface VocabItem {
  id: string;
  word: string;
  meaning: string;
  topic: string;
  band: string;
  type: string;
  ipa: string;
  col?: string;
  syn?: string;
  ant?: string;
  family?: string;
  tip?: string;
  ex?: string;
  pos?: string;
  gram?: string;
  reg?: string;
}

export interface SrsRecord {
  level: number;
  ease: number;
  interval: number;
  due: number;
  reps: number;
}

export interface ErrorNote {
  id: number;
  skill: 'Listening' | 'Reading' | 'Writing' | 'Speaking';
  wrong: string;
  fix: string;
  note?: string;
  resolved: boolean;
  createdAt: number;
}

export interface MockHistoryEntry {
  id: string;
  date: string;
  setTitle: string;
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
  overall: number;
}

export interface StudyState {
  version: number;
  theme: ThemeMode;
  immersionMode: boolean; // true = hide Vietnamese glosses
  accent: 'en-GB' | 'en-AU' | 'en-US';
  speechRate: number;
  dailyGoal: number;
  targetBand: number;
  examDate: string;
  skillBands: { L: number; R: number; W: number; S: number };
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  reviewedToday: number;
  reviewedTodayDate: string;
  srs: Record<string, SrsRecord>;
  starredIds: string[];
  customWords: VocabItem[];
  customTips: Record<string, string>;
  completedListening: string[];
  completedReading: string[];
  completedWriting: string[];
  writingDrafts: Record<string, string>;
  readingHighlights: Record<string, string[]>;
  readingNotes: Record<string, string>;
  errorNotes: ErrorNote[];
  mockHistory: MockHistoryEntry[];
  completedPlanWeeks: string[];
}
