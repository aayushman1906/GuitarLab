export type SongDifficulty = 'beginner' | 'intermediate';

export interface SongSheet {
  id: string;
  title: string;
  artist: string;
  key: string;
  tempo: number;
  timeSignature: string;
  difficulty: SongDifficulty;
  strumPattern?: string;
  description: string;
  /** ChordPro-style inline markup: [Am]There is a [C]house */
  content: string;
  isCustom?: boolean;
}

export const PUBLIC_DOMAIN_SONGS: SongSheet[] = [
  {
    id: 'house-of-the-rising-sun',
    title: 'House of the Rising Sun',
    artist: 'Traditional Folk',
    key: 'Am',
    tempo: 118,
    timeSignature: '6/8',
    difficulty: 'intermediate',
    strumPattern: 'Arpeggio: Bass – G – B – e – B – G',
    description: 'Classic minor folk progression that builds smooth switches into the F barre chord and E7 turnaround.',
    content: `[Verse 1]
There [Am]is a [C]house in [D]New Or[F]leans
They [Am]call the [C]Rising [E7]Sun
And it's [Am]been the [C]ruin of [D]many a poor [F]boy
And [Am]God, I [E7]know I'm [Am]one [C]  [D]  [F]  [Am]  [E7]

[Verse 2]
My [Am]mother [C]was a [D]tailor [F]
She [Am]sewed my [C]new blue [E7]jeans
My [Am]father [C]was a [D]gamblin' [F]man
[Am]Down in [E7]New Or[Am]leans [C]  [D]  [F]  [Am]  [E7]

[Verse 3]
Now the [Am]only [C]thing a [D]gambler [F]needs
Is a [Am]suitcase [C]and a [E7]trunk
And the [Am]only [C]time that [D]he'll be satis[F]fied
Is [Am]when he's [E7]all a-[Am]drunk [C]  [D]  [F]  [Am]  [E7]

[Verse 4]
So [Am]mothers, [C]tell your [D]child[F]ren
Not to [Am]do what [C]I have [E7]done
Spend your [Am]lives in [C]sin and [D]mise[F]ry
In the [Am]House of the [E7]Rising [Am]Sun [C]  [D]  [F]  [Am]  [E7]  [Am]`,
  },
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    artist: 'John Newton / Traditional',
    key: 'G',
    tempo: 92,
    timeSignature: '3/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U  (3/4 waltz)',
    description: 'Timeless three-chord anthem ideal for practicing relaxed open G, C, D, and Em transitions.',
    content: `[Verse 1]
A-[G]mazing grace, how [C]sweet the [G]sound
That saved a wretch like [D]me
I [G]once was lost, but [C]now am [G]found
Was [Em]blind, but [D]now I [G]see

[Verse 2]
'Twas [G]grace that taught my [C]heart to [G]fear
And grace my fears re-[D]lieved
How [G]precious did that [C]grace ap-[G]pear
The [Em]hour I [D]first be-[G]lieved

[Verse 3]
Through [G]many dangers, [C]toils and [G]snares
I have already [D]come
'Tis [G]grace hath brought me [C]safe thus [G]far
And [Em]grace will [D]lead me [G]home

[Verse 4]
When [G]we've been there ten [C]thousand [G]years
Bright shining as the [D]sun
We've [G]no less days to [C]sing God's [G]praise
Than [Em]when we'd [D]first be-[G]gun`,
  },
  {
    id: 'red-river-valley',
    title: 'Red River Valley',
    artist: 'Traditional Western',
    key: 'G',
    tempo: 96,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Warm campfire standard featuring open G, C, and a gentle D7 resolution.',
    content: `[Verse 1]
From this [G]valley they say you are [C]go-[G]ing
We will miss your bright eyes and sweet [D7]smile
For they [G]say you are taking the [C]sunshine
That has [D7]brightened our pathway a-[G]while

[Chorus]
Come and [G]sit by my side if you [C]love [G]me
Do not hasten to bid me a-[D7]dieu
Just re-[G]member the Red River [C]Valley
And the [D7]one who has loved you so [G]true

[Verse 2]
For a [G]long time my darling I've [C]wait-[G]ed
For the words that you never would [D7]say
Now the [G]last of my hopes has been [C]broken
For they [D7]tell me you're going a-[G]way

[Chorus]
Come and [G]sit by my side if you [C]love [G]me
Do not hasten to bid me a-[D7]dieu
Just re-[G]member the Red River [C]Valley
And the [D7]one who has loved you so [G]true`,
  },
  {
    id: 'scarborough-fair',
    title: 'Scarborough Fair',
    artist: 'Traditional English Ballad',
    key: 'Am',
    tempo: 108,
    timeSignature: '3/4',
    difficulty: 'intermediate',
    strumPattern: 'Gentle fingerpick or D – D – U',
    description: 'Haunting medieval melody in natural minor/Dorian colors using Am, G, C, Em, and D.',
    content: `[Verse 1]
Are you [Am]going to [G]Scarborough [Am]Fair?
[C]Parsley, [Am]sage, rose-[C]mary and [D]thyme [Am]
Re-[Am]member [C]me to one who [G]lives there
For [Am]she once [G]was a true [Em]love of [Am]mine

[Verse 2]
Tell her to [Am]make me a [G]cambric [Am]shirt
[C]Parsley, [Am]sage, rose-[C]mary and [D]thyme [Am]
With-[Am]out any [C]seams or [G]needlework
Then [Am]she'll be a [G]true love of [Em]mine [Am]

[Verse 3]
Tell her to [Am]find me an [G]acre of [Am]land
[C]Parsley, [Am]sage, rose-[C]mary and [D]thyme [Am]
Be-[Am]tween the salt [C]water and [G]the sea strand
Then [Am]she'll be a [G]true love of [Em]mine [Am]

[Verse 4]
Are you [Am]going to [G]Scarborough [Am]Fair?
[C]Parsley, [Am]sage, rose-[C]mary and [D]thyme [Am]
Re-[Am]member [C]me to one who [G]lives there
For [Am]she once [G]was a true [Em]love of [Am]mine`,
  },
  {
    id: 'swing-low-sweet-chariot',
    title: 'Swing Low, Sweet Chariot',
    artist: 'Traditional Spiritual',
    key: 'D',
    tempo: 88,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – D – U',
    description: 'Soulful three-chord progression in D major — great practice for the D, G, and A7 triangle.',
    content: `[Chorus]
Swing [D]low, sweet [G]chari-[D]ot
Coming for to carry me [A7]home
Swing [D]low, sweet [G]chari-[D]ot
Coming for to [A7]carry me [D]home

[Verse 1]
I [D]looked over Jordan, and [G]what did I [D]see
Coming for to carry me [A7]home
A [D]band of angels [G]coming after [D]me
Coming for to [A7]carry me [D]home

[Chorus]
Swing [D]low, sweet [G]chari-[D]ot
Coming for to carry me [A7]home
Swing [D]low, sweet [G]chari-[D]ot
Coming for to [A7]carry me [D]home

[Verse 2]
If [D]you get there be-[G]fore I [D]do
Coming for to carry me [A7]home
Tell [D]all my friends I'm [G]coming [D]too
Coming for to [A7]carry me [D]home`,
  },
  {
    id: 'auld-lang-syne',
    title: 'Auld Lang Syne',
    artist: 'Robert Burns / Traditional',
    key: 'G',
    tempo: 94,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Festive sing-along featuring steady changes between G, D7, C, and Em.',
    content: `[Verse 1]
Should [G]old ac-quaintance [D7]be for-got
And [Em]never brought to [C]mind?
Should [G]old ac-quaintance [D7]be for-got
And [Em]days of [C]auld [D7]lang [G]syne?

[Chorus]
For [G]auld lang [D7]syne, my dear
For [Em]auld lang [C]syne
We'll [G]take a cup of [D7]kindness yet
For [Em]days of [C]auld [D7]lang [G]syne

[Verse 2]
We [G]two have run a-[D7]bout the slopes
And [Em]picked the daisies [C]fine
We've [G]wandered many a [D7]weary foot
Since [Em]auld [C]lang [D7]syne [G]

[Chorus]
For [G]auld lang [D7]syne, my dear
For [Em]auld lang [C]syne
We'll [G]take a cup of [D7]kindness yet
For [Em]days of [C]auld [D7]lang [G]syne`,
  },
];

