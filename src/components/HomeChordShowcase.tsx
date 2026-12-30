import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Pause, Play, Volume2, Sparkles } from 'lucide-react';
import { CHORD_MAP, STRING_NAMES, type ViewId } from '../data/chords';
import { playChordPreview } from '../audio/chordSynth';
import { SpotlightCard } from './SpotlightCard';

const SHOWCASE_SEQUENCE = ['C', 'Am', 'Dm', 'G7', 'Cmaj7', 'Em7'] as const;

interface FingerPos {
  finger: number;
  stringIdx: number;
  fret: number;
}

function getFingerPositions(chordName: string): FingerPos[] {
  const def = CHORD_MAP[chordName];
  if (!def) return [];
  const positions: FingerPos[] = [];
  def.fretNumbers.forEach((fret, sIdx) => {
    const finger = def.fingers[sIdx];
    if (fret !== null && fret > 0 && finger !== null && finger >= 1 && finger <= 4) {
      positions.push({ finger, stringIdx: sIdx, fret });
    }
  });
  return positions;
}

interface HomeChordShowcaseProps {
  onNavigate: (view: ViewId) => void;
}

export function HomeChordShowcase({ onNavigate }: HomeChordShowcaseProps) {
  const [idx, setIdx] = useState(0);
  const [prevName, setPrevName] = useState<string>(SHOWCASE_SEQUENCE[0]);
  const [autoPlay, setAutoPlay] = useState(true);

  const currentName = SHOWCASE_SEQUENCE[idx];
  const currentChord = CHORD_MAP[currentName];

  const selectIndex = (nextIdx: number, playAudio = false) => {
    if (nextIdx === idx && !playAudio) return;
    setPrevName(SHOWCASE_SEQUENCE[idx]);
    setIdx(nextIdx);
    if (playAudio) playChordPreview(SHOWCASE_SEQUENCE[nextIdx]);
  };

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setIdx((prev) => {
        setPrevName(SHOWCASE_SEQUENCE[prev]);
        return (prev + 1) % SHOWCASE_SEQUENCE.length;
      });
    }, 3100);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const activePositions = useMemo(() => getFingerPositions(currentName), [currentName]);
  const prevPositions = useMemo(() => getFingerPositions(prevName), [prevName]);

  // Detect anchor fingers (same finger staying on same string & fret!)
  const anchorSet = useMemo(() => {
    const set = new Set<number>();
    if (prevName === currentName) return set;
    for (const p of activePositions) {
      if (
        prevPositions.some(
          (old) => old.finger === p.finger && old.stringIdx === p.stringIdx && old.fret === p.fret
        )
      ) {
        set.add(p.finger);
      }
    }
    return set;
  }, [activePositions, prevPositions, currentName, prevName]);

  // Fretboard SVG geometry
  const W = 280;
  const H = 224;
  const padX = 40;
  const padTop = 36;
  const padBot = 30;
  const gridW = W - padX * 2;
  const gridH = H - padTop - padBot;
  const sGap = gridW / 5;
  const fGap = gridH / 4;

  const xFor = (s: number) => padX + s * sGap;
  const yForFret = (f: number) => padTop + f * fGap;
  const yForDot = (f: number) => padTop + (f - 0.5) * fGap;

  // Map fingers 1..4 to persistent DOM nodes so CSS smoothly interpolates position!
  const fingers = [1, 2, 3, 4];

  return (
    <SpotlightCard
      tilt={false}
      spotlightColor="rgba(100, 196, 164, 0.14)"
      className="rounded-3xl bg-[#141c18] border border-[#2b3a33] p-6 sm:p-8 shadow-xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 items-center">
        {/* Left: Copy + Chord Morph Controls */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173028] border border-[#2f6e59] text-[#64c4a4] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Live Morphing Fretboard
            </span>
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1a2420] border border-[#2b3a33] hover:border-[#e09145]/60 text-[11px] font-semibold text-[#c6cfc8] hover:text-[#f5f1e8] cursor-pointer transition-colors"
            >
              {autoPlay ? <Pause className="w-3 h-3 text-[#f3c078]" /> : <Play className="w-3 h-3 text-[#64c4a4]" />}
              {autoPlay ? 'Auto-Morph On' : 'Paused'}
            </button>
          </div>

          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f1e8]">
              Watch Fingers Glide Between Chords
            </h2>
            <p className="text-sm text-[#c6cfc8] mt-1.5 leading-relaxed max-w-lg">
              Great guitar playing is about minimal movement. Tap any chord below to see your fingers morph across the neck — <strong className="text-[#64c4a4]">jade rings</strong> highlight anchor fingers that barely move.
            </p>
          </div>

          {/* Interactive sequence selector */}
          <div className="flex flex-wrap gap-2">
            {SHOWCASE_SEQUENCE.map((name, i) => {
              const active = i === idx;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    selectIndex(i, true);
                  }}
                  className={`px-3.5 py-2 rounded-xl font-mono text-sm font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#e09145] border-[#f3c078] text-[#14100a] shadow-[0_0_18px_rgba(224,145,69,0.35)] -translate-y-0.5'
                      : 'bg-[#1a2420] border-[#2b3a33] text-[#c6cfc8] hover:border-[#e09145]/60 hover:text-[#f5f1e8]'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          {/* Active Chord Insight + Actions */}
          {currentChord && (
            <div className="rounded-2xl bg-[#1a2420] border border-[#2b3a33] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-bold text-[#f3c078]">
                    {currentChord.name}
                  </span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#121916] border border-[#2b3a33] text-[#c6cfc8]">
                    {currentChord.frets}
                  </span>
                  {anchorSet.size > 0 && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#173028] border border-[#2f6e59] text-[#64c4a4]">
                      {anchorSet.size} Anchor{anchorSet.size > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#c6cfc8] leading-snug">{currentChord.soundDescription}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playChordPreview(currentChord.name)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#23302a] hover:bg-[#2d3e36] border border-[#3a4d44] text-[#f5f1e8] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#f3c078]" />
                  Hear
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('practice')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#e09145] hover:bg-[#f0a458] text-[#14100a] text-xs font-bold cursor-pointer transition-colors"
                >
                  Learn
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Morphing SVG Fretboard */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative rounded-2xl bg-[#121916] border border-[#2b3a33] p-5 shadow-inner">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              width={W}
              height={H}
              className="w-[248px] sm:w-[280px] h-auto select-none"
              role="img"
              aria-label={`Animated fretboard morphing to ${currentName} chord`}
            >
              {/* Rosewood board */}
              <rect x={padX} y={padTop} width={gridW} height={gridH} rx={4} fill="#221914" />

              {/* Frets */}
              {[0, 1, 2, 3, 4].map((f) => (
                <line
                  key={`mf-${f}`}
                  x1={padX}
                  y1={yForFret(f)}
                  x2={padX + gridW}
                  y2={yForFret(f)}
                  stroke={f === 0 ? '#f5f1e8' : '#5e4f42'}
                  strokeWidth={f === 0 ? 5.5 : 1.5}
                  strokeLinecap="round"
                />
              ))}

              {/* Strings */}
              {[0, 1, 2, 3, 4, 5].map((s) => (
                <line
                  key={`ms-${s}`}
                  x1={xFor(s)}
                  y1={padTop}
                  x2={xFor(s)}
                  y2={padTop + gridH}
                  stroke="#b5a38e"
                  strokeWidth={Math.max(1, 2.4 - s * 0.25)}
                />
              ))}

              {/* Open / Muted markers */}
              {currentChord?.fretNumbers.map((fret, s) => {
                const cx = xFor(s);
                const cy = padTop - 14;
                if (fret === null) {
                  return (
                    <text
                      key={`mm-${s}`}
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fill="#d28d6e"
                      fontSize="14"
                      fontWeight="700"
                      fontFamily="var(--font-mono)"
                      className="transition-opacity duration-300"
                    >
                      ×
                    </text>
                  );
                }
                if (fret === 0) {
                  return (
                    <circle
                      key={`mo-${s}`}
                      cx={cx}
                      cy={cy}
                      r={5.2}
                      fill="none"
                      stroke="#f5f1e8"
                      strokeWidth="2"
                      className="transition-opacity duration-300"
                    />
                  );
                }
                return null;
              })}

              {/* Persistent sliding finger dots (1..4) with springy cubic-bezier morph! */}
              {fingers.map((fNum) => {
                const pos = activePositions.find((p) => p.finger === fNum);
                const isAnchor = anchorSet.has(fNum);
                const tx = pos ? xFor(pos.stringIdx) : W / 2;
                const ty = pos ? yForDot(pos.fret) : H + 20;
                const isRoot =
                  pos && currentChord
                    ? ([40, 45, 50, 55, 59, 64][pos.stringIdx] + pos.fret) % 12 ===
                      currentChord.rootPitchClass
                    : false;

                return (
                  <g
                    key={`morph-f-${fNum}`}
                    style={{
                      transform: `translate(${tx}px, ${ty}px) scale(${pos ? 1 : 0.2})`,
                      opacity: pos ? 1 : 0,
                      transition:
                        'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease',
                      transformOrigin: '0px 0px',
                    }}
                  >
                    {isAnchor && (
                      <circle
                        r={19}
                        fill="none"
                        stroke="#64c4a4"
                        strokeWidth={2.2}
                        className="animate-pulse"
                      />
                    )}
                    <circle
                      r={13}
                      fill={isAnchor ? '#64c4a4' : isRoot ? '#e09145' : '#f5f1e8'}
                      stroke="#14100a"
                      strokeWidth={1.8}
                    />
                    <text
                      y={4.5}
                      textAnchor="middle"
                      fill="#14100a"
                      fontSize="12"
                      fontWeight="800"
                      fontFamily="var(--font-sans)"
                    >
                      {fNum}
                    </text>
                  </g>
                );
              })}

              {/* String names */}
              {STRING_NAMES.map((lbl, s) => (
                <text
                  key={`ml-${s}`}
                  x={xFor(s)}
                  y={H - 8}
                  textAnchor="middle"
                  fill="#8fa098"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {lbl}
                </text>
              ))}
            </svg>

            {/* Legend */}
            <div className="mt-2 flex items-center justify-center gap-4 text-[10px] text-[#8fa098]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#e09145]" /> Root
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#f5f1e8]" /> Tone
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#64c4a4]" /> Anchor
              </span>
            </div>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
