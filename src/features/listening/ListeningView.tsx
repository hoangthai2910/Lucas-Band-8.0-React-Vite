import React, { useState } from 'react';
import { Play, Square, Volume2, CheckCircle2, Eye, EyeOff, RotateCcw } from 'lucide-react';
import listeningData from '../../data/listening.json';
import { useStudyStore } from '../../store/useStudyStore';
import { speakText, stopSpeech } from '../../lib/speech';
import { SplitPane } from '../../components/layout/SplitPane';
import { Surface, Button, Badge, SectionTabs } from '../../components/ui/Primitives';

interface ListenQuestion {
  q: string;
  opts: string[];
  ans: number;
  exp: string;
}

interface ListenLesson {
  id: string;
  badge: string;
  title: string;
  tip?: string;
  dictationSentence?: string;
  transcript: string;
  questions: ListenQuestion[];
}

interface ConnectedDrill {
  id: string;
  rule: string;
  written: string;
  fast: string;
  sent: string;
  gap: string;
  exp: string;
}

const norm = (s: string) =>
  s.trim().toLowerCase().replace(/[^a-z0-9'\s.-]/g, '').replace(/\s+/g, ' ');

export const ListeningView: React.FC = () => {
  const { state, markCompleted, addXp } = useStudyStore();
  const lessons = listeningData.lessons as ListenLesson[];
  const connected = listeningData.connectedSpeech as ConnectedDrill[];

  const [subTab, setSubTab] = useState<'exam' | 'connected'>('exam');
  const [lessonIdx, setLessonIdx] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);

  // Dictation
  const [dictInput, setDictInput] = useState('');
  const [dictPct, setDictPct] = useState<number | null>(null);

  // Connected Speech
  const [csIdx, setCsIdx] = useState(0);
  const [csInput, setCsInput] = useState('');
  const [csResult, setCsResult] = useState<'idle' | 'ok' | 'err'>('idle');

  const lesson = lessons[lessonIdx] || lessons[0];
  const csItem = connected[csIdx] || connected[0];

  const selectLesson = (idx: number) => {
    stopSpeech();
    setLessonIdx(idx);
    setAnswers({});
    setGraded(false);
    setShowTranscript(false);
    setDictInput('');
    setDictPct(null);
  };

  const handleGrade = () => {
    setGraded(true);
    markCompleted('listening', lesson.id);
  };

  const checkDictation = () => {
    const target = lesson.dictationSentence || lesson.transcript.split(/(?<=[.!?])\s+/)[0] || '';
    const tWords = norm(target).split(' ').filter(Boolean);
    const uWords = new Set(norm(dictInput).split(' ').filter(Boolean));
    if (!tWords.length) return;
    const hit = tWords.filter((w) => uWords.has(w)).length;
    const pct = Math.round((hit / tWords.length) * 100);
    setDictPct(pct);
    if (pct >= 80) addXp(15);
  };

  const score = lesson.questions.reduce(
    (acc, q, i) => acc + (answers[i] === q.ans ? 1 : 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          activeId={subTab}
          onChange={(id) => {
            stopSpeech();
            setSubTab(id as 'exam' | 'connected');
          }}
          items={[
            { id: 'exam', label: 'Listening Lessons', count: lessons.length },
            { id: 'connected', label: 'Connected Speech Decoder', count: connected.length }
          ]}
        />

        {subTab === 'exam' && (
          <div className="flex items-center gap-2 text-xs">
            <select
              aria-label="Select listening lesson"
              value={lessonIdx}
              onChange={(e) => selectLesson(Number(e.target.value))}
              className="max-w-[260px] sm:max-w-xs px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs"
            >
              {lessons.map((l, i) => (
                <option key={l.id} value={i}>
                  {state.completedListening.includes(l.id) ? '[Done] ' : ''}
                  {i + 1}. {l.title} ({l.badge})
                </option>
              ))}
            </select>
            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="px-2 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-xs"
            >
              <option value={0.75}>0.75x</option>
              <option value={0.9}>0.9x</option>
              <option value={1.0}>1.0x</option>
              <option value={1.15}>1.15x</option>
            </select>
          </div>
        )}
      </div>

      {subTab === 'exam' && lesson && (
        <SplitPane
          initialSplit={52}
          left={
            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge tone="accent">{lesson.badge}</Badge>
                  {state.completedListening.includes(lesson.id) && (
                    <Badge tone="ok">Completed</Badge>
                  )}
                </div>
                <h2 className="font-serif text-2xl font-medium tracking-tight">{lesson.title}</h2>
                {lesson.tip && !state.immersionMode && (
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{lesson.tip}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => speakText(lesson.transcript, state.accent, speed)}
                >
                  <Play className="w-3.5 h-3.5" /> Play Recording ({state.accent})
                </Button>
                <Button size="sm" onClick={stopSpeech}>
                  <Square className="w-3.5 h-3.5" /> Stop
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto"
                  onClick={() => setShowTranscript((v) => !v)}
                >
                  {showTranscript ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hide Transcript
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Show Transcript
                    </>
                  )}
                </Button>
              </div>

              {/* Sentence Dictation */}
              <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Key Sentence Dictation</span>
                  <Button
                    size="sm"
                    onClick={() =>
                      speakText(
                        lesson.dictationSentence ||
                          lesson.transcript.split(/(?<=[.!?])\s+/)[0] ||
                          '',
                        state.accent,
                        Math.min(speed, 0.95)
                      )
                    }
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Play Sentence
                  </Button>
                </div>
                <textarea
                  rows={2}
                  value={dictInput}
                  onChange={(e) => setDictInput(e.target.value)}
                  placeholder="Listen and transcribe the key sentence word for word..."
                  className="w-full p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono text-xs"
                />
                <div className="flex items-center justify-between gap-2">
                  <Button size="sm" variant="primary" onClick={checkDictation}>
                    Verify Accuracy
                  </Button>
                  {dictPct !== null && (
                    <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                      Accuracy: {dictPct}%
                    </span>
                  )}
                </div>
              </div>

              {showTranscript && (
                <div className="p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2">
                  <div className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    Audio Script
                  </div>
                  <p className="editorial-prose text-[15.5px] whitespace-pre-line">
                    {lesson.transcript}
                  </p>
                </div>
              )}
            </div>
          }
          right={
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Comprehension Questions</h3>
                {graded && (
                  <Badge tone={score === lesson.questions.length ? 'ok' : 'accent'}>
                    Score: {score} / {lesson.questions.length}
                  </Badge>
                )}
              </div>

              <div className="space-y-4">
                {lesson.questions.map((q, qi) => (
                  <div
                    key={qi}
                    className="p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2.5"
                  >
                    <div className="text-[13.5px] font-medium">
                      <span className="font-mono text-xs text-[var(--text-muted)] mr-2">
                        Q{qi + 1}.
                      </span>
                      {q.q}
                    </div>
                    <div className="space-y-1.5">
                      {q.opts.map((opt, oi) => {
                        const selected = answers[qi] === oi;
                        let style =
                          'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]';
                        if (graded) {
                          if (oi === q.ans) style = 'border-[var(--sem-ok)] bg-[var(--sem-ok-bg)]';
                          else if (selected) style = 'border-[var(--sem-err)] bg-[var(--sem-err-bg)]';
                        } else if (selected) {
                          style = 'border-[var(--accent)] bg-[var(--accent-soft)]';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={graded}
                            onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                            className={`w-full text-left px-3 py-2 rounded-md border text-xs transition-colors ${style}`}
                          >
                            <span className="font-mono mr-2 text-[var(--text-muted)]">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {graded && q.exp && (
                      <div className="text-xs text-[var(--text-muted)] pt-1 border-t border-[var(--border-hairline)]">
                        {q.exp}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="primary" onClick={handleGrade} disabled={graded}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submit &amp; Check Answers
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
            </div>
          }
        />
      )}

      {subTab === 'connected' && csItem && (
        <Surface className="p-6 max-w-2xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Badge tone="accent">{csItem.rule}</Badge>
              <h2 className="font-serif text-xl font-medium mt-2">
                {csItem.written} <span className="font-mono text-sm text-[var(--text-muted)]">→ /{csItem.fast}/</span>
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <Button size="sm" onClick={() => speakText(csItem.sent, 'en-GB', 0.72)}>
                0.72x Slow
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => speakText(csItem.sent, 'en-GB', 1.05)}
              >
                1.05x Exam Pace
              </Button>
            </div>
          </div>

          <p className="editorial-prose text-lg bg-[var(--bg-subtle)] p-4 rounded-md">
            “{csItem.sent.replace(new RegExp(csItem.gap, 'i'), '________')}”
          </p>

          <div className="flex gap-2">
            <input
              value={csInput}
              onChange={(e) => {
                setCsInput(e.target.value);
                setCsResult('idle');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const ok = norm(csInput) === norm(csItem.gap);
                  setCsResult(ok ? 'ok' : 'err');
                  if (ok) addXp(15);
                }
              }}
              placeholder="Type the missing connected-speech phrase..."
              className="flex-1 px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono"
            />
            <Button
              variant="primary"
              onClick={() => {
                const ok = norm(csInput) === norm(csItem.gap);
                setCsResult(ok ? 'ok' : 'err');
                if (ok) addXp(15);
              }}
            >
              Check
            </Button>
          </div>

          {csResult !== 'idle' && (
            <div
              className={`p-3 rounded-md text-xs ${
                csResult === 'ok'
                  ? 'bg-[var(--sem-ok-bg)] text-[var(--sem-ok)]'
                  : 'bg-[var(--sem-err-bg)] text-[var(--sem-err)]'
              }`}
            >
              {csResult === 'ok' ? 'Correct. ' : `Expected: "${csItem.gap}". `}
              {!state.immersionMode && csItem.exp}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setCsIdx((i) => (i + 1) % connected.length);
                setCsInput('');
                setCsResult('idle');
              }}
            >
              Next Pattern ({csIdx + 1}/{connected.length})
            </Button>
          </div>
        </Surface>
      )}
    </div>
  );
};
