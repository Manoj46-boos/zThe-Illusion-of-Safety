/**
 * Audio — the DSP voices, the bed renderer, the sound effects and the mixer.
 *
 * Voices: felt Rhodes (two-operator FM + tine), Karplus-Strong plucked
 * strings, a detuned wavetable string pad, sub bass, a brushed kit
 * (kick / brush / rim / hat) and a glass bell. A Freeverb-style room glues
 * them. The same code renders the committed beds offline and mixes the
 * film in the studio or in the headless renderer.
 *
 * Environment-neutral: every function writes into Float32Arrays. The
 * browser wrapper (`renderMix`) converts AudioBuffers in and out.
 */

import { SR_BGM, LOOP_LEN, LOOP_DUR, BPM, Mood, ScoreNote, scaledScore, motifScore, openStatement } from './score';
import { Timeline } from './timeline';
import { anchorValue } from './timeline';
import { seededRandom } from './easing';

export const SR_OUT = 48000;
export const BED_REF_VOL = 0.55;

export interface Loop { L: Float32Array; R: Float32Array }
export interface PcmStereo { L: Float32Array; R: Float32Array; sr: number }

const SINE_N = 8192;
const SINE = new Float32Array(SINE_N);
for (let i = 0; i < SINE_N; i++) SINE[i] = Math.sin((i / SINE_N) * Math.PI * 2);
function sine(ph: number): number {
  const x = ph * SINE_N;
  const i = x | 0;
  const f = x - i;
  return SINE[i & (SINE_N - 1)] * (1 - f) + SINE[(i + 1) & (SINE_N - 1)] * f;
}
export function freqFromMidi(midi: number): number { return 440 * Math.pow(2, (midi - 69) / 12); }

// ── wavetable saw (band-limited, 24 harmonics) ──────────────────────────────
const SAW_N = 2048;
const SAW = new Float32Array(SAW_N);
for (let i = 0; i < SAW_N; i++) {
  let v = 0;
  for (let h = 1; h <= 24; h++) v += Math.sin((i / SAW_N) * Math.PI * 2 * h) / h;
  SAW[i] = v * (2 / Math.PI);
}
function saw(ph: number): number {
  const x = (ph - Math.floor(ph)) * SAW_N;
  const i = x | 0;
  return SAW[i & (SAW_N - 1)] * (1 - (x - i)) + SAW[(i + 1) & (SAW_N - 1)] * (x - i);
}

// ── voices ───────────────────────────────────────────────────────────────────
function rhodes(loop: Loop, sr: number, midi: number, startSec: number, durSec: number, vel: number, pan: number): void {
  const f = freqFromMidi(midi);
  const n0 = Math.round(startSec * sr);
  const n1 = Math.min(loop.L.length, n0 + Math.round((durSec + 0.4) * sr));
  const gl = vel * (1 - Math.max(0, pan)) * 0.9, gr = vel * (1 - Math.max(0, -pan)) * 0.9;
  const inc = f / sr;
  const inc2 = f * 1.0015 / sr;
  let p1 = 0, p2 = 0, pm = 0;
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / sr;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 1.7) * Math.max(0, Math.min(1, (durSec + 0.4 - t) / 0.4));
    const idx = 1.5 * Math.exp(-t * 5.5) + 0.25;
    const pmw = Math.sin(pm * Math.PI * 2);
    const c1 = Math.sin(p1 * Math.PI * 2 + idx * pmw);
    const c2 = Math.sin(p2 * Math.PI * 2 + idx * pmw);
    const tine = 0.22 * Math.sin(p1 * Math.PI * 4) * Math.exp(-t * 16);
    const s = ((c1 + c2) * 0.5 + tine) * env;
    loop.L[i] += s * gl;
    loop.R[i] += s * gr;
    p1 += inc; p2 += inc2; pm += inc;
    if (p1 >= 1) p1 -= 1; if (p2 >= 1) p2 -= 1; if (pm >= 1) pm -= 1;
  }
}

