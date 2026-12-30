import React, { useState, useEffect, useMemo } from 'react';
import type { NavSection, VocabItem } from './types';
import { StudyProvider, useStudyStore } from './store/useStudyStore';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { DashboardView } from './features/dashboard/DashboardView';
import { VocabularyView } from './features/vocabulary/VocabularyView';
import { ListeningView } from './features/listening/ListeningView';
import { ReadingView } from './features/reading/ReadingView';
import { WritingView } from './features/writing/WritingView';
import { SpeakingView } from './features/speaking/SpeakingView';
import { MockTestView } from './features/mocktest/MockTestView';
import { ReferenceView } from './features/reference/ReferenceView';
import coreVocabRaw from './data/vocab-core.json';

const CORE_VOCAB = coreVocabRaw as VocabItem[];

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

  return (
    <AppShell
      active={section}
      onSelect={setSection}
      onOpenSearch={() => setSearchOpen(true)}
      dueCount={dueCount}
    >
      {section === 'dashboard' && (
        <DashboardView
          vocab={allVocab}
          dueCount={dueCount}
          masteredCount={masteredCount}
          onNavigate={setSection}
        />
      )}
      {section === 'vocabulary' && <VocabularyView vocab={allVocab} />}
      {section === 'listening' && <ListeningView />}
      {section === 'reading' && <ReadingView />}
      {section === 'writing' && <WritingView />}
      {section === 'speaking' && <SpeakingView />}
      {section === 'mocktest' && <MockTestView />}
      {section === 'reference' && <ReferenceView />}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={setSection}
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
