import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { playSingleString } from '../audio/chordSynth';
import { CHORD_MAP } from '../data/chords';

interface StringState {
  amp: number;
  phase: number;
  omega: number;
  damping: number;
  glow: number;
  lastPluckTs: number;
  fret: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

const STRING_META = [
  { label: 'E2', baseFreq: 82.41, width: 2.8 },
  { label: 'A2', baseFreq: 110.0, width: 2.4 },
  { label: 'D3', baseFreq: 146.83, width: 2.0 },
  { label: 'G3', baseFreq: 196.0, width: 1.65 },
  { label: 'B3', baseFreq: 246.94, width: 1.35 },
  { label: 'e4', baseFreq: 329.63, width: 1.1 },
] as const;

const DEMO_CHORDS = ['Cmaj7', 'G', 'Am7', 'F', 'Em9'];

// Canvas logical coordinates matching the sculpted guitar SVG (360 x 420)
const CW = 360;
const CH = 420;
const STRING_TOP_Y = 58;
const STRING_BOT_Y = 342;
const STRING_XS = [152.5, 163.5, 174.5, 185.5, 196.5, 207.5];
const SOUNDHOLE_X = 180;
const SOUNDHOLE_Y = 258;

export function InteractiveGuitarStage() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [soundOn, setSoundOn] = useState(true);
  const [activeLabel, setActiveLabel] = useState<string>('Sweep across the strings');
  const [activeFreq, setActiveFreq] = useState<string>('6-String Physics');
  const [activeChord, setActiveChord] = useState<string | null>(null);

  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;

  const stringsRef = useRef<StringState[]>(
    STRING_META.map((_, i) => ({
      amp: 0,
      phase: 0,
      omega: 0.42 + i * 0.085,
      damping: 0.962 + (5 - i) * 0.0025,
      glow: 0,
      lastPluckTs: 0,
      fret: 0,
    }))
  );
  const particlesRef = useRef<Particle[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const pickPosRef = useRef<{ x: number; y: number; alpha: number }>({ x: 140, y: 258, alpha: 0 });
  const strumTimersRef = useRef<number[]>([]);

  const emitPluck = useCallback(
    (sIdx: number, pluckY: number, strength = 1, fret = 0, playAudio = true, labelOverride?: string) => {
      const s = stringsRef.current[sIdx];
      if (!s) return;

      const now = performance.now();
      if (now - s.lastPluckTs < 55 && !labelOverride) return;
      s.lastPluckTs = now;

      const amp = Math.min(11, 5.8 + strength * 5.2);
      s.amp = Math.max(s.amp * 0.4, amp);
      s.phase = 0;
      s.glow = 1;
      s.fret = fret;

      const sx = STRING_XS[sIdx];
      const clampedY = Math.max(STRING_TOP_Y + 30, Math.min(STRING_BOT_Y - 20, pluckY));
      const color = sIdx % 2 === 0 ? '#f3c078' : '#64c4a4';

      // Spawn harmonic sparks along the pluck point
      for (let i = 0; i < 9; i++) {
        const angle = (Math.random() - 0.5) * Math.PI * 1.6;
        const speed = 1.0 + Math.random() * 2.8;
        particlesRef.current.push({
          x: sx,
          y: clampedY,
          vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1),
          vy: Math.sin(angle) * speed - 0.6,
          life: 0,
          maxLife: 28 + Math.random() * 22,
          size: 1.4 + Math.random() * 2.4,
          color: i % 3 === 0 ? '#f5f1e8' : color,
        });
      }

      // Spawn expanding acoustic ripple from soundhole & pluck point
      ripplesRef.current.push({
        x: sx,
        y: clampedY,
        r: 4,
        maxR: 62 + sIdx * 6,
        alpha: 0.72,
        color,
      });

      const freq = STRING_META[sIdx].baseFreq * Math.pow(2, fret / 12);
      if (labelOverride) {
        setActiveLabel(labelOverride);
      } else {
        setActiveLabel(`String ${STRING_META[sIdx].label}`);
      }
      setActiveFreq(`${freq.toFixed(1)} Hz`);

      if (playAudio && soundOnRef.current) {
        playSingleString(sIdx, fret);
      }
    },
    []
  );