function pluck(loop: Loop, sr: number, midi: number, startSec: number, vel: number, pan: number): void {
  const f = freqFromMidi(midi);
  const n0 = Math.round(startSec * sr);
  const N = Math.max(2, Math.round(sr / f));
  const buf = new Float32Array(N);
  const rng = seededRandom(Math.round(startSec * 1000) + midi * 7);
  let lp = 0;
  for (let i = 0; i < N; i++) { const x = rng() * 2 - 1; lp += 0.55 * (x - lp); buf[i] = lp; }
  const len = Math.min(loop.L.length - n0, Math.round(2.6 * sr));
  const gl = vel * (1 - Math.max(0, pan)) * 0.8, gr = vel * (1 - Math.max(0, -pan)) * 0.8;
  const decay = 0.9965;
  let idx = 0;
  let out = 0;
  for (let i = 0; i < len; i++) {
    const cur = buf[idx];
    const nxt = buf[(idx + 1) % N];
    buf[idx] = (cur + nxt) * 0.5 * decay;
    out += 0.35 * (cur - out); // body: gentle lowpass
    const s = out * Math.min(1, i / 80);
    loop.L[n0 + i] += s * gl;
    loop.R[n0 + i] += s * gr;
    idx = (idx + 1) % N;
  }
}

function strings(loop: Loop, sr: number, midi: number, startSec: number, durSec: number, vel: number, pan: number): void {
  const f = freqFromMidi(midi);
  const n0 = Math.max(0, Math.round(startSec * sr));
  const n1 = Math.min(loop.L.length, n0 + Math.round((durSec + 1.6) * sr));
  const gl = vel * (1 - Math.max(0, pan)), gr = vel * (1 - Math.max(0, -pan));
  const d = [-0.004, 0, 0.0042];
  const inc = d.map((k) => (f * (1 + k)) / sr);
  let p0 = 0, p1 = 0.5, p2 = 0.25;
  let lp0 = 0, lp1 = 0;
  const attack = 1.3, release = 1.6;
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / sr;
    let env = Math.min(1, t / attack);
    const rel = (durSec + release - t) / release;
    if (rel < 1) env *= Math.max(0, rel);
    const vib = 1 + 0.0025 * Math.sin(t * 2 * Math.PI * 4.6) * Math.min(1, t / 1.5);
    const trem = 1 - 0.08 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 0.31));
    const s0 = saw(p0 * vib), s1 = saw(p1 * vib), s2 = saw(p2 * vib);
    const mix = (s0 + s1 + s2) / 3;
    lp0 += 0.12 * (mix - lp0);           // dark, cello-like
    lp1 += 0.04 * (lp0 - lp1);
    const s = (lp0 * 0.7 + lp1 * 0.3) * env * trem;
    loop.L[i] += s * gl;
    loop.R[i] += s * gr;
    p0 += inc[0]; p1 += inc[1]; p2 += inc[2];
    if (p0 >= 1) p0 -= 1; if (p1 >= 1) p1 -= 1; if (p2 >= 1) p2 -= 1;
  }
}

function sub(loop: Loop, sr: number, midi: number, startSec: number, durSec: number, vel: number): void {
  const f = freqFromMidi(midi);
  const n0 = Math.round(startSec * sr);
  const n1 = Math.min(loop.L.length, n0 + Math.round((durSec + 0.25) * sr));
  const inc = f / sr;
  let p = 0;
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / sr;
    let env = Math.min(1, t / 0.03);
    const rel = (durSec + 0.25 - t) / 0.25;
    if (rel < 1) env *= Math.max(0, rel);
    const s = (sine(p) + 0.18 * sine(p * 2)) * env * vel;
    loop.L[i] += s; loop.R[i] += s;
    p += inc; if (p >= 1) p -= 1;
  }
}

