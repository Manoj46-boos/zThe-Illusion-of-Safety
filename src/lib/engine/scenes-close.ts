/**
 * Scenes — Act Six: the steelman, the Break-Even Card (the artifact), and
 * the end card.
 */

import { SceneCtx } from './scene-context';
import { pal, alpha, W, H, MARGIN, STAGE_TOP, surface, roundRect, rule, label, text, measure, setFont, wrap, FONT_MONO, FONT_UI, FONT_DISPLAY, toneColor, toneSoft } from './theme';
import { clamp01, easeOutCubic, easeOutQuart, easeInOutSine } from './easing';
import { numeral, tag } from './charts';
import { ringBurst, stamp as stampFx } from './effects';
import { sceneTitle } from './scenes-open';

const E = (t: number, start: number, dur = 700) => easeOutCubic(clamp01((t - start) / dur));

// ── steelman ────────────────────────────────────────────────────────────────
const CHARGES: [string, string, string][] = [
  ['CUSHION', '3.74% over modeled loss', 'a twenty-quarter low · thinnest in five years'],
  ['LOSS FLOOR', 'EL +30 bp · AAL $171bn', 'the models say the risk is rising'],
  ['CAPACITY', 'Supply > demand by ¼', 'the premium is compressed by inflows'],
  ['RETURN', '≈ 6% projected', 'Lane Financial · before the fee stack'],
  ['ACCESS', 'Best managers closed', 'open ones charge up to 2.36% + loads + performance'],
  ['MODELS', 'Opaque · scarce validation', 'a validation study retracted this September'],
  ['MEASUREMENT', 'Disputes in federal court', 'not hypothetical'],
  ['SEASON', 'Lowest ACE since 1983', 'flatters every recent track record'],
  ['CYBER', 'Collateral frozen for years', 'attribution arguments'],
  ['WRAPPERS', 'Daily exits promised', 'on assets that do not have them'],
];
export function steelmanScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'The case against owning any of it — at full strength', 'STEELMAN · 2026', g.runT, 40, toneColor('ember'));
  const groups: [number, number][] = [[0, 4], [4, 7], [7, 10]];
  const [a, b] = groups[step - 1];
  // the case ACCUMULATES: charges from earlier steps stay on screen as the later ones land
  const beatStart = g.runT - g.beatT;
  for (let i = 0; i < b; i++) {
    const idx = i - a;
    const st = i < a ? 300 + i * 240 : i === 0 ? 500 : beatStart + 300 + idx * 2100;
    const e = E(g.runT, st, 700);
    if (e <= 0) continue;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate((1 - e) * 24, 0);
    const col = i % 2, row = Math.floor(i / 2);
    const x = MARGIN + 40 + col * 840, y = 244 + row * 108, w = 800, h = 96;
    surface(ctx, x, y, w, h, { r: 14, fill: alpha(p.ember, 0.05 + 0.05 * (1 - (pal().ink.startsWith('rgb(234') ? 0 : 1))) });
    ctx.fillStyle = toneColor('ember'); roundRect(ctx, x, y, 5, h, 2); ctx.fill();
    label(ctx, CHARGES[i][0], x + 28, y + 28, { size: 13, color: p.ink3, track: 0.2 });
    text(ctx, CHARGES[i][1], x + 28, y + 62, { size: 25, weight: 600, color: p.ink });
    text(ctx, CHARGES[i][2], x + 28, y + 88, { size: 17, color: p.ink2 });
    ctx.restore();
  }
  if (step >= 3) {
    const e = E(g.beatT, 7400, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 20);
      // the conclusion lands as a full-width band under the charges
      const x = MARGIN + 40, y = 244 + 5 * 108 + 4, w = 1640, h = 64;
      surface(ctx, x, y, w, h, { r: 12, fill: alpha(p.ink, 0.08) });
      text(ctx, 'The conclusion writes itself: own none of it. Hold cash. Wait for the next Ian — and buy the fear, not the calm.', x + 28, y + 41, { size: 26, weight: 600, family: FONT_DISPLAY, color: p.ink });
      ctx.restore();
      const age = g.beatT - 9800;
      if (age > 0) {
        ringBurst(ctx, x + w - 150, y + 32, age, toneColor('ember'), 260, 1);
        stampFx(ctx, 'THE CASE AGAINST', x + w - 150, y + 32, age, toneColor('ember'), 20);
      }
    }
  }
}

