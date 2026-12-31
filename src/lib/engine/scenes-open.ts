/**
 * Scenes — cold open + Act One (the machine).
 * Every drawer is a pure function of the SceneCtx clock; nothing here
 * touches time except through g.beatT / g.runT / g.tAbs.
 */

import { SceneCtx, wordOnsetMs } from './scene-context';
import {
  pal, alpha, W, H, MARGIN, STAGE_TOP, surface, roundRect, rule, label, text, measure, setFont, wrap,
  FONT_MONO, FONT_UI, FONT_DISPLAY, toneColor, toneSoft, mix,
} from './theme';
import { clamp01, easeOutCubic, easeOutQuart, easeInOutSine, hash01 } from './easing';
import { drawPresenter, PoseName } from './presenter';
import { headline as headlineBlock } from './textfx';
import { numeral, tag, statCard, table, flowRow, document } from './charts';
import { ringBurst, arrow, clipReveal, stamp as stampFx, groundShadow } from './effects';

const E = (t: number, start: number, dur = 700) => easeOutCubic(clamp01((t - start) / dur));
function wordOnset(g: SceneCtx, re: RegExp, fallback: number): number {
  const i = g.wordTexts.findIndex((w) => re.test(w.replace(/[^a-zA-Z]/g, '')));
  return i >= 0 ? g.wordTimes[i] : fallback;
}
void wordOnsetMs;

// ── shared helpers ──────────────────────────────────────────────────────────
export function sceneTitle(ctx: CanvasRenderingContext2D, title: string, kicker: string | undefined, gt: number, start = 60, accent?: string): void {
  const p = pal();
  const e = E(gt, start, 600);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 18);
  let y = STAGE_TOP + 10;
  if (kicker) {
    label(ctx, kicker, MARGIN, y - 48, { size: 18, color: accent ?? p.storm, track: 0.24 });
  }
  text(ctx, title, MARGIN, y + 22, { size: 48, weight: 500, family: FONT_DISPLAY, color: p.ink });
  ctx.restore();
}

/** The presenter standing at a side, in a pose, looking toward the content. */
export function sidePresenter(ctx: CanvasRenderingContext2D, g: SceneCtx, side: 'left' | 'right', pose: PoseName, opts: { scale?: number; groundY?: number; x?: number; entrance?: boolean; accent?: string; look?: number; poseTo?: PoseName } = {}): void {
  const p = pal();
  const scale = opts.scale ?? 1.85;
  const groundY = opts.groundY ?? 826;
  const x = opts.x ?? (side === 'left' ? 300 : W - 300);
  let dx = 0;
  let walk: number | undefined;
  let walkAmount = 0;
  let a = 1;
  if (opts.entrance) {
    const e = easeOutQuart(clamp01(g.runT / 1100));
    dx = (side === 'left' ? -1 : 1) * (1 - e) * 520;
    walk = (g.runT / 760 / 2) % 1;
    walkAmount = 1 - clamp01((g.runT - 900) / 300);
    a = Math.min(1, g.runT / 200);
  }
  // stage line under the figure
  const lr = 260 * E(g.runT, 120, 700);
  if (lr > 2) {
    ctx.strokeStyle = alpha(p.ink, 0.18);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - lr / 2, groundY + 2);
    ctx.lineTo(x + lr / 2, groundY + 2);
    ctx.stroke();
  }
  // contact datum: the presenter's presenting hand gets a soft accent glow on word strikes
  const nod = g.wordTimes.some((wt) => g.beatT - wt >= 0 && g.beatT - wt < 220) ? Math.sin(Math.PI * Math.min(1, (g.beatT - Math.max(...g.wordTimes.filter((w) => w <= g.beatT), 0)) / 220)) * 0.35 : 0;
  ctx.save();
  ctx.globalAlpha *= a;
  drawPresenter(ctx, x + dx, groundY, scale, g.tAbs, {
    pose, poseBlend: opts.poseTo ? { from: pose, to: opts.poseTo, t: clamp01((g.beatP - 0.45) / 0.25) } : undefined,
    flip: side === 'right', look: opts.look ?? 0.5, nod, wordTimes: g.wordTimes, wordTexts: g.wordTexts, beatT: g.beatT,
    walk, walkAmount, accent: opts.accent ?? g.chapterAccent,
  });
  ctx.restore();
}

