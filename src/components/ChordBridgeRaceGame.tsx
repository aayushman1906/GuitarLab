import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Flag,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { CHORDS, CHORD_MAP, type ChordDefinition, type LevelId } from '../data/chords';
import { ChordDetector, type DetectionFrame } from '../audio/chordDetector';
import { playChordPreview, playSuccessChime } from '../audio/chordSynth';
import { FretboardSVG } from './FretboardSVG';

interface ChordBridgeRaceGameProps {
  pool: RacePool;
  voiceEnabled: boolean;
  sensitivity: number;
  onChangeSensitivity: (val: number) => void;
  onMarkMastered: (chordName: string) => void;
  onChangeLevel: () => void;
  onExit: () => void;
}

type Difficulty = 'chill' | 'balanced' | 'fast';
type RacePool = LevelId | 'mixup';
type RacePhase = 'lobby' | 'racing' | 'finished';

interface BotDef {
  id: string;
  name: string;
  badge: string;
  color: string;
  bodyColor: string;
  stepRangeMs: Record<Difficulty, [number, number]>;
}

const BOTS: BotDef[] = [
  {
    id: 'bot-aria',
    name: 'ARIA',
    badge: '🇺🇸',
    color: '#ef4444',
    bodyColor: '#dc2626',
    stepRangeMs: { chill: [2800, 4400], balanced: [1950, 3200], fast: [1300, 2200] },
  },
  {
    id: 'bot-marco',
    name: 'MARCO',
    badge: '🇮🇹',
    color: '#f59e0b',
    bodyColor: '#d97706',
    stepRangeMs: { chill: [3200, 4900], balanced: [2200, 3600], fast: [1450, 2500] },
  },
  {
    id: 'bot-kai',
    name: 'KAI',
    badge: '🇯🇵',
    color: '#8b5cf6',
    bodyColor: '#7c3aed',
    stepRangeMs: { chill: [3600, 5400], balanced: [2500, 4000], fast: [1600, 2800] },
  },
];

const BEST_TIME_KEY = 'guitarlab_bridge_race_best_v1';
const LEGACY_BEST_TIME_KEY = 'rosewood_bridge_race_best_v1';

function loadBestTime(key: string): number | null {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY) ?? localStorage.getItem(LEGACY_BEST_TIME_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as Record<string, number>;
    return typeof obj[key] === 'number' ? obj[key] : null;
  } catch {
    return null;
  }
}

function saveBestTime(key: string, ms: number): void {
  try {
    const raw = localStorage.getItem(BEST_TIME_KEY) ?? localStorage.getItem(LEGACY_BEST_TIME_KEY);
    const obj = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    if (obj[key] === undefined || ms < obj[key]) {
      obj[key] = ms;
      localStorage.setItem(BEST_TIME_KEY, JSON.stringify(obj));
    }
  } catch {
    // ignore storage errors
  }
}

function getChordsForPool(pool: RacePool): ChordDefinition[] {
  if (pool === 'mixup') return [...CHORDS];
  return CHORDS.filter((c) => c.level === pool);
}

function buildBridgeTrack(pool: RacePool, length: number): ChordDefinition[] {
  const source = getChordsForPool(pool);
  let ordered: ChordDefinition[] = [];

  if (pool === 'mixup') {
    // Guarantee balanced mix of Beginner, Intermediate, and Advanced chords
    const beg = [...CHORDS.filter((c) => c.level === 'beginner')].sort(() => Math.random() - 0.5);
    const int = [...CHORDS.filter((c) => c.level === 'intermediate')].sort(() => Math.random() - 0.5);
    const adv = [...CHORDS.filter((c) => c.level === 'advanced')].sort(() => Math.random() - 0.5);
    const buckets = [beg, int, adv];
    for (let i = 0; i < length; i++) {
      const bucket = buckets[i % 3];
      ordered.push(bucket[Math.floor(i / 3) % bucket.length]);
    }
    ordered = ordered.sort(() => Math.random() - 0.5);
  } else {
    const shuffled = [...source].sort(() => Math.random() - 0.5);
    for (let i = 0; i < length; i++) {
      ordered.push(shuffled[i % shuffled.length]);
    }
  }

  // Prevent exact same chord back-to-back
  const track: ChordDefinition[] = [];
  for (const candidate of ordered) {
    if (track.length > 0 && track[track.length - 1].name === candidate.name) {
      const alt = source.find((c) => c.name !== track[track.length - 1].name) ?? candidate;
      track.push(alt);
    } else {
      track.push(candidate);
    }
  }
  return track;
}