function kick(loop: Loop, sr: number, startSec: number, vel: number): void {
  const n0 = Math.round(startSec * sr);
  const n1 = Math.min(loop.L.length, n0 + Math.round(0.32 * sr));
  let p = 0;
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / sr;
    const f = 92 * Math.exp(-t * 11) + 46;
    p += f / sr; if (p >= 1) p -= 1;
    const s = sine(p) * Math.exp(-t * 9) * vel;
    loop.L[i] += s; loop.R[i] += s;
  }
}
function noiseHit(loop: Loop, sr: number, startSec: number, durSec: number, vel: number, pan: number, kind: 'brush' | 'rim' | 'hat', seed: number): void {
  const n0 = Math.round(startSec * sr);
  const n1 = Math.min(loop.L.length, n0 + Math.round(durSec * sr));
  const rng = seededRandom(seed);
  let lp = 0, hp = 0, prev = 0;
  const gl = vel * (1 - Math.max(0, pan)), gr = vel * (1 - Math.max(0, -pan));
  let p = 0;
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / sr;
    const x = rng() * 2 - 1;
    const env = kind === 'brush' ? Math.min(1, t / 0.012) * Math.exp(-t * 14) : kind === 'rim' ? Math.exp(-t * 90) : Math.exp(-t * 70);
    let s: number;
    if (kind === 'brush') { lp += 0.25 * (x - lp); s = lp * 0.8 + x * 0.2; }
    else if (kind === 'rim') { const b = x - prev; prev = x; s = b * 0.6 + 0.6 * sine(p); p += 1600 / sr; if (p >= 1) p -= 1; }
    else { hp = x - 0.92 * hp; s = hp; }
    s *= env;
    loop.L[i] += s * gl; loop.R[i] += s * gr;
  }
}
function bell(loop: Loop, sr: number, midi: number, startSec: number, durSec: number, vel: number, pan: number): void {
  const f = freqFromMidi(midi);
  const n0 = Math.round(startSec * sr);
  const n1 = Math.min(loop.L.length, n0 + Math.round(Math.min(4.5, durSec + 2.5) * sr));
  const gl = vel * (1 - Math.max(0, pan)), gr = vel * (1 - Math.max(0, -pan));
  const parts: [number, number, number][] = [[1, 1, 1.1], [2.76, 0.45, 2.6], [5.4, 0.18, 4.5], [8.93, 0.07, 7]];
  const inc = parts.map(([r]) => (f * r) / sr);
  const ph = [0, 0, 0, 0];
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / sr;
    const gate = Math.max(0, Math.min(1, (durSec + 1.2 - t) / 1.2));
    let s = 0;
    for (let k = 0; k < parts.length; k++) s += Math.sin(ph[k] * Math.PI * 2) * parts[k][1] * Math.exp(-t * parts[k][2]);
    s *= Math.min(1, t / 0.004) * gate;
    loop.L[i] += s * gl * 0.5; loop.R[i] += s * gr * 0.5;
    for (let k = 0; k < parts.length; k++) { ph[k] += inc[k]; if (ph[k] >= 1) ph[k] -= 1; }
  }
}

/** Render a note list into a loop buffer at sr. */
export function renderNotes(notes: ScoreNote[], loop: Loop, sr: number): void {
  let hit = 0;
  for (const n of notes) {
    switch (n.voice) {
      case 'rhodes': rhodes(loop, sr, n.midi, n.startSec, n.durSec, n.vel, n.pan); break;
      case 'pluck': pluck(loop, sr, n.midi, n.startSec, n.vel, n.pan); break;
      case 'strings': strings(loop, sr, n.midi, n.startSec, n.durSec, n.vel, n.pan); break;
      case 'sub': sub(loop, sr, n.midi, n.startSec, n.durSec, n.vel); break;
      case 'kick': kick(loop, sr, n.startSec, n.vel); break;
      case 'brush': noiseHit(loop, sr, n.startSec, 0.25, n.vel, n.pan, 'brush', Math.round(n.startSec * 1000) + (hit++)); break;
      case 'rim': noiseHit(loop, sr, n.startSec, 0.05, n.vel, n.pan, 'rim', Math.round(n.startSec * 1000) + (hit++)); break;
      case 'hat': noiseHit(loop, sr, n.startSec, 0.06, n.vel, n.pan, 'hat', Math.round(n.startSec * 1000) + (hit++)); break;
      case 'bell': bell(loop, sr, n.midi, n.startSec, n.durSec, n.vel, n.pan); break;
    }
  }
}