// ── host ────────────────────────────────────────────────────────────────────
export function hostScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const side = (s.side as 'left' | 'right') ?? 'left';
  const pose = s.pose as PoseName;
  const poseTo = s.poseTo as PoseName | undefined;
  const entrance = s.entrance !== false;
  const scale = 2.15;
  const groundY = 836;
  const px = side === 'left' ? 360 : W - 360;
  // headline column
  const hx = side === 'left' ? 760 : MARGIN;
  const hMax = side === 'left' ? W - MARGIN - 760 : W - MARGIN - 760;
  void hMax;
  const lines = (s.headline as string[]) ?? [];
  // presenter
  sidePresenter(ctx, g, side, pose, { scale, groundY, x: px, entrance, accent: g.chapterAccent, poseTo });
  // pose change mid-beat (poseTo)
  if (poseTo) {
    // drawn by the second pass below — the sidePresenter draws the base pose;
    // a blended pose replaces it when poseTo is active
  }
  // headline
  const colW = W - MARGIN - hx;
  let size = lines.some((l) => l.length > 34) ? 70 : 82;
  // shrink-to-fit the column, then wrap anything that still overflows
  while (size > 52 && lines.some((l) => measure(ctx, l, { size, family: FONT_DISPLAY }) > colW)) size -= 2;
  const wrapped = lines.flatMap((l) => {
    const ls = wrap(ctx, l, colW, { size, family: FONT_DISPLAY });
    return ls.length > 1 ? [ls.join(' ')] : [l];
  });
  const finalLines = wrapped.flatMap((l) => (measure(ctx, l, { size, family: FONT_DISPLAY }) > colW ? wrap(ctx, l, colW, { size, family: FONT_DISPLAY }) : [l]));
  const y0 = 330 - (finalLines.length - lines.length) * 24;
  headlineBlock(ctx, hx, y0, { kicker: s.kicker as string, lines: finalLines, sub: s.sub as string | undefined, accent: g.chapterAccent }, g.beatT, size);
  // a quiet datum rule under the headline
  const rr = 160 * E(g.beatT, 900, 700);
  if (rr > 2 && !s.sub) {
    ctx.strokeStyle = alpha(g.chapterAccent, 0.8);
    ctx.lineWidth = 3;
    const by = y0 + 62 + finalLines.length * size * 1.12 + 6;
    ctx.beginPath(); ctx.moveTo(hx, by); ctx.lineTo(hx + rr, by); ctx.stroke();
  }
  void p; void poseTo;
}

// ── bigText (statement) ─────────────────────────────────────────────────────
export function bigTextScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const lines = (s.lines as string[]) ?? [];
  const italic = s.italic === true;
  const size = lines.some((l) => l.length > 44) ? 92 : 108;
  const maxW = 1500;
  // measure block height to centre it in the stage
  const wrapped = lines.flatMap((l) => wrap(ctx, l, maxW, { size, weight: 500, family: FONT_DISPLAY, italic }));
  const lh = size * 1.16;
  const total = wrapped.length * lh;
  const y0 = STAGE_TOP + (700 - total) / 2 + size * 0.85;
  // the accent rule that opens the statement
  const rw = 180 * E(g.runT, 0, 600);
  if (rw > 1) {
    ctx.strokeStyle = g.chapterAccent;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(MARGIN, y0 - size * 1.3); ctx.lineTo(MARGIN + rw, y0 - size * 1.3); ctx.stroke();
  }
  let y = y0;
  wrapped.forEach((ln, i) => {
    const e = E(g.runT, 120 + i * 170, 820);
    if (e <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, e * 1.3);
    ctx.translate((1 - e) * 40, 0);
    text(ctx, ln, MARGIN, y, { size, weight: 500, family: FONT_DISPLAY, italic, color: p.ink });
    ctx.restore();
    y += lh;
  });
  // impact ring on arrival
  ringBurst(ctx, MARGIN + 90, y0 - size * 0.35, g.runT - 120, g.chapterAccent, 420, 1);
}

