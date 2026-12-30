import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Flame,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  CHORDS,
  CHORD_MAP,
  LEVELS,
  STRING_NAMES,
  type ChordDefinition,
  type LevelId,
} from '../data/chords';
import { ChordDetector, type DetectionFrame } from '../audio/chordDetector';
import { playChordPreview, playSuccessChime, speakFeedback } from '../audio/chordSynth';

interface ChordFlowGameProps {
  pool: FlowPool;
  voiceEnabled: boolean;
  sensitivity: number;
  onChangeSensitivity: (val: number) => void;
  onMarkMastered: (chordName: string) => void;
  onChangeLevel: () => void;
  onExit: () => void;
}

type FlowPool = LevelId | 'mixup';

function getChordsForPool(pool: FlowPool): ChordDefinition[] {
  if (pool === 'mixup') return [...CHORDS];
  return CHORDS.filter((c) => c.level === pool);
}

function buildFlowDeck(pool: FlowPool): ChordDefinition[] {
  const source = getChordsForPool(pool);
  let ordered: ChordDefinition[] = [];

  if (pool === 'mixup') {
    // Guarantee balanced mix of Beginner, Intermediate, and Advanced chords (4 each = 12)
    const beg = [...CHORDS.filter((c) => c.level === 'beginner')].sort(() => Math.random() - 0.5).slice(0, 4);
    const int = [...CHORDS.filter((c) => c.level === 'intermediate')].sort(() => Math.random() - 0.5).slice(0, 4);
    const adv = [...CHORDS.filter((c) => c.level === 'advanced')].sort(() => Math.random() - 0.5).slice(0, 4);
    ordered = [...beg, ...int, ...adv].sort(() => Math.random() - 0.5);
  } else {
    const shuffled = [...source].sort(() => Math.random() - 0.5);
    for (let i = 0; i < 12; i++) {
      ordered.push(shuffled[i % shuffled.length]);
    }
  }

  // Prevent exact same chord immediately back-to-back
  const deck: ChordDefinition[] = [];
  for (const candidate of ordered) {
    if (deck.length > 0 && deck[deck.length - 1].name === candidate.name) {
      const alt = source.find((c) => c.name !== deck[deck.length - 1].name) ?? candidate;
      deck.push(alt);
    } else {
      deck.push(candidate);
    }
  }
  return deck;
}

function formatTime(ms: number): string {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0
    ? `${mins}:${secs.toFixed(1).padStart(4, '0')}`
    : `${secs.toFixed(1)}s`;
}

