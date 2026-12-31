/**
 * Scenes — Acts Four and Five: one storm, four verdicts; the access
 * problem (gates, wrappers, fees).
 */

import { SceneCtx } from './scene-context';
import { pal, alpha, W, H, MARGIN, STAGE_TOP, surface, roundRect, rule, label, text, measure, setFont, wrap, FONT_MONO, FONT_UI, FONT_DISPLAY, toneColor, toneSoft } from './theme';
import { clamp01, easeOutCubic, easeOutQuart, easeInOutSine } from './easing';
import { numeral, tag, barChart, lineChart, verdictCard, seasonMap, table } from './charts';
import { ringBurst, stamp as stampFx, arrow } from './effects';
import { sceneTitle } from './scenes-open';

const E = (t: number, start: number, dur = 700) => easeOutCubic(clamp01((t - start) / dur));

// ── ianTrack ────────────────────────────────────────────────────────────────
export function ianTrackScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'Hurricane Ian · Category 4 at landfall · near Fort Myers, Florida · September 2022', 'ONE STORM', g.runT, 40, toneColor('ember'));
  seasonMap(ctx, MARGIN + 20, 300, 1100, 470, [
    { pts: [[0.86, 0.18], [0.78, 0.30], [0.72, 0.42], [0.62, 0.50], [0.55, 0.56]], tone: 'ember', label: 'IAN · CAT 4' },
  ], g.runT, 200, 'TRACK · GULF OF MEXICO · LANDFALL 28 SEP 2022');
  const e = E(g.runT, 2400, 800);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    const x = MARGIN + 20 + 1100 + 60;
    text(ctx, 'One storm.', x, 380, { size: 54, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'Four bonds.', x, 446, { size: 54, weight: 500, family: FONT_DISPLAY, color: p.ink });
    const e2 = E(g.runT, 4200, 800);
    if (e2 > 0) {
      ctx.globalAlpha *= e2;
      text(ctx, 'Four verdicts.', x, 512, { size: 54, weight: 500, family: FONT_DISPLAY, italic: true, color: toneColor('ember') });
    }
    ctx.restore();
  }
}

// ── verdicts (the four bonds) ───────────────────────────────────────────────
export const IAN_VERDICTS = [
  { name: 'Integrity Re II · Class A', sub: 'AMERICAN INTEGRITY INSURANCE CO. OF FLORIDA · $150M', verdict: '−100%', tone: 'ember', note: 'Loss of principal' },
  { name: 'Sanders Re III · Class C', sub: 'ALLSTATE', verdict: '≈ −100%', tone: 'ember', note: 'Marked to market at a near-total loss' },
  { name: 'Sanders Re III · Class B', sub: 'ALLSTATE · SAME SERIES · SAME STORM', verdict: 'PAR', tone: 'glass', note: 'Recovered to par · no loss' },
  { name: 'FloodSmart Re · Class B', sub: 'FEMA · THE FLOOD PROGRAM\'S OWN BOND', verdict: 'REDEEMED', tone: 'glass', note: 'Trigger determined not to have been met' },
];
export function verdictsScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  sceneTitle(ctx, 'One storm, four verdicts', 'HURRICANE IAN · LOSS RECORDS · SEPTEMBER 2022', g.runT, 40, toneColor('ember'));
  const cw = 400, ch = 440, gap = 36;
  IAN_VERDICTS.forEach((v, i) => {
    const stepStart = i === 0 ? 300 : 0;
    const x = MARGIN + 20 + i * (cw + gap);
    verdictCard(ctx, x, 300, cw, ch, v, g.runT, i === 0 ? 300 : g.beatT + 120);
    void stepStart;
  });
  if ((s.step as number) >= 4) {
    const e = E(g.beatT, 5200, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      text(ctx, 'Same storm. Same sponsor, twice. The contract decided.', W / 2, 800, { size: 32, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink, align: 'center' });
      ctx.restore();
    }
  }
}