// ── eventTable (cold open) ──────────────────────────────────────────────────
export function eventTableScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const slide = s.slide === true;
  // key the three events to the spoken words (fallbacks keep the beat readable on the estimate clock)
  const wMove = wordOnset(g, /^move$/i, 3200);
  const wJump = wordOnset(g, /^jumps$/i, 9800);
  const wCross = wordOnset(g, /^crosses$/i, 15800);
  sceneTitle(ctx, 'Catastrophe event report · 2011 risk period', 'PROPERTY CLAIM SERVICES · EVENT CLASSIFICATION', g.runT, 40, p.storm);
  // ── the table (left)
  const x = MARGIN, y = 262, w = 1120;
  const colX = [0, 210, 560, 790];
  const heads = ['EVENT', 'LOCATION', 'NON-METRO', 'METRO', 'INDEX WEIGHT'];
  const rowH = 92;
  const rows = [
    { ev: 'EVENT 11-042', loc: 'Joplin, MO', loss: '$1.9bn', moving: true },
    { ev: 'EVENT 11-077', loc: 'Springfield, MA', loss: '$0.6bn', moving: true },
    { ev: 'EVENT 11-104', loc: 'Tuscaloosa, AL', loss: '$2.4bn', moving: false, metro: true },
    { ev: 'EVENT 11-129', loc: 'Raleigh, NC', loss: '$0.9bn', moving: false, metro: true },
  ];
  const slideP = slide ? easeInOutSine(clamp01((g.beatT - wMove) / 1500)) : 0;
  // the two classification columns
  ctx.save();
  ctx.fillStyle = alpha(p.storm, 0.07);
  roundRect(ctx, x + colX[2] - 18, y - 6, 210, 60 + rowH * rows.length + 2, 6);
  ctx.fill();
  ctx.fillStyle = alpha(p.amber, 0.10 + 0.16 * slideP);
  roundRect(ctx, x + colX[3] - 18, y - 6, 170, 60 + rowH * rows.length + 2, 6);
  ctx.fill();
  ctx.restore();
  heads.forEach((h, i) => label(ctx, h, x + colX[i], y + 30, { size: 18, color: i === 3 ? toneColor('amber') : p.ink3, track: 0.18 }));
  rule(ctx, x, y + 48, w, p.hair2, 1.5);
  rows.forEach((r, ri) => {
    const re = E(g.runT, 500 + ri * 170, 600);
    if (re <= 0) return;
    const ry = y + 60 + ri * rowH;
    ctx.save();
    ctx.globalAlpha *= re;
    if (r.moving && slideP > 0 && slideP < 1) {
      ctx.fillStyle = alpha(p.amber, 0.18 * Math.sin(slideP * Math.PI));
      roundRect(ctx, x - 16, ry, w + 32, rowH - 6, 6);
      ctx.fill();
    }
    numeral(ctx, r.ev, x + colX[0], ry + 56, 27, p.ink2);
    text(ctx, r.loc, x + colX[1], ry + 56, { size: 30, weight: 500, color: p.ink });
    // the classification chip travels from NON-METRO to METRO for the two moving rows
    const chipX = r.moving ? x + colX[2] + (colX[3] - colX[2]) * slideP : x + (r.metro ? colX[3] : colX[2]);
    const isMetro = r.moving ? slideP > 0.5 : !!r.metro;
    setFont(ctx, 17, 600, FONT_UI);
    const cw = ctx.measureText(isMetro ? 'METRO' : 'NON-METRO').width + 28;
    ctx.fillStyle = isMetro ? alpha(p.amber, 0.85) : alpha(p.storm, 0.14);
    roundRect(ctx, chipX, ry + 20, cw, 40, 4);
    ctx.fill();
    ctx.fillStyle = isMetro ? alpha(p.paper, 0.95) : toneColor('storm');
    ctx.textBaseline = 'middle';
    ctx.fillText(isMetro ? 'METRO' : 'NON-METRO', chipX + 14, ry + 41);
    ctx.textBaseline = 'alphabetic';
    const wt = r.moving ? 1 + 0.4 * slideP : r.metro ? 1.4 : 1.0;
    numeral(ctx, `${wt.toFixed(2)}×`, x + w, ry + 56, 27, r.moving || r.metro ? toneColor('amber') : p.ink2, 'right', 600);
    rule(ctx, x, ry + rowH - 10, w, p.hair, 1);
    ctx.restore();
  });
  // ── the loss panel (right)
  const px = x + w + 90, py = 262, pw = W - MARGIN - px, ph = 486;
  const pe = E(g.runT, 300, 800);
  if (pe > 0) {
    ctx.save();
    ctx.globalAlpha *= pe;
    surface(ctx, px, py, pw, ph, { r: 20 });
    label(ctx, 'QUALIFYING LOSS', px + 36, py + 60, { size: 17, color: p.ink3, track: 0.2 });
    label(ctx, 'INDUSTRY AGGREGATE · ANNUAL', px + 36, py + 84, { size: 14, color: p.ink3, track: 0.16 });
    const climb = slide ? easeInOutSine(clamp01((g.beatT - wJump) / 2600)) : 0;
    const qualifying = 8.1 + (14.9 - 8.1) * climb;
    const exhausted = qualifying >= 12.5;
    const exAge = slide ? g.beatT - wJump - 2600 * ((12.5 - 8.1) / (14.9 - 8.1)) : -1;
    void wCross;
    numeral(ctx, `$${qualifying.toFixed(2)}bn`, px + 36, py + 176, 84, exhausted ? toneColor('ember') : p.ink, 'left', 500);
    // horizontal gauge across the panel
    const gx0 = px + 36, gx1 = px + pw - 36, gy = py + 232, gh = 18;
    const maxV = 16;
    ctx.fillStyle = alpha(p.ink, 0.08);
    roundRect(ctx, gx0, gy, gx1 - gx0, gh, 6);
    ctx.fill();
    const fillW = (qualifying / maxV) * (gx1 - gx0);
    const gg = ctx.createLinearGradient(gx0, 0, gx0 + fillW, 0);
    gg.addColorStop(0, toneColor('storm'));
    gg.addColorStop(1, exhausted ? toneColor('ember') : toneColor('amber'));
    ctx.fillStyle = gg;
    roundRect(ctx, gx0, gy, Math.max(8, fillW), gh, 6);
    ctx.fill();
    // attachment + exhaustion marks
    const exX = gx0 + (12.5 / maxV) * (gx1 - gx0);
    const atX = gx0 + (5.0 / maxV) * (gx1 - gx0);
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(p.ink3, 0.8);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(atX, gy - 10); ctx.lineTo(atX, gy + gh + 10); ctx.stroke();
    ctx.strokeStyle = alpha(toneColor('ember'), 0.95);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(exX, gy - 14); ctx.lineTo(exX, gy + gh + 14); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, 'ATTACHMENT', atX, gy + gh + 36, { size: 13, color: p.ink3, track: 0.16, align: 'center' });
    label(ctx, 'EXHAUSTION', exX, gy + gh + 36, { size: 13, color: toneColor('ember'), track: 0.16, align: 'center' });
    numeral(ctx, '$12.50bn', exX, gy + gh + 58, 18, toneColor('ember'), 'center');
    // the two events that did it
    const ls = wrap(ctx, 'Two qualifying events were reclassified mid-period. Metro events carry more weight in the index.', pw - 72, { size: 22, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, px + 36, py + 370 + i * 30, { size: 22, weight: 500, color: p.ink2 }));
    ctx.restore();
    if (exhausted && exAge >= 0) {
      ringBurst(ctx, px + 200, py + 150, exAge, toneColor('ember'), 320, 2);
      stampFx(ctx, 'EXHAUSTED', px + pw - 118, py + 56, exAge, toneColor('ember'), 24);
    }
  }
  // the line under the table
  if (slide && g.beatT > wJump + 2800) {
    const a = clamp01((g.beatT - wJump - 2800) / 700);
    ctx.save(); ctx.globalAlpha *= a;
    text(ctx, 'The storms never changed. The report did.', MARGIN, 790, { size: 36, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
    ctx.restore();
  }
}

// ── filing (court caption) ──────────────────────────────────────────────────
export function filingScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const compact = s.compact === true;
  const x = MARGIN, y = STAGE_TOP + 20, w = 1040;
  const defendants = ['American Family Mutual Insurance — sponsor', 'AIR Worldwide — risk modeller', 'ISO — reporting firm'];
  // the page
  const e = E(g.runT, 0, 800);
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 30);
  surface(ctx, x, y, w, 620, { r: 6 });
  label(ctx, 'UNITED STATES DISTRICT COURT', x + 56, y + 60, { size: 16, color: p.ink3, track: 0.22 });
  label(ctx, 'SOUTHERN DISTRICT OF NEW YORK', x + 56, y + 86, { size: 16, color: p.ink3, track: 0.22 });
  rule(ctx, x + 56, y + 108, w - 112, p.hair2, 1.5);
  text(ctx, 'In re Mariah Re Ltd. (in liquidation)', x + 56, y + 160, { size: 36, weight: 500, family: FONT_DISPLAY, color: p.ink });
  text(ctx, 'Plaintiff, v.', x + 56, y + 200, { size: 24, family: FONT_DISPLAY, color: p.ink2 });
  text(ctx, 'Case No. 13-cv-05637', x + w - 56, y + 160, { size: 18, color: p.ink3, family: FONT_MONO, align: 'right' });
  defendants.forEach((d, i) => {
    const de = E(g.runT, 600 + i * 420, 600);
    if (de <= 0) return;
    ctx.save(); ctx.globalAlpha *= de; ctx.translate((1 - de) * 24, 0);
    text(ctx, d, x + 56, y + 262 + i * 50, { size: 28, weight: 500, color: p.ink });
    rule(ctx, x + 56, y + 276 + i * 50, w - 112, p.hair, 1);
    ctx.restore();
  });
  // the claim
  const ce = E(g.runT, 600 + defendants.length * 420, 700);
  if (ce > 0) {
    ctx.save(); ctx.globalAlpha *= ce;
    label(ctx, 'RELIEF SOUGHT', x + 56, y + 458, { size: 16, color: p.ink3, track: 0.2 });
    numeral(ctx, '$100,000,000', x + 56, y + 534, 64, toneColor('ember'), 'left', 500);
    text(ctx, 'filed 3 July 2013', x + w - 56, y + 534, { size: 20, color: p.ink3, family: FONT_MONO, align: 'right' });
    ctx.restore();
    ringBurst(ctx, x + 220, y + 516, g.runT - 600 - defendants.length * 420, toneColor('ember'), 260, 1);
  }
  ctx.restore();
  // side text
  if (!compact) {
    const sx = x + w + 80;
    const se = E(g.runT, 1200, 800);
    ctx.save(); ctx.globalAlpha *= se;
    const ls = wrap(ctx, 'Allegations: event reporting revised to raise aggregate losses; reports backdated; typical reporting processes not followed. An appeal followed in November 2014. No outcome is asserted.', W - MARGIN - sx, { size: 28, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, sx, 330 + i * 42, { size: 28, weight: 500, color: p.ink2 }));
    ctx.restore();
  } else {
    // cold open: the question sits to the right
    const sx = x + w + 80;
    const se = E(g.runT, 1800, 800);
    ctx.save(); ctx.globalAlpha *= se;
    text(ctx, 'The risk was never', sx, 330, { size: 44, weight: 500, family: FONT_DISPLAY, color: p.ink2 });
    text(ctx, 'only the weather.', sx, 384, { size: 44, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
    ctx.restore();
  }
}

// ── machineFlow ─────────────────────────────────────────────────────────────
export function machineFlowScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'The machine', 'SPONSOR → SPV → COLLATERAL TRUST → INVESTOR', g.runT, 40);
  const x = MARGIN + 40, y = 300, w = W - MARGIN * 2 - 80;
  flowRow(ctx, x, y, w, 190, [
    { title: 'Sponsor', sub: 'INSURER · REINSURER · FEMA', tone: 'ember' },
    { title: 'SPV', sub: 'CAYMAN ISLANDS · ORPHAN', tone: 'storm' },
    { title: 'Collateral trust', sub: 'T-BILLS · MONEY MARKET', tone: 'glass' },
    { title: 'Investor', sub: 'YOU · NOTES', tone: 'amber' },
  ], g.runT, 200, { arrows: ['right', 'right', 'both'], arrowLabels: ['premium', 'notes', 'coupon / principal'], gap: 120 });
  // step 2: the money path — your money never reaches the insurer
  if (step >= 2) {
    const e = E(g.beatT, 300, 900);
    ctx.save(); ctx.globalAlpha *= e;
    // a dashed path from investor to the trust, skipping the sponsor
    const iy = y + 190 + 70;
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = alpha(toneColor('glass'), 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w - 180, y + 190);
    ctx.bezierCurveTo(x + w - 180, iy + 40, x + w * 0.56, iy + 40, x + w * 0.56, y + 190);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'Your money goes here — not to the insurer.', x + w * 0.5, iy + 90, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink, align: 'center' });
    ctx.restore();
  }
  // sponsor gets the claims, not the collateral (step 1 always)
  const ce = E(g.runT, 1500, 800);
  if (ce > 0 && step === 1) {
    ctx.save(); ctx.globalAlpha *= ce;
    text(ctx, 'Legally separate cells keep one deal\'s assets away from another\'s.', x + w / 2, y + 190 + 110, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2, align: 'center' });
    ctx.restore();
  }
}

