import React, { useState, useRef } from 'react';
import {
  LayoutDashboard,
  BookMarked,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  ClipboardCheck,
  Library,
  Search,
  Sun,
  Moon,
  BookOpenCheck,
  Download,
  Upload,
  Menu,
  X,
  Languages
} from 'lucide-react';
import type { NavSection, ThemeMode } from '../../types';
import { useStudyStore } from '../../store/useStudyStore';
import { exportStateToJson, parseImportedState } from '../../lib/backup';

interface AppShellProps {
  active: NavSection;
  onSelect: (sec: NavSection) => void;
  onOpenSearch: () => void;
  dueCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  group: 'Workspace' | 'Four Skills' | 'Examination';
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
}> = [
  { id: 'dashboard', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
  { id: 'vocabulary', label: 'Lexicon & SRS', group: 'Workspace', icon: BookMarked },
  { id: 'listening', label: 'Listening', group: 'Four Skills', icon: Headphones },
  { id: 'reading', label: 'Reading', group: 'Four Skills', icon: BookOpen },
  { id: 'writing', label: 'Writing', group: 'Four Skills', icon: PenTool },
  { id: 'speaking', label: 'Speaking', group: 'Four Skills', icon: Mic },
  { id: 'mocktest', label: 'Mock Test', group: 'Examination', icon: ClipboardCheck },
  { id: 'reference', label: 'IPA, Grammar & Plan', group: 'Examination', icon: Library }
];

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Study Workspace',
  vocabulary: 'Academic Lexicon & Spaced Repetition',
  listening: 'Listening Studio',
  reading: 'Academic Reading',
  writing: 'Academic Writing Desk',
  speaking: 'Speaking Studio',
  mocktest: 'Computer-Delivered Mock Examination',
  reference: 'Phonetics, Grammar & Study Schedule'
};

export const AppShell: React.FC<AppShellProps> = ({
  active,
  onSelect,
  onOpenSearch,
  dueCount,
  children
}) => {
  const { state, setTheme, toggleImmersion, setAccent, importBackup } = useStudyStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const cycleTheme = () => {
    const order: ThemeMode[] = ['paper', 'sepia', 'dark'];
    const next = order[(order.indexOf(state.theme) + 1) % order.length];
    setTheme(next);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedState(String(reader.result || ''));
      if (parsed) {
        importBackup(parsed);
        setImportNotice('Backup restored.');
      } else {
        setImportNotice('Invalid backup file.');
      }
      setTimeout(() => setImportNotice(null), 2600);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderNavList = () => {
    const groups: Array<'Workspace' | 'Four Skills' | 'Examination'> = [
      'Workspace',
      'Four Skills',
      'Examination'
    ];
    return (
      <div className="space-y-5">
        {groups.map((grp) => (
          <div key={grp}>
            <div className="px-2.5 pb-1.5 text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              {grp}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
                const Icon = item.icon;
                const isActive = item.id === active;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.65} />
                    <span className="truncate">{item.label}</span>
                    {item.id === 'vocabulary' && dueCount > 0 && (
                      <span className="ml-auto font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                        {dueCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[232px] lg:fixed lg:inset-y-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] z-30">
        <div className="h-12 px-4 flex items-center gap-2.5 border-b border-[var(--border-hairline)] shrink-0">
          <div className="w-6 h-6 rounded bg-[var(--accent)] text-white flex items-center justify-center font-serif font-bold text-xs">
            8
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold tracking-tight leading-none">Lucas Band 8.0</div>
            <div className="text-[10.5px] font-mono text-[var(--text-muted)] mt-0.5">
              IELTS Academic
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {renderNavList()}
        </nav>

        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2 text-xs">
          <div className="flex items-center justify-between px-1 text-[11px] font-mono text-[var(--text-muted)]">
            <span>Streak: {state.streakDays}d</span>
            <span>{state.xp} XP</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => exportStateToJson(state)}
              className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)]"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
              Backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)]"
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={1.6} />
              Restore
            </button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          </div>
          {importNotice && (
            <div className="text-[11px] font-mono text-[var(--accent-text)] text-center">{importNotice}</div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 lg:hidden flex"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-64 max-w-[82vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-12 px-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
              <span className="font-semibold text-sm">Lucas Band 8.0</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">{renderNavList()}</div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 lg:pl-[232px] flex flex-col min-h-screen">
        {/* Crisp 48px Top Bar */}
        <header className="sticky top-0 z-20 h-12 px-4 sm:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-md border border-[var(--border-hairline)] text-[var(--text-ink)]"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <h1 className="text-[14px] font-semibold tracking-tight truncate">
              {SECTION_TITLES[active]}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-xs text-[var(--text-muted)] transition-colors"
            >
              <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Search lexicon...</span>
              <kbd className="hidden md:inline font-mono text-[10px] px-1 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                Ctrl K
              </kbd>
            </button>

            <select
              aria-label="Audio accent"
              value={state.accent}
              onChange={(e) => setAccent(e.target.value as 'en-GB' | 'en-AU' | 'en-US')}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] font-mono text-[var(--text-ink)]"
            >
              <option value="en-GB">UK</option>
              <option value="en-AU">AU</option>
              <option value="en-US">US</option>
            </select>

            <button
              type="button"
              onClick={toggleImmersion}
              title={
                state.immersionMode
                  ? 'English Immersion active (Vietnamese glosses hidden)'
                  : 'Bilingual study notes visible (click to hide Vietnamese)'
              }
              className={`inline-flex items-center gap-1.5 h-7 px-2 rounded-md border text-[11.5px] font-medium transition-colors ${
                state.immersionMode
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden md:inline">{state.immersionMode ? 'EN Only' : 'EN + VI'}</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${state.theme} (click to switch Paper / Sepia / Dark)`}
              className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)]"
            >
              {state.theme === 'paper' && <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />}
              {state.theme === 'sepia' && <BookOpenCheck className="w-3.5 h-3.5" strokeWidth={1.75} />}
              {state.theme === 'dark' && <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />}
              <span className="hidden sm:inline capitalize">{state.theme}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {children}
        </main>
      </div>
    </div>
  );
};
