/**
 * Timeline builder — turns the script + the audio manifest into a
 * frame-accurate edit decision list: beats, chapter cards, caption lines,
 * VO intervals, hard cuts, register anchors and score anchors.
 */

import { BeatSpec, ChapterSpec, SCRIPT } from './script-data';
import { CaptionLine } from './textfx';
import { BeatRetention, beatRetention } from './analytics';

export interface SentenceSeg {
  lineId: string;
  startMs: number;
  audioDurMs: number;
  words: { t: number; d: number; w: string }[];
}

export interface TimelineBeat {
  chapter: number;
  chapterTitle: string;
  beatIndex: number;
  beat: BeatSpec;
  startMs: number;
  endMs: number;
  sentences: SentenceSeg[];
  speakStartMs: number;
  speakEndMs: number;
  retention?: BeatRetention;
}

export interface Anchor { startMs: number; value: string }

export interface Timeline {
  durationMs: number;
  fps: number;
  totalFrames: number;
  beats: TimelineBeat[];
  chapterCards: { startMs: number; endMs: number; index: number; chapter: ChapterSpec }[];
  chapters: { index: number; id: string; title: string; startMs: number; endMs: number; spec: ChapterSpec }[];
  captionLines: CaptionLine[];
  voIntervals: { start: number; end: number }[];
  cutTimes: number[];
  dataDingTimes: number[];
  silenceWindows: { start: number; end: number }[];
  /** register (day/storm) anchors — the film's tonal journey */
  registerAnchors: Anchor[];
  /** score mood anchors */
  moodAnchors: Anchor[];
}

export interface AudioManifestEntry { key: string; durationMs: number; words: { t: number; d: number; w: string }[] }
export interface AudioManifest { lines: Record<string, AudioManifestEntry> }

const SENTENCE_GAP = 120;
const BEAT_LEAD_IN = 140;
export const CHAPTER_CARD_DUR = 2600;

