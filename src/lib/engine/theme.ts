/**
 * STORM REGISTER — the design system for "The Illusion of Safety".
 *
 * A catastrophe bond sits where meteorology meets contract law, so the
 * film lives in two registers that the story moves between:
 *
 *   DAY   — "Limestone": warm ivory paper, blue-black ink, storm-water
 *           blue, a single ember accent. The editorial calm of a Lloyd's
 *           briefing document.
 *   STORM — "Gulf at night": a deep, saturated sea-green (never black,
 *           never the old film's gray-navy) with porcelain ink, radar
 *           cyan and hot ember. The risk acts darken into it.
 *
 * Every scene draws against TOKENS, never literals, so the whole frame
 * re-lights as the register crossfades. `setRegister(k)` sets the blend
 * (0 = day, 1 = storm) once per frame; `pal()` returns the blended set.
 *
 * Typography: Newsreader (display serif), Manrope (UI sans), DM Mono
 * (numerals, citations, chapter indices) — a different identity from the
 * previous film's Fraunces / Inter.
 */

import { clamp01, easeInOutSine } from './easing';

// ── registers ───────────────────────────────────────────────────────────────
interface Tokens {
  paper: string; paper2: string; surface: string; surface2: string;
  ink: string; ink2: string; ink3: string;
  storm: string; stormDeep: string; ember: string; glass: string; amber: string;
  glassSoft: string; emberSoft: string; amberSoft: string; stormSoft: string;
  shadow: string; scrim: string; hair: string; hair2: string;
}

const DAY: Tokens = {
  paper: '#F4EFE6', paper2: '#E7DFD0', surface: '#FDFBF7', surface2: '#F0EAE0',
  ink: '#15222E', ink2: '#46545F', ink3: '#8B96A0',
  storm: '#1E5F8F', stormDeep: '#123F66', ember: '#DE4F28', glass: '#1B9A85', amber: '#E9A82E',
  glassSoft: '#CDEDE5', emberSoft: '#F7D8CC', amberSoft: '#FBE6B8', stormSoft: '#D3E4F0',
  shadow: 'rgba(21,34,46,0.16)', scrim: 'rgba(244,239,230,1)', hair: 'rgba(21,34,46,0.14)', hair2: 'rgba(21,34,46,0.34)',
};

const STORM: Tokens = {
  paper: '#06262D', paper2: '#0A3941', surface: '#0D3B45', surface2: '#0A323B',
  ink: '#EAF2F0', ink2: '#B3C7C8', ink3: '#6E8A8E',
  storm: '#5CC8E8', stormDeep: '#2A8FB5', ember: '#FF7446', glass: '#43D1B4', amber: '#FFC453',
  glassSoft: '#124A44', emberSoft: '#4A2A22', amberSoft: '#4A3A18', stormSoft: '#103F52',
  shadow: 'rgba(0,8,12,0.5)', scrim: 'rgba(6,38,45,1)', hair: 'rgba(234,242,240,0.16)', hair2: 'rgba(234,242,240,0.42)',
};

let regK = 0;
let cache: Tokens | null = null;
let cacheK = -1;

/** 0 = full day, 1 = full storm. Called once per frame by the director. */
export function setRegister(k: number): void {
  regK = clamp01(k);
}
export function registerNow(): number { return regK; }

function lerpHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function lerpRgba(a: string, b: string, t: number): string {
  const ra = a.match(/[\d.]+/g)!.map(Number), rb = b.match(/[\d.]+/g)!.map(Number);
  const m = (i: number) => ra[i] + (rb[i] - ra[i]) * t;
  return `rgba(${Math.round(m(0))},${Math.round(m(1))},${Math.round(m(2))},${m(3).toFixed(3)})`;
}

