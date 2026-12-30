import React, { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import type { NavSection, VocabItem } from './types';
import { StudyProvider, useStudyStore } from './store/useStudyStore';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { DashboardView } from './features/dashboard/DashboardView';
import coreVocabRaw from './data/vocab-core.json';

const VocabularyView = lazy(() =>
  import('./features/vocabulary/VocabularyView').then((m) => ({ default: m.VocabularyView }))
);
const ListeningView = lazy(() =>
  import('./features/listening/ListeningView').then((m) => ({ default: m.ListeningView }))
);
const ReadingView = lazy(() =>
  import('./features/reading/ReadingView').then((m) => ({ default: m.ReadingView }))
);
const WritingView = lazy(() =>
  import('./features/writing/WritingView').then((m) => ({ default: m.WritingView }))
);
const SpeakingView = lazy(() =>
  import('./features/speaking/SpeakingView').then((m) => ({ default: m.SpeakingView }))
);
const MockTestView = lazy(() =>
  import('./features/mocktest/MockTestView').then((m) => ({ default: m.MockTestView }))
);
const ReferenceView = lazy(() =>
  import('./features/reference/ReferenceView').then((m) => ({ default: m.ReferenceView }))
);

const CORE_VOCAB = coreVocabRaw as VocabItem[];

const ViewSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading workspace view">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
      <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
      <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
    </div>
    <div className="h-64 rounded-2xl bg-[var(--bg-subtle)]" />
  </div>
);

const Workspace: React.FC = () => {
  const { state } = useStudyStore();
  const [section, setSection] = useState<NavSection>('dashboard');
  const [searchOpen, setSearchOpen] = useState(false);

  const allVocab = useMemo(
    () => [...state.customWords, ...CORE_VOCAB],
    [state.customWords]
  );

  const { dueCount, masteredCount } = useMemo(() => {
    const now = Date.now();
    let due = 0;
    let mastered = 0;
    for (const rec of Object.values(state.srs)) {
      if (rec.due <= now) due++;
      if (rec.level >= 3) mastered++;
    }
    return { dueCount: due, masteredCount: mastered };
  }, [state.srs]);

  // Global Cmd/Ctrl + K command palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Same-Document View Transitions with graceful fallback & accessible focus routing
  const handleSelectSection = (next: NavSection) => {
    if (next === section) return;
    const focusMain = () => {
      const mainEl = document.getElementById('workspace-main');
      mainEl?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!docWithVT.startViewTransition) {
      setSection(next);
      focusMain();
      return;
    }

    const transition = docWithVT.startViewTransition(() => {
      flushSync(() => {
        setSection(next);
      });
    });
    transition.finished.finally(focusMain);
  };

  return (
    <AppShell
      active={section}
      onSelect={handleSelectSection}
      onOpenSearch={() => setSearchOpen(true)}
      dueCount={dueCount}
    >
      <div key={section} className="animate-view-in">
        <Suspense fallback={<ViewSkeleton />}>
          {section === 'dashboard' && (
            <DashboardView
              vocab={allVocab}
              dueCount={dueCount}
              masteredCount={masteredCount}
              onNavigate={handleSelectSection}
            />
          )}
          {section === 'vocabulary' && <VocabularyView vocab={allVocab} />}
          {section === 'listening' && <ListeningView />}
          {section === 'reading' && <ReadingView />}
          {section === 'writing' && <WritingView />}
          {section === 'speaking' && <SpeakingView />}
          {section === 'mocktest' && <MockTestView />}
          {section === 'reference' && <ReferenceView />}
        </Suspense>
      </div>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleSelectSection}
        vocab={allVocab}
      />
    </AppShell>
  );
};

export const App: React.FC = () => (
  <StudyProvider>
    <Workspace />
  </StudyProvider>
);

export default App;
