/**
 * Scenes — Acts Two and Three: record money, the turn, and who gets to
 * measure the loss.
 */

import { SceneCtx } from './scene-context';
import { pal, alpha, W, H, MARGIN, STAGE_TOP, surface, roundRect, rule, label, text, measure, setFont, wrap, FONT_MONO, FONT_UI, FONT_DISPLAY, toneColor, toneSoft, mix } from './theme';
import { clamp01, easeOutCubic, easeOutQuart, easeInOutSine, hash01 } from './easing';
import { drawPresenter, PoseName } from './presenter';
import { numeral, tag, statCard, table, barChart, lineChart, verdictCard, seasonMap } from './charts';
import { ringBurst, stamp as stampFx, clipReveal, arrow } from './effects';
import { sceneTitle, sidePresenter } from './scenes-open';

const E = (t: number, start: number, dur = 700) => easeOutCubic(clamp01((t - start) / dur));
function wordOnset(g: SceneCtx, re: RegExp, fallback: number): number {
  const i = g.wordTexts.findIndex((w) => re.test(w.replace(/[^a-zA-Z]/g, '')));
  return i >= 0 ? g.wordTimes[i] : fallback;
}

// ── issuanceBars ────────────────────────────────────────────────────────────
export function issuanceBarsScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'The busiest half-year in the market\'s history', 'NEW ISSUANCE · 144A + PRIVATE', g.runT, 40);
  barChart(ctx, MARGIN + 40, 330, 900, 420, [
    { label: 'PREVIOUS HALF-YEAR RECORD', value: 17.56, max: 20, tone: 'muted', fmt: (v) => `$${v.toFixed(2)}bn`, note: '72 deals' },
    { label: 'H1 2026', value: 17.98, max: 20, tone: 'storm', fmt: (v) => `$${v.toFixed(2)}bn`, note: '83 deals' },
  ], g.runT, 250, { valueSize: 54 });
  // the record board
  const bx = MARGIN + 40 + 900 + 90;
  const items: [string, string, string, number][] = [
    ['MAY 2026', '$6.93bn', 'largest single month ever · $1bn clear of the old mark', 900],
    ['Q2 2026', '48 deals', 'the largest quarter ever · $11.3bn of new risk capital', 1700],
    ['OUTSTANDING', '$65.6bn', 'record at June · up from $61.3bn at end-2025', 2600],
  ];
  items.forEach(([k, v, d, st], i) => {
    const e = E(g.runT, st, 700);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate((1 - e) * 24, 0);
    const y = 330 + i * 128;
    label(ctx, k, bx, y, { size: 16, color: p.ink3, track: 0.2 });
    numeral(ctx, v, bx, y + 58, 50, p.ink, 'left', 500);
    text(ctx, d, bx, y + 90, { size: 21, color: p.ink2 });
    rule(ctx, bx, y + 108, W - MARGIN - bx, p.hair, 1);
    ctx.restore();
  });
  if (step >= 3) {
    const e = E(g.beatT, 600, 800), e2 = E(g.beatT, 2600, 800), e3 = E(g.beatT, 6200, 800);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      tag(ctx, 'PASSED $66BN FOR THE FIRST TIME', bx, 330 + 3 * 128 + 10, 'storm', 1, 16);
      ctx.restore();
    }
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2;
      tag(ctx, 'FULL-YEAR ISSUANCE CROSSED $20BN', bx + 330, 330 + 3 * 128 + 10, 'storm', 1, 16);
      ctx.restore();
    }
    if (e3 > 0) {
      ctx.save(); ctx.globalAlpha *= e3;
      text(ctx, 'The market has become infrastructure.', MARGIN + 40, 800, { size: 40, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
      ctx.restore();
    }
  }
}