function buildPadChoices(target: ChordDefinition, pool: ChordDefinition[]): ChordDefinition[] {
  const others = pool
    .filter((c) => c.name !== target.name)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  return [target, ...others].sort(() => Math.random() - 0.5);
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, ms) / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
}

function ordinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

/** Speedometer combo gauge matching game2.mp4's bottom dial */
function SpeedGauge({ value }: { value: number }) {
  // value 0..1
  const clamped = Math.max(0, Math.min(1, value));
  const angleDeg = -90 + clamped * 180;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 70" width={112} height={64} aria-label="Speed gauge">
        <path
          d="M 12 60 A 48 48 0 0 1 108 60"
          fill="none"
          stroke="rgba(15,23,42,0.14)"
          strokeWidth={12}
          strokeLinecap="round"
        />
        <path
          d="M 12 60 A 48 48 0 0 1 42 15"
          fill="none"
          stroke="#ef4444"
          strokeWidth={10}
          strokeLinecap="round"
        />
        <path
          d="M 42 15 A 48 48 0 0 1 78 15"
          fill="none"
          stroke="#f59e0b"
          strokeWidth={10}
        />
        <path
          d="M 78 15 A 48 48 0 0 1 108 60"
          fill="none"
          stroke="#22c55e"
          strokeWidth={10}
          strokeLinecap="round"
        />
        {/* Needle */}
        <g
          transform={`rotate(${angleDeg} 60 60)`}
          style={{ transition: 'transform 260ms cubic-bezier(0.22,1,0.36,1)' }}
        >
          <line x1="60" y1="60" x2="60" y2="20" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
        </g>
        <circle cx="60" cy="60" r="6" fill="#0f172a" />
      </svg>
      <span className="text-[10px] font-bold uppercase tracking-wider text-white/90 -mt-1">
        Pace
      </span>
    </div>
  );
}

