/**
 * Score beds — the committed WAV loops (public/beds/<mood>-<v>.wav) that the
 * studio mix loads so the browser never has to run the DSP. Absent files
 * fall back to the identical DSP render (audio.renderMoodLoopDsp).
 */

import { SR_BGM, MOODS } from './score';
import { Loop } from './audio';

export type BedLoop = Loop;
const cache = new Map<string, BedLoop>();

/** Decode a RIFF/WAVE PCM16 file to stereo float buffers. */
export function decodeWavPcm16(bytes: Uint8Array): { L: Float32Array; R: Float32Array; sampleRate: number } | null {
  if (bytes.length < 44) return null;
  const tag = (o: number) => String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null;
  let o = 12;
  let fmt: { channels: number; sampleRate: number; bits: number } | null = null;
  let dataStart = -1;
  let dataSize = 0;
  const view = new DataView(bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength);
  while (o + 8 <= bytes.length) {
    const id = tag(o);
    const size = view.getUint32(o + 4, true);
    const body = o + 8;
    if (id === 'fmt ' && body + 16 <= bytes.length) {
      fmt = { channels: view.getUint16(body + 2, true), sampleRate: view.getUint32(body + 4, true), bits: view.getUint16(body + 14, true) };
    } else if (id === 'data') {
      dataStart = body;
      dataSize = Math.min(size, bytes.length - body);
    }
    o = body + size + (size & 1);
  }
  if (!fmt || dataStart < 0 || fmt.bits !== 16) return null;
  const ch = Math.max(1, fmt.channels);
  const frames = Math.floor(dataSize / 2 / ch);
  const L = new Float32Array(frames), R = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    L[i] = view.getInt16(dataStart + i * ch * 2, true) / 32768;
    R[i] = ch >= 2 ? view.getInt16(dataStart + i * ch * 2 + 2, true) / 32768 : L[i];
  }
  return { L, R, sampleRate: fmt.sampleRate };
}

/** Fetch + decode every bed once; returns null when the folder is absent. */
export async function loadBedLoops(): Promise<Map<string, BedLoop> | null> {
  if (cache.size) return cache;
  try {
    const names: string[] = [];
    for (const m of MOODS) for (const v of [0, 1]) names.push(`${m}-${v}`);
    const results = await Promise.all(names.map(async (n) => {
      const res = await fetch(`/beds/${n}.wav`);
      if (!res.ok) return null;
      const dec = decodeWavPcm16(new Uint8Array(await res.arrayBuffer()));
      return dec && Math.abs(dec.sampleRate - SR_BGM) < 1 ? { n, dec } : null;
    }));
    let any = false;
    for (const r of results) if (r) { cache.set(r.n, { L: r.dec.L, R: r.dec.R }); any = true; }
    return any ? cache : null;
  } catch {
    return null;
  }
}
