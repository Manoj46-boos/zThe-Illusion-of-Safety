/**
 * The Director — draws any frame of the film at time t.
 *
 * Per frame: resolve the beat + run, blend the register (day ↔ storm),
 * open the camera (slow push, drift, a breath on every sentence onset,
 * a settle on every hard cut), paint the atmospheric planes, run the
 * scene drawer, then lay the reading layer (masthead, source, captions,
 * progress rail) and the film finish (grain, vignette).
 */

import { SCRIPT } from './script-data';
import { Timeline, beatAt, registerAt } from './timeline';
import { CaptionLine } from './textfx';
import { SceneCtx, SceneDrawer } from './scene-context';
import { pal, alpha, W, H, setRegister, toneColor } from './theme';
import { pressureWash, isobarField, rain, grain, vignette, lightSweep } from './effects';
import { drawCaptions, drawMasthead, drawSource, drawProgress, drawChapterCard } from './textfx';
import { clamp01, easeOutCubic, easeInOutSine, hash01 } from './easing';
import * as OPEN from './scenes-open';
import * as MARKET from './scenes-market';
import * as CASES from './scenes-cases';
import * as CLOSE from './scenes-close';

export const SCENES: Record<string, SceneDrawer> = {
  host: OPEN.hostScene,
  bigText: OPEN.bigTextScene,
  eventTable: OPEN.eventTableScene,
  filing: OPEN.filingScene,
  machineFlow: OPEN.machineFlowScene,
  twoPockets: OPEN.twoPocketsScene,
  filingQuote: OPEN.filingQuoteScene,
  clauses: OPEN.clausesScene,
  triggerTable: OPEN.triggerTableScene,
  gate: OPEN.gateScene,
  issuanceBars: MARKET.issuanceBarsScene,
  returnBars: MARKET.returnBarsScene,
  divergeChart: MARKET.divergeChartScene,
  seasonMap: MARKET.seasonMapScene,
  aalChart: MARKET.aalChartScene,
  trancheStack: MARKET.trancheStackScene,
  reclassify: MARKET.reclassifyScene,
  modelVendors: MARKET.modelVendorsScene,
  retraction: MARKET.retractionScene,
  cyberLock: MARKET.cyberLockScene,
  ianTrack: CASES.ianTrackScene,
  verdicts: CASES.verdictsScene,
  verdictGrid: CASES.verdictGridScene,
  correlation: CASES.correlationScene,
  cycle: CASES.cycleScene,
  fundConcentration: CASES.fundConcentrationScene,
  feeTable: CASES.feeTableScene,
  feeEat: CASES.feeEatScene,
  benignYear: CASES.benignYearScene,
  etfCards: CASES.etfCardsScene,
  steelman: CLOSE.steelmanScene,
  breakEvenCard: CLOSE.breakEvenCardScene,
  endScreen: CLOSE.endScreenScene,
};

export interface RenderOptions {
  captions: 'karaoke' | 'simple' | 'off';
  channelName: string;
  nextVideoTitle: string;
  watermark: boolean;
  progressBar: boolean;
}

interface Run { startMs: number; endMs: number; firstBeatIdx: number; key: string }

let cachedTl: Timeline | null = null;
let cachedRuns: Run[] = [];
function runsFor(tl: Timeline): Run[] {
  if (cachedTl === tl) return cachedRuns;
  const runs: Run[] = [];
  let i = 0;
  const beats = tl.beats;
  while (i < beats.length) {
    const key = beats[i].beat.scene.sceneKey;
    let end = i;
    while (end + 1 < beats.length && beats[end + 1].beat.scene.sceneKey === key) end++;
    runs.push({ startMs: beats[i].startMs, endMs: beats[end].endMs, firstBeatIdx: i, key });
    i = end + 1;
  }
  cachedRuns = runs;
  cachedTl = tl;
  return runs;
}

function chapterAccentColor(spec: { accent: string }): string {
  return toneColor(spec.accent);
}

