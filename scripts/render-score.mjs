#!/usr/bin/env node
/**
 * Render the score beds — every mood × 2 variants → public/beds/<mood>-<v>.wav
 * (24 kHz stereo PCM16). The studio mix loads these; the DSP fallback is
 * the same code, so a fresh clone renders identically either way.
 *
 *   node scripts/render-score.mjs            # render missing beds
 *   node scripts/render-score.mjs --force    # re-render all
 */
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ensureBuild } from './build-engine.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = ensureBuild(process.argv.includes('--force'));
const { MOODS, SR_BGM } = require(path.join(BUILD, 'score.js'));
const { renderMoodLoopDsp, bedRms, BED_REF_VOL } = require(path.join(BUILD, 'audio.js'));
const OUT = path.join(REPO, 'public', 'beds');
fs.mkdirSync(OUT, { recursive: true });

function encodeWav(L, R, sr) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 44 + i * 4 + 2);
  }
  return buf;
}

const force = process.argv.includes('--force');
const t0 = Date.now();
let peakAll = 0;
for (const m of MOODS) {
  for (const v of [0, 1]) {
    const file = path.join(OUT, `${m}-${v}.wav`);
    if (!force && fs.existsSync(file)) continue;
    const loop = renderMoodLoopDsp(m, v, BED_REF_VOL);
    let peak = 0;
    for (let i = 0; i < loop.L.length; i++) peak = Math.max(peak, Math.abs(loop.L[i]), Math.abs(loop.R[i]));
    peakAll = Math.max(peakAll, peak);
    fs.writeFileSync(file, encodeWav(loop.L, loop.R, SR_BGM));
    console.log(`[score] ${m}-${v}  rms ${bedRms(loop).toFixed(4)}  peak ${peak.toFixed(3)}`);
  }
}
console.log(`[score] beds → ${path.relative(REPO, OUT)}  (${((Date.now() - t0) / 1000).toFixed(1)}s, peak ${peakAll.toFixed(3)})`);