// ── returnBars ──────────────────────────────────────────────────────────────
export function returnBarsScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'Why the capital came', 'SWISS RE GLOBAL CAT BOND PERFORMANCE INDEX · ANNUAL RETURN', g.runT, 40);
  barChart(ctx, MARGIN + 120, 320, 1100, 420, [
    { label: '2023', value: 19.7, max: 22, tone: 'storm', fmt: (v) => `${v.toFixed(1)}%` },
    { label: '2024', value: 17.3, max: 22, tone: 'storm', fmt: (v) => `${v.toFixed(1)}%` },
    { label: '2025', value: 11.40, max: 22, tone: 'amber', fmt: (v) => `${v.toFixed(2)}%` },
  ], g.runT, 250, { valueSize: 58 });
  const e = E(g.runT, 2600, 800);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 20);
    const x = MARGIN + 120 + 1100 + 70;
    label(ctx, 'THE FIRST THREE-PEAT', x, 370, { size: 18, color: toneColor('storm'), track: 0.22 });
    const ls = wrap(ctx, 'The first time in its history the index posted double-digit annual returns three years running.', 420, { size: 28, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, x, 420 + i * 40, { size: 28, weight: 500, color: p.ink }));
    const e2 = E(g.runT, 7600, 800);
    if (e2 > 0) {
      ctx.globalAlpha *= e2;
      text(ctx, 'Then the money arrived to earn it too.', x, 600, { size: 32, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
    }
    ctx.restore();
  }
}

// ── divergeChart (the turn) ─────────────────────────────────────────────────
export function divergeChartScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'The turn: the same capital compressed the price of the risk', 'SPREAD vs EXPECTED LOSS · ILLUSTRATIVE INDEX · 2021 → H1 2026', g.runT, 40, toneColor('ember'));
  const sx = MARGIN + 40, sy = 320, sw = 1020, sh = 400;
  lineChart(ctx, sx, sy, sw, sh, {
    series: [
      { pts: [[0, 100], [0.2, 98], [0.4, 95], [0.6, 92], [0.8, 89], [1, 86]], tone: 'storm', label: 'SPREAD' },
      { pts: [[0, 100], [0.2, 101.5], [0.4, 103.5], [0.6, 105.5], [0.8, 107.5], [1, 110]], tone: 'ember', label: 'EXPECTED LOSS' },
    ],
    xLabels: ['2021', '2022', '2023', '2024', '2025', 'H1 2026'],
    yMin: 80, yMax: 116,
    band: [0, 1], bandLabel: 'your cushion',
  }, g.runT, 250);
  // the deltas
  const dx = sx + sw + 90;
  const rows: [string, string, string, number][] = [
    ['SPREAD', '−96 bp', 'first half vs a year earlier', 1400],
    ['EXPECTED LOSS', '+30 bp', 'the models\' estimate of the annual bite', 2400],
  ];
  rows.forEach(([k, v, d, st], i) => {
    const e = E(g.runT, st, 700);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate((1 - e) * 24, 0);
    const y = 340 + i * 124;
    label(ctx, k, dx, y, { size: 15, color: p.ink3, track: 0.2 });
    numeral(ctx, v, dx, y + 58, 54, i === 0 ? toneColor('storm') : toneColor('ember'), 'left', 500);
    text(ctx, d, dx, y + 90, { size: 20, color: p.ink2 });
    ctx.restore();
  });
  if (step >= 2) {
    const e = E(g.beatT, 300, 800);
    const e2 = E(g.beatT, 5200, 800);
    const e3 = E(g.beatT, 13000, 800);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      surface(ctx, dx, 600, W - MARGIN - dx, 190, { r: 16 });
      label(ctx, 'SPREAD OVER EXPECTED LOSS · MID-2026', dx + 28, 636, { size: 14, color: p.ink3, track: 0.16 });
      numeral(ctx, '3.74%', dx + 28, 712, 64, toneColor('ember'), 'left', 500);
      text(ctx, 'First time below four percent', dx + 230, 690, { size: 21, color: p.ink2 });
      text(ctx, 'in twenty consecutive quarters.', dx + 230, 716, { size: 21, color: p.ink2 });
      text(ctx, 'Capacity supply > demand by more than a quarter · Coupon 9.29% (Jul) → 8.41% (Nov)', dx + 28, 760, { size: 18, color: p.ink3, family: FONT_MONO });
      ctx.restore();
    }
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2;
      text(ctx, 'Lane Financial projects 2026 total returns closer to six percent.', MARGIN + 40, 790, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
      ctx.restore();
    }
    void e3;
  }
}