// ── Chord Parsing & Transposition Helpers ──

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const NOTE_TO_PC: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5,
  'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

const CHORD_TOKEN_RE = /^[A-G][#b]?(?:maj|min|m|dim|aug|sus|add|M|alt)?[0-9]*(?:[#b][0-9]+)*(?:\([^)]*\))?(?:\/[A-G][#b]?)?$/;

export function isChordToken(token: string): boolean {
  const cleaned = token.replace(/[|()[\]]/g, '').trim();
  if (!cleaned) return false;
  return CHORD_TOKEN_RE.test(cleaned);
}

export function isChordOnlyLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('[') && trimmed.endsWith(']')) return false;
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  const chordCount = tokens.filter(isChordToken).length;
  return chordCount >= 1 && chordCount / tokens.length >= 0.7;
}

export function transposeChord(chord: string, semitones: number): string {
  const steps = ((semitones % 12) + 12) % 12;
  if (steps === 0) return chord;

  const useFlats = chord.includes('b') && !chord.includes('#');
  const scale = useFlats ? FLAT_NOTES : SHARP_NOTES;

  return chord.replace(/^([A-G][#b]?)(.*?)(\/([A-G][#b]?))?$/, (match, root, suffix, _slash, bass) => {
    const pc = NOTE_TO_PC[root];
    if (pc === undefined) return match;
    const newRoot = scale[(pc + steps) % 12];
    if (bass && NOTE_TO_PC[bass] !== undefined) {
      const newBass = scale[(NOTE_TO_PC[bass] + steps) % 12];
      return `${newRoot}${suffix ?? ''}/${newBass}`;
    }
    return `${newRoot}${suffix ?? ''}`;
  });
}

export interface ChordLyricSegment {
  chord?: string;
  lyric: string;
}

export type ParsedLine =
  | { type: 'section'; title: string }
  | { type: 'empty' }
  | { type: 'chords-lyrics'; segments: ChordLyricSegment[] };

/** Parse a single ChordPro line like "[Am]There is a [C]house" */
function parseChordProLine(line: string, transposeSteps: number): ChordLyricSegment[] {
  const segments: ChordLyricSegment[] = [];
  const regex = /\[([^\]]+)\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let pendingChord: string | undefined;

  while ((match = regex.exec(line)) !== null) {
    const textBefore = line.slice(lastIndex, match.index);
    if (textBefore.length > 0 || pendingChord) {
      segments.push({ chord: pendingChord, lyric: textBefore });
    }
    pendingChord = transposeChord(match[1].trim(), transposeSteps);
    lastIndex = regex.lastIndex;
  }

  const tail = line.slice(lastIndex);
  if (tail.length > 0 || pendingChord) {
    segments.push({ chord: pendingChord, lyric: tail });
  }

  return segments.length > 0 ? segments : [{ lyric: '' }];
}

/** Pair a chord-only line with the lyric line right below it */
function pairChordAndLyricLines(
  chordLine: string,
  lyricLine: string,
  transposeSteps: number
): ChordLyricSegment[] {
  const matches = [...chordLine.matchAll(/(\S+)/g)];
  if (matches.length === 0) return [{ lyric: lyricLine }];

  const segments: ChordLyricSegment[] = [];
  const firstIdx = matches[0].index ?? 0;
  if (firstIdx > 0) {
    segments.push({ lyric: lyricLine.slice(0, firstIdx) });
  }

  matches.forEach((m, i) => {
    const start = m.index ?? 0;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? lyricLine.length) : Math.max(lyricLine.length, start + m[0].length);
    const lyricSlice = start < lyricLine.length ? lyricLine.slice(start, end) : ' '.repeat(Math.max(2, m[0].length + 1));
    segments.push({
      chord: transposeChord(m[0], transposeSteps),
      lyric: lyricSlice,
    });
  });

  return segments;
}

