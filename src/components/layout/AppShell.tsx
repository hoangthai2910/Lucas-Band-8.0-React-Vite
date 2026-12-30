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
    const docWithVT = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (docWithVT.startViewTransition) {
      docWithVT.startViewTransition(() => setTheme(next));
    } else {
      setTheme(next);
    }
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
                    className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold shadow-[inset_0_0_0_1px_rgba(30,58,138,0.14)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] hover:translate-x-0.5'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent)]"
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={isActive ? 2 : 1.65} />
                    <span className="truncate">{item.label}</span>
                    {item.id === 'vocabulary' && dueCount > 0 && (
                      <span className="ml-auto font-mono text-[10.5px] px-1.5 py-0.5 rounded-full tabular-nums bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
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
    <div className="min-h-screen flex bg-transparent text-[var(--text-ink)]">
      <div className="scroll-progress-bar" aria-hidden="true" />
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[240px] lg:fixed lg:inset-y-0 border-r border-[var(--border-hairline)] glass-chrome z-30">
        <div className="h-14 px-4 flex items-center gap-3 border-b border-[var(--border-hairline)] shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--accent-2)] via-[var(--accent)] to-[#112254] text-white flex items-center justify-center font-serif font-bold text-xs shadow-[0_4px_12px_-3px_rgba(30,58,138,0.5),inset_0_1px_0_rgba(255,255,255,0.28)]">
            8.0
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold tracking-tight leading-none">Lucas Band 8.0</div>
            <div className="text-[10.5px] font-mono text-[var(--text-muted)] mt-1">
              IELTS Academic
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {renderNavList()}
        </nav>

        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2.5 text-xs">
          <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[var(--bg-subtle)]/80 border border-[var(--border-hairline)] text-[11px] font-mono tabular-nums">
            <span className="text-[var(--text-ink)] font-semibold">🔥 {state.streakDays}d streak</span>
            <span className="text-[var(--accent-text)] font-semibold">{state.xp} XP</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => exportStateToJson(state)}
              className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
              Backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-colors"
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
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm lg:hidden flex"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-64 max-w-[82vw] h-full glass-chrome border-r border-[var(--border-hairline)] flex flex-col animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
              <span className="font-semibold text-sm tracking-tight">Lucas Band 8.0</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">{renderNavList()}</div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 lg:pl-[240px] flex flex-col min-h-screen">
        {/* Crisp 56px Glass Top Bar */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 border-b border-[var(--border-hairline)] glass-chrome flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-ink)]"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <h1 className="text-[14.5px] font-semibold tracking-tight truncate">
              {SECTION_TITLES[active]}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-all shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Search lexicon...</span>
              <kbd className="hidden md:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] kbd-keycap">
                Ctrl K
              </kbd>
            </button>

            <select
              aria-label="Audio accent"
              value={state.accent}
              onChange={(e) => setAccent(e.target.value as 'en-GB' | 'en-AU' | 'en-US')}
              className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] font-mono text-[var(--text-ink)] hover:border-[var(--border-strong)] transition-colors"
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
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11.5px] font-medium transition-all ${
                state.immersionMode
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden md:inline">{state.immersionMode ? 'EN Only' : 'EN + VI'}</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${state.theme} (click to switch Paper / Sepia / Dark)`}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-all"
            >
              {state.theme === 'paper' && <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />}
              {state.theme === 'sepia' && <BookOpenCheck className="w-3.5 h-3.5" strokeWidth={1.75} />}
              {state.theme === 'dark' && <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />}
              <span className="hidden sm:inline capitalize">{state.theme}</span>
            </button>
          </div>
        </header>

        <main
          id="workspace-main"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-8 focus:outline-none"
        >
          {children}
        </main>

        {/* AIO English Floating Bottom Dock for Mobile & Honor Pad */}
        <nav
          aria-label="Quick navigation"
          className="lg:hidden fixed bottom-3 left-3 right-3 z-30 rounded-2xl border border-[var(--border-strong)] glass-chrome shadow-[var(--shadow-elevated)] px-1.5 py-1.5"
        >
          <div className="grid grid-cols-5 gap-1">
            {[
              { id: 'dashboard' as NavSection, label: 'Today', icon: LayoutDashboard },
              { id: 'vocabulary' as NavSection, label: 'Lexicon', icon: BookMarked },
              { id: 'reading' as NavSection, label: 'Reading', icon: BookOpen },
              { id: 'writing' as NavSection, label: 'Writing', icon: PenTool }
            ].map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10.5px] font-medium transition-all active:scale-95 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={isActive ? 2.1 : 1.7} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-all active:scale-95"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} />
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