// ── seasonMap ───────────────────────────────────────────────────────────────
export function seasonMapScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'The weather cooperated', '2026 ATLANTIC SEASON · ACCUMULATED CYCLONE ENERGY', g.runT, 40);
  const mw = 760, mh = 430;
  seasonMap(ctx, MARGIN + 20, 300, mw, mh, [
    { pts: [[0.12, 0.62], [0.22, 0.56], [0.34, 0.50], [0.48, 0.42], [0.62, 0.30]], tone: 'ember', label: 'the one hurricane' },
  ], g.runT, 200, '2026 · ACE 20.4 · LOWEST SINCE 1983');
  seasonMap(ctx, MARGIN + 20 + mw + 60, 300, mw, mh, [
    { pts: [[0.08, 0.70], [0.2, 0.60], [0.3, 0.52], [0.45, 0.40]], tone: 'storm' },
    { pts: [[0.15, 0.80], [0.28, 0.74], [0.40, 0.62], [0.55, 0.58], [0.7, 0.48]], tone: 'storm' },
    { pts: [[0.5, 0.25], [0.6, 0.32], [0.72, 0.40], [0.85, 0.36]], tone: 'storm' },
    { pts: [[0.22, 0.44], [0.36, 0.36], [0.5, 0.3], [0.66, 0.2]], tone: 'storm' },
  ], g.runT, 900, '2025 · FOR CONTRAST');
  const e = E(g.runT, 3200, 800);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    const x = MARGIN + 20;
    numeral(ctx, '20.4', x, 820, 56, toneColor('storm'), 'left', 500);
    label(ctx, 'ACE · LOWEST SINCE 1983', x + 150, 816, { size: 15, color: p.ink3, track: 0.18 });
    numeral(ctx, '1', x + 440, 820, 56, p.ink, 'left', 500);
    label(ctx, 'HURRICANE · FEWEST IN THE SATELLITE ERA', x + 490, 816, { size: 15, color: p.ink3, track: 0.18 });
    ctx.restore();
  }
  const e2 = E(g.runT, 9500, 900);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    text(ctx, 'The weather is not a strategy.', W - MARGIN - 20, 822, { size: 40, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink, align: 'right' });
    ctx.restore();
  }
}

// ── aalChart ────────────────────────────────────────────────────────────────
export function aalChartScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'The tail itself did not shrink', 'VERISK · 2026 GLOBAL MODELED CATASTROPHE LOSSES', g.runT, 40, toneColor('ember'));
  const e = E(g.runT, 200, 900);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    label(ctx, 'GLOBAL MODELED INSURED AVERAGE ANNUAL LOSS', MARGIN + 40, 320, { size: 16, color: p.ink3, track: 0.18 });
    numeral(ctx, '$171bn', MARGIN + 40, 440, 120, toneColor('ember'), 'left', 500);
    text(ctx, 'The highest figure Verisk has ever published.', MARGIN + 40, 490, { size: 28, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
    ctx.restore();
  }
  // composition bar
  const e2 = E(g.runT, 4800, 1000);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    const x = MARGIN + 40, y = 600, w = W - MARGIN * 2 - 80, h = 64;
    label(ctx, 'COMPOSITION OF GLOBAL MODELED ANNUAL LOSS · 2025', x, y - 24, { size: 15, color: p.ink3, track: 0.18 });
    ctx.fillStyle = alpha(p.ink, 0.08); roundRect(ctx, x, y, w, h, 6); ctx.fill();
    const fw = w * (2 / 3) * easeOutQuart(clamp01((g.runT - 4800) / 1200));
    ctx.fillStyle = toneColor('ember'); roundRect(ctx, x, y, fw, h, 6); ctx.fill();
    const hw = w * (1 / 3) * easeOutQuart(clamp01((g.runT - 5600) / 1000));
    ctx.fillStyle = alpha(p.ink, 0.55); roundRect(ctx, x + w - hw, y, hw, h, 6); ctx.fill();
    text(ctx, 'FREQUENCY PERILS · ⅔', x + 24, y + 42, { size: 22, weight: 600, color: alpha(p.paper, 0.95) });
    text(ctx, 'SEVERE THUNDERSTORMS · INLAND FLOODS', x + 24, y + 104, { size: 22, color: p.ink2 });
    text(ctx, 'HEADLINE STORMS · ⅓', x + w - 24, y + 42, { size: 20, weight: 600, color: p.ink, align: 'right' });
    text(ctx, 'The risk is migrating to the every-year accumulation of smaller ones.', x + w - 24, y + 104, { size: 22, color: p.ink2, align: 'right' });
    ctx.restore();
  }
}

