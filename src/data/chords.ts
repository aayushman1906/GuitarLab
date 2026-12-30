export type LevelId = 'beginner' | 'intermediate' | 'advanced';
export type ViewId = 'overview' | 'practice' | LevelId | 'mixup' | 'songs' | 'games';

export interface BarreSpec {
  fret: number;
  fromString: number; // 0 = low E, 5 = high e
  toString: number;
  finger: number;
}

export interface ChordDefinition {
  id: string;
  name: string;
  level: LevelId;
  frets: string; // e.g. 'x32010'
  fretNumbers: (number | null)[]; // length 6, null = muted
  fingers: (number | null)[]; // length 6, 0/null = open or muted, 1-4 = index-pinky
  barre?: BarreSpec;
  soundDescription: string;
  tip: string;
  midiNotes: number[]; // sounded notes from low E to high e
  pitchClasses: number[]; // unique pitch classes (0=C .. 11=B)
  rootPitchClass: number;
  corePitchClasses: number[]; // prioritized tones for template matching
}

export interface ProgressionStage {
  id: string;
  title: string;
  chords: string[];
  beatsPerChord?: number[]; // optional override per chord (e.g. split bar 2+2)
  note: string;
}

export interface CompositionSection {
  name: string;
  tag?: string;
  bars: string[]; // chord names in playback order
  note?: string;
  beatsPerBar?: Record<number, number>; // optional index -> beats override
}

export interface Composition {
  title: string;
  bpm: number;
  feel: string;
  keyCenter?: string;
  dynamics?: string;
  chordsUsed: string;
  sections: CompositionSection[];
}

export interface RecommendedSong {
  title: string;
  artist: string;
  meta: string;
  url: string;
}

export interface LevelInfo {
  id: LevelId;
  number: number;
  label: string;
  shortLabel: string;
  subtitle: string;
  chordCount: number;
  chordIds: string[];
  stages: ProgressionStage[];
  composition: Composition;
  songs: RecommendedSong[];
}

export const PITCH_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const;

// Standard tuning MIDI note numbers for E2, A2, D3, G3, B3, E4
export const STANDARD_TUNING_MIDI = [40, 45, 50, 55, 59, 64] as const;
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'] as const;

const ROOT_PC_MAP: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
  F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9,
  'A#': 10, Bb: 10, B: 11,
};

function parseFrets(frets: string): (number | null)[] {
  return frets.split('').map((ch) => (ch.toLowerCase() === 'x' ? null : Number(ch)));
}

