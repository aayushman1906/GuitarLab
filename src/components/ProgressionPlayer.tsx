import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Trophy,
  Bug,
  Sparkles,
  AlertCircle,
  Sliders,
} from 'lucide-react';
import { CHORD_MAP } from '../data/chords';
import { ChordDetector, type DetectionFrame } from '../audio/chordDetector';
import {
  playChordPreview,
  playMetronomeClick,
  playSuccessChime,
  speakFeedback,
} from '../audio/chordSynth';
import { FretboardSVG } from './FretboardSVG';
import { ChromagramBar } from './ChromagramBar';

export interface ProgressionItem {
  chord: string;
  section?: string;
  beats?: number;
}

interface ProgressionPlayerProps {
  title: string;
  subtitle?: string;
  items: ProgressionItem[];
  defaultBpm?: number;
  voiceEnabled: boolean;
  sensitivity: number;
  onChangeSensitivity: (val: number) => void;
  onMarkMastered?: (chordName: string) => void;
}

const EMPTY_CHROMA = new Array(12).fill(0);

export function ProgressionPlayer({
  title,
  subtitle,
  items,
  defaultBpm = 75,
  voiceEnabled,
  sensitivity,
  onChangeSensitivity,
  onMarkMastered,
}: ProgressionPlayerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<Set<number>>(new Set());
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const [bpm, setBpm] = useState(defaultBpm);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [clickAudio, setClickAudio] = useState(true);
  const [currentBeat, setCurrentBeat] = useState(0); // 1..4

  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [chroma, setChroma] = useState<number[]>(EMPTY_CHROMA);
  const [holdProgress, setHoldProgress] = useState(0);
  const [detectedLive, setDetectedLive] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  const detectorRef = useRef<ChordDetector | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIdxRef = useRef(activeIndex);
  const itemsRef = useRef(items);
  const finishedRef = useRef(finished);
  const voiceRef = useRef(voiceEnabled);
  const beatRef = useRef(0);

  activeIdxRef.current = activeIndex;
  itemsRef.current = items;
  finishedRef.current = finished;
  voiceRef.current = voiceEnabled;

  // Unique chords in this progression for focused simulate choices
  const uniqueChords = useMemo(
    () => Array.from(new Set(items.map((i) => i.chord).filter((c) => Boolean(CHORD_MAP[c])))),
    [items]
  );

  // Reset state whenever the progression itself changes
  const itemsKey = useMemo(
    () => `${title}|${items.map((i) => `${i.chord}:${i.beats ?? 4}`).join(',')}`,
    [title, items]
  );

  const resetRun = useCallback(() => {
    setActiveIndex(0);
    setCompletedIndices(new Set());
    setWrongIndex(null);
    setAttempts(0);
    setWrongCount(0);
    setFinished(false);
    setFeedbackMsg(null);
    setHoldProgress(0);
    detectorRef.current?.resetHold();
  }, []);

  useEffect(() => {
    resetRun();
    setBpm(defaultBpm);
  }, [itemsKey, defaultBpm, resetRun]);

  const currentItem = items[activeIndex];
  const currentChordDef = currentItem ? CHORD_MAP[currentItem.chord] : undefined;

  // Update detector target chord whenever active index changes
  useEffect(() => {
    detectorRef.current?.updateOptions({
      targetChord: finished ? null : currentItem?.chord ?? null,
      candidatePool: undefined, // detect against all 45 so wrong chords are accurately named
      sensitivity,
    });
  }, [currentItem?.chord, finished, sensitivity]);

  // Keep active chord card smoothly in view
  useEffect(() => {
    const el = cardRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeIndex]);

  // Metronome interval
  useEffect(() => {
    if (!metronomeOn) {
      setCurrentBeat(0);
      beatRef.current = 0;
      return;
    }
    const beatsInBar = currentItem?.beats ?? 4;
    const intervalMs = Math.max(250, Math.round(60000 / bpm));

    const tick = () => {
      const next = (beatRef.current % beatsInBar) + 1;
      beatRef.current = next;
      setCurrentBeat(next);
      if (clickAudio) {
        playMetronomeClick(next === 1);
      }
    };

    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(id);
  }, [metronomeOn, bpm, clickAudio, currentItem?.beats]);

  // Clean up detector on unmount
  useEffect(() => {
    return () => {
      detectorRef.current?.stop();
      detectorRef.current = null;
    };
  }, []);

  const handleCorrectHit = useCallback(
    (chordName: string) => {
      if (finishedRef.current) return;
      const idx = activeIdxRef.current;
      const total = itemsRef.current.length;

      // Always pause & clear buffer so repeated consecutive chords (e.g. A -> A) never double-fire
      detectorRef.current?.pauseDetection(700);

      setAttempts((a) => a + 1);
      setWrongIndex(null);
      setCompletedIndices((prev) => {
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
      setFeedbackMsg({ type: 'ok', text: `Nice ${chordName}!` });
      onMarkMastered?.(chordName);

      if (idx + 1 >= total) {
        setFinished(true);
        setMetronomeOn(false);
        playSuccessChime();
        if (voiceRef.current) speakFeedback('Progression complete! Great playing.');
      } else {
        const nextChord = itemsRef.current[idx + 1]?.chord;
        setActiveIndex(idx + 1);
        if (voiceRef.current && nextChord) {
          speakFeedback(`Good ${chordName}`);
        }
      }
    },
    [onMarkMastered]
  );

  const handleWrongHit = useCallback((expected: string, heard: string) => {
    if (finishedRef.current) return;
    const idx = activeIdxRef.current;
    setAttempts((a) => a + 1);
    setWrongCount((w) => w + 1);
    setWrongIndex(idx);
    setFeedbackMsg({
      type: 'err',
      text: `Heard ${heard} — stay on ${expected} and try again`,
    });
    window.setTimeout(() => {
      setWrongIndex((curr) => (curr === idx ? null : curr));
    }, 650);
  }, []);

  const handleFrame = useCallback(
    (frame: DetectionFrame) => {
      setChroma(frame.chroma);
      setHoldProgress(frame.holdProgress);
      setDetectedLive(frame.detectedChord);

      if (frame.confirmedEvent && !finishedRef.current) {
        const expected = itemsRef.current[activeIdxRef.current]?.chord;
        if (!expected) return;
        if (frame.confirmedEvent.type === 'match') {
          handleCorrectHit(expected);
        } else {
          handleWrongHit(expected, frame.confirmedEvent.chord);
        }
      }
    },
    [handleCorrectHit, handleWrongHit]
  );

  const toggleListening = async () => {
    if (isListening) {
      detectorRef.current?.stop();
      detectorRef.current = null;
      setIsListening(false);
      setChroma(EMPTY_CHROMA);
      setHoldProgress(0);
      setDetectedLive(null);
      return;
    }

    setMicError(null);
    const detector = new ChordDetector({
      targetChord: finished ? null : currentItem?.chord ?? null,
      sensitivity,
      holdDurationMs: 360,
      onFrame: handleFrame,
      onError: (msg) => {
        setMicError(msg);
        setIsListening(false);
      },
    });
    detectorRef.current = detector;
    const ok = await detector.start();
    setIsListening(ok);
  };

  const simulateWrong = () => {
    if (!currentItem) return;
    const others = uniqueChords.filter((c) => c !== currentItem.chord);
    const fallback = ['C', 'G', 'D', 'Am', 'Em'].filter((c) => c !== currentItem.chord);
    const pool = others.length > 0 ? others : fallback;
    const heard = pool[Math.floor(Math.random() * pool.length)] ?? 'Em';
    handleWrongHit(currentItem.chord, heard);
  };

  const accuracy =
    attempts > 0 ? Math.round(((attempts - wrongCount) / attempts) * 100) : 100;
  const beatsForCurrent = currentItem?.beats ?? 4;
  const progressPct = items.length > 0 ? Math.round((completedIndices.size / items.length) * 100) : 0;

  return (
    <div className="rounded-2xl bg-[#1a2420] border border-[#2b3a33] shadow-sm overflow-hidden">
      {/* Header & metronome controls */}
      <div className="p-4 sm:p-5 bg-[#141c18] border-b border-[#2b3a33] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-bold text-[#f5f1e8]">{title}</h3>
          {subtitle && <p className="text-sm text-[#c6cfc8] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Metronome box */}
          <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#1a2420] border border-[#2b3a33]">
            <button
              type="button"
              onClick={() => setMetronomeOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                metronomeOn
                  ? 'bg-[#e09145] text-[#14100a]'
                  : 'bg-[#121916] text-[#f5f1e8] hover:bg-[#23302a]'
              }`}
              title="Start/stop metronome"
            >
              {metronomeOn ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              Beat
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: beatsForCurrent }).map((_, b) => {
                const isActive = currentBeat === b + 1;
                return (
                  <span
                    key={b}
                    className={`w-3.5 h-3.5 rounded-full transition-transform ${
                      isActive
                        ? b === 0
                          ? 'bg-[#f3c078] shadow-[0_0_8px_rgba(243,192,120,0.75)] animate-beat-pulse'
                          : 'bg-[#64c4a4] animate-beat-pulse'
                        : 'bg-[#2b3a33]'
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex items-center gap-1.5 pl-1 border-l border-[#2b3a33]">
              <button
                type="button"
                onClick={() => setBpm((v) => Math.max(40, v - 5))}
                className="w-6 h-6 rounded-md bg-[#121916] hover:bg-[#23302a] text-[#f5f1e8] font-bold text-xs cursor-pointer"
                aria-label="Decrease BPM"
              >
                −
              </button>
              <span className="font-mono text-xs font-bold text-[#f5f1e8] w-14 text-center">
                {bpm} BPM
              </span>
              <button
                type="button"
                onClick={() => setBpm((v) => Math.min(160, v + 5))}
                className="w-6 h-6 rounded-md bg-[#121916] hover:bg-[#23302a] text-[#f5f1e8] font-bold text-xs cursor-pointer"
                aria-label="Increase BPM"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => setClickAudio((v) => !v)}
              className="text-[#c6cfc8] hover:text-[#f5f1e8] p-1 cursor-pointer"
              title={clickAudio ? 'Mute metronome click' : 'Unmute metronome click'}
              aria-label="Toggle metronome click sound"
            >
              {clickAudio ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={resetRun}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#2b3a33] bg-[#1a2420] text-[#c6cfc8] hover:bg-[#23302a] hover:text-[#f5f1e8] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={toggleListening}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm ${
              isListening
                ? 'bg-[#e05252] hover:bg-[#c84343] text-white'
                : 'bg-[#e09145] hover:bg-[#f0a458] text-[#14100a]'
            }`}
          >
            {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {isListening ? 'Stop Mic' : 'Start Listening'}
          </button>
        </div>
      </div>

      {/* Progress strip */}
      <div className="h-1.5 bg-[#121916]">
        <div
          className="h-full bg-gradient-to-r from-[#e09145] to-[#2eb872] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Completion celebration */}
        {finished && (
          <div className="rounded-2xl bg-[#0f2a1f] border-2 border-[#2eb872] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#2eb872] text-[#0b1f15] flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-display text-xl font-bold text-[#f5f1e8]">
                  Progression Complete!
                </h4>
                <p className="text-sm text-[#b4f2cc] mt-0.5">
                  Accuracy: <strong>{accuracy}%</strong> ({completedIndices.size} chords played ·{' '}
                  {wrongCount} {wrongCount === 1 ? 'retry' : 'retries'})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetRun}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2eb872] hover:bg-[#38cf82] text-[#0b1f15] font-bold text-sm cursor-pointer shrink-0 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Loop Again
            </button>
          </div>
        )}

        {/* Horizontal row of chord cards */}
        <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 snap-x">
          {items.map((item, idx) => {
            const isCompleted = completedIndices.has(idx);
            const isActive = !finished && idx === activeIndex;
            const isWrong = wrongIndex === idx;
            const prevSection = idx > 0 ? items[idx - 1].section : undefined;
            const showSectionTag = item.section && item.section !== prevSection;

            return (
              <div key={`${item.chord}-${idx}`} className="flex flex-col shrink-0 snap-center">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#f3c078] h-4 leading-4 pl-1 truncate max-w-[100px]">
                  {showSectionTag ? item.section : ''}
                </span>
                <button
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (!finished) setActiveIndex(idx);
                    detectorRef.current?.pauseDetection(1500);
                    playChordPreview(item.chord);
                  }}
                  className={`relative min-w-[82px] sm:min-w-[92px] px-3 py-3.5 rounded-xl border-2 transition-all text-center cursor-pointer ${
                    isWrong
                      ? 'bg-[#2f1618] border-[#e05252] animate-flash-incorrect'
                      : isActive
                      ? 'bg-[#2b2117] border-[#e09145] shadow-md ring-2 ring-[#e09145]/35 -translate-y-0.5'
                      : isCompleted
                      ? 'bg-[#0f2a1f] border-[#2eb872]'
                      : 'bg-[#121916] border-[#2b3a33] hover:border-[#e09145]/70'
                  }`}
                >
                  {/* Status badge */}
                  {(isCompleted || isWrong) && (
                    <span
                      className={`absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center shadow-sm ${
                        isWrong ? 'bg-[#e05252] text-white' : 'bg-[#2eb872] text-[#0b1f15]'
                      }`}
                    >
                      {isWrong ? (
                        <X className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      )}
                    </span>
                  )}

                  <div className="font-display text-lg font-bold text-[#f5f1e8] leading-tight">
                    {item.chord}
                  </div>
                  <div className="font-mono text-[10px] text-[#c6cfc8] mt-1">
                    {CHORD_MAP[item.chord]?.frets ?? ''}
                  </div>
                  {item.beats && item.beats !== 4 && (
                    <span className="mt-1 inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#23302a] text-[#f3c078]">
                      {item.beats} beats
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Active chord guide + feedback */}
        {!finished && currentChordDef && (
          <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 items-center rounded-xl bg-[#121916] border border-[#2b3a33] p-4">
            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="bg-[#1a2420] rounded-xl border border-[#2b3a33] p-2">
                <FretboardSVG chord={currentChordDef} size="sm" showFingers showStringNames />
              </div>
              <div className="min-w-[130px]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f3c078]">
                  Play Now ({activeIndex + 1}/{items.length})
                </span>
                <div className="font-display text-3xl font-bold text-[#f5f1e8] leading-tight">
                  {currentChordDef.name}
                </div>
                <div className="font-mono text-xs font-semibold text-[#c6cfc8] mt-0.5">
                  {currentChordDef.frets}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    detectorRef.current?.pauseDetection(1500);
                    playChordPreview(currentChordDef.name);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#23302a] hover:bg-[#2d3e36] text-[#f5f1e8] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#f3c078]" />
                  Hear {currentChordDef.name}
                </button>
              </div>
            </div>

            <div className="space-y-2.5 min-w-0">
              {feedbackMsg && (
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    feedbackMsg.type === 'ok'
                      ? 'bg-[#0f2a1f] border-[#2eb872]/55 text-[#7be4a8]'
                      : 'bg-[#2f1618] border-[#e05252]/55 text-[#fca5a5]'
                  }`}
                >
                  {feedbackMsg.type === 'ok' ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : (
                    <X className="w-3.5 h-3.5 stroke-[3]" />
                  )}
                  {feedbackMsg.text}
                </div>
              )}

              {micError && (
                <div className="flex items-start gap-2 rounded-lg bg-[#2f1618] border border-[#e05252]/55 p-2.5 text-xs text-[#fecaca]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
                  <span>{micError}</span>
                </div>
              )}

              {isListening && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#c6cfc8]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#2eb872] animate-pulse" />
                      {detectedLive ? `Hearing ${detectedLive}` : 'Listening for strum…'}
                    </span>
                    <span className="font-mono">{Math.round(holdProgress * 100)}% hold</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#2b3a33] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#e09145] transition-all duration-75"
                      style={{ width: `${Math.round(holdProgress * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              <ChromagramBar
                chroma={chroma}
                targetPitchClasses={currentChordDef.pitchClasses}
                active={isListening}
              />
            </div>
          </div>
        )}

        {/* Footer controls: sensitivity + simulate debug toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDebug((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8fa098] hover:text-[#f5f1e8] cursor-pointer transition-colors"
            >
              <Bug className="w-3.5 h-3.5" />
              {showDebug ? 'Hide Simulate' : 'Simulate Play'}
            </button>
            {showDebug && !finished && currentItem && (
              <div className="flex items-center gap-1.5 animate-pop-in">
                <button
                  type="button"
                  onClick={() => handleCorrectHit(currentItem.chord)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#0f2a1f] hover:bg-[#194231] text-[#7be4a8] border border-[#2eb872]/60 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  Correct ({currentItem.chord})
                </button>
                <button
                  type="button"
                  onClick={simulateWrong}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#2f1618] hover:bg-[#462124] text-[#fca5a5] border border-[#e05252]/55 cursor-pointer transition-colors"
                >
                  Wrong
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Sliders className="w-3.5 h-3.5 text-[#f3c078]" />
            <span className="text-xs text-[#c6cfc8]">Sensitivity</span>
            <input
              type="range"
              min={0.15}
              max={0.95}
              step={0.05}
              value={sensitivity}
              onChange={(e) => onChangeSensitivity(Number(e.target.value))}
              className="studio-slider w-24"
              aria-label="Microphone sensitivity"
            />
            <span className="font-mono text-xs text-[#f5f1e8] w-8">
              {Math.round(sensitivity * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