/** The blended token set for the current register. Cached per 1/256 step. */
export function pal(): Tokens {
  const q = Math.round(regK * 256) / 256;
  if (cache && cacheK === q) return cache;
  const t = easeInOutSine(q);
  const out: Record<string, string> = {};
  (Object.keys(DAY) as (keyof Tokens)[]).forEach((k) => {
    const a = DAY[k], b = STORM[k];
    out[k] = a.startsWith('#') ? lerpHex(a, b, t) : lerpRgba(a, b, t);
  });
  cache = out as unknown as Tokens;
  cacheK = q;
  return cache;
}

/** Alpha modifier for an rgb() token: returns an rgba() string. */
export function alpha(color: string, a: number): string {
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const m = color.match(/[\d.]+/g);
  if (!m) return color;
  if (color.startsWith('rgba')) return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
  return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
}
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}

// ── typography ──────────────────────────────────────────────────────────────
export const FONT_DISPLAY = '"Newsreader", "DejaVu Serif", Georgia, serif';
export const FONT_UI = '"Manrope", "DejaVu Sans", "Segoe UI", Roboto, sans-serif';
export const FONT_MONO = '"DM Mono", "DejaVu Sans Mono", Menlo, monospace';

export type Weight = 300 | 400 | 500 | 600 | 700;

export function setFont(ctx: CanvasRenderingContext2D, size: number, weight: Weight = 500, family = FONT_UI): void {
  ctx.font = `${weight} ${size}px ${family}`;
}

/** Tracked small-caps label (kickers, masthead, column heads). */
export function label(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  o: { size?: number; color?: string; weight?: Weight; track?: number; family?: string; align?: CanvasTextAlign } = {}
): number {
  const size = o.size ?? 22;
  const family = o.family ?? FONT_UI;
  const weight = o.weight ?? 600;
  const track = o.track ?? 0.14;
  const upper = text.toUpperCase();
  // measure with tracking applied, then draw left-aligned at the resolved x —
  // canvas engines disagree on textAlign under letterSpacing, so alignment
  // is resolved here instead
  const w = trackedWidth(ctx, upper, size, weight, family, track);
  const align = o.align ?? 'left';
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  setFont(ctx, size, weight, family);
  ctx.fillStyle = o.color ?? pal().ink3;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const cx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (hasLetterSpacing(ctx)) {
    try { cx.letterSpacing = `${(size * track).toFixed(2)}px`; } catch { /* noop */ }
    ctx.fillText(upper, x0, y);
    try { cx.letterSpacing = '0px'; } catch { /* noop */ }
    return w;
  }
  let dx = x0;
  for (const ch of upper) { ctx.fillText(ch, dx, y); dx += ctx.measureText(ch).width + size * track; }
  return w;
}

function trackedWidth(ctx: CanvasRenderingContext2D, upper: string, size: number, weight: Weight, family: string, track: number): number {
  setFont(ctx, size, weight, family);
  const cx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (hasLetterSpacing(ctx)) {
    try { cx.letterSpacing = `${(size * track).toFixed(2)}px`; } catch { /* noop */ }
    const w = ctx.measureText(upper).width;
    try { cx.letterSpacing = '0px'; } catch { /* noop */ }
    return w;
  }
  let w = 0;
  for (const ch of upper) w += ctx.measureText(ch).width + size * track;
  return w;
}

export function labelWidth(ctx: CanvasRenderingContext2D, text: string, size = 22, track = 0.14, family = FONT_UI): number {
  return trackedWidth(ctx, text.toUpperCase(), size, 600, family, track);
}

function hasLetterSpacing(ctx: CanvasRenderingContext2D): boolean {
  return typeof (ctx as unknown as { letterSpacing?: unknown }).letterSpacing !== 'undefined';
}

export interface TextOpts {
  size?: number; weight?: Weight; family?: string; color?: string;
  align?: CanvasTextAlign; baseline?: CanvasTextBaseline; alpha?: number; italic?: boolean;
}