/** Cute 3D-style runner character avatar */
function RunnerAvatar({ color, isPlayer, wobbling }: { color: string; isPlayer?: boolean; wobbling?: boolean }) {
  return (
    <div
      className={`relative flex flex-col items-center transition-transform duration-200 ${
        wobbling ? 'animate-flash-incorrect' : ''
      }`}
    >
      {isPlayer && (
        <div className="mb-0.5 text-[#22c55e] font-black text-xs leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] animate-bounce">
          ▼
        </div>
      )}
      <div className="w-7 h-7 rounded-full bg-[#fde68a] border-2 border-white shadow-md flex items-center justify-center relative">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1e293b] mr-1" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#1e293b]" />
        <div
          className="absolute -top-1.5 inset-x-0 h-3 rounded-t-full"
          style={{ backgroundColor: color }}
        />
      </div>
      <div
        className="w-6 h-4 rounded-b-lg -mt-0.5 border border-white/70 shadow-sm"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

export function ChordBridgeRaceGame({
  pool,
  voiceEnabled: _voiceEnabled,
  sensitivity,
  onChangeSensitivity,
  onMarkMastered,
  onChangeLevel,
  onExit,
}: ChordBridgeRaceGameProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('balanced');
  const [trackLength, setTrackLength] = useState(10);
  const [phase, setPhase] = useState<RacePhase>('lobby');

  const [track, setTrack] = useState<ChordDefinition[]>(() => buildBridgeTrack(pool, 10));
  const [playerStep, setPlayerStep] = useState(0);
  const [botSteps, setBotSteps] = useState<Record<string, number>>({
    'bot-aria': 0,
    'bot-marco': 0,
    'bot-kai': 0,
  });
  const [finishTimes, setFinishTimes] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [wobble, setWobble] = useState(false);
  const [flashMsg, setFlashMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [heardChord, setHeardChord] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [targetMatchPct, setTargetMatchPct] = useState(0);

  const detectorRef = useRef<ChordDetector | null>(null);
  const botTimersRef = useRef<number[]>([]);
  const startTsRef = useRef(0);
  const playerStepRef = useRef(0);
  const finishedRef = useRef(false);
  const bestKey = `${pool}-${trackLength}-${difficulty}`;
  const [bestTime, setBestTime] = useState<number | null>(() => loadBestTime(`${pool}-${trackLength}-${difficulty}`));

  useEffect(() => {
    setBestTime(loadBestTime(bestKey));
  }, [bestKey]);

  const poolChords = useMemo(() => getChordsForPool(pool), [pool]);

  const currentChord = track[playerStep] ?? null;
  const padChoices = useMemo(() => {
    if (!currentChord) return [];
    return buildPadChoices(currentChord, poolChords);
  }, [currentChord, poolChords]);

  const stopAll = useCallback(() => {
    detectorRef.current?.stop();
    detectorRef.current = null;
    setMicActive(false);
    setHoldProgress(0);
    setHeardChord(null);
    setMicLevel(0);
    setTargetMatchPct(0);
    botTimersRef.current.forEach((id) => window.clearTimeout(id));
    botTimersRef.current = [];
  }, []);

  useEffect(() => stopAll, [stopAll]);

  // Live timer while racing
  useEffect(() => {
    if (phase !== 'racing') return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startTsRef.current);
    }, 50);
    return () => window.clearInterval(id);
  }, [phase]);

  // Schedule each bot's bridge progression independently
  const scheduleBot = useCallback(
    (bot: BotDef, nextStep: number, len: number, diff: Difficulty) => {
      if (nextStep > len) return;
      const [minMs, maxMs] = bot.stepRangeMs[diff];
      const delay = minMs + Math.random() * (maxMs - minMs);
      const id = window.setTimeout(() => {
        setBotSteps((prev) => {
          const cur = prev[bot.id] ?? 0;
          if (cur >= len) return prev;
          const updated = cur + 1;
          if (updated >= len) {
            const t = Date.now() - startTsRef.current;
            setFinishTimes((ft) => (ft[bot.id] !== undefined ? ft : { ...ft, [bot.id]: t }));
          } else {
            scheduleBot(bot, updated + 1, len, diff);
          }
          return { ...prev, [bot.id]: updated };
        });
      }, delay);
      botTimersRef.current.push(id);
    },
    []
  );

  const startRace = async (withMic = false) => {
    stopAll();
    const newTrack = buildBridgeTrack(pool, trackLength);
    setTrack(newTrack);
    playerStepRef.current = 0;
    finishedRef.current = false;
    setPlayerStep(0);
    setBotSteps({ 'bot-aria': 0, 'bot-marco': 0, 'bot-kai': 0 });
    setFinishTimes({});
    setStreak(0);
    setWrongCount(0);
    setFlashMsg(null);
    setMicError(null);

    const now = Date.now();
    startTsRef.current = now;
    setElapsedMs(0);
    setPhase('racing');

    // Start bots
    BOTS.forEach((bot) => scheduleBot(bot, 1, trackLength, difficulty));

    if (withMic && newTrack[0]) {
      await startMicForChord(newTrack[0].name, newTrack);
    }
  };

  const handleCorrectChord = useCallback(
    (chordName: string) => {
      if (phase !== 'racing' || finishedRef.current) return;
      onMarkMastered(chordName);
      // Pause long enough for previous chord decay & chime to clear before listening for the next block
      detectorRef.current?.pauseDetection(1100);
      playSuccessChime();

      setStreak((s) => s + 1);
      setFlashMsg({ type: 'ok', text: `+1 Block! (${chordName})` });

      const next = playerStepRef.current + 1;
      playerStepRef.current = next;
      setPlayerStep(next);

      if (next >= track.length) {
        finishedRef.current = true;
        const total = Date.now() - startTsRef.current;
        setElapsedMs(total);
        setFinishTimes((ft) => ({ ...ft, player: total }));
        saveBestTime(bestKey, total);
        setBestTime((b) => (b === null || total < b ? total : b));
        setPhase('finished');
        stopAll();
      }

      window.setTimeout(() => {
        setFlashMsg((prev) => (prev?.type === 'ok' ? null : prev));
      }, 650);
    },
    [bestKey, onMarkMastered, phase, stopAll, track.length]
  );

  const handleWrongChord = useCallback(
    (heard: string | null) => {
      if (phase !== 'racing' || !currentChord) return;
      setStreak(0);
      setWrongCount((w) => w + 1);
      setWobble(true);
      setFlashMsg({
        type: 'err',
        text: heard
          ? `Heard ${heard} — need ${currentChord.name}!`
          : `Wrong chord — play ${currentChord.name}!`,
      });
      window.setTimeout(() => setWobble(false), 450);
      window.setTimeout(() => {
        setFlashMsg((prev) => (prev?.type === 'err' ? null : prev));
      }, 1050);
    },
    [currentChord, phase]
  );

  const correctRef = useRef(handleCorrectChord);
  const wrongRef = useRef(handleWrongChord);
  correctRef.current = handleCorrectChord;
  wrongRef.current = handleWrongChord;

  const startMicForChord = async (targetName: string, _currentTrack: ChordDefinition[] = track) => {
    setMicError(null);
    // Match strictly within the chosen level pool (or all 45 chords on Mix-Up)
    const poolNames = poolChords.map((c) => c.name);

    const detector = new ChordDetector({
      targetChord: targetName,
      candidatePool: poolNames,
      sensitivity,
      holdDurationMs: 180,
      onFrame: (frame: DetectionFrame) => {
        setHoldProgress(frame.holdProgress);
        setMicLevel(frame.micLevel);
        setTargetMatchPct(frame.aboveGate ? Math.round(frame.targetSimilarity * 100) : 0);
        setHeardChord(frame.aboveGate ? frame.detectedChord : null);
        if (frame.confirmedEvent) {
          if (frame.confirmedEvent.type === 'match') {
            correctRef.current(frame.confirmedEvent.chord);
          } else {
            wrongRef.current(frame.confirmedEvent.chord);
          }
        }
      },
      onError: (msg) => {
        setMicError(msg);
        setMicActive(false);
      },
    });
    detectorRef.current = detector;
    const ok = await detector.start();
    if (ok) {
      setMicActive(true);
    } else {
      detectorRef.current = null;
    }
  };

  // Update target chord in detector as player moves forward
  useEffect(() => {
    if (detectorRef.current && currentChord && phase === 'racing') {
      detectorRef.current.updateOptions({
        targetChord: currentChord.name,
        sensitivity,
      });
    }
  }, [currentChord, phase, sensitivity]);

  const toggleMic = async () => {
    if (micActive) {
      detectorRef.current?.stop();
      detectorRef.current = null;
      setMicActive(false);
      setHoldProgress(0);
      return;
    }
    if (!currentChord) return;
    await startMicForChord(currentChord.name);
  };

  // Keyboard shortcuts 1-4 for fast chord pad racing without mic
  useEffect(() => {
    if (phase !== 'racing') return;
    const onKey = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const chosen = padChoices[idx];
        if (!chosen || !currentChord) return;
        if (chosen.name === currentChord.name) {
          handleCorrectChord(chosen.name);
        } else {
          handleWrongChord(chosen.name);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentChord, handleCorrectChord, handleWrongChord, padChoices, phase]);

  // Live standings sorted by finish time / progress
  const standings = useMemo(() => {
    const entries = [
      {
        id: 'player',
        name: 'YOU',
        badge: '🎸',
        color: '#22c55e',
        step: playerStep,
        time: finishTimes.player,
        isPlayer: true,
      },
      ...BOTS.map((b) => ({
        id: b.id,
        name: b.name,
        badge: b.badge,
        color: b.color,
        step: botSteps[b.id] ?? 0,
        time: finishTimes[b.id],
        isPlayer: false,
      })),
    ];

    return entries.sort((a, b) => {
      if (a.time !== undefined && b.time !== undefined) return a.time - b.time;
      if (a.time !== undefined) return -1;
      if (b.time !== undefined) return 1;
      if (b.step !== a.step) return b.step - a.step;
      return a.isPlayer ? -1 : 1;
    });
  }, [botSteps, finishTimes, playerStep]);

  const playerRank = standings.findIndex((s) => s.isPlayer) + 1;
  const paceValue = useMemo(() => {
    if (phase !== 'racing' || elapsedMs < 300) return 0.12;
    const chordsPerSec = playerStep / (elapsedMs / 1000);
    return Math.min(1, chordsPerSec * 0.9 + Math.min(0.28, streak * 0.06));
  }, [elapsedMs, phase, playerStep, streak]);

  const progressPct = Math.round((playerStep / Math.max(1, track.length)) * 100);

  return (
    <div className="space-y-4">
      {/* Clean compact top bar (level chosen before entering!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopAll();
              onChangeLevel();
            }}
            className="px-3 py-1.5 rounded-lg font-semibold border border-[#2b3a33] bg-[#1a2420] text-[#c6cfc8] hover:bg-[#23302a] hover:text-[#f5f1e8] transition-colors cursor-pointer"
          >
            ← Change Level
          </button>
          <span className="px-3 py-1.5 rounded-lg font-bold bg-[#64c4a4] text-[#0c1f19] capitalize">
            {pool === 'mixup' ? 'Mix-Up' : pool}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#1a2420] border border-[#2b3a33] rounded-lg p-0.5">
            {(['chill', 'balanced', 'fast'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                disabled={phase === 'racing'}
                onClick={() => setDifficulty(d)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer disabled:opacity-50 ${
                  difficulty === d ? 'bg-[#e09145] text-[#14100a]' : 'text-[#c6cfc8]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#1a2420] border border-[#2b3a33] rounded-lg p-0.5">
            {[8, 10, 12].map((len) => (
              <button
                key={len}
                type="button"
                disabled={phase === 'racing'}
                onClick={() => {
                  setTrackLength(len);
                  if (phase !== 'racing') setTrack(buildBridgeTrack(pool, len));
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold cursor-pointer disabled:opacity-50 ${
                  trackLength === len ? 'bg-[#e09145] text-[#14100a]' : 'text-[#c6cfc8]'
                }`}
              >
                {len}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Coastal Teal & Golden Dusk Bridge Race Arena */}
      <div className="relative overflow-hidden rounded-3xl border border-[#3d7c82] bg-gradient-to-b from-[#255966] via-[#2c6e73] to-[#153138] shadow-xl text-[#f5f1e8]">
        {/* Decorative background clouds & pillars */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-6 left-10 w-40 h-16 rounded-full bg-[#f3c078]/18 blur-sm" />
          <div className="absolute top-12 right-28 w-52 h-14 rounded-full bg-white/14 blur-sm" />
          <div className="absolute bottom-20 left-1/4 w-24 h-44 bg-white/8 rounded-t-xl" />
          <div className="absolute bottom-14 right-1/3 w-16 h-36 bg-white/8 rounded-t-xl" />
        </div>

        {/* HUD Header */}
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 px-4 sm:px-6 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0f1512]/55 backdrop-blur-sm text-xs font-bold border border-white/15">
              <Timer className="w-3.5 h-3.5 text-[#f3c078]" />
              <span className="font-mono">{formatTimer(elapsedMs)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0f1512]/55 backdrop-blur-sm text-xs font-bold border border-white/15">
              <Flag className="w-3.5 h-3.5 text-[#64c4a4]" />
              {playerStep}/{track.length}
            </span>
            {bestTime !== null && (
              <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2b2117]/85 border border-[#f3c078]/40 text-[#f3c078] text-xs font-bold">
                Best: <span className="font-mono">{formatTimer(bestTime)}</span>
              </span>
            )}
          </div>

          {/* Live Leaderboard (top-right, just like game2.mp4) */}
          <div className="flex items-start gap-2">
            <div className="rounded-xl bg-[#0f172a]/60 backdrop-blur-sm border border-white/20 px-3 py-2 min-w-[178px] text-[11px] space-y-1">
              {standings.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-2 px-1.5 py-0.5 rounded-md ${
                    entry.isPlayer ? 'bg-[#2eb872]/30 border border-[#7be4a8]/55 font-bold' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-mono w-3 text-white/80">{idx + 1}.</span>
                    <span>{entry.badge}</span>
                    <span className="truncate">{entry.name}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#f3c078]">
                    {entry.time !== undefined
                      ? formatTimer(entry.time)
                      : `${entry.step}/${track.length}`}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                stopAll();
                onExit();
              }}
              className="w-8 h-8 rounded-full bg-[#0f172a]/50 hover:bg-[#0f172a]/75 flex items-center justify-center cursor-pointer"
              title="Exit race"
              aria-label="Exit race"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LOBBY STATE */}
        {phase === 'lobby' && (
          <div className="relative z-10 px-6 py-12 text-center flex flex-col items-center gap-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
              <Flag className="w-3.5 h-3.5" />
              Bridge Race · Player vs 3 Bots
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-bold drop-shadow-sm">
              Chord Bridge Race
            </h3>
            <p className="max-w-lg text-sm text-sky-50 leading-relaxed">
              Every exact guitar chord snaps a solid bridge block in front of your runner so you can cross to the other side. Race <strong>ARIA</strong>, <strong>MARCO</strong>, and <strong>KAI</strong> across <strong>{trackLength} chords</strong> — your finish timer stops the moment you hit the checkered line!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => startRace(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#64c4a4] hover:bg-[#7ad2b4] text-[#0c1f19] font-extrabold text-sm shadow-lg transition-transform hover:scale-105 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                Start Race with Mic
              </button>
              <button
                type="button"
                onClick={() => startRace(false)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#f5f1e8] text-[#153138] hover:bg-[#f3c078] font-extrabold text-sm shadow-lg transition-transform hover:scale-105 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start Race (No-Mic Chord Pad)
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-sky-100/90">
              <span>
                Level:{' '}
                <strong>
                  {pool === 'mixup'
                    ? 'Mix-Up (All 45 chords)'
                    : `${pool.charAt(0).toUpperCase() + pool.slice(1)} (${poolChords.length} chords)`}
                </strong>
              </span>
              <span>•</span>
              <span>Bot Speed: <strong className="capitalize">{difficulty}</strong></span>
              <span>•</span>
              <span>Bridge Length: <strong>{trackLength} chords</strong></span>
            </div>
          </div>
        )}

        {/* RACING STATE */}
        {phase === 'racing' && (
          <div className="relative z-10 px-4 sm:px-6 pt-4 pb-5 space-y-4">
            {/* 4 Parallel Bridge Lanes toward Checkered Finish Line */}
            <div className="relative rounded-2xl bg-[#0f1512]/40 border border-white/20 p-3 sm:p-4 backdrop-blur-[2px] space-y-2.5 overflow-hidden">
              {/* Finish line stripe on the right */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 right-3 sm:right-5 w-4 opacity-90"
                style={{
                  backgroundImage:
                    'repeating-conic-gradient(#ffffff 0% 25%, #0f172a 0% 50%)',
                  backgroundSize: '12px 12px',
                }}
              />

              {/* Bot lanes + Player lane */}
              {[
                { id: 'player', name: 'YOU', color: '#22c55e', step: playerStep, isPlayer: true },
                ...BOTS.map((b) => ({
                  id: b.id,
                  name: b.name,
                  color: b.color,
                  step: botSteps[b.id] ?? 0,
                  isPlayer: false,
                })),
              ].map((lane) => {
                const pct = (lane.step / track.length) * 100;
                return (
                  <div key={lane.id} className="relative flex items-center gap-2 pr-8">
                    <span
                      className={`w-12 text-[10px] font-extrabold tracking-wider shrink-0 truncate ${
                        lane.isPlayer ? 'text-[#86efac]' : 'text-white/80'
                      }`}
                    >
                      {lane.name}
                    </span>
                    <div className="relative flex-1 h-9 rounded-lg bg-[#0f172a]/30 border border-white/15 flex items-center px-1">
                      {/* Built bridge blocks behind runner */}
                      <div
                        className="absolute left-0 top-1 bottom-1 rounded-md transition-all duration-300 shadow-inner"
                        style={{
                          width: `${pct}%`,
                          background: lane.isPlayer
                            ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                            : `linear-gradient(90deg, ${lane.color}cc, ${lane.color})`,
                        }}
                      />
                      {/* Upcoming tile slots */}
                      <div className="relative z-10 w-full flex justify-between items-center gap-0.5 pointer-events-none">
                        {track.map((ch, idx) => {
                          const built = idx < lane.step;
                          const isNext = lane.isPlayer && idx === lane.step;
                          return (
                            <div
                              key={idx}
                              className={`flex-1 h-6 rounded text-[9px] font-mono font-bold flex items-center justify-center transition-all ${
                                built
                                  ? 'text-white/95'
                                  : isNext
                                  ? 'bg-[#f5f1e8] text-[#153138] ring-2 ring-[#f3c078] shadow-md scale-105'
                                  : 'bg-white/12 text-white/40 border border-dashed border-white/25'
                              }`}
                            >
                              {lane.isPlayer ? ch.name : built ? '✓' : ''}
                            </div>
                          );
                        })}
                      </div>
                      {/* Runner sprite positioned on top of current edge */}
                      <div
                        className="pointer-events-none absolute -top-6 z-20 transition-all duration-300"
                        style={{ left: `calc(${Math.min(96, pct)}% - 12px)` }}
                      >
                        <RunnerAvatar
                          color={lane.color}
                          isPlayer={lane.isPlayer}
                          wobbling={lane.isPlayer && wobble}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Bridge Chord Strip (scrolling upcoming word/chords like game2.mp4) */}
            <div className="rounded-2xl bg-[#0f172a]/55 border border-white/20 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-4">
              {/* Compact Fretboard Diagram for Active Chord */}
              {currentChord && (
                <div className="flex items-center gap-3">
                  <div className="bg-[#121916] rounded-xl p-1 shadow-md shrink-0 border border-[#2b3a33]">
                    <FretboardSVG chord={currentChord} size="sm" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#e7dfd1] font-bold">
                      Next Bridge Chord
                    </div>
                    <div className="font-display text-3xl sm:text-4xl font-bold text-[#f3c078] leading-none">
                      {currentChord.name}
                    </div>
                    <div className="text-xs text-sky-100 min-h-[18px]">
                      {flashMsg ? (
                        <span
                          className={
                            flashMsg.type === 'ok'
                              ? 'text-[#4ade80] font-bold'
                              : 'text-[#fca5a5] font-bold'
                          }
                        >
                          {flashMsg.text}
                        </span>
                      ) : micActive ? (
                        <span>
                          {heardChord
                            ? `Hearing ${heardChord} · ${currentChord.name} match ${targetMatchPct}%`
                            : micLevel < 0.14
                            ? `Mic quiet — strum closer to mic or raise Sens`
                            : `Listening — hold ${currentChord.name} cleanly`}
                        </span>
                      ) : (
                        <span>Play via mic or tap the right chord pad (keys 1–4)</span>
                      )}
                    </div>
                    {/* Hold / progress bar + live mic level meter */}
                    <div className="flex items-center gap-2">
                      <div className="w-40 h-1.5 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full bg-[#4ade80] transition-all duration-100"
                          style={{ width: `${micActive ? Math.round(holdProgress * 100) : progressPct}%` }}
                        />
                      </div>
                      {micActive && (
                        <div className="flex items-center gap-1 text-[10px] text-sky-100">
                          <span>Mic</span>
                          <div className="w-12 h-1.5 rounded-full bg-white/15 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-75 ${
                                micLevel > 0.2 ? 'bg-[#7be4a8]' : 'bg-[#e09145]'
                              }`}
                              style={{ width: `${Math.round(micLevel * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Gauge */}
              <div className="hidden md:block">
                <SpeedGauge value={paceValue} />
              </div>
            </div>

            {/* Interactive Controls & No-Mic Chord Pad */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    micActive
                      ? 'bg-[#2eb872] text-[#0b1f15]'
                      : 'bg-white/20 hover:bg-white/30 text-[#f5f1e8]'
                  }`}
                >
                  {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  {micActive ? 'Mic ON' : 'Enable Mic'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentChord) return;
                    detectorRef.current?.pauseDetection(1500);
                    playChordPreview(currentChord.name);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#f3c078]" />
                  Hear
                </button>
                <button
                  type="button"
                  onClick={() => startRace(micActive)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart
                </button>
                <div className="flex items-center gap-1.5 text-[11px] text-sky-100 ml-1">
                  <span>Sens:</span>
                  <input
                    type="range"
                    min={0.2}
                    max={0.95}
                    step={0.05}
                    value={sensitivity}
                    onChange={(e) => onChangeSensitivity(Number(e.target.value))}
                    className="w-20 accent-[#f3c078]"
                  />
                </div>
              </div>

              {/* 4-Choice No-Mic Chord Pad (shuffled every step) */}
              <div className="grid grid-cols-4 gap-2">
                {padChoices.map((choice, idx) => (
                  <button
                    key={`${playerStep}-${choice.name}`}
                    type="button"
                    onClick={() => {
                      if (!currentChord) return;
                      if (choice.name === currentChord.name) {
                        handleCorrectChord(choice.name);
                      } else {
                        handleWrongChord(choice.name);
                      }
                    }}
                    className="relative py-2.5 px-2 rounded-xl bg-[#f5f1e8] text-[#153138] hover:bg-[#f3c078] hover:text-[#14100a] font-mono font-extrabold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                    title={`Press key ${idx + 1} or click`}
                  >
                    <span className="absolute top-1 left-1.5 text-[9px] font-normal text-[#5e5c55]">
                      {idx + 1}
                    </span>
                    {choice.name}
                  </button>
                ))}
              </div>
            </div>

            {micError && (
              <div className="rounded-xl bg-[#ef4444]/25 border border-[#ef4444]/55 px-4 py-2 text-xs text-white">
                {micError}
              </div>
            )}
          </div>
        )}

        {/* FINISHED STATE (with exact timer & bot comparison!) */}
        {phase === 'finished' && (
          <div className="relative z-10 px-6 py-10 text-center flex flex-col items-center gap-5 animate-pop-in">
            <div className="w-16 h-16 rounded-2xl bg-[#e09145] text-[#14100a] flex items-center justify-center shadow-xl">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#f3c078]">
                Finish Line Crossed!
              </div>
              <h3 className="font-display text-3xl sm:text-4xl font-bold mt-1">
                You finished {ordinal(playerRank)}!
              </h3>
              <p className="text-[#e7dfd1] text-sm mt-1">
                Time to cross the bridge:{' '}
                <strong className="font-mono text-[#f3c078] text-lg">
                  {formatTimer(finishTimes.player ?? elapsedMs)}
                </strong>
              </p>
            </div>

            <div className="w-full max-w-md rounded-2xl bg-[#0f1512]/60 border border-white/20 p-4 space-y-2 text-left text-sm">
              {standings.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl ${
                    entry.isPlayer
                      ? 'bg-[#2eb872]/30 border border-[#7be4a8]/60 font-bold'
                      : 'bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono w-7 text-[#f3c078]">{ordinal(idx + 1)}</span>
                    <span>{entry.badge}</span>
                    <span>{entry.name}</span>
                  </div>
                  <span className="font-mono text-xs">
                    {entry.time !== undefined
                      ? formatTimer(entry.time)
                      : `Still crossing (${entry.step}/${track.length})`}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-sky-100">
              <span>Wrong strums: <strong>{wrongCount}</strong></span>
              <span>•</span>
              <span>
                Accuracy:{' '}
                <strong>
                  {track.length + wrongCount > 0
                    ? Math.round((track.length / (track.length + wrongCount)) * 100)
                    : 100}
                  %
                </strong>
              </span>
              {bestTime !== null && (
                <>
                  <span>•</span>
                  <span>Best: <strong className="font-mono">{formatTimer(bestTime)}</strong></span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => startRace(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#f5f1e8] text-[#153138] font-bold text-sm hover:bg-[#f3c078] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Race Again
              </button>
              <button
                type="button"
                onClick={() => startRace(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#64c4a4] text-[#0c1f19] font-bold text-sm hover:bg-[#7ad2b4] cursor-pointer transition-colors"
              >
                <Mic className="w-4 h-4" />
                Race Again with Mic
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAll();
                  onChangeLevel();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm cursor-pointer"
              >
                Change Level
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Subtle note referencing chord pool description */}
      <div className="text-xs text-[#c6cfc8] flex flex-wrap items-center justify-between gap-2">
        <span>
          Play exact chords using your guitar microphone, or compete with keys <kbd className="px-1.5 py-0.5 rounded bg-[#121916] border border-[#2b3a33] font-mono">1</kbd>–<kbd className="px-1.5 py-0.5 rounded bg-[#121916] border border-[#2b3a33] font-mono">4</kbd>.
        </span>
        {currentChord && CHORD_MAP[currentChord.name] && (
          <span className="truncate max-w-md">{CHORD_MAP[currentChord.name].soundDescription}</span>
        )}
      </div>
    </div>
  );
}
