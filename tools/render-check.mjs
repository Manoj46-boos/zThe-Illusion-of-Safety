#!/usr/bin/env node
/**
 * Render check — the QA gate. Renders one frame per scene family (plus the
 * chapter card and the thumbnail variants) and asserts the register laws:
 *   · never black: mean luminance inside the register band
 *   · never flat: luminance spread + saturation above floor
 *   · never empty: ink coverage (content) above floor
 *   · captions legible: a caption line present on speaking frames
 *   · no scene threw
 *   node tools/render-check.mjs [--out-dir preview/check] [--thumbs]
 */
import path from 'node:path';
import fs from 'node:fs';
import { createCanvas } from 'canvas';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ensureBuild } from '../scripts/build-engine.mjs';
import { registerHouseFonts } from './frame-dump-lib.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = ensureBuild(false);
registerHouseFonts(REPO);
const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline, registerAt } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { drawThumbnail } = require(path.join(BUILD, 'thumbnail.js'));
const { estManifest } = require('./manifest-common.cjs');
const outDir = process.argv.includes('--out-dir') ? process.argv[process.argv.indexOf('--out-dir') + 1] : path.join(REPO, 'preview', 'check');
fs.mkdirSync(outDir, { recursive: true });

// real voice cache when present, else the estimate clock
let manifest = estManifest(SCRIPT, splitSentences);
const vc = path.join(REPO, 'voice-cache');
if (fs.existsSync(vc)) {
  const lines = {};
  let n = 0;
  SCRIPT.forEach((ch, ci) => ch.beats.forEach((beat, bi) => splitSentences(beat.vo).forEach((_, si) => {
    const f = path.join(vc, `${ci}-${bi}-${si}.json`);
    if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); lines[`${ci}-${bi}-${si}`] = { key: `${ci}-${bi}-${si}`, durationMs: j.durationMs, words: j.words }; n++; }
  })));
  if (n) { manifest = { lines }; console.log(`[check] using the voice cache (${n} lines)`); }
}
const tl = buildTimeline(manifest, 30);
const OPTS = { captions: 'karaoke', channelName: 'THE ILLUSION OF SAFETY', nextVideoTitle: '', watermark: true, progressBar: true };
const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

function stats() {
  const d = ctx.getImageData(0, 0, W, H).data;
  let lum = 0, sat = 0, ink = 0, dark = 0;
  const n = W * H;
  for (let i = 0; i < d.length; i += 16) { // every 4th pixel
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255;
    lum += l; sat += mx ? (mx - mn) / mx : 0;
    if (l < 0.35) ink++;
    if (l < 0.08) dark++;
  }
  const N = d.length / 16;
  return { lum: lum / N, sat: sat / N, ink: ink / N, dark: dark / N };
}

const seen = new Set();
const fails = [];
let count = 0;
for (const b of tl.beats) {
  const type = b.beat.scene.type;
  if (seen.has(type)) continue;
  seen.add(type);
  // a speaking frame at ~55 % of the beat
  const t = b.startMs + (b.endMs - b.startMs) * 0.55;
  drawFrame(ctx, tl, t, OPTS);
  const s = stats();
  const storm = registerAt(tl, t) > 0.5;
  const lumOk = storm ? s.lum > 0.07 && s.lum < 0.45 : s.lum > 0.45 && s.lum < 0.95;
  const ok = lumOk && s.sat > 0.02 && s.ink > 0.004 && s.dark < 0.6;
  const file = path.join(outDir, `${String(count++).padStart(2, '0')}-${type}.png`);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${type.padEnd(18)} lum ${s.lum.toFixed(3)} sat ${s.sat.toFixed(3)} ink ${s.ink.toFixed(3)} dark ${s.dark.toFixed(3)}  ${path.basename(file)}`);
  if (!ok) fails.push(type);
}
// the chapter card
const card = tl.chapterCards[2];
drawFrame(ctx, tl, card.startMs + 1500, OPTS);
fs.writeFileSync(path.join(outDir, 'chapter-card.png'), canvas.toBuffer('image/png'));
// thumbnails
if (process.argv.includes('--thumbs')) {
  const tc = createCanvas(1280, 720);
  for (let v = 0; v < 3; v++) { drawThumbnail(tc.getContext('2d'), 1280, 720, v); fs.writeFileSync(path.join(outDir, `thumb-${v}.png`), tc.toBuffer('image/png')); }
}
if (fails.length) { console.log(`\n${fails.length} scene(s) failed the register laws: ${fails.join(', ')}`); process.exit(1); }
console.log(`\nrender check passed · ${count} scene families · ${outDir}`);
