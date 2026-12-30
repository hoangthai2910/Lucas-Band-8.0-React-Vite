import type { SrsRecord } from '../types';

const DAY_MS = 86_400_000;

export function createInitialSrs(): SrsRecord {
  return { level: 0, ease: 2.5, interval: 0, due: 0, reps: 0 };
}

/**
 * SM-2 Spaced Repetition rating:
 * 1 = Again (10 min), 2 = Hard (1d), 3 = Good (3d -> interval*ease), 4 = Easy (7d -> interval*ease*1.3)
 */
export function reviewSrs(prev: SrsRecord | undefined, rating: 1 | 2 | 3 | 4): SrsRecord {
  const rec = prev ? { ...prev } : createInitialSrs();
  const now = Date.now();

  if (rating === 1) {
    return {
      level: 0,
      ease: Math.max(1.3, rec.ease - 0.2),
      interval: 0,
      due: now + 10 * 60 * 1000,
      reps: rec.reps + 1
    };
  }

  let nextInterval = 1;
  let nextEase = rec.ease;

  if (rating === 2) {
    nextEase = Math.max(1.3, rec.ease - 0.15);
    nextInterval = rec.interval <= 1 ? 1 : Math.max(1, Math.round(rec.interval * 1.2));
  } else if (rating === 3) {
    nextInterval = rec.interval === 0 ? 3 : Math.max(2, Math.round(rec.interval * rec.ease));
  } else {
    nextEase = Math.min(3.0, rec.ease + 0.15);
    nextInterval = rec.interval === 0 ? 7 : Math.max(4, Math.round(rec.interval * rec.ease * 1.3));
  }

  return {
    level: Math.min(5, rec.level + 1),
    ease: Number(nextEase.toFixed(2)),
    interval: nextInterval,
    due: now + nextInterval * DAY_MS,
    reps: rec.reps + 1
  };
}

export function previewIntervals(prev: SrsRecord | undefined): Record<1 | 2 | 3 | 4, string> {
  return {
    1: '10m',
    2: `${reviewSrs(prev, 2).interval}d`,
    3: `${reviewSrs(prev, 3).interval}d`,
    4: `${reviewSrs(prev, 4).interval}d`
  };
}
