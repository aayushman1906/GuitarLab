import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Sliders,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  AlertCircle,
  Bug,
} from 'lucide-react';
import { CHORD_MAP, LEVEL_BADGE_COLORS, type ChordDefinition } from '../data/chords';
import { ChordDetector, type DetectionFrame } from '../audio/chordDetector';
import { playChordPreview, playSuccessChime, speakFeedback } from '../audio/chordSynth';
import { FretboardSVG } from './FretboardSVG';
import { ChromagramBar } from './ChromagramBar';

interface ChordPracticeModalProps {
  chord: ChordDefinition;
  chordList: ChordDefinition[];
  isMastered: boolean;
  voiceEnabled: boolean;
  sensitivity: number;
  onToggleVoice: () => void;
  onChangeSensitivity: (val: number) => void;
  onMarkMastered: (chordName: string) => void;
  onSelectChord: (chord: ChordDefinition) => void;
  onClose: () => void;
}

type FeedbackState =
  | { type: 'idle' }
  | { type: 'correct'; message: string; confidence: number }
  | { type: 'incorrect'; message: string; detected: string; confidence: number };

const EMPTY_CHROMA = new Array(12).fill(0);

export function ChordPracticeModal({
  chord,
  chordList,
  isMastered,
  voiceEnabled,
  sensitivity,
  onToggleVoice,
  onChangeSensitivity,
  onMarkMastered,
  onSelectChord,
  onClose,
}: ChordPracticeModalProps) {
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [showMicHint, setShowMicHint] = useState(true);
  const [showDebug, setShowDebug] = useState(false);
  const [chroma, setChroma] = useState<number[]>(EMPTY_CHROMA);
  const [micLevel, setMicLevel] = useState(0);
  const [detectedLive, setDetectedLive] = useState<string | null>(null);
  const [targetSim, setTargetSim] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState>({ type: 'idle' });
  const [flashClass, setFlashClass] = useState('');

  const detectorRef = useRef<ChordDetector | null>(null);
  const chordNameRef = useRef(chord.name);
  const voiceRef = useRef(voiceEnabled);

  chordNameRef.current = chord.name;
  voiceRef.current = voiceEnabled;

  const triggerCorrect = useCallback(
    (chordName: string, confidence: number) => {
      const msg = `Your ${chordName} chord is good!`;
      setFeedback({ type: 'correct', message: msg, confidence });
      setFlashClass('animate-flash-correct border-[#2eb872]');
      onMarkMastered(chordName);
      playSuccessChime();
      if (voiceRef.current) speakFeedback(msg);
      window.setTimeout(() => setFlashClass(''), 900);
    },
    [onMarkMastered]
  );

  const triggerIncorrect = useCallback((targetName: string, detected: string, confidence: number) => {
    const msg = `Heard ${detected} — try adjusting for ${targetName}`;
    setFeedback({ type: 'incorrect', message: msg, detected, confidence });
    setFlashClass('animate-flash-incorrect border-[#e05252]');
    if (voiceRef.current) speakFeedback(`Heard ${detected}. Try adjusting for ${targetName}.`);
    window.setTimeout(() => setFlashClass(''), 550);
  }, []);

  const handleFrame = useCallback(
    (frame: DetectionFrame) => {
      setChroma(frame.chroma);
      setMicLevel(frame.micLevel);
      setDetectedLive(frame.detectedChord);
      setTargetSim(frame.targetSimilarity);
      setHoldProgress(frame.holdProgress);

      if (frame.confirmedEvent) {
        const target = chordNameRef.current;
        if (frame.confirmedEvent.type === 'match') {
          triggerCorrect(target, frame.confirmedEvent.confidence);
        } else {
          triggerIncorrect(target, frame.confirmedEvent.chord, frame.confirmedEvent.confidence);
        }
      }
    },
    [triggerCorrect, triggerIncorrect]
  );

  // Clean up detector on unmount
  useEffect(() => {
    return () => {
      detectorRef.current?.stop();
      detectorRef.current = null;
    };
  }, []);

  // Reset feedback & update detector target whenever chord changes
  useEffect(() => {
    setFeedback({ type: 'idle' });
    setHoldProgress(0);
    setDetectedLive(null);
    setTargetSim(0);
    setFlashClass('');
    detectorRef.current?.updateOptions({ targetChord: chord.name });
  }, [chord.name]);

  // Keep detector sensitivity in sync
  useEffect(() => {
    detectorRef.current?.updateOptions({ sensitivity });
  }, [sensitivity]);

  // Escape key closes modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleListening = async () => {
    if (isListening) {
      detectorRef.current?.stop();
      detectorRef.current = null;
      setIsListening(false);
      setChroma(EMPTY_CHROMA);
      setMicLevel(0);
      setHoldProgress(0);
      setDetectedLive(null);
      return;
    }

    setMicError(null);
    setShowMicHint(false);
    const detector = new ChordDetector({
      targetChord: chord.name,
      sensitivity,
      holdDurationMs: 380,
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
    const wrongCandidates = ['C', 'G', 'D', 'Am', 'Em', 'F', 'E7'].filter((c) => c !== chord.name);
    const picked = wrongCandidates[Math.floor(Math.random() * wrongCandidates.length)] ?? 'Em';
    if (CHORD_MAP[picked]) {
      triggerIncorrect(chord.name, picked, 0.78);
    }
  };

  const currentIdx = chordList.findIndex((c) => c.name === chord.name);
  const prevChord = currentIdx > 0 ? chordList[currentIdx - 1] : null;
  const nextChord = currentIdx >= 0 && currentIdx < chordList.length - 1 ? chordList[currentIdx + 1] : null;
  const badge = LEVEL_BADGE_COLORS[chord.level];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#070b09]/75 backdrop-blur-[4px] overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Practice ${chord.name} chord`}
    >
      <div
        className={`relative w-full max-w-3xl rounded-2xl bg-[#1a2420] border-2 border-[#2b3a33] shadow-2xl transition-colors my-auto ${flashClass}`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2b3a33]">
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${badge.bg} ${badge.text} ${badge.border}`}>
              {chord.level}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f1e8] leading-none">
              {chord.name}
            </h2>
            <span className="font-mono text-sm font-semibold px-2.5 py-1 rounded-lg bg-[#121916] text-[#f3c078] border border-[#2b3a33]">
              {chord.frets}
            </span>
            {isMastered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#122a20] text-[#7be4a8] border border-[#2eb872]/50">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Mastered
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close practice modal"
            className="p-2 rounded-lg text-[#c6cfc8] hover:text-[#f5f1e8] hover:bg-[#121916] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 items-start">
            {/* Diagram column */}
            <div className="flex flex-col items-center rounded-xl bg-[#121916] border border-[#2b3a33] p-4">
              <FretboardSVG chord={chord} size="lg" showFingers showStringNames />
              <div className="mt-2 flex items-center gap-4 text-[11px] text-[#c6cfc8]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e09145]" /> Root
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f5f1e8]" /> Chord Tone
                </span>
                <span className="font-mono">1–4 = Finger</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  detectorRef.current?.pauseDetection(1500);
                  playChordPreview(chord.name);
                }}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#23302a] hover:bg-[#2d3e36] text-[#f5f1e8] font-semibold text-sm transition-colors cursor-pointer border border-[#3a4d44]"
              >
                <Volume2 className="w-4 h-4 text-[#f3c078]" />
                Hear Chord
              </button>
            </div>

            {/* Coaching & detection column */}
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-[#f5f1e8]">{chord.soundDescription}</p>
                <div className="mt-2.5 rounded-xl bg-[#2b2117]/75 border border-[#6b4a2a] p-3.5 text-sm text-[#e7dfd1] leading-relaxed">
                  <span className="font-semibold text-[#f3c078] block mb-0.5 text-xs uppercase tracking-wider">
                    Finger Placement Tip
                  </span>
                  {chord.tip}
                </div>
              </div>

              {/* Feedback banner */}
              {feedback.type !== 'idle' && (
                <div
                  className={`rounded-xl p-4 border-2 flex items-center gap-3 animate-pop-in ${
                    feedback.type === 'correct'
                      ? 'bg-[#0f2a1f] border-[#2eb872] text-[#b4f2cc]'
                      : 'bg-[#2f1618] border-[#e05252] text-[#fecaca]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold ${
                      feedback.type === 'correct'
                        ? 'bg-[#2eb872] text-[#0b1f15]'
                        : 'bg-[#e05252] text-white'
                    }`}
                  >
                    {feedback.type === 'correct' ? (
                      <Check className="w-6 h-6 stroke-[3]" />
                    ) : (
                      <X className="w-6 h-6 stroke-[3]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-base leading-tight text-[#f5f1e8]">
                      {feedback.message}
                    </p>
                    <p className="text-xs mt-0.5 opacity-90">
                      Match confidence: {Math.round(feedback.confidence * 100)}%
                      {feedback.type === 'correct' ? ' · Marked as mastered' : ' · Strum clearly and try again'}
                    </p>
                  </div>
                </div>
              )}

              {/* Primary mic controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`flex-1 min-w-[190px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer shadow-sm ${
                    isListening
                      ? 'bg-[#e05252] hover:bg-[#c84343] text-white'
                      : 'bg-[#e09145] hover:bg-[#f0a458] text-[#14100a]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      Stop Listening
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      Start Listening
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleVoice}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    voiceEnabled
                      ? 'bg-[#173028] border-[#2f6e59] text-[#64c4a4]'
                      : 'bg-[#121916] border-[#2b3a33] text-[#c6cfc8] hover:text-[#f5f1e8]'
                  }`}
                  title="Toggle spoken feedback via Web Speech API"
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  Voice {voiceEnabled ? 'On' : 'Off'}
                </button>
              </div>

              {/* Inline mic instructions */}
              {showMicHint && !isListening && !micError && (
                <p className="text-xs text-[#c6cfc8] leading-relaxed">
                  Click <strong>Start Listening</strong> and allow microphone access in your browser. All audio is processed locally in your browser with the Web Audio API—nothing is uploaded. Hold your strum steadily for ~0.4 seconds to confirm.
                </p>
              )}

              {/* Mic error banner */}
              {micError && (
                <div className="flex items-start gap-2.5 rounded-xl bg-[#2f1618] border border-[#e05252]/60 p-3 text-xs text-[#fecaca]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
                  <span>{micError}</span>
                </div>
              )}

              {/* Sensitivity & live status */}
              <div className="rounded-xl bg-[#121916] border border-[#2b3a33] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="modal-sensitivity"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e7dfd1]"
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#f3c078]" />
                    Mic Sensitivity
                  </label>
                  <span className="font-mono text-xs text-[#c6cfc8]">
                    {Math.round(sensitivity * 100)}%
                  </span>
                </div>
                <input
                  id="modal-sensitivity"
                  type="range"
                  min={0.15}
                  max={0.95}
                  step={0.05}
                  value={sensitivity}
                  onChange={(e) => onChangeSensitivity(Number(e.target.value))}
                  className="studio-slider w-full"
                />

                {isListening && (
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#c6cfc8] inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#2eb872] animate-pulse" />
                        Input level: {Math.round(micLevel * 100)}%
                      </span>
                      <span className="font-mono font-semibold text-[#f5f1e8]">
                        {detectedLive
                          ? `Hearing ${detectedLive} (${Math.round(targetSim * 100)}% fit)`
                          : 'Listening for chord…'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#2b3a33] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#e09145] transition-all duration-75"
                        style={{ width: `${Math.round(holdProgress * 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-[#8fa098]">
                      <span>Hold confirmation (~380 ms)</span>
                      <span>{Math.round(holdProgress * 100)}%</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Live chromagram */}
              <ChromagramBar
                chroma={chroma}
                targetPitchClasses={chord.pitchClasses}
                active={isListening}
              />
            </div>
          </div>

          {/* Subtle debug / simulate bar */}
          <div className="pt-3 border-t border-[#2b3a33] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDebug((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8fa098] hover:text-[#f5f1e8] transition-colors cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5" />
                {showDebug ? 'Hide Simulate Play' : 'No mic? Simulate Play'}
              </button>
              {showDebug && (
                <div className="flex items-center gap-2 animate-pop-in">
                  <button
                    type="button"
                    onClick={() => triggerCorrect(chord.name, 0.94)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#0f2a1f] hover:bg-[#194231] text-[#7be4a8] border border-[#2eb872]/60 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    Simulate Correct
                  </button>
                  <button
                    type="button"
                    onClick={simulateWrong}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#2f1618] hover:bg-[#462124] text-[#fca5a5] border border-[#e05252]/55 cursor-pointer transition-colors"
                  >
                    Simulate Wrong
                  </button>
                </div>
              )}
            </div>

            {/* Prev / Next chord navigation */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevChord}
                onClick={() => prevChord && onSelectChord(prevChord)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#2b3a33] text-[#f5f1e8] hover:bg-[#121916] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {prevChord ? prevChord.name : 'Prev'}
              </button>
              <button
                type="button"
                disabled={!nextChord}
                onClick={() => nextChord && onSelectChord(nextChord)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#2b3a33] text-[#f5f1e8] hover:bg-[#121916] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                {nextChord ? nextChord.name : 'Next'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
