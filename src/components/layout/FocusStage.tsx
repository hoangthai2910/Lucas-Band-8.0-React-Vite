import React, { useEffect, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, Clock } from 'lucide-react';
import { setAmbientSound, type AmbientMode } from '../../lib/speech';
import { Button } from '../ui/Primitives';

interface FocusStageProps {
  title: string;
  subtitle?: string;
  progressPct?: number;
  wide?: boolean;
  onExit: () => void;
  children: React.ReactNode;
}

export const FocusStage: React.FC<FocusStageProps> = ({
  title,
  subtitle,
  progressPct = 0,
  wide = false,
  onExit,
  children
}) => {
  const [seconds, setSeconds] = useState(0);
  const [ambient, setAmbient] = useState<AmbientMode>('off');

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') {
          (document.activeElement as HTMLElement).blur();
        } else {
          onExit();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
      setAmbientSound('off');
    };
  }, [onExit]);

  const cycleAmbient = () => {
    const next: AmbientMode = ambient === 'off' ? 'rain' : ambient === 'rain' ? 'brown' : 'off';
    setAmbient(next);
    setAmbientSound(next);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)] text-[var(--text-ink)]"
    >
      <header className="relative flex items-center justify-between gap-3 h-12 px-4 sm:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Exit Session</span>
        </Button>

        <div className="min-w-0 text-center">
          <div className="text-[13px] font-semibold truncate">{title}</div>
          {subtitle && (
            <div className="hidden sm:block text-[11px] text-[var(--text-muted)] truncate">
              {subtitle}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" onClick={cycleAmbient} title="Offline focus soundscape">
            {ambient === 'off' ? (
              <VolumeX className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[var(--accent-text)]" strokeWidth={1.75} />
            )}
            <span className="hidden sm:inline text-xs">
              {ambient === 'off' ? 'Quiet' : ambient === 'rain' ? 'Soft Rain' : 'Brown Noise'}
            </span>
          </Button>
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-subtle)] font-mono text-xs tabular-nums text-[var(--text-muted)]">
            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
            {mm}:{ss}
          </div>
        </div>

        <div className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--border-hairline)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className={`mx-auto w-full ${wide ? 'max-w-6xl' : 'max-w-2xl'}`}>{children}</div>
      </div>
    </div>
  );
};
