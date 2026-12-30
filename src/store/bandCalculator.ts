/**
 * Official IELTS rounding: .25 rounds up to .5; .75 rounds up to next whole band.
 */
export function roundIeltsBand(rawAverage: number): number {
  const floor = Math.floor(rawAverage);
  const frac = rawAverage - floor;
  if (frac >= 0.75) return Math.min(9, floor + 1);
  if (frac >= 0.25) return Math.min(9, floor + 0.5);
  return Math.max(0, floor);
}

export function calculateOverall(scores: { L: number; R: number; W: number; S: number }): number {
  return roundIeltsBand((scores.L + scores.R + scores.W + scores.S) / 4);
}

export function bandToCefr(band: number): string {
  if (band >= 8.5) return 'CEFR C2';
  if (band >= 7.0) return 'CEFR C1';
  if (band >= 5.5) return 'CEFR B2';
  if (band >= 4.0) return 'CEFR B1';
  return 'CEFR A2';
}

const LISTENING_TABLE: Array<[number, number]> = [
  [39, 9.0], [37, 8.5], [35, 8.0], [32, 7.5], [30, 7.0],
  [26, 6.5], [23, 6.0], [18, 5.5], [16, 5.0], [13, 4.5],
  [10, 4.0], [6, 3.5], [0, 3.0]
];

const READING_ACADEMIC_TABLE: Array<[number, number]> = [
  [39, 9.0], [37, 8.5], [35, 8.0], [33, 7.5], [30, 7.0],
  [27, 6.5], [23, 6.0], [19, 5.5], [15, 5.0], [13, 4.5],
  [10, 4.0], [6, 3.5], [0, 3.0]
];

export function rawScoreToBand(raw: number, skill: 'listening' | 'reading'): {
  band: number;
  neededForNext: number;
  nextBand: number;
} {
  const clamped = Math.max(0, Math.min(40, Math.floor(raw)));
  const table = skill === 'reading' ? READING_ACADEMIC_TABLE : LISTENING_TABLE;
  for (let i = 0; i < table.length; i++) {
    if (clamped >= table[i][0]) {
      return {
        band: table[i][1],
        neededForNext: i > 0 ? table[i - 1][0] - clamped : 0,
        nextBand: i > 0 ? table[i - 1][1] : 9.0
      };
    }
  }
  return { band: 3.0, neededForNext: 6, nextBand: 3.5 };
}