// ── trancheStack ────────────────────────────────────────────────────────────
export function trancheStackScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'Mariah Re Ltd. · sponsored by American Family Mutual Insurance · late 2010', 'TWO SERIES · THE FIRST CAT BONDS TO COVER SEVERE THUNDERSTORMS ALONE', g.runT, 40, toneColor('ember'));
  const x = MARGIN + 60, y = 290, w = 560;
  // the stack: 2010-2 attaches first (bottom), 2010-1 above it
  const e1 = E(g.runT, 300, 700);
  if (e1 > 0) {
    ctx.save(); ctx.globalAlpha *= e1; ctx.translate(0, (1 - e1) * 24);
    surface(ctx, x, y, w, 190, { r: 14, fill: alpha(p.ember, 0.10 + 0.12 * (1 - registerK())) });
    label(ctx, 'SERIES 2010-1', x + 28, y + 44, { size: 16, color: p.ink3, track: 0.2 });
    numeral(ctx, '$100,000,000', x + 28, y + 104, 44, p.ink, 'left', 500);
    text(ctx, 'Exhausts last · the senior series', x + 28, y + 146, { size: 21, color: p.ink2 });
    ctx.restore();
  }
  const e2 = E(g.runT, 1300, 700);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2; ctx.translate(0, (1 - e2) * 24);
    surface(ctx, x, y + 214, w, 190, { r: 14 });
    label(ctx, 'SERIES 2010-2', x + 28, y + 258, { size: 16, color: p.ink3, track: 0.2 });
    text(ctx, 'The riskier series', x + 28, y + 310, { size: 36, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'Attaches first · absorbs the first losses', x + 28, y + 352, { size: 21, color: p.ink2 });
    ctx.restore();
  }
  // the trigger, beside
  const tx = x + w + 90;
  const items = [
    ['TRIGGER', 'Industry-loss index', 'annual aggregate · compiled by the reporting firm, not the sponsor'],
    ['PERIL', 'Severe thunderstorm', 'tornadoes · hail · straight-line wind'],
    ['A FIRST', 'Standalone severe-convective', 'the first cat bonds to cover severe thunderstorms alone'],
  ];
  items.forEach(([k, v, d], i) => {
    const e = E(g.runT, 2400 + i * 1500, 700);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate((1 - e) * 24, 0);
    const yy = 300 + i * 150;
    ctx.fillStyle = toneColor('ember'); roundRect(ctx, tx, yy - 34, 5, 96, 2); ctx.fill();
    label(ctx, k, tx + 24, yy, { size: 14, color: p.ink3, track: 0.2 });
    text(ctx, v, tx + 24, yy + 36, { size: 32, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, d, tx + 24, yy + 66, { size: 20, color: p.ink2 });
    ctx.restore();
  });
  void registerK;
}
function registerK(): number { return pal().ink.startsWith('rgb(234') ? 1 : 0; }

