#!/usr/bin/env node
/**
 * Headless renderer — the whole pipeline outside the browser:
 *   voice (Edge TTS, cached) → timeline → score mix (node DSP) → frames
 *   (node-canvas) → ffmpeg (H.264 + AAC) → MP4
 *
 *   node tools/render.mjs --out film.mp4                     # full film
 *   node tools/render.mjs --preview 0 --seconds 24 --out hook.mp4
 *   node tools/render.mjs --from 0 --to 60000 --out chunk.mp4
 *   node tools/render.mjs --test --seconds 8 --out test.mp4   # estimate clock, no voice
 *
 *   --fps 30 · --scale 0.5 (draft) · --voice en-US-BrianMultilingualNeural · --rate -4
 *   --from/--to in ms · --crf 18
 */
import path from 'node:path';
import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createCanvas } from 'canvas';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ensureBuild } from '../scripts/build-engine.mjs';
import { registerHouseFonts } from './frame-dump-lib.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = ensureBuild(process.argv.includes('--force'));
registerHouseFonts(REPO);

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);

const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { mixFilm, SR_OUT } = require(path.join(BUILD, 'audio.js'));
const { decodeWavPcm16 } = require(path.join(BUILD, 'beds.js'));
const { MOODS } = require(path.join(BUILD, 'score.js'));
const { estManifest } = require('./manifest-common.cjs');

const OUT = path.resolve(arg('out', 'film.mp4'));
const FPS = Number(arg('fps', 30));
const SCALE = Number(arg('scale', 1));
const CRF = String(arg('crf', 18));
const VOICE = arg('voice', 'en-US-BrianMultilingualNeural');
const RATE = Number(arg('rate', -4));
const CHANNEL = arg('channel', 'THE ILLUSION OF SAFETY');
const TEST = flag('test');
const VOICE_DIR = path.join(REPO, 'voice-cache');
const OPTS = { captions: arg('captions', 'karaoke'), channelName: CHANNEL, nextVideoTitle: '', watermark: true, progressBar: true };

// ── 1. voice ────────────────────────────────────────────────────────────────
async function buildManifest() {
  if (TEST) return { manifest: estManifest(SCRIPT, splitSentences), voiced: false };
  fs.mkdirSync(VOICE_DIR, { recursive: true });
  const lines = [];
  SCRIPT.forEach((ch, ci) => ch.beats.forEach((beat, bi) => splitSentences(beat.vo).forEach((text, si) => lines.push({ key: `${ci}-${bi}-${si}`, text }))));
  const todo = lines.filter((l) => !fs.existsSync(path.join(VOICE_DIR, `${l.key}.mp3`)) || !fs.existsSync(path.join(VOICE_DIR, `${l.key}.json`)));
  if (todo.length) {
    const { EdgeTTS } = await import('@andresaya/edge-tts');
    console.log(`[voice] synthesizing ${todo.length}/${lines.length} lines (${VOICE}, rate ${RATE})…`);
    let cursor = 0, failed = 0;
    const DELAYS = [2000, 8000, 30000];
    async function worker() {
      const tts = new EdgeTTS({ timeout: 90000 });
      while (cursor < todo.length) {
        const l = todo[cursor++];
        let r = null;
        for (let a = 0; a <= DELAYS.length; a++) {
          try {
            r = await tts.generate(l.text, VOICE, { rate: RATE, volume: 0, outputFormat: 'audio-24khz-96kbitrate-mono-mp3' });
            break;
          } catch (e) {
            if (a === DELAYS.length) { r = null; break; }
            await new Promise((res) => setTimeout(res, DELAYS[a]));
          }
        }
        if (r && Buffer.from(r.audio).length > 512) {
          fs.writeFileSync(path.join(VOICE_DIR, `${l.key}.mp3`), Buffer.from(r.audio));
          fs.writeFileSync(path.join(VOICE_DIR, `${l.key}.json`), JSON.stringify({
            voice: VOICE, rate: RATE,
            durationMs: Math.round((r.duration ?? 0) * 1000),
            words: (r.wordBoundaries || []).map((wb) => ({ t: Math.round(wb.offset / 10000), d: Math.round(wb.duration / 10000), w: String(wb.text ?? '') })),
          }));
        } else failed++;
        if (cursor % 25 === 0) console.log(`[voice] ${cursor}/${todo.length}`);
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    if (failed) console.log(`[voice] ${failed} lines failed — they render silent`);
  } else console.log(`[voice] cache complete (${lines.length} lines)`);
  const manifest = { lines: {} };
  for (const l of lines) {
    const side = JSON.parse(fs.readFileSync(path.join(VOICE_DIR, `${l.key}.json`), 'utf8'));
    manifest.lines[l.key] = { key: l.key, durationMs: side.durationMs || 3000, words: side.words || [] };
  }
  return { manifest, voiced: true };
}

function decodePcm48(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(SR_OUT), 'pipe:1'], { maxBuffer: 1 << 28 });
  const buf = r.stdout;
  const n = buf.length / 8;
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = buf.readFloatLE(i * 8); R[i] = buf.readFloatLE(i * 8 + 4); }
  return { L, R, sr: SR_OUT };
}

