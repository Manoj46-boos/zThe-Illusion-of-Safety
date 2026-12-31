/**
 * THE SCORE — "Barometric", as data.
 *
 * A different instrument from the previous film's 76 BPM D-minor sine pads:
 * 84 BPM in B (natural minor with a Dorian raised sixth), voiced low and
 * played by a felt Rhodes, Karplus-Strong plucked strings, a three-voice
 * detuned string pad, a sub bass and a brushed kit. The signature motif —
 * the "Illusion figure" (B → F# ↑5th, then E → D → C#, held and never
 * resolved) — is stated at the cold open, under the turn, in the steelman
 * and resolved only at the Break-Even Card.
 *
 * Pure data + pure functions. The voices live in audio.ts; the offline
 * renderer (scripts/render-score.mjs) and the studio mixer share them.
 */

import { seededRandom } from './easing';

export const SR_BGM = 24000;
export const BPM = 84;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const LOOP_BARS = 8;
export const LOOP_DUR = BAR * LOOP_BARS; // ≈ 22.9 s
export const LOOP_LEN = Math.round(LOOP_DUR * SR_BGM);

const NOTE_VALUES: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export function midiOf(note: string): number {
  const m = note.match(/^([A-G]#?)(-?\d)$/);
  if (!m) return 60;
  return NOTE_VALUES[m[1]] + (Number(m[2]) + 1) * 12;
}

/** Voicings sit in the cello register (F#3–F#4) over a low root. */
export const CHORDS: Record<string, { root: string; notes: string[] }> = {
  Bm11:   { root: 'B1', notes: ['F#3', 'A3', 'D4', 'E4'] },
  Dadd9:  { root: 'D2', notes: ['A3', 'D4', 'E4', 'F#4'] },
  Gmaj7:  { root: 'G2', notes: ['D3', 'G3', 'B3', 'F#4'] },
  A6:     { root: 'A2', notes: ['E3', 'A3', 'C#4', 'F#4'] },
  Em9:    { root: 'E2', notes: ['G3', 'B3', 'D4', 'F#4'] },
  'F#m7b5': { root: 'F#2', notes: ['A3', 'C#4', 'E4', 'F#4'] },
};

export type Mood = 'ledger' | 'mechanism' | 'record' | 'erosion' | 'trial' | 'verdict' | 'access' | 'case' | 'card';

export const PROGRESSIONS: Record<Mood, string[]> = {
  ledger:    ['Bm11', 'Bm11', 'Gmaj7', 'A6', 'Bm11', 'Em9', 'Gmaj7', 'A6'],
  mechanism: ['Dadd9', 'Bm11', 'Gmaj7', 'A6', 'Dadd9', 'Bm11', 'Em9', 'A6'],
  record:    ['Gmaj7', 'A6', 'Bm11', 'Dadd9', 'Gmaj7', 'A6', 'Bm11', 'A6'],
  erosion:   ['Bm11', 'Gmaj7', 'Em9', 'A6', 'Bm11', 'Gmaj7', 'F#m7b5', 'A6'],
  trial:     ['Bm11', 'Em9', 'Gmaj7', 'A6', 'Bm11', 'Em9', 'F#m7b5', 'Bm11'],
  verdict:   ['Em9', 'Gmaj7', 'Bm11', 'A6', 'Em9', 'Gmaj7', 'Bm11', 'F#m7b5'],
  access:    ['Dadd9', 'Gmaj7', 'Bm11', 'A6', 'Dadd9', 'Gmaj7', 'Em9', 'A6'],
  case:      ['Bm11', 'Bm11', 'Bm11', 'A6', 'Bm11', 'Bm11', 'F#m7b5', 'Bm11'],
  card:      ['Dadd9', 'A6', 'Bm11', 'Gmaj7', 'Dadd9', 'A6', 'Gmaj7', 'Dadd9'],
};
export const MOODS: Mood[] = ['ledger', 'mechanism', 'record', 'erosion', 'trial', 'verdict', 'access', 'case', 'card'];

/** Relative bed level per mood — the arc: sparse and soft at the open, fullest at the verdict. */
export function levelFor(mood: Mood, vol: number): number {
  const base = 0.55 * vol;
  switch (mood) {
    case 'ledger': return base * 0.62;
    case 'trial': return base * 0.74;
    case 'case': return base * 0.80;
    case 'mechanism': return base * 0.86;
    case 'access': return base * 0.92;
    case 'card': return base * 0.95;
    case 'erosion': return base * 1.0;
    case 'record': return base * 1.05;
    case 'verdict': return base * 1.15;
  }
}

/** Which voices each mood plays. */
export const MOOD_VOICES: Record<Mood, { rhodes: boolean; pluck: boolean; strings: boolean; sub: boolean; kit: 'none' | 'rim' | 'brush' | 'full' }> = {
  ledger:    { rhodes: false, pluck: true, strings: true, sub: true, kit: 'none' },
  mechanism: { rhodes: true, pluck: true, strings: true, sub: true, kit: 'rim' },
  record:    { rhodes: true, pluck: true, strings: true, sub: true, kit: 'brush' },
  erosion:   { rhodes: true, pluck: false, strings: true, sub: true, kit: 'rim' },
  trial:     { rhodes: false, pluck: true, strings: true, sub: true, kit: 'none' },
  verdict:   { rhodes: true, pluck: true, strings: true, sub: true, kit: 'full' },
  access:    { rhodes: true, pluck: true, strings: false, sub: true, kit: 'rim' },
  case:      { rhodes: false, pluck: false, strings: true, sub: true, kit: 'none' },
  card:      { rhodes: true, pluck: true, strings: true, sub: true, kit: 'brush' },
};

export type VoiceName = 'rhodes' | 'pluck' | 'strings' | 'sub' | 'kick' | 'brush' | 'rim' | 'hat' | 'bell';

export interface ScoreNote {
  voice: VoiceName;
  midi: number;
  startSec: number;
  durSec: number;
  vel: number;
  pan: number;
}

/** One 8-bar loop of a mood as note events. Deterministic per (mood, variant). */
export function moodScore(mood: Mood, variant: number): ScoreNote[] {
  const notes: ScoreNote[] = [];
  const rng = seededRandom(variant * 977 + mood.length * 131 + 17);
  const prog = PROGRESSIONS[mood];
  const v = MOOD_VOICES[mood];
  const eighth = BEAT * 0.5;

  for (let bar = 0; bar < LOOP_BARS; bar++) {
    const barT = bar * BAR;
    const chord = CHORDS[prog[bar % prog.length]];
    // strings — the pad: chord tones an octave down, full bar, slow swell
    if (v.strings) {
      chord.notes.forEach((n, i) => {
        notes.push({ voice: 'strings', midi: midiOf(n), startSec: barT - 0.08, durSec: BAR * 1.04, vel: 0.12 + (i === 0 ? 0.03 : 0), pan: (i - 1.5) * 0.25 });
      });
    }
    // sub — the root, on the bar; a second pulse in the moving moods
    if (v.sub) {
      notes.push({ voice: 'sub', midi: midiOf(chord.root), startSec: barT, durSec: BAR * 0.9, vel: 0.24, pan: 0 });
      if (mood === 'record' || mood === 'verdict' || mood === 'erosion') {
        notes.push({ voice: 'sub', midi: midiOf(chord.root), startSec: barT + BEAT * 2.5, durSec: BEAT * 0.9, vel: 0.13, pan: 0 });
      }
    }
    // rhodes — the chordal voice: a syncopated chord on beat 1 and the "and" of 2
    if (v.rhodes) {
      chord.notes.forEach((n, i) => {
        notes.push({ voice: 'rhodes', midi: midiOf(n), startSec: barT, durSec: 2.4, vel: 0.26, pan: (i - 1.5) * 0.3 });
        notes.push({ voice: 'rhodes', midi: midiOf(n), startSec: barT + BEAT * 1.5, durSec: 1.6, vel: 0.17, pan: (i - 1.5) * 0.3 });
      });
      if (mood === 'access' || mood === 'card') {
        chord.notes.forEach((n, i) => notes.push({ voice: 'rhodes', midi: midiOf(n), startSec: barT + BEAT * 3, durSec: 1.2, vel: 0.10, pan: (i - 1.5) * 0.3 }));
      }
    }
    // kit
    if (v.kit === 'full' || v.kit === 'brush') {
      if (v.kit === 'full') {
        notes.push({ voice: 'kick', midi: 36, startSec: barT, durSec: 0.3, vel: 0.30, pan: 0 });
        notes.push({ voice: 'kick', midi: 36, startSec: barT + BEAT * 2.5, durSec: 0.3, vel: 0.22, pan: 0 });
      }
      notes.push({ voice: 'brush', midi: 38, startSec: barT + BEAT * 2, durSec: 0.25, vel: v.kit === 'full' ? 0.30 : 0.20, pan: 0.05 });
      for (let e = 0; e < 8; e++) {
        const accent = e % 2 === 0 ? 0.9 : 0.5;
        notes.push({ voice: 'hat', midi: 42, startSec: barT + e * eighth + (e % 2 ? 0.012 : 0), durSec: 0.06, vel: 0.15 * accent, pan: -0.2 });
      }
    } else if (v.kit === 'rim') {
      notes.push({ voice: 'rim', midi: 37, startSec: barT + BEAT * 2, durSec: 0.05, vel: 0.26, pan: 0.1 });
      if (bar % 2 === 1) notes.push({ voice: 'rim', midi: 37, startSec: barT + BEAT * 3.5, durSec: 0.05, vel: 0.16, pan: 0.1 });
    }
    // pluck — the arpeggio / melody voice (Karplus-Strong)
    if (v.pluck) {
      const arp = [...chord.notes, chord.notes[0]];
      const density = mood === 'ledger' || mood === 'trial' ? 0.28 : mood === 'verdict' ? 0.7 : 0.5;
      for (let step = 0; step < 8; step++) {
        if (rng() < density) {
          const ni = (step + bar + variant) % arp.length;
          let note = arp[ni];
          if (rng() < 0.15) note = note.replace(/(\d)$/, (d) => String(Number(d) + 1));
          const swing = (rng() - 0.5) * 0.025;
          notes.push({ voice: 'pluck', midi: midiOf(note), startSec: Math.max(0, barT + step * eighth + swing), durSec: 1.8, vel: 0.30 + rng() * 0.18, pan: (rng() - 0.5) * 1.1 });
        }
      }
    }
  }
  return notes;
}

export function scaledScore(mood: Mood, variant: number, vol: number): ScoreNote[] {
  const lv = levelFor(mood, vol);
  return moodScore(mood, variant).map((n) => ({ ...n, vel: n.vel * lv }));
}

// ── THE ILLUSION FIGURE ──────────────────────────────────────────────────────
/** [midi, beat, durBeats, vel, pan, voice] — B → F# ↑5th ("safety"), then E → D → C#, held. */
export const MOTIF: Array<[number, number, number, number, number, VoiceName]> = [
  [59, 0, 1.5, 0.55, -0.1, 'bell'],    // B3
  [66, 2, 2.0, 0.60, 0.15, 'bell'],    // F#4 — the confident leap
  [64, 5, 1.0, 0.42, -0.05, 'bell'],   // E4
  [62, 6, 1.0, 0.40, 0.05, 'bell'],    // D4
  [61, 7, 3.0, 0.48, 0.0, 'bell'],     // C#4 — held, unresolved
];
/** The resolved form (the Break-Even Card): the same figure landing on B. */
export const MOTIF_RESOLVED: Array<[number, number, number, number, number, VoiceName]> = [
  ...MOTIF.slice(0, 4),
  [59, 7, 4.0, 0.56, 0.0, 'bell'],     // B3 — home
];

/** The motif as note events starting at startSec. */
export function motifScore(startSec: number, resolved = false, voice?: VoiceName): ScoreNote[] {
  const data = resolved ? MOTIF_RESOLVED : MOTIF;
  return data.map(([midi, beat, dur, vel, pan, vc]) => ({ voice: voice ?? vc, midi, startSec: startSec + beat * BEAT, durSec: dur * BEAT, vel, pan }));
}

/** The cold-open statement: motif over a low B pedal + pad. */
export function openStatement(startSec: number): ScoreNote[] {
  const out: ScoreNote[] = motifScore(startSec, false);
  const pedal = midiOf('B1');
  out.push({ voice: 'sub', midi: pedal, startSec, durSec: BEAT * 11, vel: 0.3, pan: 0 });
  for (const n of ['F#3', 'A3', 'D4']) out.push({ voice: 'strings', midi: midiOf(n) - 12, startSec, durSec: BEAT * 11, vel: 0.14, pan: 0 });
  return out;
}