/** Crisp white-on-indigo chord diagram matching the clean carousel style of Game 1 */
function CarouselChordDiagram({
  chord,
  active,
}: {
  chord: ChordDefinition;
  active: boolean;
}) {
  const fretted = chord.fretNumbers.filter((f): f is number => f !== null && f > 0);
  const minFret = fretted.length > 0 ? Math.min(...fretted) : 1;
  const maxFret = fretted.length > 0 ? Math.max(...fretted) : 4;
  const baseFret = maxFret <= 5 ? 1 : minFret;
  const numFrets = 4;

  const width = active ? 190 : 138;
  const height = active ? 204 : 150;
  const padX = active ? 30 : 22;
  const padTop = active ? 30 : 24;
  const padBottom = active ? 30 : 24;
  const gridW = width - padX * 2;
  const gridH = height - padTop - padBottom;
  const stringGap = gridW / 5;
  const fretGap = gridH / numFrets;

  const xFor = (s: number) => padX + s * stringGap;
  const yForFret = (f: number) => padTop + f * fretGap;
  const yForDot = (actualFret: number) => padTop + (actualFret - baseFret + 0.5) * fretGap;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-label={`${chord.name} chord diagram`}
      className="select-none"
    >
      {baseFret > 1 && (
        <text
          x={padX - (active ? 8 : 6)}
          y={padTop + fretGap * 0.62}
          textAnchor="end"
          fill="rgba(255,255,255,0.82)"
          fontSize={active ? 11 : 8.5}
          fontWeight={700}
          fontFamily="var(--font-mono)"
        >
          {baseFret}
        </text>
      )}

      {/* Horizontal frets */}
      {Array.from({ length: numFrets + 1 }).map((_, f) => (
        <line
          key={`f-${f}`}
          x1={padX}
          y1={yForFret(f)}
          x2={padX + gridW}
          y2={yForFret(f)}
          stroke={f === 0 && baseFret === 1 ? '#ffffff' : 'rgba(255,255,255,0.38)'}
          strokeWidth={f === 0 && baseFret === 1 ? (active ? 4.5 : 3) : 1.2}
          strokeLinecap="round"
        />
      ))}

      {/* Vertical strings */}
      {Array.from({ length: 6 }).map((_, s) => (
        <line
          key={`s-${s}`}
          x1={xFor(s)}
          y1={padTop}
          x2={xFor(s)}
          y2={padTop + gridH}
          stroke="rgba(255,255,255,0.48)"
          strokeWidth={active ? 1.5 - s * 0.1 : 1.2 - s * 0.08}
        />
      ))}

      {/* Muted (x) / Open (o) markers */}
      {chord.fretNumbers.map((fret, s) => {
        const cx = xFor(s);
        const cy = padTop - (active ? 12 : 9);
        if (fret === null) {
          return (
            <text
              key={`m-${s}`}
              x={cx}
              y={cy + 3}
              textAnchor="middle"
              fill="rgba(255,255,255,0.75)"
              fontSize={active ? 13 : 10}
              fontWeight={600}
            >
              ×
            </text>
          );
        }
        if (fret === 0) {
          return (
            <circle
              key={`o-${s}`}
              cx={cx}
              cy={cy - 1}
              r={active ? 4.5 : 3.2}
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth={1.4}
            />
          );
        }
        return null;
      })}

      {/* Barre bar */}
      {chord.barre &&
        chord.barre.fret >= baseFret &&
        chord.barre.fret < baseFret + numFrets && (
          <rect
            x={xFor(chord.barre.fromString) - (active ? 8 : 6)}
            y={yForDot(chord.barre.fret) - (active ? 8 : 5.5)}
            width={
              xFor(chord.barre.toString) -
              xFor(chord.barre.fromString) +
              (active ? 16 : 12)
            }
            height={active ? 16 : 11}
            rx={999}
            fill={active ? '#ffffff' : 'rgba(255,255,255,0.68)'}
          />
        )}

      {/* Finger dots */}
      {chord.fretNumbers.map((fret, s) => {
        if (fret === null || fret === 0) return null;
        if (chord.barre && chord.barre.fret === fret && s >= chord.barre.fromString && s <= chord.barre.toString) {
          return null;
        }
        if (fret < baseFret || fret >= baseFret + numFrets) return null;
        return (
          <circle
            key={`d-${s}`}
            cx={xFor(s)}
            cy={yForDot(fret)}
            r={active ? 8.5 : 6}
            fill={active ? '#ffffff' : 'rgba(255,255,255,0.68)'}
          />
        );
      })}

      {/* Finger numbers beneath diagram */}
      {chord.fingers.map((finger, s) => {
        const label = finger ? String(finger) : '';
        return (
          <text
            key={`fg-${s}`}
            x={xFor(s)}
            y={padTop + gridH + (active ? 22 : 16)}
            textAnchor="middle"
            fill={active ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.58)'}
            fontSize={active ? 14 : 10.5}
            fontWeight={600}
            fontFamily="var(--font-mono)"
          >
            {label}
          </text>
        );
      })}

      {/* Accessible subtle title */}
      <title>{`${chord.name}: ${STRING_NAMES.map((n, i) => `${n}${chord.fretNumbers[i] ?? 'x'}`).join(' ')}`}</title>
    </svg>
  );
}

