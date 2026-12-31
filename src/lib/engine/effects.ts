/**
 * VFX — the Storm Register's motion vocabulary.
 *
 * Meteorological language instead of the previous film's gold wipes and
 * K-glyphs: isobar fields breathe in the background, pressure washes
 * drift, rain arrives with the storm register, data lands under a radar
 * reveal, impacts ring outward, and chapters hand over through an
 * isobar sweep. Everything is a pure function of time — scrub-safe.
 */

import { W, H, pal, alpha, roundRect, registerNow } from './theme';
import { clamp01, easeOutCubic, easeInOutSine, easeOutQuart, hash01 } from './easing';

// ── background planes ───────────────────────────────────────────────────────

/** Two large soft pressure washes drifting on a slow clock. */
export function pressureWash(ctx: CanvasRenderingContext2D, t: number, accent: string, strength = 1): void {
  const p = pal();
  const a = (0.16 + 0.1 * registerNow()) * strength;
  const x1 = W * 0.78 + Math.sin(t / 17000) * 120;
  const y1 = H * 0.22 + Math.cos(t / 21000) * 60;
  const g1 = ctx.createRadialGradient(x1, y1, 0, x1, y1, 760);
  g1.addColorStop(0, alpha(accent, a));
  g1.addColorStop(1, alpha(accent, 0));
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);
  const x2 = W * 0.14 + Math.cos(t / 19000) * 90;
  const y2 = H * 0.86;
  const g2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, 680);
  g2.addColorStop(0, alpha(p.storm, a * 0.55));
  g2.addColorStop(1, alpha(p.storm, 0));
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);
}

/**
 * ISOBAR FIELD — the film's signature background. Concentric, slightly
 * distorted pressure rings around a drifting centre, drawn as hairlines.
 * Reads as a weather chart at whisper strength; never competes with content.
 */