function getRootPitchClass(name: string): number {
  const match = name.match(/^([A-G][#b]?)/);
  if (!match) return 0;
  return ROOT_PC_MAP[match[1]] ?? 0;
}

interface RawChord {
  name: string;
  level: LevelId;
  frets: string;
  fingers: (number | null)[];
  barre?: BarreSpec;
  soundDescription: string;
  tip: string;
}

const RAW_CHORDS: RawChord[] = [
  // ── Level 1 — Beginner (10) ──
  {
    name: 'C',
    level: 'beginner',
    frets: 'x32010',
    fingers: [null, 3, 2, null, 1, null],
    soundDescription: 'Bright, stable major; foundation of the key of C',
    tip: 'Curve your fingers upright so the open G and high e strings ring cleanly; avoid hitting the low E string.',
  },
  {
    name: 'G',
    level: 'beginner',
    frets: '320003',
    fingers: [2, 1, null, null, null, 3],
    soundDescription: 'Full, ringing major; staple of acoustic rock and folk',
    tip: 'Anchor your ring finger on the 3rd fret of high e (or B string 3rd fret for the 4-finger version) to make switching to D effortless.',
  },
  {
    name: 'D',
    level: 'beginner',
    frets: 'xx0232',
    fingers: [null, null, null, 1, 3, 2],
    soundDescription: 'Crisp, uplifting major; common in keys of G and D',
    tip: 'Strum only from the open D string down. Keep your ring finger on B-string fret 3 as an anchor when moving to G.',
  },
  {
    name: 'A',
    level: 'beginner',
    frets: 'x02220',
    fingers: [null, null, 1, 2, 3, null],
    soundDescription: 'Strong, straightforward major',
    tip: 'Cluster fingers 1–2–3 tightly behind fret 2 so the open high e string rings clearly without muting.',
  },
  {
    name: 'E',
    level: 'beginner',
    frets: '022100',
    fingers: [null, 2, 3, 1, null, null],
    soundDescription: 'Big, resonant major using all six strings',
    tip: 'Strum all six strings freely. Your index finger stays on the G string when sliding up to A.',
  },
  {
    name: 'Am',
    level: 'beginner',
    frets: 'x02210',
    fingers: [null, null, 2, 3, 1, null],
    soundDescription: 'Warm, melancholic minor; relative minor of C',
    tip: 'Same shape as E shifted down one string. Between C and Am, only your ring finger needs to move.',
  },
  {
    name: 'Em',
    level: 'beginner',
    frets: '022000',
    fingers: [null, 2, 3, null, null, null],
    soundDescription: 'Dark, easy two-finger minor',
    tip: 'Use your middle and ring fingers so adding your index finger switches right into E major.',
  },
  {
    name: 'Dm',
    level: 'beginner',
    frets: 'xx0231',
    fingers: [null, null, null, 2, 3, 1],
    soundDescription: 'Moody, tense minor; common in ballads',
    tip: 'Strum the top four strings only. Place your index finger right behind fret 1 on high e so it speaks clearly.',
  },
  {
    name: 'A7',
    level: 'beginner',
    frets: 'x02020',
    fingers: [null, null, 1, null, 2, null],
    soundDescription: 'Bluesy, leading pull toward D',
    tip: 'Leave the open G string wide open between your two fretted fingers to highlight the bluesy seventh.',
  },
  {
    name: 'E7',
    level: 'beginner',
    frets: '020100',
    fingers: [null, 2, null, 1, null, null],
    soundDescription: 'Bluesy, driving pull toward A',
    tip: 'Just lift your ring finger from E major—let the open D string chime through for classic turnaround tension.',
  },

  // ── Level 2 — Intermediate (15) ──
  {
    name: 'F',
    level: 'intermediate',
    frets: '133211',
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, fromString: 0, toString: 5, finger: 1 },
    soundDescription: 'Essential E-shape major barre chord',
    tip: 'Roll your index finger slightly onto its bony outer edge just behind fret 1 and relax your wrist—don’t clamp with the thumb.',
  },
  {
    name: 'Bm',
    level: 'intermediate',
    frets: 'x24432',
    fingers: [null, 1, 3, 4, 2, 1],
    barre: { fret: 2, fromString: 1, toString: 5, finger: 1 },
    soundDescription: 'Essential A-shape minor barre chord',
    tip: 'Touch the tip of your index finger lightly against the low E string to mute it while barring strings A through e.',
  },
  {
    name: 'F#m',
    level: 'intermediate',
    frets: '244222',
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 2, fromString: 0, toString: 5, finger: 1 },
    soundDescription: 'E-shape minor barre; common in keys of A and D',
    tip: 'Think of F#m as an F barre shifted up one fret with the middle finger lifted off the G string.',
  },
  {
    name: 'C#m',
    level: 'intermediate',
    frets: 'x46654',
    fingers: [null, 1, 3, 4, 2, 1],
    barre: { fret: 4, fromString: 1, toString: 5, finger: 1 },
    soundDescription: 'A-shape minor barre; staple of E-major progressions',
    tip: 'Same shape as Bm slid up two frets to fret 4. Keep the elbow tucked naturally and press right behind the fret wire.',
  },
  {
    name: 'B7',
    level: 'intermediate',
    frets: 'x21202',
    fingers: [null, 2, 1, 3, null, 4],
    soundDescription: 'Classic blues and folk turnaround in E',
    tip: 'Plant your middle finger on A-string fret 2 first, then build the triangle around it and drop your pinky on high e.',
  },
  {
    name: 'G7',
    level: 'intermediate',
    frets: '320001',
    fingers: [3, 2, null, null, null, 1],
    soundDescription: 'Strong dominant pull back to C',
    tip: 'Notice it stretches slightly like C major pulled wider. Keep your forearm angled gently forward so the index finger reaches fret 1 cleanly.',
  },
  {
    name: 'C7',
    level: 'intermediate',
    frets: 'x32310',
    fingers: [null, 3, 2, 4, 1, null],
    soundDescription: 'Bluesy dominant pull toward F',
    tip: 'Start with a regular C major shape and simply tuck your pinky onto fret 3 of the G string.',
  },
  {
    name: 'D7',
    level: 'intermediate',
    frets: 'xx0212',
    fingers: [null, null, null, 2, 1, 3],
    soundDescription: 'Bright dominant pull toward G',
    tip: 'A mirror image of D major pointing toward the headstock. Strum from the open D string.',
  },
  {
    name: 'Cmaj7',
    level: 'intermediate',
    frets: 'x32000',
    fingers: [null, 3, 2, null, null, null],
    soundDescription: 'Dreamy, jazzy major',
    tip: 'Lift your index finger off a regular C major chord and let the open B string float over the harmony.',
  },
  {
    name: 'Gmaj7',
    level: 'intermediate',
    frets: '320002',
    fingers: [2, 1, null, null, null, 3],
    soundDescription: 'Smooth, bittersweet major',
    tip: 'Drop the top note of G major by one fret (from 3 to 2) using your ring finger or index finger for an effortless dreamy shimmer.',
  },
  {
    name: 'Am7',
    level: 'intermediate',
    frets: 'x02010',
    fingers: [null, null, 2, null, 1, null],
    soundDescription: 'Open, mellow minor',
    tip: 'Lift your ring finger from Am so the open G string rings between the two fretted notes.',
  },
  {
    name: 'Em7',
    level: 'intermediate',
    frets: '020000',
    fingers: [null, 2, null, null, null, null],
    soundDescription: 'Airy, one-finger minor',
    tip: 'One finger on the A string, five open strings—keep your arch tall so the open D string never buzzes.',
  },
  {
    name: 'Dsus4',
    level: 'intermediate',
    frets: 'xx0233',
    fingers: [null, null, null, 1, 3, 4],
    soundDescription: 'Suspended tension that resolves cleanly to D',
    tip: 'Add your pinky directly beneath your ring finger on high e fret 3, then lift it to resolve back to D or switch to D7.',
  },
  {
    name: 'Asus2',
    level: 'intermediate',
    frets: 'x02200',
    fingers: [null, null, 1, 2, null, null],
    soundDescription: 'Wide, shimmering alternative to A',
    tip: 'Play an A major grip without the B-string finger. Let both open top strings ring against the bass.',
  },
  {
    name: 'Cadd9',
    level: 'intermediate',
    frets: 'x32033',
    fingers: [null, 2, 1, null, 3, 4],
    soundDescription: 'Sparkling pop/rock substitute for C',
    tip: 'Keep fingers 3 and 4 locked on the 3rd fret of B and high e—they act as a super-fast bridge to 4-finger G and Dsus4.',
  },

  // ── Level 3 — Advanced (20) ──
  {
    name: 'Cmaj9',
    level: 'advanced',
    frets: 'x32430',
    fingers: [null, 2, 1, 4, 3, null],
    soundDescription: 'Lush, shimmering tonic for neo-soul and jazz',
    tip: 'Use a gentle thumb-and-fingers pluck and keep your wrist relaxed so the open high e rings beside the fret 3 B note.',
  },
  {
    name: 'Dmaj9',
    level: 'advanced',
    frets: 'x5465x',
    fingers: [null, 2, 1, 4, 3, null],
    soundDescription: 'Tight, warm jazz major grip',
    tip: 'Identical left-hand shape to Cmaj9 moved up to fret 5, with the high e string lightly muted by your ring finger.',
  },
  {
    name: 'Em9',
    level: 'advanced',
    frets: '020032',
    fingers: [null, 1, null, null, 3, 2],
    soundDescription: 'Deep, atmospheric minor',
    tip: 'Let the open low E, D, and G strings drone richly beneath the tightly clustered top notes.',
  },
  {
    name: 'C9',
    level: 'advanced',
    frets: 'x32333',
    fingers: [null, 2, 1, 3, 3, 3],
    barre: { fret: 3, fromString: 3, toString: 5, finger: 3 },
    soundDescription: 'Punchy funk, soul, and blues staple',
    tip: 'Mini-barre strings G, B, and high e at fret 3 with the pad of your ring finger; mute the low E with your middle finger tip.',
  },
  {
    name: 'C6/9',
    level: 'advanced',
    frets: 'x32233',
    fingers: [null, 2, 1, 1, 3, 4],
    barre: { fret: 2, fromString: 2, toString: 3, finger: 1 },
    soundDescription: 'Smooth, open-ended bossa nova ending chord',
    tip: 'Flatten your index finger slightly across D and G at fret 2 while curving fingers 3 and 4 onto fret 3 of B and e.',
  },
  {
    name: 'Dm11',
    level: 'advanced',
    frets: 'x5556x',
    fingers: [null, 1, 1, 1, 2, null],
    barre: { fret: 5, fromString: 1, toString: 3, finger: 1 },
    soundDescription: 'Floaty, modal minor grip',
    tip: 'Barre A, D, and G at fret 5 with your index finger and drop your middle finger on B fret 6. Let the underside of your finger mute high e.',
  },
  {
    name: 'G13',
    level: 'advanced',
    frets: '3x345x',
    fingers: [1, null, 2, 3, 4, null],
    soundDescription: 'Sophisticated dominant with a bright top note',
    tip: 'Mute the A string naturally with the fleshy underside of your index finger and avoid striking the high e string.',
  },
  {
    name: 'A13',
    level: 'advanced',
    frets: '5x567x',
    fingers: [1, null, 2, 3, 4, null],
    soundDescription: 'Classic jazz turnaround dominant',
    tip: 'Exact same G13 voicing slid cleanly up two frets to fret 5. Great voice-leading into Dm11.',
  },
  {
    name: 'Am13',
    level: 'advanced',
    frets: '5x557x',
    fingers: [1, null, 2, 3, 4, null],
    soundDescription: 'Moody, Dorian-flavored minor',
    tip: 'Or barre fret 5 across E-D-G with index and reach pinky to B fret 7. Mute A and high e for maximum clarity.',
  },
  {
    name: 'F#m7b5',
    level: 'advanced',
    frets: '2x221x',
    fingers: [2, null, 3, 4, 1, null],
    soundDescription: 'Half-diminished; ii chord in minor keys',
    tip: 'Plant your index on B fret 1, middle on low E fret 2, then stack ring and pinky on D and G at fret 2. Naturally mutes A and e.',
  },
  {
    name: 'Bm7b5',
    level: 'advanced',
    frets: 'x2323x',
    fingers: [null, 1, 3, 2, 4, null],
    soundDescription: 'Half-diminished; leads smoothly into E7 → Am',
    tip: 'Use the classic A-string-root box: index and middle on fret 2 (A & G), ring and pinky on fret 3 (D & B).',
  },
  {
    name: 'G#dim7',
    level: 'advanced',
    frets: '4x343x',
    fingers: [2, null, 1, 3, 1, null],
    soundDescription: 'Tense, symmetrical passing chord into Am',
    tip: 'Every 3 frets up the neck repeats this exact same diminished chord! Keep A and high e muted for crisp tension.',
  },
  {
    name: 'Caug',
    level: 'advanced',
    frets: 'x32110',
    fingers: [null, 4, 3, 1, 2, null],
    soundDescription: 'Dreamy, unresolved lift between C and F',
    tip: 'Start from C major and raise the G string by one fret (G#). Let the open high e add a glassy overtone.',
  },
  {
    name: 'Cm(maj7)',
    level: 'advanced',
    frets: 'x35443',
    fingers: [null, 1, 4, 2, 3, 1],
    barre: { fret: 3, fromString: 1, toString: 5, finger: 1 },
    soundDescription: 'Noir/spy-movie tension chord',
    tip: 'Barre fret 3 from A to e, then tuck your middle/ring fingers tightly onto fret 4 (G and B) and pinky onto D fret 5.',
  },
  {
    name: 'E7#9',
    level: 'advanced',
    frets: 'x7678x',
    fingers: [null, 2, 1, 3, 4, null],
    soundDescription: 'Gritty “Hendrix chord” for rock and blues',
    tip: 'Keep the fretting tight at frets 6–8 so the clash between G# (3rd) and G (sharp 9) bites cleanly without buzzing.',
  },
  {
    name: 'A7b9',
    level: 'advanced',
    frets: 'x02323',
    fingers: [null, null, 1, 3, 2, 4],
    soundDescription: 'Dramatic, dark pull into Dm',
    tip: 'That top 4-string shape is identical to a movable dim7 grip—pair it with the open A bass for an instant cinematic resolve to Dm.',
  },
  {
    name: 'G7#5',
    level: 'advanced',
    frets: '3x344x',
    fingers: [1, null, 2, 3, 4, null],
    soundDescription: 'Augmented dominant for smooth chromatic motion',
    tip: 'Compare G13 (3x345x) and G7#5 (3x344x): just drop your pinky one fret on the B string for lush chromatic pull.',
  },
  {
    name: 'A7b13',
    level: 'advanced',
    frets: '5x566x',
    fingers: [1, null, 2, 3, 4, null],
    soundDescription: 'Jazzy, melancholic altered dominant',
    tip: 'Just slide G7#5 up two frets to fret 5. Listen to how smoothly the top B-string note leads into Dm11.',
  },
  {
    name: 'C7alt',
    level: 'advanced',
    frets: 'x32344',
    fingers: [null, 2, 1, 3, 4, 4],
    barre: { fret: 4, fromString: 4, toString: 5, finger: 4 },
    soundDescription: 'Dense altered tension (7#5#9) resolving to F or Fm',
    tip: 'Collapse the pad of your pinky across both B and high e at fret 4, or strum only A–D–G–B if your pinky prefers a single string.',
  },
  {
    name: 'Gmaj7#11',
    level: 'advanced',
    frets: '3x442x',
    fingers: [2, null, 3, 4, 1, null],
    soundDescription: 'Bright, Lydian, cinematic major chord',
    tip: 'Keep the A and high e strings gently muted so the sparkling C# (#11) on B fret 2 sings clearly above the warm Gmaj7 core.',
  },
];

function buildChord(raw: RawChord): ChordDefinition {
  const fretNumbers = parseFrets(raw.frets);
  const midiNotes: number[] = [];
  const pitchClassSet = new Set<number>();
  const pitchClassCounts = new Map<number, number>();

  fretNumbers.forEach((fret, stringIdx) => {
    if (fret !== null) {
      const midi = STANDARD_TUNING_MIDI[stringIdx] + fret;
      midiNotes.push(midi);
      const pc = midi % 12;
      pitchClassSet.add(pc);
      pitchClassCounts.set(pc, (pitchClassCounts.get(pc) ?? 0) + 1);
    }
  });

  const rootPitchClass = getRootPitchClass(raw.name);
  const pitchClasses = Array.from(pitchClassSet);

  // Core tones prioritize root and upper unique voices
  const corePitchClasses = pitchClasses.filter((pc) => pc === rootPitchClass || (pitchClassCounts.get(pc) ?? 0) >= 1);

  return {
    id: raw.name,
    name: raw.name,
    level: raw.level,
    frets: raw.frets,
    fretNumbers,
    fingers: raw.fingers,
    barre: raw.barre,
    soundDescription: raw.soundDescription,
    tip: raw.tip,
    midiNotes,
    pitchClasses,
    rootPitchClass,
    corePitchClasses,
  };
}

export const CHORDS: ChordDefinition[] = RAW_CHORDS.map(buildChord);

export const CHORD_MAP: Record<string, ChordDefinition> = Object.fromEntries(
  CHORDS.map((c) => [c.name, c])
);

export const LEVELS: LevelInfo[] = [
  {
    id: 'beginner',
    number: 1,
    label: 'Level 1 — Beginner',
    shortLabel: 'Beginner',
    subtitle: 'These open-position chords cover the core harmony behind most folk, pop, and rock songs.',
    chordCount: 10,
    chordIds: ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'A7', 'E7'],
    stages: [
      {
        id: 'beg-1',
        title: 'Stage 1 — Learn C, G, D',
        chords: ['G', 'D', 'C', 'D'],
        note: 'Keep your ring finger planted on the 3rd fret of the B string when moving between G and D for smoother switches.',
      },
      {
        id: 'beg-2',
        title: 'Stage 2 — Add Em, Am',
        chords: ['C', 'G', 'Am', 'Em'],
        note: 'Between C and Am, only your ring finger moves; keep your index and middle fingers anchored.',
      },
      {
        id: 'beg-3',
        title: 'Stage 3 — Add A, E',
        chords: ['A', 'D', 'E', 'A'],
        note: 'Slide your index finger cleanly along the G string between E (1st fret) and A (2nd fret).',
      },
      {
        id: 'beg-4a',
        title: 'Stage 4A — Add Dm, A7',
        chords: ['Dm', 'G', 'C', 'A7'],
        note: 'Listen to how A7 pulls back toward Dm to restart the loop smoothly.',
      },
      {
        id: 'beg-4b',
        title: 'Stage 4B — Add Dm, E7',
        chords: ['Am', 'Dm', 'E7', 'Am'],
        note: 'Feel how the bright E7 turnaround resolves strongly into Am.',
      },
    ],
    composition: {
      title: 'First Light',
      bpm: 85,
      feel: 'Warm acoustic strum (D – D – U – U – D – U)',
      chordsUsed: 'All 10 Basic chords',
      sections: [
        { name: 'Intro', bars: ['G', 'D', 'C', 'D'], note: 'x1' },
        { name: 'Verse', bars: ['C', 'G', 'Am', 'Em', 'Dm', 'G', 'C', 'A7'] },
        { name: 'Chorus', bars: ['A', 'D', 'E', 'A', 'A', 'D', 'E7', 'A'] },
        { name: 'Bridge', bars: ['Am', 'Dm', 'E7', 'Am', 'G', 'D', 'C', 'G'] },
        { name: 'Outro', bars: ['C', 'Em', 'Dm', 'G', 'C'], note: 'Ring out on final C' },
      ],
    },
    songs: [
      {
        title: "Knockin' on Heaven's Door",
        artist: 'Bob Dylan',
        meta: 'Key: G | Main chords: G, D, Am, C | Absolute Beginner',
        url: 'https://tabs.ultimate-guitar.com/tab/bob-dylan/knockin-on-heavens-door-chords-66559',
      },
      {
        title: 'Stand By Me',
        artist: 'Ben E. King',
        meta: 'Key: A (Capo 2) | Main chords: G, Em, C, D | Absolute Beginner',
        url: 'https://tabs.ultimate-guitar.com/tab/ben-e-king/stand-by-me-chords-1724608',
      },
      {
        title: 'Bad Moon Rising',
        artist: 'Creedence Clearwater Revival',
        meta: 'Key: D | Main chords: D, A, G | Absolute Beginner',
        url: 'https://tabs.ultimate-guitar.com/tab/creedence-clearwater-revival/bad-moon-rising-chords-15892',
      },
    ],
  },
  {
    id: 'intermediate',
    number: 2,
    label: 'Level 2 — Intermediate',
    shortLabel: 'Intermediate',
    subtitle: 'These shapes add barre chords, suspended voicings, and open sevenths for richer tone and stronger forward motion.',
    chordCount: 15,
    chordIds: ['F', 'Bm', 'F#m', 'C#m', 'B7', 'G7', 'C7', 'D7', 'Cmaj7', 'Gmaj7', 'Am7', 'Em7', 'Dsus4', 'Asus2', 'Cadd9'],
    stages: [
      {
        id: 'int-1',
        title: 'Stage 1 — Learn F, G7, C7, Cmaj7',
        chords: ['Cmaj7', 'F', 'C7', 'G7'],
        note: 'Keep your wrist relaxed and press just behind the fret wire on the F barre so every string rings cleanly.',
      },
      {
        id: 'int-2',
        title: 'Stage 2 — Add Gmaj7, Em7, Cadd9, Dsus4, D7',
        chords: ['Gmaj7', 'Em7', 'Cadd9', 'Dsus4', 'D7'],
        beatsPerChord: [4, 4, 4, 2, 2],
        note: 'Split the final bar: play Dsus4 for 2 beats and D7 for 2 beats to hear the resolution back to Gmaj7.',
      },
      {
        id: 'int-3a',
        title: 'Stage 3A — Add Bm, F#m',
        chords: ['D', 'Bm', 'F#m', 'G'],
        note: 'Bm and F#m use identical barre pressure; focus on keeping the high strings clear.',
      },
      {
        id: 'int-3b',
        title: 'Stage 3B — Add Am7, D7, Gmaj7, Em7',
        chords: ['Am7', 'D7', 'Gmaj7', 'Em7'],
        note: 'Relax into the open resonance of Am7 and Em7 between the brighter sevenths.',
      },
      {
        id: 'int-4',
        title: 'Stage 4 — Add C#m, B7, Asus2',
        chords: ['E', 'C#m', 'Asus2', 'B7'],
        note: 'Let the open strings on Asus2 and E ring wide against the tighter barre grip of C#m.',
      },
    ],
    composition: {
      title: 'Open Road',
      bpm: 96,
      feel: 'Driving folk-rock or fingerpicked arpeggio',
      chordsUsed: 'All 15 Intermediate chords',
      sections: [
        { name: 'Intro', bars: ['Gmaj7', 'Em7', 'Cadd9', 'Dsus4', 'D7'], note: 'Dsus4 / D7 share a bar (2+2 beats)' },
        { name: 'Verse', bars: ['Cmaj7', 'F', 'Am7', 'G7', 'Cmaj7', 'C7', 'F', 'G7'] },
        { name: 'Chorus', bars: ['D', 'Bm', 'F#m', 'G', 'Am7', 'D7', 'Gmaj7', 'Em7'] },
        { name: 'Bridge', bars: ['E', 'C#m', 'Asus2', 'B7', 'E', 'C#m', 'Asus2', 'B7'], note: 'x2' },
        { name: 'Outro', bars: ['Cadd9', 'Dsus4', 'D7', 'Gmaj7'], note: 'Let ring on Gmaj7' },
      ],
    },
    songs: [
      {
        title: 'Hallelujah',
        artist: 'Leonard Cohen',
        meta: 'Key: C (Capo 5) | Features G, Em, C, D, and B7',
        url: 'https://tabs.ultimate-guitar.com/tab/leonard-cohen/hallelujah-chords-64977',
      },
      {
        title: 'Creep',
        artist: 'Radiohead',
        meta: 'Key: G | Barre-chord workout: G, B, C, Cm',
        url: 'https://tabs.ultimate-guitar.com/tab/radiohead/creep-chords-4169',
      },
      {
        title: 'Hotel California',
        artist: 'Eagles',
        meta: 'Key: Bm (Capo 2) | Features Am, E7, G, D, F, C, Dm',
        url: 'https://tabs.ultimate-guitar.com/tab/eagles/hotel-california-chords-46190',
      },
    ],
  },
  {
    id: 'advanced',
    number: 3,
    label: 'Level 3 — Advanced',
    shortLabel: 'Advanced',
    subtitle: 'Extended 9th, 11th, and 13th chords, diminished shapes, and altered dominants bring jazz, neo-soul, and cinematic color.',
    chordCount: 20,
    chordIds: [
      'Cmaj9', 'Dmaj9', 'Em9', 'C9', 'C6/9', 'Dm11', 'G13', 'A13', 'Am13', 'F#m7b5',
      'Bm7b5', 'G#dim7', 'Caug', 'Cm(maj7)', 'E7#9', 'A7b9', 'G7#5', 'A7b13', 'C7alt', 'Gmaj7#11',
    ],
    stages: [
      {
        id: 'adv-1',
        title: 'Stage 1 — Learn Cmaj9, Dm11, G13, C6/9',
        chords: ['Dm11', 'G13', 'Cmaj9', 'C6/9'],
        note: 'Try a gentle bossa nova pluck (thumb on bass, fingers on top strings) to let the upper extensions shine.',
      },
      {
        id: 'adv-2',
        title: 'Stage 2 — Add Dmaj9, Em9, Am13, Gmaj7#11',
        chords: ['Em9', 'Am13', 'Dmaj9', 'Gmaj7#11'],
        note: 'Lightly mute unused strings with the undersides of your fretting fingers so extended intervals stay clean.',
      },
      {
        id: 'adv-3a',
        title: 'Stage 3A — Add Bm7b5, E7#9, Am13, G#dim7',
        chords: ['Bm7b5', 'E7#9', 'Am13', 'G#dim7'],
        note: 'Lean into the gritty tension of E7#9 before sliding into Am13 and the symmetrical G#dim7.',
      },
      {
        id: 'adv-3b',
        title: 'Stage 3B — Add F#m7b5, A7b9, A7b13, Dm11',
        chords: ['F#m7b5', 'A7b9', 'A7b13', 'Dm11'],
        beatsPerChord: [4, 2, 2, 4],
        note: 'Play A7b9 and A7b13 for 2 beats each to hear the dark altered pull down into Dm11.',
      },
      {
        id: 'adv-4',
        title: 'Stage 4 — Add C9, Caug, G7#5',
        chords: ['C9', 'Caug', 'F', 'G7#5'],
        note: 'Track the smooth chromatic line on the G string (G → G# → A → G#) tying the progression together.',
      },
      {
        id: 'adv-5a',
        title: 'Stage 5A — Add Cm(maj7), C7alt',
        chords: ['Cm(maj7)', 'C7alt', 'F', 'G7#5'],
        note: 'Hold Cm(maj7) and C7alt cleanly before releasing into the warmth of F.',
      },
      {
        id: 'adv-5b',
        title: 'Stage 5B — Turnaround with A13',
        chords: ['Dm11', 'G13', 'Cmaj9', 'A13'],
        note: 'Let A13 bounce you gently back toward Dm11 for a classic jazz turnaround.',
      },
    ],
    composition: {
      title: 'Midnight Velvet',
      bpm: 74,
      feel: 'Laid-back jazz / neo-soul swing',
      chordsUsed: 'All 20 Advanced chords',
      sections: [
        { name: 'Intro', bars: ['Em9', 'Am13', 'Dmaj9', 'Gmaj7#11'] },
        {
          name: 'Section A',
          bars: ['Dm11', 'G13', 'Cmaj9', 'A13', 'F#m7b5', 'A7b9', 'A7b13', 'Dm11', 'G7#5'],
          note: 'A7b9 / A7b13 split a bar (2+2 beats)',
        },
        { name: 'Section B', bars: ['Bm7b5', 'E7#9', 'Am13', 'G#dim7', 'C9', 'Caug', 'F', 'G7#5'] },
        { name: 'Bridge', bars: ['Cm(maj7)', 'C7alt', 'Dm11', 'G13'] },
        { name: 'Outro', bars: ['Dm11', 'G13', 'Cmaj9', 'C6/9'], note: 'Softly arpeggiated' },
      ],
    },
    songs: [
      {
        title: 'Fly Me to the Moon',
        artist: 'Frank Sinatra',
        meta: 'Key: Am | Jazz standard with Cmaj7, Dm7, G7, E7, A7, and rich voicings',
        url: 'https://tabs.ultimate-guitar.com/tab/frank-sinatra/fly-me-to-the-moon-chords-335196',
      },
      {
        title: 'Autumn Leaves',
        artist: 'Traditional / Joseph Kosma',
        meta: 'Features F#m7b5, E7b9, B7b9, Gmaj7, and Cmaj7',
        url: 'https://tabs.ultimate-guitar.com/tab/misc-traditional/autumn-leaves-chords-2295383',
      },
      {
        title: 'The Girl from Ipanema',
        artist: 'Antônio Carlos Jobim',
        meta: 'Bossa nova classic featuring Fmaj7, G7, Gm7, Gb9, and C7-9',
        url: 'https://tabs.ultimate-guitar.com/tab/72523',
      },
    ],
  },
];

