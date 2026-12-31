/** Shared harness setup: house fonts + the canvas shim the grain needs. */
import path from 'node:path';
import { createCanvas, registerFont } from 'canvas';

export function registerHouseFonts(REPO) {
  for (const [f, family, weight] of [
    ['Manrope-400.ttf', 'Manrope', 400], ['Manrope-500.ttf', 'Manrope', 500], ['Manrope-600.ttf', 'Manrope', 600], ['Manrope-700.ttf', 'Manrope', 700],
    ['Newsreader-300.ttf', 'Newsreader', 300], ['Newsreader-400.ttf', 'Newsreader', 400], ['Newsreader-500.ttf', 'Newsreader', 500], ['Newsreader-600.ttf', 'Newsreader', 600],
    ['Newsreader-Italic-400.ttf', 'Newsreader', 400], ['Newsreader-Italic-500.ttf', 'Newsreader', 500],
    ['DMMono-Regular.ttf', 'DM Mono', 400], ['DMMono-Medium.ttf', 'DM Mono', 500],
  ]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
  globalThis.document = { createElement: () => createCanvas(256, 256) };
}

/** Build a timeline on the estimated word clock (no network). */
export function estimatedTimeline(BUILD) {
  const { SCRIPT } = require2(path.join(BUILD, 'script-data.js'));
  const { splitSentences } = require2(path.join(BUILD, 'easing.js'));
  const { buildTimeline } = require2(path.join(BUILD, 'timeline.js'));
  const { estManifest } = require2(path.join(path.dirname(new URL(import.meta.url).pathname), 'manifest-common.cjs'));
  return buildTimeline(estManifest(SCRIPT, splitSentences), 30);
}
import { createRequire } from 'node:module';
const require2 = createRequire(import.meta.url);