export function isobarField(ctx: CanvasRenderingContext2D, t: number, strength = 1): void {
  const p = pal();
  const cx = W * 0.74 + Math.sin(t / 26000) * 140;
  const cy = H * 0.36 + Math.cos(t / 31000) * 70;
  ctx.save();
  ctx.lineWidth = 1.2;
  const rings = 13;
  for (let i = 0; i < rings; i++) {
    const r = 120 + i * 118 + Math.sin(t / 9000 + i * 0.6) * 10;
    ctx.strokeStyle = alpha(p.ink, (0.085 - i * 0.0035) * strength);
    ctx.beginPath();
    const N = 72;
    for (let k = 0; k <= N; k++) {
      const th = (k / N) * Math.PI * 2;
      const wob = 1 + 0.07 * Math.sin(3 * th + t / 7000 + i * 0.35) + 0.045 * Math.cos(5 * th - t / 11000);
      const x = cx + Math.cos(th) * r * wob * 1.55;
      const y = cy + Math.sin(th) * r * wob;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/** Diagonal rain hairlines — only visible in the storm register. */
export function rain(ctx: CanvasRenderingContext2D, t: number, k: number): void {
  if (k < 0.03) return;
  const p = pal();
  ctx.save();
  ctx.strokeStyle = alpha(p.ink, 0.09 * k);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const seed = hash01(i * 7 + 3);
    const speed = 1400 + seed * 900;
    const x0 = ((hash01(i * 13 + 1) * W * 1.3 + t * 0.12) % (W * 1.3)) - W * 0.15;
    const y = ((seed * H + t * speed * 0.001 * 1.0) % (H + 200)) - 100;
    const len = 60 + hash01(i * 5) * 90;
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 - len * 0.18, y + len);
  }
  ctx.stroke();
  ctx.restore();
}

// ── film finish ─────────────────────────────────────────────────────────────
let grainTile: CanvasImageSource | null = null;
let grainKey = '';
/** Fine film grain, re-seeded every 3 frames so it shimmers rather than crawls. */
export function grain(ctx: CanvasRenderingContext2D, t: number, strength = 1): void {
  const frame = Math.floor(t / 100);
  const key = `${frame % 4}`;
  const make = (globalThis as any).document?.createElement?.('canvas');
  if (!make) return;
  if (!grainTile || grainKey !== key) {
    const c = make; c.width = 256; c.height = 256;
    const g = c.getContext('2d')!;
    const img = g.createImageData(256, 256);
    let s = 1234 + Number(key) * 7919;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = (s >>> 24) & 255;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grainTile = c as unknown as CanvasImageSource;
    grainKey = key;
  }
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.07 * strength;
  const pat = ctx.createPattern(grainTile, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export function vignette(ctx: CanvasRenderingContext2D, k: number): void {
  const p = pal();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.98);
  g.addColorStop(0, alpha(p.paper, 0));
  g.addColorStop(1, alpha(p.paper2, 0.35 + 0.4 * k));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// ── reveals ─────────────────────────────────────────────────────────────────
export type RevealDir = 'up' | 'down' | 'left' | 'right' | 'grow';

/** Rise + fade entrance. Returns {dy, a, s}. */
export function rise(t: number, start: number, dur = 620, dist = 34): { dy: number; a: number; s: number } {
  const p = clamp01((t - start) / dur);
  const e = easeOutQuart(p);
  return { dy: (1 - e) * dist, a: easeInOutSine(p), s: 0.965 + 0.035 * e };
}

/** A horizontal draw-on progress with a soft head. */
export function drawOn(t: number, start: number, dur = 900): number {
  return easeOutCubic(clamp01((t - start) / dur));
}

/**
 * Clip-reveal. Returns true when a clip was set (caller restores). p is
 * 0..1 of the reveal; the window grows from the `dir` edge.
 */
export function clipReveal(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, p: number, dir: RevealDir): boolean {
  if (p >= 1) return false;
  const e = easeOutCubic(clamp01(p));
  ctx.beginPath();
  if (dir === 'left') ctx.rect(x, y, w * e, h);
  else if (dir === 'right') ctx.rect(x + w * (1 - e), y, w * e, h);
  else if (dir === 'down') ctx.rect(x, y, w, h * e);
  else if (dir === 'up') ctx.rect(x, y + h * (1 - e), w, h * e);
  else { const s = 0.9 + 0.1 * e; ctx.rect(x + w / 2 - (w * s) / 2, y + h / 2 - (h * s) / 2, w * s, h * s); }
  ctx.clip();
  return true;
}

/** Radar reveal mask: a sector sweeping clockwise from 12 o'clock. */
export function radarReveal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, p: number): boolean {
  if (p >= 1) return false;
  const e = easeOutCubic(clamp01(p));
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e);
  ctx.closePath();
  ctx.clip();
  return true;
}

// ── impacts ─────────────────────────────────────────────────────────────────
/** Shockwave rings expanding from a point. age in ms since impact. */
export function ringBurst(ctx: CanvasRenderingContext2D, cx: number, cy: number, age: number, color: string, maxR = 260, rings = 2): void {
  if (age < 0 || age > 900) return;
  for (let i = 0; i < rings; i++) {
    const a0 = i * 110;
    const p = clamp01((age - a0) / (900 - a0));
    if (p <= 0 || p >= 1) continue;
    const e = easeOutCubic(p);
    ctx.strokeStyle = alpha(color, (1 - p) * 0.55);
    ctx.lineWidth = 3 * (1 - p) + 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * e, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Chapter hand-over: curved isobars sweep across, carrying the new register. */
export function isobarWipe(ctx: CanvasRenderingContext2D, p: number, color: string): void {
  const e = easeInOutSine(clamp01(p));
  const edge = -400 + (W + 800) * e;
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const off = i * 46;
    ctx.strokeStyle = alpha(color, 0.22 - i * 0.025);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let y = -20; y <= H + 20; y += 24) {
      const x = edge - off + Math.sin(y / 160 + i * 0.7 + p * 2) * 40;
      if (y === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A soft diagonal light band passing across the frame (0..1). */
export function lightSweep(ctx: CanvasRenderingContext2D, p: number, color: string, strength = 0.22): void {
  if (p <= 0 || p >= 1) return;
  const e = easeInOutSine(p);
  const x = -600 + (W + 1200) * e;
  const g = ctx.createLinearGradient(x - 300, 0, x + 300, H * 0.35);
  g.addColorStop(0, alpha(color, 0));
  g.addColorStop(0.5, alpha(color, strength * Math.sin(Math.PI * p)));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Landing stamp: scale 1.35 → 1 with a two-frame squash. */
export function stamp(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, age: number, color: string, size = 40): void {
  const p = clamp01(age / 360);
  if (age < 0) return;
  const e = easeOutCubic(p);
  const s = 1.4 - 0.4 * e;
  const squash = age < 140 ? 1 - 0.08 * Math.sin((age / 140) * Math.PI) : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s * squash);
  ctx.globalAlpha *= Math.min(1, age / 120 + 0.2);
  ctx.font = `600 ${size}px "DM Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + size * 1.4;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ctx, -w / 2, -size * 0.75, w, size * 1.5, 6);
  ctx.stroke();
  ctx.fillStyle = alpha(color, 0.08);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(str, 0, 2);
  ctx.restore();
}

/** Count-up numeral with tabular mono figures. */
export function countUp(t: number, start: number, dur: number, to: number, fmt: (v: number) => string): string {
  const p = easeOutCubic(clamp01((t - start) / dur));
  return fmt(to * p);
}

/** Arrow with a draw-on progress. */
export function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, p: number, color: string, lw = 3): void {
  if (p <= 0) return;
  const e = easeOutCubic(clamp01(p));
  const xe = x1 + (x2 - x1) * e, ye = y1 + (y2 - y1) * e;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(xe, ye);
  ctx.stroke();
  if (p > 0.82) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const hs = 9 + lw;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.45) * hs, y2 - Math.sin(ang - 0.45) * hs);
    ctx.lineTo(x2 - Math.cos(ang + 0.45) * hs, y2 - Math.sin(ang + 0.45) * hs);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Soft drop shadow under a figure (elliptical, radial gradient). */
export function groundShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a = 0.32): void {
  const p = pal();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, alpha(p.ink, a));
  g.addColorStop(0.6, alpha(p.ink, a * 0.4));
  g.addColorStop(1, alpha(p.ink, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
