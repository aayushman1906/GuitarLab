import { CHORDS, type ChordDefinition } from '../data/chords';

export interface DetectionFrame {
  chroma: number[]; // 12-bin normalized energy (C..B)
  rms: number;
  micLevel: number; // 0..1 visual meter scaled for typical acoustic guitar mics
  aboveGate: boolean;
  detectedChord: string | null;
  confidence: number; // cosine similarity of best match (0..1)
  targetSimilarity: number; // cosine similarity against target chord (0..1)
  isTargetMatch: boolean;
  holdProgress: number; // 0..1 progress toward steady hold confirmation
  confirmedEvent: {
    type: 'match' | 'mismatch';
    chord: string;
    confidence: number;
    timestamp: number;
  } | null;
}

export interface DetectorOptions {
  targetChord: string | null;
  candidatePool?: string[]; // chord names to detect from (defaults to all 45)
  sensitivity: number; // 0.1 (strict) .. 1.0 (sensitive)
  holdDurationMs?: number; // default ~380ms
  onFrame: (frame: DetectionFrame) => void;
  onError?: (message: string) => void;
}

// Precompute Hanning window for a given FFT size
function createHanningWindow(size: number): Float32Array {
  const win = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
  }
  return win;
}

// In-place radix-2 Cooley-Tukey FFT
function fft(real: Float32Array, imag: Float32Array): void {
  const n = real.length;
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      const tr = real[i];
      real[i] = real[j];
      real[j] = tr;
      const ti = imag[i];
      imag[i] = imag[j];
      imag[j] = ti;
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const angleStep = (-2 * Math.PI) / size;
    const wRealStep = Math.cos(angleStep);
    const wImagStep = Math.sin(angleStep);

    for (let start = 0; start < n; start += size) {
      let wr = 1;
      let wi = 0;
      for (let k = 0; k < half; k++) {
        const even = start + k;
        const odd = even + half;
        const tr = wr * real[odd] - wi * imag[odd];
        const ti = wr * imag[odd] + wi * real[odd];
        real[odd] = real[even] - tr;
        imag[odd] = imag[even] - ti;
        real[even] += tr;
        imag[even] += ti;
        const nextWr = wr * wRealStep - wi * wImagStep;
        wi = wr * wImagStep + wi * wRealStep;
        wr = nextWr;
      }
    }
  }
}

function buildTemplate(chord: ChordDefinition): Float32Array {
  const vec = new Float32Array(12);
  // Count occurrences of each pitch class across sounded strings
  chord.midiNotes.forEach((midi, idx) => {
    const pc = midi % 12;
    // Slight emphasis on bass/root note and high clarity tones
    let w = 1.0;
    if (idx === 0) w += 0.55;
    if (pc === chord.rootPitchClass) w += 0.45;
    vec[pc] += w;
  });

  // L2 normalize template
  let normSq = 0;
  for (let i = 0; i < 12; i++) normSq += vec[i] * vec[i];
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < 12; i++) vec[i] /= norm;
  return vec;
}

const TEMPLATES: Record<string, Float32Array> = Object.fromEntries(
  CHORDS.map((c) => [c.name, buildTemplate(c)])
);

function cosineSimilarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < 12; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 1e-8 ? dot / denom : 0;
}

// Extract a 12-bin chromagram from the FFT magnitude spectrum
function computeChroma(
  magnitudes: Float32Array,
  sampleRate: number,
  fftSize: number
): Float32Array {
  const chroma = new Float32Array(12);
  const binFreq = sampleRate / fftSize;
  const minFreq = 72; // just below low E2 (82.41 Hz)
  const maxFreq = 1650; // covers guitar fundamentals & key lower harmonics
  const minBin = Math.max(1, Math.floor(minFreq / binFreq));
  const maxBin = Math.min(magnitudes.length - 1, Math.ceil(maxFreq / binFreq));

  for (let bin = minBin; bin <= maxBin; bin++) {
    const mag = magnitudes[bin];
    if (mag < 1e-5) continue;

    const freq = bin * binFreq;
    const midi = 69 + 12 * Math.log2(freq / 440);
    const roundedMidi = Math.round(midi);
    const dist = Math.abs(midi - roundedMidi);

    // Focus energy within ±0.45 semitones so slightly detuned acoustic strings still register cleanly
    if (dist > 0.45) continue;

    const pc = ((roundedMidi % 12) + 12) % 12;
    const tuningWeight = Math.exp(-(dist * dist) / (2 * 0.22 * 0.22));
    // Lower frequencies carry stronger guitar fundamentals
    const registerWeight = freq < 380 ? 1.35 : freq < 880 ? 1.05 : 0.6;
    chroma[pc] += mag * mag * tuningWeight * registerWeight;
  }

  // Peak-normalize BEFORE log compression so quiet laptop/phone mics and loud mics behave identically
  let maxVal = 0;
  for (let i = 0; i < 12; i++) {
    if (chroma[i] > maxVal) maxVal = chroma[i];
  }
  if (maxVal > 1e-10) {
    for (let i = 0; i < 12; i++) {
      chroma[i] = Math.log1p((chroma[i] / maxVal) * 20);
    }
  } else {
    chroma.fill(0);
  }

  // Normalize to unit L2 vector
  let normSq = 0;
  for (let i = 0; i < 12; i++) normSq += chroma[i] * chroma[i];
  const norm = Math.sqrt(normSq);
  if (norm > 1e-6) {
    for (let i = 0; i < 12; i++) chroma[i] /= norm;
  }

  return chroma;
}

