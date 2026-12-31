#!/usr/bin/env node
/**
 * Development sheet — renders the presenter in every pose on both registers,
 * so the character can be judged before any scene is built on top of it.
 *   node scripts/dev-sheet.mjs [--out /tmp/sheet.png]
 */
import path from 'node:path';
import fs from 'node:fs';
import { createCanvas, registerFont } from 'canvas';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { ensureBuild } from './build-engine.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BUILD = ensureBuild(process.argv.includes('--force'));
for (const [f, family, weight] of [
  ['Manrope-400.ttf', 'Manrope', 400], ['Manrope-500.ttf', 'Manrope', 500], ['Manrope-600.ttf', 'Manrope', 600], ['Manrope-700.ttf', 'Manrope', 700],
  ['Newsreader-300.ttf', 'Newsreader', 300], ['Newsreader-400.ttf', 'Newsreader', 400], ['Newsreader-500.ttf', 'Newsreader', 500], ['Newsreader-600.ttf', 'Newsreader', 600],
  ['Newsreader-Italic-400.ttf', 'Newsreader', 400], ['Newsreader-Italic-500.ttf', 'Newsreader', 500],
  ['DMMono-Regular.ttf', 'DM Mono', 400], ['DMMono-Medium.ttf', 'DM Mono', 500],
]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
globalThis.document = { createElement: () => createCanvas(256, 256) };

const { setRegister, pal, W, H } = require(path.join(BUILD, 'theme.js'));
const { drawPresenter, POSES } = require(path.join(BUILD, 'presenter.js'));
const { pressureWash, isobarField } = require(path.join(BUILD, 'effects.js'));

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : '/tmp/sheet.png';
const poses = Object.keys(POSES);
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
for (const [row, k] of [[0, 0], [1, 1]]) {
  setRegister(k);
  const p = pal();
  ctx.fillStyle = p.paper; ctx.fillRect(0, row * H / 2, W, H / 2);
  ctx.save(); ctx.beginPath(); ctx.rect(0, row * H / 2, W, H / 2); ctx.clip();
  ctx.translate(0, row * H / 2 - row * 0); ctx.scale(1, 0.5);
  pressureWash(ctx, 0, p.storm); isobarField(ctx, 0);
  ctx.restore();
  const n = poses.length;
  poses.forEach((name, i) => {
    const x = 110 + (i + 0.5) * ((W - 220) / n);
    ctx.save(); ctx.beginPath(); ctx.rect(0, row * H / 2, W, H / 2); ctx.clip();
    drawPresenter(ctx, x, row * H / 2 + 470, 1.25, 1200, { pose: name, talk: i % 3 === 0 ? 0.7 : 0, wordTimes: [], accent: i % 4 === 1 ? p.ember : p.storm });
    ctx.font = '600 16px "Manrope"'; ctx.fillStyle = p.ink3; ctx.textAlign = 'center';
    ctx.fillText(name.toUpperCase(), x, row * H / 2 + 510);
    ctx.restore();
  });
  // one walking figure
  ctx.save(); ctx.beginPath(); ctx.rect(0, row * H / 2, W, H / 2); ctx.clip();
  drawPresenter(ctx, W - 90, row * H / 2 + 470, 1.25, 1200, { walk: 0.25, accent: p.storm });
  ctx.restore();
}
fs.writeFileSync(out, canvas.toBuffer('image/png'));
console.log('saved', out);