// ── reclassify (the climb, the jump) ────────────────────────────────────────
export function reclassifyScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, step === 1 ? '2011 · one of the worst tornado seasons on record' : 'Two events changed columns', step === 1 ? 'QUALIFYING LOSSES · THE HONEST REASON' : 'DURING THE RISK PERIOD', g.runT, step === 1 ? 40 : g.beatT, toneColor('ember'));
  // the loss column
  const x = MARGIN + 60, y = 280, h = 460, w = 180;
  const maxV = 16;
  const climb = easeInOutSine(clamp01((g.runT - 1500) / 5000));
  const jump = step >= 2 ? easeOutQuart(clamp01((g.beatT - wordOnset(g, /^jumped$/i, 6000)) / 1600)) : 0;
  const loss = 5.2 + (11.4 - 5.2) * climb + (14.9 - 11.4) * jump;
  const exY = y + h - (12.5 / maxV) * h, atY = y + h - (5.0 / maxV) * h;
  ctx.fillStyle = alpha(p.ink, 0.07);
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  const fh = (loss / maxV) * h;
  const gg = ctx.createLinearGradient(0, y + h, 0, y + h - fh);
  gg.addColorStop(0, toneColor('storm'));
  gg.addColorStop(1, loss >= 12.5 ? toneColor('ember') : toneColor('amber'));
  ctx.fillStyle = gg;
  roundRect(ctx, x, y + h - fh, w, fh, 10);
  ctx.fill();
  ctx.setLineDash([8, 7]); ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(p.ink3, 0.9); ctx.beginPath(); ctx.moveTo(x - 40, atY); ctx.lineTo(x + w + 40, atY); ctx.stroke();
  ctx.strokeStyle = alpha(toneColor('ember'), 0.95); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 40, exY); ctx.lineTo(x + w + 40, exY); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'ATTACHMENT', x + w + 52, atY + 5, { size: 14, color: p.ink3, track: 0.18 });
  label(ctx, 'EXHAUSTION', x + w + 52, exY + 5, { size: 14, color: toneColor('ember'), track: 0.18 });
  // the numeral rides the top of the bar: inside it (paper ink) once the bar is tall, above it while short
  if (fh > 150) numeral(ctx, `$${loss.toFixed(2)}bn`, x + w / 2, y + h - fh + 52, 40, alpha(p.paper, 0.95), 'center', 500);
  else numeral(ctx, `$${loss.toFixed(2)}bn`, x + w / 2, y + h - fh - 22, 40, loss >= 12.5 ? toneColor('ember') : p.ink, 'center', 500);
  label(ctx, 'QUALIFYING LOSS', x + w / 2, y + h + 34, { size: 14, color: p.ink3, track: 0.18, align: 'center' });
  // the two events (right)
  const ex = x + w + 300;
  const evs = [['EVENT 11-042', 'Joplin, MO'], ['EVENT 11-077', 'Springfield, MA']];
  evs.forEach(([ev, loc], i) => {
    const e = E(g.runT, 800 + i * 400, 600);
    if (e <= 0) return;
    const yy = 320 + i * 130;
    ctx.save(); ctx.globalAlpha *= e;
    surface(ctx, ex, yy, 760, 104, { r: 12 });
    numeral(ctx, ev, ex + 28, yy + 44, 22, p.ink2);
    text(ctx, loc, ex + 28, yy + 80, { size: 26, weight: 500, color: p.ink });
    const toMetro = step >= 2 ? easeInOutSine(clamp01((g.beatT - 600) / 1200)) : 0;
    // chip slides NON-METRO → METRO
    const cx0 = ex + 420, cx1 = ex + 560;
    const cx = cx0 + (cx1 - cx0) * toMetro;
    setFont(ctx, 16, 600, FONT_UI);
    ctx.fillStyle = toMetro > 0.5 ? alpha(p.amber, 0.9) : alpha(p.storm, 0.14);
    roundRect(ctx, cx, yy + 32, 128, 40, 4); ctx.fill();
    ctx.fillStyle = toMetro > 0.5 ? alpha(p.paper, 0.95) : toneColor('storm');
    ctx.textBaseline = 'middle'; ctx.fillText(toMetro > 0.5 ? 'METRO' : 'NON-METRO', cx + 14, yy + 53); ctx.textBaseline = 'alphabetic';
    numeral(ctx, `${(1 + 0.4 * toMetro).toFixed(2)}×`, ex + 732, yy + 62, 26, toneColor('amber'), 'right', 600);
    ctx.restore();
  });
  // the stamp
  if (step >= 2) {
    const age = g.beatT - wordOnset(g, /^jumped$/i, 6000) - 1600;
    if (age > 0) {
      ringBurst(ctx, ex + 380, 560, age, toneColor('ember'), 420, 2);
      stampFx(ctx, '100% LOSS OF PRINCIPAL', ex + 380, 560, age, toneColor('ember'), 34);
      const e = E(g.beatT, wordOnset(g, /^confirmed$/i, 11000), 700);
      if (e > 0) { ctx.save(); ctx.globalAlpha *= e; label(ctx, 'S&P · 28 NOVEMBER 2011 · SERIES 2010-1 NOTES', ex + 380, 626, { size: 15, color: p.ink3, track: 0.18, align: 'center' }); ctx.restore(); }
    }
  } else {
    const e = E(g.runT, 1200, 800);
    if (e > 0) { ctx.save(); ctx.globalAlpha *= e; text(ctx, 'The bond was in trouble for the honest reason: the weather.', ex, 640, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 }); ctx.restore(); }
  }
}

