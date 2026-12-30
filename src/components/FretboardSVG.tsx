import { STRING_NAMES, type ChordDefinition } from '../data/chords';

interface FretboardSVGProps {
  chord: ChordDefinition;
  size?: 'sm' | 'md' | 'lg';
  showFingers?: boolean;
  showStringNames?: boolean;
}

export function FretboardSVG({
  chord,
  size = 'md',
  showFingers = true,
  showStringNames = true,
}: FretboardSVGProps) {
  const frettedValues = chord.fretNumbers.filter((f): f is number => f !== null && f > 0);
  const minFret = frettedValues.length > 0 ? Math.min(...frettedValues) : 1;
  const maxFret = frettedValues.length > 0 ? Math.max(...frettedValues) : 4;

  // Show from fret 1 if the chord fits within the first 5 frets
  const baseFret = maxFret <= 5 ? 1 : minFret;
  const numFrets = Math.max(4, maxFret - baseFret + 1 <= 5 ? 4 : maxFret - baseFret + 1);
  const displayFrets = Math.min(5, Math.max(4, numFrets));

  const dimensions =
    size === 'sm'
      ? { width: 118, height: 128, padX: 22, padTop: 24, padBottom: 20, dotR: 6.5, fontSize: 8.5 }
      : size === 'lg'
      ? { width: 256, height: 268, padX: 46, padTop: 46, padBottom: 34, dotR: 13.5, fontSize: 13 }
      : { width: 158, height: 168, padX: 28, padTop: 32, padBottom: 24, dotR: 9, fontSize: 10.5 };

  const { width, height, padX, padTop, padBottom, dotR, fontSize } = dimensions;
  const gridW = width - padX * 2;
  const gridH = height - padTop - padBottom;
  const stringSpacing = gridW / 5;
  const fretSpacing = gridH / displayFrets;

  const xForString = (s: number) => padX + s * stringSpacing;
  const yForFret = (f: number) => padTop + f * fretSpacing;
  const yForDot = (actualFret: number) => padTop + (actualFret - baseFret + 0.5) * fretSpacing;

  const markerY = padTop - (size === 'sm' ? 9 : size === 'lg' ? 16 : 12);
  const markerFontSize = size === 'sm' ? 9.5 : size === 'lg' ? 16 : 11.5;

  // Finger dot colors: root string gets copper-brass accent, other chord tones get warm ivory inlay
  const getDotColor = (stringIdx: number, actualFret: number) => {
    const midi = [40, 45, 50, 55, 59, 64][stringIdx] + actualFret;
    return midi % 12 === chord.rootPitchClass ? '#e09145' : '#f5f1e8';
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={`${chord.name} chord diagram, frets ${chord.frets}`}
      className="select-none shrink-0"
    >
      {/* Subtle dark rosewood fingerboard surface */}
      <rect
        x={padX}
        y={padTop}
        width={gridW}
        height={gridH}
        rx={2}
        fill="#221914"
      />

      {/* Base fret label when shifted above fret 1 */}
      {baseFret > 1 && (
        <text
          x={padX - (size === 'sm' ? 7 : size === 'lg' ? 12 : 9)}
          y={padTop + fretSpacing * 0.62}
          textAnchor="end"
          fill="#c6cfc8"
          fontSize={size === 'sm' ? 8.5 : size === 'lg' ? 13.5 : 10}
          fontWeight={700}
          fontFamily="var(--font-mono)"
        >
          {baseFret}fr
        </text>
      )}

      {/* Horizontal fret wires */}
      {Array.from({ length: displayFrets + 1 }).map((_, f) => (
        <line
          key={`fret-${f}`}
          x1={padX}
          y1={yForFret(f)}
          x2={padX + gridW}
          y2={yForFret(f)}
          stroke={f === 0 && baseFret === 1 ? '#f5f1e8' : '#5e4f42'}
          strokeWidth={f === 0 && baseFret === 1 ? (size === 'sm' ? 3.5 : size === 'lg' ? 6 : 4.5) : 1.3}
          strokeLinecap="round"
        />
      ))}

      {/* Vertical strings with realistic thickness */}
      {Array.from({ length: 6 }).map((_, s) => {
        const strokeW = size === 'sm' ? 1.5 - s * 0.14 : size === 'lg' ? 2.8 - s * 0.28 : 2 - s * 0.18;
        return (
          <line
            key={`str-${s}`}
            x1={xForString(s)}
            y1={padTop}
            x2={xForString(s)}
            y2={padTop + gridH}
            stroke="#b5a38e"
            strokeWidth={Math.max(0.85, strokeW)}
          />
        );
      })}

      {/* Open (O) / Muted (X) markers */}
      {chord.fretNumbers.map((fret, s) => {
        const cx = xForString(s);
        if (fret === null) {
          return (
            <text
              key={`mark-${s}`}
              x={cx}
              y={markerY + markerFontSize * 0.35}
              textAnchor="middle"
              fill="#d28d6e"
              fontSize={markerFontSize}
              fontWeight={700}
              fontFamily="var(--font-mono)"
            >
              ×
            </text>
          );
        }
        if (fret === 0) {
          const r = size === 'sm' ? 3.3 : size === 'lg' ? 6.2 : 4.2;
          return (
            <circle
              key={`mark-${s}`}
              cx={cx}
              cy={markerY}
              r={r}
              fill="none"
              stroke="#f5f1e8"
              strokeWidth={size === 'sm' ? 1.3 : 2}
            />
          );
        }
        return null;
      })}

      {/* Barre indicator bar */}
      {chord.barre && chord.barre.fret >= baseFret && chord.barre.fret < baseFret + displayFrets && (
        <rect
          x={xForString(chord.barre.fromString) - dotR}
          y={yForDot(chord.barre.fret) - dotR}
          width={xForString(chord.barre.toString) - xForString(chord.barre.fromString) + dotR * 2}
          height={dotR * 2}
          rx={dotR}
          fill="#e7dfd1"
          opacity={0.92}
        />
      )}

      {/* Fretted finger dots */}
      {chord.fretNumbers.map((fret, s) => {
        if (fret === null || fret === 0) return null;
        if (fret < baseFret || fret >= baseFret + displayFrets) return null;

        const cx = xForString(s);
        const cy = yForDot(fret);
        const finger = chord.fingers[s];
        const fill = getDotColor(s, fret);

        return (
          <g key={`dot-${s}`}>
            <circle
              cx={cx}
              cy={cy}
              r={dotR}
              fill={fill}
              stroke="#14100a"
              strokeWidth={size === 'sm' ? 1 : 1.5}
            />
            {showFingers && finger !== null && (
              <text
                x={cx}
                y={cy + fontSize * 0.36}
                textAnchor="middle"
                fill="#14100a"
                fontSize={fontSize}
                fontWeight={700}
                fontFamily="var(--font-sans)"
              >
                {finger}
              </text>
            )}
          </g>
        );
      })}

      {/* String labels at bottom */}
      {showStringNames &&
        STRING_NAMES.map((label, s) => (
          <text
            key={`lbl-${s}`}
            x={xForString(s)}
            y={height - (size === 'sm' ? 6 : size === 'lg' ? 11 : 7)}
            textAnchor="middle"
            fill="#8fa098"
            fontSize={size === 'sm' ? 8 : size === 'lg' ? 12.5 : 9.5}
            fontWeight={600}
            fontFamily="var(--font-mono)"
          >
            {label}
          </text>
        ))}
    </svg>
  );
}