// ── twoPockets ──────────────────────────────────────────────────────────────
export function twoPocketsScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'Your return arrives in two pockets', 'THE COUPON', g.runT, 40);
  const y = 330, h = 300;
  const w1 = 620, gap = 80;
  const x1 = MARGIN + 40, x2 = x1 + w1 + gap;
  // pocket one
  const e1 = E(g.runT, 200, 700);
  if (e1 > 0) {
    ctx.save(); ctx.globalAlpha *= e1; ctx.translate(0, (1 - e1) * 30);
    surface(ctx, x1, y, w1, h, { r: 20 });
    ctx.fillStyle = toneColor('glass'); roundRect(ctx, x1, y, w1, 6, 3); ctx.fill();
    label(ctx, 'POCKET ONE', x1 + 40, y + 54, { size: 18, color: p.ink3, track: 0.22 });
    text(ctx, 'Collateral yield', x1 + 40, y + 116, { size: 44, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'The Treasury return on your own principal, sitting in trust.', x1 + 40, y + 162, { size: 24, color: p.ink2 });
    numeral(ctx, '≈ 4.0%', x1 + 40, y + 250, 60, toneColor('glass'));
    ctx.restore();
  }
  const e2 = E(g.runT, 1500, 700);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2; ctx.translate(0, (1 - e2) * 30);
    surface(ctx, x2, y, w1, h, { r: 20 });
    ctx.fillStyle = toneColor('storm'); roundRect(ctx, x2, y, w1, 6, 3); ctx.fill();
    label(ctx, 'POCKET TWO', x2 + 40, y + 54, { size: 18, color: p.ink3, track: 0.22 });
    text(ctx, 'Risk spread', x2 + 40, y + 116, { size: 44, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'Paid by the sponsor, on top.', x2 + 40, y + 162, { size: 24, color: p.ink2 });
    numeral(ctx, '≈ 4.4%', x2 + 40, y + 250, 60, toneColor('storm'));
    ctx.restore();
  }
  // the sum
  const e3 = E(g.runT, 2700, 700);
  if (e3 > 0) {
    ctx.save(); ctx.globalAlpha *= e3;
    const sx = x1 + w1 + gap / 2;
    text(ctx, '+', sx, y + 170, { size: 60, weight: 300, family: FONT_DISPLAY, color: p.ink3, align: 'center' });
    const eqY = y + h + 90;
    rule(ctx, x1, eqY - 54, w1 * 2 + gap, p.hair2, 1.5);
    text(ctx, 'Add them together and you have the coupon.', x1, eqY, { size: 34, weight: 500, family: FONT_DISPLAY, color: p.ink });
    ctx.restore();
  }
  if (step >= 2) {
    const e = E(g.beatT, 200, 900);
    ctx.save(); ctx.globalAlpha *= e;
    const cx = x2 + w1;
    numeral(ctx, '8.41%', cx, y + h + 92, 76, toneColor('amber'), 'right', 500);
    label(ctx, 'AVERAGE COUPON YIELD · NOVEMBER 2026', cx, y + h + 126, { size: 15, color: p.ink3, track: 0.16, align: 'right' });
    ctx.restore();
  }
  if (step >= 3) {
    const e = E(g.beatT, 200, 900);
    const e2b = E(g.beatT, 5200, 900);
    ctx.save(); ctx.globalAlpha *= e;
    const by = y + h + 200;
    text(ctx, 'No qualifying catastrophe → coupons and principal back.', MARGIN + 40, by, { size: 26, weight: 500, color: toneColor('glass') });
    ctx.restore();
    if (e2b > 0) {
      ctx.save(); ctx.globalAlpha *= e2b;
      text(ctx, 'A qualifying catastrophe → principal goes to the sponsor, to pay claims.', MARGIN + 40, by + 42, { size: 26, weight: 500, color: toneColor('ember') });
      text(ctx, 'That is the entire product.', x1 + w1 + gap + 120, by + 22, { size: 40, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
      ctx.restore();
    }
  }
}

// ── filingQuote (the SEC sentence) ──────────────────────────────────────────
export function filingQuoteScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  const qOnset = Math.max(0, (g.wordTexts.findIndex((w) => /^could/i.test(w))) >= 0 ? g.wordTimes[g.wordTexts.findIndex((w) => /^could/i.test(w))] : 9000);
  const x = MARGIN + 60, y = STAGE_TOP + 10, w = 1120;
  document(ctx, x, y, w, 600, {
    header: 'VICTORY PIONEER ILS INTERVAL FUND', meta: 'STATEMENT OF ADDITIONAL INFORMATION · SEC EDGAR',
    lines: [
      'The Fund may invest in insurance-linked securities, including catastrophe bonds issued by special purpose vehicles.',
      'These instruments are subject to the risk that a qualifying catastrophe event will occur during the risk period.',
      'The fund could lose a portion or all of the principal it has invested in an ILS.',
      'Investors should consider the loss of principal as a possible outcome of any investment in the Fund.',
    ],
    highlight: 2,
  }, g.runT, 100);
  // the inversion — stated beside the page
  const e = E(g.runT, qOnset + 2600, 900);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 30);
    const sx = x + w + 80;
    text(ctx, 'You are not lending', sx, 330, { size: 54, weight: 500, family: FONT_DISPLAY, color: p.ink2 });
    text(ctx, 'to an insurer.', sx, 388, { size: 54, weight: 500, family: FONT_DISPLAY, color: p.ink2 });
    text(ctx, 'You are insuring', sx, 480, { size: 60, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'the insurer.', sx, 544, { size: 60, weight: 500, family: FONT_DISPLAY, italic: true, color: g.chapterAccent });
    ringBurst(ctx, sx + 60, 512, g.runT - qOnset - 2600, g.chapterAccent, 300, 1);
    ctx.restore();
  }
}