function writeWav(file, L, R) {
  const n = L.length;
  const hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + n * 4, 4); hdr.write('WAVE', 8);
  hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
  hdr.writeUInt32LE(SR_OUT, 24); hdr.writeUInt32LE(SR_OUT * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34);
  hdr.write('data', 36); hdr.writeUInt32LE(n * 4, 40);
  const data = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), i * 4);
    data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), i * 4 + 2);
  }
  fs.writeFileSync(file, Buffer.concat([hdr, data]));
}

// ── run ─────────────────────────────────────────────────────────────────────
const t0 = Date.now();
const { manifest, voiced } = await buildManifest();
const tl = buildTimeline(manifest, FPS);
console.log(`[timeline] ${(tl.durationMs / 60000).toFixed(2)} min · ${tl.beats.length} beats · ${tl.totalFrames} frames @ ${FPS}fps`);

let fromMs = Number(arg('from', 0));
let toMs = Number(arg('to', tl.durationMs));
if (flag('preview')) {
  const beats = tl.beats.filter((b) => b.beat.scene.sceneKey.startsWith(`c${arg('preview', '0')}-`));
  fromMs = beats[0]?.startMs ?? 0;
  toMs = Math.min(tl.durationMs, fromMs + Number(arg('seconds', 24)) * 1000);
}
if (flag('card')) {
  // a chapter hand-over: 2.5 s before the card, 8 s in total (the register arrives on the card)
  const card = tl.chapterCards[Number(arg('card', 3))];
  fromMs = Math.max(0, card.startMs - 2500);
  toMs = card.startMs + 5500;
}
if (flag('seconds')) toMs = Math.min(toMs, fromMs + Number(arg('seconds', 24)) * 1000);
const W = Math.round(1920 * SCALE), H = Math.round(1080 * SCALE);

// ── 2. audio ────────────────────────────────────────────────────────────────
const wavPath = OUT.replace(/\.mp4$/i, '') + '.wav';
if (!flag('frames-only')) {
  const vo = new Map();
  if (voiced) {
    for (const key of Object.keys(manifest.lines)) vo.set(key, decodePcm48(path.join(VOICE_DIR, `${key}.mp3`)));
  }
  const beds = new Map();
  for (const m of MOODS) for (const v of [0, 1]) {
    const f = path.join(REPO, 'public', 'beds', `${m}-${v}.wav`);
    if (fs.existsSync(f)) { const d = decodeWavPcm16(new Uint8Array(fs.readFileSync(f))); if (d) beds.set(`${m}-${v}`, { L: d.L, R: d.R }); }
  }
  console.log(`[mix] beds ${beds.size} · vo ${vo.size} lines`);
  const mix = mixFilm(tl, vo, { bgmVolume: 0.85, voVolume: 0.95, beds: beds.size ? beds : null });
  const a = Math.floor((fromMs / 1000) * SR_OUT), b = Math.min(mix.L.length, Math.ceil((toMs / 1000) * SR_OUT));
  writeWav(wavPath, mix.L.subarray(a, b), mix.R.subarray(a, b));
  let peak = 0, sum = 0;
  for (let i = a; i < b; i++) { peak = Math.max(peak, Math.abs(mix.L[i])); sum += mix.L[i] * mix.L[i]; }
  console.log(`[mix] peak ${peak.toFixed(3)} · rms ${Math.sqrt(sum / Math.max(1, b - a)).toFixed(4)} → ${path.basename(wavPath)} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}

// ── 3. frames → ffmpeg ──────────────────────────────────────────────────────
if (!flag('audio-only')) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const f0 = Math.ceil((fromMs / 1000) * FPS), f1 = Math.floor((toMs / 1000) * FPS);
  const args = ['-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0'];
  if (fs.existsSync(wavPath) && !flag('frames-only')) args.push('-i', wavPath);
  args.push('-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1',
    '-movflags', '+faststart', '-r', String(FPS));
  if (fs.existsSync(wavPath) && !flag('frames-only')) args.push('-c:a', 'aac', '-b:a', '256k', '-shortest');
  args.push(OUT);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  ff.on('exit', (code) => { if (code !== 0) console.error('[ffmpeg] exited', code); });
  const t1 = Date.now();
  for (let f = f0; f < f1; f++) {
    drawFrame(ctx, tl, (f / FPS) * 1000, OPTS);
    const buf = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
    // await the write callback — it fires once the chunk is flushed, which is the backpressure signal
    // (a 'drain' listener attached after write() can miss the event and strand the top-level await)
    await new Promise((res, rej) => ff.stdin.write(buf, (err) => (err ? rej(err) : res())));
    if ((f - f0) % 150 === 0 && f > f0) {
      const done = f - f0, el = (Date.now() - t1) / 1000;
      console.log(`[frames] ${done}/${f1 - f0} · ${(done / el).toFixed(2)} fps · eta ${((f1 - f - done) / (done / el) / 60).toFixed(1)} min`);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  const sz = fs.statSync(OUT).size;
  console.log(`[done] ${OUT} · ${(sz / 1e6).toFixed(1)} MB · frames ${f1 - f0} · ${((Date.now() - t0) / 1000).toFixed(0)}s total`);
  if (!flag('keep-wav') && fs.existsSync(wavPath) && !flag('frames-only')) fs.unlinkSync(wavPath);
}
