import React, { useState, useEffect, useMemo } from 'react';
import { Clock, CheckSquare, FileText, Sparkles, Eye, EyeOff } from 'lucide-react';
import writingData from '../../data/writing.json';
import { useStudyStore } from '../../store/useStudyStore';
import { analyseWriting, type WritingAnalysis } from '../../store/writingScorer';
import { SplitPane } from '../../components/layout/SplitPane';
import { Surface, Button, Badge, SectionTabs } from '../../components/ui/Primitives';

interface WritingPrompt {
  id: string;
  type: string;
  badge: string;
  target: number;
  minutes: number;
  prompt: string;
  sample?: string;
  vocab?: string[];
}

interface HedgingDrill {
  id: string;
  bad: string;
  opts: string[];
  ans: number;
  exp: string;
}

export const WritingView: React.FC = () => {
  const { state, saveWritingDraft, markCompleted, addXp } = useStudyStore();
  const prompts = writingData.prompts as WritingPrompt[];
  const hedgingDrills = writingData.hedgingDrills as HedgingDrill[];

  const [subTab, setSubTab] = useState<'desk' | 'hedging'>('desk');
  const [promptIdx, setPromptIdx] = useState(0);
  const [showSample, setShowSample] = useState(false);
  const [analysis, setAnalysis] = useState<WritingAnalysis | null>(null);

  const prompt = prompts[promptIdx] || prompts[0];
  const draft = state.writingDrafts[prompt.id] || '';

  const [timeLeft, setTimeLeft] = useState((prompt.minutes || 40) * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Hedging Lab state
  const [hIdx, setHIdx] = useState(0);
  const [hPick, setHPick] = useState<number | null>(null);

  useEffect(() => {
    setTimeLeft((prompt.minutes || 40) * 60);
    setTimerRunning(false);
    setAnalysis(null);
    setShowSample(false);
  }, [prompt.id, prompt.minutes]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const wordCount = useMemo(() => {
    const t = draft.trim();
    return t ? t.split(/\s+/).filter(Boolean).length : 0;
  }, [draft]);

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  const handleEvaluate = () => {
    const res = analyseWriting(draft, prompt.target || 250);
    setAnalysis(res);
    if (res.wordCount >= Math.min(80, prompt.target || 150)) {
      markCompleted('writing', prompt.id);
    }
  };

  const insertPhrase = (phrase: string) => {
    const next = draft.trim() ? `${draft.trim()} ${phrase}` : phrase;
    saveWritingDraft(prompt.id, next);
  };

  const hItem = hedgingDrills[hIdx] || hedgingDrills[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          activeId={subTab}
          onChange={(id) => setSubTab(id as 'desk' | 'hedging')}
          items={[
            { id: 'desk', label: 'Writing Desk', count: prompts.length },
            { id: 'hedging', label: 'Academic Hedging Lab', count: hedgingDrills.length }
          ]}
        />

        {subTab === 'desk' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Select writing task"
              value={promptIdx}
              onChange={(e) => setPromptIdx(Number(e.target.value))}
              className="max-w-[260px] sm:max-w-xs px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs"
            >
              {prompts.map((p, i) => (
                <option key={p.id} value={i}>
                  {state.completedWriting.includes(p.id) ? '[Done] ' : ''}
                  {i + 1}. {p.badge} ({p.target}w)
                </option>
              ))}
            </select>
            <Button size="sm" onClick={() => setTimerRunning((r) => !r)}>
              <Clock className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">
                {mm}:{ss}
              </span>
            </Button>
          </div>
        )}
      </div>

      {subTab === 'desk' && (
        <SplitPane
          initialSplit={44}
          left={
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">{prompt.badge}</Badge>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  Minimum {prompt.target || 250} words · {prompt.minutes || 40} min
                </span>
              </div>

              <div className="editorial-prose text-[16.5px] font-medium text-[var(--text-ink)]">
                {prompt.prompt}
              </div>

              <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Cohesive Starters (Click to insert)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'On the one hand, ',
                    'Conversely, ',
                    'Consequently, ',
                    'While it is widely argued that ',
                    'It is imperative that ',
                    'In conclusion, '
                  ].map((ph) => (
                    <button
                      key={ph}
                      type="button"
                      onClick={() => insertPhrase(ph)}
                      className="px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs transition-colors"
                    >
                      {ph.trim()}
                    </button>
                  ))}
                </div>
              </div>

              {prompt.vocab && prompt.vocab.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    Recommended Academic Lexis
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {prompt.vocab.map((v) => (
                      <Badge key={v} tone="neutral">
                        {v}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {prompt.sample && (
                <div className="pt-2">
                  <Button size="sm" onClick={() => setShowSample((v) => !v)}>
                    {showSample ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showSample ? 'Hide Band 8.0 Model' : 'View Band 8.0 Model'}
                  </Button>
                  {showSample && (
                    <div className="mt-3 p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] editorial-prose text-[15px] whitespace-pre-line">
                      {prompt.sample}
                    </div>
                  )}
                </div>
              )}
            </div>
          }
          right={
            <div className="flex flex-col h-full space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 font-mono">
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    <strong className={wordCount >= (prompt.target || 250) ? 'text-[var(--sem-ok)]' : ''}>
                      {wordCount}
                    </strong>{' '}
                    / {prompt.target || 250} words
                  </span>
                </div>
                <Button variant="primary" size="sm" onClick={handleEvaluate}>
                  <Sparkles className="w-3.5 h-3.5" /> Evaluate 4 Criteria
                </Button>
              </div>

              <textarea
                value={draft}
                onChange={(e) => saveWritingDraft(prompt.id, e.target.value)}
                rows={14}
                placeholder="Draft your academic response here. Your work is saved automatically in localStorage..."
                className="flex-1 w-full p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-serif text-[16.5px] leading-[1.72] resize-y"
              />

              {analysis && (
                <div className="p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-3">
                  <div className="grid grid-cols-5 gap-2 text-center">
                    {[
                      ['Overall', analysis.overall],
                      ['TR', analysis.tr],
                      ['CC', analysis.cc],
                      ['LR', analysis.lr],
                      ['GRA', analysis.gra]
                    ].map(([lbl, val]) => (
                      <div
                        key={String(lbl)}
                        className="p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                      >
                        <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                          {lbl}
                        </div>
                        <div className="font-mono text-base font-semibold text-[var(--accent-text)]">
                          {Number(val).toFixed(1)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--text-ink)] list-disc pl-4">
                    {analysis.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          }
        />
      )}

      {subTab === 'hedging' && hItem && (
        <Surface className="p-6 max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <Badge tone="accent">Band 8.5 Academic Precision</Badge>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              Item {hIdx + 1} / {hedgingDrills.length}
            </span>
          </div>
          <div className="p-3.5 rounded-md bg-[var(--sem-err-bg)] text-xs">
            <span className="font-mono uppercase text-[var(--sem-err)] mr-2">Band 5.5 Draft:</span>
            <span className="font-serif text-[15px] italic">“{hItem.bad}”</span>
          </div>
          <div className="space-y-2">
            {hItem.opts.map((opt, oi) => {
              const isRight = oi === hItem.ans;
              let cls = 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent)]';
              if (hPick !== null) {
                if (isRight) cls = 'border-[var(--sem-ok)] bg-[var(--sem-ok-bg)]';
                else if (hPick === oi) cls = 'border-[var(--sem-err)] bg-[var(--sem-err-bg)]';
              }
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={hPick !== null}
                  onClick={() => {
                    setHPick(oi);
                    if (isRight) addXp(15);
                  }}
                  className={`w-full text-left p-3.5 rounded-md border text-[13.5px] font-serif transition-colors ${cls}`}
                >
                  <span className="font-mono text-xs text-[var(--text-muted)] mr-2">
                    {String.fromCharCode(65 + oi)}.
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
          {hPick !== null && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <div className="text-xs text-[var(--text-muted)]">
                {!state.immersionMode ? hItem.exp : 'Well-hedged academic phrasing avoids over-generalisation.'}
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setHIdx((i) => (i + 1) % hedgingDrills.length);
                  setHPick(null);
                }}
              >
                <CheckSquare className="w-3.5 h-3.5" /> Next
              </Button>
            </div>
          )}
        </Surface>
      )}
    </div>
  );
};
