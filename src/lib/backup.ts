import type { StudyState } from '../types';

export function exportStateToJson(state: StudyState): void {
  const payload = JSON.stringify(
    { app: 'Lucas Band 8.0', exportedAt: new Date().toISOString(), state },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lucas-band-8-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedState(rawJson: string): Partial<StudyState> | null {
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed && typeof parsed === 'object') {
      if (parsed.state && typeof parsed.state === 'object') return parsed.state as Partial<StudyState>;
      if ('srs' in parsed || 'skillBands' in parsed) return parsed as Partial<StudyState>;
    }
    return null;
  } catch {
    return null;
  }
}
