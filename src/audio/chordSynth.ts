import { CHORD_MAP } from '../data/chords';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Karplus-Strong plucked acoustic guitar string buffer
function createPluckedBuffer(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  decay: number
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  const period = Math.max(2, Math.round(sampleRate / freq));
  const ring = new Float32Array(period);

  // Softened pick excitation (warm acoustic burst)
  let prev = 0;
  for (let i = 0; i < period; i++) {
    const white = Math.random() * 2 - 1;
    // Slight low-pass smoothing mimics flesh/nylon pick attack
    const val = white * 0.55 + prev * 0.45;
    ring[i] = val;
    prev = val;
  }

  let idx = 0;
  for (let i = 0; i < totalSamples; i++) {
    const nextIdx = (idx + 1) % period;
    const avg = 0.5 * (ring[idx] + ring[nextIdx]) * decay;
    data[i] = ring[idx];
    ring[idx] = avg;
    idx = nextIdx;
  }

  // Gentle fade-out on tail to avoid clicks
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.08), totalSamples);
  for (let i = 0; i < fadeSamples; i++) {
    data[totalSamples - 1 - i] *= i / fadeSamples;
  }

  return buffer;
}

export function playSingleString(stringIndex: number, fret = 0): void {
  const baseMidi = [40, 45, 50, 55, 59, 64][Math.max(0, Math.min(5, stringIndex))];
  const midi = baseMidi + fret;
  const freq = midiToFreq(midi);
  const ctx = getAudioContext();
  const now = ctx.currentTime + 0.005;

  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(3200, now);
  bodyFilter.Q.setValueAtTime(0.6, now);

  const bodyWarmth = ctx.createBiquadFilter();
  bodyWarmth.type = 'peaking';
  bodyWarmth.frequency.setValueAtTime(220, now);
  bodyWarmth.gain.setValueAtTime(3.0, now);
  bodyWarmth.Q.setValueAtTime(0.9, now);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.28, now);

  bodyWarmth.connect(bodyFilter);
  bodyFilter.connect(master);
  master.connect(ctx.destination);

  const decay = stringIndex === 0 ? 0.9968 : stringIndex < 3 ? 0.9955 : 0.9938;
  const duration = 2.0;
  const buffer = createPluckedBuffer(ctx, freq, duration, decay);

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const noteGain = ctx.createGain();
  noteGain.gain.setValueAtTime(stringIndex === 0 ? 1.05 : 0.88, now);

  src.connect(noteGain);
  noteGain.connect(bodyWarmth);
  src.start(now);
  src.stop(now + duration);
}

export function playChordPreview(chordName: string): void {
  const chord = CHORD_MAP[chordName];
  if (!chord) return;

  const ctx = getAudioContext();
  const now = ctx.currentTime + 0.02;

  // Warm wooden body filter bus
  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(2800, now);
  bodyFilter.Q.setValueAtTime(0.65, now);

  const bodyWarmth = ctx.createBiquadFilter();
  bodyWarmth.type = 'peaking';
  bodyWarmth.frequency.setValueAtTime(210, now);
  bodyWarmth.gain.setValueAtTime(3.2, now);
  bodyWarmth.Q.setValueAtTime(0.9, now);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.32, now);

  bodyWarmth.connect(bodyFilter);
  bodyFilter.connect(master);
  master.connect(ctx.destination);

  const noteCount = chord.midiNotes.length;
  chord.midiNotes.forEach((midi, i) => {
    const freq = midiToFreq(midi);
    // Bass strings ring slightly longer than trebles
    const decay = i === 0 ? 0.9965 : i < 3 ? 0.995 : 0.993;
    const duration = 2.4;
    const buffer = createPluckedBuffer(ctx, freq, duration, decay);

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const noteGain = ctx.createGain();
    const vol = Math.min(1, 0.9 / Math.sqrt(noteCount)) * (i === 0 ? 1.1 : 0.92);
    const startTime = now + i * 0.032; // natural acoustic downstrum stagger
    noteGain.gain.setValueAtTime(vol, startTime);

    src.connect(noteGain);
    noteGain.connect(bodyWarmth);
    src.start(startTime);
    src.stop(startTime + duration);
  });
}

export function playMetronomeClick(accent: boolean): void {
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(accent ? 1050 : 740, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 420 : 320, now + 0.045);

  gain.gain.setValueAtTime(accent ? 0.2 : 0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playSuccessChime(): void {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  // Crisp high bell above guitar detector cutoff (1400 Hz) so speaker playback never triggers false mic matches
  const notes = [1567.98, 1975.53, 2349.32]; // G6 B6 D7

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + i * 0.055;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.075, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  });
}

export function speakFeedback(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.pitch = 1.0;
    utter.volume = 0.85;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis errors
  }
}
