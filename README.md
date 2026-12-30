# Rosewood Guitar Practice Lab

A responsive web application for guitar learners featuring **45 chords** across three progressive levels, real-time client-side microphone chord detection, acoustic plucked-chord previews, interactive progression loops, and a full capstone arrangement.

## Features

- **Real-Time Microphone Chord Detection (100% Client-Side):** Uses the Web Audio API (`getUserMedia` + `AnalyserNode`) with an 8192-point Hanning-windowed FFT, RMS noise gate, smoothed 12-bin chromagram, and cosine similarity template matching with a configurable sensitivity slider and steady-hold threshold.
- **Single Chord Practice Mode:** SVG fretboard diagrams (`E-A-D-G-B-e`) with auto-shifted fret windows, barre bars, finger numbers, placement tips, **Hear Chord** Karplus-Strong synthesis preview, green/red visual feedback, and optional Web Speech API voice feedback.
- **Progression & Composition Loop Player:** Horizontal chord cards with an adjustable BPM metronome, visual beat indicator, optional click audio, split-bar beat support (`Dsus4 / D7` and `A7b9 / A7b13`), auto-advance on accurate strums, and completion accuracy scoring.
- **No-Mic Testing Mode:** Built-in **Simulate Play (Correct / Wrong)** toggle and chord preview synthesizer.
- **Progress Tracking:** Per-level mastery progress bars automatically saved in `localStorage`.

## Curriculum (45 Chords)

- **Level 1 — Beginner (10):** `C`, `G`, `D`, `A`, `E`, `Am`, `Em`, `Dm`, `A7`, `E7` + *First Light* (85 BPM)
- **Level 2 — Intermediate (15):** `F`, `Bm`, `F#m`, `C#m`, `B7`, `G7`, `C7`, `D7`, `Cmaj7`, `Gmaj7`, `Am7`, `Em7`, `Dsus4`, `Asus2`, `Cadd9` + *Open Road* (96 BPM)
- **Level 3 — Advanced (20):** `Cmaj9`, `Dmaj9`, `Em9`, `C9`, `C6/9`, `Dm11`, `G13`, `A13`, `Am13`, `F#m7b5`, `Bm7b5`, `G#dim7`, `Caug`, `Cm(maj7)`, `E7#9`, `A7b9`, `G7#5`, `A7b13`, `C7alt`, `Gmaj7#11` + *Midnight Velvet* (74 BPM)
- **All-Level Mix-Up:** *Three Horizons* (82 BPM)

## Run Locally

```bash
npm install
npm run dev
```

Open the printed `http://localhost:5173` URL in Chrome, Edge, Firefox, or Safari. Microphone access works automatically on `localhost` and HTTPS deployments.

## Build for Production

```bash
npm run typecheck
npm run build
npm run preview
```

## Tech Stack

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4
- Web Audio API & Web Speech API
- Lucide React Icons
