/** Shared scene drawing context — what every scene drawer receives per frame. */
import { BeatSpec } from './script-data';
import { splitSentences } from './easing';

export interface SceneCtx {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  /** ms since the start of the current beat */
  beatT: number;
  /** ms since the start of the scene run (every consecutive beat sharing this sceneKey) */
  runT: number;
  /** run duration ms */
  runDur: number;
  /** scene-group progress 0..1 (the group = the current beat span; camera keys on it) */
  p: number;
  /** current beat progress 0..1 */
  beatP: number;
  /** merged scene props (run's first beat + current beat) */
  s: Record<string, any>;
  beat: BeatSpec;
  /** index of this beat inside its run */
  beatInRun: number;
  speaking: boolean;
  /** word onset times local to the beat (ms) */
  wordTimes: number[];
  wordTexts: string[];
  channelName: string;
  chapterIdx: number;
  chapterAccent: string;
  /** absolute time (ms) — for ambient motion */
  tAbs: number;
}

export type SceneDrawer = (g: SceneCtx) => void;

export function activeSentenceWords(wordTimes: number[], wordTexts: string[], beatT: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < wordTexts.length && i < wordTimes.length; i++) {
    if (wordTimes[i] <= beatT) out.push(String(wordTexts[i]));
  }
  return out;
}

export function sentencesOf(beat: { vo: string }): string[] {
  try { return splitSentences(beat.vo); } catch { return [beat.vo]; }
}

/** Beat-local onset of the first spoken occurrence of a word (or -1). */
export function wordOnsetMs(wordTimes: number[], wordTexts: string[], word: string): number {
  const needle = word.toLowerCase().replace(/[^a-z]/g, '');
  for (let i = 0; i < wordTexts.length && i < wordTimes.length; i++) {
    const hay = String(wordTexts[i]).toLowerCase().replace(/[^a-z]/g, '');
    if (hay === needle || hay.startsWith(needle)) return wordTimes[i];
  }
  return -1;
}