// ── reverb (Freeverb-style) ──────────────────────────────────────────────────
function reverb(inL: Float32Array, inR: Float32Array, sr: number, wet: number, room = 0.84): Loop {
  // Freeverb topology (Jezar at dreampoint): 8 parallel combs (damped) → 4 series allpasses
  const scale = sr / 44100;
  const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((t) => Math.round(t * scale));
  const allT = [556, 441, 341, 225].map((t) => Math.round(t * scale));
  const feedback = room * 0.28 + 0.7;
  const damp = 0.3;
  const out: Loop = { L: new Float32Array(inL.length), R: new Float32Array(inR.length) };
  const chans: [Float32Array, Float32Array][] = [[inL, out.L], [inR, out.R]];
  for (let c = 0; c < 2; c++) {
    const [src, dst] = chans[c];
    const combs = combT.map((len, i) => ({ buf: new Float32Array(len + (c ? 23 : 0) + i), idx: 0, store: 0, len: len + (c ? 23 : 0) + i }));
    const alls = allT.map((len) => ({ buf: new Float32Array(len + (c ? 11 : 0)), idx: 0, len: len + (c ? 11 : 0) }));
    for (let i = 0; i < src.length; i++) {
      const x = src[i] * 0.015;
      let acc = 0;
      for (const cb of combs) {
        const y = cb.buf[cb.idx];
        cb.store = y * (1 - damp) + cb.store * damp;
        cb.buf[cb.idx] = x + cb.store * feedback;
        cb.idx = (cb.idx + 1) % cb.len;
        acc += y;
      }
      for (const al of alls) {
        const bufout = al.buf[al.idx];
        al.buf[al.idx] = acc + bufout * 0.5;
        al.idx = (al.idx + 1) % al.len;
        acc = bufout - acc;
      }
      dst[i] = acc;
    }
  }
  for (let i = 0; i < inL.length; i++) { out.L[i] = inL[i] * (1 - wet) + out.L[i] * wet * 1.4; out.R[i] = inR[i] * (1 - wet) + out.R[i] * wet * 1.4; }
  return out;
}

/** One mood loop at the DSP — the fallback the studio uses when the WAV beds are absent.
 *  Tails (the reverb ring-out + the decays of notes that start near the loop
 *  end) wrap back onto the loop start, so the seam is inaudible. */
export function renderMoodLoopDsp(mood: Mood, variant: number, vol: number): Loop {
  const TAIL = Math.round(3.2 * SR_BGM);
  const LEN = LOOP_LEN + TAIL;
  const wet: Loop = { L: new Float32Array(LEN), R: new Float32Array(LEN) };
  const dry: Loop = { L: new Float32Array(LEN), R: new Float32Array(LEN) };
  const notes = scaledScore(mood, variant, vol);
  renderNotes(notes.filter((n) => n.voice === 'strings' || n.voice === 'sub'), dry, SR_BGM);
  renderNotes(notes.filter((n) => n.voice !== 'strings' && n.voice !== 'sub'), wet, SR_BGM);
  const rv = reverb(wet.L, wet.R, SR_BGM, 0.26);
  const out: Loop = { L: new Float32Array(LOOP_LEN), R: new Float32Array(LOOP_LEN) };
  for (let i = 0; i < LEN; i++) {
    const l = dry.L[i] + rv.L[i];
    const r = dry.R[i] + rv.R[i];
    if (i < LOOP_LEN) { out.L[i] += l; out.R[i] += r; }
    else { out.L[i - LOOP_LEN] += l; out.R[i - LOOP_LEN] += r; }
  }
  // DC block (one-pole highpass at ~20 Hz) — two passes so the filter's state
  // at the loop END equals its state at the START (a causal filter started cold
  // leaves a transient exactly on the seam)
  let yl = 0, yr = 0, xl = 0, xr = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < LOOP_LEN; i++) {
      yl = out.L[i] - xl + 0.9948 * yl; xl = out.L[i]; out.L[i] = yl;
      yr = out.R[i] - xr + 0.9948 * yr; xr = out.R[i]; out.R[i] = yr;
    }
  }
  return out;
}

