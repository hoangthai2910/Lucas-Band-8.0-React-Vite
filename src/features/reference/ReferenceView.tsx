import React, { useState } from 'react';
import { Volume2, CheckCircle2, Circle } from 'lucide-react';
import grammarData from '../../data/grammar-foundations.json';
import assessmentsData from '../../data/assessments.json';
import { useStudyStore } from '../../store/useStudyStore';
import { speakText } from '../../lib/speech';
import { Surface, Button, Badge, SectionTabs } from '../../components/ui/Primitives';

interface IpaGroup {
  title: string;
  items: Array<[string, string, string]>;
}

interface VnMistake {
  cat: string;
  wrong: string;
  right: string;
  band8: string;
  note: string;
}

interface PlanWeek {
  w: string;
  f: string;
  t: string;
}

export const ReferenceView: React.FC = () => {
  const { state, togglePlanWeek } = useStudyStore();
  const ipaGroups = grammarData.ipaGroups as unknown as IpaGroup[];
  const mistakes = grammarData.vnMistakes as VnMistake[];
  const sixTenses = grammarData.sixTenses as Array<{
    name: string;
    form: string;
    use: string;
    ex: string;
  }>;
  const planTracks = assessmentsData.planTracks as Record<string, PlanWeek[]>;

  const [subTab, setSubTab] = useState<'ipa' | 'grammar' | 'planner'>('ipa');
  const [track, setTrack] = useState<'zero' | 'basic' | 'inter' | 'upper'>('inter');

  const weeks = planTracks[track] || [];

  return (
    <div className="space-y-5">
      <SectionTabs
        activeId={subTab}
        onChange={(id) => setSubTab(id as 'ipa' | 'grammar' | 'planner')}
        items={[
          { id: 'ipa', label: '44 IPA Phonemes' },
          { id: 'grammar', label: 'Academic Grammar & Errors', count: mistakes.length },
          { id: 'planner', label: '12-Week Study Schedule', count: 12 }
        ]}
      />

      {subTab === 'ipa' && (
        <div className="space-y-5">
          {ipaGroups.map((grp, gi) => (
            <Surface key={gi} className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">{grp.title}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {grp.items.map(([sym, word, note], ii) => (
                  <button
                    key={ii}
                    type="button"
                    onClick={() => speakText(word, state.accent, 0.82)}
                    className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] text-left transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold text-[var(--accent-text)]">
                        /{sym}/
                      </span>
                      <Volume2 className="w-3 h-3 text-[var(--text-muted)]" />
                    </div>
                    <div className="text-xs font-medium mt-1">{word}</div>
                    {!state.immersionMode && (
                      <div className="text-[10.5px] text-[var(--text-muted)] truncate mt-0.5">
                        {note}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </Surface>
          ))}
        </div>
      )}

      {subTab === 'grammar' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sixTenses.map((t, i) => (
              <Surface key={i} className="p-4 space-y-1.5">
                <div className="text-xs font-semibold text-[var(--accent-text)]">{t.name}</div>
                <div className="font-mono text-xs bg-[var(--bg-subtle)] px-2 py-1 rounded">
                  {t.form}
                </div>
                {!state.immersionMode && (
                  <p className="text-xs text-[var(--text-muted)]">{t.use}</p>
                )}
                <p className="font-serif text-[13.5px] italic pt-1">“{t.ex}”</p>
              </Surface>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">12 High-Frequency Band-Limiting Errors</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mistakes.map((m, i) => (
                <Surface key={i} className="p-4 space-y-2 text-xs">
                  <Badge>{m.cat}</Badge>
                  <div>
                    <span className="font-mono text-[var(--sem-err)] mr-1.5">Incorrect:</span>
                    <span className="line-through text-[var(--text-muted)]">{m.wrong}</span>
                  </div>
                  <div>
                    <span className="font-mono text-[var(--sem-ok)] mr-1.5">Accurate:</span>
                    <span className="font-medium">{m.right}</span>
                  </div>
                  <div className="p-2.5 rounded bg-[var(--bg-subtle)] font-serif text-[13.5px]">
                    <span className="font-mono text-[10.5px] uppercase text-[var(--accent-text)] mr-1.5">
                      Band 8.0:
                    </span>
                    {m.band8}
                  </div>
                  {!state.immersionMode && (
                    <p className="text-[var(--text-muted)]">{m.note}</p>
                  )}
                </Surface>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'planner' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[var(--text-muted)]">
              Select your starting baseline to view a structured 12-week progression.
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([
                ['zero', 'Baseline 0.0–3.5'],
                ['basic', 'Bridge 3.5–4.5'],
                ['inter', 'Intermediate 5.0–5.5'],
                ['upper', 'Upper 6.0–6.5+']
              ] as const).map(([k, lbl]) => (
                <Button
                  key={k}
                  size="sm"
                  variant={track === k ? 'primary' : 'secondary'}
                  onClick={() => setTrack(k)}
                >
                  {lbl}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {weeks.map((wk, idx) => {
              const key = `${track}_${idx}`;
              const done = state.completedPlanWeeks.includes(key);
              return (
                <Surface
                  key={key}
                  className={`p-4 flex flex-col justify-between gap-3 ${done ? 'opacity-70' : ''}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Badge tone={done ? 'ok' : 'accent'}>{wk.w}</Badge>
                      <button
                        type="button"
                        onClick={() => togglePlanWeek(key)}
                        className="text-[var(--text-muted)] hover:text-[var(--accent-text)]"
                        aria-label={`Mark ${wk.w} complete`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--sem-ok)]" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <div className="text-[13.5px] font-semibold">{wk.f}</div>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">{wk.t}</p>
                  </div>
                </Surface>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
