import React, { useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  Volume2,
  RefreshCw,
  Check,
  Trash2,
  Plus,
  Calendar
} from 'lucide-react';
import type { NavSection, VocabItem, ErrorNote } from '../../types';
import { useStudyStore } from '../../store/useStudyStore';
import { calculateOverall, bandToCefr, rawScoreToBand } from '../../store/bandCalculator';
import { speakText } from '../../lib/speech';
import { Surface, Button, Badge } from '../../components/ui/Primitives';
import assessmentsData from '../../data/assessments.json';

interface DashboardViewProps {
  vocab: VocabItem[];
  dueCount: number;
  masteredCount: number;
  onNavigate: (sec: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  vocab,
  dueCount,
  masteredCount,
  onNavigate
}) => {
  const {
    state,
    updateBands,
    setTargetBand,
    setExamDate,
    addErrorNote,
    toggleErrorResolved,
    deleteErrorNote
  } = useStudyStore();

  const quotes = assessmentsData.wisdomQuotes as Array<{
    en: string;
    vi: string;
    author: string;
    role: string;
  }>;
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % Math.max(1, quotes.length));
  const [rawListen, setRawListen] = useState(30);
  const [rawRead, setRawRead] = useState(30);

  const [errSkill, setErrSkill] = useState<ErrorNote['skill']>('Writing');
  const [errWrong, setErrWrong] = useState('');
  const [errFix, setErrFix] = useState('');

  const overall = calculateOverall(state.skillBands);
  const gap = Math.max(0, Number((state.targetBand - overall).toFixed(1)));
  const goalPct = Math.min(100, Math.round((state.reviewedToday / Math.max(1, state.dailyGoal)) * 100));

  const lConv = rawScoreToBand(rawListen, 'listening');
  const rConv = rawScoreToBand(rawRead, 'reading');
  const quote = quotes[quoteIdx];

  const daysUntilExam = (() => {
    if (!state.examDate) return null;
    const diff = Math.ceil((new Date(state.examDate).getTime() - Date.now()) / 86_400_000);
    return diff;
  })();

  const handleAddError = (e: React.FormEvent) => {
    e.preventDefault();
    if (!errWrong.trim() || !errFix.trim()) return;
    addErrorNote({ skill: errSkill, wrong: errWrong.trim(), fix: errFix.trim() });
    setErrWrong('');
    setErrFix('');
  };

  return (
    <div className="space-y-6">
      {/* AIO English Style "Today's Journey" Calm Paper-Craft Hub */}
      <Surface className="aio-cq-card p-5 sm:p-6 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--bg-surface)] to-[var(--bg-subtle)]/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2">
              <Badge tone="accent">Today&apos;s Journey · AIO Mode</Badge>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                🔥 {state.streakDays}d · {state.xp} XP
              </span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-ink)]">
              Hành trình IELTS Band {state.targetBand.toFixed(1)} hôm nay
            </h2>
            <p className="text-xs sm:text-[13px] text-[var(--text-muted)] max-w-xl">
              Học chậm, sâu và đều mỗi ngày trên nền giấy êm mắt — hoàn thành 3 chặng ngắn bên dưới để giữ nhịp nhớ dài hạn.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={() => onNavigate('vocabulary')}>
              Bắt đầu ôn ngay <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-4 aio-journey-steps">
          <button
            type="button"
            onClick={() => onNavigate('vocabulary')}
            className="group flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-left transition-all active:scale-[0.99]"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-text)]">
                Bước 1 · SM-2 SRS
              </div>
              <div className="text-[13.5px] font-semibold text-[var(--text-ink)] mt-0.5 truncate">
                {dueCount > 0 ? `Ôn ${dueCount} từ đến hạn` : 'Học 15 từ học thuật mới'}
              </div>
            </div>
            <span className="aio-keycap px-2 py-1 rounded-lg font-mono text-[11px] font-semibold text-[var(--text-ink)] shrink-0">
              {goalPct}%
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reading')}
            className="group flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-left transition-all active:scale-[0.99]"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--terra)]">
                Bước 2 · Deep Input
              </div>
              <div className="text-[13.5px] font-semibold text-[var(--text-ink)] mt-0.5 truncate">
                Đọc 1 bài Reading &amp; Highlight
              </div>
            </div>
            <span className="aio-keycap px-2 py-1 rounded-lg font-mono text-[11px] font-semibold text-[var(--text-ink)] shrink-0">
              {state.completedReading.length}/36
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('writing')}
            className="group flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-left transition-all active:scale-[0.99]"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-text)]">
                Bước 3 · Output
              </div>
              <div className="text-[13.5px] font-semibold text-[var(--text-ink)] mt-0.5 truncate">
                Viết đoạn ngắn &amp; chấm 4 tiêu chí
              </div>
            </div>
            <span className="aio-keycap px-2 py-1 rounded-lg font-mono text-[11px] font-semibold text-[var(--text-ink)] shrink-0">
              {state.completedWriting.length}/35
            </span>
          </button>
        </div>
      </Surface>

      {/* Top Operational Brief Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Estimated Overall</span>
            <Badge tone="accent">{bandToCefr(overall)}</Badge>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[var(--text-ink)]">
              {overall.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              / {state.targetBand.toFixed(1)} target
            </span>
          </div>
          <div className="mt-2 text-xs text-[var(--text-muted)]">
            {gap > 0 ? `${gap.toFixed(1)} band remaining to target` : 'Target band reached'}
          </div>
        </Surface>

        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Due for Review (SM-2)</span>
            <BookMarked className="w-4 h-4 text-[var(--accent-text)]" strokeWidth={1.6} />
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[var(--text-ink)]">
            {dueCount}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vocabulary')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
          >
            Open SRS queue <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </Surface>

        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Daily Review Target</span>
            <span className="font-mono">{goalPct}%</span>
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums">
            {state.reviewedToday}
            <span className="text-sm font-normal text-[var(--text-muted)]"> / {state.dailyGoal}</span>
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] transition-all duration-500 ease-out"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </Surface>

        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Long-Term Retention</span>
            <Calendar className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.6} />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-semibold tabular-nums">{masteredCount}</span>
            <span className="font-mono text-xs text-[var(--text-muted)]">/ {vocab.length.toLocaleString()}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <label className="inline-flex items-center gap-1.5">
              <span>Exam:</span>
              <input
                type="date"
                value={state.examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="bg-transparent font-mono text-[11px] text-[var(--text-ink)] border-b border-[var(--border-hairline)]"
              />
            </label>
            {daysUntilExam !== null && daysUntilExam >= 0 && (
              <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">{daysUntilExam}d left</span>
            )}
          </div>
        </Surface>
      </div>

      {/* Four-Skill Direct Workspace Launchers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            id: 'listening' as NavSection,
            title: 'Listening Studio',
            meta: `${state.completedListening.length}/38 completed`,
            desc: 'Audio scripts (UK/AU/US), dictation & Part 1 drills.',
            icon: Headphones
          },
          {
            id: 'reading' as NavSection,
            title: 'Academic Reading',
            meta: `${state.completedReading.length}/36 completed`,
            desc: 'Split-pane passages, text highlight & paraphrase lab.',
            icon: BookOpen
          },
          {
            id: 'writing' as NavSection,
            title: 'Writing Desk',
            meta: `${state.completedWriting.length}/35 completed`,
            desc: 'Task 1 & 2 prompts with 4-criteria diagnostic scorer.',
            icon: PenTool
          },
          {
            id: 'speaking' as NavSection,
            title: 'Speaking Studio',
            meta: 'Parts 1–3 & 12 Roleplays',
            desc: 'Timed Cue Card simulator, voice recorder & WPM.',
            icon: Mic
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="group text-left rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 surface-elevated hover:-translate-y-0.5 hover:border-[var(--accent)] active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)] inline-flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                  <Icon className="w-4 h-4" strokeWidth={1.8} />
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">{card.meta}</span>
              </div>
              <div className="mt-3.5 flex items-center justify-between text-[14px] font-semibold group-hover:text-[var(--accent-text)] transition-colors">
                <span>{card.title}</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" strokeWidth={1.8} />
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Band Simulator + Raw /40 Official Converter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Surface className="p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Band Score Profile</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Adjust current estimates to compute official IELTS overall rounding.
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span>Target</span>
              <select
                value={state.targetBand}
                onChange={(e) => setTargetBand(Number(e.target.value))}
                className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono text-xs text-[var(--text-ink)]"
              >
                {[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                  <option key={b} value={b}>
                    {b.toFixed(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-3">
            {([
              ['L', 'Listening'],
              ['R', 'Reading'],
              ['W', 'Writing'],
              ['S', 'Speaking']
            ] as const).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{label}</span>
                  <span className="font-mono font-semibold text-[var(--accent-text)]">
                    {state.skillBands[key].toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={9}
                  step={0.5}
                  value={state.skillBands[key]}
                  onChange={(e) =>
                    updateBands({ ...state.skillBands, [key]: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            ))}
          </div>
        </Surface>

        <Surface className="p-5 lg:col-span-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold">Official Raw Score Converter (/40)</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Reference scale for Academic Reading and Listening mock examinations.
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-[var(--bg-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Listening</span>
                <span className="font-mono font-semibold text-[var(--accent-text)]">
                  {rawListen}/40 → Band {lConv.band.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={rawListen}
                onChange={(e) => setRawListen(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
              <div className="text-[11.5px] text-[var(--text-muted)]">
                {lConv.neededForNext > 0
                  ? `${lConv.neededForNext} additional correct answers required for Band ${lConv.nextBand.toFixed(1)}.`
                  : 'Maximum Band 9.0 achieved.'}
              </div>
            </div>

            <div className="p-3.5 rounded-md bg-[var(--bg-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Academic Reading</span>
                <span className="font-mono font-semibold text-[var(--accent-text)]">
                  {rawRead}/40 → Band {rConv.band.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={rawRead}
                onChange={(e) => setRawRead(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
              <div className="text-[11.5px] text-[var(--text-muted)]">
                {rConv.neededForNext > 0
                  ? `${rConv.neededForNext} additional correct answers required for Band ${rConv.nextBand.toFixed(1)}.`
                  : 'Maximum Band 9.0 achieved.'}
              </div>
            </div>
          </div>
        </Surface>
      </div>

      {/* Personal Error Notebook + Restrained Editorial Epigraph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Surface className="p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Error Log</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Record recurring grammatical, lexical, or comprehension mistakes for targeted review.
              </p>
            </div>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {state.errorNotes.length} entries
            </span>
          </div>

          <form onSubmit={handleAddError} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <select
              value={errSkill}
              onChange={(e) => setErrSkill(e.target.value as ErrorNote['skill'])}
              className="sm:col-span-3 px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
            >
              <option value="Writing">Writing</option>
              <option value="Speaking">Speaking</option>
              <option value="Reading">Reading</option>
              <option value="Listening">Listening</option>
            </select>
            <input
              value={errWrong}
              onChange={(e) => setErrWrong(e.target.value)}
              placeholder="Incorrect phrasing..."
              className="sm:col-span-4 px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
            />
            <input
              value={errFix}
              onChange={(e) => setErrFix(e.target.value)}
              placeholder="Band 8.0 correction..."
              className="sm:col-span-3 px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
            />
            <Button type="submit" variant="primary" size="sm" className="sm:col-span-2">
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          </form>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {state.errorNotes.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                No logged errors yet. Record mistakes as you complete mock sections.
              </div>
            ) : (
              state.errorNotes.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs ${
                    n.resolved ? 'opacity-60' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <Badge tone="neutral">{n.skill}</Badge>
                    <div className="mt-1">
                      <span className="line-through text-[var(--sem-err)]">{n.wrong}</span>
                      <span className="mx-1.5 text-[var(--text-muted)]">→</span>
                      <span className="font-medium text-[var(--sem-ok)]">{n.fix}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleErrorResolved(n.id)}
                      aria-label="Toggle resolved"
                      className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteErrorNote(n.id)}
                      aria-label="Delete entry"
                      className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--sem-err)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Surface>

        {quote && (
          <Surface className="p-5 lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Daily Epigraph
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => speakText(quote.en, state.accent, state.speechRate)}
                  aria-label="Listen to quote"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuoteIdx((i) => (i + 1) % quotes.length)}
                  aria-label="Next quote"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            <blockquote className="space-y-2">
              <p className="font-serif text-lg leading-relaxed text-[var(--text-ink)]">
                “{quote.en}”
              </p>
              {!state.immersionMode && (
                <p className="text-xs italic text-[var(--text-muted)] leading-relaxed">
                  {quote.vi}
                </p>
              )}
            </blockquote>

            <div className="text-xs font-mono text-[var(--text-muted)]">
              — {quote.author}
              {!state.immersionMode && <span className="opacity-75"> · {quote.role}</span>}
            </div>
          </Surface>
        )}
      </div>
    </div>
  );
};