/** Single-line text with the house defaults. */
export function text(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, o: TextOpts = {}): number {
  const family = o.italic ? `${o.family ?? FONT_DISPLAY}` : (o.family ?? FONT_UI);
  const style = o.italic ? 'italic ' : '';
  ctx.font = `${style}${o.weight ?? 500} ${o.size ?? 30}px ${family}`;
  ctx.fillStyle = o.color ?? pal().ink;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.baseline ?? 'alphabetic';
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.fillText(str, x, y);
  if (o.alpha !== undefined) ctx.globalAlpha /= o.alpha;
  return ctx.measureText(str).width;
}

export function measure(ctx: CanvasRenderingContext2D, str: string, o: TextOpts = {}): number {
  const style = o.italic ? 'italic ' : '';
  ctx.font = `${style}${o.weight ?? 500} ${o.size ?? 30}px ${o.family ?? FONT_UI}`;
  return ctx.measureText(str).width;
}

/** Word-wrap into lines that fit maxW. */
export function wrap(ctx: CanvasRenderingContext2D, str: string, maxW: number, o: TextOpts = {}): string[] {
  const words = str.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (measure(ctx, test, o) > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ── geometry helpers ────────────────────────────────────────────────────────
export const W = 1920;
export const H = 1080;
export const MARGIN = 128;
export const STAGE_TOP = 150;
export const STAGE_BOTTOM = 858;
export const SOURCE_Y = 900;
export const CAPTION_Y = 964;

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** A hairline rule. */
export function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color?: string, lw = 1.5): void {
  ctx.strokeStyle = color ?? pal().hair;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
}

export interface SurfaceOpts { r?: number; elevate?: boolean; fill?: string; border?: boolean; alpha?: number; glow?: string }

/**
 * A surface — the film's one "card". Day: a bright sheet with a soft
 * drop shadow (light from the upper right). Storm: lifted teal glass with
 * a porcelain hairline. Always the same geometry; only the material
 * re-lights.
 */
export function surface(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: SurfaceOpts = {}): void {
  const p = pal();
  const r = o.r ?? 18;
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.elevate !== false) {
    ctx.fillStyle = p.shadow;
    roundRect(ctx, x - 6, y + 14, w, h, r);
    ctx.fill();
    ctx.fillStyle = alpha(p.ink, 0.05 + 0.1 * (1 - regK));
    roundRect(ctx, x - 3, y + 7, w, h, r);
    ctx.fill();
  }
  if (o.glow) {
    ctx.shadowColor = o.glow;
    ctx.shadowBlur = 34;
  }
  ctx.fillStyle = o.fill ?? p.surface;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (o.border !== false) {
    ctx.strokeStyle = p.hair;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
  }
  ctx.restore();
}

export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(0.55, alpha(color, a * 0.35));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Bottom scrim that carries the captions: paper → transparent upward. */
export function bottomScrim(ctx: CanvasRenderingContext2D, strength = 1): void {
  const p = pal();
  const g = ctx.createLinearGradient(0, 820, 0, H);
  g.addColorStop(0, alpha(p.paper, 0));
  g.addColorStop(0.45, alpha(p.paper, 0.72 * strength));
  g.addColorStop(1, alpha(p.paper, 0.96 * strength));
  ctx.fillStyle = g;
  ctx.fillRect(0, 820, W, H - 820);
}

/** Tone → house accent. */
export function toneColor(tone?: string): string {
  const p = pal();
  switch (tone) {
    case 'ember': case 'down': case 'loss': return p.ember;
    case 'glass': case 'up': case 'safe': return p.glass;
    case 'amber': case 'gold': return p.amber;
    case 'storm': case 'blue': return p.storm;
    default: return p.ink;
  }
}
export function toneSoft(tone?: string): string {
  const p = pal();
  switch (tone) {
    case 'ember': case 'down': case 'loss': return p.emberSoft;
    case 'glass': case 'up': case 'safe': return p.glassSoft;
    case 'amber': case 'gold': return p.amberSoft;
    case 'storm': case 'blue': return p.stormSoft;
    default: return p.surface2;
  }
}
