export type SongDifficulty = 'beginner' | 'intermediate';
export type SongLanguage = 'english' | 'hindi' | 'nepali';

export interface GuideSection {
  name: string;
  chords: string[];
  note?: string;
}

export interface SongSheet {
  id: string;
  title: string;
  artist: string;
  language: SongLanguage;
  key: string;
  capo?: number;
  tempo: number;
  timeSignature: string;
  difficulty: SongDifficulty;
  strumPattern?: string;
  description: string;
  /** Section-by-section chord progression guide (no copyrighted lyrics) */
  sections?: GuideSection[];
  /** Optional user-pasted ChordPro or 2-line sheet (stored locally only) */
  content?: string;
  /** Link to view licensed lyrics & chords on Ultimate Guitar */
  ugUrl?: string;
  isCustom?: boolean;
}

function ugSearchUrl(title: string, artist: string): string {
  const q = encodeURIComponent(`${title} ${artist}`);
  return `https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}`;
}

export const SONG_GUIDES: SongSheet[] = [
  // ── English Popular Guides ──
  {
    id: 'en-riptide',
    title: 'Riptide',
    artist: 'Vance Joy',
    language: 'english',
    key: 'C',
    capo: 1,
    tempo: 102,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – D – U',
    description: 'Fast, upbeat three-chord loop — one of the most popular beginner strum-along songs.',
    sections: [
      { name: 'Verse', chords: ['Am', 'G', 'C', 'C'], note: 'Quick switch from Am → G into a held C' },
      { name: 'Pre-Chorus', chords: ['Am', 'G', 'C', 'C'] },
      { name: 'Chorus', chords: ['Am', 'G', 'C', 'C'], note: 'Accent the upbeat on C' },
      { name: 'Bridge', chords: ['Am', 'G', 'C', 'F'], note: 'Subtle F color adds lift' },
    ],
    ugUrl: ugSearchUrl('Riptide', 'Vance Joy'),
  },
  {
    id: 'en-stand-by-me',
    title: 'Stand By Me',
    artist: 'Ben E. King',
    language: 'english',
    key: 'G',
    capo: 2,
    tempo: 118,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Timeless soul/pop progression (I – vi – IV – V) that repeats smoothly throughout the entire track.',
    sections: [
      { name: 'Intro', chords: ['G', 'G', 'Em', 'Em', 'C', 'D', 'G', 'G'] },
      { name: 'Verse', chords: ['G', 'G', 'Em', 'Em', 'C', 'D', 'G', 'G'], note: 'Keep steady palm-muted pulse if desired' },
      { name: 'Chorus', chords: ['G', 'G', 'Em', 'Em', 'C', 'D', 'G', 'G'] },
    ],
    ugUrl: ugSearchUrl('Stand By Me', 'Ben E. King'),
  },
  {
    id: 'en-knockin-on-heavens-door',
    title: "Knockin' on Heaven's Door",
    artist: 'Bob Dylan',
    language: 'english',
    key: 'G',
    tempo: 69,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Relaxed open-chord ballad alternating between Am and C on the turnaround.',
    sections: [
      { name: 'Verse', chords: ['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'], note: 'Slow, ringing acoustic strums' },
      { name: 'Chorus', chords: ['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'] },
    ],
    ugUrl: ugSearchUrl("Knockin' on Heaven's Door", 'Bob Dylan'),
  },
  {
    id: 'en-let-it-be',
    title: 'Let It Be',
    artist: 'The Beatles',
    language: 'english',
    key: 'C',
    tempo: 72,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Essential pop ballad progression combining C, G, Am, and the F barre chord.',
    sections: [
      { name: 'Verse', chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'] },
      { name: 'Chorus', chords: ['Am', 'G', 'F', 'C', 'C', 'G', 'F', 'C'] },
    ],
    ugUrl: ugSearchUrl('Let It Be', 'The Beatles'),
  },

  // ── Hindi Popular Guides ──
  {
    id: 'hi-tum-hi-ho',
    title: 'Tum Hi Ho',
    artist: 'Arijit Singh',
    language: 'hindi',
    key: 'Em',
    capo: 1,
    tempo: 94,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – UUD – UUD  (or soft arpeggio)',
    description: 'Emotional Bollywood ballad built around warm minor open chords with a gentle picking feel.',
    sections: [
      { name: 'Intro', chords: ['Em', 'Am', 'D', 'G'] },
      { name: 'Verse', chords: ['Em', 'Am', 'D', 'C', 'Em', 'Am', 'D', 'G'] },
      { name: 'Chorus', chords: ['Em', 'Am', 'D', 'G', 'C', 'Am', 'D', 'Em'], note: 'Let open strings breathe on Em and Am' },
    ],
    ugUrl: ugSearchUrl('Tum Hi Ho', 'Arijit Singh'),
  },
  {
    id: 'hi-channa-mereya',
    title: 'Channa Mereya',
    artist: 'Arijit Singh',
    language: 'hindi',
    key: 'Am',
    capo: 2,
    tempo: 84,
    timeSignature: '4/4',
    difficulty: 'intermediate',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Iconic modern Hindi melody pairing classic minor-key movement with a dramatic F → E7 pull.',
    sections: [
      { name: 'Verse', chords: ['Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'E7'] },
      { name: 'Chorus', chords: ['Am', 'G', 'F', 'E7', 'Am', 'G', 'F', 'C'], note: 'Emphasize the E7 tension before returning to Am' },
      { name: 'Bridge', chords: ['F', 'G', 'Am', 'Em', 'F', 'G', 'E7', 'Am'] },
    ],
    ugUrl: ugSearchUrl('Channa Mereya', 'Arijit Singh'),
  },
  {
    id: 'hi-ilahi',
    title: 'Ilahi',
    artist: 'Arijit Singh',
    language: 'hindi',
    key: 'G',
    capo: 2,
    tempo: 132,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – U – D – U – D – D – U',
    description: 'Bright travel anthem with energetic G, D, C, and Em changes — ideal for building right-hand rhythm.',
    sections: [
      { name: 'Intro', chords: ['G', 'D', 'Em', 'C'] },
      { name: 'Verse', chords: ['G', 'D', 'C', 'G', 'G', 'D', 'C', 'D'] },
      { name: 'Chorus', chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'G'] },
    ],
    ugUrl: ugSearchUrl('Ilahi', 'Arijit Singh'),
  },
  {
    id: 'hi-tujhe-dekha-toh',
    title: 'Tujhe Dekha Toh',
    artist: 'Kumar Sanu & Lata Mangeshkar',
    language: 'hindi',
    key: 'C',
    tempo: 100,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – D – U',
    description: 'Evergreen romantic classic using simple, bright open chords in the key of C.',
    sections: [
      { name: 'Chorus', chords: ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'] },
      { name: 'Verse', chords: ['C', 'G', 'F', 'C', 'Am', 'Dm', 'G', 'C'] },
    ],
    ugUrl: ugSearchUrl('Tujhe Dekha Toh', 'DDLJ'),
  },

  // ── Nepali Popular Guides ──
  {
    id: 'ne-resham-firiri',
    title: 'Resham Firiri',
    artist: 'Traditional Nepali Folk',
    language: 'nepali',
    key: 'G',
    tempo: 116,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – D – U  (bouncy folk feel)',
    description: 'Nepal’s most iconic folk melody — fun, lively 3-chord workout in open G major.',
    sections: [
      { name: 'Main Loop', chords: ['G', 'G', 'C', 'G', 'G', 'D', 'C', 'G'], note: 'Accent beats 2 and 4 for the folk groove' },
      { name: 'Verse', chords: ['G', 'C', 'D', 'G', 'G', 'C', 'D', 'G'] },
    ],
    ugUrl: ugSearchUrl('Resham Firiri', 'Nepali'),
  },
  {
    id: 'ne-phulko-aankhama',
    title: 'Phulko Aankhama',
    artist: 'Ani Choying Drolma',
    language: 'nepali',
    key: 'G',
    tempo: 86,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'Soft fingerpick or D – D – U – U – D – U',
    description: 'Peaceful, soulful Nepali classic with gentle G, Em, C, and D chord motion.',
    sections: [
      { name: 'Chorus', chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'D', 'G'] },
      { name: 'Verse', chords: ['G', 'C', 'D', 'G', 'Em', 'C', 'D', 'G'] },
    ],
    ugUrl: ugSearchUrl('Phulko Aankhama', 'Ani Choying Drolma'),
  },
  {
    id: 'ne-chitthi-bhitra',
    title: 'Chitthi Bhitra',
    artist: 'Sajjan Raj Vaidya',
    language: 'nepali',
    key: 'C',
    tempo: 96,
    timeSignature: '4/4',
    difficulty: 'intermediate',
    strumPattern: 'D – U – (mute) – D – U – D',
    description: 'Beloved contemporary Nepali acoustic song blending C, Am, F, and G with gentle dynamics.',
    sections: [
      { name: 'Intro', chords: ['C', 'G', 'Am', 'F'] },
      { name: 'Verse', chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'] },
      { name: 'Chorus', chords: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], note: 'Build strum volume going into the chorus' },
    ],
    ugUrl: ugSearchUrl('Chitthi Bhitra', 'Sajjan Raj Vaidya'),
  },
  {
    id: 'ne-hataarindai-bataasindai',
    title: 'Hataarindai Bataasindai',
    artist: 'Sajjan Raj Vaidya',
    language: 'nepali',
    key: 'G',
    tempo: 90,
    timeSignature: '4/4',
    difficulty: 'beginner',
    strumPattern: 'D – D – U – U – D – U',
    description: 'Warm, singable indie-folk Nepali progression using G, Em, C, and D open shapes.',
    sections: [
      { name: 'Intro', chords: ['G', 'Em', 'C', 'D'] },
      { name: 'Verse', chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D'] },
      { name: 'Chorus', chords: ['C', 'D', 'G', 'Em', 'C', 'D', 'G', 'G'] },
    ],
    ugUrl: ugSearchUrl('Hataarindai Bataasindai', 'Sajjan Raj Vaidya'),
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
  if (!trimmed || (trimmed.startsWith('[') && trimmed.endsWith(']'))) return false;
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

    const sectionMatch = trimmed.match(/^\[([^\]]+)\]$/);
    if (sectionMatch && !isChordToken(sectionMatch[1])) {
      parsed.push({ type: 'section', title: sectionMatch[1] });
      continue;
    }

    if (/\[[A-G][#b]?[^\]]*\]/.test(line)) {
      parsed.push({
        type: 'chords-lyrics',
        segments: parseChordProLine(line, transposeSteps),
      });
      continue;
    }

    if (isChordOnlyLine(line)) {
      const nextLine = rawLines[i + 1];
      if (nextLine !== undefined && nextLine.trim() !== '' && !isChordOnlyLine(nextLine) && !/^\[[^\]]+\]$/.test(nextLine.trim())) {
        parsed.push({
          type: 'chords-lyrics',
          segments: pairChordAndLyricLines(line, nextLine, transposeSteps),
        });
        i += 1;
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

export function extractSongChords(song: SongSheet, transposeSteps = 0): string[] {
  if (song.content) {
    return extractUniqueChords(parseSongContent(song.content, transposeSteps));
  }
  const set = new Set<string>();
  song.sections?.forEach((sec) => {
    sec.chords.forEach((c) => set.add(transposeChord(c, transposeSteps)));
  });
  return Array.from(set);
}