// ── verdictGrid (rearranged by attachment / trigger) ────────────────────────
export function verdictGridScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, step === 1 ? 'What differed: attachment, geography, the trigger' : 'Two families, in the same week', step === 1 ? 'REARRANGED BY CONTRACT DESIGN' : 'THE DIFFERENCE WAS WRITTEN MONTHS BEFORE THE STORM', g.runT, step === 1 ? 40 : g.beatT);
  // an attachment axis: four bonds placed by where they attach
  const x = MARGIN + 40, y = 520, w = W - MARGIN * 2 - 80;
  const axis = E(g.runT, 200, 900);
  ctx.save();
  ctx.globalAlpha *= axis;
  rule(ctx, x, y, w, p.hair2, 1.5);
  label(ctx, 'ATTACHMENT · LOW', x, y + 36, { size: 14, color: p.ink3, track: 0.16 });
  label(ctx, 'HIGH', x + w, y + 36, { size: 14, color: p.ink3, track: 0.16, align: 'right' });
  ctx.restore();
  const placed = [
    { v: IAN_VERDICTS[0], pos: 0.11, trg: 'INDUSTRY LOSS · FL PERIL' },
    { v: IAN_VERDICTS[1], pos: 0.31, trg: 'LOWER ATTACHMENT' },
    { v: IAN_VERDICTS[2], pos: 0.64, trg: 'HIGHER ATTACHMENT · SAME SERIES' },
    { v: IAN_VERDICTS[3], pos: 0.88, trg: 'FLOOD · TRIGGER NOT MET' },
  ];
  placed.forEach((it, i) => {
    const st = step === 1 ? 900 + i * 700 : g.beatT + 200 + i * 400;
    const e = E(g.runT, st, 700);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 24);
    const cw = 300;
    const cx = Math.min(W - MARGIN - cw, Math.max(MARGIN, x + w * it.pos - cw / 2));
    surface(ctx, cx, y - 250, cw, 200, { r: 14 });
    text(ctx, it.v.name, cx + 22, y - 206, { size: 21, weight: 600, color: p.ink });
    text(ctx, it.trg, cx + 22, y - 178, { size: 14, color: p.ink3, family: FONT_MONO });
    stampFx(ctx, it.v.verdict, cx + cw / 2, y - 126, 1000, toneColor(it.v.tone), 24);
    ctx.strokeStyle = alpha(p.ink, 0.4); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + cw / 2, y - 50); ctx.lineTo(cx + cw / 2, y - 4); ctx.stroke();
    ctx.fillStyle = toneColor(it.v.tone); ctx.beginPath(); ctx.arc(cx + cw / 2, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  if (step >= 2) {
    const e = E(g.beatT, 5200, 900), e2 = E(g.beatT, 13000, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      text(ctx, 'One family watches a redemption arrive at par. The other watches collateral leave the trust.', MARGIN + 40, 660, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
      ctx.restore();
    }
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2;
      text(ctx, 'Nobody knew the storm was coming. Everybody could have read the contract.', MARGIN + 40, 720, { size: 40, weight: 500, family: FONT_DISPLAY, color: p.ink });
      ctx.restore();
    }
  } else {
    const e = E(g.runT, 4200, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      text(ctx, 'A concentrated bet on one Florida peril did not survive Ian. A portfolio spread across perils, geographies and attachment points did.', MARGIN + 40, 660, { size: 28, weight: 500, color: p.ink2 });
      ctx.restore();
    }
  }
}