// ── clauses ─────────────────────────────────────────────────────────────────
export function clausesScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'Bankruptcy remoteness, in four clauses', 'THE LEGAL ARCHITECTURE', g.runT, 40);
  document(ctx, MARGIN + 20, STAGE_TOP + 70, 980, 560, {
    header: 'SPV · CONSTITUTIVE DOCUMENTS', meta: 'CAYMAN ISLANDS',
    lines: [
      'Orphan structure. All shares are held by an independent trustee; no sponsor owns the vehicle.',
      'Independent directors. The board comprises independent professional directors.',
      'Limited recourse. Any claim is capped at the vehicle\'s own assets.',
      'Non-petition. Counterparties agree not to petition the vehicle into bankruptcy.',
    ],
  }, g.runT, 150);
  const items = [
    ['Orphan shares', 'no sponsor owns it'],
    ['Independent directors', 'professional board'],
    ['Limited recourse', 'claims capped at the SPV'],
    ['Non-petition', 'no bankruptcy court'],
  ];
  items.forEach(([a, b], i) => {
    const e = E(g.runT, 1400 + i * 480, 700);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate((1 - e) * 24, 0);
    const x = MARGIN + 20 + 980 + 70, y = STAGE_TOP + 110 + i * 118;
    ctx.fillStyle = g.chapterAccent;
    roundRect(ctx, x, y - 36, 5, 76, 2);
    ctx.fill();
    text(ctx, a, x + 24, y, { size: 34, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, b, x + 24, y + 34, { size: 22, color: p.ink2 });
    ctx.restore();
  });
}