// ── breakEvenCard (the artifact) ────────────────────────────────────────────
export function breakEvenCardScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  const x = MARGIN, y = 214, w = W - MARGIN * 2, h = 620;
  const e = E(g.runT, 100, 900);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 30);
  // the card: a bright sheet with an amber header band
  surface(ctx, x, y, w, h, { r: 24, fill: p.surface });
  ctx.fillStyle = alpha(p.amber, 0.14);
  roundRect(ctx, x, y, w, 92, 24);
  ctx.fill();
  ctx.fillStyle = p.surface; ctx.fillRect(x, y + 60, w, 32);
  label(ctx, 'THE BREAK-EVEN CARD', x + 40, y + 54, { size: 22, color: p.ink, track: 0.24 });
  label(ctx, 'THREE INPUTS · TWO RATIOS · TWO KILL LINES · ≈ 10 MINUTES WITH A FACTSHEET OPEN', x + w - 40, y + 54, { size: 14, color: p.ink3, track: 0.16, align: 'right' });
  // columns
  const colW = (w - 80) / 3;
  const colX = [x + 40, x + 40 + colW, x + 40 + colW * 2];
  // ── inputs (col 1)
  label(ctx, 'INPUTS', colX[0], y + 140, { size: 15, color: p.ink3, track: 0.2 });
  const inputs: [string, string][] = [
    ['1 · Collateral yield', 'what the trust earns on your principal'],
    ['2 · Expected loss & spread', 'the modeled bite, and what you are paid for it'],
    ['3 · All-in fee drag', 'ongoing + performance accrual + loads amortized'],
  ];
  inputs.forEach(([a, b], i) => {
    const ie = step >= 1 ? E(g.runT, 600 + i * 1600, 700) : 0;
    if (ie <= 0) return;
    ctx.save(); ctx.globalAlpha *= ie; ctx.translate(0, (1 - ie) * 16);
    const yy = y + 190 + i * 126;
    text(ctx, a, colX[0], yy, { size: 28, weight: 600, color: p.ink });
    const ls = wrap(ctx, b, colW - 40, { size: 20, weight: 500 });
    ls.forEach((ln, k) => text(ctx, ln, colX[0], yy + 32 + k * 26, { size: 20, weight: 500, color: p.ink2 }));
    ctx.restore();
  });
  // ── ratios (col 2)
  label(ctx, 'CALCULATIONS', colX[1], y + 140, { size: 15, color: p.ink3, track: 0.2 });
  const ratios: [string, string, string][] = [
    ['THE MULTIPLE', 'Spread ÷ Expected loss', 'how many years of modeled losses your spread covers'],
    ['THE NET MULTIPLE', '(Spread − Fees) ÷ Expected loss', 'what you actually keep, per unit of modeled risk'],
  ];
  ratios.forEach(([a, f, d], i) => {
    const re = step >= 2 ? E(g.runT, (g.runT - g.beatT) + 200 + i * 5200, 700) : 0;
    if (re <= 0) return;
    ctx.save(); ctx.globalAlpha *= re; ctx.translate(0, (1 - re) * 16);
    const yy = y + 190 + i * 200;
    text(ctx, a, colX[1], yy, { size: 16, weight: 600, color: p.ink3 });
    text(ctx, f, colX[1], yy + 54, { size: 34, weight: 500, family: FONT_DISPLAY, color: p.ink });
    const ls = wrap(ctx, d, colW - 40, { size: 20, weight: 500 });
    ls.forEach((ln, k) => text(ctx, ln, colX[1], yy + 90 + k * 26, { size: 20, weight: 500, color: p.ink2 }));
    ctx.restore();
  });
  // benchmark
  const be = step >= 2 ? E(g.runT, (g.runT - g.beatT) + 10800, 700) : 0;
  if (be > 0) {
    ctx.save(); ctx.globalAlpha *= be;
    const yy = y + 190 + 2 * 200 + 10;
    rule(ctx, colX[1], yy - 40, colW - 40, p.hair, 1);
    label(ctx, 'BENCHMARK · MID-2026', colX[1], yy, { size: 14, color: p.ink3, track: 0.18 });
    numeral(ctx, '3.74%', colX[1], yy + 58, 50, toneColor('ember'), 'left', 500);
    text(ctx, 'spread over EL · first sub-four reading in twenty quarters', colX[1] + 170, yy + 50, { size: 18, color: p.ink2 });
    ctx.restore();
  }
  // ── kill lines (col 3)
  label(ctx, 'KILL LINES', colX[2], y + 140, { size: 15, color: toneColor('ember'), track: 0.2 });
  const kills: [string, string][] = [
    ['No EL and spread shown', 'You cannot price your risk.'],
    ['Net multiple < 1', 'You pay fees to take hurricane risk for less than the modeled losses.'],
  ];
  kills.forEach(([a, b], i) => {
    const ke = step >= 3 ? E(g.runT, (g.runT - g.beatT) + 200 + i * 5400, 700) : 0;
    if (ke <= 0) return;
    ctx.save(); ctx.globalAlpha *= ke; ctx.translate(0, (1 - ke) * 16);
    const yy = y + 190 + i * 200;
    surface(ctx, colX[2], yy - 36, colW - 40, 170, { r: 12, fill: alpha(p.ember, 0.06), elevate: false });
    text(ctx, a, colX[2] + 24, yy + 10, { size: 26, weight: 600, color: p.ink });
    const ls = wrap(ctx, b, colW - 88, { size: 20, weight: 500 });
    ls.forEach((ln, k) => text(ctx, ln, colX[2] + 24, yy + 46 + k * 26, { size: 20, weight: 500, color: p.ink2 }));
    stampFx(ctx, 'PASS', colX[2] + colW - 40 - 90, yy + 104, 1000, toneColor('ember'), 24);
    ctx.restore();
  });
  ctx.restore();
}

