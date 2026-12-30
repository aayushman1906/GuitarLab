import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { LEVELS, type ViewId } from '../data/chords';
import { SpotlightCard } from './SpotlightCard';

interface PracticeViewProps {
  masteredSet: Set<string>;
  onNavigate: (view: ViewId) => void;
}

const LEVEL_ACCENTS: Record<string, { badge: string; bar: string; hover: string; spot: string }> = {
  beginner: {
    badge: 'bg-[#173028] text-[#64c4a4] border-[#2f6e59]',
    bar: 'bg-[#64c4a4]',
    hover: 'hover:border-[#64c4a4]',
    spot: 'rgba(100, 196, 164, 0.18)',
  },
  intermediate: {
    badge: 'bg-[#2b2117] text-[#f3c078] border-[#6b4a2a]',
    bar: 'bg-[#e09145]',
    hover: 'hover:border-[#e09145]',
    spot: 'rgba(243, 192, 120, 0.18)',
  },
  advanced: {
    badge: 'bg-[#e09145] text-[#14100a] border-[#f0a458]',
    bar: 'bg-[#f3c078]',
    hover: 'hover:border-[#f3c078]',
    spot: 'rgba(224, 145, 69, 0.2)',
  },
};

export function PracticeView({ masteredSet, onNavigate }: PracticeViewProps) {
  const totalChords = 45;
  const totalMastered = LEVELS.reduce(
    (sum, lvl) => sum + lvl.chordIds.filter((id) => masteredSet.has(id)).length,
    0
  );
  const overallPct = Math.round((totalMastered / totalChords) * 100);

  return (
    <div className="space-y-8">
      {/* Animated Practice Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#141c18]/95 via-[#1c2823]/92 to-[#231b15]/95 border border-[#2b3a33] p-6 sm:p-9 shadow-xl animate-fade-up">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-22"
          style={{ background: 'radial-gradient(circle, #e09145 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2b2117] border border-[#6b4a2a] text-[#f3c078] text-xs font-bold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              Practice Library
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f5f1e8]">
              Choose Your Practice Track
            </h1>
            <p className="text-sm sm:text-base text-[#c6cfc8] leading-relaxed">
              Learn step-by-step from open chords to jazz voicings, then tie everything together in the Mix-Up capstone.
            </p>
          </div>

          <div className="w-full md:w-64 shrink-0 rounded-2xl bg-[#0f1512]/80 border border-[#2b3a33] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#c6cfc8]">Overall Progress</span>
              <span className="font-mono text-[#f3c078]">{totalMastered}/{totalChords} ({overallPct}%)</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#23302a] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#e09145] to-[#64c4a4] transition-all duration-700"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Interactive 3D-Tilt Spotlight Cards: Beginner, Intermediate, Advanced, Mix-Up */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {LEVELS.map((lvl, idx) => {
          const done = lvl.chordIds.filter((id) => masteredSet.has(id)).length;
          const pct = Math.round((done / lvl.chordCount) * 100);
          const style = LEVEL_ACCENTS[lvl.id] ?? LEVEL_ACCENTS.beginner;
          const sampleChords = lvl.chordIds.slice(0, 5);

          return (
            <SpotlightCard
              key={lvl.id}
              as="button"
              onClick={() => onNavigate(lvl.id)}
              spotlightColor={style.spot}
              delayMs={idx * 80}
              className={`group text-left rounded-3xl bg-[#1a2420]/95 border border-[#2b3a33] ${style.hover} p-6 sm:p-7 shadow-lg cursor-pointer flex flex-col justify-between gap-5`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className={`px-3 py-1 rounded-full text-[11px] font-bold border ${style.badge}`}>
                    Level {lvl.number} · {lvl.chordCount} chords
                  </span>
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#121916] group-hover:bg-[#e09145] text-[#f3c078] group-hover:text-[#14100a] transition-colors">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f1e8] group-hover:text-[#f3c078] transition-colors">
                    {lvl.shortLabel}
                  </h2>
                  <p className="text-sm text-[#c6cfc8] mt-1 leading-relaxed">
                    {lvl.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {sampleChords.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 rounded-md bg-[#121916] border border-[#2b3a33] font-mono text-[11px] font-semibold text-[#e7dfd1]"
                    >
                      {c}
                    </span>
                  ))}
                  {lvl.chordCount > sampleChords.length && (
                    <span className="px-2 py-0.5 rounded-md bg-[#121916] border border-[#2b3a33] font-mono text-[11px] text-[#8fa098]">
                      +{lvl.chordCount - sampleChords.length}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-[#c6cfc8]">
                  <span>{done} of {lvl.chordCount} mastered</span>
                  <span className="font-mono text-[#f5f1e8]">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#2b3a33] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${style.bar} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </SpotlightCard>
          );
        })}

        {/* Mix-Up Capstone Card */}
        <SpotlightCard
          as="button"
          onClick={() => onNavigate('mixup')}
          spotlightColor="rgba(100, 196, 164, 0.22)"
          delayMs={240}
          className="group text-left rounded-3xl bg-gradient-to-br from-[#173028]/95 via-[#1c2b24]/95 to-[#2b2117]/95 border border-[#2f6e59] hover:border-[#64c4a4] p-6 sm:p-7 shadow-lg cursor-pointer flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#0f1512]/70 border border-[#2f6e59] text-[#64c4a4]">
                <Sparkles className="w-3 h-3" />
                Capstone · All 45 chords
              </span>
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#0f1512]/70 group-hover:bg-[#64c4a4] text-[#64c4a4] group-hover:text-[#0f1512] transition-colors">
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f1e8] group-hover:text-[#64c4a4] transition-colors">
                Mix-Up
              </h2>
              <p className="text-sm text-[#c6cfc8] mt-1 leading-relaxed">
                Combine Beginner, Intermediate, and Advanced chords in “Three Horizons” — one full 8-section arrangement.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {['C', 'Gmaj7', 'Dm11', 'E7#9', 'C6/9'].map((c) => (
                <span
                  key={c}
                  className="px-2 py-0.5 rounded-md bg-[#0f1512]/65 border border-[#2f6e59]/60 font-mono text-[11px] font-semibold text-[#e7dfd1]"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-[#c6cfc8]">
            <span>Tempo: <strong className="text-[#f3c078]">82 BPM</strong> · 8 Sections</span>
            <span className="text-[#64c4a4] group-hover:translate-x-1 transition-transform">Play Capstone →</span>
          </div>
        </SpotlightCard>
      </section>
    </div>
  );
}