// ── triggerTable ────────────────────────────────────────────────────────────
export function triggerTableScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'The trigger is a choice', 'THREE WAYS TO DEFINE THE EVENT', g.runT, 40);
  const x = MARGIN + 20, y = 280;
  const cols = [
    { name: 'INDEMNITY', tone: 'storm', pays: 'Sponsor\'s actual, verified losses', settles: '2–3 years', basis: 'Lowest for the insurer · slowest for you', stat: '81%', statLabel: 'of H1 2026 risk capital' },
    { name: 'PARAMETRIC', tone: 'amber', pays: 'A physical measurement · wind speed, magnitude', settles: 'Days to weeks', basis: 'Basis risk · can fire out of line', stat: null },
    { name: 'INDUSTRY LOSS', tone: 'ember', pays: 'An index of total industry losses', settles: 'Faster than indemnity', basis: 'Exposed to how the index is compiled', stat: null },
  ];
  const cw = 520, gap = 56;
  cols.forEach((c, i) => {
    const e = E(g.runT, 200 + i * 300 + (i > 0 ? (step > i ? 0 : 1e9) : 0), 700);
    const ee = i === 0 || step > i ? E(g.runT, (i === 0 ? 200 : (g.runT - g.beatT) + 100), 700) : 0;
    void e;
    if (ee <= 0) return;
    const cx = x + i * (cw + gap);
    ctx.save(); ctx.globalAlpha *= ee; ctx.translate(0, (1 - ee) * 30);
    surface(ctx, cx, y, cw, 460, { r: 18 });
    ctx.fillStyle = toneColor(c.tone); roundRect(ctx, cx, y, cw, 6, 3); ctx.fill();
    label(ctx, c.name, cx + 32, y + 58, { size: 20, color: toneColor(c.tone), track: 0.22 });
    const rows: [string, string][] = [['PAYS ON', c.pays], ['SETTLES', c.settles], ['YOUR EXPOSURE', c.basis]];
    rows.forEach(([k, v], ri) => {
      label(ctx, k, cx + 32, y + 118 + ri * 108, { size: 14, color: p.ink3, track: 0.2 });
      const ls = wrap(ctx, v, cw - 64, { size: 24, weight: 500 });
      ls.slice(0, 2).forEach((ln, li) => text(ctx, ln, cx + 32, y + 150 + ri * 108 + li * 32, { size: 24, weight: 500, color: p.ink }));
    });
    if (c.stat) {
      numeral(ctx, c.stat, cx + cw - 32, y + 426, 60, toneColor(c.tone), 'right', 500);
      label(ctx, c.statLabel, cx + 32, y + 426, { size: 14, color: p.ink3, track: 0.16 });
    }
    ctx.restore();
  });
}

