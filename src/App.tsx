import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Guitar,
  Menu,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHORDS,
  LEVELS,
  type ChordDefinition,
  type ViewId,
} from './data/chords';
import { OverviewView } from './components/OverviewView';
import { PracticeView } from './components/PracticeView';
import { LevelView } from './components/LevelView';
import { MixUpView } from './components/MixUpView';
import { SongsView } from './components/SongsView';
import { GamesView } from './components/GamesView';
import { ChordPracticeModal } from './components/ChordPracticeModal';
import { AmbientBackdrop } from './components/AmbientBackdrop';

const STORAGE_KEYS = {
  mastered: 'guitarlab_mastered_chords_v1',
  voice: 'guitarlab_voice_enabled_v1',
  sensitivity: 'guitarlab_mic_sensitivity_v1',
};

const LEGACY_KEYS = {
  mastered: 'rosewood_mastered_chords_v1',
  voice: 'rosewood_voice_enabled_v1',
  sensitivity: 'rosewood_mic_sensitivity_v1',
};

function readWithLegacy(key: string, legacyKey: string): string | null {
  try {
    const current = localStorage.getItem(key);
    if (current !== null) return current;
    return localStorage.getItem(legacyKey);
  } catch {
    return null;
  }
}

function loadMastered(): string[] {
  try {
    const raw = readWithLegacy(STORAGE_KEYS.mastered, LEGACY_KEYS.mastered);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadVoice(): boolean {
  const raw = readWithLegacy(STORAGE_KEYS.voice, LEGACY_KEYS.voice);
  return raw === null ? true : raw === 'true';
}

function loadSensitivity(): number {
  const raw = readWithLegacy(STORAGE_KEYS.sensitivity, LEGACY_KEYS.sensitivity);
  if (raw === null) return 0.55;
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 0.15 && num <= 0.95) return num;
  return 0.55;
}

const PRACTICE_SUBTABS: { id: ViewId; label: string; meta: string }[] = [
  { id: 'beginner', label: 'Beginner', meta: '10 chords' },
  { id: 'intermediate', label: 'Intermediate', meta: '15 chords' },
  { id: 'advanced', label: 'Advanced', meta: '20 chords' },
  { id: 'mixup', label: 'Mix-Up', meta: 'Capstone' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [masteredList, setMasteredList] = useState<string[]>(loadMastered);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(loadVoice);
  const [sensitivity, setSensitivity] = useState<number>(loadSensitivity);

  const [modalChord, setModalChord] = useState<ChordDefinition | null>(null);
  const [modalChordList, setModalChordList] = useState<ChordDefinition[]>(CHORDS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [practiceMenuOpen, setPracticeMenuOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeView]);

  const masteredSet = useMemo(() => new Set(masteredList), [masteredList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.mastered, JSON.stringify(masteredList));
    } catch {
      // ignore storage quota errors
    }
  }, [masteredList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.voice, String(voiceEnabled));
    } catch {
      // ignore
    }
  }, [voiceEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.sensitivity, String(sensitivity));
    } catch {
      // ignore
    }
  }, [sensitivity]);

  const handleMarkMastered = useCallback((chordName: string) => {
    setMasteredList((prev) => (prev.includes(chordName) ? prev : [...prev, chordName]));
  }, []);

  const handleResetProgress = () => {
    if (masteredList.length === 0) return;
    if (window.confirm('Reset all mastered chord progress?')) {
      setMasteredList([]);
    }
  };

  const handleNavigate = (view: ViewId) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    setPracticeMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPractice = (chord: ChordDefinition, list: ChordDefinition[]) => {
    setModalChordList(list);
    setModalChord(chord);
  };

  const activeLevel = LEVELS.find((l) => l.id === activeView);
  const isInPractice =
    activeView === 'practice' ||
    activeView === 'beginner' ||
    activeView === 'intermediate' ||
    activeView === 'advanced' ||
    activeView === 'mixup';
  const isInPracticeDetail =
    activeView === 'beginner' ||
    activeView === 'intermediate' ||
    activeView === 'advanced' ||
    activeView === 'mixup';

  const navLinkClass = (active: boolean) =>
    `relative pb-1.5 text-[15px] font-medium whitespace-nowrap cursor-pointer transition-colors duration-200 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:bg-[#e09145] after:transition-all after:duration-300 ${
      active
        ? 'text-[#f3c078] after:w-full'
        : 'text-[#c6cfc8] hover:text-[#f3c078] after:w-0 hover:after:w-full'
    }`;

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Ambient acoustic wave & floating studio dust motes canvas */}
      <AmbientBackdrop />

      {/* Sticky Top Navbar: Home, Practice (with dropdown), Games */}
      <nav
        aria-label="Main navigation"
        className="sticky top-0 z-40 w-full bg-[#0f1512]/90 backdrop-blur-md border-b border-[#2b3a33]/80 shadow-[0_4px_24px_rgba(0,0,0,0.34)]"
      >
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8 h-[72px] flex items-center justify-between gap-6">
          {/* Logo */}
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group transition-transform duration-200 hover:scale-[1.03]"
          >
            <Guitar className="w-7 h-7 text-[#e09145] transition-transform duration-300 group-hover:-rotate-12 group-hover:text-[#f3c078]" />
            <span className="font-display text-[1.4rem] font-bold tracking-[0.4px] bg-gradient-to-r from-[#f3c078] via-[#e09145] to-[#64c4a4] bg-clip-text text-transparent">
              Guitarlab
            </span>
          </button>

          {/* Desktop nav: Home, Practice, Games */}
          <ul className="hidden md:flex items-center gap-8 list-none m-0 p-0">
            <li>
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className={navLinkClass(activeView === 'overview')}
              >
                Home
              </button>
            </li>

            {/* Practice with hover/click submenu */}
            <li
              className="relative"
              onMouseEnter={() => setPracticeMenuOpen(true)}
              onMouseLeave={() => setPracticeMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => handleNavigate('practice')}
                aria-expanded={practiceMenuOpen}
                className={`inline-flex items-center gap-1 ${navLinkClass(isInPractice)}`}
              >
                Practice
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    practiceMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {practiceMenuOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-56 z-50 animate-pop-in">
                  <div className="rounded-2xl bg-[#1a2420] border border-[#2b3a33] shadow-2xl p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => handleNavigate('practice')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        activeView === 'practice'
                          ? 'bg-[#2b2117] text-[#f3c078]'
                          : 'text-[#8fa098] hover:bg-[#121916] hover:text-[#f5f1e8]'
                      }`}
                    >
                      All Practice Tracks
                    </button>
                    <div className="h-px bg-[#2b3a33] mx-2 my-1" />
                    {PRACTICE_SUBTABS.map((sub) => {
                      const active = activeView === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleNavigate(sub.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#e09145] text-[#14100a] font-bold'
                              : 'text-[#f5f1e8] hover:bg-[#121916] hover:text-[#f3c078]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {sub.id === 'mixup' && <Sparkles className="w-3.5 h-3.5" />}
                            {sub.label}
                          </span>
                          <span
                            className={`text-[11px] font-mono ${
                              active ? 'text-[#14100a]/80' : 'text-[#8fa098]'
                            }`}
                          >
                            {sub.meta}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </li>

            <li>
              <button
                type="button"
                onClick={() => handleNavigate('songs')}
                className={navLinkClass(activeView === 'songs')}
              >
                Songs
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => handleNavigate('games')}
                className={navLinkClass(activeView === 'games')}
              >
                Games
              </button>
            </li>

            <li className="flex items-center gap-2 pl-3 border-l border-[#2b3a33]">
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  voiceEnabled
                    ? 'text-[#f3c078] hover:text-[#f5f1e8]'
                    : 'text-[#8fa098] hover:text-[#c6cfc8]'
                }`}
                title={voiceEnabled ? 'Voice feedback ON (click to mute)' : 'Voice feedback OFF (click to unmute)'}
                aria-label="Toggle voice feedback"
              >
                {voiceEnabled ? (
                  <Volume2 className="w-[18px] h-[18px]" />
                ) : (
                  <VolumeX className="w-[18px] h-[18px]" />
                )}
              </button>
              {masteredList.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="p-1.5 rounded-lg text-[#8fa098] hover:text-[#fca5a5] transition-colors cursor-pointer"
                  title="Reset saved progress"
                  aria-label="Reset progress"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </li>
          </ul>

          {/* Mobile right controls + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                voiceEnabled ? 'text-[#f3c078]' : 'text-[#8fa098]'
              }`}
              aria-label="Toggle voice feedback"
            >
              {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="p-2 text-[#e09145] hover:text-[#f3c078] transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#141c18]/98 border-t border-[#2b3a33] px-6 py-4">
            <ul className="flex flex-col gap-2 list-none m-0 p-0">
              <li>
                <button
                  type="button"
                  onClick={() => handleNavigate('overview')}
                  className={`w-full text-left py-2 text-base font-semibold transition-colors cursor-pointer ${
                    activeView === 'overview' ? 'text-[#f3c078]' : 'text-[#c6cfc8]'
                  }`}
                >
                  Home
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => handleNavigate('practice')}
                  className={`w-full text-left py-2 text-base font-semibold transition-colors cursor-pointer ${
                    isInPractice ? 'text-[#f3c078]' : 'text-[#c6cfc8]'
                  }`}
                >
                  Practice
                </button>
                <div className="grid grid-cols-2 gap-2 pl-3 pb-2 pt-1">
                  {PRACTICE_SUBTABS.map((sub) => {
                    const active = activeView === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleNavigate(sub.id)}
                        className={`text-left px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#e09145] border-[#e09145] text-[#14100a]'
                            : 'bg-[#1a2420] border-[#2b3a33] text-[#c6cfc8]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    );
                  })}
                </div>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => handleNavigate('songs')}
                  className={`w-full text-left py-2 text-base font-semibold transition-colors cursor-pointer ${
                    activeView === 'songs' ? 'text-[#f3c078]' : 'text-[#c6cfc8]'
                  }`}
                >
                  Songs
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => handleNavigate('games')}
                  className={`w-full text-left py-2 text-base font-semibold transition-colors cursor-pointer ${
                    activeView === 'games' ? 'text-[#f3c078]' : 'text-[#c6cfc8]'
                  }`}
                >
                  Games
                </button>
              </li>

              {masteredList.length > 0 && (
                <li className="pt-2 border-t border-[#2b3a33]">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleResetProgress();
                    }}
                    className="inline-flex items-center gap-1.5 py-2 text-xs font-medium text-[#fca5a5] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Progress
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}
      {/* Scroll Progress Rail */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-transparent overflow-hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-[#e09145] via-[#f3c078] to-[#64c4a4] transition-[width] duration-100 ease-out"
          style={{ width: `${scrollPct}%` }}
        />
      </div>
      </nav>

      {/* Main content */}
      <main key={activeView} className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Clean compact sub-nav pill bar when inside a Practice level or Mix-Up */}
        {isInPracticeDetail && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 animate-fade-up">
            <button
              type="button"
              onClick={() => handleNavigate('practice')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c6cfc8] hover:text-[#f3c078] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Practice
            </button>
            <div className="flex flex-wrap items-center gap-1.5 bg-[#141c18] border border-[#2b3a33] rounded-2xl p-1">
              {PRACTICE_SUBTABS.map((sub) => {
                const active = activeView === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavigate(sub.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? sub.id === 'mixup'
                          ? 'bg-[#64c4a4] text-[#0f1512] font-bold shadow-sm'
                          : 'bg-[#e09145] text-[#14100a] font-bold shadow-sm'
                        : 'text-[#c6cfc8] hover:text-[#f5f1e8] hover:bg-[#1a2420]'
                    }`}
                  >
                    {sub.id === 'mixup' && <Sparkles className="w-3 h-3" />}
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeView === 'overview' && (
          <OverviewView
            masteredSet={masteredSet}
            onNavigate={handleNavigate}
            onPracticeChord={handleOpenPractice}
          />
        )}

        {activeView === 'practice' && (
          <PracticeView
            masteredSet={masteredSet}
            onNavigate={handleNavigate}
          />
        )}

        {activeLevel && (
          <LevelView
            key={activeLevel.id}
            level={activeLevel}
            masteredSet={masteredSet}
            voiceEnabled={voiceEnabled}
            sensitivity={sensitivity}
            onChangeSensitivity={setSensitivity}
            onPracticeChord={handleOpenPractice}
            onMarkMastered={handleMarkMastered}
          />
        )}

        {activeView === 'mixup' && (
          <MixUpView
            voiceEnabled={voiceEnabled}
            sensitivity={sensitivity}
            onChangeSensitivity={setSensitivity}
            onMarkMastered={handleMarkMastered}
          />
        )}

        {activeView === 'songs' && (
          <SongsView onPracticeChord={handleOpenPractice} />
        )}

        {activeView === 'games' && (
          <GamesView
            voiceEnabled={voiceEnabled}
            sensitivity={sensitivity}
            onChangeSensitivity={setSensitivity}
            onMarkMastered={handleMarkMastered}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#2b3a33] bg-[#141c18]/92 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8fa098]">
          <span>Guitarlab · 45 chords, 100% client-side Web Audio detection</span>
          <span>Progress is automatically saved in your browser</span>
        </div>
      </footer>

      {/* Single Chord Practice Modal */}
      {modalChord && (
        <ChordPracticeModal
          chord={modalChord}
          chordList={modalChordList}
          isMastered={masteredSet.has(modalChord.name)}
          voiceEnabled={voiceEnabled}
          sensitivity={sensitivity}
          onToggleVoice={() => setVoiceEnabled((v) => !v)}
          onChangeSensitivity={setSensitivity}
          onMarkMastered={handleMarkMastered}
          onSelectChord={(c) => setModalChord(c)}
          onClose={() => setModalChord(null)}
        />
      )}
    </div>
  );
}
