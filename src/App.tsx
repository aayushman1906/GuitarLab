import { useCallback, useEffect, useMemo, useState } from 'react';
import { Guitar, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  CHORDS,
  LEVELS,
  type ChordDefinition,
  type ViewId,
} from './data/chords';
import { OverviewView } from './components/OverviewView';
import { LevelView } from './components/LevelView';
import { MixUpView } from './components/MixUpView';
import { ChordPracticeModal } from './components/ChordPracticeModal';

const STORAGE_KEYS = {
  mastered: 'rosewood_mastered_chords_v1',
  voice: 'rosewood_voice_enabled_v1',
  sensitivity: 'rosewood_mic_sensitivity_v1',
};

function loadMastered(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.mastered);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadVoice(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.voice);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

function loadSensitivity(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.sensitivity);
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0.15 && num <= 0.95) return num;
    return 0.55;
  } catch {
    return 0.55;
  }
}

interface NavTab {
  id: ViewId;
  label: string;
  count?: number;
}

const NAV_TABS: NavTab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'beginner', label: 'Beginner', count: 10 },
  { id: 'intermediate', label: 'Intermediate', count: 15 },
  { id: 'advanced', label: 'Advanced', count: 20 },
  { id: 'mixup', label: 'All-Level Mix-Up' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [masteredList, setMasteredList] = useState<string[]>(loadMastered);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(loadVoice);
  const [sensitivity, setSensitivity] = useState<number>(loadSensitivity);

  const [modalChord, setModalChord] = useState<ChordDefinition | null>(null);
  const [modalChordList, setModalChordList] = useState<ChordDefinition[]>(CHORDS);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPractice = (chord: ChordDefinition, list: ChordDefinition[]) => {
    setModalChordList(list);
    setModalChord(chord);
  };

  const activeLevel = LEVELS.find((l) => l.id === activeView);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#faf6f0]/92 backdrop-blur-md border-b border-[#e3d5c3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-3">
            {/* Brand */}
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-xl bg-[#3c2415] text-[#fcd34d] flex items-center justify-center shadow-sm group-hover:bg-[#52321e] transition-colors">
                <Guitar className="w-5 h-5" />
              </span>
              <div className="leading-tight hidden sm:block">
                <div className="font-display font-bold text-base text-[#3c2415]">
                  Rosewood Guitar
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#b45309]">
                  Chord Practice Lab
                </div>
              </div>
            </button>

            {/* Desktop tabs */}
            <nav
              aria-label="Main navigation"
              className="hidden lg:flex items-center gap-1 bg-[#f0e7da] p-1 rounded-xl border border-[#e3d5c3]"
            >
              {NAV_TABS.map((tab) => {
                const isActive = activeView === tab.id;
                const levelObj = LEVELS.find((l) => l.id === tab.id);
                const done = levelObj
                  ? levelObj.chordIds.filter((id) => masteredSet.has(id)).length
                  : undefined;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleNavigate(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#3c2415] text-[#faf6f0] shadow-sm'
                        : 'text-[#5c3a23] hover:text-[#3c2415] hover:bg-[#e7dbc9]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-[#5c3a23] text-[#fcd34d]'
                            : 'bg-[#e5d8c6] text-[#7a5c46]'
                        }`}
                      >
                        {done}/{tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Global utility controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  voiceEnabled
                    ? 'bg-[#fef3c7] border-[#f0c778] text-[#92400e]'
                    : 'bg-[#fffdf9] border-[#e3d5c3] text-[#7a5c46] hover:text-[#3c2415]'
                }`}
                title="Toggle spoken chord feedback"
                aria-label="Toggle voice feedback"
              >
                {voiceEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Voice</span>
              </button>

              {masteredList.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="p-2 rounded-lg border border-[#e3d5c3] bg-[#fffdf9] text-[#8b6f56] hover:text-[#dc2626] hover:border-[#fca5a5] transition-colors cursor-pointer"
                  title="Reset saved progress"
                  aria-label="Reset progress"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Mobile / tablet scrollable tabs */}
          <nav
            aria-label="Mobile navigation"
            className="flex lg:hidden gap-1.5 overflow-x-auto pb-2.5 -mx-1 px-1"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavigate(tab.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#3c2415] border-[#3c2415] text-[#faf6f0]'
                      : 'bg-[#fffdf9] border-[#e3d5c3] text-[#5c3a23]'
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined ? ` (${tab.count})` : ''}
                </button>
              );
            })}
          </nav>

          {/* Compact progress bars per level */}
          <div className="grid grid-cols-3 gap-2 pb-2.5 pt-0.5">
            {LEVELS.map((lvl) => {
              const done = lvl.chordIds.filter((id) => masteredSet.has(id)).length;
              const pct = Math.round((done / lvl.chordCount) * 100);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => handleNavigate(lvl.id)}
                  className="group text-left cursor-pointer"
                  title={`${lvl.shortLabel}: ${done}/${lvl.chordCount} chords mastered`}
                >
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#7a5c46] group-hover:text-[#3c2415] mb-1">
                    <span className="truncate">{lvl.shortLabel}</span>
                    <span className="font-mono">
                      {done}/{lvl.chordCount}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#e6d9c7] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pct === 100 ? 'bg-[#16a34a]' : 'bg-[#b45309]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeView === 'overview' && (
          <OverviewView
            masteredSet={masteredSet}
            onNavigate={handleNavigate}
            onPracticeChord={handleOpenPractice}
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
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e3d5c3] bg-[#f4ece0]/60 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7a5c46]">
          <span>Rosewood Guitar Practice Lab · 45 chords, 100% client-side Web Audio detection</span>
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