export const MIXUP_COMPOSITION: Composition = {
  title: 'Three Horizons',
  bpm: 82,
  feel: 'Soft open strums → fuller barre chords → intimate fingerpicking',
  keyCenter: 'C Major / A Minor (with a D-Major lift)',
  dynamics: 'Soft → Full → Intimate',
  chordsUsed: 'Basic, Intermediate & Advanced chords combined',
  sections: [
    { name: 'Intro', tag: 'Basic', bars: ['C', 'G', 'Am', 'Em'], note: 'Soft open strums, 4 beats each' },
    { name: 'Verse 1', tag: 'Basic + Int.', bars: ['Cmaj7', 'F', 'Dm', 'G7', 'C', 'C7', 'F', 'E7'] },
    { name: 'Pre-Chorus', tag: 'Intermediate', bars: ['Am7', 'D7', 'Gmaj7', 'Em7', 'Cadd9', 'Dsus4', 'D7', 'G'] },
    { name: 'Chorus', tag: 'Int. + Adv.', bars: ['C9', 'Caug', 'F', 'G7#5', 'Dm11', 'G13', 'Cmaj9', 'A13'] },
    { name: 'Verse 2', tag: 'All Levels', bars: ['D', 'Bm', 'F#m', 'G', 'Em9', 'Am13', 'Dmaj9', 'Gmaj7#11'] },
    { name: 'Bridge', tag: 'Adv. + Basic', bars: ['Bm7b5', 'E7#9', 'Am', 'G#dim7', 'F#m7b5', 'A7b9', 'A7b13', 'Dm11', 'G7'] },
    { name: 'Breakdown', tag: 'E-Major Lift', bars: ['E', 'C#m', 'Asus2', 'B7', 'Cm(maj7)', 'C7alt', 'F', 'G7#5'] },
    { name: 'Outro', tag: 'Basic + Adv.', bars: ['A', 'D', 'A7', 'Dm', 'Dm11', 'G13', 'Cmaj9', 'C6/9'] },
  ],
};

