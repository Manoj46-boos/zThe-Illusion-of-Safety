/** Estimated word-clock manifest (no network) — the model the headless
 *  renderer uses when a TTS cache is absent. Deterministic. */
function estWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = [];
  let t = 0;
  for (const w of words) {
    const d = Math.min(650, 170 + w.length * 40);
    out.push({ t: Math.round(t), d: Math.round(d), w });
    t += d + 40;
  }
  return { words: out, durMs: Math.round(t) };
}
function estManifest(SCRIPT, splitSentences) {
  const lines = {};
  SCRIPT.forEach((chapter, ci) =>
    chapter.beats.forEach((beat, bi) => {
      splitSentences(beat.vo).forEach((text, si) => {
        const { words, durMs } = estWords(text);
        lines[`${ci}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words };
      });
    })
  );
  return { lines };
}
module.exports = { estWords, estManifest };