// ── correlation ─────────────────────────────────────────────────────────────
export function correlationScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, step === 1 ? 'The protection is relative, not absolute' : 'The correlation claim — and its asterisk', step === 1 ? 'WORST MONTH ON RECORD · SEPTEMBER 2022' : 'SWISS RE · SCHRODERS', g.runT, step === 1 ? 40 : g.beatT);
  if (step === 1) {
    // the drawdown month
    const e = E(g.runT, 200, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      label(ctx, 'SWISS RE GLOBAL CAT BOND PERFORMANCE INDEX · WORST MONTH', MARGIN + 40, 320, { size: 15, color: p.ink3, track: 0.18 });
      numeral(ctx, 'SEP 2022', MARGIN + 40, 440, 96, toneColor('ember'), 'left', 500);
      // a mini index line dipping
      const lx = MARGIN + 560, ly = 360, lw = 1100, lh = 200;
      ctx.strokeStyle = toneColor('storm'); ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const v = 100 + u * 18 - (u > 0.78 ? (u - 0.78) * 110 : 0);
        const px = lx + u * lw, py = ly + lh - (v - 95) / 30 * lh;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([6, 6]); ctx.strokeStyle = alpha(toneColor('ember'), 0.8); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(lx + 0.78 * lw, ly); ctx.lineTo(lx + 0.78 * lw, ly + lh); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, 'IAN', lx + 0.78 * lw, ly - 10, { size: 14, color: toneColor('ember'), track: 0.16 });
      ctx.restore();
    }
  } else {
    // the band ±0.2 and the 2008 panel
    const e = E(g.runT, (g.runT - g.beatT) + 100, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      const x = MARGIN + 40, y = 320, w = 820, h = 300;
      label(ctx, 'CORRELATION TO OTHER ASSET CLASSES · HISTORICAL', x, y, { size: 15, color: p.ink3, track: 0.18 });
      const mid = y + h / 2 + 20;
      ctx.fillStyle = alpha(p.storm, 0.14); roundRect(ctx, x, mid - 56, w, 112, 8); ctx.fill();
      rule(ctx, x, mid, w, p.hair2, 1.5);
      numeral(ctx, '+0.2', x + w + 20, mid - 52, 30, p.ink2);
      numeral(ctx, '−0.2', x + w + 20, mid + 56, 30, p.ink2);
      label(ctx, '0', x + w + 20, mid + 6, { size: 14, color: p.ink3, track: 0.1 });
      label(ctx, 'FALLS FURTHER IN MARKET STRESS', x, y + h + 36, { size: 14, color: p.ink3, track: 0.18 });
      ctx.restore();
    }
    const e2 = E(g.runT, (g.runT - g.beatT) + 6800, 900);
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2; ctx.translate(0, (1 - e2) * 24);
      const x = MARGIN + 40 + 820 + 160, y = 320, w = W - MARGIN - x;
      surface(ctx, x, y, w, 300, { r: 16 });
      label(ctx, '2008', x + 28, y + 46, { size: 15, color: p.ink3, track: 0.2 });
      const rows = [['EQUITIES', 'DOWN', 'ember'], ['CORPORATE CREDIT', 'DOWN', 'ember'], ['CAT BOND INDEX', 'POSITIVE', 'glass']];
      rows.forEach(([a, b, t], i) => {
        text(ctx, a, x + 28, y + 110 + i * 62, { size: 22, weight: 500, color: p.ink });
        tag(ctx, b as string, x + w - 28 - 150, y + 88 + i * 62, t as string, 1, 15);
      });
      ctx.restore();
    }
    const e3 = E(g.runT, (g.runT - g.beatT) + 12800, 900);
    if (e3 > 0) {
      ctx.save(); ctx.globalAlpha *= e3;
      text(ctx, 'Ocean temperature and atmospheric pressure do not read the Fed\'s minutes.', MARGIN + 40, 720, { size: 32, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
      ctx.restore();
    }
  }
}

// ── cycle ───────────────────────────────────────────────────────────────────
export function cycleScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, 'Then the cycle did what the cycle does', 'THE REVERSAL AT THE HEART OF THIS MARKET', g.runT, 40, toneColor('ember'));
  const nodes = [
    ['IAN', 'Sep 2022 · bonds wiped out', 'ember'],
    ['SPREADS WIDE', 'reinsurers reassess · sponsors pay up', 'amber'],
    ['ENTRY WINDOW', 'the best in years', 'storm'],
    ['19.7 · 17.3 · 11.40', 'the index\'s three best years', 'glass'],
  ];
  nodes.forEach(([t, d, tone], i) => {
    const st = i < 2 ? 300 + i * 1500 : (step >= 2 ? g.beatT + 200 + (i - 2) * 1800 : 1e9);
    const e = E(g.runT, st, 800);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 30);
    const x = MARGIN + 40 + i * 440, y = 360, w = 380, h = 220;
    surface(ctx, x, y, w, h, { r: 16 });
    ctx.fillStyle = toneColor(tone); roundRect(ctx, x, y, w, 6, 3); ctx.fill();
    text(ctx, t, x + 28, y + 96, { size: 36, weight: 500, family: FONT_DISPLAY, color: p.ink });
    const ls = wrap(ctx, d, w - 56, { size: 20, weight: 500 });
    ls.forEach((ln, k) => text(ctx, ln, x + 28, y + 140 + k * 28, { size: 20, weight: 500, color: p.ink2 }));
    if (i < 3) arrow(ctx, x + w + 12, y + h / 2, x + w + 48, y + h / 2, clamp01((g.runT - st - 500) / 500), p.ink3, 2.5);
    ctx.restore();
  });
  if (step >= 2) {
    const e = E(g.beatT, 6400, 900);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      text(ctx, 'The event that destroys principal is the same event that reprices the premium.', MARGIN + 40, 700, { size: 38, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
      ctx.restore();
    }
    const e2 = E(g.beatT, 14000, 900);
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2;
      text(ctx, 'It is where the alpha lives — and it is not available on a subscription form.', MARGIN + 40, 760, { size: 28, weight: 500, color: p.ink2 });
      ctx.restore();
    }
  }
}