// ── modelVendors ────────────────────────────────────────────────────────────
export function modelVendorsScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'Every expected loss comes from a proprietary model', 'ONE SCHEMATIC PORTFOLIO · THREE VENDORS · THREE ANSWERS', g.runT, 40);
  const vendors: [string, string, number][] = [['VERISK', '1.9%', 2400], ['MOODY\'S RMS', '2.6%', 3400], ['THIRD VENDOR', '3.4%', 4400]];
  vendors.forEach(([name, el, st], i) => {
    const e = E(g.runT, st, 800);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 30);
    const x = MARGIN + 60 + i * 560, y = 300, w = 500, h = 300;
    surface(ctx, x, y, w, h, { r: 18 });
    label(ctx, name, x + 32, y + 54, { size: 17, color: p.ink3, track: 0.22 });
    label(ctx, 'EXPECTED LOSS', x + 32, y + 140, { size: 14, color: p.ink3, track: 0.18 });
    numeral(ctx, el, x + 32, y + 226, 92, i === 2 ? toneColor('ember') : i === 1 ? toneColor('amber') : toneColor('storm'), 'left', 500);
    // a tiny "methodology" bar — opaque by design
    ctx.fillStyle = alpha(p.ink, 0.08);
    for (let k = 0; k < 6; k++) ctx.fillRect(x + 32 + k * 72, y + 254, 58, 10);
    text(ctx, 'CONFIDENTIAL METHODOLOGY', x + w - 32, y + 266, { size: 13, color: p.ink3, family: FONT_MONO, align: 'right' });
    ctx.restore();
  });
  const e = E(g.runT, 6200, 800);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    const x = MARGIN + 60;
    tag(ctx, 'MODEL-VENDOR ARBITRAGE', x, 640, 'storm', 1, 18);
    const ls = wrap(ctx, 'Elite ILS managers run multiple models on every deal and trade the disagreements. The existence of that trade tells you the disagreement is real.', 1500, { size: 28, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, x, 712 + i * 40, { size: 28, weight: 500, color: p.ink2 }));
    ctx.restore();
  }
}

// ── retraction ──────────────────────────────────────────────────────────────
export function retractionScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'A correction — including of our own research', 'THE ONE STATISTIC THAT DID NOT SURVIVE THE PRIMARY SOURCE', g.runT, 40, toneColor('ember'));
  // the statistic card
  const x = MARGIN + 60, y = 300, w = 760, h = 380;
  const e = E(g.runT, 200, 800);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    surface(ctx, x, y, w, h, { r: 18 });
    label(ctx, 'THE CIRCULATING CLAIM', x + 36, y + 54, { size: 15, color: p.ink3, track: 0.2 });
    const struck = step >= 2 && g.beatT > 2400;
    numeral(ctx, '13×', x + 36, y + 230, 150, struck ? p.ink3 : toneColor('ember'), 'left', 500);
    if (struck) {
      const sp = easeOutCubic(clamp01((g.beatT - 2400) / 500));
      ctx.strokeStyle = toneColor('ember'); ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 24, y + 196); ctx.lineTo(x + 24 + 300 * sp, y + 186); ctx.stroke();
    }
    const ls = wrap(ctx, 'For the same Florida portfolio, one flood model produced losses thirteen times lower than its peers.', w - 400, { size: 26, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, x + 380, y + 150 + i * 36, { size: 26, weight: 500, color: p.ink }));
    text(ctx, 'Dusseau, Zobel & Schwalm · Woodwell Climate Research Center · JCRR · February 2026', x + 36, y + 300, { size: 17, color: p.ink3, family: FONT_MONO });
    text(ctx, 'Journal of Catastrophe Risk and Resilience · Vol. 04 Art. 01', x + 36, y + 330, { size: 17, color: p.ink3, family: FONT_MONO });
    ctx.restore();
  }
  if (step >= 2) {
    const age = g.beatT - 2400;
    if (age > 0) {
      ringBurst(ctx, x + 560, y + 120, age, toneColor('ember'), 360, 2);
      stampFx(ctx, 'RETRACTED', x + 560, y + 120, age, toneColor('ember'), 54);
    }
    const e2 = E(g.beatT, 5200, 800);
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2; ctx.translate(0, (1 - e2) * 20);
      const nx = x + w + 80;
      label(ctx, 'RETRACTION NOTE 04-08 · 16 SEPTEMBER 2026', nx, 330, { size: 15, color: toneColor('ember'), track: 0.18 });
      const ls = wrap(ctx, 'The authors identified a data-table error and a flaw in the validation against federal flood-insurance claims: the comparison did not account for low insurance take-up and the resulting selection bias.', W - MARGIN - nx, { size: 25, weight: 500 });
      ls.forEach((ln, i) => text(ctx, ln, nx, 378 + i * 36, { size: 25, weight: 500, color: p.ink }));
      ctx.restore();
    }
    const e3 = E(g.beatT, 13800, 900);
    if (e3 > 0) {
      ctx.save(); ctx.globalAlpha *= e3;
      text(ctx, 'We do not use retracted numbers.', MARGIN + 60, 770, { size: 38, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
      ctx.restore();
    }
  }
}

