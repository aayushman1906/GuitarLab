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
    <div className="rounded-xl bg-[#f4ece0] border border-[#e3d5c3] p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7a5c46]">
          Live 12-Bin Chromagram
        </span>
        <span className="text-[11px] text-[#7a5c46]">
          {active ? 'Target tones highlighted in amber' : 'Start listening to view live pitch energy'}
        </span>
      </div>
      <div className="grid grid-cols-12 gap-1.5 items-end h-16">
        {PITCH_NAMES.map((name, idx) => {
          const val = Math.min(1, Math.max(0, chroma[idx] ?? 0));
          const isTarget = targetSet.has(idx);
          const heightPct = active ? Math.max(10, Math.round(val * 100)) : 12;

          return (
            <div key={name} className="flex flex-col items-center gap-1 h-full justify-end">
              <div className="w-full h-11 rounded-md bg-[#e8dccb] flex items-end overflow-hidden p-[1px]">
                <div
                  className="w-full rounded-[4px] transition-all duration-75"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: !active
                      ? '#cbb7a0'
                      : isTarget
                      ? val > 0.28
                        ? '#16a34a'
                        : '#b45309'
                      : val > 0.35
                      ? '#7a5c46'
                      : '#b89f86',
                  }}
                />
              </div>
              <span
                className={`text-[10px] font-mono font-semibold leading-none ${
                  isTarget ? 'text-[#b45309]' : 'text-[#8b6f56]'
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