// ── sound effects (48k) ──────────────────────────────────────────────────────
function sfxTick(L: Float32Array, R: Float32Array, at: number, gain: number): void {
  const n0 = Math.round(at * SR_OUT);
  const rng = seededRandom(Math.round(at * 1000) + 3);
  let lp = 0;
  for (let i = 0; i < 0.09 * SR_OUT && n0 + i < L.length; i++) {
    const t = i / SR_OUT;
    const x = rng() * 2 - 1;
    lp += 0.18 * (x - lp);
    const s = (x - lp) * 0.6 + lp * 0.4;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 55);
    L[n0 + i] += s * env * gain; R[n0 + i] += s * env * gain * 0.9;
  }
}
function sfxGlass(L: Float32Array, R: Float32Array, at: number, gain: number, midi = 81): void {
  bell({ L, R }, SR_OUT, midi, at, 0.5, gain * 2.2, 0.1);
}
function sfxSwell(L: Float32Array, R: Float32Array, at: number, dur: number, gain: number): void {
  const n0 = Math.round(at * SR_OUT);
  const rng = seededRandom(Math.round(at * 1000) + 11);
  let lp = 0;
  for (let i = 0; i < dur * SR_OUT && n0 + i < L.length; i++) {
    const p = i / (dur * SR_OUT);
    const x = rng() * 2 - 1;
    lp += (0.03 + 0.2 * p * p) * (x - lp);
    const env = Math.pow(p, 2.2) * Math.pow(Math.max(0, 1 - Math.pow(p, 6)), 0.8);
    const s = lp * env * gain;
    L[n0 + i] += s; R[n0 + i] += s * 0.95;
  }
}
function sfxThump(L: Float32Array, R: Float32Array, at: number, gain: number): void {
  const n0 = Math.round(at * SR_OUT);
  let p = 0;
  for (let i = 0; i < 0.5 * SR_OUT && n0 + i < L.length; i++) {
    const t = i / SR_OUT;
    const f = 70 * Math.exp(-t * 6) + 38;
    p += f / SR_OUT; if (p >= 1) p -= 1;
    const s = sine(p) * Math.exp(-t * 5.5) * gain;
    L[n0 + i] += s; R[n0 + i] += s;
  }
}
function sfxThunder(L: Float32Array, R: Float32Array, at: number, gain: number): void {
  const n0 = Math.round(at * SR_OUT);
  const rng = seededRandom(Math.round(at * 1000) + 19);
  let lp = 0, lp2 = 0;
  for (let i = 0; i < 3.2 * SR_OUT && n0 + i < L.length; i++) {
    const t = i / SR_OUT;
    const x = rng() * 2 - 1;
    lp += 0.012 * (x - lp);
    lp2 += 0.03 * (lp - lp2);
    const env = Math.min(1, t / 0.25) * Math.exp(-t * 1.1) * (0.7 + 0.3 * Math.sin(t * 9));
    const s = lp2 * env * gain * 6;
    L[n0 + i] += s; R[n0 + i] += s * 0.9;
  }
}

