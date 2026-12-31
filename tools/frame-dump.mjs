#!/usr/bin/env node
/**
 * Frame dump — render evidence frames from the engine (node-canvas).
 *   node tools/frame-dump.mjs --scene host --nth 0 --frac 0.6 --out f.png
 *   node tools/frame-dump.mjs --at 12000 --out f.png
 *   node tools/frame-dump.mjs --sheet 0 --to 30000 --step 1500 --out-dir /tmp/sheet
 *   node tools/frame-dump.mjs --list
 */
import path from 'node:path';
import fs from 'node:fs';
import { createCanvas, registerFont } from 'canvas';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ensureBuild } from '../scripts/build-engine.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = ensureBuild(process.argv.includes('--force'));

import { registerHouseFonts as rhf, estimatedTimeline } from './frame-dump-lib.mjs';
rhf(REPO);

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);

const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { estManifest } = require('./manifest-common.cjs');
const tl = buildTimeline(estManifest(SCRIPT, splitSentences), 30);
const OPTS = { captions: 'karaoke', channelName: 'THE ILLUSION OF SAFETY', nextVideoTitle: '', watermark: true, progressBar: true };

const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';
function save(p) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, canvas.toBuffer('image/png')); console.log('saved', p); }

if (flag('list')) {
  tl.beats.forEach((b, i) => console.log(String(i).padStart(3), (b.startMs / 1000).toFixed(1).padStart(7) + 's', b.beat.scene.type.padEnd(18), b.beat.scene.sceneKey.padEnd(14), b.beat.vo.slice(0, 70)));
  console.log(`(timeline ≈ ${(tl.durationMs / 60000).toFixed(1)} min, ${tl.beats.length} beats, ${tl.chapterCards.length} cards)`);
} else if (flag('sheet')) {
  const from = Number(arg('sheet', 0)), to = Number(arg('to', from + 30000)), step = Number(arg('step', 1500));
  const dir = arg('out-dir', '/tmp/sheet');
  for (let t = from; t < to; t += step) { drawFrame(ctx, tl, t, OPTS); save(path.join(dir, `f-${String(Math.round(t)).padStart(7, '0')}.png`)); }
} else {
  let t;
  if (flag('at')) t = Number(arg('at'));
  else {
    const hits = tl.beats.filter((b) => b.beat.scene.type === arg('scene', 'host'));
    const b = hits[Math.min(Number(arg('nth', 0)), hits.length - 1)];
    if (!b) { console.error('no such beat'); process.exit(1); }
    t = b.startMs + (b.endMs - b.startMs) * Number(arg('frac', 0.55));
  }
  drawFrame(ctx, tl, t, OPTS);
  save(arg('out', 'frame.png'));
  console.log(`t=${(t / 1000).toFixed(2)}s`);
}
