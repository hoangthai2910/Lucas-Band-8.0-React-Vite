import React, { useState } from 'react';
import { Play, Square, CheckCircle2, ClipboardCheck } from 'lucide-react';
import assessmentsData from '../../data/assessments.json';
import { useStudyStore } from '../../store/useStudyStore';
import { calculateOverall, bandToCefr } from '../../store/bandCalculator';
import { analyseWriting } from '../../store/writingScorer';
import { speakText, stopSpeech } from '../../lib/speech';
import { FocusStage } from '../../components/layout/FocusStage';
import { Surface, Button, Badge } from '../../components/ui/Primitives';

interface MockQuestion {
  q: string;
  opts: string[];
  ans: number;
}

interface MockSet {
  id: string;
  level: string;
  title: string;
  desc: string;
  ceiling: number;
  floor: number;
  writeTarget: number;
  listening: { title: string; script: string; questions: MockQuestion[] };
  reading: { title: string; passage: string[]; questions: MockQuestion[] };
  writing: { title: string; prompt: string; keywords?: string[] };
  speaking: { part1: string; part2: string };
}

export const MockTestView: React.FC = () => {
  const { state, recordMockResult } = useStudyStore();
  const sets = assessmentsData.mockSets as MockSet[];

  const [activeSet, setActiveSet] = useState<MockSet | null>(null);
  const [step, setStep] = useState<'listening' | 'reading' | 'writing' | 'speaking'>('listening');
  const [lAns, setLAns] = useState<Record<number, number>>({});
  const [rAns, setRAns] = useState<Record<number, number>>({});
  const [wText, setWText] = useState('');
  const [sText, setSText] = useState('');

  const startMock = (set: MockSet) => {
    setActiveSet(set);
    setStep('listening');
    setLAns({});
    setRAns({});
    setWText('');
    setSText('');
  };

  const scaleScore = (correct: number, total: number, floor: number, ceiling: number) => {
    const ratio = total > 0 ? correct / total : 0;
    const raw = floor + ratio * (ceiling - floor);
    return Math.round(raw * 2) / 2;
  };

  const submitMock = () => {
    if (!activeSet) return;
    stopSpeech();
    const lCorrect = activeSet.listening.questions.reduce(
      (a, q, i) => a + (lAns[i] === q.ans ? 1 : 0),
      0
    );
    const rCorrect = activeSet.reading.questions.reduce(
      (a, q, i) => a + (rAns[i] === q.ans ? 1 : 0),
      0
    );
    const lBand = scaleScore(lCorrect, activeSet.listening.questions.length, activeSet.floor, activeSet.ceiling);
    const rBand = scaleScore(rCorrect, activeSet.reading.questions.length, activeSet.floor, activeSet.ceiling);
    const wBand = analyseWriting(wText, activeSet.writeTarget || 120).overall;
    const sWords = sText.trim() ? sText.trim().split(/\s+/).length : 0;
    const sBand = Math.min(activeSet.ceiling, Math.max(activeSet.floor, Math.round((4.5 + Math.min(3.5, sWords / 28)) * 2) / 2));
    const overall = calculateOverall({ L: lBand, R: rBand, W: wBand, S: sBand });

    recordMockResult({
      id: `mock_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      setTitle: activeSet.title,
      listening: lBand,
      reading: rBand,
      writing: wBand,
      speaking: sBand,
      overall
    });
    setActiveSet(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sets.map((s) => (
          <Surface key={s.id} className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge tone="accent">{s.level}</Badge>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Band {s.floor.toFixed(1)}–{s.ceiling.toFixed(1)}
                </span>
              </div>
              <h2 className="font-serif text-lg font-medium">{s.title}</h2>
              {!state.immersionMode && (
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{s.desc}</p>
              )}
            </div>
            <Button variant="primary" size="sm" onClick={() => startMock(s)}>
              <ClipboardCheck className="w-3.5 h-3.5" /> Start 4-Skill Mock
            </Button>
          </Surface>
        ))}
      </div>

      {/* Examination History */}
      <Surface className="p-5 space-y-3">
        <h3 className="text-sm font-semibold">Examination History</h3>
        {state.mockHistory.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No completed mock examinations yet. Select a paper above to establish a baseline Band score.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)] font-mono">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Paper</th>
                  <th className="py-2 px-2">L</th>
                  <th className="py-2 px-2">R</th>
                  <th className="py-2 px-2">W</th>
                  <th className="py-2 px-2">S</th>
                  <th className="py-2 pl-2">Overall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {state.mockHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 font-mono text-[var(--text-muted)]">{h.date}</td>
                    <td className="py-2.5 pr-3 font-medium">{h.setTitle}</td>
                    <td className="py-2.5 px-2 font-mono">{h.listening.toFixed(1)}</td>
                    <td className="py-2.5 px-2 font-mono">{h.reading.toFixed(1)}</td>
                    <td className="py-2.5 px-2 font-mono">{h.writing.toFixed(1)}</td>
                    <td className="py-2.5 px-2 font-mono">{h.speaking.toFixed(1)}</td>
                    <td className="py-2.5 pl-2 font-mono font-semibold text-[var(--accent-text)]">
                      {h.overall.toFixed(1)} ({bandToCefr(h.overall)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {/* Active Timed Mock Runner */}
      {activeSet && (
        <FocusStage
          title={`Mock Examination — ${activeSet.title}`}
          subtitle="Move freely across all four sections before submitting"
          progressPct={step === 'listening' ? 25 : step === 'reading' ? 50 : step === 'writing' ? 75 : 100}
          wide
          onExit={() => {
            stopSpeech();
            setActiveSet(null);
          }}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
              <div className="flex flex-wrap gap-1.5">
                {(['listening', 'reading', 'writing', 'speaking'] as const).map((st, idx) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={step === st ? 'primary' : 'secondary'}
                    onClick={() => setStep(st)}
                  >
                    {idx + 1}. {st.charAt(0).toUpperCase() + st.slice(1)}
                  </Button>
                ))}
              </div>
              <Button variant="primary" size="sm" onClick={submitMock}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Submit All 4 Skills
              </Button>
            </div>

            {step === 'listening' && (
              <Surface className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-medium">{activeSet.listening.title}</h3>
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => speakText(activeSet.listening.script, state.accent, 0.95)}
                    >
                      <Play className="w-3.5 h-3.5" /> Play Audio
                    </Button>
                    <Button size="sm" onClick={stopSpeech}>
                      <Square className="w-3.5 h-3.5" /> Stop
                    </Button>
                  </div>
                </div>
                <div className="space-y-3">
                  {activeSet.listening.questions.map((q, qi) => (
                    <div key={qi} className="p-3.5 rounded-md border border-[var(--border-hairline)] space-y-2">
                      <div className="text-sm font-medium">
                        {qi + 1}. {q.q}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {q.opts.map((opt, oi) => (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => setLAns((a) => ({ ...a, [qi]: oi }))}
                            className={`px-3 py-1.5 rounded-md border text-xs ${
                              lAns[qi] === oi
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Surface>
            )}

            {step === 'reading' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Surface className="p-6 space-y-3">
                  <h3 className="font-serif text-xl font-medium">{activeSet.reading.title}</h3>
                  <div className="editorial-prose text-[16px] space-y-3">
                    {(Array.isArray(activeSet.reading.passage)
                      ? activeSet.reading.passage
                      : [String(activeSet.reading.passage)]
                    ).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                </Surface>
                <Surface className="p-6 space-y-3">
                  <h4 className="text-sm font-semibold">Reading Questions</h4>
                  {activeSet.reading.questions.map((q, qi) => (
                    <div key={qi} className="p-3.5 rounded-md border border-[var(--border-hairline)] space-y-2">
                      <div className="text-xs font-medium">
                        {qi + 1}. {q.q}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {q.opts.map((opt, oi) => (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => setRAns((a) => ({ ...a, [qi]: oi }))}
                            className={`px-2.5 py-1 rounded border text-xs ${
                              rAns[qi] === oi
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </Surface>
              </div>
            )}

            {step === 'writing' && (
              <Surface className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-medium">{activeSet.writing.title}</h3>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {wText.trim() ? wText.trim().split(/\s+/).length : 0} / {activeSet.writeTarget} words
                  </span>
                </div>
                <p className="editorial-prose text-[15.5px] bg-[var(--bg-subtle)] p-4 rounded-md">
                  {activeSet.writing.prompt}
                </p>
                <textarea
                  rows={10}
                  value={wText}
                  onChange={(e) => setWText(e.target.value)}
                  placeholder="Write your academic response..."
                  className="w-full p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-serif text-base leading-relaxed"
                />
              </Surface>
            )}

            {step === 'speaking' && (
              <Surface className="p-6 space-y-4">
                <h3 className="font-serif text-xl font-medium">Speaking Transcript Response</h3>
                <div className="space-y-2 p-4 rounded-md bg-[var(--bg-subtle)] text-sm">
                  <div>
                    <span className="font-mono text-xs text-[var(--text-muted)] mr-2">Part 1:</span>
                    {activeSet.speaking.part1}
                  </div>
                  <div>
                    <span className="font-mono text-xs text-[var(--text-muted)] mr-2">Part 2:</span>
                    {activeSet.speaking.part2}
                  </div>
                </div>
                <textarea
                  rows={6}
                  value={sText}
                  onChange={(e) => setSText(e.target.value)}
                  placeholder="Speak aloud and transcribe your response here for fluency and lexical range scoring..."
                  className="w-full p-4 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-serif text-base leading-relaxed"
                />
              </Surface>
            )}
          </div>
        </FocusStage>
      )}
    </div>
  );
};
