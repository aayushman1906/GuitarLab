import { useMemo, useState } from 'react';
import { Sparkles, ListMusic, Lightbulb } from 'lucide-react';
import { MIXUP_COMPOSITION, MIXUP_TIPS } from '../data/chords';
import { playChordPreview } from '../audio/chordSynth';
import { ProgressionPlayer, type ProgressionItem } from './ProgressionPlayer';

interface MixUpViewProps {
  voiceEnabled: boolean;
  sensitivity: number;
  onChangeSensitivity: (val: number) => void;
  onMarkMastered: (chordName: string) => void;
}

export function MixUpView({
  voiceEnabled,
  sensitivity,
  onChangeSensitivity,
  onMarkMastered,
}: MixUpViewProps) {
  const [selectedSection, setSelectedSection] = useState<string>('all');

  const items: ProgressionItem[] = useMemo(() => {
    const sections =
      selectedSection === 'all'
        ? MIXUP_COMPOSITION.sections
        : MIXUP_COMPOSITION.sections.filter((s) => s.name === selectedSection);

    return sections.flatMap((sec) =>
      sec.bars.map((chord, idx) => {
        const prev = sec.bars[idx - 1];
        const next = sec.bars[idx + 1];
        const isSplit =
          (chord === 'Dsus4' && next === 'D7') ||
          (chord === 'D7' && prev === 'Dsus4') ||
          (chord === 'A7b9' && next === 'A7b13') ||
          (chord === 'A7b13' && prev === 'A7b9');
        return {
          chord,
          section: sec.name,
          beats: isSplit ? 2 : 4,
        };
      })
    );
  }, [selectedSection]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="rounded-2xl bg-[#3c2415] text-[#faf6f0] p-6 sm:p-8 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#fcd34d]">
          <Sparkles className="w-3.5 h-3.5" />
          All-Level Mix-Up Composition
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">
          “{MIXUP_COMPOSITION.title}”
        </h1>
        <p className="text-sm sm:text-base text-[#e6d8c8] mt-2 max-w-3xl leading-relaxed">
          This capstone piece weaves Basic, Intermediate, and Advanced chords together into one musical arc—starting simple, building harmonic warmth through barre and seventh chords, peaking in rich jazz colors, and resolving home cleanly.
        </p>

        <div className="mt-5 flex flex-wrap gap-3 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#52321e] border border-[#6e452b]">
            Tempo: <strong className="text-[#fcd34d]">{MIXUP_COMPOSITION.bpm} BPM</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#52321e] border border-[#6e452b]">
            Key Center: <strong>{MIXUP_COMPOSITION.keyCenter}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#52321e] border border-[#6e452b]">
            Dynamics: <strong>{MIXUP_COMPOSITION.dynamics}</strong>
          </span>
        </div>
      </section>

      {/* Section filter pills */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSection('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              selectedSection === 'all'
                ? 'bg-[#b45309] border-[#b45309] text-white shadow-sm'
                : 'bg-[#fffdf9] border-[#e3d5c3] text-[#5c3a23] hover:bg-[#f4ece0]'
            }`}
          >
            Full Arrangement (All 8 Sections)
          </button>
          {MIXUP_COMPOSITION.sections.map((sec) => {
            const active = selectedSection === sec.name;
            return (
              <button
                key={sec.name}
                type="button"
                onClick={() => setSelectedSection(sec.name)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#3c2415] border-[#3c2415] text-[#faf6f0]'
                    : 'bg-[#fffdf9] border-[#e3d5c3] text-[#5c3a23] hover:bg-[#f4ece0]'
                }`}
              >
                {sec.name}
              </button>
            );
          })}
        </div>

        <ProgressionPlayer
          title={
            selectedSection === 'all'
              ? `${MIXUP_COMPOSITION.title} — Full Play-Through`
              : `${MIXUP_COMPOSITION.title} — ${selectedSection}`
          }
          subtitle="Start at 65 BPM to build clean transitions, then gradually build up to 82 BPM."
          items={items}
          defaultBpm={MIXUP_COMPOSITION.bpm}
          voiceEnabled={voiceEnabled}
          sensitivity={sensitivity}
          onChangeSensitivity={onChangeSensitivity}
          onMarkMastered={onMarkMastered}
        />
      </section>

      {/* Arrangement map & practice routine */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6">
        <div className="rounded-2xl bg-[#fffdf9] border border-[#e3d5c3] p-5 sm:p-6 shadow-sm">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-[#3c2415] mb-4">
            <ListMusic className="w-5 h-5 text-[#b45309]" />
            Arrangement Roadmap
          </h2>
          <div className="divide-y divide-[#efe5d7]">
            {MIXUP_COMPOSITION.sections.map((sec) => (
              <div
                key={sec.name}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
              >
                <div className="w-28 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedSection(sec.name)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#3c2415] group-hover:text-[#b45309] transition-colors">
                      {sec.name}
                    </div>
                    {sec.tag && (
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9a7b60]">
                        {sec.tag}
                      </div>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 flex-1">
                  {sec.bars.map((chord, idx) => (
                    <button
                      key={`${sec.name}-${idx}`}
                      type="button"
                      onClick={() => playChordPreview(chord)}
                      title={`Hear ${chord}`}
                      className="px-2 py-1 rounded-md bg-[#faf6f0] hover:bg-[#fef3c7] border border-[#e3d5c3] font-mono text-xs font-semibold text-[#3c2415] transition-colors cursor-pointer"
                    >
                      {chord}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#fef8ec] border border-[#eed7a9] p-5 sm:p-6 shadow-sm">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-[#3c2415] mb-4">
            <Lightbulb className="w-5 h-5 text-[#b45309]" />
            Practice Routine
          </h2>
          <ol className="space-y-4">
            {MIXUP_TIPS.map((tip, idx) => (
              <li key={tip.title} className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#b45309] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#3c2415]">{tip.title}</h3>
                  <p className="text-xs sm:text-sm text-[#5c3a23] mt-0.5 leading-relaxed">
                    {tip.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