// ── endScreen ───────────────────────────────────────────────────────────────
export function endScreenScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  const e = E(g.runT, 200, 900);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 24);
  label(ctx, 'TWO THINGS WORTH ARGUING ABOUT', MARGIN, 240, { size: 20, color: toneColor('storm'), track: 0.26 });
  text(ctx, 'And I mean arguing.', MARGIN, 300, { size: 54, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
  const prompts: [string, string, string][] = [
    ['01', 'THE TRADE-OFF', 'Lock in today\'s ~8.4% coupon in a soft market, with the thinnest cushion in five years — or hold cash and wait for the next Ian to reprice the market, knowing you may wait years. Which do you take? What would make you switch?'],
    ['02', 'YOUR OWN DOCUMENTS', 'Open your alternatives fund report — not the pitch deck — and find the line that states the portfolio\'s expected loss. If it is not there, name the exact line item you searched for and could not find.'],
  ];
  prompts.forEach(([n, t, d], i) => {
    const x = MARGIN + i * 840, y = 380, w = 800, h = 330;
    surface(ctx, x, y, w, h, { r: 20 });
    ctx.fillStyle = toneColor('storm'); roundRect(ctx, x, y, w, 6, 3); ctx.fill();
    numeral(ctx, n, x + 36, y + 72, 30, toneColor('storm'), 'left', 500);
    text(ctx, t, x + 36, y + 122, { size: 30, weight: 600, color: p.ink });
    const ls = wrap(ctx, d, w - 72, { size: 23, weight: 500 });
    ls.slice(0, 6).forEach((ln, k) => text(ctx, ln, x + 36, y + 170 + k * 32, { size: 23, weight: 500, color: p.ink2 }));
  });
  const e2 = E(g.runT, 17000, 900);
  if (e2 > 0) {
    ctx.globalAlpha *= e2;
    text(ctx, 'The Break-Even Card · come back with a factsheet open.', MARGIN, 790, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
  }
  ctx.restore();
}