export class ChordDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private rafId: number | null = null;
  private running = false;

  private readonly fftSize = 8192;
  private readonly hanning = createHanningWindow(8192);
  private timeBuf = new Float32Array(8192);
  private real = new Float32Array(8192);
  private imag = new Float32Array(8192);
  private magnitudes = new Float32Array(4096);

  // Rolling smoothing buffer for multi-frame chromagram averaging
  private chromaHistory: Float32Array[] = [];
  private readonly historySize = 4;
  private smoothedChroma = new Float32Array(12);

  // Hold / stability tracker (separate cooldowns so mismatches never block valid matches)
  private holdChord: string | null = null;
  private holdType: 'match' | 'mismatch' | null = null;
  private holdStartTs = 0;
  private lastMatchTs = 0;
  private lastMismatchTs = 0;
  private pausedUntilTs = 0;
  private readonly mismatchCooldownMs = 1350;
  private readonly matchCooldownMs = 550;

  private options: DetectorOptions;

  constructor(options: DetectorOptions) {
    this.options = options;
  }

  public pauseDetection(durationMs: number): void {
    this.pausedUntilTs = Math.max(this.pausedUntilTs, performance.now() + durationMs);
    this.resetHold();
    this.chromaHistory = [];
    this.smoothedChroma.fill(0);
  }

  public updateOptions(partial: Partial<DetectorOptions>): void {
    const targetChanged =
      partial.targetChord !== undefined && partial.targetChord !== this.options.targetChord;
    this.options = { ...this.options, ...partial };
    if (targetChanged) {
      // Clear stale chromagram from the previous chord so the next chord triggers cleanly on first strum
      this.resetHold();
      this.chromaHistory = [];
      this.smoothedChroma.fill(0);
      this.lastMatchTs = 0;
      this.pausedUntilTs = Math.max(this.pausedUntilTs, performance.now() + 450);
    }
  }

  public resetHold(): void {
    this.holdChord = null;
    this.holdType = null;
    this.holdStartTs = 0;
  }

  public async start(): Promise<boolean> {
    if (this.running) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.options.onError?.(
        'Your browser does not support microphone capture. Try Chrome, Edge, Firefox, or Safari on HTTPS/localhost.'
      );
      return false;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.fftSize;
      this.analyser.smoothingTimeConstant = 0;

      this.source = this.audioCtx.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);

      this.chromaHistory = [];
      this.smoothedChroma.fill(0);
      this.resetHold();
      this.running = true;
      this.loop();
      return true;
    } catch (err) {
      const e = err as DOMException;
      if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
        this.options.onError?.(
          'Microphone permission was denied. Allow mic access in your browser address bar, or use the Simulate Play toggle below.'
        );
      } else if (e?.name === 'NotFoundError') {
        this.options.onError?.(
          'No microphone was detected on this device. Connect a mic or use the Simulate Play toggle to test.'
        );
      } else {
        this.options.onError?.('Unable to start microphone listening. Please check your audio settings.');
      }
      this.stop();
      return false;
    }
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.source = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore
      }
      this.analyser = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.resetHold();
  }

  public isRunning(): boolean {
    return this.running;
  }

  private loop = (): void => {
    if (!this.running || !this.analyser || !this.audioCtx) return;

    this.analyser.getFloatTimeDomainData(this.timeBuf);

    // 1. Compute RMS energy for noise gate
    let sumSq = 0;
    for (let i = 0; i < this.timeBuf.length; i++) {
      const s = this.timeBuf[i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / this.timeBuf.length);

    // Sensitivity maps smoothly: tuned for real laptop & phone mics playing acoustic guitar
    const sens = Math.min(1, Math.max(0.05, this.options.sensitivity));
    const noiseGate = 0.018 - sens * 0.014; // ~0.004 (very sensitive) to ~0.017 (strict); default 0.55 => ~0.010
    const matchThreshold = 0.78 - sens * 0.24; // ~0.54 (sensitive) to ~0.77 (strict); default 0.55 => ~0.65
    const holdDurationMs = this.options.holdDurationMs ?? 240;
    const now = performance.now();
    const isPaused = now < this.pausedUntilTs;
    const micLevel = Math.min(1, rms / 0.06);
    const aboveGate = !isPaused && rms >= noiseGate;

    let detectedChord: string | null = null;
    let bestScore = 0;
    let targetSimilarity = 0;
    let isTargetMatch = false;
    let holdProgress = 0;
    let confirmedEvent: DetectionFrame['confirmedEvent'] = null;

    if (aboveGate) {
      // 2. Apply Hanning window & run FFT
      for (let i = 0; i < this.fftSize; i++) {
        this.real[i] = this.timeBuf[i] * this.hanning[i];
        this.imag[i] = 0;
      }
      fft(this.real, this.imag);

      for (let i = 0; i < this.magnitudes.length; i++) {
        const re = this.real[i];
        const im = this.imag[i];
        this.magnitudes[i] = Math.sqrt(re * re + im * im) / (this.fftSize * 0.5);
      }

      // 3. Extract & smooth 12-bin chromagram
      const frameChroma = computeChroma(this.magnitudes, this.audioCtx.sampleRate, this.fftSize);
      this.chromaHistory.push(frameChroma);
      if (this.chromaHistory.length > this.historySize) {
        this.chromaHistory.shift();
      }

      this.smoothedChroma.fill(0);
      for (const h of this.chromaHistory) {
        for (let i = 0; i < 12; i++) {
          this.smoothedChroma[i] += h[i];
        }
      }
      let normSq = 0;
      for (let i = 0; i < 12; i++) {
        this.smoothedChroma[i] /= this.chromaHistory.length;
        normSq += this.smoothedChroma[i] * this.smoothedChroma[i];
      }
      const norm = Math.sqrt(normSq);
      if (norm > 1e-6) {
        for (let i = 0; i < 12; i++) this.smoothedChroma[i] /= norm;
      }

      // 4. Cosine similarity against chord templates
      const pool = this.options.candidatePool?.length
        ? this.options.candidatePool
        : CHORDS.map((c) => c.name);

      for (const name of pool) {
        const tpl = TEMPLATES[name];
        if (!tpl) continue;
        const sim = cosineSimilarity(this.smoothedChroma, tpl);
        if (sim > bestScore) {
          bestScore = sim;
          detectedChord = name;
        }
      }

      // Always compute direct target similarity (so user can match even with minor overtones)
      if (this.options.targetChord && TEMPLATES[this.options.targetChord]) {
        targetSimilarity = cosineSimilarity(
          this.smoothedChroma,
          TEMPLATES[this.options.targetChord]
        );
        // Allow a chord to count as matched if target similarity exceeds threshold
        // AND it's either the top match or close (within 0.085) so ringing harmonics don't reject good strums
        isTargetMatch =
          targetSimilarity >= matchThreshold &&
          (detectedChord === this.options.targetChord || bestScore - targetSimilarity <= 0.085);

        const nextType: 'match' | 'mismatch' | null = isTargetMatch
          ? 'match'
          : detectedChord && bestScore >= matchThreshold + 0.03
          ? 'mismatch'
          : null;

        const nextChord = isTargetMatch ? this.options.targetChord : detectedChord;

        if (nextType && nextChord) {
          // Track cooldowns independently so a false mismatch NEVER blocks a valid chord!
          const inCooldown =
            nextType === 'match'
              ? now - this.lastMatchTs < this.matchCooldownMs
              : now - this.lastMismatchTs < this.mismatchCooldownMs;

          if (!inCooldown) {
            if (this.holdType === nextType && this.holdChord === nextChord) {
              const elapsed = now - this.holdStartTs;
              const requiredMs =
                nextType === 'match' ? holdDurationMs : Math.max(680, holdDurationMs + 420);
              holdProgress = Math.min(1, elapsed / requiredMs);
              if (elapsed >= requiredMs) {
                confirmedEvent = {
                  type: nextType,
                  chord: nextChord,
                  confidence: nextType === 'match' ? targetSimilarity : bestScore,
                  timestamp: now,
                };
                if (nextType === 'match') {
                  this.lastMatchTs = now;
                } else {
                  this.lastMismatchTs = now;
                }
                this.resetHold();
              }
            } else {
              this.holdType = nextType;
              this.holdChord = nextChord;
              this.holdStartTs = now;
              holdProgress = 0;
            }
          }
        } else {
          this.resetHold();
        }
      }
    } else {
      // Gently decay displayed chroma while below noise gate
      for (let i = 0; i < 12; i++) {
        this.smoothedChroma[i] *= 0.85;
      }
      this.chromaHistory = [];
      this.resetHold();
    }

    this.options.onFrame({
      chroma: Array.from(this.smoothedChroma),
      rms,
      micLevel,
      aboveGate,
      detectedChord: aboveGate && bestScore >= matchThreshold - 0.08 ? detectedChord : null,
      confidence: bestScore,
      targetSimilarity,
      isTargetMatch,
      holdProgress,
      confirmedEvent,
    });

    this.rafId = requestAnimationFrame(this.loop);
  };
}
