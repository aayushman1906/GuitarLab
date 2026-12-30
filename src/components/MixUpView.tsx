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
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#173028] via-[#1c2b24] to-[#2b2117] border border-[#2f6e59] text-[#f5f1e8] p-6 sm:p-8 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#64c4a4]">
          <Sparkles className="w-3.5 h-3.5" />
          All-Level Mix-Up Composition
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1 text-[#f5f1e8]">
          “{MIXUP_COMPOSITION.title}”
        </h1>
        <p className="text-sm sm:text-base text-[#c6cfc8] mt-2 max-w-3xl leading-relaxed">
          This capstone piece weaves Basic, Intermediate, and Advanced chords together into one musical arc—starting simple, building harmonic warmth through barre and seventh chords, peaking in rich jazz colors, and resolving home cleanly.
        </p>

        <div className="mt-5 flex flex-wrap gap-3 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#0f1512]/70 border border-[#2b3a33]">
            Tempo: <strong className="text-[#f3c078]">{MIXUP_COMPOSITION.bpm} BPM</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#0f1512]/70 border border-[#2b3a33]">
            Key Center: <strong className="text-[#f5f1e8]">{MIXUP_COMPOSITION.keyCenter}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#0f1512]/70 border border-[#2b3a33]">
            Dynamics: <strong className="text-[#64c4a4]">{MIXUP_COMPOSITION.dynamics}</strong>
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
                ? 'bg-[#e09145] border-[#e09145] text-[#14100a] shadow-sm'
                : 'bg-[#1a2420] border-[#2b3a33] text-[#c6cfc8] hover:bg-[#23302a] hover:text-[#f5f1e8]'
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
                    ? 'bg-[#e09145] border-[#e09145] text-[#14100a]'
                    : 'bg-[#1a2420] border-[#2b3a33] text-[#c6cfc8] hover:bg-[#23302a] hover:text-[#f5f1e8]'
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
        <div className="rounded-2xl bg-[#1a2420] border border-[#2b3a33] p-5 sm:p-6 shadow-sm">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-[#f5f1e8] mb-4">
            <ListMusic className="w-5 h-5 text-[#64c4a4]" />
            Arrangement Roadmap
          </h2>
          <div className="divide-y divide-[#2b3a33]">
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
                    <div className="text-sm font-bold text-[#f5f1e8] group-hover:text-[#f3c078] transition-colors">
                      {sec.name}
                    </div>
                    {sec.tag && (
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#f3c078]">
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
                      className="px-2 py-1 rounded-md bg-[#121916] hover:bg-[#2b2117] border border-[#2b3a33] hover:border-[#e09145]/60 font-mono text-xs font-semibold text-[#f5f1e8] transition-colors cursor-pointer"
                    >
                      {chord}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#18221e] border border-[#2f6e59]/70 p-5 sm:p-6 shadow-sm">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-[#f5f1e8] mb-4">
            <Lightbulb className="w-5 h-5 text-[#f3c078]" />
            Practice Routine
          </h2>
          <ol className="space-y-4">
            {MIXUP_TIPS.map((tip, idx) => (
              <li key={tip.title} className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#e09145] text-[#14100a] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#f5f1e8]">{tip.title}</h3>
                  <p className="text-xs sm:text-sm text-[#c6cfc8] mt-0.5 leading-relaxed">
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