  // Clean up queued strum timers on unmount
  useEffect(() => {
    return () => {
      strumTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerChordStrum = useCallback(
    (chordName: string, playAudio = true) => {
      const def = CHORD_MAP[chordName];
      if (!def) return;
      strumTimersRef.current.forEach((id) => window.clearTimeout(id));
      strumTimersRef.current = [];
      setActiveChord(chordName);
      setActiveLabel(`Strumming ${chordName}`);
      setActiveFreq(def.frets);

      def.fretNumbers.forEach((fret, idx) => {
        if (fret === null) return;
        const id = window.setTimeout(() => {
          pickPosRef.current = { x: STRING_XS[idx], y: SOUNDHOLE_Y + 4, alpha: 1 };
          emitPluck(idx, SOUNDHOLE_Y + 4, 0.95, fret, playAudio, `${chordName} · ${STRING_META[idx].label}`);
        }, idx * 44);
        strumTimersRef.current.push(id);
      });

      const fadeId = window.setTimeout(() => {
        pickPosRef.current.alpha = 0;
      }, 420);
      strumTimersRef.current.push(fadeId);
    },
    [emitPluck]
  );

  // Main 60fps Canvas physics loop (damped harmonic strings, particles, ripples, live waveform)
  useEffect(() => {
    const canvas = canvasRef.current;
    const waveCanvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const wCtx = waveCanvas?.getContext('2d') ?? null;
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CW * dpr;
    canvas.height = CH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const WW = 220;
    const WH = 32;
    if (waveCanvas && wCtx) {
      waveCanvas.width = WW * dpr;
      waveCanvas.height = WH * dpr;
      wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Subtle visual-only opening shimmer (zero audio on load)
    const introTimer = window.setTimeout(() => {
      STRING_XS.forEach((_, idx) => {
        const tid = window.setTimeout(() => {
          const s = stringsRef.current[idx];
          s.amp = 5.5;
          s.glow = 0.85;
          ripplesRef.current.push({
            x: STRING_XS[idx],
            y: SOUNDHOLE_Y,
            r: 5,
            maxR: 48,
            alpha: 0.45,
            color: idx % 2 === 0 ? '#f3c078' : '#64c4a4',
          });
        }, idx * 60);
        strumTimersRef.current.push(tid);
      });
    }, 380);

    let rafId = 0;
    let frame = 0;

    const loop = () => {
      frame += 1;
      ctx.clearRect(0, 0, CW, CH);

      // 1. Acoustic ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.r += 1.65;
        r.alpha *= 0.945;
        if (r.r >= r.maxR || r.alpha < 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Vibrating damped harmonic strings
      let totalEnergy = 0;
      const len = STRING_BOT_Y - STRING_TOP_Y;

      stringsRef.current.forEach((s, idx) => {
        const sx = STRING_XS[idx];
        s.phase += s.omega;
        s.amp *= s.damping;
        s.glow *= 0.955;
        if (s.amp < 0.04) s.amp = 0;
        totalEnergy += s.amp;

        const disp = Math.sin(s.phase) * s.amp;
        const baseW = STRING_META[idx].width;

        // Soft glowing energy halo when vibrating
        if (s.glow > 0.04) {
          ctx.save();
          ctx.beginPath();
          for (let t = 0; t <= 1; t += 0.05) {
            const y = STRING_TOP_Y + t * len;
            const env = Math.sin(Math.PI * t);
            const harmonic = Math.sin(Math.PI * 2 * t) * 0.22;
            const x = sx + disp * (env + harmonic);
            if (t === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = idx % 2 === 0 ? '#f3c078' : '#64c4a4';
          ctx.globalAlpha = s.glow * 0.65;
          ctx.lineWidth = baseW + 5.5;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }

        // Actual physical string stroke
        ctx.save();
        ctx.beginPath();
        for (let t = 0; t <= 1; t += 0.05) {
          const y = STRING_TOP_Y + t * len;
          const env = Math.sin(Math.PI * t);
          const x = sx + disp * env;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = s.glow > 0.15 ? '#f5f1e8' : '#ddd1be';
        ctx.lineWidth = baseW;
        ctx.globalAlpha = 0.85 + Math.min(0.15, s.glow * 0.15);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      });

      // 3. Micro-spark particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.03;
        p.vx *= 0.97;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Sweeping glowing pick indicator during auto-strum
      if (pickPosRef.current.alpha > 0.04) {
        const { x, y, alpha } = pickPosRef.current;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#64c4a4';
        ctx.shadowColor = '#64c4a4';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x + 9, y + 4);
        ctx.lineTo(x, y + 13);
        ctx.lineTo(x - 9, y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        pickPosRef.current.alpha *= 0.92;
      }

      // 5. Real-time acoustic waveform telemetry strip
      if (wCtx && waveCanvas) {
        wCtx.clearRect(0, 0, WW, WH);
        const grad = wCtx.createLinearGradient(0, 0, WW, 0);
        grad.addColorStop(0, 'rgba(243, 192, 120, 0.2)');
        grad.addColorStop(0.5, totalEnergy > 1 ? '#64c4a4' : '#f3c078');
        grad.addColorStop(1, 'rgba(100, 196, 164, 0.2)');

        wCtx.beginPath();
        wCtx.strokeStyle = grad;
        wCtx.lineWidth = totalEnergy > 1 ? 2 : 1.3;
        for (let x = 0; x <= WW; x += 3) {
          const norm = x / WW;
          const env = Math.sin(Math.PI * norm);
          let ySum = 0;
          if (totalEnergy > 0.15) {
            stringsRef.current.forEach((s, i) => {
              if (s.amp > 0.08) {
                ySum += Math.sin(norm * (8 + i * 3.5) + s.phase * 1.4) * s.amp * 0.75;
              }
            });
          } else {
            // Subtle idle breathing sine line
            ySum = Math.sin(norm * 10 + frame * 0.045) * 2.2;
          }
          const y = WH / 2 + Math.max(-13, Math.min(13, ySum)) * env;
          if (x === 0) wCtx.moveTo(x, y);
          else wCtx.lineTo(x, y);
        }
        wCtx.stroke();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      window.clearTimeout(introTimer);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Convert client pointer to logical canvas coords + handle 3D tilt + string-cross plucking
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const wrap = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const wRect = wrap.getBoundingClientRect();
    const nx = (e.clientX - wRect.left) / wRect.width - 0.5;
    const ny = (e.clientY - wRect.top) / wRect.height - 0.5;

    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      wrap.style.setProperty('--tilt-rx', `${(-ny * 10).toFixed(2)}deg`);
      wrap.style.setProperty('--tilt-ry', `${(nx * 12).toFixed(2)}deg`);
      wrap.style.setProperty('--shine-x', `${((nx + 0.5) * 100).toFixed(1)}%`);
      wrap.style.setProperty('--shine-y', `${((ny + 0.5) * 100).toFixed(1)}%`);
    }

    const cRect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - cRect.left) / cRect.width) * CW;
    const cy = ((e.clientY - cRect.top) / cRect.height) * CH;

    const prev = lastPointerRef.current;
    if (prev && cy >= STRING_TOP_Y + 12 && cy <= STRING_BOT_Y - 12) {
      const dx = Math.abs(cx - prev.x);
      const strength = Math.min(1, dx / 22 + 0.25);
      STRING_XS.forEach((sx, idx) => {
        const crossed = (prev.x < sx && cx >= sx) || (prev.x > sx && cx <= sx);
        if (crossed) {
          emitPluck(idx, cy, strength, 0, true);
        }
      });
    }
    lastPointerRef.current = { x: cx, y: cy };
  };

  const handlePointerLeave = () => {
    lastPointerRef.current = null;
    const wrap = wrapperRef.current;
    if (!wrap) return;
    wrap.style.setProperty('--tilt-rx', '0deg');
    wrap.style.setProperty('--tilt-ry', '0deg');
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * CW;
    const cy = ((e.clientY - rect.top) / rect.height) * CH;

    // If clicked near a string, pluck it; otherwise strum next demo chord
    let nearestIdx = -1;
    let nearestDist = 18;
    STRING_XS.forEach((sx, i) => {
      const d = Math.abs(cx - sx);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    });

    if (nearestIdx >= 0 && cy >= STRING_TOP_Y && cy <= STRING_BOT_Y) {
      emitPluck(nearestIdx, cy, 1.0, 0, true);
    } else {
      const nextIdx = activeChord ? (DEMO_CHORDS.indexOf(activeChord) + 1) % DEMO_CHORDS.length : 0;
      triggerChordStrum(DEMO_CHORDS[nextIdx], true);
    }
  };

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* 3D Perspective Stage */}
      <div
        ref={wrapperRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative w-[300px] sm:w-[340px] aspect-[360/420] cursor-crosshair transition-transform duration-300 ease-out"
        style={{
          ['--tilt-rx' as string]: '0deg',
          ['--tilt-ry' as string]: '0deg',
          ['--shine-x' as string]: '50%',
          ['--shine-y' as string]: '30%',
          transform: 'perspective(1100px) rotateX(var(--tilt-rx)) rotateY(var(--tilt-ry))',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Ambient radial backlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-45"
          style={{
            background:
              'radial-gradient(circle at var(--shine-x) var(--shine-y), rgba(224,145,69,0.7), rgba(100,196,164,0.22) 55%, transparent 78%)',
          }}
        />

        {/* Sculpted Boutique Acoustic Guitar SVG Body (strings are physics-rendered on the canvas above) */}
        <svg
          viewBox="0 0 360 420"
          className="absolute inset-0 w-full h-full drop-shadow-[0_28px_48px_rgba(0,0,0,0.58)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="stageBody" x1="15%" y1="10%" x2="88%" y2="95%">
              <stop offset="0%" stopColor="#d9873d" />
              <stop offset="46%" stopColor="#9c511f" />
              <stop offset="100%" stopColor="#4c230c" />
            </linearGradient>
            <linearGradient id="stageBodyGloss" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f3c078" stopOpacity="0.45" />
              <stop offset="38%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0b0806" stopOpacity="0.42" />
            </linearGradient>
            <linearGradient id="stageNeck" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2c2019" />
              <stop offset="50%" stopColor="#1b140f" />
              <stop offset="100%" stopColor="#2c2019" />
            </linearGradient>
            <radialGradient id="stageHole" cx="50%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#060403" />
              <stop offset="100%" stopColor="#1b120c" />
            </radialGradient>
            <linearGradient id="stageBinding" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f3c078" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#e7dfd1" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#64c4a4" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {/* Headstock */}
          <path
            d="M 150 6 L 210 6 L 216 46 L 200 59 L 160 59 L 144 46 Z"
            fill="#1f1712"
            stroke="#5e4f42"
            strokeWidth="2"
          />
          {[16, 30, 44].map((y) => (
            <g key={`p-${y}`}>
              <line x1="133" y1={y} x2="147" y2={y} stroke="#c6cfc8" strokeWidth="2.8" />
              <circle cx="130" cy={y} r="4.5" fill="#f3c078" />
              <line x1="213" y1={y} x2="227" y2={y} stroke="#c6cfc8" strokeWidth="2.8" />
              <circle cx="230" cy={y} r="4.5" fill="#f3c078" />
            </g>
          ))}

          {/* Nut */}
          <rect x="148" y="56" width="64" height="5.5" rx="2" fill="#f5f1e8" />

          {/* Fretboard */}
          <rect x="149" y="61" width="62" height="132" fill="url(#stageNeck)" stroke="#4a3c32" strokeWidth="1.2" />
          {[78, 96, 114, 132, 150, 168, 184].map((y) => (
            <line key={`f-${y}`} x1="149" y1={y} x2="211" y2={y} stroke="#8a7766" strokeWidth="1.4" />
          ))}
          {[87, 123, 159].map((y) => (
            <circle key={`i-${y}`} cx="180" cy={y} r="2.8" fill="#f5f1e8" opacity="0.72" />
          ))}

          {/* Classic Dreadnought Body */}
          <path
            d="
              M 149 168
              C 114 168, 86 192, 88 225
              C 90 250, 108 260, 108 272
              C 108 286, 68 302, 68 344
              C 68 389, 116 408, 180 408
              C 244 408, 292 389, 292 344
              C 292 302, 252 286, 252 272
              C 252 260, 270 250, 272 225
              C 274 192, 246 168, 211 168
              Z
            "
            fill="url(#stageBody)"
            stroke="url(#stageBinding)"
            strokeWidth="3"
          />
          <path
            d="
              M 149 168
              C 114 168, 86 192, 88 225
              C 90 250, 108 260, 108 272
              C 108 286, 68 302, 68 344
              C 68 389, 116 408, 180 408
              C 244 408, 292 389, 292 344
              C 292 302, 252 286, 252 272
              C 252 260, 270 250, 272 225
              C 274 192, 246 168, 211 168
              Z
            "
            fill="url(#stageBodyGloss)"
          />

          {/* Subtle internal spruce braces & pickguard */}
          <path
            d="M 220 226 C 242 238, 247 268, 232 288 C 224 298, 212 292, 215 274 C 218 256, 224 246, 218 232 Z"
            fill="#1f140f"
            opacity="0.78"
          />

          {/* Soundhole Rosette */}
          <circle cx={SOUNDHOLE_X} cy={SOUNDHOLE_Y} r="46" fill="none" stroke="#f5f1e8" strokeWidth="2" strokeOpacity="0.6" />
          <circle cx={SOUNDHOLE_X} cy={SOUNDHOLE_Y} r="40" fill="none" stroke="#f3c078" strokeWidth="2.8" strokeDasharray="3.5 3.5" />
          <circle cx={SOUNDHOLE_X} cy={SOUNDHOLE_Y} r="35" fill="url(#stageHole)" />

          {/* Bridge */}
          <rect x="134" y="330" width="92" height="19" rx="5" fill="#1e140e" stroke="#5e4f42" strokeWidth="1.3" />
          <rect x="146" y="333" width="68" height="4" rx="2" fill="#f5f1e8" />
          {STRING_XS.map((x) => (
            <circle key={`pin-${x}`} cx={x} cy="342" r="2.2" fill="#f3c078" />
          ))}
        </svg>

        {/* Live Physics Canvas Overlay (Strings, Particles, Ripples) */}
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="absolute inset-0 w-full h-full z-10 touch-none"
          aria-label="Interactive guitar strings — sweep cursor or click to strum"
        />
      </div>

      {/* Studio Telemetry HUD & Quick Strum Chord Bar */}
      <div className="mt-3 w-full max-w-[360px] rounded-2xl bg-[#121916]/90 backdrop-blur-md border border-[#2b3a33] p-3 space-y-2.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#f5f1e8] truncate flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#f3c078] shrink-0" />
              {activeLabel}
            </div>
            <div className="text-[10px] font-mono text-[#64c4a4]">{activeFreq}</div>
          </div>
          <canvas
            ref={waveCanvasRef}
            className="w-[120px] sm:w-[140px] h-[28px] shrink-0 rounded-md bg-[#0f1512]/80 border border-[#23302a]"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              soundOn
                ? 'bg-[#173028] border-[#2f6e59] text-[#64c4a4]'
                : 'bg-[#1a2420] border-[#2b3a33] text-[#8fa098]'
            }`}
            title={soundOn ? 'Mute hero guitar' : 'Unmute hero guitar'}
            aria-label="Toggle guitar sound"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* One-tap animated chord strummer */}
        <div className="flex items-center gap-1.5">
          {DEMO_CHORDS.map((c) => {
            const isAct = activeChord === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => triggerChordStrum(c, true)}
                className={`flex-1 py-1.5 rounded-lg font-mono text-[11px] font-bold border transition-all cursor-pointer ${
                  isAct
                    ? 'bg-[#e09145] border-[#f3c078] text-[#14100a] shadow-sm'
                    : 'bg-[#1a2420] border-[#2b3a33] text-[#c6cfc8] hover:border-[#e09145]/60 hover:text-[#f5f1e8]'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
