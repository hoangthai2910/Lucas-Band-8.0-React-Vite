import React, { useState, useEffect } from 'react';
import { Highlighter, Eraser, Clock, CheckCircle2, RotateCcw, StickyNote } from 'lucide-react';
import readingData from '../../data/reading.json';
import { useStudyStore } from '../../store/useStudyStore';
import { SplitPane } from '../../components/layout/SplitPane';
import { Surface, Button, Badge, SectionTabs } from '../../components/ui/Primitives';

interface ReadQuestion {
  q: string;
  type?: string;
  opts?: string[];
  ans: string | number;
  exp?: string;
}

interface ReadLesson {
  id: string;
  badge: string;
  title: string;
  paragraphs: Array<string | { text: string; evidence?: string }>;
  questions: ReadQuestion[];
  paraphrases?: Array<{ q: string; p: string }>;
}

interface MatchBoard {
  id: string;
  name: string;
  pairs: Array<[string, string]>;
}

function getOptionsForQuestion(q: ReadQuestion): string[] {
  if (q.opts && q.opts.length > 0) return q.opts;
  if (q.type === 'YNNG') return ['YES', 'NO', 'NOT GIVEN'];
  return ['TRUE', 'FALSE', 'NOT GIVEN'];
}

function isCorrectAnswer(q: ReadQuestion, picked: string | number | undefined): boolean {
  if (picked === undefined) return false;
  if (typeof q.ans === 'number') return Number(picked) === q.ans;
  return String(picked).toUpperCase() === String(q.ans).toUpperCase();
}