// ── resample (linear) into the 48k mix ───────────────────────────────────────
function addPcm(L: Float32Array, R: Float32Array, pcm: PcmStereo, atSec: number, gain: number): void {
  const ratio = pcm.sr / SR_OUT;
  const n0 = Math.round(atSec * SR_OUT);
  const mono = pcm.R.length !== pcm.L.length ? true : false;
  const len = Math.min(Math.round(pcm.L.length / ratio), L.length - n0);
  for (let i = 0; i < len; i++) {
    const x = i * ratio;
    const j = x | 0;
    const f = x - j;
    const l = pcm.L[j] * (1 - f) + pcm.L[Math.min(j + 1, pcm.L.length - 1)] * f;
    const r = mono ? l : pcm.R[j] * (1 - f) + pcm.R[Math.min(j + 1, pcm.R.length - 1)] * f;
    L[n0 + i] += l * gain;
    R[n0 + i] += r * gain;
  }
}
function upsample(loop: Loop, atSec: number, durSec: number, L: Float32Array, R: Float32Array, gain: number, loopOffsetSec: number): void {
  const ratio = SR_BGM / SR_OUT;
  const n0 = Math.round(atSec * SR_OUT);
  const len = Math.round(durSec * SR_OUT);
  for (let i = 0; i < len && n0 + i < L.length; i++) {
    const x = ((i * ratio + loopOffsetSec * SR_BGM) % LOOP_LEN + LOOP_LEN) % LOOP_LEN;
    const j = x | 0;
    const f = x - j;
    const j1 = (j + 1) % LOOP_LEN;
    const l = loop.L[j] * (1 - f) + loop.L[j1] * f;
    const r = loop.R[j] * (1 - f) + loop.R[j1] * f;
    L[n0 + i] += l * gain;
    R[n0 + i] += r * gain;
  }
}

// ── the film mix ─────────────────────────────────────────────────────────────
export interface MixOptions { bgmVolume: number; voVolume: number; beds?: Map<string, Loop> | null; motif?: boolean }

/** Level-match every bed to the DSP reference so committed WAVs and the fallback mix identically. */
export function bedRms(loop: Loop): number {
  let s = 0;
  for (let i = 0; i < loop.L.length; i += 7) s += loop.L[i] * loop.L[i] + loop.R[i] * loop.R[i];
  return Math.sqrt(s / (loop.L.length / 7) / 2);
}

