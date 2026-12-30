import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Gamepad2, Mic, Music2, Sparkles } from 'lucide-react';
import { LEVELS, type ChordDefinition, type ViewId } from '../data/chords';
import { InteractiveGuitarStage } from './InteractiveGuitarStage';
import { HomeChordShowcase } from './HomeChordShowcase';
import { SpotlightCard } from './SpotlightCard';

interface OverviewViewProps {
  masteredSet: Set<string>;
  onNavigate: (view: ViewId) => void;
  onPracticeChord: (chord: ChordDefinition, chordList: ChordDefinition[]) => void;
}

function useAnimatedNumber(target: number, durationMs = 700): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

export function OverviewView({ masteredSet, onNavigate }: OverviewViewProps) {
  const totalChords = 45;
  const totalMastered = LEVELS.reduce(
    (sum, lvl) => sum + lvl.chordIds.filter((id) => masteredSet.has(id)).length,
    0
  );
  const overallPct = Math.round((totalMastered / totalChords) * 100);
  const animatedPct = useAnimatedNumber(overallPct);
  const animatedChords = useAnimatedNumber(totalMastered);

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* Studio Hero with Physics-Driven Interactive Guitar */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#141c18]/95 via-[#1c2823]/92 to-[#0f1512]/95 border border-[#2b3a33] text-[#f5f1e8] p-7 sm:p-11 shadow-2xl animate-fade-up">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 rounded-full opacity-22"
          style={{ background: 'radial-gradient(circle, #e09145 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -bottom-24 w-80 h-80 rounded-full opacity-18"
          style={{ background: 'radial-gradient(circle, #64c4a4 0%, transparent 70%)' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#2b2117] border border-[#6b4a2a] text-[#f3c078] text-xs font-semibold uppercase tracking-wider">
              <Mic className="w-3.5 h-3.5" />
              Live Microphone Guitar Studio
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.05] tracking-tight text-[#f5f1e8]">
              Play Chords.{' '}
              <span className="bg-gradient-to-r from-[#f3c078] via-[#e09145] to-[#64c4a4] bg-clip-text text-transparent">
                Hear Progress.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#c6cfc8] max-w-lg leading-relaxed">
              Sweep your cursor across the guitar strings to strum live. Then jump into <strong className="text-[#f5f1e8]">Practice</strong> for 45 chords with real-time mic detection, or test your speed in <strong className="text-[#f5f1e8]">Games</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className="btn-shimmer inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#e09145] hover:bg-[#f0a458] text-[#14100a] font-bold text-sm transition-all cursor-pointer shadow-lg hover:-translate-y-0.5"
              >
                <BookOpen className="w-4 h-4" />
                Start Practicing
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1a2420] hover:bg-[#23322c] border border-[#3a4d44] hover:border-[#64c4a4] text-[#f5f1e8] font-semibold text-sm transition-all cursor-pointer hover:-translate-y-0.5"
              >
                <Gamepad2 className="w-4 h-4 text-[#64c4a4]" />
                Play Games
              </button>
            </div>

            {/* Live Stats Row */}
            <div className="pt-3 grid grid-cols-3 gap-3 max-w-md">
              <div className="rounded-xl bg-[#0f1512]/75 border border-[#2b3a33] px-3 py-2.5">
                <div className="font-display text-2xl font-bold text-[#f3c078] leading-none">45</div>
                <div className="text-[10px] uppercase tracking-wider text-[#8fa098] mt-1">Chords</div>
              </div>
              <div className="rounded-xl bg-[#0f1512]/75 border border-[#2b3a33] px-3 py-2.5">
                <div className="font-display text-2xl font-bold text-[#64c4a4] leading-none">
                  {animatedChords}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#8fa098] mt-1">Mastered</div>
              </div>
              <div className="rounded-xl bg-[#0f1512]/75 border border-[#2b3a33] px-3 py-2.5">
                <div className="font-display text-2xl font-bold text-[#f5f1e8] leading-none">
                  {animatedPct}%
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#8fa098] mt-1">Complete</div>
              </div>
            </div>
          </div>

          {/* Interactive 60fps Damped Harmonic String Guitar */}
          <InteractiveGuitarStage />
        </div>
      </section>

      {/* Two Clear Primary Destinations with Cursor Spotlight & 3D Tilt */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SpotlightCard
          as="button"
          onClick={() => onNavigate('practice')}
          spotlightColor="rgba(243, 192, 120, 0.2)"
          delayMs={80}
          className="group text-left rounded-3xl bg-[#1a2420]/95 border border-[#2b3a33] hover:border-[#e09145] p-7 shadow-lg cursor-pointer flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="w-12 h-12 rounded-2xl bg-[#2b2117] border border-[#6b4a2a] text-[#f3c078] flex items-center justify-center group-hover:scale-110 transition-transform">
                <BookOpen className="w-6 h-6" />
              </span>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#121916] group-hover:bg-[#e09145] text-[#f3c078] group-hover:text-[#14100a] transition-colors">
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f1e8] group-hover:text-[#f3c078] transition-colors">
                Practice
              </h2>
              <p className="text-sm text-[#c6cfc8] mt-1.5 leading-relaxed">
                Structured chord library from open shapes to jazz voicings, complete with SVG diagrams, loops, and live mic feedback.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {['Beginner', 'Intermediate', 'Advanced', 'Mix-Up'].map((label) => (
              <span
                key={label}
                className="px-2.5 py-1 rounded-lg bg-[#121916] border border-[#2b3a33] text-[11px] font-semibold text-[#c6cfc8] group-hover:border-[#e09145]/45 transition-colors"
              >
                {label}
              </span>
            ))}
          </div>
        </SpotlightCard>

        <SpotlightCard
          as="button"
          onClick={() => onNavigate('games')}
          spotlightColor="rgba(100, 196, 164, 0.2)"
          delayMs={160}
          className="group text-left rounded-3xl bg-[#1a2420]/95 border border-[#2b3a33] hover:border-[#64c4a4] p-7 shadow-lg cursor-pointer flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="w-12 h-12 rounded-2xl bg-[#173028] border border-[#2f6e59] text-[#64c4a4] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Gamepad2 className="w-6 h-6" />
              </span>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#121916] group-hover:bg-[#64c4a4] text-[#64c4a4] group-hover:text-[#0f1512] transition-colors">
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f1e8] group-hover:text-[#64c4a4] transition-colors">
                Games
              </h2>
              <p className="text-sm text-[#c6cfc8] mt-1.5 leading-relaxed">
                Train faster transitions with Chord Flow streaks and race 3 bots across a coastal bridge in Chord Bridge Race.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {['Chord Flow', 'Chord Bridge Race', 'Mic or No-Mic'].map((label) => (
              <span
                key={label}
                className="px-2.5 py-1 rounded-lg bg-[#121916] border border-[#2b3a33] text-[11px] font-semibold text-[#c6cfc8] group-hover:border-[#64c4a4]/45 transition-colors"
              >
                {label}
              </span>
            ))}
          </div>
        </SpotlightCard>
      </section>

      {/* Interactive Morphing Fretboard Showcase */}
      <HomeChordShowcase onNavigate={onNavigate} />

      {/* Simple 3-Step Animated Strip */}
      <section className="rounded-3xl bg-[#141c18]/92 border border-[#2b3a33] p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-5">
          <Sparkles className="w-4 h-4 text-[#f3c078]" />
          <h2 className="font-display text-lg font-bold text-[#f5f1e8]">
            Simple to Start — 3 Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              icon: Music2,
              title: 'Pick a Level',
              desc: 'Open Practice and choose Beginner, Intermediate, Advanced, or Mix-Up.',
              accent: 'text-[#f3c078] bg-[#2b2117] border-[#6b4a2a]',
              spot: 'rgba(243, 192, 120, 0.14)',
            },
            {
              step: '02',
              icon: Mic,
              title: 'Strum Live',
              desc: 'Turn on your mic (or use Simulate Play) for instant chord matching.',
              accent: 'text-[#64c4a4] bg-[#173028] border-[#2f6e59]',
              spot: 'rgba(100, 196, 164, 0.14)',
            },
            {
              step: '03',
              icon: Gamepad2,
              title: 'Play & Master',
              desc: 'Build smooth speed in progression loops and both guitar games.',
              accent: 'text-[#f5f1e8] bg-[#23302a] border-[#3a4d44]',
              spot: 'rgba(245, 241, 232, 0.1)',
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <SpotlightCard
                key={item.step}
                tilt={false}
                delayMs={i * 90}
                spotlightColor={item.spot}
                className="rounded-2xl bg-[#1a2420] border border-[#2b3a33] hover:border-[#e09145]/50 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.accent}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="font-mono text-xs font-bold text-[#8fa098]">{item.step}</span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#f5f1e8]">{item.title}</h3>
                  <p className="text-xs text-[#c6cfc8] mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