// ── fundConcentration ───────────────────────────────────────────────────────
export function fundConcentrationScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'Access, not appetite, is the constraint', 'DEDICATED CAT BOND FUNDS · JUNE 2026', g.runT, 40);
  // the gate
  const e0 = E(g.runT, 150, 800);
  if (e0 > 0) {
    ctx.save(); ctx.globalAlpha *= e0;
    label(ctx, 'THE GATE', MARGIN + 40, 300, { size: 15, color: toneColor('ember'), track: 0.2 });
    text(ctx, 'Rule 144A · QIB only · $100m entry ticket', MARGIN + 40, 344, { size: 30, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'Reg S deals, aimed offshore, trade even thinner. Access runs through funds.', MARGIN + 40, 382, { size: 22, color: p.ink2 });
    ctx.restore();
  }
  // concentration bar
  const e = E(g.runT, 5200, 1000);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    const x = MARGIN + 40, y = 470, w = 1100, h = 72;
    label(ctx, '$37.7BN UNDER MANAGEMENT IN DEDICATED CAT BOND FUNDS', x, y - 24, { size: 15, color: p.ink3, track: 0.18 });
    ctx.fillStyle = alpha(p.ink, 0.08); roundRect(ctx, x, y, w, h, 6); ctx.fill();
    const fw = w * 0.75 * easeOutQuart(clamp01((g.runT - 5200) / 1200));
    ctx.fillStyle = toneColor('storm'); roundRect(ctx, x, y, fw, h, 6); ctx.fill();
    text(ctx, 'TOP 10 FUNDS · 75%', x + 24, y + 46, { size: 24, weight: 600, color: alpha(p.paper, 0.95) });
    text(ctx, 'ALL OTHERS · 25%', x + w - 24, y + 46, { size: 20, weight: 600, color: p.ink, align: 'right' });
    ctx.restore();
  }
  const closed: [string, number][] = [['TWELVE CAT BOND', 9200], ['SCHRODER GAIA CAT BOND', 10200]];
  closed.forEach(([name, st], i) => {
    const e = E(g.runT, st, 700);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 20);
    const x = MARGIN + 40, y = 620 + i * 76;
    surface(ctx, x, y, 1100, 60, { r: 10 });
    text(ctx, name, x + 24, y + 39, { size: 24, weight: 600, color: p.ink });
    stampFx(ctx, 'CLOSED', x + 1000, y + 30, 1000, toneColor('ember'), 20);
    ctx.restore();
  });
  const e2 = E(g.runT, 13800, 900);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    const x = MARGIN + 40 + 1100 + 70;
    text(ctx, 'In this market,', x, 500, { size: 32, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'closure is a quality signal.', x, 540, { size: 32, weight: 500, family: FONT_DISPLAY, italic: true, color: toneColor('storm') });
    const ls = wrap(ctx, 'The best managers know that too much capital dilutes the trade.', W - MARGIN - x, { size: 21, weight: 500 });
    ls.forEach((ln, i) => text(ctx, ln, x, 582 + i * 30, { size: 21, weight: 500, color: p.ink2 }));
    ctx.restore();
  }
}

