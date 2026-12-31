/**
 * Text FX — the film's reading layer: open karaoke captions (no pill), the
 * masthead, source citations, the chapter card, the progress rail and the
 * end card. Everything is set in the three house faces and drawn against
 * the register tokens.
 */

import { pal, alpha, W, H, MARGIN, CAPTION_Y, FONT_DISPLAY, FONT_UI, FONT_MONO, setFont, label, text, measure, wrap, rule, surface } from './theme';
import { clamp01, easeOutCubic, easeInOutSine } from './easing';
import { isobarWipe, lightSweep } from './effects';
import { registerNow } from './theme';

export interface CaptionWord { t: number; d: number; w: string }
export interface CaptionLine { start: number; end: number; words: CaptionWord[] }

// ── captions ────────────────────────────────────────────────────────────────
/**
 * Open captions, centred over the bottom scrim. Spoken words in ink, the
 * word being spoken in the chapter accent, the unspoken in ink3 — the
 * karaoke read without a pill behind it.
 */
export function drawCaptions(ctx: CanvasRenderingContext2D, lines: CaptionLine[], t: number, accent: string, mode: 'karaoke' | 'simple' | 'off'): void {
  if (mode === 'off') return;
  const p = pal();
  const line = lines.find((l) => t >= l.start - 120 && t <= l.end + 260);
  if (!line || !line.words.length) return;
  const fadeIn = clamp01((t - line.start + 120) / 180);
  const fadeOut = clamp01((line.end + 260 - t) / 220);
  const a = Math.min(fadeIn, fadeOut);
  if (a <= 0.01) return;
  const size = 38;
  const maxW = 1500;
  setFont(ctx, size, 500);
  // lay words into up to two centred lines
  const rows: CaptionWord[][] = [[]];
  let rowW = 0;
  // a lone space measures 0 in Pango — derive the word gap from a word pair
  const gap = Math.max(4, measure(ctx, 'a a', { size, weight: 500 }) - measure(ctx, 'aa', { size, weight: 500 }));
  for (const w of line.words) {
    const ww = measure(ctx, w.w, { size, weight: 500 });
    if (rowW + gap + ww > maxW && rows[rows.length - 1].length) { rows.push([]); rowW = 0; }
    rows[rows.length - 1].push(w);
    rowW += (rowW ? gap : 0) + ww;
  }
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.textBaseline = 'alphabetic';
  const totalH = rows.length * (size * 1.32);
  let y = CAPTION_Y - (rows.length - 1) * (size * 1.32) + (rows.length > 1 ? 0 : 0);
  void totalH;
  for (const row of rows) {
    let rw = 0;
    for (const w of row) rw += measure(ctx, w.w, { size, weight: 500 }) + (rw ? gap : 0);
    let x = W / 2 - rw / 2;
    for (const w of row) {
      const ww = measure(ctx, w.w, { size, weight: 500 });
      const spoken = t >= w.t;
      const current = t >= w.t && t < w.t + Math.max(140, w.d);
      setFont(ctx, size, mode === 'karaoke' && current ? 600 : 500);
      ctx.fillStyle = mode === 'simple' ? p.ink : current ? accent : spoken ? p.ink : p.ink3;
      ctx.fillText(w.w, x, y);
      x += ww + gap;
    }
    y += size * 1.32;
  }
  ctx.restore();
}

// ── masthead ────────────────────────────────────────────────────────────────
/** Episode mark left, chapter right, one hairline under both. */
export function drawMasthead(ctx: CanvasRenderingContext2D, channelName: string, chapterLabel: string, a = 1): void {
  const p = pal();
  ctx.save();
  ctx.globalAlpha *= a;
  label(ctx, channelName, MARGIN, 62, { size: 17, color: p.ink3, track: 0.22 });
  const cw = label(ctx, chapterLabel, W - MARGIN, 62, { size: 16, color: p.ink3, track: 0.18, family: FONT_MONO, align: 'right' });
  void cw;
  rule(ctx, MARGIN, 84, W - MARGIN * 2, p.hair, 1);
  ctx.restore();
}

/** Right-aligned mono citation above the caption zone. */
export function drawSource(ctx: CanvasRenderingContext2D, source: string | undefined, t: number, beatStart: number): void {
  if (!source) return;
  const p = pal();
  const a = clamp01((t - beatStart - 350) / 500);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  setFont(ctx, 19, 400, FONT_MONO);
  ctx.fillStyle = p.ink3;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(source.toUpperCase(), W - MARGIN, 896);
  ctx.restore();
}

// ── progress rail ───────────────────────────────────────────────────────────
export function drawProgress(ctx: CanvasRenderingContext2D, t: number, durationMs: number, chapters: { startMs: number }[], accent: string): void {
  const p = pal();
  const y = H - 14;
  rule(ctx, MARGIN, y, W - MARGIN * 2, p.hair, 1.5);
  const prog = clamp01(t / durationMs);
  ctx.strokeStyle = alpha(accent, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN, y);
  ctx.lineTo(MARGIN + (W - MARGIN * 2) * prog, y);
  ctx.stroke();
  for (const c of chapters) {
    const x = MARGIN + (W - MARGIN * 2) * clamp01(c.startMs / durationMs);
    ctx.strokeStyle = p.hair2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x, y + 5);
    ctx.stroke();
  }
}

