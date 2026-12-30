import React, { useState, useRef, useCallback } from 'react';
import { GripVertical } from 'lucide-react';

interface SplitPaneProps {
  left: React.ReactNode;
  right: React.ReactNode;
  initialSplit?: number; // percentage 35..65
  minHeightClass?: string;
}

export const SplitPane: React.FC<SplitPaneProps> = ({
  left,
  right,
  initialSplit = 52,
  minHeightClass = 'lg:h-[calc(100vh-11.5rem)]'
}) => {
  const [split, setSplit] = useState(initialSplit);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  const onPointerMove = useCallback((e: MouseEvent) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(32, Math.min(68, pct)));
  }, []);

  const stopDrag = useCallback(() => {
    dragging.current = false;
    window.removeEventListener('mousemove', onPointerMove);
    window.removeEventListener('mouseup', stopDrag);
  }, [onPointerMove]);

  const startDrag = () => {
    dragging.current = true;
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', stopDrag);
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col lg:flex-row gap-4 lg:gap-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden ${minHeightClass}`}
    >
      <div
        className="w-full lg:h-full lg:overflow-y-auto p-5 sm:p-6"
        style={{ flexBasis: `${split}%` }}
      >
        {left}
      </div>

      {/* Draggable Hairline Divider (Desktop) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize workspace panes"
        onMouseDown={startDrag}
        className="hidden lg:flex w-2.5 shrink-0 cursor-col-resize items-center justify-center border-x border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--accent-soft)] transition-colors"
      >
        <GripVertical className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
      </div>

      <div
        className="w-full lg:h-full lg:overflow-y-auto p-5 sm:p-6 border-t lg:border-t-0 border-[var(--border-hairline)]"
        style={{ flexBasis: `${100 - split}%` }}
      >
        {right}
      </div>
    </div>
  );
};
