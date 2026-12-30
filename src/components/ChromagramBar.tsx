import { PITCH_NAMES } from '../data/chords';

interface ChromagramBarProps {
  chroma: number[];
  targetPitchClasses?: number[];
  active?: boolean;
}

export function ChromagramBar({
  chroma,
  targetPitchClasses = [],
  active = false,
}: ChromagramBarProps) {
  const targetSet = new Set(targetPitchClasses);

  return (
    <div className="rounded-xl bg-[#121916] border border-[#2b3a33] p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c6cfc8]">
          Live 12-Bin Chromagram
        </span>
        <span className="text-[11px] text-[#8fa098]">
          {active ? 'Target tones highlighted in brass' : 'Start listening to view live pitch energy'}
        </span>
      </div>
      <div className="grid grid-cols-12 gap-1.5 items-end h-16">
        {PITCH_NAMES.map((name, idx) => {
          const val = Math.min(1, Math.max(0, chroma[idx] ?? 0));
          const isTarget = targetSet.has(idx);
          const heightPct = active ? Math.max(10, Math.round(val * 100)) : 12;

          return (
            <div key={name} className="flex flex-col items-center gap-1 h-full justify-end">
              <div className="w-full h-11 rounded-md bg-[#23302a] flex items-end overflow-hidden p-[1px]">
                <div
                  className="w-full rounded-[4px] transition-all duration-75"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: !active
                      ? '#3a4d44'
                      : isTarget
                      ? val > 0.28
                        ? '#2eb872'
                        : '#e09145'
                      : val > 0.35
                      ? '#8fa098'
                      : '#42574d',
                  }}
                />
              </div>
              <span
                className={`text-[10px] font-mono font-semibold leading-none ${
                  isTarget ? 'text-[#f3c078]' : 'text-[#8fa098]'
                }`}
              >
                {name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