export function mixFilm(tl: Timeline, vo: Map<string, PcmStereo>, o: MixOptions): Loop {
  // Memory law: exactly two full-length buffers (L, R). Everything else is
  // rendered into short scratch buffers — a 30-minute film at 48 kHz is
  // 90 M samples per channel, and every extra full-length array costs 350 MB.
  const N = Math.ceil((tl.durationMs / 1000) * SR_OUT) + SR_OUT;
  const L = new Float32Array(N), R = new Float32Array(N);
  // ── voiceover (placed first; its peak sets the master gain)
  let voPeak = 0;
  for (const b of tl.beats) for (const s of b.sentences) {
    const pcm = vo.get(s.lineId);
    if (!pcm) continue;
    const ratio = pcm.sr / SR_OUT;
    const n0 = Math.round(s.startMs / 1000 * SR_OUT);
    const len = Math.min(Math.round(pcm.L.length / ratio), N - n0);
    for (let i = 0; i < len; i++) {
      const x = i * ratio;
      const j = x | 0;
      const f = x - j;
      const j1 = Math.min(j + 1, pcm.L.length - 1);
      const l = (pcm.L[j] * (1 - f) + pcm.L[j1] * f) * o.voVolume;
      const r = (pcm.R.length === pcm.L.length ? (pcm.R[j] * (1 - f) + pcm.R[j1] * f) * o.voVolume : l);
      L[n0 + i] += l; R[n0 + i] += r;
      const a = Math.abs(l);
      if (a > voPeak) voPeak = a;
    }
  }
  // ── beds per mood window, ducked on the fly
  const dspCache = new Map<string, Loop>();
  const bedFor = (mood: string, variant: number): Loop => {
    const key = `${mood}-${variant}`;
    const got = o.beds?.get(key);
    if (got) return got;
    let l = dspCache.get(key);
    if (!l) { l = renderMoodLoopDsp(mood as Mood, variant, BED_REF_VOL); dspCache.set(key, l); }
    return l;
  };
  // the duck follower's state walks the timeline in order with the bed segments
  const silence = [...tl.silenceWindows].sort((a, b) => a.start - b.start);
  const voInt = [...tl.voIntervals].sort((a, b) => a.start - b.start);
  const targetAt = (ms: number): number => {
    for (const w of silence) if (ms >= w.start && ms < w.end) return 0.04;
    for (const v of voInt) if (ms >= v.start && ms < v.end) return 0.30;
    return 1;
  };
  let g = 1;
  const att = Math.exp(-1 / (0.12 * SR_OUT)), rel = Math.exp(-1 / (0.7 * SR_OUT));
  const anchors = tl.moodAnchors;
  const XF = 2.8;
  const SCR = Math.round(LOOP_DUR * SR_OUT) + SR_OUT;
  const tmpL = new Float32Array(SCR), tmpR = new Float32Array(SCR);
  for (let a = 0; a < anchors.length; a++) {
    const start = anchors[a].startMs / 1000;
    const end = a + 1 < anchors.length ? anchors[a + 1].startMs / 1000 : tl.durationMs / 1000 + 1;
    const mood = anchors[a].value as Mood;
    const lv = levelForBeds(mood, o.bgmVolume);
    const fadeIn = a === 0 ? 1.5 : XF;
    let t = start, vi = 0;
    while (t < end) {
      const segEnd = Math.min(t + LOOP_DUR, end);
      const segDur = segEnd - t;
      const loop = bedFor(mood, vi % 2);
      tmpL.fill(0, 0, Math.round(segDur * SR_OUT)); tmpR.fill(0, 0, Math.round(segDur * SR_OUT));
      upsample(loop, 0, segDur, tmpL, tmpR, lv, 0);
      const n0 = Math.round(t * SR_OUT);
      const n = Math.min(Math.round(segDur * SR_OUT), N - n0);
      for (let i = 0; i < n; i++) {
        const ms = (t + i / SR_OUT) * 1000;
        // advance the follower every sample (cheap: two compares per interval — intervals are few and sorted)
        let target = 1;
        for (const w of silence) { if (ms >= w.start && ms < w.end) { target = 0.04; break; } if (w.start > ms) break; }
        if (target === 1) for (const v of voInt) { if (ms >= v.start && ms < v.end) { target = 0.30; break; } if (v.start > ms) break; }
        const k = target < g ? att : rel;
        g = target + (g - target) * k;
        let env = 1;
        const tt = i / SR_OUT;
        if (tt < fadeIn) env *= a === 0 ? tt / fadeIn : Math.sin((tt / fadeIn) * Math.PI / 2);
        const remain = end - (t + tt);
        if (remain < XF && a + 1 < anchors.length) env *= Math.sin((remain / XF) * Math.PI / 2);
        L[n0 + i] += tmpL[i] * env * g;
        R[n0 + i] += tmpR[i] * env * g;
      }
      t = segEnd; vi++;
    }
  }
  // ── motif statements (bell) at the structural moments — rendered into short scratch
  if (o.motif !== false) {
    const keys = ['c0-table', 'c2-turn', 'c6-steel', 'c6-card'];
    const starts = keys.map((k) => tl.beats.find((b) => b.beat.scene.sceneKey === k)?.startMs);
    // the cold open lands its sentences first (the script's TONE note: no music sting) — the figure enters after the first line
    const firstLineEnd = tl.beats[0]?.sentences[0] ? tl.beats[0].sentences[0].startMs + tl.beats[0].sentences[0].audioDurMs : (starts[0] ?? 0);
    const statements: [number | undefined, ScoreNote[]][] = [
      [starts[0], starts[0] !== undefined ? openStatement(firstLineEnd / 1000 + 0.2) : []],
      [starts[1], starts[1] !== undefined ? motifScore(starts[1] / 1000 + 0.4) : []],
      [starts[2], starts[2] !== undefined ? motifScore(starts[2] / 1000 + 0.4, false, 'pluck') : []],
      [starts[3], starts[3] !== undefined ? motifScore(starts[3] / 1000 + 0.6, true) : []],
    ];
    const ML = Math.round(14 * SR_OUT);
    const wet: Loop = { L: new Float32Array(ML), R: new Float32Array(ML) };
    for (const [st, notes] of statements) {
      if (st === undefined || !notes.length) continue;
      wet.L.fill(0); wet.R.fill(0);
      renderNotes(notes.map((n2) => ({ ...n2, startSec: n2.startSec - st / 1000 })), wet, SR_OUT);
      const rv = reverb(wet.L, wet.R, SR_OUT, 0.35);
      const n0 = Math.round(st / 1000 * SR_OUT);
      const g0 = (st === starts[0] ? 0.26 : 0.45);
      for (let i = 0; i < ML && n0 + i < N; i++) { L[n0 + i] += rv.L[i] * g0; R[n0 + i] += rv.R[i] * g0; }
    }
  }
  // ── SFX
  for (const c of tl.cutTimes) sfxTick(L, R, c / 1000, 0.045);
  for (const d of tl.dataDingTimes) sfxGlass(L, R, d / 1000, 0.035);
  for (const c of tl.chapterCards) { sfxSwell(L, R, c.startMs / 1000 - 1.6, 1.9, 0.09); sfxThump(L, R, c.startMs / 1000, 0.16); sfxGlass(L, R, c.startMs / 1000 + 0.45, 0.05, 76); }
  for (const b of tl.beats) if (b.beat.scene.type === 'bigText') sfxThump(L, R, b.startMs / 1000 + 0.1, 0.22);
  for (const a of tl.registerAnchors) if (a.value === 'storm' && a.startMs > 0) sfxThunder(L, R, a.startMs / 1000, 0.05);
  // ── master: gain to the voice peak, soft knee, DC block
  const norm = voPeak > 0 ? 0.72 / voPeak : 1;
  let dcl = 0, dcr = 0, xl = 0, xr = 0;
  for (let i = 0; i < N; i++) {
    let l = Math.tanh(L[i] * norm * 1.15) * 0.92;
    let r = Math.tanh(R[i] * norm * 1.15) * 0.92;
    dcl = l - xl + 0.9948 * dcl; xl = l; L[i] = dcl;
    dcr = r - xr + 0.9948 * dcr; xr = r; R[i] = dcr;
  }
  return { L, R };
}