// ── gate (144A) ─────────────────────────────────────────────────────────────
export function gateScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'One gate before we go further', 'RULE 144A', g.runT, 40, toneColor('ember'));
  // the gate: two posts and a bar that stays shut
  const gx = MARGIN + 60, gy = 330, gw = 760, gh = 380;
  const e = E(g.runT, 100, 800);
  ctx.save(); ctx.globalAlpha *= e;
  surface(ctx, gx, gy, gw, gh, { r: 18, fill: alpha(p.ink, 0.04) });
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx + 120, gy + gh - 50); ctx.lineTo(gx + 120, gy + 80); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gx + gw - 120, gy + gh - 50); ctx.lineTo(gx + gw - 120, gy + 80); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gx + 100, gy + 130); ctx.lineTo(gx + gw - 100, gy + 130); ctx.stroke();
  ctx.restore();
  const e2 = E(g.runT, 900, 800);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    text(ctx, 'Qualified institutional buyers only', gx + gw / 2, gy + 214, { size: 36, weight: 500, family: FONT_DISPLAY, color: p.ink, align: 'center' });
    numeral(ctx, '$100,000,000', gx + gw / 2, gy + 300, 54, toneColor('ember'), 'center', 500);
    label(ctx, 'IN UNAFFILIATED SECURITIES · THE ENTRY TICKET', gx + gw / 2, gy + 336, { size: 14, color: p.ink3, track: 0.18, align: 'center' });
    ctx.restore();
  }
  const e3 = E(g.runT, 2600, 800);
  if (e3 > 0) {
    ctx.save(); ctx.globalAlpha *= e3;
    const sx = gx + gw + 80;
    text(ctx, 'You almost certainly', sx, 420, { size: 48, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'cannot buy the bond itself.', sx, 478, { size: 48, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'Hold that thought — it becomes the access problem in act five.', sx, 546, { size: 26, color: p.ink2 });
    ctx.restore();
  }
}