// ── feeTable ────────────────────────────────────────────────────────────────
export function feeTableScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'The same risk, sold at four different prices for touching it', 'THE FEE STACK', g.runT, 40);
  const x = MARGIN + 20, y = 300;
  table(ctx, x, y, W - MARGIN * 2 - 40, {
    head: ['FUND', 'ONGOING', 'LOADS', 'PERFORMANCE FEE', 'ALL-IN'],
    colX: [0, 760, 980, 1180, 1500],
    rowH: 86,
    rows: [
      [{ text: 'Stone Ridge · SRRIX', mono: false, bold: true }, { text: '2.36%', tone: 'ember', bold: true }, { text: '—' }, { text: '—' }, { text: '2.36%', tone: 'ember', bold: true }],
      [{ text: 'GAM Swiss Re Cat Bond UCITS', mono: false }, { text: '1.45%' }, { text: '5% / 3%', tone: 'amber' }, { text: '—' }, { text: '1.45% + loads', tone: 'amber' }],
      [{ text: 'LGT (Lux) I Cat Bond · B', mono: false }, { text: '1.70%' }, { text: '—' }, { text: '10.56% above hurdle', tone: 'amber' }, { text: '1.70% + perf', tone: 'amber' }],
      [{ text: 'Icosa Cat Bond · M', mono: false }, { text: '0.20%', tone: 'glass', bold: true }, { text: '—' }, { text: 'none', tone: 'glass' }, { text: '0.20%', tone: 'glass', bold: true }],
    ],
  }, g.runT, 200, { });
  const e = E(g.runT, 12800, 900);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    text(ctx, 'SRRIX — the interval vehicle your advisor can actually buy on a custodial platform.', MARGIN + 20, 740, { size: 24, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
    ctx.restore();
  }
}