function levelForBeds(mood: Mood, vol: number): number {
  // the committed beds are rendered at BED_REF_VOL; scale relative to it
  const base = 0.55;
  const rel: Record<Mood, number> = { ledger: 0.62, trial: 0.74, case: 0.80, mechanism: 0.86, access: 0.92, card: 0.95, erosion: 1.0, record: 1.05, verdict: 1.15 };
  return (rel[mood] * base * vol) / BED_REF_VOL;
}

// ── browser wrapper ──────────────────────────────────────────────────────────
export async function renderMix(input: { timeline: Timeline; voBuffers: Map<string, AudioBuffer>; bgmVolume: number; voVolume: number; onProgress?: (f: number, label: string) => void }): Promise<AudioBuffer> {
  const vo = new Map<string, PcmStereo>();
  for (const [id, buf] of input.voBuffers) {
    vo.set(id, { L: buf.getChannelData(0), R: buf.numberOfChannels > 1 ? buf.getChannelData(1) : buf.getChannelData(0), sr: buf.sampleRate });
  }
  input.onProgress?.(0.05, 'loading the score beds');
  let beds: Map<string, Loop> | null = null;
  try {
    const { loadBedLoops } = await import('./beds');
    beds = await loadBedLoops();
  } catch { beds = null; }
  input.onProgress?.(0.3, 'mixing the score + voiceover');
  const out = mixFilm(input.timeline, vo, { bgmVolume: input.bgmVolume, voVolume: input.voVolume, beds });
  input.onProgress?.(0.95, 'mastering');
  const ac = getSharedAudioContext();
  const buf = ac.createBuffer(2, out.L.length, SR_OUT);
  buf.copyToChannel(out.L as Float32Array<ArrayBuffer>, 0);
  buf.copyToChannel(out.R as Float32Array<ArrayBuffer>, 1);
  input.onProgress?.(1, 'mix ready');
  return buf;
}

export function getSharedAudioContext(): AudioContext {
  const w = globalThis as any;
  if (!w.__sharedAudioCtx) w.__sharedAudioCtx = new (w.AudioContext || w.webkitAudioContext)();
  return w.__sharedAudioCtx;
}