export const ReadingView: React.FC = () => {
  const {
    state,
    markCompleted,
    addReadingHighlight,
    clearReadingHighlights,
    saveReadingNote,
    addXp
  } = useStudyStore();

  const lessons = readingData.lessons as ReadLesson[];
  const boards = readingData.paraphraseBoards as MatchBoard[];

  const [subTab, setSubTab] = useState<'passage' | 'paraphrase'>('passage');
  const [lessonIdx, setLessonIdx] = useState(0);
  const [fontSize, setFontSize] = useState(17);
  const [showNotes, setShowNotes] = useState(false);
  const [timerOn, setTimerOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string | number>>({});
  const [graded, setGraded] = useState(false);

  // Paraphrase Match Sprint
  const [boardIdx, setBoardIdx] = useState(0);
  const [selLeft, setSelLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);

  useEffect(() => {
    if (!timerOn) return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerOn]);

  const lesson = lessons[lessonIdx] || lessons[0];
  const highlights = state.readingHighlights[lesson.id] || [];

  const selectLesson = (idx: number) => {
    setLessonIdx(idx);
    setAnswers({});
    setGraded(false);
    setElapsed(0);
    setTimerOn(false);
  };

  const handleHighlightSelection = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.length >= 2) {
      addReadingHighlight(lesson.id, sel);
      window.getSelection()?.removeAllRanges();
    }
  };

  const renderHighlightedParagraph = (rawText: string) => {
    if (highlights.length === 0) return rawText;
    const escaped = highlights
      .filter((h) => h.length >= 2)
      .sort((a, b) => b.length - a.length)
      .map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!escaped.length) return rawText;
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = rawText.split(regex);
    return parts.map((part, i) =>
      escaped.some((e) => new RegExp(`^${e}$`, 'i').test(part)) ? (
        <mark key={i} className="editorial-highlight">
          {part}
        </mark>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

  const score = lesson.questions.reduce(
    (acc, q, i) => acc + (isCorrectAnswer(q, answers[i]) ? 1 : 0),
    0
  );

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  const board = boards[boardIdx] || boards[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          activeId={subTab}
          onChange={(id) => setSubTab(id as 'passage' | 'paraphrase')}
          items={[
            { id: 'passage', label: 'Academic Passages', count: lessons.length },
            { id: 'paraphrase', label: 'Paraphrase Match Sprint', count: boards.length }
          ]}
        />

        {subTab === 'passage' && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <select
              aria-label="Select reading passage"
              value={lessonIdx}
              onChange={(e) => selectLesson(Number(e.target.value))}
              className="max-w-[240px] sm:max-w-xs px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs"
            >
              {lessons.map((l, i) => (
                <option key={l.id} value={i}>
                  {state.completedReading.includes(l.id) ? '[Done] ' : ''}
                  {i + 1}. {l.title} ({l.badge})
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.max(14, f - 1))}
                className="px-2 py-1 font-mono text-xs hover:bg-[var(--bg-subtle)]"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.min(22, f + 1))}
                className="px-2 py-1 font-mono text-xs border-l border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]"
              >
                A+
              </button>
            </div>

            <Button size="sm" onClick={handleHighlightSelection} title="Select text in the passage, then click to highlight">
              <Highlighter className="w-3.5 h-3.5" /> Highlight
            </Button>
            {highlights.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => clearReadingHighlights(lesson.id)} title="Clear highlights">
                <Eraser className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setShowNotes((v) => !v)}>
              <StickyNote className="w-3.5 h-3.5" /> Notes
            </Button>
            <Button size="sm" onClick={() => setTimerOn((t) => !t)}>
              <Clock className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{mm}:{ss}</span>
            </Button>
          </div>
        )}
      </div>

      {subTab === 'passage' && lesson && (
        <SplitPane
          initialSplit={56}
          left={
            <article className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">{lesson.badge}</Badge>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Select text &amp; click Highlight to mark evidence
                </span>
              </div>

              <h2 className="font-serif text-2xl sm:text-[26px] font-medium leading-snug tracking-tight">
                {lesson.title}
              </h2>

              {showNotes && (
                <textarea
                  rows={3}
                  value={state.readingNotes[lesson.id] || ''}
                  onChange={(e) => saveReadingNote(lesson.id, e.target.value)}
                  placeholder="Margin notes for this passage (automatically saved)..."
                  className="w-full p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs"
                />
              )}

              <div className="editorial-prose space-y-4" style={{ fontSize: `${fontSize}px` }}>
                {lesson.paragraphs.map((p, pi) => {
                  const txt = typeof p === 'string' ? p : p.text;
                  return (
                    <p key={pi} className="text-[var(--text-ink)]">
                      {renderHighlightedParagraph(txt)}
                    </p>
                  );
                })}
              </div>
            </article>
          }
          right={
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Answer Sheet</h3>
                {graded && (
                  <Badge tone={score === lesson.questions.length ? 'ok' : 'accent'}>
                    Score: {score} / {lesson.questions.length}
                  </Badge>
                )}
              </div>

              {/* Question Number Strip */}
              <div className="flex flex-wrap gap-1.5">
                {lesson.questions.map((_, i) => (
                  <span
                    key={i}
                    className={`w-7 h-7 rounded-md font-mono text-xs flex items-center justify-center border ${
                      answers[i] !== undefined
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                        : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>

              <div className="space-y-4">
                {lesson.questions.map((q, qi) => {
                  const opts = getOptionsForQuestion(q);
                  const usesIndex = typeof q.ans === 'number';
                  return (
                    <div
                      key={qi}
                      className="p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2.5"
                    >
                      <div className="text-[13.5px] font-medium leading-relaxed">
                        <span className="font-mono text-xs text-[var(--text-muted)] mr-2">
                          Q{qi + 1}.
                        </span>
                        {q.q}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {opts.map((opt, oi) => {
                          const val = usesIndex ? oi : opt;
                          const picked = answers[qi] === val;
                          const rightOpt = isCorrectAnswer(q, val);
                          let cls =
                            'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]';
                          if (graded) {
                            if (rightOpt) cls = 'border-[var(--sem-ok)] bg-[var(--sem-ok-bg)]';
                            else if (picked) cls = 'border-[var(--sem-err)] bg-[var(--sem-err-bg)]';
                          } else if (picked) {
                            cls = 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={graded}
                              onClick={() => setAnswers((a) => ({ ...a, [qi]: val }))}
                              className={`px-3 py-1.5 rounded-md border text-xs transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {graded && q.exp && (
                        <div className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-hairline)]">
                          {q.exp}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  disabled={graded}
                  onClick={() => {
                    setGraded(true);
                    setTimerOn(false);
                    markCompleted('reading', lesson.id);
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submit Answers
                </Button>
                {graded && (
                  <Button
                    onClick={() => {
                      setAnswers({});
                      setGraded(false);
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </Button>
                )}
              </div>

              {lesson.paraphrases && lesson.paraphrases.length > 0 && (
                <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    Key Paraphrase Evidence
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {lesson.paraphrases.map((pair, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center gap-2 p-2 rounded bg-[var(--bg-subtle)]"
                      >
                        <span className="text-[var(--text-muted)]">{pair.q}</span>
                        <span className="font-mono text-[var(--accent-text)]">↔</span>
                        <span className="font-medium text-[var(--text-ink)]">{pair.p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          }
        />
      )}

      {subTab === 'paraphrase' && board && (
        <Surface className="p-6 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Paraphrase Match Sprint</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Match each question phrase (left) with its Band 8.0 academic equivalent (right).
              </p>
            </div>
            <div className="flex gap-1.5">
              {boards.map((b, i) => (
                <Button
                  key={b.id}
                  size="sm"
                  variant={i === boardIdx ? 'primary' : 'secondary'}
                  onClick={() => {
                    setBoardIdx(i);
                    setSelLeft(null);
                    setMatched([]);
                  }}
                >
                  {b.name.replace(/^[^\w]+/, '').trim()}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
                Question Phrasing
              </div>
              {board.pairs.map((p, i) => {
                const done = matched.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={done}
                    onClick={() => setSelLeft(i)}
                    className={`w-full text-left px-3 py-2.5 rounded-md border text-xs transition-colors ${
                      done
                        ? 'border-[var(--sem-ok)] bg-[var(--sem-ok-bg)] opacity-70'
                        : selLeft === i
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {p[0]}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
                Passage Equivalent
              </div>
              {board.pairs
                .map((p, i) => ({ i, text: p[1] }))
                .reverse()
                .map((item) => {
                  const done = matched.includes(item.i);
                  return (
                    <button
                      key={item.i}
                      type="button"
                      disabled={done}
                      onClick={() => {
                        if (selLeft === item.i) {
                          const next = [...matched, item.i];
                          setMatched(next);
                          setSelLeft(null);
                          if (next.length === board.pairs.length) addXp(20);
                        }
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-md border text-xs transition-colors ${
                        done
                          ? 'border-[var(--sem-ok)] bg-[var(--sem-ok-bg)] opacity-70'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {item.text}
                    </button>
                  );
                })}
            </div>
          </div>
        </Surface>
      )}
    </div>
  );
};
