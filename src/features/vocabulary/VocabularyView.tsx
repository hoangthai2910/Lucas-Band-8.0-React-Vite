import React, { useDeferredValue, useMemo, useState, useEffect, useCallback } from 'react';
import {
  Volume2,
  Star,
  Keyboard,
  Layers,
  CheckCircle2,
  HelpCircle,
  BookOpen,
  Plus,
  ChevronLeft,
  ChevronRight,
  RotateCcw
} from 'lucide-react';
import type { VocabItem } from '../../types';
import { useStudyStore } from '../../store/useStudyStore';
import { previewIntervals } from '../../store/sm2';
import { speakText } from '../../lib/speech';
import { Surface, Button, Badge, SectionTabs } from '../../components/ui/Primitives';
import { FocusStage } from '../../components/layout/FocusStage';
import grammarData from '../../data/grammar-foundations.json';

interface VocabularyViewProps {
  vocab: VocabItem[];
}

type FocusMode = null | 'flashcards' | 'typing' | 'quiz';

const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, '')
    .replace(/\s+/g, ' ');

export const VocabularyView: React.FC<VocabularyViewProps> = ({ vocab }) => {
  const { state, rateVocabCard, toggleStarred, addCustomWord, saveCustomTip, addXp } =
    useStudyStore();

  const [tab, setTab] = useState<'wordbook' | 'topics2026' | 'add'>('wordbook');
  const [search, setSearch] = useState('');
  const [bandFilter, setBandFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [dueOnly, setDueOnly] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [page, setPage] = useState(1);

  // Distraction-free Focus Session state
  const [focusMode, setFocusMode] = useState<FocusMode>(null);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [editingTip, setEditingTip] = useState(false);
  const [tipDraft, setTipDraft] = useState('');

  // Deep Typing state (AIO-style 3-step or Fast route)
  const [typingRoute, setTypingRoute] = useState<'detailed' | 'fast'>('detailed');
  const [typingStage, setTypingStage] = useState<1 | 2 | 3>(1);
  const [typingInput, setTypingInput] = useState('');
  const [typingStatus, setTypingStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [showHint, setShowHint] = useState(false);

  // Quiz state
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState({ hit: 0, total: 0 });

  // Custom word form
  const [nwWord, setNwWord] = useState('');
  const [nwMeaning, setNwMeaning] = useState('');
  const [nwIpa, setNwIpa] = useState('');
  const [nwTopic, setNwTopic] = useState('Academic Core (AWL)');
  const [nwBand, setNwBand] = useState('7.5');
  const [nwEx, setNwEx] = useState('');

  const topics = useMemo(() => {
    const set = new Set<string>();
    vocab.forEach((v) => set.add(v.topic));
    return Array.from(set).sort();
  }, [vocab]);

  const deferredSearch = useDeferredValue(search);
  const starredSet = useMemo(() => new Set(state.starredIds), [state.starredIds]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const q = deferredSearch.trim().toLowerCase();
    return vocab.filter((v) => {
      if (bandFilter !== 'all' && !String(v.band).startsWith(bandFilter)) return false;
      if (topicFilter !== 'all' && v.topic !== topicFilter) return false;
      if (starredOnly && !starredSet.has(v.id)) return false;
      if (dueOnly) {
        const rec = state.srs[v.id];
        if (rec && rec.due > now) return false;
      }
      if (q) {
        const hay = `${v.word} ${v.meaning} ${v.syn || ''} ${v.col || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vocab, bandFilter, topicFilter, starredOnly, dueOnly, deferredSearch, starredSet, state.srs]);

  const pageSize = 36;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const activeWord = filtered[sessionIdx % Math.max(1, filtered.length)];

  const openSession = (mode: Exclude<FocusMode, null>, startIdx = 0) => {
    if (filtered.length === 0) return;
    setSessionIdx(startIdx);
    setFlipped(false);
    setEditingTip(false);
    setTypingStage(typingRoute === 'fast' ? 3 : 1);
    setTypingInput('');
    setTypingStatus('idle');
    setShowHint(false);
    setQuizAnswer(null);
    setFocusMode(mode);
  };

  const nextCard = useCallback(() => {
    if (filtered.length === 0) return;
    setSessionIdx((i) => (i + 1) % filtered.length);
    setFlipped(false);
    setEditingTip(false);
    setTypingStage(typingRoute === 'fast' ? 3 : 1);
    setTypingInput('');
    setTypingStatus('idle');
    setShowHint(false);
    setQuizAnswer(null);
  }, [filtered.length, typingRoute]);

  const prevCard = useCallback(() => {
    if (filtered.length === 0) return;
    setSessionIdx((i) => (i - 1 + filtered.length) % filtered.length);
    setFlipped(false);
    setEditingTip(false);
    setTypingStage(typingRoute === 'fast' ? 3 : 1);
    setTypingInput('');
    setTypingStatus('idle');
    setShowHint(false);
    setQuizAnswer(null);
  }, [filtered.length, typingRoute]);

  // Keyboard shortcuts for Flashcards (Space to flip, 1-4 to rate, Arrows to step)
  useEffect(() => {
    if (focusMode !== 'flashcards' || !activeWord || editingTip) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        nextCard();
      } else if (e.key === 'ArrowLeft') {
        prevCard();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        rateVocabCard(activeWord.id, Number(e.key) as 1 | 2 | 3 | 4);
        nextCard();
      } else if (e.key.toLowerCase() === 'a') {
        speakText(activeWord.word, state.accent, state.speechRate);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode, activeWord, editingTip, nextCard, prevCard, rateVocabCard, state.accent, state.speechRate]);

  // Target text for Deep Typing stages
  const typingTarget = useMemo(() => {
    if (!activeWord) return '';
    if (typingStage === 1) return activeWord.word;
    if (typingStage === 2) return activeWord.col || activeWord.word;
    return activeWord.ex || activeWord.col || activeWord.word;
  }, [activeWord, typingStage]);

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWord) return;
    if (norm(typingInput) === norm(typingTarget)) {
      setTypingStatus('ok');
      speakText(typingTarget, state.accent, state.speechRate);
      if (typingRoute === 'detailed' && typingStage < 3) {
        setTimeout(() => {
          setTypingStage((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3));
          setTypingInput('');
          setTypingStatus('idle');
          setShowHint(false);
        }, 550);
      } else {
        rateVocabCard(activeWord.id, 3);
        setTimeout(() => nextCard(), 700);
      }
    } else {
      setTypingStatus('err');
    }
  };

  // Quiz options generator
  const quizOptions = useMemo(() => {
    if (focusMode !== 'quiz' || !activeWord) return [];
    const distractors: VocabItem[] = [];
    const step = Math.max(1, Math.floor(vocab.length / 19));
    let ptr = (sessionIdx * 7 + 3) % vocab.length;
    while (distractors.length < 3 && distractors.length < vocab.length - 1) {
      const cand = vocab[ptr];
      if (cand && cand.id !== activeWord.id && !distractors.some((d) => d.id === cand.id)) {
        distractors.push(cand);
      }
      ptr = (ptr + step) % vocab.length;
    }
    const combined = [activeWord, ...distractors];
    // Deterministic shuffle based on sessionIdx
    return combined.sort((a, b) => ((a.id.charCodeAt(0) + sessionIdx) % 7) - ((b.id.charCodeAt(0) + sessionIdx) % 7));
  }, [focusMode, activeWord, vocab, sessionIdx]);

  const topicVault = grammarData.topicVault2026 as Array<{
    topic: string;
    trend: string;
    pro: string;
    con: string;
  }>;

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nwWord.trim() || !nwMeaning.trim()) return;
    addCustomWord({
      id: `custom_${Date.now()}`,
      word: nwWord.trim(),
      meaning: nwMeaning.trim(),
      ipa: nwIpa.trim(),
      topic: nwTopic,
      band: nwBand,
      type: 'Word',
      ex: nwEx.trim(),
      pos: 'n',
      reg: 'academic'
    });
    setNwWord('');
    setNwMeaning('');
    setNwIpa('');
    setNwEx('');
    setTab('wordbook');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          activeId={tab}
          onChange={(id) => setTab(id as 'wordbook' | 'topics2026' | 'add')}
          items={[
            { id: 'wordbook', label: 'Lexicon', count: filtered.length.toLocaleString() },
            { id: 'topics2026', label: '2026 Topic Vault', count: 10 },
            { id: 'add', label: 'Add Entry' }
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => openSession('typing')}>
            <Keyboard className="w-3.5 h-3.5" /> Deep Typing
          </Button>
          <Button variant="secondary" size="sm" onClick={() => openSession('flashcards')}>
            <Layers className="w-3.5 h-3.5" /> SM-2 Flashcards
          </Button>
          <Button variant="secondary" size="sm" onClick={() => openSession('quiz')}>
            <HelpCircle className="w-3.5 h-3.5" /> Active Recall Quiz
          </Button>
        </div>
      </div>

      {tab === 'wordbook' && (
        <>
          {/* Filter Bar */}
          <Surface className="p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by word, collocation, synonym..."
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
            />
            <select
              value={bandFilter}
              onChange={(e) => {
                setBandFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
            >
              <option value="all">All Bands</option>
              <option value="0-3.5">Band 0.0–3.5</option>
              <option value="3.5-4.5">Band 3.5–4.5</option>
              <option value="5">Band 5.0–5.5</option>
              <option value="6">Band 6.0–6.5</option>
              <option value="7">Band 7.0–7.5</option>
              <option value="8">Band 8.0–8.5</option>
            </select>
            <select
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value);
                setPage(1);
              }}
              className="max-w-[210px] px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
            >
              <option value="all">All Topics ({topics.length})</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 cursor-pointer text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={dueOnly}
                onChange={(e) => {
                  setDueOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[var(--accent)]"
              />
              Due
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 cursor-pointer text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={starredOnly}
                onChange={(e) => {
                  setStarredOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[var(--accent)]"
              />
              Starred
            </label>
          </Surface>

          {/* Editorial Lexicon Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pagedItems.map((item, idx) => {
              const globalIndex = (safePage - 1) * pageSize + idx;
              const isStar = state.starredIds.includes(item.id);
              const rec = state.srs[item.id];
              return (
                <Surface
                  key={item.id}
                  className="p-4 flex flex-col justify-between gap-2.5 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-serif text-[17px] font-medium text-[var(--text-ink)]">
                          {item.word}
                        </span>
                        <Badge tone="accent">{item.band}</Badge>
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)] mt-0.5">
                        {item.ipa} {item.pos ? `· ${item.pos}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakText(item.word, state.accent, state.speechRate)}
                        aria-label={`Listen to ${item.word}`}
                        className="p-1.5 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--accent-text)]"
                      >
                        <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStarred(item.id)}
                        aria-label={`Star ${item.word}`}
                        className={`p-1.5 rounded hover:bg-[var(--bg-subtle)] ${
                          isStar ? 'text-[var(--sem-warn)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" fill={isStar ? 'currentColor' : 'none'} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {!state.immersionMode && (
                    <div className="text-[13px] text-[var(--text-ink)]">{item.meaning}</div>
                  )}

                  {item.col && (
                    <div className="text-xs text-[var(--text-muted)]">
                      <span className="font-mono text-[10.5px] uppercase mr-1">Colloc:</span>
                      <span className="text-[var(--text-ink)]">{item.col}</span>
                    </div>
                  )}

                  {item.ex && (
                    <p className="font-serif text-[13px] italic text-[var(--text-muted)] leading-relaxed line-clamp-2">
                      “{item.ex}”
                    </p>
                  )}

                  <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-muted)] truncate max-w-[150px]">{item.topic}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {rec && rec.level >= 3 && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sem-ok)]" />
                      )}
                      <button
                        type="button"
                        onClick={() => openSession('typing', globalIndex)}
                        className="font-medium text-[var(--accent-text)] hover:underline"
                      >
                        Practice
                      </button>
                    </div>
                  </div>
                </Surface>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-muted)]">
            <span className="font-mono">
              Page {safePage} of {totalPages} ({filtered.length.toLocaleString()} entries)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </Button>
              <Button
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}

      {tab === 'topics2026' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topicVault.map((tv) => (
            <Surface key={tv.topic} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold">{tv.topic}</h3>
                  {!state.immersionMode && (
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{tv.trend}</p>
                  )}
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setTopicFilter(tv.topic);
                    setTab('wordbook');
                    setPage(1);
                  }}
                >
                  <BookOpen className="w-3.5 h-3.5" /> Study 12 Words
                </Button>
              </div>
              {!state.immersionMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-md bg-[var(--sem-ok-bg)] text-[var(--text-ink)]">
                    <div className="font-mono text-[10.5px] uppercase text-[var(--sem-ok)] mb-1">
                      Supporting Argument
                    </div>
                    {tv.pro}
                  </div>
                  <div className="p-3 rounded-md bg-[var(--sem-err-bg)] text-[var(--text-ink)]">
                    <div className="font-mono text-[10.5px] uppercase text-[var(--sem-err)] mb-1">
                      Counter-Argument
                    </div>
                    {tv.con}
                  </div>
                </div>
              )}
            </Surface>
          ))}
        </div>
      )}

      {tab === 'add' && (
        <Surface className="p-6 max-w-xl space-y-4">
          <div>
            <h2 className="text-sm font-semibold">Add Custom Vocabulary Entry</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Saved locally and immediately included in your SM-2 spaced-repetition schedule.
            </p>
          </div>
          <form onSubmit={handleAddWord} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-medium">Headword or Collocation *</span>
                <input
                  required
                  value={nwWord}
                  onChange={(e) => setNwWord(e.target.value)}
                  placeholder="e.g. mitigate risks"
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium">IPA Transcription</span>
                <input
                  value={nwIpa}
                  onChange={(e) => setNwIpa(e.target.value)}
                  placeholder="/ˈmɪt.ɪ.ɡeɪt/"
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-medium">Meaning / Gloss *</span>
              <input
                required
                value={nwMeaning}
                onChange={(e) => setNwMeaning(e.target.value)}
                placeholder="Definition or Vietnamese gloss"
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-medium">Topic</span>
                <input
                  value={nwTopic}
                  onChange={(e) => setNwTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium">Band</span>
                <select
                  value={nwBand}
                  onChange={(e) => setNwBand(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                >
                  {['5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5'].map((b) => (
                    <option key={b} value={b}>
                      Band {b}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-medium">Academic Example Sentence</span>
              <textarea
                rows={2}
                value={nwEx}
                onChange={(e) => setNwEx(e.target.value)}
                placeholder="Contextual sentence for IELTS Writing or Speaking..."
                className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </label>
            <Button type="submit" variant="primary">
              <Plus className="w-3.5 h-3.5" /> Save to Lexicon
            </Button>
          </form>
        </Surface>
      )}

      {/* FOCUS STAGE 1: SM-2 FLASHCARDS */}
      {focusMode === 'flashcards' && activeWord && (
        <FocusStage
          title="SM-2 Spaced Repetition"
          subtitle={`Card ${sessionIdx + 1} of ${filtered.length} · Space to flip · 1–4 to rate`}
          progressPct={((sessionIdx + 1) / Math.max(1, Math.min(20, filtered.length))) * 100}
          onExit={() => setFocusMode(null)}
        >
          <div className="space-y-5">
            <Surface className="p-8 min-h-[340px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone="accent">Band {activeWord.band}</Badge>
                  {activeWord.pos && <Badge>{activeWord.pos}</Badge>}
                  <Badge>{activeWord.topic}</Badge>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => speakText(activeWord.word, state.accent, state.speechRate)}
                  >
                    <Volume2 className="w-4 h-4" /> Pronounce
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleStarred(activeWord.id)}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={state.starredIds.includes(activeWord.id) ? 'currentColor' : 'none'}
                    />
                  </Button>
                </div>
              </div>

              <div
                onClick={() => setFlipped((f) => !f)}
                className="py-8 text-center cursor-pointer select-none space-y-3"
              >
                <div className="font-serif text-4xl sm:text-5xl font-medium tracking-tight">
                  {activeWord.word}
                </div>
                <div className="font-mono text-sm text-[var(--text-muted)]">{activeWord.ipa}</div>

                {flipped ? (
                  <div className="pt-5 mt-5 border-t border-[var(--border-hairline)] text-left space-y-3 max-w-lg mx-auto">
                    {!state.immersionMode && (
                      <div className="text-base font-semibold text-[var(--accent-text)]">
                        {activeWord.meaning}
                      </div>
                    )}
                    {activeWord.col && (
                      <div className="text-xs">
                        <span className="font-mono uppercase text-[var(--text-muted)] mr-1.5">
                          Collocation:
                        </span>
                        <span className="font-medium">{activeWord.col}</span>
                      </div>
                    )}
                    {activeWord.syn && (
                      <div className="text-xs">
                        <span className="font-mono uppercase text-[var(--text-muted)] mr-1.5">
                          Paraphrase:
                        </span>
                        <span>{activeWord.syn}</span>
                      </div>
                    )}
                    {activeWord.ex && (
                      <p className="font-serif text-[15px] italic leading-relaxed text-[var(--text-ink)] bg-[var(--bg-subtle)] p-3 rounded-md">
                        “{activeWord.ex}”
                      </p>
                    )}
                    <div className="text-xs text-[var(--text-muted)] flex items-center justify-between gap-2">
                      <span>{state.customTips[activeWord.id] || (!state.immersionMode ? activeWord.tip : '')}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTipDraft(state.customTips[activeWord.id] || '');
                          setEditingTip(true);
                        }}
                        className="text-[var(--accent-text)] hover:underline shrink-0"
                      >
                        Edit note
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-6 text-xs text-[var(--text-muted)]">
                    Click card or press <kbd className="font-mono px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">Space</kbd> to reveal definition and context
                  </div>
                )}
              </div>

              {editingTip && (
                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <input
                    value={tipDraft}
                    onChange={(e) => setTipDraft(e.target.value)}
                    placeholder="Personal memory cue..."
                    className="flex-1 px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      saveCustomTip(activeWord.id, tipDraft);
                      setEditingTip(false);
                    }}
                  >
                    Save
                  </Button>
                </div>
              )}
            </Surface>

            {/* SM-2 Rating Bar */}
            {(() => {
              const ints = previewIntervals(state.srs[activeWord.id]);
              return (
                <div className="grid grid-cols-4 gap-2">
                  {([
                    [1, 'Again', ints[1]],
                    [2, 'Hard', ints[2]],
                    [3, 'Good', ints[3]],
                    [4, 'Easy', ints[4]]
                  ] as const).map(([r, label, interval]) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        rateVocabCard(activeWord.id, r);
                        nextCard();
                      }}
                      className="py-2.5 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-center transition-colors"
                    >
                      <div className="text-xs font-semibold">
                        {r}. {label}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">{interval}</div>
                    </button>
                  ))}
                </div>
              );
            })()}

            <div className="flex items-center justify-between">
              <Button onClick={prevCard}>
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <Button variant="primary" onClick={() => setFlipped((f) => !f)}>
                {flipped ? 'Hide Answer' : 'Reveal Answer'}
              </Button>
              <Button onClick={nextCard}>
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </FocusStage>
      )}

      {/* FOCUS STAGE 2: DISTRACTION-FREE DEEP SENTENCE TYPING (AIO STYLE) */}
      {focusMode === 'typing' && activeWord && (
        <FocusStage
          title="Deep Contextual Typing"
          subtitle={`Entry ${sessionIdx + 1} of ${filtered.length} · ${activeWord.topic}`}
          progressPct={((sessionIdx + 1) / Math.max(1, Math.min(20, filtered.length))) * 100}
          onExit={() => setFocusMode(null)}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTypingRoute('detailed');
                    setTypingStage(1);
                    setTypingInput('');
                    setTypingStatus('idle');
                  }}
                  className={`px-2.5 py-1 rounded font-medium ${
                    typingRoute === 'detailed'
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  3-Step Route
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTypingRoute('fast');
                    setTypingStage(3);
                    setTypingInput('');
                    setTypingStatus('idle');
                  }}
                  className={`px-2.5 py-1 rounded font-medium ${
                    typingRoute === 'fast'
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Direct Sentence
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  onClick={() => speakText(typingTarget, state.accent, state.speechRate)}
                >
                  <Volume2 className="w-3.5 h-3.5" /> Listen
                </Button>
                <Button size="sm" onClick={() => speakText(typingTarget, state.accent, 0.72)}>
                  0.72x Slow
                </Button>
              </div>
            </div>

            {typingRoute === 'detailed' && (
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                {(['1. Headword', '2. Collocation', '3. Full Sentence'] as const).map((lbl, i) => (
                  <div
                    key={lbl}
                    className={`py-1.5 rounded-md border ${
                      typingStage === i + 1
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {lbl}
                  </div>
                ))}
              </div>
            )}

            <Surface className="p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone="accent">Band {activeWord.band}</Badge>
                  {activeWord.pos && <Badge>{activeWord.pos}</Badge>}
                  <span className="font-mono text-xs text-[var(--text-muted)]">{activeWord.ipa}</span>
                </div>
                {!state.immersionMode && (
                  <div className="text-base font-medium text-[var(--text-ink)] pt-1">
                    {activeWord.meaning}
                  </div>
                )}
              </div>

              {/* Word-by-word masked or revealed prompt */}
              <div className="p-4 rounded-md bg-[var(--bg-subtle)] font-serif text-xl leading-relaxed tracking-wide">
                {showHint
                  ? typingTarget
                  : typingTarget
                      .split(/\s+/)
                      .map((tok, i) => {
                        const typedToks = typingInput.trim().split(/\s+/).filter(Boolean);
                        const matched = typedToks[i] && norm(typedToks[i]) === norm(tok);
                        return (
                          <span
                            key={i}
                            className={`inline-block mr-2 ${
                              matched ? 'text-[var(--sem-ok)] font-medium' : 'text-[var(--text-ink)]'
                            }`}
                          >
                            {matched ? tok : `${tok[0]}${'•'.repeat(Math.max(1, tok.length - 1))}`}
                          </span>
                        );
                      })}
              </div>

              <form onSubmit={handleTypingSubmit} className="space-y-3">
                <input
                  autoFocus
                  value={typingInput}
                  onChange={(e) => {
                    setTypingInput(e.target.value);
                    if (typingStatus !== 'idle') setTypingStatus('idle');
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Type the exact English phrase and press Enter..."
                  className="w-full px-4 py-3 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-base font-mono"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => setShowHint((h) => !h)}>
                      {showHint ? 'Hide Prompt' : 'Reveal Prompt'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setTypingInput('');
                        setTypingStatus('idle');
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Clear
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={nextCard}>
                      Skip
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      Check (Enter)
                    </Button>
                  </div>
                </div>
              </form>

              {typingStatus === 'ok' && (
                <div className="p-3 rounded-md bg-[var(--sem-ok-bg)] text-[var(--sem-ok)] text-xs font-medium">
                  Accurate. Advancing to the next step.
                </div>
              )}
              {typingStatus === 'err' && (
                <div className="p-3 rounded-md bg-[var(--sem-err-bg)] text-[var(--sem-err)] text-xs">
                  Check spelling carefully. Target: <strong className="font-mono">{typingTarget}</strong>
                </div>
              )}
            </Surface>
          </div>
        </FocusStage>
      )}

      {/* FOCUS STAGE 3: ACTIVE RECALL QUIZ */}
      {focusMode === 'quiz' && activeWord && (
        <FocusStage
          title="Active Recall Quiz"
          subtitle={`Score: ${quizScore.hit}/${quizScore.total}`}
          progressPct={((sessionIdx + 1) / Math.max(1, Math.min(20, filtered.length))) * 100}
          onExit={() => setFocusMode(null)}
        >
          <Surface className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <Badge tone="accent">Band {activeWord.band}</Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => speakText(activeWord.word, state.accent, state.speechRate)}
              >
                <Volume2 className="w-4 h-4" /> Audio
              </Button>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-[var(--text-muted)]">Select the matching meaning:</div>
              <div className="font-serif text-3xl font-medium">{activeWord.word}</div>
              <div className="font-mono text-xs text-[var(--text-muted)]">{activeWord.ipa}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quizOptions.map((opt, idx) => {
                const isCorrect = opt.id === activeWord.id;
                const picked = quizAnswer === idx;
                let cls =
                  'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent)]';
                if (quizAnswer !== null) {
                  if (isCorrect) cls = 'border-[var(--sem-ok)] bg-[var(--sem-ok-bg)]';
                  else if (picked) cls = 'border-[var(--sem-err)] bg-[var(--sem-err-bg)]';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={quizAnswer !== null}
                    onClick={() => {
                      setQuizAnswer(idx);
                      setQuizScore((s) => ({
                        hit: s.hit + (isCorrect ? 1 : 0),
                        total: s.total + 1
                      }));
                      if (isCorrect) addXp(8);
                    }}
                    className={`p-3.5 rounded-md border text-left text-[13px] transition-colors ${cls}`}
                  >
                    <span className="font-mono text-xs text-[var(--text-muted)] mr-2">
                      {idx + 1}.
                    </span>
                    {state.immersionMode ? opt.syn || opt.col || opt.topic : opt.meaning}
                  </button>
                );
              })}
            </div>

            {quizAnswer !== null && (
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
                <div className="text-xs text-[var(--text-muted)] italic font-serif">
                  {activeWord.ex}
                </div>
                <Button variant="primary" size="sm" onClick={nextCard}>
                  Next Question <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </Surface>
        </FocusStage>
      )}
    </div>
  );
};
