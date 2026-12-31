/**
 * Data primitives — the editorial furniture every scene composes from:
 * stat cards, tables, bar and line charts, flow boxes, document pages,
 * tags and the Atlantic track map. All draw against register tokens and
 * animate as pure functions of (t, start).
 */

import { pal, alpha, surface, roundRect, rule, label, text, measure, setFont, wrap, FONT_MONO, FONT_UI, FONT_DISPLAY, toneColor, toneSoft, mix } from './theme';
import { clamp01, easeOutCubic, easeOutQuart, easeInOutSine, hash01 } from './easing';
import { arrow, ringBurst, clipReveal, radarReveal, stamp } from './effects';

const E = (t: number, start: number, dur = 700) => easeOutCubic(clamp01((t - start) / dur));

// ── numerals ────────────────────────────────────────────────────────────────
export function numeral(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', weight: 500 | 600 = 500): number {
  ctx.font = `${weight} ${size}px ${FONT_MONO}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  return ctx.measureText(str).width;
}

export function tag(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, tone: string, a = 1, size = 17): number {
  const p = pal();
  setFont(ctx, size, 600, FONT_UI);
  const w = ctx.measureText(str.toUpperCase()).width + 28;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = toneSoft(tone);
  roundRect(ctx, x, y, w, size + 16, 4);
  ctx.fill();
  ctx.strokeStyle = alpha(toneColor(tone), 0.55);
  ctx.lineWidth = 1.2;
  roundRect(ctx, x, y, w, size + 16, 4);
  ctx.stroke();
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str.toUpperCase(), x + 14, y + size / 2 + 9);
  ctx.restore();
  return w;
}

// ── stat card ───────────────────────────────────────────────────────────────
export interface StatSpec { big: string; label: string; tone?: string; stamp?: string; stampTone?: string; note?: string; countFrom?: number; numFmt?: (v: number) => string }
export function statCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, s: StatSpec, t: number, start: number, accent: string): void {
  const p = pal();
  const e = E(t, start, 640);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, e * 1.5);
  ctx.translate(0, (1 - easeOutQuart(clamp01((t - start) / 640))) * 36);
  const lift = s.stamp && t > start + 900 ? 0 : 0;
  surface(ctx, x, y + lift, w, h, { r: 20 });
  const tone = toneColor(s.tone);
  ctx.fillStyle = tone;
  roundRect(ctx, x, y + lift, 6, h, 3);
  ctx.fill();
  const bigSize = Math.min(92, (w - 60) / Math.max(3, s.big.length) * 1.55);
  const v = s.countFrom !== undefined ? s.countFrom * E(t, start + 200, 1100) : 1;
  const str = s.numFmt ? s.numFmt(v) : s.big;
  numeral(ctx, str, x + 36, y + lift + h * 0.52, bigSize, s.tone ? tone : p.ink, 'left', 500);
  setFont(ctx, 24, 500, FONT_UI);
  ctx.fillStyle = p.ink2;
  ctx.textAlign = 'left';
  const ls = wrap(ctx, s.label, w - 72, { size: 24, weight: 500 });
  ls.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, x + 36, y + lift + h * 0.52 + 44 + i * 30));
  if (s.note) {
    setFont(ctx, 17, 400, FONT_MONO);
    ctx.fillStyle = p.ink3;
    ctx.fillText(s.note.toUpperCase(), x + 36, y + lift + h - 22);
  }
  if (s.stamp && t > start + 900) {
    stamp(ctx, s.stamp, x + w - 118, y + lift + 54, t - start - 900, toneColor(s.stampTone ?? s.tone ?? 'ember'), 22);
  }
  ctx.restore();
  void accent;
}

// ── table ───────────────────────────────────────────────────────────────────
export interface Cell { text: string; tone?: string; highlight?: boolean; mono?: boolean; bold?: boolean; strike?: boolean }
export interface TableSpec {
  head: string[];
  rows: Cell[][];
  colX: number[];            // relative x of each column's left edge
  rowH?: number;
  highlightRow?: number;     // index of an amber-highlighted row
  strikeRow?: number;
}
/** Editorial table: tracked heads, hairlines, staggered row reveal. */
export function table(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, spec: TableSpec, t: number, start: number, o: { rowOffset?: (r: number) => { dx: number; a: number }; headRule?: boolean } = {}): number {
  const p = pal();
  const rowH = spec.rowH ?? 64;
  const e = E(t, start, 500);
  ctx.save();
  ctx.globalAlpha *= e;
  // heads
  spec.head.forEach((h, i) => {
    label(ctx, h, x + spec.colX[i], y, { size: 17, color: p.ink3, track: 0.18 });
  });
  rule(ctx, x, y + 16, w, p.hair2, 1.5);
  let ry = y + 16;
  spec.rows.forEach((row, ri) => {
    const re = E(t, start + 220 + ri * 130, 520);
    if (re <= 0) return;
    const off = o.rowOffset ? o.rowOffset(ri) : { dx: 0, a: 1 };
    ctx.save();
    ctx.globalAlpha *= re * off.a;
    ctx.translate((1 - re) * 18 + off.dx, 0);
    const hl = spec.highlightRow === ri || spec.strikeRow === ri;
    if (hl) {
      ctx.fillStyle = alpha(p.amber, spec.strikeRow === ri ? 0.12 : 0.22);
      roundRect(ctx, x - 14, ry + 4, w + 28, rowH, 6);
      ctx.fill();
    }
    row.forEach((c, ci) => {
      const col = c.tone ? toneColor(c.tone) : (c.bold ? p.ink : p.ink2);
      if (c.highlight) {
        setFont(ctx, 26, 500, c.mono === false ? FONT_UI : FONT_MONO);
        const tw = ctx.measureText(c.text).width;
        ctx.fillStyle = alpha(p.amber, 0.55);
        roundRect(ctx, x + spec.colX[ci] - 8, ry + 14, tw + 16, rowH - 8, 4);
        ctx.fill();
      }
      if (c.mono !== false) numeral(ctx, c.text, x + spec.colX[ci], ry + rowH * 0.72, 26, col, 'left', c.bold ? 600 : 500);
      else text(ctx, c.text, x + spec.colX[ci], ry + rowH * 0.72, { size: 26, weight: c.bold ? 600 : 500, color: col });
      if (c.strike) {
        const tw = measure(ctx, c.text, { size: 26, family: FONT_MONO });
        ctx.strokeStyle = col; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x + spec.colX[ci] - 4, ry + rowH * 0.62); ctx.lineTo(x + spec.colX[ci] + tw + 4, ry + rowH * 0.62); ctx.stroke();
      }
    });
    rule(ctx, x, ry + rowH, w, p.hair, 1);
    ctx.restore();
    ry += rowH;
  });
  ctx.restore();
  return ry;
}

// ── bars ────────────────────────────────────────────────────────────────────
export interface BarSpec { label: string; value: number; max: number; tone?: string; fmt?: (v: number) => string; note?: string }
export function barChart(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bars: BarSpec[], t: number, start: number, o: { baseline?: boolean; valueSize?: number } = {}): void {
  const p = pal();
  const n = bars.length;
  const slot = w / n;
  const bw = Math.min(150, slot * 0.52);
  const baseY = y + h;
  if (o.baseline !== false) rule(ctx, x, baseY, w, p.hair2, 1.5);
  bars.forEach((b, i) => {
    const e = easeOutQuart(clamp01((t - start - i * 160) / 1100));
    if (e <= 0) return;
    const bh = (b.value / b.max) * (h - 70) * e;
    const bx = x + slot * i + (slot - bw) / 2;
    const tone = toneColor(b.tone ?? 'storm');
    const g = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
    g.addColorStop(0, tone);
    g.addColorStop(1, mix(tone.startsWith('rgb') ? '#1E5F8F' : tone, p.paper, 0.18));
    ctx.fillStyle = g;
    roundRect(ctx, bx, baseY - bh, bw, bh, 4);
    ctx.fill();
    const v = b.fmt ? b.fmt(b.value * e) : `${Math.round(b.value * e)}`;
    numeral(ctx, v, bx + bw / 2, baseY - bh - 18, o.valueSize ?? 40, b.tone ? tone : p.ink, 'center', 500);
    label(ctx, b.label, bx + bw / 2, baseY + 36, { size: 18, color: p.ink2, track: 0.12, align: 'center' });
    if (b.note) text(ctx, b.note, bx + bw / 2, baseY + 66, { size: 20, color: p.ink3, align: 'center' });
  });
}

// ── lines ───────────────────────────────────────────────────────────────────
export interface Series { pts: [number, number][]; tone?: string; label?: string; dashed?: boolean; width?: number }
export interface LineSpec {
  series: Series[];
  xLabels?: string[];
  yMin?: number; yMax?: number;
  /** shade between series a and b (indices) — "the cushion" */
  band?: [number, number]; bandLabel?: string;
  markers?: { x: number; label: string; tone?: string }[];
  horizon?: { y: number; label: string; tone?: string };
}
export function lineChart(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, spec: LineSpec, t: number, start: number): void {
  const p = pal();
  const yMin = spec.yMin ?? 0, yMax = spec.yMax ?? 1;
  const X = (vx: number) => x + vx * w;
  const Y = (vy: number) => y + h - ((vy - yMin) / (yMax - yMin)) * h;
  // gridlines
  ctx.save();
  for (let i = 0; i <= 4; i++) {
    const gy = y + (h / 4) * i;
    rule(ctx, x, gy, w, p.hair, 1);
  }
  if (spec.xLabels) spec.xLabels.forEach((l, i) => label(ctx, l, X(i / (spec.xLabels!.length - 1)), y + h + 34, { size: 16, color: p.ink3, track: 0.12, align: i === 0 ? 'left' : i === spec.xLabels!.length - 1 ? 'right' : 'center' }));
  if (spec.horizon) {
    const hy = Y(spec.horizon.y);
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = alpha(toneColor(spec.horizon.tone ?? 'ember'), 0.7);
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x + w, hy); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, spec.horizon.label, x + w, hy - 12, { size: 16, color: toneColor(spec.horizon.tone ?? 'ember'), track: 0.16, align: 'right' });
  }
  const prog = easeInOutSine(clamp01((t - start) / 1600));
  const path = (s: Series) => {
    ctx.beginPath();
    const n = s.pts.length;
    const upto = Math.max(1, Math.floor(n * prog));
    for (let i = 0; i < upto; i++) {
      const [vx, vy] = s.pts[i];
      if (i === 0) ctx.moveTo(X(vx), Y(vy));
      else {
        const [px, py] = s.pts[i - 1];
        const cx = (X(px) + X(vx)) / 2;
        ctx.bezierCurveTo(cx, Y(py), cx, Y(vy), X(vx), Y(vy));
      }
    }
  };
  // band
  if (spec.band) {
    const a = spec.series[spec.band![0]], b = spec.series[spec.band![1]];
    const n = Math.max(1, Math.floor(a.pts.length * prog));
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const [vx, vy] = a.pts[i]; if (i === 0) ctx.moveTo(X(vx), Y(vy)); else ctx.lineTo(X(vx), Y(vy)); }
    for (let i = n - 1; i >= 0; i--) { const [vx, vy] = b.pts[i]; ctx.lineTo(X(vx), Y(vy)); }
    ctx.closePath();
    ctx.fillStyle = alpha(p.amber, 0.16 + 0.12 * registerK());
    ctx.fill();
  }
  spec.series.forEach((s) => {
    path(s);
    ctx.strokeStyle = toneColor(s.tone ?? 'storm');
    ctx.lineWidth = s.width ?? 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (s.dashed) ctx.setLineDash([10, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    // end dot + label
    const n = Math.max(1, Math.floor(s.pts.length * prog));
    const [lx, ly] = s.pts[n - 1];
    ctx.fillStyle = toneColor(s.tone ?? 'storm');
    ctx.beginPath(); ctx.arc(X(lx), Y(ly), 6, 0, Math.PI * 2); ctx.fill();
    if (s.label && prog > 0.9) text(ctx, s.label, X(lx) - 12, Y(ly) - 18, { size: 22, weight: 600, color: toneColor(s.tone ?? 'storm'), align: 'right' });
  });
  if (spec.bandLabel && prog > 0.6) {
    const a = spec.series[spec.band![0]], b = spec.series[spec.band![1]];
    const i = Math.floor(a.pts.length * 0.5);
    text(ctx, spec.bandLabel, X(a.pts[i][0]), (Y(a.pts[i][1]) + Y(b.pts[i][1])) / 2 + 8, { size: 24, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink, align: 'center', alpha: clamp01((prog - 0.6) / 0.3) });
  }
  spec.markers?.forEach((m) => {
    const mp = clamp01((t - start - 1400) / 500);
    if (mp <= 0) return;
    ctx.save();
    ctx.globalAlpha *= mp;
    ctx.strokeStyle = alpha(toneColor(m.tone ?? 'storm'), 0.5);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(X(m.x), y); ctx.lineTo(X(m.x), y + h); ctx.stroke();
    label(ctx, m.label, X(m.x), y - 14, { size: 16, color: toneColor(m.tone ?? 'storm'), track: 0.14 });
    ctx.restore();
  });
  ctx.restore();
}
function registerK(): number { return pal().ink.startsWith('rgb(234') ? 1 : 0; }

// ── flow boxes ──────────────────────────────────────────────────────────────
export interface FlowBox { title: string; sub?: string; tone?: string }
export function flowRow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, boxes: FlowBox[], t: number, start: number, o: { arrows?: ('right' | 'left' | 'both')[]; arrowLabels?: string[]; gap?: number } = {}): void {
  const p = pal();
  const gap = o.gap ?? 92;
  const n = boxes.length;
  const bw = (w - gap * (n - 1)) / n;
  boxes.forEach((b, i) => {
    const e = E(t, start + i * 260, 700);
    if (e <= 0) return;
    const bx = x + i * (bw + gap);
    ctx.save();
    ctx.globalAlpha *= e;
    ctx.translate(0, (1 - e) * 30);
    const tone = toneColor(b.tone ?? 'storm');
    surface(ctx, bx, y, bw, h, { r: 16 });
    ctx.fillStyle = tone;
    roundRect(ctx, bx, y, bw, 5, 2);
    ctx.fill();
    text(ctx, b.title, bx + 24, y + h / 2 + 2, { size: 28, weight: 600, color: p.ink });
    if (b.sub) text(ctx, b.sub, bx + 24, y + h / 2 + 36, { size: 19, color: p.ink3, family: FONT_MONO });
    ctx.restore();
    if (i < n - 1) {
      const dir = o.arrows?.[i] ?? 'right';
      const ax0 = bx + bw + 14, ax1 = bx + bw + gap - 14, ay = y + h / 2;
      const ap = clamp01((t - start - 400 - i * 260) / 600);
      if (dir !== 'left') arrow(ctx, ax0, ay - 8, ax1, ay - 8, ap, toneColor('storm'), 2.5);
      if (dir !== 'right') arrow(ctx, ax1, ay + 10, ax0, ay + 10, ap, toneColor('ember'), 2.5);
      if (o.arrowLabels?.[i] && ap > 0.8) text(ctx, o.arrowLabels[i], (ax0 + ax1) / 2, ay - (dir === 'both' ? 24 : 22), { size: 14, color: p.ink3, family: FONT_MONO, align: 'center' });
    }
  });
}

// ── document page ───────────────────────────────────────────────────────────
export interface DocSpec { header: string; meta?: string; lines: string[]; highlight?: number; quote?: string; stamp?: string; stampTone?: string; redact?: number }
/** A filing page: header, ruled body lines, one amber-highlighted sentence. */
export function document(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, spec: DocSpec, t: number, start: number): void {
  const p = pal();
  const e = E(t, start, 800);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 40);
  surface(ctx, x, y, w, h, { r: 6 });
  // paper texture edge
  ctx.fillStyle = alpha(p.ink, 0.04);
  ctx.fillRect(x + w - 1, y + 6, 1, h - 12);
  label(ctx, spec.header, x + 56, y + 64, { size: 16, color: p.ink3, track: 0.18, family: FONT_MONO });
  if (spec.meta) label(ctx, spec.meta, x + w - 56, y + 64, { size: 16, color: p.ink3, track: 0.18, family: FONT_MONO, align: 'right' });
  rule(ctx, x + 56, y + 84, w - 112, p.hair2, 1.5);
  let ly = y + 140;
  const bodySize = 25;
  spec.lines.forEach((ln, i) => {
    const le = E(t, start + 200 + i * 110, 500);
    if (le <= 0) return;
    ctx.save();
    ctx.globalAlpha *= le;
    const ls = wrap(ctx, ln, w - 112, { size: bodySize, weight: 500, family: FONT_DISPLAY });
    const isHl = spec.highlight === i;
    if (isHl) {
      const hp = clamp01((t - start - 600 - i * 110) / 700);
      if (hp > 0) {
        ctx.fillStyle = alpha(p.amber, 0.38);
        let yy = ly - bodySize;
        for (const l of ls) {
          const lw = measure(ctx, l, { size: bodySize, family: FONT_DISPLAY });
          roundRect(ctx, x + 44, yy - 4, (lw + 24) * easeInOutSine(hp), bodySize + 12, 3);
          ctx.fill();
          yy += bodySize * 1.4;
        }
      }
    }
    for (const l of ls) {
      text(ctx, l, x + 56, ly, { size: bodySize, weight: isHl ? 600 : 500, family: FONT_DISPLAY, color: isHl ? p.ink : p.ink2 });
      ly += bodySize * 1.4;
    }
    ly += 14;
    ctx.restore();
  });
  if (spec.stamp && t > start + 1500) stamp(ctx, spec.stamp, x + w - 160, y + h - 90, t - start - 1500, toneColor(spec.stampTone ?? 'ember'), 30);
  ctx.restore();
}

// ── verdict card (bond + outcome) ───────────────────────────────────────────
export function verdictCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, v: { name: string; sub: string; verdict: string; tone: string; note?: string }, t: number, start: number): void {
  const p = pal();
  const e = E(t, start, 600);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 30);
  surface(ctx, x, y, w, h, { r: 16 });
  text(ctx, v.name, x + 26, y + 52, { size: 27, weight: 600, color: p.ink });
  text(ctx, v.sub, x + 26, y + 84, { size: 18, color: p.ink3, family: FONT_MONO });
  if (v.note) text(ctx, v.note, x + 26, y + h - 28, { size: 18, color: p.ink3 });
  if (t > start + 700) {
    ringBurst(ctx, x + w - 110, y + h / 2 - 4, t - start - 700, toneColor(v.tone), 160, 1);
    stamp(ctx, v.verdict, x + w - 112, y + h / 2 - 4, t - start - 700, toneColor(v.tone), 30);
  }
  ctx.restore();
}

// ── Atlantic season map ─────────────────────────────────────────────────────
/** A stylised Gulf + Atlantic basin with sparse storm tracks. */
export function seasonMap(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tracks: { pts: [number, number][]; tone?: string; label?: string }[], t: number, start: number, labelStr: string): void {
  const p = pal();
  const e = E(t, start, 700);
  if (e <= 0) return;
  ctx.save();
  ctx.globalAlpha *= e;
  surface(ctx, x, y, w, h, { r: 16, fill: alpha(p.storm, 0.08), border: true });
  // graticule
  ctx.strokeStyle = p.hair;
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + (w / 6) * i, y); ctx.lineTo(x + (w / 6) * i, y + h); ctx.stroke(); }
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, y + (h / 4) * i); ctx.lineTo(x + w, y + (h / 4) * i); ctx.stroke(); }
  // coastline (Gulf + US east coast), stylised
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.08);
  ctx.bezierCurveTo(x + w * 0.18, y + h * 0.10, x + w * 0.22, y + h * 0.30, x + w * 0.33, y + h * 0.36);
  ctx.bezierCurveTo(x + w * 0.40, y + h * 0.40, x + w * 0.42, y + h * 0.56, x + w * 0.50, y + h * 0.60);
  ctx.bezierCurveTo(x + w * 0.58, y + h * 0.64, x + w * 0.56, y + h * 0.76, x + w * 0.66, y + h * 0.80);
  ctx.bezierCurveTo(x + w * 0.72, y + h * 0.83, x + w * 0.78, y + h * 0.70, x + w * 0.84, y + h * 0.62);
  ctx.lineTo(x + w, y + h * 0.58);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = alpha(p.ink, 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(p.ink, 0.35);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // tracks
  const prog = easeInOutSine(clamp01((t - start - 500) / 1800));
  tracks.forEach((tr, i) => {
    const n = Math.max(1, Math.floor(tr.pts.length * prog));
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const [ux, uy] = tr.pts[k];
      const px = x + w * ux, py = y + h * uy;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = alpha(toneColor(tr.tone ?? 'ember'), 0.9);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (prog > 0.95 && tr.label) text(ctx, tr.label, x + w * tr.pts[tr.pts.length - 1][0] + 10, y + h * tr.pts[tr.pts.length - 1][1] - 8, { size: 18, color: p.ink2, family: FONT_MONO });
    void i;
  });
  label(ctx, labelStr, x + 20, y + h - 20, { size: 16, color: p.ink3, track: 0.18, family: FONT_MONO });
  ctx.restore();
}

export { radarReveal, clipReveal, ringBurst };