/** Universal parser: handles ChordPro (`[C]Hello`) AND Ultimate Guitar two-line format */
export function parseSongContent(content: string, transposeSteps = 0): ParsedLine[] {
  const rawLines = content.replace(/\r\n/g, '\n').split('\n');
  const parsed: ParsedLine[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      parsed.push({ type: 'empty' });
      continue;
    }

    // Section header like [Verse 1], [Chorus], [Bridge]
    const sectionMatch = trimmed.match(/^\[([^\]]+)\]$/);
    if (sectionMatch && !isChordToken(sectionMatch[1])) {
      parsed.push({ type: 'section', title: sectionMatch[1] });
      continue;
    }

    // Inline ChordPro format
    if (/\[[A-G][#b]?[^\]]*\]/.test(line)) {
      parsed.push({
        type: 'chords-lyrics',
        segments: parseChordProLine(line, transposeSteps),
      });
      continue;
    }

    // Ultimate Guitar two-line format (chord-only line followed by lyric line)
    if (isChordOnlyLine(line)) {
      const nextLine = rawLines[i + 1];
      if (nextLine !== undefined && nextLine.trim() !== '' && !isChordOnlyLine(nextLine) && !/^\[[^\]]+\]$/.test(nextLine.trim())) {
        parsed.push({
          type: 'chords-lyrics',
          segments: pairChordAndLyricLines(line, nextLine, transposeSteps),
        });
        i += 1; // consume paired lyric line
      } else {
        parsed.push({
          type: 'chords-lyrics',
          segments: pairChordAndLyricLines(line, '', transposeSteps),
        });
      }
      continue;
    }

    parsed.push({ type: 'chords-lyrics', segments: [{ lyric: line }] });
  }

  return parsed;
}

export function extractUniqueChords(lines: ParsedLine[]): string[] {
  const set = new Set<string>();
  for (const line of lines) {
    if (line.type === 'chords-lyrics') {
      for (const seg of line.segments) {
        if (seg.chord) set.add(seg.chord);
      }
    }
  }
  return Array.from(set);
}