export function gapAfter(sentence: string): number {
  const s = sentence.replace(/["“”'’\u201d\u2019]+$/u, '').trim();
  let gap = SENTENCE_GAP;
  if (/[.!?]/.test(s.slice(-2))) gap += 280;
  else if (/[,;:\u2014–]/.test(s.slice(-2))) gap += 90;
  if (/[.!?]$/.test(s) && /\b(storm|verdict|gone|never|uncross|one|court|weather|price|report|compiler|retracted|pass|mood)\b/i.test(s)) gap += 260;
  return gap;
}

export function buildTimeline(manifest: AudioManifest, fps: number): Timeline {
  const beats: TimelineBeat[] = [];
  const chapterCards: Timeline['chapterCards'] = [];
  const captionLines: CaptionLine[] = [];
  const voIntervals: { start: number; end: number }[] = [];
  const registerAnchors: Anchor[] = [];
  const moodAnchors: Anchor[] = [];

  let now = 0;
  SCRIPT.forEach((chapter, ci) => {
    if (ci > 0) {
      chapterCards.push({ startMs: now, endMs: now + CHAPTER_CARD_DUR, index: ci, chapter });
      registerAnchors.push({ startMs: now, value: chapter.register });
      moodAnchors.push({ startMs: now, value: chapter.mood });
      now += CHAPTER_CARD_DUR;
    } else {
      registerAnchors.push({ startMs: 0, value: chapter.register });
      moodAnchors.push({ startMs: 0, value: chapter.mood });
    }
    chapter.beats.forEach((beat, bi) => {
      if (beat.register && beat.register !== registerAnchors[registerAnchors.length - 1].value) {
        let at = now;
        if (beat.registerWord) {
          // anchor on the spoken word's onset (beat-local), else the beat start
          outer: for (let si = 0; manifest.lines[`${ci}-${bi}-${si}`]; si++) {
            const entry = manifest.lines[`${ci}-${bi}-${si}`];
            let acc = BEAT_LEAD_IN;
            for (let sj = 0; sj < si; sj++) acc += manifest.lines[`${ci}-${bi}-${sj}`].durationMs + gapAfter(sentencesText(beat)[sj] ?? '');
            for (const w of entry.words) {
              if (w.w.toLowerCase().replace(/[^a-z]/g, '') === beat.registerWord.toLowerCase()) { at = now + acc + w.t; break outer; }
            }
          }
        }
        registerAnchors.push({ startMs: at, value: beat.register });
      }
      const sentences: SentenceSeg[] = [];
      const sentIdxs: number[] = [];
      let k = 0;
      while (manifest.lines[`${ci}-${bi}-${k}`]) { sentIdxs.push(k); k++; }
      let local = BEAT_LEAD_IN;
      let lastGap = SENTENCE_GAP;
      for (const si of sentIdxs) {
        const entry = manifest.lines[`${ci}-${bi}-${si}`];
        sentences.push({ lineId: `${ci}-${bi}-${si}`, startMs: now + local, audioDurMs: entry.durationMs, words: entry.words });
        lastGap = gapAfter(sentencesText(beat)[si] ?? '');
        local += entry.durationMs + lastGap;
      }
      const speakDur = Math.max(0, local - BEAT_LEAD_IN - lastGap);
      const pause = beat.pauseAfter ?? 420;
      const beatDur = BEAT_LEAD_IN + speakDur + pause;
      beats.push({
        chapter: ci, chapterTitle: chapter.title, beatIndex: bi, beat,
        startMs: now, endMs: now + beatDur, sentences,
        speakStartMs: BEAT_LEAD_IN, speakEndMs: BEAT_LEAD_IN + speakDur,
        retention: beatRetention(chapter.id, bi),
      });
      if (sentences.length) {
        voIntervals.push({ start: now + BEAT_LEAD_IN, end: now + BEAT_LEAD_IN + speakDur });
        for (const s of sentences) {
          captionLines.push({ start: s.startMs, end: s.startMs + s.audioDurMs, words: s.words.map((w) => ({ t: s.startMs + w.t, d: w.d, w: w.w })) });
        }
      }
      now += beatDur;
    });
  });

  const chapters = SCRIPT.map((c, ci) => {
    const mine = beats.filter((b) => b.chapter === ci);
    const cardStart = ci > 0 ? chapterCards.find((c2) => c2.index === ci)!.startMs : 0;
    return { index: ci, id: c.id, title: c.title, startMs: cardStart, endMs: mine[mine.length - 1].endMs, spec: c };
  });

  const durationMs = Math.ceil(now + 600);
  const cutTimes: number[] = [];
  for (let i = 0; i < beats.length; i++) {
    const prevKey = i > 0 ? beats[i - 1].beat.scene.sceneKey : null;
    if (beats[i].beat.scene.sceneKey !== prevKey && beats[i].startMs > 0) cutTimes.push(beats[i].startMs);
  }
  const dataDingTimes = beats.filter((b) => ['statCards', 'issuanceBars', 'returnBars', 'aalChart', 'benignYear', 'feeEat'].includes(b.beat.scene.type)).map((b) => b.startMs + 1500);
  const silenceWindows: { start: number; end: number }[] = [];
  for (const b of beats) {
    if (b.beat.dropOut) {
      const dur = Math.min(1500, Math.max(500, (b.speakEndMs - b.speakStartMs) * 0.35));
      const payoffStart = b.startMs + b.speakStartMs;
      silenceWindows.push({ start: Math.max(0, payoffStart - dur), end: payoffStart });
    }
  }
  return {
    durationMs, fps, totalFrames: Math.ceil((durationMs / 1000) * fps),
    beats, chapterCards, chapters, captionLines, voIntervals, cutTimes, dataDingTimes, silenceWindows,
    registerAnchors, moodAnchors,
  };
}

/** Sentence texts of a beat (same splitter the TTS pipeline uses). */
import { splitSentences } from './easing';
function sentencesText(beat: BeatSpec): string[] {
  try { return splitSentences(beat.vo); } catch { return [beat.vo]; }
}

export function beatAt(tl: Timeline, tMs: number): TimelineBeat | null {
  const beats = tl.beats;
  let lo = 0, hi = beats.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const b = beats[mid];
    if (tMs < b.startMs) hi = mid - 1;
    else if (tMs >= b.endMs) lo = mid + 1;
    else return b;
  }
  return beats.length ? beats[Math.min(beats.length - 1, Math.max(0, lo))] : null;
}

/** The active anchor value at t (the last anchor that started at or before t). */
export function anchorValue<T extends Anchor>(anchors: T[], tMs: number, fallback: string): string {
  let v = fallback;
  for (const a of anchors) if (a.startMs <= tMs) v = a.value; else break;
  return v;
}

/** 0..1 register blend at t with a 1.4 s crossfade after each anchor. */
export function registerAt(tl: Timeline, tMs: number): number {
  const target = (v: string) => (v === 'storm' ? 1 : 0);
  let cur = target(tl.registerAnchors[0]?.value ?? 'day');
  let prev = cur;
  let anchorT = -1e9;
  for (const a of tl.registerAnchors) {
    if (a.startMs <= tMs) { prev = cur; cur = target(a.value); anchorT = a.startMs; } else break;
  }
  const k = Math.max(0, Math.min(1, (tMs - anchorT) / 1400));
  const e = k * k * (3 - 2 * k);
  return prev + (cur - prev) * e;
}

export function youtubeChapters(tl: Timeline): string {
  return tl.chapters.map((c) => {
    const s = Math.floor(c.startMs / 1000);
    const m = Math.floor(s / 60);
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec} ${c.title.replace(/["“”]/g, '"')}`;
  }).join('\n');
}
