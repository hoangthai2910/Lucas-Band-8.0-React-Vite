import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, Volume2, X } from 'lucide-react';
import type { NavSection, VocabItem } from '../../types';
import { speakText } from '../../lib/speech';
import { useStudyStore } from '../../store/useStudyStore';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
  vocab: VocabItem[];
}

const NAV_COMMANDS: Array<{ id: NavSection; label: string; hint: string }> = [
  { id: 'dashboard', label: 'Workspace Overview', hint: 'Band projection, SM-2 queue & error log' },
  { id: 'vocabulary', label: 'Lexicon & SRS Studio', hint: '6,751 entries, flashcards & deep typing' },
  { id: 'listening', label: 'Listening Studio', hint: '38 audio lessons, dictation & Part 1 drills' },
  { id: 'reading', label: 'Academic Reading Lab', hint: '36 split-pane passages & highlighter' },
  { id: 'writing', label: 'Writing Desk', hint: '35 Task 1/2 prompts & 4-criteria scorer' },
  { id: 'speaking', label: 'Speaking Studio', hint: 'Parts 1-3, 1m/2m Cue Card & recorder' },
  { id: 'mocktest', label: 'Mock Examination', hint: 'Timed 4-skill Computer-Delivered IELTS' },
  { id: 'reference', label: 'IPA, Grammar & 12-Week Plan', hint: '44 phonemes, drills & study schedule' }
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onNavigate,
  vocab
}) => {
  const { state } = useStudyStore();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const matchingNav = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return NAV_COMMANDS;
    return NAV_COMMANDS.filter(
      (n) => n.label.toLowerCase().includes(q) || n.hint.toLowerCase().includes(q)
    );
  }, [deferredQuery]);

  const matchingVocab = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: VocabItem[] = [];
    for (let i = 0; i < vocab.length && results.length < 12; i++) {
      const v = vocab[i];
      if (
        v.word.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q) ||
        (v.syn && v.syn.toLowerCase().includes(q))
      ) {
        results.push(v);
      }
    }
    return results;
  }, [deferredQuery, vocab]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-start justify-center pt-[11vh] px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] glass-chrome shadow-[var(--shadow-elevated)] overflow-hidden animate-pop-in"
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[var(--border-hairline)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Search 6,751 vocabulary entries or jump to a section..."
            className="flex-1 bg-transparent text-[13.5px] text-[var(--text-ink)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-ink)]"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[var(--border-hairline)]">
          {matchingNav.length > 0 && (
            <div className="p-2">
              <div className="px-2 py-1 text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Navigation
              </div>
              {matchingNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-md text-left hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <div>
                    <div className="text-[13px] font-medium text-[var(--text-ink)]">{item.label}</div>
                    <div className="text-[11.5px] text-[var(--text-muted)]">{item.hint}</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                </button>
              ))}
            </div>
          )}

          {matchingVocab.length > 0 && (
            <div className="p-2">
              <div className="px-2 py-1 text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Lexicon Matches
              </div>
              {matchingVocab.map((w) => (
                <div
                  key={w.id}
                  className="flex items-start justify-between gap-3 px-2.5 py-2 rounded-md hover:bg-[var(--bg-subtle)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-serif text-[15px] font-medium text-[var(--text-ink)]">
                        {w.word}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">{w.ipa}</span>
                      <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)]">
                        Band {w.band}
                      </span>
                    </div>
                    {!state.immersionMode && (
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">{w.meaning}</div>
                    )}
                    {w.ex && (
                      <div className="text-xs italic text-[var(--text-muted)] mt-0.5 truncate">
                        {w.ex}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(w.word, state.accent, state.speechRate)}
                    aria-label={`Pronounce ${w.word}`}
                    className="p-1.5 rounded hover:bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--accent-text)] shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {matchingNav.length === 0 && matchingVocab.length === 0 && (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No matching entries for "{query}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