// ── chapter card ────────────────────────────────────────────────────────────
export interface ChapterCardSpec { index: number; numeral: string; title: string; kicker: string; subtitle?: string }

/**
 * The chapter hand-over (~2.6 s): the new register arrives on the card,
 * isobars sweep through, the numeral and title settle, a rule draws on.
 */
export function drawChapterCard(ctx: CanvasRenderingContext2D, spec: ChapterCardSpec, gt: number, dur: number, accent: string): void {
  const p = pal();
  const prog = clamp01(gt / dur);
  // isobar hand-over across the first 45 %
  if (prog < 0.45) isobarWipe(ctx, prog / 0.45, p.ink);
  // giant numeral, ghosted
  const numA = clamp01((gt - 200) / 700) * (1 - easeInOutSine(clamp01((gt - dur + 500) / 500)));
  ctx.save();
  ctx.globalAlpha *= numA * 0.085;
  setFont(ctx, 720, 500, FONT_MONO);
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(spec.numeral, W - MARGIN + 40, H - 120);
  ctx.restore();
  // kicker
  const e = (ms: number) => easeOutCubic(clamp01((gt - ms) / 700));
  ctx.save();
  ctx.globalAlpha *= e(120);
  label(ctx, spec.kicker, MARGIN, 392, { size: 20, color: accent, track: 0.26 });
  ctx.restore();
  // title (up to 2 lines)
  const lines = wrap(ctx, spec.title, 1180, { size: 112, weight: 500, family: FONT_DISPLAY });
  ctx.save();
  ctx.globalAlpha *= e(220);
  ctx.translate(0, (1 - e(220)) * 26);
  let y = 520;
  for (const ln of lines) {
    text(ctx, ln, MARGIN, y, { size: 112, weight: 500, family: FONT_DISPLAY, color: p.ink });
    y += 112;
  }
  ctx.restore();
  // rule
  const rw = 220 * e(520);
  if (rw > 1) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(MARGIN, y - 48 + 46);
    ctx.lineTo(MARGIN + rw, y - 2);
    ctx.stroke();
  }
  if (spec.subtitle) {
    ctx.save();
    ctx.globalAlpha *= e(640);
    text(ctx, spec.subtitle, MARGIN, y + 54, { size: 30, weight: 500, color: p.ink2 });
    ctx.restore();
  }
  lightSweep(ctx, prog, p.ink, 0.08);
}

// ── statement typography (for bigText + host headlines) ────────────────────
export interface HeadlineSpec { kicker?: string; lines: string[]; sub?: string; italic?: boolean; accent?: string }

/**
 * Editorial headline block: kicker, display lines (Newsreader), optional
 * italic epigram, optional sub. Left-aligned at x. Returns the bottom y.
 */
export function headline(ctx: CanvasRenderingContext2D, x: number, y: number, spec: HeadlineSpec, gt: number, size = 86): number {
  const p = pal();
  const accent = spec.accent ?? p.storm;
  let cy = y;
  if (spec.kicker) {
    const a = clamp01((gt - 80) / 500);
    ctx.save();
    ctx.globalAlpha *= a;
    label(ctx, spec.kicker, x, cy, { size: 20, color: accent, track: 0.26 });
    ctx.restore();
    cy += 62;
  }
  spec.lines.forEach((ln, i) => {
    const st = 200 + i * 140;
    const e = easeOutCubic(clamp01((gt - st) / 760));
    if (e <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, e * 1.4);
    ctx.translate(0, (1 - e) * 34);
    const italic = spec.italic || /["“]/.test(ln);
    text(ctx, ln, x, cy, { size, weight: 500, family: FONT_DISPLAY, color: p.ink, italic });
    ctx.restore();
    cy += size * 1.12;
  });
  if (spec.sub) {
    const e = easeOutCubic(clamp01((gt - 200 - spec.lines.length * 140) / 760));
    if (e > 0) {
      ctx.save();
      ctx.globalAlpha *= e;
      ctx.translate(0, (1 - e) * 20);
      const ls = wrap(ctx, spec.sub, 760, { size: 28, weight: 500 });
      for (const ln of ls) {
        text(ctx, ln, x, cy + 18, { size: 28, weight: 500, color: p.ink2 });
        cy += 40;
      }
      ctx.restore();
    }
  }
  return cy;
}

// ── end card ────────────────────────────────────────────────────────────────
export function drawEndCard(ctx: CanvasRenderingContext2D, gt: number, prompts: string[], accent: string): void {
  const p = pal();
  const e = easeOutCubic(clamp01((gt - 300) / 900));
  ctx.save();
  ctx.globalAlpha *= e;
  ctx.translate(0, (1 - e) * 24);
  label(ctx, 'Two things worth arguing about', MARGIN, 232, { size: 20, color: accent, track: 0.26 });
  let y = 330;
  prompts.forEach((pr, i) => {
    surface(ctx, MARGIN + i * 860, y - 52, 820, 250, { r: 22 });
    setFont(ctx, 22, 500, FONT_MONO);
    ctx.fillStyle = accent;
    ctx.fillText(`0${i + 1}`, MARGIN + i * 860 + 40, y + 2);
    const ls = wrap(ctx, pr, 740, { size: 30, weight: 500 });
    ls.slice(0, 5).forEach((ln, j) => text(ctx, ln, MARGIN + i * 860 + 40, y + 56 + j * 44, { size: 30, weight: 500, color: p.ink }));
  });
  ctx.restore();
}

export { registerNow };
