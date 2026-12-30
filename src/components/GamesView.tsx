import { useState } from 'react';
import { ArrowLeft, Flag, Gamepad2, Play, Sparkles, Zap } from 'lucide-react';
import { type LevelId } from '../data/chords';
import { ChordFlowGame } from './ChordFlowGame';
import { ChordBridgeRaceGame } from './ChordBridgeRaceGame';

interface GamesViewProps {
  voiceEnabled: boolean;
  sensitivity: number;
  onChangeSensitivity: (val: number) => void;
  onMarkMastered: (chordName: string) => void;
}

type GameId = 'chord-flow' | 'bridge-race';
type GamePool = LevelId | 'mixup';

const LEVEL_CHOICES: {
  id: GamePool;
  label: string;
  subtitle: string;
  chordsText: string;
  accent: string;
}[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    subtitle: 'Open-position essential chords',
    chordsText: '10 chords',
    accent: 'bg-[#173028] text-[#64c4a4] border-[#2f6e59]',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    subtitle: 'Barre, 7th, sus & add9 shapes',
    chordsText: '15 chords',
    accent: 'bg-[#2b2117] text-[#f3c078] border-[#6b4a2a]',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    subtitle: 'Extended & jazz altered voicings',
    chordsText: '20 chords',
    accent: 'bg-[#e09145] text-[#14100a] border-[#f0a458]',
  },
  {
    id: 'mixup',
    label: 'Mix-Up',
    subtitle: 'Balanced mix from every level',
    chordsText: 'All 45 chords',
    accent: 'bg-[#2c1f28] text-[#f3c078] border-[#6b4a5e]',
  },
];