/** Draw one complete frame at absolute time tMs (design space 1920×1080). */
export function drawFrame(ctx: CanvasRenderingContext2D, tl: Timeline, tMs: number, opts: RenderOptions): void {
  const t = Math.max(0, Math.min(tMs, tl.durationMs - 1));
  const sx = ctx.canvas.width / W, sy = ctx.canvas.height / H;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.scale(sx, sy);

  const k = registerAt(tl, t);
  setRegister(k);
  const p = pal();
  const chapterSpec = tl.chapters.find((c) => t >= c.startMs && t < c.endMs) ?? tl.chapters[tl.chapters.length - 1];
  const accent = chapterAccentColor(chapterSpec.spec);
  const chapterIdx = chapterSpec.index;

  // ── base paper
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, W, H);

  const card = tl.chapterCards.find((c) => t >= c.startMs && t < c.endMs);
  const beat = beatAt(tl, t);
  const runs = runsFor(tl);
  const run = runs.find((r) => t >= r.startMs && t < r.endMs) ?? null;

  // ── camera
  const driftX = Math.sin(t / 9200) * 12 + Math.sin(t / 4100) * 3;
  const driftY = Math.cos(t / 11700) * 8;
  ctx.save();
  {
    const runP = run ? clamp01((t - run.startMs) / Math.max(1, run.endMs - run.startMs)) : 0;
    const push = 1 + 0.028 * easeInOutSine(runP);
    // breath on sentence onsets
    let breath = 0;
    for (const l of tl.captionLines) {
      const a = t - l.start;
      if (a >= 0 && a < 320) breath = Math.max(breath, Math.sin((a / 320) * Math.PI));
      if (l.start > t + 10) break;
    }
    // hard-cut settle
    let whip = 0, whipDir = 1;
    if (run && t - run.startMs < 300) {
      whip = 1 - easeOutCubic(clamp01((t - run.startMs) / 300));
      whipDir = runs.indexOf(run) % 2 === 0 ? 1 : -1;
    }
    const s = push * (1 + 0.004 * breath);
    ctx.translate(W / 2 + driftX + whipDir * 36 * whip, H / 2 + driftY - 3 * breath);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -H / 2);
  }
  // atmospheric planes (parallax: slightly under-corrected so they drift against content)
  ctx.save();
  ctx.translate(-driftX * 0.5, -driftY * 0.5);
  pressureWash(ctx, t, accent, card ? 1.4 : 1);
  isobarField(ctx, t, card ? 1.6 : 1);
  rain(ctx, t, k);
  ctx.restore();

  if (card) {
    // chapter hand-over — the new register arrives on the card
    const gt = t - card.startMs;
    const spec = card.chapter;
    drawChapterCard(ctx, { index: card.index, numeral: spec.numeral, title: spec.title, kicker: spec.kicker, subtitle: spec.subtitle }, gt, card.endMs - card.startMs, chapterAccentColor(spec));
  } else if (beat && run) {
    const firstBeat = tl.beats[run.firstBeatIdx];
    const s = { ...firstBeat.beat.scene, ...beat.beat.scene };
    const wordTimes: number[] = [], wordTexts: string[] = [];
    let speaking = false;
    for (const sen of beat.sentences) {
      const sLocal = sen.startMs - beat.startMs;
      if (t - beat.startMs >= sLocal - 60 && t - beat.startMs <= sLocal + sen.audioDurMs + 200) speaking = true;
      for (const w of sen.words) {
        const wt = sLocal + w.t;
        if (wt >= t - beat.startMs - 2000 && wt <= t - beat.startMs + 400) { wordTimes.push(wt); wordTexts.push(w.w); }
      }
    }
    const g: SceneCtx = {
      ctx, W, H,
      beatT: t - beat.startMs,
      runT: t - run.startMs,
      runDur: run.endMs - run.startMs,
      p: clamp01((t - run.startMs) / Math.max(1, run.endMs - run.startMs)),
      beatP: clamp01((t - beat.startMs) / Math.max(1, beat.endMs - beat.startMs)),
      s, beat: beat.beat, beatInRun: tl.beats.indexOf(beat) - run.firstBeatIdx,
      speaking, wordTimes, wordTexts,
      channelName: opts.channelName, chapterIdx, chapterAccent: accent, tAbs: t,
    };
    const drawer = SCENES[beat.beat.scene.type] ?? OPEN.hostScene;
    try { drawer(g); } catch (e) { if (process.env.NODE_ENV !== 'production') console.warn('[scene]', beat.beat.scene.type, e); }
    // cut veil
    const age = t - run.startMs;
    if (age < 220) {
      ctx.fillStyle = alpha(p.paper, 0.5 * (1 - easeOutCubic(age / 220)));
      ctx.fillRect(-80, -80, W + 160, H + 160);
    }
  }
  ctx.restore();

  // ── fixed reading layer
  if (!card && beat) {
    drawMasthead(ctx, opts.channelName, chapterSpec.title.toUpperCase());
    const src = beat.beat.scene.source ?? (run ? tl.beats[run.firstBeatIdx].beat.scene.source : undefined);
    drawSource(ctx, src as string | undefined, t, beat.startMs);
  } else if (card) {
    drawMasthead(ctx, opts.channelName, chapterSpec.title.toUpperCase(), 0.5);
  }
  // captions over a soft scrim
  if (opts.captions !== 'off' && !card) {
    const near = tl.captionLines.some((l) => t >= l.start - 120 && t <= l.end + 260);
    if (near) {
      const g2 = ctx.createLinearGradient(0, 840, 0, H);
      g2.addColorStop(0, alpha(p.paper, 0));
      g2.addColorStop(1, alpha(p.paper, 0.85));
      ctx.fillStyle = g2;
      ctx.fillRect(0, 840, W, H - 840);
      drawCaptions(ctx, tl.captionLines, t, accent, opts.captions);
    }
  }
  if (opts.progressBar) drawProgress(ctx, t, tl.durationMs, tl.chapters.map((c) => ({ startMs: c.startMs })), accent);
  // finish
  grain(ctx, t, 1);
  vignette(ctx, k);
  ctx.restore();
}

/** The idle studio preview (a quiet card with the title). */
export function drawIdleFrame(ctx: CanvasRenderingContext2D, tMs: number, channelName: string): void {
  const sx = ctx.canvas.width / W, sy = ctx.canvas.height / H;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.scale(sx, sy);
  setRegister(0.5 + 0.5 * Math.sin(tMs / 6000));
  const p = pal();
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, W, H);
  pressureWash(ctx, tMs, p.storm);
  isobarField(ctx, tMs);
  drawMasthead(ctx, channelName, 'THE ILLUSION OF SAFETY', 0.6);
  ctx.restore();
}
