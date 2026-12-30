import { ArrowRight, Check, Mic, Music, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { CHORD_MAP, LEVELS, MIXUP_COMPOSITION, type ChordDefinition, type ViewId } from '../data/chords';
import { playChordPreview } from '../audio/chordSynth';

interface OverviewViewProps {
  masteredSet: Set<string>;
  onNavigate: (view: ViewId) => void;
  onPracticeChord: (chord: ChordDefinition, chordList: ChordDefinition[]) => void;
}

export function OverviewView({
  masteredSet,
  onNavigate,
  onPracticeChord,
}: OverviewViewProps) {
  const totalChords = 45;
  const totalMastered = LEVELS.reduce(
    (sum, lvl) => sum + lvl.chordIds.filter((id) => masteredSet.has(id)).length,
    0
  );
  const overallPct = Math.round((totalMastered / totalChords) * 100);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#3c2415] text-[#faf6f0] p-6 sm:p-10 shadow-lg">
        <div
          className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle, #f59e0b 0%, transparent 70%)',
          }}
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-8 items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#52321e] border border-[#6e452b] text-[#fcd34d] text-xs font-semibold uppercase tracking-wider">
              <Mic className="w-3.5 h-3.5" />
              Real-Time Acoustic Chord Detection
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight">
              Guitar Levels, Chords & Compositions
            </h1>
            <p className="text-sm sm:text-base text-[#e6d8c8] max-w-xl leading-relaxed">
              A warm, structured roadmap covering <strong>45 chords</strong> across three progressive levels, live microphone feedback powered by Web Audio FFT chromagrams, guided loops, and a full capstone arrangement.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('beginner')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#b45309] hover:bg-[#c85e0a] text-white font-semibold text-sm transition-colors cursor-pointer shadow-sm"
              >
                Start Beginner (10)
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mixup')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#52321e] hover:bg-[#633c24] border border-[#734a31] text-[#faf6f0] font-semibold text-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#fcd34d]" />
                All-Level Mix-Up
              </button>
            </div>
          </div>

          {/* Overall mastery card */}
          <div className="rounded-2xl bg-[#2f1c10]/90 border border-[#5c3a23] p-5 sm:p-6 space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#d8c3ad]">
                  Your Progress
                </span>
                <div className="font-display text-4xl font-bold text-[#faf6f0] mt-0.5">
                  {totalMastered}
                  <span className="text-xl text-[#c7ae95] font-normal"> / {totalChords}</span>
                </div>
              </div>
              <span className="font-mono text-2xl font-bold text-[#fcd34d]">{overallPct}%</span>
            </div>
            <div className="h-3 rounded-full bg-[#4a2e1c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#16a34a] transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              {LEVELS.map((lvl) => {
                const done = lvl.chordIds.filter((id) => masteredSet.has(id)).length;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onNavigate(lvl.id)}
                    className="rounded-xl bg-[#3c2415] hover:bg-[#4e2f1c] border border-[#5c3a23] p-2.5 transition-colors cursor-pointer"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-[#c7ae95] font-semibold">
                      {lvl.shortLabel}
                    </div>
                    <div className="font-mono text-sm font-bold text-[#faf6f0] mt-0.5">
                      {done}/{lvl.chordCount}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Level roadmap cards */}
      <section className="space-y-4">
        {LEVELS.map((lvl) => {
          const levelChords = lvl.chordIds.map((id) => CHORD_MAP[id]).filter(Boolean);
          const done = levelChords.filter((c) => masteredSet.has(c.name)).length;
          const pct = Math.round((done / lvl.chordCount) * 100);

          return (
            <div
              key={lvl.id}
              className="rounded-2xl bg-[#fffdf9] border border-[#e3d5c3] p-5 sm:p-6 shadow-sm hover:border-[#cbb295] transition-colors"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#efe5d7]">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#3c2415]">
                    {lvl.label} <span className="text-[#8b6f56] font-normal text-lg">({lvl.chordCount} Chords)</span>
                  </h2>
                  <p className="text-sm text-[#6d503c] mt-1 max-w-2xl">{lvl.subtitle}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="w-32">
                    <div className="flex justify-between text-[11px] font-semibold text-[#5c3a23] mb-1">
                      <span>Mastered</span>
                      <span className="font-mono">
                        {done}/{lvl.chordCount}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#e6d9c7] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#16a34a] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(lvl.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3c2415] hover:bg-[#52321e] text-[#faf6f0] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Open Level
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Chord pills */}
              <div className="flex flex-wrap gap-2 mt-4">
                {levelChords.map((chord) => {
                  const mastered = masteredSet.has(chord.name);
                  return (
                    <div
                      key={chord.name}
                      className={`inline-flex items-center rounded-xl border transition-all overflow-hidden ${
                        mastered
                          ? 'bg-[#f0fdf4] border-[#86efac]'
                          : 'bg-[#faf6f0] border-[#e3d5c3] hover:border-[#b45309]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onPracticeChord(chord, levelChords)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-[#3c2415] hover:text-[#b45309] cursor-pointer"
                        title={`Practice ${chord.name} (${chord.frets})`}
                      >
                        {mastered && <Check className="w-3.5 h-3.5 text-[#16a34a] stroke-[3]" />}
                        <span>{chord.name}</span>
                        <span className="font-mono text-[11px] font-normal text-[#8b6f56]">
                          {chord.frets}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => playChordPreview(chord.name)}
                        className="px-2 py-1.5 border-l border-[#e3d5c3] text-[#8b6f56] hover:text-[#b45309] hover:bg-[#f2e7d8] cursor-pointer"
                        aria-label={`Hear ${chord.name}`}
                        title={`Hear ${chord.name}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#7a5c46]">
                <span className="inline-flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#b45309]" />
                  Composition: <strong className="text-[#3c2415]">“{lvl.composition.title}”</strong> ({lvl.composition.bpm} BPM)
                </span>
                <span>{lvl.stages.length} interactive progression stages</span>
                <span>{lvl.songs.length} recommended songs</span>
              </div>
            </div>
          );
        })}

        {/* Mix-Up highlight card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#fef8ec] to-[#f6ead7] border border-[#ebd09d] p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#b45309]">
                <Sparkles className="w-3.5 h-3.5" />
                Capstone Challenge
              </span>
              <h2 className="font-display text-2xl font-bold text-[#3c2415]">
                All-Level Mix-Up: “{MIXUP_COMPOSITION.title}”
              </h2>
              <p className="text-sm text-[#6d503c] max-w-2xl">
                Weaves Basic, Intermediate, and Advanced voicings into one 8-section musical arc at {MIXUP_COMPOSITION.bpm} BPM—from open acoustic strums to rich jazz extensions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mixup')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#b45309] hover:bg-[#9a4607] text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              Play Mix-Up
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Info callouts */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#fef8ec] border border-[#eed7a9] p-5">
          <h3 className="font-semibold text-sm text-[#3c2415] mb-1.5">
            How to Read Fretings
          </h3>
          <p className="text-sm text-[#5c3a23] leading-relaxed">
            Numbers are listed from the thickest string to the thinnest (<span className="font-mono font-semibold">E-A-D-G-B-e</span>). An{' '}
            <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-[#f2e5cd]">x</span> means mute or skip the string,{' '}
            <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-[#f2e5cd]">0</span> means play open, and digits mark the fret position. Play each chord for 4 beats unless noted otherwise.
          </p>
        </div>

        <div className="rounded-2xl bg-[#fffdf9] border border-[#e3d5c3] p-5">
          <h3 className="inline-flex items-center gap-2 font-semibold text-sm text-[#3c2415] mb-1.5">
            <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
            100% Client-Side Audio Engine
          </h3>
          <p className="text-sm text-[#5c3a23] leading-relaxed">
            Microphone audio is analyzed locally with a Hanning-windowed FFT to extract a smoothed 12-bin chromagram matched against each chord template via cosine similarity. No audio ever leaves your browser, and you can also use <strong>Hear Chord</strong> or <strong>Simulate Play</strong> without a microphone.
          </p>
        </div>
      </section>
    </div>
  );
}
