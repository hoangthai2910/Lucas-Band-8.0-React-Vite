export function speakText(
  text: string,
  lang: 'en-GB' | 'en-AU' | 'en-US' = 'en-GB',
  rate = 0.92,
  onEnd?: () => void
): void {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text.trim());
  utter.lang = lang;
  utter.rate = Math.max(0.5, Math.min(1.5, rate));
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
  if (exact) utter.voice = exact;
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

// Offline Web Audio Focus Soundscape (Rain / Brown Noise)
let audioCtx: AudioContext | null = null;
let noiseNode: AudioBufferSourceNode | null = null;
let gainNode: GainNode | null = null;

export type AmbientMode = 'off' | 'rain' | 'brown';

export function setAmbientSound(mode: AmbientMode): void {
  try {
    if (noiseNode) {
      noiseNode.stop();
      noiseNode.disconnect();
      noiseNode = null;
    }
    if (gainNode) {
      gainNode.disconnect();
      gainNode = null;
    }
  } catch {
    // ignore cleanup errors
  }
  if (mode === 'off' || typeof window === 'undefined') return;

  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const bufSize = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      if (mode === 'brown') {
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] *= 2.4;
      } else {
        data[i] = (last * 0.72 + white * 0.28) * 0.55;
        last = data[i];
      }
    }

    noiseNode = audioCtx.createBufferSource();
    noiseNode.buffer = buffer;
    noiseNode.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'brown' ? 320 : 1200;

    gainNode = audioCtx.createGain();
    gainNode.gain.value = mode === 'brown' ? 0.12 : 0.07;

    noiseNode.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    noiseNode.start();
  } catch {
    // Web Audio unavailable
  }
}