// ── cyberLock ───────────────────────────────────────────────────────────────
export function cyberLockScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'The measurement problem, where the weather is human', 'CYBER CAT · ATTRIBUTION · COLLATERAL LOCK-UP', g.runT, 40, toneColor('ember'));
  // the vault
  const x = MARGIN + 60, y = 300, w = 700, h = 400;
  const e = E(g.runT, 200, 800);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    surface(ctx, x, y, w, h, { r: 18 });
    label(ctx, 'COLLATERAL TRUST · CYBER CAT BOND', x + 36, y + 54, { size: 15, color: p.ink3, track: 0.2 });
    numeral(ctx, '$150,000,000', x + 36, y + 150, 60, p.ink, 'left', 500);
    // the lock
    const lx = x + w - 110, ly = y + 120;
    ctx.strokeStyle = toneColor('amber'); ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(lx, ly, 30, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = toneColor('amber'); roundRect(ctx, lx - 44, ly, 88, 70, 10); ctx.fill();
    ctx.fillStyle = alpha(p.paper, 0.9); ctx.beginPath(); ctx.arc(lx, ly + 28, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(lx - 4, ly + 30, 8, 22);
    // the clock — risk-free ticking, spread silent
    const ck = 0.5 + 0.5 * Math.sin(g.tAbs / 600);
    text(ctx, 'RISK-FREE RATE', x + 36, y + 230, { size: 15, color: p.ink3, family: FONT_MONO });
    numeral(ctx, `${(4.1 + 0.02 * ck).toFixed(2)}%`, x + 36, y + 276, 44, toneColor('glass'), 'left', 500);
    text(ctx, 'SPREAD', x + 300, y + 230, { size: 15, color: p.ink3, family: FONT_MONO });
    ctx.strokeStyle = alpha(p.ink3, 0.8); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 300, y + 262); ctx.lineTo(x + 560, y + 262); ctx.stroke();
    text(ctx, 'silent', x + 300, y + 300, { size: 26, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink3 });
    text(ctx, 'Locked in trust while lawyers argue about who fired.', x + 36, y + 360, { size: 24, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
    ctx.restore();
  }
  const e2 = E(g.runT, 2600, 800);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    const rx = x + w + 80;
    tag(ctx, 'NOTPETYA · 2017', rx, 316, 'ember', 1, 17);
    const ls = wrap(ctx, 'Initially mistaken for ransomware. Later attributed to Russian military intelligence. Most policies exclude acts of war — and attribution is exactly the kind of question that ends up in court.', W - MARGIN - rx, { size: 25, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, rx, 380 + i * 36, { size: 25, weight: 500, color: p.ink }));
    label(ctx, 'CLAIMS DATA GOES STALE IN ABOUT 18 MONTHS', rx, 610, { size: 15, color: p.ink3, track: 0.16 });
    ctx.restore();
  }
  const e3 = E(g.runT, 15000, 900);
  if (e3 > 0) {
    ctx.save(); ctx.globalAlpha *= e3;
    text(ctx, 'The Mariah Re problem, in a new costume.', MARGIN + 60, 790, { size: 38, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
    ctx.restore();
  }
}