export const MIXUP_TIPS = [
  {
    title: 'Isolate the transitions',
    body: 'Practice shifting from open shapes into jazz grips (especially G → C9, F → Dm11, and B7 → Cm(maj7)) before playing straight through.',
  },
  {
    title: 'Match your dynamics to the level',
    body: 'Keep Basic open chords light and ringing, dig in slightly on Intermediate barre chords, and relax your fretting hand on Advanced extended voicings so muted strings stay silent.',
  },
  {
    title: 'Use a metronome at 65 BPM first',
    body: 'Build clean chord changes over 4 beats per bar, then gradually bring the tempo up to 82 BPM.',
  },
  {
    title: 'Experiment with rhythm',
    body: 'Strum the Intro and Chorus with a gentle pick, switch to fingerpicking during the Bridge and Outro, and let the final C6/9 fade naturally.',
  },
];

export const LEVEL_BADGE_COLORS: Record<LevelId, { bg: string; text: string; border: string }> = {
  beginner: { bg: 'bg-[#173028]', text: 'text-[#64c4a4]', border: 'border-[#2f6e59]' },
  intermediate: { bg: 'bg-[#2b2117]', text: 'text-[#f3c078]', border: 'border-[#6b4a2a]' },
  advanced: { bg: 'bg-[#e09145]', text: 'text-[#14100a]', border: 'border-[#f0a458]' },
};