export function ChordFlowGame({
  pool,
  voiceEnabled,
  sensitivity,
  onChangeSensitivity,
  onMarkMastered,
  onChangeLevel,
  onExit,
}: ChordFlowGameProps) {
  const [deck, setDeck] = useState<ChordDefinition[]>(() => buildFlowDeck(pool));
  const [index, setIndex] = useState(0);
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong'; text: string } | null>(null);
  const [completed, setCompleted] = useState(false);

  const [autoListen, setAutoListen] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [heardChord, setHeardChord] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [targetMatchPct, setTargetMatchPct] = useState(0);

  const [startTs, setStartTs] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  // Stage 3 (indices 8..11): continuous smooth transition that glides while chord plays & freezes when it stops
  const [transitionProgress, setTransitionProgress] = useState(0); // 0..1 within current Stage 3 chord
  const [isGliding, setIsGliding] = useState(false);
  const [simHolding, setSimHolding] = useState(false);

  const detectorRef = useRef<ChordDetector | null>(null);
  const advancingRef = useRef(false);
  const targetMatchLiveRef = useRef(false);
  const simHoldingRef = useRef(false);
  const transitionProgRef = useRef(0);
  const currentChord = deck[index] ?? null;
  const isTransitionStage = index >= 8; // Line 1: 0..3, Line 2: 4..7, Line 3: 8..11

  simHoldingRef.current = simHolding;

  // Timer tick while playing
  useEffect(() => {
    if (startTs === null || completed) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startTs);
    }, 100);
    return () => window.clearInterval(id);
  }, [startTs, completed]);

  const stopMic = useCallback(() => {
    detectorRef.current?.stop();
    detectorRef.current = null;
    targetMatchLiveRef.current = false;
    setAutoListen(false);
    setHoldProgress(0);
    setHeardChord(null);
    setMicLevel(0);
    setTargetMatchPct(0);
    setIsGliding(false);
  }, []);

  useEffect(() => {
    return () => {
      detectorRef.current?.stop();
    };
  }, []);

  const handleCorrect = useCallback(
    (chordName: string) => {
      if (advancingRef.current || completed) return;
      advancingRef.current = true;

      if (startTs === null) setStartTs(Date.now());
      onMarkMastered(chordName);
      detectorRef.current?.pauseDetection(1100);
      playSuccessChime();
      if (voiceEnabled) speakFeedback(`${chordName}!`);

      setMatchedIndices((prev) => (prev.includes(index) ? prev : [...prev, index]));
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
      setFeedback({ type: 'correct', text: `Exact ${chordName}!` });
      setHoldProgress(1);

      window.setTimeout(() => {
        setFeedback(null);
        setHoldProgress(0);
        transitionProgRef.current = 0;
        setTransitionProgress(0);
        targetMatchLiveRef.current = false;
        setIsGliding(false);
        if (index + 1 >= deck.length) {
          setCompleted(true);
          stopMic();
        } else {
          setIndex((i) => i + 1);
        }
        advancingRef.current = false;
      }, isTransitionStage ? 260 : 620);
    },
    [completed, deck.length, index, isTransitionStage, onMarkMastered, startTs, stopMic, voiceEnabled]
  );

  const handleWrong = useCallback(
    (detected: string | null) => {
      if (advancingRef.current || completed || !currentChord) return;
      if (startTs === null) setStartTs(Date.now());
      setStreak(0);
      setWrongCount((w) => w + 1);
      setFeedback({
        type: 'wrong',
        text: detected
          ? `Heard ${detected} — play ${currentChord.name} to advance!`
          : `Not ${currentChord.name} — locked until exact chord!`,
      });
      if (voiceEnabled) speakFeedback(`Try ${currentChord.name} again`);
      window.setTimeout(() => {
        setFeedback((prev) => (prev?.type === 'wrong' ? null : prev));
      }, 1250);
    },
    [completed, currentChord, startTs, voiceEnabled]
  );

  // Keep refs fresh for detector callbacks
  const handleCorrectRef = useRef(handleCorrect);
  const handleWrongRef = useRef(handleWrong);
  const isTransitionStageRef = useRef(isTransitionStage);
  handleCorrectRef.current = handleCorrect;
  handleWrongRef.current = handleWrong;
  isTransitionStageRef.current = isTransitionStage;

  // Stage 3 smooth transition engine: glides continuously while chord plays, freezes in place when stopped
  useEffect(() => {
    if (!isTransitionStage || completed || !currentChord) {
      setIsGliding(false);
      return;
    }

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const active =
        !advancingRef.current &&
        (targetMatchLiveRef.current || simHoldingRef.current);

      if (active) {
        setIsGliding(true);
        const next = Math.min(1, transitionProgRef.current + dt * 0.72); // ~1.4s smooth glide per chord
        transitionProgRef.current = next;
        setTransitionProgress(next);

        if (next >= 1) {
          handleCorrectRef.current(currentChord.name);
        }
      } else {
        setIsGliding(false);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isTransitionStage, completed, currentChord]);

  const poolChords = useMemo(() => getChordsForPool(pool), [pool]);

  const candidatePool = useMemo(() => {
    // Detect exclusively within the selected level pool (plus all 45 on Mix-Up)
    return poolChords.map((c) => c.name);
  }, [poolChords]);

  // Update detector when chord or sensitivity changes
  useEffect(() => {
    if (detectorRef.current && currentChord) {
      detectorRef.current.updateOptions({
        targetChord: currentChord.name,
        candidatePool,
        sensitivity,
      });
    }
  }, [candidatePool, currentChord, sensitivity]);

  const toggleAutoListen = async () => {
    if (autoListen) {
      stopMic();
      return;
    }
    if (!currentChord) return;
    setMicError(null);

    const detector = new ChordDetector({
      targetChord: currentChord.name,
      candidatePool,
      sensitivity,
      holdDurationMs: 220,
      onFrame: (frame: DetectionFrame) => {
        setHoldProgress(frame.holdProgress);
        setMicLevel(frame.micLevel);
        setTargetMatchPct(frame.aboveGate ? Math.round(frame.targetSimilarity * 100) : 0);
        setHeardChord(frame.aboveGate ? frame.detectedChord : null);
        // Live match signal powers the smooth Stage 3 transition glide
        targetMatchLiveRef.current = frame.aboveGate && frame.isTargetMatch;

        // In Stages 1 & 2, confirm exact chord normally; Stage 3 advances smoothly via glide progress
        if (!isTransitionStageRef.current && frame.confirmedEvent) {
          if (frame.confirmedEvent.type === 'match') {
            handleCorrectRef.current(frame.confirmedEvent.chord);
          } else {
            handleWrongRef.current(frame.confirmedEvent.chord);
          }
        }
      },
      onError: (msg) => {
        setMicError(msg);
        setAutoListen(false);
      },
    });

    detectorRef.current = detector;
    const ok = await detector.start();
    if (ok) {
      if (startTs === null) setStartTs(Date.now());
      setAutoListen(true);
    } else {
      detectorRef.current = null;
    }
  };

  const resetGame = () => {
    stopMic();
    setDeck(buildFlowDeck(pool));
    setIndex(0);
    setMatchedIndices([]);
    setStreak(0);
    setBestStreak(0);
    setWrongCount(0);
    setFeedback(null);
    setCompleted(false);
    setStartTs(null);
    setElapsedMs(0);
    setMicError(null);
    transitionProgRef.current = 0;
    setTransitionProgress(0);
    targetMatchLiveRef.current = false;
    setIsGliding(false);
    setSimHolding(false);
  };

  const prevChord = index > 0 ? deck[index - 1] : null;
  const nextChord = index + 1 < deck.length ? deck[index + 1] : null;
  const roundSize = 4; // 3 segments of 4 chords = 12 total
  const accuracy =
    matchedIndices.length + wrongCount > 0
      ? Math.round((matchedIndices.length / (matchedIndices.length + wrongCount)) * 100)
      : 100;

  return (
    <div className="space-y-4">
      {/* Clean compact status strip (no level bar at top!) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopMic();
              onChangeLevel();
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#2b3a33] bg-[#1a2420] text-[#c6cfc8] hover:bg-[#23302a] hover:text-[#f5f1e8] transition-colors cursor-pointer"
          >
            ← Change Level
          </button>
          <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#e09145] text-[#14100a] capitalize">
            {pool === 'mixup' ? 'Mix-Up' : pool}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-[#c6cfc8]">
          <span className="px-2.5 py-1 rounded-lg bg-[#1a2420] border border-[#2b3a33]">
            Chord {Math.min(index + 1, deck.length)}/{deck.length}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#1a2420] border border-[#2b3a33]">
            {formatTime(elapsedMs)}
          </span>
        </div>
      </div>

      {/* Main Plum-Espresso Carousel Stage */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-[#5c4352] bg-gradient-to-b from-[#33222d] via-[#2b1e27] to-[#1d141a] text-[#f5f1e8] shadow-xl transition-transform ${
          feedback?.type === 'wrong' ? 'animate-flash-incorrect' : ''
        }`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 sm:px-7 pt-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold tracking-wide">
              <Zap className="w-3.5 h-3.5 text-[#f3c078]" />
              Chord Flow
            </span>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e09145]/20 border border-[#f3c078]/45 text-[#f3c078] text-xs font-bold animate-pop-in">
                <Flame className="w-3.5 h-3.5 fill-[#f3c078]" />
                {streak} streak
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              stopMic();
              onExit();
            }}
            className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center transition-colors cursor-pointer"
            title="Exit game"
            aria-label="Exit game"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Center carousel or completion view */}
        {completed ? (
          <div className="px-6 py-14 text-center flex flex-col items-center gap-5 animate-pop-in">
            <div className="w-16 h-16 rounded-2xl bg-[#e09145]/20 border border-[#f3c078]/50 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-[#f3c078]" />
            </div>
            <div>
              <h3 className="font-display text-3xl font-bold text-[#f5f1e8]">Flow Complete!</h3>
              <p className="text-sm text-[#dfd2da] mt-1">
                You nailed all {deck.length} exact chords in sequence.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 max-w-md w-full">
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#dfd2da]">Time</div>
                <div className="font-mono text-xl font-bold text-[#f3c078]">{formatTime(elapsedMs)}</div>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#dfd2da]">Accuracy</div>
                <div className="font-mono text-xl font-bold text-[#7be4a8]">{accuracy}%</div>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#dfd2da]">Best Streak</div>
                <div className="font-mono text-xl font-bold text-[#f5f1e8]">{bestStreak}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              <button
                type="button"
                onClick={() => resetGame()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#f5f1e8] text-[#2b1e27] text-sm font-bold hover:bg-[#e7dfd1] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  stopMic();
                  onChangeLevel();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e09145] text-[#14100a] text-sm font-bold hover:bg-[#f0a458] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Change Level
              </button>
            </div>
          </div>
        ) : (
          <div className="px-4 sm:px-8 pt-6 pb-8">
            {/* Live pulse indicator dot above active chord */}
            <div className="flex flex-col items-center mb-3 min-h-[44px] justify-end">
              <div
                className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                  feedback?.type === 'correct'
                    ? 'bg-[#22c55e] scale-110 shadow-[0_0_24px_rgba(34,197,94,0.85)]'
                    : feedback?.type === 'wrong'
                    ? 'bg-[#ef4444] shadow-[0_0_20px_rgba(239,68,68,0.8)]'
                    : holdProgress > 0.05
                    ? 'bg-[#e09145]'
                    : 'bg-white/65'
                }`}
                style={
                  holdProgress > 0.05 && !feedback
                    ? { transform: `scale(${1 + holdProgress * 0.22})` }
                    : undefined
                }
              >
                {feedback?.type === 'correct' ? (
                  <Check className="w-5 h-5 text-white stroke-[3]" />
                ) : feedback?.type === 'wrong' ? (
                  <X className="w-5 h-5 text-white stroke-[3]" />
                ) : autoListen ? (
                  <span
                    className="w-3.5 h-3.5 rounded-full bg-[#1d141a]/50"
                    style={{ opacity: heardChord ? 0.9 : 0.45 }}
                  />
                ) : null}
              </div>
              <div className="text-[11px] font-medium mt-2 h-4 text-center">
                {feedback ? (
                  <span
                    className={
                      feedback.type === 'correct' ? 'text-[#7be4a8] font-bold' : 'text-[#fca5a5] font-semibold'
                    }
                  >
                    {feedback.text}
                  </span>
                ) : isTransitionStage ? (
                  <span className={isGliding ? 'text-[#64c4a4] font-semibold' : 'text-[#f3c078]'}>
                    {isGliding
                      ? `Smooth glide → ${nextChord?.name ?? 'Finish'} (${Math.round(transitionProgress * 100)}%)`
                      : `Paused at ${Math.round(transitionProgress * 100)}% — play ${currentChord?.name} to glide forward`}
                  </span>
                ) : autoListen ? (
                  <span className="text-[#dfd2da]">
                    {heardChord
                      ? `Hearing: ${heardChord} · ${currentChord?.name} match ${targetMatchPct}%`
                      : `Listening for ${currentChord?.name}... (strum clearly near mic)`}
                  </span>
                ) : (
                  <span className="text-[#dfd2da]/85">
                    Play exact <strong className="text-[#f5f1e8]">{currentChord?.name}</strong> chord to unlock the next
                  </span>
                )}
              </div>
            </div>

            {/* 3-Card Carousel: Prev | Current | Next (smoothly slides in Stage 3 while playing) */}
            <div
              className="flex items-center justify-center gap-4 sm:gap-10 min-h-[285px] will-change-transform"
              style={
                isTransitionStage
                  ? {
                      transform: `translateX(${-(transitionProgress * 46).toFixed(2)}px)`,
                      transition: isGliding ? 'transform 60ms linear' : 'transform 220ms ease-out',
                    }
                  : undefined
              }
            >
              {/* Previous chord */}
              <div className="hidden sm:flex flex-col items-center w-[145px] opacity-65 transition-all">
                {prevChord ? (
                  <>
                    <div className="text-sm font-bold text-white/85 mb-2">{prevChord.name}</div>
                    <CarouselChordDiagram chord={prevChord} active={false} />
                    <div className="mt-2 w-7 h-7 rounded-full border-2 border-[#22c55e] bg-[#22c55e]/20 flex items-center justify-center">
                      <Check className="w-4 h-4 text-[#4ade80] stroke-[3]" />
                    </div>
                  </>
                ) : (
                  <div className="h-[190px]" />
                )}
              </div>

              {/* Active target chord */}
              {currentChord && (
                <div className="flex flex-col items-center">
                  <div
                    className={`px-6 py-1.5 rounded-full text-lg font-extrabold tracking-tight mb-3 shadow-md transition-colors ${
                      feedback?.type === 'correct'
                        ? 'bg-[#22c55e] text-white'
                        : feedback?.type === 'wrong'
                        ? 'bg-[#ef4444] text-white'
                        : 'bg-[#f5f1e8] text-[#2b1e27]'
                    }`}
                  >
                    {currentChord.name}
                  </div>
                  <div
                    className={`rounded-2xl p-2 transition-all border ${
                      feedback?.type === 'correct'
                        ? 'bg-[#2eb872]/15 border-[#7be4a8]/60'
                        : feedback?.type === 'wrong'
                        ? 'bg-[#e05252]/15 border-[#f87171]/60'
                        : 'bg-white/[0.04] border-white/10'
                    }`}
                  >
                    <CarouselChordDiagram chord={currentChord} active />
                  </div>
                  <p className="text-[11px] text-[#dfd2da]/90 text-center max-w-[230px] mt-2 leading-snug">
                    {currentChord.tip}
                  </p>
                </div>
              )}

              {/* Streak flame divider + Next chord */}
              <div className="hidden sm:flex items-center gap-5">
                <div className="flex flex-col items-center gap-1 w-10">
                  <Flame
                    className={`w-9 h-9 transition-all ${
                      streak >= 2
                        ? 'text-[#f3c078] fill-[#e09145] drop-shadow-[0_0_12px_rgba(224,145,69,0.75)] scale-110'
                        : 'text-white/25'
                    }`}
                  />
                  <div className="flex gap-1">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className={`w-1.5 h-1.5 rounded-full ${
                          streak > d ? 'bg-[#e09145]' : 'bg-white/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-center w-[145px] opacity-55 transition-all">
                  {nextChord ? (
                    <>
                      <div className="text-sm font-bold text-white/80 mb-2">{nextChord.name}</div>
                      <CarouselChordDiagram chord={nextChord} active={false} />
                      <div className="mt-2 h-7 text-[10px] uppercase tracking-wider text-[#dfd2da]/75 flex items-center">
                        Locked
                      </div>
                    </>
                  ) : (
                    <div className="h-[190px] flex items-center justify-center text-xs text-[#dfd2da]/75">
                      Finish!
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3-segment progress bar: First 2 = Simple Chords, Last = Smooth Transition */}
            <div className="grid grid-cols-3 gap-2.5 max-w-xl mx-auto mt-6">
              {[
                { seg: 0, label: '1 · Chords' },
                { seg: 1, label: '2 · Chords' },
                { seg: 2, label: '3 · Smooth Transition' },
              ].map(({ seg, label }) => {
                const segStart = seg * roundSize;
                const completedInSeg = Math.max(0, Math.min(roundSize, matchedIndices.length - segStart));
                const liveFraction =
                  seg === 2 && isTransitionStage && !completed
                    ? transitionProgress
                    : 0;
                const pct = Math.min(100, ((completedInSeg + liveFraction) / roundSize) * 100);
                const isActiveSeg =
                  !completed && index >= segStart && index < segStart + roundSize;

                return (
                  <div key={seg} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold tracking-wide">
                      <span
                        className={
                          isActiveSeg
                            ? seg === 2
                              ? 'text-[#64c4a4]'
                              : 'text-[#f3c078]'
                            : 'text-[#dfd2da]/60'
                        }
                      >
                        {label}
                      </span>
                      {seg === 2 && isTransitionStage && !completed && (
                        <span className={`font-mono ${isGliding ? 'text-[#64c4a4]' : 'text-[#f3c078]'}`}>
                          {isGliding ? 'Gliding' : 'Hold'}
                        </span>
                      )}
                    </div>
                    <div className="h-2.5 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          seg === 2
                            ? 'bg-gradient-to-r from-[#64c4a4] to-[#7be4a8] transition-[width] duration-75 ease-linear'
                            : 'bg-[#f3c078] transition-all duration-400'
                        } ${seg === 2 && isGliding ? 'shadow-[0_0_12px_rgba(100,196,164,0.85)]' : ''}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Controls */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/12">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAutoListen}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    autoListen
                      ? 'bg-[#2eb872] text-[#0b1f15] shadow-[0_0_16px_rgba(46,184,114,0.45)]'
                      : 'bg-white/15 hover:bg-white/25 text-[#f5f1e8]'
                  }`}
                >
                  {autoListen ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  {autoListen ? 'Auto: Listening' : 'Auto (Start Mic)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!currentChord) return;
                    detectorRef.current?.pauseDetection(1500);
                    playChordPreview(currentChord.name);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#f5f1e8] transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#f3c078]" />
                  Hear Chord
                </button>

                <button
                  type="button"
                  onClick={() => resetGame()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#f5f1e8] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Shuffle
                </button>
              </div>

              {/* No-Mic test controls */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#dfd2da]/75">No mic?</span>
                {isTransitionStage ? (
                  <button
                    type="button"
                    onPointerDown={() => {
                      if (startTs === null) setStartTs(Date.now());
                      setSimHolding(true);
                    }}
                    onPointerUp={() => setSimHolding(false)}
                    onPointerLeave={() => setSimHolding(false)}
                    onPointerCancel={() => setSimHolding(false)}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer select-none transition-colors ${
                      simHolding
                        ? 'bg-[#64c4a4] border-[#7be4a8] text-[#0c1f19]'
                        : 'bg-[#64c4a4]/20 border-[#64c4a4]/50 text-[#b4f2cc] hover:bg-[#64c4a4]/35'
                    }`}
                  >
                    {simHolding ? 'Gliding… (Release to Pause)' : 'Hold to Glide'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => currentChord && handleCorrect(currentChord.name)}
                      className="px-3 py-1.5 rounded-lg bg-[#2eb872]/20 border border-[#7be4a8]/45 text-[#b4f2cc] hover:bg-[#2eb872]/35 text-[11px] font-semibold cursor-pointer"
                    >
                      Simulate Correct
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const other = poolChords.find((c) => c.name !== currentChord?.name);
                        handleWrong(other?.name ?? null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#e05252]/20 border border-[#f87171]/45 text-[#fecaca] hover:bg-[#e05252]/35 text-[11px] font-semibold cursor-pointer"
                    >
                      Simulate Wrong
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Mic sensitivity, live level meter & error notice */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#dfd2da]/85">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span>Mic sensitivity:</span>
                  <input
                    type="range"
                    min={0.2}
                    max={0.95}
                    step={0.05}
                    value={sensitivity}
                    onChange={(e) => onChangeSensitivity(Number(e.target.value))}
                    className="w-28 accent-[#e09145]"
                  />
                  <span className="font-mono">{Math.round(sensitivity * 100)}%</span>
                </div>
                {autoListen && (
                  <div className="flex items-center gap-1.5">
                    <span>Mic level:</span>
                    <div className="w-24 h-2 rounded-full bg-white/15 overflow-hidden">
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
              <span>
                Tip: In Guitarlab, {CHORD_MAP[currentChord?.name ?? 'C']?.soundDescription}
              </span>
            </div>

            {micError && (
              <div className="mt-3 rounded-xl bg-[#e05252]/20 border border-[#f87171]/45 px-4 py-2 text-xs text-[#fecaca]">
                {micError}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Helper note showing current chord level */}
      <div className="text-xs text-[#c6cfc8] flex flex-wrap items-center justify-between gap-2">
        <span>
          Pool:{' '}
          <strong className="text-[#f5f1e8]">
            {pool === 'mixup'
              ? 'Mix-Up (All 45 chords — Beginner, Intermediate & Advanced)'
              : `${LEVELS.find((l) => l.id === pool)?.label} (${poolChords.length} chords only)`}
          </strong>{' '}
          · Strictly locked until you play the exact target chord.
        </span>
        <span className="font-mono">Wrong attempts: {wrongCount}</span>
      </div>
    </div>
  );
}
