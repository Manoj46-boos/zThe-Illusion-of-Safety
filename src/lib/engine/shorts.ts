/**
 * Shorts — 9:16 vertical exports from the same engine. The 16:9 frame is
 * composed into a portrait stage: the episode mark and the moment's title
 * in the top band, the frame at full width in the middle, the captions
 * re-set in the bottom zone.
 */

import { Timeline } from './timeline';
import { RenderOptions, drawFrame } from './director';
import { renderVideo } from './encode';
import { pal, alpha, W, H, label, text, setRegister, FONT_DISPLAY } from './theme';
import { drawCaptions } from './textfx';
import { pressureWash, isobarField } from './effects';
import { getSharedAudioContext } from './audio';

export interface ShortSpec { startMs: number; durMs: number; title: string; kicker: string }

/** The three strongest vertical moments in the script. */
export function pickShortMoments(tl: Timeline): ShortSpec[] {
  const at = (key: string) => tl.beats.find((b) => b.beat.scene.sceneKey === key)?.startMs ?? 0;
  const out: ShortSpec[] = [];
  const table = tl.beats.filter((b) => b.beat.scene.sceneKey === 'c0-table');
  if (table.length) out.push({ startMs: table[0].startMs, durMs: Math.min(42000, table[table.length - 1].endMs - table[0].startMs), title: 'This line erased $100M', kicker: 'CATASTROPHE BONDS' });
  const v = tl.beats.filter((b) => b.beat.scene.sceneKey === 'c4-verdicts');
  if (v.length) out.push({ startMs: v[0].startMs, durMs: Math.min(40000, v[v.length - 1].endMs - v[0].startMs), title: 'Same storm. Four verdicts.', kicker: 'HURRICANE IAN · 2022' });
  out.push({ startMs: at('c6-card'), durMs: 40000, title: 'The Break-Even Card', kicker: 'THE SAVE' });
  return out;
}

export function drawShortFrame(ctx: CanvasRenderingContext2D, off: CanvasImageSource, tl: Timeline, spec: ShortSpec, tAbs: number, options: RenderOptions): void {
  const w = 1080, h = 1920;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const k = (tAbs / Math.max(1, tl.durationMs));
  setRegister(tAbs >= 31000 && tAbs < 1540000 ? 1 : 0);
  const p = pal();
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, w, h);
  // background planes in portrait
  ctx.save(); ctx.scale(w / W, h / H * 0.5625 * 1.78);
  pressureWash(ctx, tAbs, p.storm); isobarField(ctx, tAbs); ctx.restore();
  // top band
  label(ctx, spec.kicker, 72, 150, { size: 24, color: p.storm, track: 0.24 });
  text(ctx, spec.title, 72, 230, { size: 64, weight: 500, family: FONT_DISPLAY, color: p.ink });
  // the frame, full width, centred
  const fh = 608;
  const fy = 560;
  ctx.drawImage(off, 0, fy, w, fh);
  ctx.strokeStyle = p.hair; ctx.lineWidth = 2; ctx.strokeRect(0, fy, w, fh);
  // captions re-set in the bottom zone
  const local: typeof tl.captionLines = tl.captionLines.filter((l) => tAbs >= l.start - 120 && tAbs <= l.end + 260);
  if (local.length) {
    const line = local[0];
    const size = 40;
    let x = 72, y = 1320;
    ctx.font = `500 ${size}px "Manrope"`;
    for (const wd of line.words) {
      const ww = ctx.measureText(wd.w).width;
      if (x + ww > w - 72) { x = 72; y += size * 1.35; }
      ctx.fillStyle = tAbs >= wd.t ? (tAbs < wd.t + Math.max(140, wd.d) ? p.storm : p.ink) : p.ink3;
      ctx.fillText(wd.w, x, y);
      x += ww + 10;
    }
  }
  ctx.restore();
  void k; void drawCaptions;
}

export function shiftTimeline(tl: Timeline, startMs: number, durMs: number, fps: number): Timeline {
  const sh = <T extends { startMs: number; endMs: number }>(b: T) => ({ ...b, startMs: b.startMs - startMs, endMs: b.endMs - startMs });
  return {
    ...tl,
    durationMs: durMs, fps, totalFrames: Math.max(1, Math.ceil((durMs / 1000) * fps)),
    beats: tl.beats.map((b) => ({ ...sh(b), sentences: b.sentences.map((s2) => ({ ...s2, startMs: s2.startMs - startMs })) })).filter((b) => b.endMs > 0),
    chapterCards: tl.chapterCards.map(sh).filter((c) => c.endMs > 0),
    chapters: tl.chapters.map(sh),
    captionLines: tl.captionLines.map((l) => ({ ...l, start: l.start - startMs, end: l.end - startMs, words: l.words.map((w) => ({ ...w, t: w.t - startMs })) })).filter((l) => l.end > 0),
    voIntervals: tl.voIntervals.map((v) => ({ start: v.start - startMs, end: v.end - startMs })),
    cutTimes: tl.cutTimes.map((c) => c - startMs).filter((c) => c >= 0),
    dataDingTimes: tl.dataDingTimes.map((d) => d - startMs).filter((d) => d >= 0),
    silenceWindows: tl.silenceWindows.map((w2) => ({ start: Math.max(0, w2.start - startMs), end: w2.end - startMs })).filter((w2) => w2.end > 0),
    registerAnchors: tl.registerAnchors.map((a) => ({ ...a, startMs: a.startMs - startMs })),
    moodAnchors: tl.moodAnchors.map((a) => ({ ...a, startMs: a.startMs - startMs })),
  };
}

export function sliceAudioBuffer(src: AudioBuffer, startMs: number, durMs: number): AudioBuffer {
  const ac = getSharedAudioContext();
  const sr = src.sampleRate;
  const startIdx = Math.max(0, Math.floor((startMs / 1000) * sr));
  const total = Math.max(1, Math.min(src.length - startIdx, Math.ceil((durMs / 1000) * sr)));
  const out = ac.createBuffer(2, total, sr);
  for (let ch = 0; ch < 2; ch++) {
    const s = src.getChannelData(Math.min(ch, src.numberOfChannels - 1));
    out.getChannelData(ch).set(s.subarray(startIdx, startIdx + total));
  }
  return out;
}

export interface ShortRenderJob { timeline: Timeline; mixBuffer: AudioBuffer; spec: ShortSpec; options: RenderOptions; canvas: HTMLCanvasElement; writable?: FileSystemWritableFileStream | null; onProgress?: (s: unknown) => void; onLog?: (m: string) => void }

export async function renderShort(job: ShortRenderJob): Promise<{ bytes: number }> {
  const { timeline: tl, mixBuffer, spec, options, canvas } = job;
  const fps = tl.fps;
  const durMs = Math.max(5000, Math.min(spec.durMs, tl.durationMs - spec.startMs));
  const off = document.createElement('canvas');
  off.width = 1920; off.height = 1080;
  const offCtx = off.getContext('2d')!;
  return renderVideo({
    timeline: shiftTimeline(tl, spec.startMs, durMs, fps),
    mixBuffer: sliceAudioBuffer(mixBuffer, spec.startMs, durMs),
    canvas, options, writable: job.writable, onProgress: job.onProgress as any, onLog: job.onLog,
    drawOverride: (ctx, tMs) => { drawFrame(offCtx, tl, spec.startMs + tMs, { ...options, captions: 'off' }); drawShortFrame(ctx, off, tl, spec, spec.startMs + tMs, options); },
  });
}
