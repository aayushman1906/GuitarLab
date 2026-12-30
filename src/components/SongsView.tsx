import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { CHORD_MAP, type ChordDefinition } from '../data/chords';
import {
  PUBLIC_DOMAIN_SONGS,
  extractUniqueChords,
  parseSongContent,
  transposeChord,
  type SongDifficulty,
  type SongSheet,
} from '../data/songs';
import { playChordPreview } from '../audio/chordSynth';
import { FretboardSVG } from './FretboardSVG';
import { SpotlightCard } from './SpotlightCard';

const CUSTOM_SONGS_KEY = 'guitarlab_custom_songs_v1';

function loadCustomSongs(): SongSheet[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SONGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomSongs(songs: SongSheet[]): void {
  try {
    localStorage.setItem(CUSTOM_SONGS_KEY, JSON.stringify(songs));
  } catch {
    // ignore storage quota errors
  }
}

const SAMPLE_IMPORT = `[Verse 1]
C                G
Paste any song in ChordPro format
Am               F
Or chords right above the lyrics!

[Chorus]
[C]Both styles [G]line up [Am]perfectly [F]here`;

interface SongsViewProps {
  onPracticeChord: (chord: ChordDefinition, chordList: ChordDefinition[]) => void;
}

export function SongsView({ onPracticeChord }: SongsViewProps) {
  const [customSongs, setCustomSongs] = useState<SongSheet[]>(loadCustomSongs);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'beginner' | 'intermediate' | 'custom'>('all');

  // Reader state
  const [transpose, setTranspose] = useState(0);
  const [capo, setCapo] = useState(0);
  const [fontSize, setFontSize] = useState(16);
  const [showLyrics, setShowLyrics] = useState(true);
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(28); // px/sec
  const [showDiagrams, setShowDiagrams] = useState(true);
  const [activeChordPopup, setActiveChordPopup] = useState<string | null>(null);

  // Add Song modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newKey, setNewKey] = useState('C');
  const [newTempo, setNewTempo] = useState(90);
  const [newDifficulty, setNewDifficulty] = useState<SongDifficulty>('beginner');
  const [newContent, setNewContent] = useState(SAMPLE_IMPORT);

  const scrollAccumRef = useRef(0);

  const allSongs = useMemo(
    () => [...customSongs, ...PUBLIC_DOMAIN_SONGS],
    [customSongs]
  );

  const selectedSong = useMemo(
    () => allSongs.find((s) => s.id === selectedSongId) ?? null,
    [allSongs, selectedSongId]
  );

  // Reset reader settings when switching songs
  useEffect(() => {
    setTranspose(0);
    setCapo(0);
    setAutoScroll(false);
    setActiveChordPopup(null);
  }, [selectedSongId]);

  // Smooth auto-scroll via requestAnimationFrame
  useEffect(() => {
    if (!autoScroll || !selectedSong) return;
    let raf = 0;
    let last = performance.now();
    scrollAccumRef.current = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scrollAccumRef.current += scrollSpeed * dt;
      if (scrollAccumRef.current >= 1) {
        const px = Math.floor(scrollAccumRef.current);
        scrollAccumRef.current -= px;
        window.scrollBy(0, px);
        const atBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 4;
        if (atBottom) {
          setAutoScroll(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoScroll, scrollSpeed, selectedSong]);

  const filteredSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSongs.filter((s) => {
      if (filter === 'custom' && !s.isCustom) return false;
      if ((filter === 'beginner' || filter === 'intermediate') && s.difficulty !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.key.toLowerCase().includes(q)
      );
    });
  }, [allSongs, filter, query]);

  const parsedLines = useMemo(() => {
    if (!selectedSong) return [];
    return parseSongContent(selectedSong.content, transpose);
  }, [selectedSong, transpose]);

  const uniqueChords = useMemo(() => extractUniqueChords(parsedLines), [parsedLines]);
  const knownChordDefs = useMemo(
    () => uniqueChords.map((c) => CHORD_MAP[c]).filter(Boolean),
    [uniqueChords]
  );

  const previewLines = useMemo(() => parseSongContent(newContent, 0).slice(0, 8), [newContent]);

  const handleSaveCustomSong = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const content = newContent.trim();
    if (!title || !content) return;

    const song: SongSheet = {
      id: `custom-${Date.now()}`,
      title,
      artist: newArtist.trim() || 'My Song Sheet',
      key: newKey.trim() || 'C',
      tempo: Number.isFinite(newTempo) && newTempo > 20 ? newTempo : 90,
      timeSignature: '4/4',
      difficulty: newDifficulty,
      description: 'Custom pasted song sheet saved in your browser.',
      content,
      isCustom: true,
    };
    const updated = [song, ...customSongs];
    setCustomSongs(updated);
    saveCustomSongs(updated);
    setShowAddModal(false);
    setNewTitle('');
    setNewArtist('');
    setSelectedSongId(song.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCustomSong = (song: SongSheet) => {
    if (!window.confirm(`Delete "${song.title}"?`)) return;
    const updated = customSongs.filter((s) => s.id !== song.id);
    setCustomSongs(updated);
    saveCustomSongs(updated);
    if (selectedSongId === song.id) setSelectedSongId(null);
  };

  const playedKey = selectedSong ? transposeChord(selectedSong.key, transpose) : 'C';
  const concertKey = selectedSong ? transposeChord(selectedSong.key, transpose + capo) : 'C';
  const popupChordDef = activeChordPopup ? CHORD_MAP[activeChordPopup] : undefined;

  // ── SONG SHEET READER VIEW ──
  if (selectedSong) {
    return (
      <div className="space-y-5 animate-fade-up">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setAutoScroll(false);
              setSelectedSongId(null);
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c6cfc8] hover:text-[#f3c078] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Songs
          </button>

          {selectedSong.isCustom && (
            <button
              type="button"
              onClick={() => handleDeleteCustomSong(selectedSong)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2f1618] border border-[#e05252]/50 text-[#fca5a5] hover:bg-[#462124] cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Song
            </button>
          )}
        </div>

        {/* Song Header */}
        <section className="rounded-3xl bg-gradient-to-br from-[#141c18] via-[#1c2823] to-[#231b15] border border-[#2b3a33] p-6 sm:p-7 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                    selectedSong.difficulty === 'beginner'
                      ? 'bg-[#173028] text-[#64c4a4] border-[#2f6e59]'
                      : 'bg-[#2b2117] text-[#f3c078] border-[#6b4a2a]'
                  }`}
                >
                  {selectedSong.difficulty}
                </span>
                {selectedSong.isCustom && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#23302a] text-[#e7dfd1] border border-[#3a4d44]">
                    Custom
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f5f1e8]">
                {selectedSong.title}
              </h1>
              <p className="text-sm text-[#c6cfc8]">{selectedSong.artist}</p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-[#0f1512]/75 border border-[#2b3a33] text-[#c6cfc8]">
                Key: <strong className="font-mono text-[#f3c078]">{playedKey}</strong>
                {capo > 0 && (
                  <span className="text-[#8fa098]"> (sounds {concertKey})</span>
                )}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[#0f1512]/75 border border-[#2b3a33] text-[#c6cfc8]">
                Tempo: <strong className="font-mono text-[#f5f1e8]">{selectedSong.tempo} BPM</strong>
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[#0f1512]/75 border border-[#2b3a33] text-[#c6cfc8]">
                Time: <strong className="font-mono text-[#64c4a4]">{selectedSong.timeSignature}</strong>
              </span>
            </div>
          </div>

          {selectedSong.strumPattern && (
            <div className="mt-4 pt-3 border-t border-[#2b3a33] text-xs text-[#c6cfc8]">
              <span className="text-[#f3c078] font-semibold uppercase tracking-wider mr-2">Strum:</span>
              <span className="font-mono">{selectedSong.strumPattern}</span>
            </div>
          )}
        </section>

        {/* Sticky Ultimate Guitar–Style Toolbar */}
        <div className="sticky top-[74px] z-30 rounded-2xl bg-[#141c18]/95 backdrop-blur-md border border-[#2b3a33] p-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Transpose */}
            <div className="inline-flex items-center gap-1 bg-[#1a2420] border border-[#2b3a33] rounded-xl px-2 py-1 text-xs">
              <span className="text-[#8fa098] font-semibold mr-1">Transpose</span>
              <button
                type="button"
                onClick={() => setTranspose((t) => Math.max(-6, t - 1))}
                className="w-6 h-6 rounded-md bg-[#121916] hover:bg-[#23302a] text-[#f5f1e8] font-bold cursor-pointer"
                aria-label="Transpose down"
              >
                −
              </button>
              <span className="font-mono font-bold text-[#f3c078] w-7 text-center">
                {transpose > 0 ? `+${transpose}` : transpose}
              </span>
              <button
                type="button"
                onClick={() => setTranspose((t) => Math.min(6, t + 1))}
                className="w-6 h-6 rounded-md bg-[#121916] hover:bg-[#23302a] text-[#f5f1e8] font-bold cursor-pointer"
                aria-label="Transpose up"
              >
                +
              </button>
              {transpose !== 0 && (
                <button
                  type="button"
                  onClick={() => setTranspose(0)}
                  className="ml-0.5 p-1 text-[#8fa098] hover:text-[#f5f1e8] cursor-pointer"
                  title="Reset transpose"
                  aria-label="Reset transpose"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Capo */}
            <div className="inline-flex items-center gap-1.5 bg-[#1a2420] border border-[#2b3a33] rounded-xl px-2.5 py-1.5 text-xs">
              <label htmlFor="song-capo" className="text-[#8fa098] font-semibold">
                Capo
              </label>
              <select
                id="song-capo"
                value={capo}
                onChange={(e) => setCapo(Number(e.target.value))}
                className="bg-transparent font-mono font-bold text-[#64c4a4] focus:outline-none cursor-pointer"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                  <option key={c} value={c} className="bg-[#1a2420] text-[#f5f1e8]">
                    {c === 0 ? 'None' : `Fret ${c}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Font size */}
            <div className="inline-flex items-center gap-1 bg-[#1a2420] border border-[#2b3a33] rounded-xl px-2 py-1 text-xs">
              <span className="text-[#8fa098] font-semibold mr-1">Size</span>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(12, s - 2))}
                className="w-6 h-6 rounded-md bg-[#121916] hover:bg-[#23302a] text-[#f5f1e8] font-bold cursor-pointer"
                aria-label="Decrease font size"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(24, s + 2))}
                className="w-6 h-6 rounded-md bg-[#121916] hover:bg-[#23302a] text-[#f5f1e8] font-bold cursor-pointer"
                aria-label="Increase font size"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Lyrics toggle */}
            <button
              type="button"
              onClick={() => setShowLyrics((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                showLyrics
                  ? 'bg-[#1a2420] border-[#2b3a33] text-[#c6cfc8]'
                  : 'bg-[#2b2117] border-[#6b4a2a] text-[#f3c078]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {showLyrics ? 'Chords + Lyrics' : 'Chords Only'}
            </button>

            {/* Auto-scroll */}
            <div className="inline-flex items-center gap-2 bg-[#1a2420] border border-[#2b3a33] rounded-xl p-1">
              <button
                type="button"
                onClick={() => setAutoScroll((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  autoScroll
                    ? 'bg-[#e09145] text-[#14100a]'
                    : 'bg-[#121916] text-[#f5f1e8] hover:bg-[#23302a]'
                }`}
              >
                {autoScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                Auto-Scroll
              </button>
              <input
                type="range"
                min={10}
                max={80}
                step={2}
                value={scrollSpeed}
                onChange={(e) => setScrollSpeed(Number(e.target.value))}
                className="studio-slider w-16 mr-1"
                aria-label="Auto-scroll speed"
                title="Auto-scroll speed"
              />
            </div>
          </div>
        </div>

        {/* Chords Used Strip */}
        {uniqueChords.length > 0 && (
          <div className="rounded-2xl bg-[#1a2420] border border-[#2b3a33] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#f3c078]">
                Chords Used ({uniqueChords.length}) — Tap any chord to view diagram
              </span>
              <button
                type="button"
                onClick={() => setShowDiagrams((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#c6cfc8] hover:text-[#64c4a4] cursor-pointer"
              >
                {showDiagrams ? 'Hide' : 'Show'} Diagram Chart
                {showDiagrams ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {uniqueChords.map((c) => {
                const inLibrary = Boolean(CHORD_MAP[c]);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setActiveChordPopup(c);
                      if (inLibrary) playChordPreview(c);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-mono text-sm font-bold border transition-all cursor-pointer ${
                      activeChordPopup === c
                        ? 'bg-[#e09145] border-[#f3c078] text-[#14100a]'
                        : 'bg-[#121916] border-[#2b3a33] text-[#f3c078] hover:border-[#e09145]'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chord-Over-Lyrics Sheet */}
        <article className="rounded-3xl bg-[#121916] border border-[#2b3a33] p-6 sm:p-10 shadow-xl space-y-1.5 overflow-x-auto">
          {parsedLines.map((line, lineIdx) => {
            if (line.type === 'empty') {
              return <div key={`sp-${lineIdx}`} className="h-4" />;
            }
            if (line.type === 'section') {
              return (
                <div
                  key={`sec-${lineIdx}`}
                  className="pt-5 first:pt-0 pb-1.5"
                >
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#2b2117] border border-[#6b4a2a] text-[#f3c078] font-mono text-xs font-bold uppercase tracking-wider">
                    {line.title}
                  </span>
                </div>
              );
            }

            if (!showLyrics) {
              const chordsOnly = line.segments.map((s) => s.chord).filter(Boolean) as string[];
              if (chordsOnly.length === 0) return null;
              return (
                <div key={`co-${lineIdx}`} className="flex flex-wrap items-center gap-2.5 py-1.5">
                  {chordsOnly.map((c, sIdx) => (
                    <button
                      key={`ch-${lineIdx}-${sIdx}`}
                      type="button"
                      onClick={() => {
                        setActiveChordPopup(c);
                        if (CHORD_MAP[c]) playChordPreview(c);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#1a2420] border border-[#2b3a33] hover:border-[#e09145] font-mono font-bold text-[#f3c078] cursor-pointer transition-colors"
                      style={{ fontSize: `${Math.max(13, fontSize - 1)}px` }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              );
            }

            return (
              <div
                key={`ln-${lineIdx}`}
                className="flex flex-wrap items-end leading-snug py-0.5"
                style={{ fontSize: `${fontSize}px` }}
              >
                {line.segments.map((seg, segIdx) => {
                  const lyricText = seg.lyric.replace(/ /g, '\u00A0');
                  return (
                    <span
                      key={`sg-${lineIdx}-${segIdx}`}
                      className="inline-flex flex-col items-start justify-end"
                    >
                      {seg.chord ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveChordPopup(seg.chord!);
                            if (CHORD_MAP[seg.chord!]) playChordPreview(seg.chord!);
                          }}
                          className="font-mono font-bold text-[#f3c078] hover:text-[#64c4a4] hover:underline decoration-[#64c4a4] underline-offset-2 pr-2 pb-0.5 cursor-pointer transition-colors text-left leading-none"
                          style={{ fontSize: `${Math.max(12, Math.round(fontSize * 0.88))}px` }}
                          title={`Click to see ${seg.chord} chord diagram`}
                        >
                          {seg.chord}
                        </button>
                      ) : (
                        <span className="h-[1em] text-[0.88em] leading-none pb-0.5 select-none" aria-hidden="true">
                          &nbsp;
                        </span>
                      )}
                      <span className="text-[#f5f1e8] whitespace-pre font-sans">
                        {lyricText || '\u00A0'}
                      </span>
                    </span>
                  );
                })}
              </div>
            );
          })}
        </article>

        {/* Bottom Chord Diagram Reference Chart */}
        {showDiagrams && knownChordDefs.length > 0 && (
          <section className="rounded-3xl bg-[#1a2420] border border-[#2b3a33] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#f5f1e8]">
              Chord Diagrams for “{selectedSong.title}”
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {knownChordDefs.map((chord) => (
                <div
                  key={chord.name}
                  className="rounded-2xl bg-[#121916] border border-[#2b3a33] hover:border-[#e09145]/70 p-3 flex flex-col items-center gap-2 transition-colors"
                >
                  <div className="w-full flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-[#f3c078]">
                      {chord.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => playChordPreview(chord.name)}
                      className="p-1 rounded-md text-[#c6cfc8] hover:text-[#64c4a4] cursor-pointer"
                      aria-label={`Hear ${chord.name}`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <FretboardSVG chord={chord} size="sm" showFingers showStringNames />
                  <button
                    type="button"
                    onClick={() => onPracticeChord(chord, knownChordDefs)}
                    className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#23302a] hover:bg-[#e09145] text-[#f5f1e8] hover:text-[#14100a] text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <Mic className="w-3 h-3" />
                    Practice
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Floating Chord Diagram Popup when clicking any chord in the sheet */}
        {activeChordPopup && (
          <div className="fixed bottom-5 right-5 z-50 w-64 rounded-2xl bg-[#1a2420] border-2 border-[#e09145] shadow-2xl p-4 animate-pop-in">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="font-display text-2xl font-bold text-[#f3c078] leading-none">
                  {activeChordPopup}
                </div>
                {popupChordDef && (
                  <div className="font-mono text-[11px] text-[#c6cfc8] mt-1">
                    {popupChordDef.frets}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveChordPopup(null)}
                className="p-1 rounded-lg text-[#c6cfc8] hover:text-[#f5f1e8] hover:bg-[#121916] cursor-pointer"
                aria-label="Close chord popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {popupChordDef ? (
              <div className="space-y-3">
                <div className="flex justify-center py-2 rounded-xl bg-[#121916] border border-[#2b3a33]">
                  <FretboardSVG chord={popupChordDef} size="md" showFingers showStringNames />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playChordPreview(popupChordDef.name)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#23302a] hover:bg-[#2d3e36] text-[#f5f1e8] text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#f3c078]" />
                    Hear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const def = popupChordDef;
                      setActiveChordPopup(null);
                      onPracticeChord(def, knownChordDefs.length > 0 ? knownChordDefs : [def]);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#e09145] hover:bg-[#f0a458] text-[#14100a] text-xs font-bold cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    Practice
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#c6cfc8] leading-relaxed">
                This transposed chord ({activeChordPopup}) isn&apos;t in the built-in 45-chord library yet. Try adjusting Transpose or Capo to use familiar open shapes!
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── SONGS LIBRARY VIEW ──
  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#141c18]/95 via-[#1c2823]/92 to-[#231b15]/95 border border-[#2b3a33] p-6 sm:p-9 shadow-xl animate-fade-up">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-22"
          style={{ background: 'radial-gradient(circle, #64c4a4 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173028] border border-[#2f6e59] text-[#64c4a4] text-xs font-bold uppercase tracking-wider">
              <Music className="w-3.5 h-3.5" />
              Songs &amp; Chord Sheets
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f5f1e8]">
              Play Full Songs With Lyrics
            </h1>
            <p className="text-sm sm:text-base text-[#c6cfc8] leading-relaxed">
              Chords aligned directly above lyrics with transpose, capo, auto-scroll, and instant fretboard diagrams — plus paste &amp; save any song sheet of your own.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#e09145] hover:bg-[#f0a458] text-[#14100a] font-bold text-sm shadow-lg cursor-pointer shrink-0 transition-transform hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Add Your Own Song
          </button>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8fa098] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs, artists, or keys…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1a2420] border border-[#2b3a33] focus:border-[#e09145] text-sm text-[#f5f1e8] placeholder:text-[#8fa098] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#141c18] border border-[#2b3a33] rounded-2xl p-1">
          {([
            { id: 'all', label: 'All' },
            { id: 'beginner', label: 'Beginner' },
            { id: 'intermediate', label: 'Intermediate' },
            { id: 'custom', label: `Custom (${customSongs.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#e09145] text-[#14100a] font-bold'
                  : 'text-[#c6cfc8] hover:text-[#f5f1e8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Song Cards Grid */}
      {filteredSongs.length === 0 ? (
        <div className="rounded-3xl bg-[#1a2420] border border-[#2b3a33] p-10 text-center space-y-3">
          <Music className="w-8 h-8 text-[#8fa098] mx-auto" />
          <p className="text-sm text-[#c6cfc8]">
            {filter === 'custom'
              ? 'No custom songs saved yet. Paste any ChordPro or Ultimate Guitar sheet to get started!'
              : 'No songs matched your search.'}
          </p>
          {filter === 'custom' && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e09145] text-[#14100a] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Your First Song
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSongs.map((song, idx) => {
            const chords = extractUniqueChords(parseSongContent(song.content));
            return (
              <SpotlightCard
                key={song.id}
                as="button"
                delayMs={idx * 55}
                spotlightColor={song.isCustom ? 'rgba(100, 196, 164, 0.2)' : 'rgba(243, 192, 120, 0.18)'}
                onClick={() => {
                  setSelectedSongId(song.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group text-left rounded-3xl bg-[#1a2420]/95 border border-[#2b3a33] hover:border-[#e09145] p-6 shadow-lg cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                        song.isCustom
                          ? 'bg-[#23302a] text-[#e7dfd1] border-[#3a4d44]'
                          : song.difficulty === 'beginner'
                          ? 'bg-[#173028] text-[#64c4a4] border-[#2f6e59]'
                          : 'bg-[#2b2117] text-[#f3c078] border-[#6b4a2a]'
                      }`}
                    >
                      {song.isCustom ? 'Custom' : song.difficulty}
                    </span>
                    <span className="font-mono text-xs text-[#8fa098]">
                      Key {song.key} · {song.tempo} BPM
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-[#f5f1e8] group-hover:text-[#f3c078] transition-colors">
                      {song.title}
                    </h2>
                    <p className="text-xs text-[#8fa098] mt-0.5">{song.artist}</p>
                  </div>

                  <p className="text-xs text-[#c6cfc8] leading-relaxed">{song.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#2b3a33]">
                  {chords.slice(0, 6).map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 rounded-md bg-[#121916] border border-[#2b3a33] font-mono text-[11px] font-semibold text-[#f3c078]"
                    >
                      {c}
                    </span>
                  ))}
                  {chords.length > 6 && (
                    <span className="px-2 py-0.5 rounded-md bg-[#121916] border border-[#2b3a33] font-mono text-[11px] text-[#8fa098]">
                      +{chords.length - 6}
                    </span>
                  )}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* Add Your Own Song Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#070b09]/78 backdrop-blur-[4px] overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Add your own song"
        >
          <form
            onSubmit={handleSaveCustomSong}
            className="w-full max-w-3xl rounded-3xl bg-[#1a2420] border-2 border-[#2b3a33] shadow-2xl p-5 sm:p-7 space-y-5 my-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f5f1e8]">
                  Add Your Own Song Sheet
                </h2>
                <p className="text-xs text-[#c6cfc8] mt-0.5">
                  Supports ChordPro (<code className="text-[#f3c078]">[C]Hello [G]world</code>) or Ultimate Guitar two-line format. Saved locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-lg text-[#c6cfc8] hover:text-[#f5f1e8] hover:bg-[#121916] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Song title *"
                className="px-3.5 py-2.5 rounded-xl bg-[#121916] border border-[#2b3a33] focus:border-[#e09145] text-sm text-[#f5f1e8] placeholder:text-[#8fa098] focus:outline-none"
              />
              <input
                type="text"
                value={newArtist}
                onChange={(e) => setNewArtist(e.target.value)}
                placeholder="Artist (optional)"
                className="px-3.5 py-2.5 rounded-xl bg-[#121916] border border-[#2b3a33] focus:border-[#e09145] text-sm text-[#f5f1e8] placeholder:text-[#8fa098] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="Key (e.g. G)"
                className="px-3.5 py-2 rounded-xl bg-[#121916] border border-[#2b3a33] focus:border-[#e09145] text-sm font-mono text-[#f5f1e8] focus:outline-none"
              />
              <input
                type="number"
                min={30}
                max={240}
                value={newTempo}
                onChange={(e) => setNewTempo(Number(e.target.value))}
                placeholder="BPM"
                className="px-3.5 py-2 rounded-xl bg-[#121916] border border-[#2b3a33] focus:border-[#e09145] text-sm font-mono text-[#f5f1e8] focus:outline-none"
              />
              <select
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value as SongDifficulty)}
                className="px-3.5 py-2 rounded-xl bg-[#121916] border border-[#2b3a33] focus:border-[#e09145] text-sm text-[#f5f1e8] focus:outline-none"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#c6cfc8]">
                  Lyrics &amp; Chords
                </label>
                <textarea
                  required
                  rows={9}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#121916] border border-[#2b3a33] focus:border-[#e09145] font-mono text-xs text-[#f5f1e8] focus:outline-none leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#64c4a4]">Live Preview</span>
                <div className="h-[196px] overflow-y-auto p-3 rounded-xl bg-[#121916] border border-[#2b3a33] space-y-1">
                  {previewLines.map((ln, idx) => {
                    if (ln.type === 'empty') return <div key={idx} className="h-2.5" />;
                    if (ln.type === 'section') {
                      return (
                        <div key={idx} className="font-mono text-[10px] font-bold uppercase text-[#f3c078] pt-1">
                          [{ln.title}]
                        </div>
                      );
                    }
                    return (
                      <div key={idx} className="flex flex-wrap items-end text-xs">
                        {ln.segments.map((seg, sIdx) => (
                          <span key={sIdx} className="inline-flex flex-col items-start">
                            <span className="font-mono font-bold text-[#f3c078] text-[10px] pr-1.5 leading-tight">
                              {seg.chord ?? '\u00A0'}
                            </span>
                            <span className="text-[#f5f1e8] whitespace-pre">
                              {seg.lyric.replace(/ /g, '\u00A0') || '\u00A0'}
                            </span>
                          </span>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#2b3a33]">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-[#2b3a33] text-xs font-semibold text-[#c6cfc8] hover:text-[#f5f1e8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#e09145] hover:bg-[#f0a458] text-[#14100a] text-xs font-bold cursor-pointer"
              >
                Save &amp; Open Song
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