export function GamesView({
  voiceEnabled,
  sensitivity,
  onChangeSensitivity,
  onMarkMastered,
}: GamesViewProps) {
  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<GamePool | null>(null);

  // Active game with chosen level
  if (selectedGame === 'chord-flow' && selectedLevel) {
    return (
      <ChordFlowGame
        key={`flow-${selectedLevel}`}
        pool={selectedLevel}
        voiceEnabled={voiceEnabled}
        sensitivity={sensitivity}
        onChangeSensitivity={onChangeSensitivity}
        onMarkMastered={onMarkMastered}
        onChangeLevel={() => setSelectedLevel(null)}
        onExit={() => {
          setSelectedLevel(null);
          setSelectedGame(null);
        }}
      />
    );
  }

  if (selectedGame === 'bridge-race' && selectedLevel) {
    return (
      <ChordBridgeRaceGame
        key={`race-${selectedLevel}`}
        pool={selectedLevel}
        voiceEnabled={voiceEnabled}
        sensitivity={sensitivity}
        onChangeSensitivity={onChangeSensitivity}
        onMarkMastered={onMarkMastered}
        onChangeLevel={() => setSelectedLevel(null)}
        onExit={() => {
          setSelectedLevel(null);
          setSelectedGame(null);
        }}
      />
    );
  }

  // Step 2: Player clicked a game -> Ask them which level they want to play
  if (selectedGame && !selectedLevel) {
    const isFlow = selectedGame === 'chord-flow';
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => setSelectedGame(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#c6cfc8] hover:text-[#f5f1e8] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>

        <div className="rounded-3xl bg-[#1a2420] border border-[#2b3a33] p-6 sm:p-9 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#121916] border border-[#2b3a33] text-[#e7dfd1] text-xs font-bold uppercase tracking-wider">
              {isFlow ? <Zap className="w-3.5 h-3.5 text-[#f3c078]" /> : <Flag className="w-3.5 h-3.5 text-[#64c4a4]" />}
              {isFlow ? 'Chord Flow' : 'Chord Bridge Race'}
            </span>
            <h2 className="font-display text-3xl font-bold text-[#f5f1e8]">
              Choose Your Level
            </h2>
            <p className="text-sm text-[#c6cfc8]">
              You will only get chords from the level you pick.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {LEVEL_CHOICES.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setSelectedLevel(lvl.id)}
                className="group text-left rounded-2xl bg-[#121916] hover:bg-[#23302a] border-2 border-[#2b3a33] hover:border-[#e09145] p-5 transition-all hover:shadow-md cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-2xl font-bold text-[#f5f1e8] group-hover:text-[#f3c078] transition-colors">
                    {lvl.label}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${lvl.accent}`}>
                    {lvl.chordsText}
                  </span>
                </div>
                <p className="text-sm text-[#c6cfc8]">{lvl.subtitle}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Games Hub
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-[#141c18] via-[#1c2823] to-[#231b15] text-[#f5f1e8] p-6 sm:p-8 shadow-lg border border-[#2b3a33]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2b2117] border border-[#6b4a2a] text-[#f3c078] text-xs font-bold uppercase tracking-wider">
              <Gamepad2 className="w-3.5 h-3.5" />
              Guitarlab Games
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-bold">
              Play &amp; Practice Chords
            </h2>
            <p className="text-sm text-[#c6cfc8] leading-relaxed">
              Pick a game below and choose your level to start playing. Works with your real guitar microphone or built-in No-Mic controls.
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#64c4a4]">
            <Sparkles className="w-3.5 h-3.5" />
            More games coming soon
          </span>
        </div>
      </div>

      {/* Game Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Game 1 — Chord Flow */}
        <div className="group rounded-3xl overflow-hidden bg-[#1a2420] border border-[#2b3a33] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col">
          <div className="relative h-48 bg-gradient-to-b from-[#33222d] via-[#2b1e27] to-[#1d141a] p-5 flex flex-col justify-between text-[#f5f1e8]">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-white/12 text-[11px] font-bold">
                GAME 1
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#2b2117]/80 border border-[#f3c078]/45 text-[#f3c078] text-[11px] font-bold">
                Exact-Chord Lock
              </span>
            </div>
            <div className="flex items-center justify-center gap-4">
              <div className="w-12 h-14 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-sm font-bold text-[#f5f1e8]/70">
                C
              </div>
              <div className="w-16 h-20 rounded-xl bg-[#f5f1e8] text-[#2b1e27] shadow-lg flex flex-col items-center justify-center">
                <span className="font-display text-xl font-extrabold">G</span>
                <span className="text-[9px] font-bold uppercase tracking-wide text-[#1f8a55]">
                  Play
                </span>
              </div>
              <div className="w-12 h-14 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-sm font-bold text-[#f5f1e8]/70">
                D
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <div className="h-1.5 rounded-full bg-[#f3c078]" />
              <div className="h-1.5 rounded-full bg-white/25" />
              <div className="h-1.5 rounded-full bg-white/25" />
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#f3c078]" />
                <h3 className="font-display text-xl font-bold text-[#f5f1e8]">
                  Chord Flow
                </h3>
              </div>
              <p className="text-sm text-[#c6cfc8] leading-relaxed">
                Play the exact chord shown to unlock the next one. Build a flame streak across 3 smooth rounds.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedGame('chord-flow')}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#e09145] hover:bg-[#f0a458] text-[#14100a] font-bold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Chord Flow
            </button>
          </div>
        </div>

        {/* Game 2 — Chord Bridge Race */}
        <div className="group rounded-3xl overflow-hidden bg-[#1a2420] border border-[#2b3a33] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col">
          <div className="relative h-48 bg-gradient-to-b from-[#255966] via-[#2c6e73] to-[#153138] p-5 flex flex-col justify-between text-[#f5f1e8]">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-[#0f1512]/40 text-[11px] font-bold">
                GAME 2
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#64c4a4] text-[#0c1f19] text-[11px] font-extrabold">
                vs 3 Bots + Timer
              </span>
            </div>
            <div className="space-y-2 my-auto">
              {[
                { label: 'YOU', color: '#64c4a4', w: '72%' },
                { label: 'ARIA', color: '#e05252', w: '56%' },
                { label: 'MARCO', color: '#f3c078', w: '42%' },
              ].map((r) => (
                <div key={r.label} className="flex items-center gap-2">
                  <span className="w-11 text-[10px] font-extrabold">{r.label}</span>
                  <div className="flex-1 h-4 rounded-md bg-black/25 overflow-hidden">
                    <div className="h-full rounded-md" style={{ width: r.w, backgroundColor: r.color }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-[#e7dfd1]">
              <span>C → G → Am → F → D</span>
              <span>00:18.42</span>
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Flag className="w-5 h-5 text-[#64c4a4]" />
                <h3 className="font-display text-xl font-bold text-[#f5f1e8]">
                  Chord Bridge Race
                </h3>
              </div>
              <p className="text-sm text-[#c6cfc8] leading-relaxed">
                Race 3 bots across a coastal bridge! Every exact chord places a block under your feet — cross first to beat the clock.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedGame('bridge-race')}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#64c4a4] hover:bg-[#7ad2b4] text-[#0c1f19] font-bold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Bridge Race
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
