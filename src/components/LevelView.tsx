import { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Music2,
  Play,
  Volume2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { CHORD_MAP, type ChordDefinition, type LevelInfo } from '../data/chords';
import { playChordPreview } from '../audio/chordSynth';
import { FretboardSVG } from './FretboardSVG';
import { ProgressionPlayer, type ProgressionItem } from './ProgressionPlayer';

interface LevelViewProps {
  level: LevelInfo;
  masteredSet: Set<string>;
  voiceEnabled: boolean;
  sensitivity: number;
  onChangeSensitivity: (val: number) => void;
  onPracticeChord: (chord: ChordDefinition, levelChords: ChordDefinition[]) => void;
  onMarkMastered: (chordName: string) => void;
}

export function LevelView({
  level,
  masteredSet,
  voiceEnabled,
  sensitivity,
  onChangeSensitivity,
  onPracticeChord,
  onMarkMastered,
}: LevelViewProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>(
    level.stages[0]?.id ?? 'composition'
  );

  // Reset selected stage when switching levels
  const validStageId = useMemo(() => {
    if (selectedStageId === 'composition') return 'composition';
    if (level.stages.some((s) => s.id === selectedStageId)) return selectedStageId;
    return level.stages[0]?.id ?? 'composition';
  }, [level.stages, selectedStageId]);

  const levelChords = useMemo(
    () => level.chordIds.map((id) => CHORD_MAP[id]).filter(Boolean),
    [level.chordIds]
  );

  const masteredCount = levelChords.filter((c) => masteredSet.has(c.name)).length;
  const pct = levelChords.length > 0 ? Math.round((masteredCount / levelChords.length) * 100) : 0;

  const activeStage = level.stages.find((s) => s.id === validStageId);

  const playerItems: ProgressionItem[] = useMemo(() => {
    if (validStageId === 'composition') {
      return level.composition.sections.flatMap((sec) =>
        sec.bars.map((chord, idx) => {
          const prev = sec.bars[idx - 1];
          const next = sec.bars[idx + 1];
          const isSplit =
            (sec.name === 'Intro' &&
              level.id === 'intermediate' &&
              ((chord === 'Dsus4' && next === 'D7') || (chord === 'D7' && prev === 'Dsus4'))) ||
            (sec.name === 'Section A' &&
              level.id === 'advanced' &&
              ((chord === 'A7b9' && next === 'A7b13') || (chord === 'A7b13' && prev === 'A7b9')));
          return { chord, section: sec.name, beats: isSplit ? 2 : 4 };
        })
      );
    }
    if (!activeStage) return [];
    return activeStage.chords.map((chord, idx) => ({
      chord,
      beats: activeStage.beatsPerChord?.[idx] ?? 4,
    }));
  }, [validStageId, activeStage, level.composition.sections]);

  return (
    <div className="space-y-10">
      {/* Level header */}
      <section className="rounded-2xl bg-[#fffdf9] border border-[#e3d5c3] p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#b45309]">
              Structured Practice Guide · {level.chordCount} Chords
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3c2415] mt-1">
              {level.label}
            </h1>
            <p className="text-sm sm:text-base text-[#6d503c] mt-2 leading-relaxed">
              {level.subtitle}
            </p>
          </div>

          <div className="w-full md:w-64 shrink-0 rounded-xl bg-[#faf6f0] border border-[#e8dccb] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#3c2415] mb-1.5">
              <span>Level Mastery</span>
              <span className="font-mono text-[#b45309]">
                {masteredCount}/{levelChords.length} ({pct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#e6d9c7] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#16a34a] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Chord grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-[#3c2415]">
            Chord Library
          </h2>
          <p className="text-xs text-[#7a5c46]">
            Fretings listed low-to-high (<span className="font-mono font-semibold">E-A-D-G-B-e</span>) · Click <strong>Practice</strong> for live mic feedback
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {levelChords.map((chord) => {
            const mastered = masteredSet.has(chord.name);
            return (
              <div
                key={chord.name}
                className={`group rounded-2xl bg-[#fffdf9] border p-4 flex flex-col transition-all hover:shadow-md ${
                  mastered
                    ? 'border-[#86efac] bg-[#fcfffd]'
                    : 'border-[#e3d5c3] hover:border-[#c9b296]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#3c2415] leading-none">
                      {chord.name}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#b45309] inline-block mt-1">
                      {chord.frets}
                    </span>
                  </div>
                  {mastered ? (
                    <span
                      className="w-6 h-6 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0"
                      title="Mastered"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => playChordPreview(chord.name)}
                      className="p-1.5 rounded-lg bg-[#f4ece0] hover:bg-[#e8dccb] text-[#7a5c46] hover:text-[#3c2415] transition-colors cursor-pointer"
                      title={`Hear ${chord.name}`}
                      aria-label={`Hear ${chord.name} chord`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex justify-center my-1 py-2 rounded-xl bg-[#faf6f0] border border-[#efe5d7]">
                  <FretboardSVG chord={chord} size="sm" showFingers showStringNames />
                </div>

                <p className="text-xs text-[#6d503c] leading-snug mt-2.5 flex-1">
                  {chord.soundDescription}
                </p>

                <div className="mt-3 pt-2.5 border-t border-[#efe5d7] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playChordPreview(chord.name)}
                    className="p-2 rounded-lg border border-[#e3d5c3] text-[#5c3a23] hover:bg-[#f4ece0] transition-colors cursor-pointer"
                    title={`Hear ${chord.name}`}
                    aria-label={`Play preview of ${chord.name}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeChord(chord, levelChords)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#3c2415] hover:bg-[#52321e] text-[#faf6f0] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Practice
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Progression Practice Mode */}
      <section id={`progression-${level.id}`} className="space-y-4 scroll-mt-24">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#b45309]">
            Live Loop Trainer
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3c2415] mt-0.5">
            {level.shortLabel} Progression Practice
          </h2>
        </div>

        {/* Stage selector pills */}
        <div className="flex flex-wrap gap-2">
          {level.stages.map((stage) => {
            const active = validStageId === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#3c2415] border-[#3c2415] text-[#faf6f0] shadow-sm'
                    : 'bg-[#fffdf9] border-[#e3d5c3] text-[#5c3a23] hover:bg-[#f4ece0]'
                }`}
              >
                {stage.title}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedStageId('composition')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              validStageId === 'composition'
                ? 'bg-[#b45309] border-[#b45309] text-white shadow-sm'
                : 'bg-[#fef8ec] border-[#f0c778] text-[#92400e] hover:bg-[#fef3c7]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Play “{level.composition.title}”
          </button>
        </div>

        <ProgressionPlayer
          title={
            validStageId === 'composition'
              ? `${level.composition.title} (${level.composition.bpm} BPM)`
              : activeStage?.title ?? ''
          }
          subtitle={
            validStageId === 'composition'
              ? `${level.composition.feel} · ${level.composition.chordsUsed}`
              : activeStage?.note
          }
          items={playerItems}
          defaultBpm={validStageId === 'composition' ? level.composition.bpm : 72}
          voiceEnabled={voiceEnabled}
          sensitivity={sensitivity}
          onChangeSensitivity={onChangeSensitivity}
          onMarkMastered={onMarkMastered}
        />
      </section>

      {/* Composition sheet + Recommended Songs */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6">
        {/* Composition chart */}
        <div className="rounded-2xl bg-[#fffdf9] border border-[#e3d5c3] p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#ece1d2]">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#b45309]">
                <Music2 className="w-3.5 h-3.5" />
                {level.shortLabel} Composition
              </span>
              <h3 className="font-display text-2xl font-bold text-[#3c2415] mt-1">
                “{level.composition.title}”
              </h3>
              <p className="text-xs text-[#7a5c46] mt-1">
                Tempo: <strong>{level.composition.bpm} BPM</strong> · {level.composition.feel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedStageId('composition');
                document
                  .getElementById(`progression-${level.id}`)
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3.5 py-2 rounded-xl bg-[#b45309] hover:bg-[#9a4607] text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Practice Full Song
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#f0e6d8]">
            {level.composition.sections.map((sec) => (
              <div key={sec.name} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <div className="w-24 shrink-0">
                  <span className="text-xs font-bold text-[#3c2415]">{sec.name}</span>
                  {sec.note && (
                    <span className="block text-[10px] text-[#8b6f56]">{sec.note}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sec.bars.map((chord, idx) => (
                    <button
                      key={`${sec.name}-${idx}`}
                      type="button"
                      onClick={() => playChordPreview(chord)}
                      title={`Click to hear ${chord}`}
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

        {/* Recommended songs */}
        <div className="rounded-2xl bg-[#fffdf9] border border-[#e3d5c3] p-5 sm:p-6 shadow-sm">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#b45309]">
            <BookOpen className="w-3.5 h-3.5" />
            Recommended Songs (Ultimate Guitar)
          </span>
          <h3 className="font-display text-2xl font-bold text-[#3c2415] mt-1 mb-4">
            Play Real Songs
          </h3>

          <div className="space-y-3">
            {level.songs.map((song, i) => (
              <a
                key={song.url}
                href={song.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-xl bg-[#faf6f0] hover:bg-[#fef8ec] border border-[#e3d5c3] hover:border-[#b45309] p-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-[#3c2415] group-hover:text-[#b45309] transition-colors">
                      {i + 1}. {song.title} — {song.artist}
                    </div>
                    <div className="text-xs text-[#7a5c46] mt-1">{song.meta}</div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#9a7b60] group-hover:text-[#b45309] shrink-0 mt-0.5" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
