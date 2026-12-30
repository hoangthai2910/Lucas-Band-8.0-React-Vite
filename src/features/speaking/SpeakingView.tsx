import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Volume2, Clock, Eye, MessageSquare, Play } from 'lucide-react';
import speakingData from '../../data/speaking.json';
import { useStudyStore } from '../../store/useStudyStore';
import { speakText } from '../../lib/speech';
import { FocusStage } from '../../components/layout/FocusStage';
import { Surface, Button, Badge, SectionTabs } from '../../components/ui/Primitives';

interface SpeakPrompt {
  q: string;
  tip?: string;
  sample?: string;
  markers?: string[];
}

interface CueCard {
  id: string;
  title: string;
  bullets: string[];
  model: string;
}

interface Curveball {
  id: string;
  q: string;
  curve: string;
  markers: string[];
  model: string;
}

export const SpeakingView: React.FC = () => {
  const { state, addXp } = useStudyStore();
  const parts = speakingData.parts as Record<string, SpeakPrompt[]>;
  const cueCards = speakingData.cueCards2026 as CueCard[];
  const curveballs = speakingData.curveballs as Curveball[];

  const [subTab, setSubTab] = useState<'prompts' | 'cuecards' | 'curveballs'>('prompts');
  const [part, setPart] = useState<'0' | '1' | '2' | '3'>('1');

  // Voice recorder
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Cue Card Focus Simulator
  const [activeCue, setActiveCue] = useState<CueCard | null>(null);
  const [cuePhase, setCuePhase] = useState<'idle' | 'prep' | 'talk'>('idle');
  const [cueSec, setCueSec] = useState(60);
  const [cueNotes, setCueNotes] = useState('');
  const [showCueModel, setShowCueModel] = useState(false);

  // Curveball state
  const [cbIdx, setCbIdx] = useState(0);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [showCbModel, setShowCbModel] = useState(false);

  useEffect(() => {
    if (cuePhase === 'idle') return;
    const id = window.setInterval(() => {
      setCueSec((s) => {
        if (s <= 1) {
          setCuePhase('idle');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cuePhase]);

  const toggleRecording = async () => {
    if (recording && mediaRef.current) {
      mediaRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      mediaRef.current = rec;
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  const currentPrompts = parts[part] || [];
  const cb = curveballs[cbIdx] || curveballs[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          activeId={subTab}
          onChange={(id) => setSubTab(id as 'prompts' | 'cuecards' | 'curveballs')}
          items={[
            { id: 'prompts', label: 'Exam Prompts (Parts 0–3)' },
            { id: 'cuecards', label: 'Part 2 Cue Card Simulator', count: cueCards.length },
            { id: 'curveballs', label: 'Part 3 Follow-Up Reflex', count: curveballs.length }
          ]}
        />

        <div className="flex items-center gap-2">
          <Button variant={recording ? 'danger' : 'primary'} size="sm" onClick={toggleRecording}>
            {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {recording ? 'Stop Recording' : 'Record Answer'}
          </Button>
          {audioUrl && <audio src={audioUrl} controls className="h-8 max-w-[200px]" />}
        </div>
      </div>

      {subTab === 'prompts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['0', 'Foundation (0–3.5)'],
              ['1', 'Part 1 (Interview)'],
              ['2', 'Part 2 (Long Turn)'],
              ['3', 'Part 3 (Discussion)']
            ] as const).map(([k, lbl]) => (
              <Button
                key={k}
                size="sm"
                variant={part === k ? 'primary' : 'secondary'}
                onClick={() => setPart(k)}
              >
                {lbl} ({(parts[k] || []).length})
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentPrompts.map((p, i) => (
              <Surface key={i} className="p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-[16.5px] font-medium leading-snug">{p.q}</h3>
                    <button
                      type="button"
                      onClick={() => speakText(p.q, state.accent, state.speechRate)}
                      aria-label="Listen to question"
                      className="p-1.5 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {p.tip && !state.immersionMode && (
                    <p className="text-xs text-[var(--text-muted)]">{p.tip}</p>
                  )}
                  {p.sample && (
                    <p className="editorial-prose text-[14px] italic bg-[var(--bg-subtle)] p-3 rounded-md">
                      “{p.sample}”
                    </p>
                  )}
                </div>
                {p.sample && (
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => speakText(p.sample || '', state.accent, state.speechRate)}
                    >
                      <Play className="w-3.5 h-3.5" /> Play Model Answer
                    </Button>
                  </div>
                )}
              </Surface>
            ))}
          </div>
        </div>
      )}

      {subTab === 'cuecards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cueCards.map((cc) => (
            <Surface key={cc.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <Badge tone="accent">Part 2 · 1m Prep / 2m Talk</Badge>
                <h3 className="font-serif text-lg font-medium">{cc.title}</h3>
                <ul className="list-disc pl-5 text-xs text-[var(--text-muted)] space-y-1">
                  {cc.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setActiveCue(cc);
                  setCuePhase('idle');
                  setCueSec(60);
                  setCueNotes('');
                  setShowCueModel(false);
                }}
              >
                <Clock className="w-3.5 h-3.5" /> Launch Timed Simulator
              </Button>
            </Surface>
          ))}
        </div>
      )}

      {subTab === 'curveballs' && cb && (
        <Surface className="p-6 max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <Badge tone="accent">Part 3 Discussion · Examiner Follow-Up</Badge>
            <Button
              size="sm"
              onClick={() => {
                setCbIdx((i) => (i + 1) % curveballs.length);
                setShowFollowUp(false);
                setShowCbModel(false);
              }}
            >
              Next Topic ({cbIdx + 1}/{curveballs.length})
            </Button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <h3 className="font-serif text-xl font-medium">“{cb.q}”</h3>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => speakText(cb.q, state.accent, state.speechRate)}
            >
              <Volume2 className="w-4 h-4" />
            </Button>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
              Natural Discourse Markers
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cb.markers.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => speakText(m, state.accent, 0.9)}
                  className="px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs hover:border-[var(--accent)]"
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => {
                setShowFollowUp(true);
                speakText(cb.curve.replace(/^Follow-up[^:]*:\s*/i, ''), state.accent, 0.95);
              }}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Trigger Examiner Follow-Up
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setShowCbModel(true);
                addXp(15);
              }}
            >
              <Eye className="w-3.5 h-3.5" /> View Band 8.5 Response
            </Button>
          </div>

          {showFollowUp && (
            <div className="p-3.5 rounded-md bg-[var(--sem-warn-bg)] text-xs font-medium">
              {cb.curve}
            </div>
          )}
          {showCbModel && (
            <div className="p-4 rounded-md bg-[var(--bg-subtle)] space-y-2">
              <p className="editorial-prose text-[15px] italic">“{cb.model}”</p>
              <Button size="sm" variant="ghost" onClick={() => speakText(cb.model, state.accent, 0.9)}>
                <Volume2 className="w-3.5 h-3.5" /> Listen to Model
              </Button>
            </div>
          )}
        </Surface>
      )}

      {/* Distraction-Free Cue Card Simulator in FocusStage */}
      {activeCue && (
        <FocusStage
          title="Speaking Part 2 — Timed Cue Card"
          subtitle="1 minute preparation · 2 minutes uninterrupted response"
          progressPct={cuePhase === 'talk' ? ((120 - cueSec) / 120) * 100 : cuePhase === 'prep' ? ((60 - cueSec) / 60) * 100 : 0}
          onExit={() => {
            setActiveCue(null);
            setCuePhase('idle');
          }}
        >
          <Surface className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone="accent">
                {cuePhase === 'prep'
                  ? 'Preparation Phase'
                  : cuePhase === 'talk'
                    ? 'Speaking Phase'
                    : 'Ready'}
              </Badge>
              <div className="font-mono text-xl font-semibold tabular-nums">
                {String(Math.floor(cueSec / 60)).padStart(2, '0')}:
                {String(cueSec % 60).padStart(2, '0')}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-2xl font-medium">{activeCue.title}</h2>
              <ul className="list-disc pl-5 text-sm text-[var(--text-muted)] space-y-1">
                {activeCue.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setCuePhase('prep');
                  setCueSec(60);
                }}
              >
                Start 1:00 Preparation
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setCuePhase('talk');
                  setCueSec(120);
                }}
              >
                Start 2:00 Speaking
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setShowCueModel((v) => !v);
                  addXp(20);
                }}
              >
                <Eye className="w-3.5 h-3.5" /> {showCueModel ? 'Hide Model' : 'Band 8.0 Model'}
              </Button>
            </div>

            <textarea
              rows={3}
              value={cueNotes}
              onChange={(e) => setCueNotes(e.target.value)}
              placeholder="1-minute scratchpad (keywords & collocations only)..."
              className="w-full p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm"
            />

            {showCueModel && (
              <div className="p-4 rounded-md bg-[var(--bg-subtle)] space-y-2">
                <p className="editorial-prose text-[15.5px] italic">“{activeCue.model}”</p>
                <Button size="sm" variant="ghost" onClick={() => speakText(activeCue.model, state.accent, 0.9)}>
                  <Volume2 className="w-3.5 h-3.5" /> Play Band 8.0 Model
                </Button>
              </div>
            )}
          </Surface>
        </FocusStage>
      )}
    </div>
  );
};