// ── feeEat ──────────────────────────────────────────────────────────────────
export function feeEatScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'What the fee decides', 'AN 8.4% COUPON, BEFORE A SINGLE HURRICANE', g.runT, 40, toneColor('ember'));
  const x = MARGIN + 60, y = 420, w = 1500, h = 96;
  const e = E(g.runT, 200, 1000);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    // the gross coupon bar
    ctx.fillStyle = toneColor('storm'); roundRect(ctx, x, y, w, h, 8); ctx.fill();
    numeral(ctx, '8.4%', x + 28, y + 64, 48, alpha(p.paper, 0.95), 'left', 500);
    label(ctx, 'GROSS COUPON', x + 200, y + 58, { size: 15, color: alpha(p.paper, 0.8), track: 0.18 });
    ctx.restore();
  }
  const e2 = E(g.runT, 4200, 1200);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    const fw = w * (2.36 / 8.4) * easeOutQuart(clamp01((g.runT - 4200) / 1200));
    ctx.fillStyle = toneColor('ember'); roundRect(ctx, x, y + h + 24, fw, h, 8); ctx.fill();
    numeral(ctx, '2.36%', x + fw + 20, y + h + 24 + 64, 44, toneColor('ember'), 'left', 500);
    label(ctx, 'THE FEE · MORE THAN A QUARTER OF THE GROSS', x, y + h + 24 + h + 40, { size: 15, color: p.ink3, track: 0.18 });
    // bracket showing > 1/4
    ctx.strokeStyle = alpha(p.ink, 0.5); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + w * 0.25, y - 30); ctx.lineTo(x + w * 0.25, y - 12); ctx.stroke();
    label(ctx, '¼', x + w * 0.25, y - 40, { size: 14, color: p.ink3, track: 0.1, align: 'center' });
    ctx.restore();
  }
  const e3 = E(g.runT, 8000, 900);
  if (e3 > 0) {
    ctx.save(); ctx.globalAlpha *= e3;
    text(ctx, 'Paid for the tail — or paying for the privilege of standing in it.', MARGIN + 60, 760, { size: 36, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
    ctx.restore();
  }
}

// ── benignYear ──────────────────────────────────────────────────────────────
export function benignYearScene(g: SceneCtx): void {
  const { ctx, s } = g;
  const p = pal();
  const step = (s.step as number) ?? 1;
  sceneTitle(ctx, step === 1 ? 'What a compensated tail looks like when the tail does not show up' : 'The interval wrapper', step === 1 ? 'SRRIX · SEC SHAREHOLDER REPORT' : 'THE RULES RHYME HERE', g.runT, step === 1 ? 40 : g.beatT);
  if (step === 1) {
    const e = E(g.runT, 200, 1000);
    if (e > 0) {
      ctx.save(); ctx.globalAlpha *= e;
      label(ctx, 'TOTAL RETURN · TWELVE MONTHS ENDED 31 OCTOBER 2025', MARGIN + 40, 320, { size: 15, color: p.ink3, track: 0.18 });
      numeral(ctx, '33.00%', MARGIN + 40, 470, 130, toneColor('glass'), 'left', 500);
      tag(ctx, 'BENIGN YEAR', MARGIN + 40, 510, 'glass', 1, 17);
      text(ctx, 'Rising premiums. A quiet loss year.', MARGIN + 40, 600, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
      ctx.restore();
    }
    const e2 = E(g.runT, 7600, 900);
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2;
      text(ctx, 'That figure is real, and it is no run rate.', W - MARGIN - 40, 470, { size: 44, weight: 500, family: FONT_DISPLAY, color: p.ink, align: 'right' });
      ctx.restore();
    }
  } else {
    const items = [['PERIODIC REPURCHASE WINDOWS', 'exit on the fund\'s schedule'], ['PRORATED FILLS', 'not yours'], ['THE SEMI-LIQUID EPISODE', 'watch it before you sign anything']];
    items.forEach(([a, b], i) => {
      const e = E(g.runT, (g.runT - g.beatT) + 200 + i * 1500, 700);
      if (e <= 0) return;
      ctx.save(); ctx.globalAlpha *= e; ctx.translate((1 - e) * 24, 0);
      const x = MARGIN + 40 + i * 560, y = 360, w = 500, h = 220;
      surface(ctx, x, y, w, h, { r: 16 });
      text(ctx, a, x + 28, y + 96, { size: 28, weight: 600, color: p.ink });
      text(ctx, b, x + 28, y + 140, { size: 22, color: p.ink2 });
      ctx.restore();
    });
  }
}

// ── etfCards ────────────────────────────────────────────────────────────────
export function etfCardsScene(g: SceneCtx): void {
  const { ctx } = g;
  const p = pal();
  sceneTitle(ctx, 'The new access story — and the new liquidity question', 'ETF WRAPPERS', g.runT, 40);
  const cards = [
    { name: 'HANetf CATB UCITS ETF', sub: 'EUROPE · ADVISED BY KING RIDGE CAPITAL · LIVE', status: 'LIVE', tone: 'glass', st: 300 },
    { name: 'Brookmont Catastrophic Bond ETF', sub: 'U.S. · TICKER ROAR · PROPOSED FOR NYSE · FEES TBC', status: 'PROPOSED', tone: 'amber', st: 6200 },
  ];
  cards.forEach((c) => {
    const e = E(g.runT, c.st, 800);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha *= e; ctx.translate(0, (1 - e) * 30);
    const x = MARGIN + 40, y = 300, w = 1100, h = 180;
    surface(ctx, x, y, w, h, { r: 16 });
    ctx.fillStyle = toneColor(c.tone); roundRect(ctx, x, y, 6, h, 3); ctx.fill();
    text(ctx, c.name, x + 36, y + 70, { size: 36, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, c.sub, x + 36, y + 112, { size: 17, color: p.ink3, family: FONT_MONO });
    stampFx(ctx, c.status, x + w - 150, y + 90, 1000, toneColor(c.tone), 26);
    ctx.restore();
  });
  const e = E(g.runT, 13000, 900);
  if (e > 0) {
    ctx.save(); ctx.globalAlpha *= e;
    const x = MARGIN + 40 + 1100 + 70;
    const l1 = wrap(ctx, 'Daily liquidity on top of an inherently thin market.', W - MARGIN - x, { size: 30, family: FONT_DISPLAY });
    l1.forEach((ln, i) => text(ctx, ln, x, 370 + i * 38, { size: 30, weight: 500, family: FONT_DISPLAY, color: p.ink }));
    const l2 = wrap(ctx, 'A repricing-and-forced-selling question — not a free lunch.', W - MARGIN - x, { size: 30, family: FONT_DISPLAY });
    l2.forEach((ln, i) => text(ctx, ln, x, 370 + l1.length * 38 + 28 + i * 38, { size: 30, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 }));
    ctx.restore();
  }
  const e2 = E(g.runT, 18000, 900);
  if (e2 > 0) {
    ctx.save(); ctx.globalAlpha *= e2;
    text(ctx, 'The wrapper can be more liquid than the assets — only until everyone tests it at once.', MARGIN + 40, 740, { size: 32, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink });
    ctx.restore();
  }
}
