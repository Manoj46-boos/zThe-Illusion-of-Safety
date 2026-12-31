/**
 * THE UNDERWRITER — the film's presenter.
 *
 * A clean break from the previous film's K-shaped stick man: a 6.3-head
 * figure drawn as an ink-and-wash silhouette — a filled coat with a soft
 * fabric sheen and a rim light, tapered limbs with a slight bow (gesture-
 * drawing curvature, not straight sticks), rounded hands and shoes, and a
 * quiet face that blinks, looks and lip-syncs. The figure draws in the
 * register's INK, so it is a dark figure on limestone in the day register
 * and a porcelain figure on the storm field when the film darkens.
 *
 * Poses are angle-based with closed-form 2-bone IK for the contact verbs
 * (hand to chin, hands in pockets, arms crossed, hand on a datum).
 * Everything is a pure function of (t, wordTimes) — scrub-safe.
 */

import { pal, alpha } from './theme';
import { clamp01, hash01 } from './easing';
import { groundShadow } from './effects';

const D2R = Math.PI / 180;

// ── rig (units; y negative is up; origin between the feet) ──────────────────
export const RIG = {
  height: 302,
  head: { x: 0, y: -278, rx: 20, ry: 24 },
  neckY: -252,
  shoulderY: -238, shoulderHalf: 34,
  waistY: -172, waistHalf: 22,
  hipY: -142, hipHalf: 14,
  upperArm: 58, foreArm: 54, hand: 7,
  thigh: 70, shin: 62,
  coatHem: -92,
} as const;

export type PoseName =
  | 'rest' | 'present' | 'point' | 'open' | 'think' | 'pocket'
  | 'cross' | 'shrug' | 'tap' | 'brace' | 'walk' | 'count';

export interface Pose {
  nearArm: [number, number];   // upper, lower (deg from down, + = screen-right)
  farArm: [number, number];
  nearLeg: [number, number];   // thigh, shin
  farLeg: [number, number];
  lean: number;                // torso lean deg (+ = toward screen-right)
  hipX: number;                // weight shift (units)
  headTilt: number;
  shoulderLift: number;
  handTarget?: [number, number];  // IK override for the near hand
  farHandTarget?: [number, number];
  palmUp?: boolean;
  index?: boolean;
}

const REST: Pose = {
  nearArm: [14, 6], farArm: [-12, -4],
  nearLeg: [5, -3], farLeg: [-7, 4],
  lean: 0, hipX: 0, headTilt: 0, shoulderLift: 0,
};

export const POSES: Record<PoseName, Pose> = {
  rest: REST,
  present: { ...REST, nearArm: [62, 108], palmUp: true, lean: 2, headTilt: -2 },
  point: { ...REST, nearArm: [84, 92], index: true, lean: 3 },
  open: { ...REST, nearArm: [58, 118], farArm: [-58, -118], palmUp: true, lean: -1 },
  think: { ...REST, handTarget: [6, -262], nearArm: [-70, 170], headTilt: 5, lean: -2, hipX: -3 },
  pocket: { ...REST, handTarget: [16, -150], farHandTarget: [-16, -150], nearArm: [10, 30], farArm: [-10, -30], lean: -1 },
  cross: { ...REST, handTarget: [-24, -196], farHandTarget: [22, -206], nearArm: [40, 130], farArm: [-40, -130], lean: -2 },
  shrug: { ...REST, nearArm: [48, 150], farArm: [-48, -150], palmUp: true, shoulderLift: 5, headTilt: -4 },
  tap: { ...REST, nearArm: [70, 95], index: true, lean: 4 },
  brace: { ...REST, nearArm: [38, 70], farArm: [-30, -60], lean: 5 },
  walk: { ...REST, nearArm: [16, 10], farArm: [-16, -10] },
  count: { ...REST, nearArm: [55, 125], palmUp: true, index: true, headTilt: -3 },
};

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const l = (x: number, y: number) => x + (y - x) * t;
  const mixPair = (p: [number, number], q: [number, number]): [number, number] => [l(p[0], q[0]), l(p[1], q[1])];
  return {
    nearArm: mixPair(a.nearArm, b.nearArm), farArm: mixPair(a.farArm, b.farArm),
    nearLeg: mixPair(a.nearLeg, b.nearLeg), farLeg: mixPair(a.farLeg, b.farLeg),
    lean: l(a.lean, b.lean), hipX: l(a.hipX, b.hipX), headTilt: l(a.headTilt, b.headTilt),
    shoulderLift: l(a.shoulderLift, b.shoulderLift),
    handTarget: b.handTarget ?? (a.handTarget && t < 0.5 ? a.handTarget : undefined),
    farHandTarget: b.farHandTarget ?? (a.farHandTarget && t < 0.5 ? a.farHandTarget : undefined),
    palmUp: t >= 0.5 ? b.palmUp : a.palmUp,
    index: t >= 0.5 ? b.index : a.index,
  };
}

// ── 2-bone IK ───────────────────────────────────────────────────────────────
function ik(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number, bend: number): [number, number] {
  const dx = tx - sx, dy = ty - sy;
  const d = Math.max(10, Math.min(l1 + l2 - 1, Math.hypot(dx, dy)));
  const base = Math.atan2(dx, dy);
  const cosA = clamp(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), -1, 1);
  const aU = base + bend * Math.acos(cosA);
  const ex = sx + Math.sin(aU) * l1, ey = sy + Math.cos(aU) * l1;
  const aL = Math.atan2(tx - ex, ty - ey);
  return [(aU * 180) / Math.PI, (aL * 180) / Math.PI];
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ── timing helpers ──────────────────────────────────────────────────────────
/** Mouth openness 0..1 from beat-local word onsets. */
export function talkAt(t: number, wordTimes: number[]): number {
  let open = 0;
  let lastEnd = -1e9;
  for (const wt of wordTimes) {
    const a = t - wt;
    if (a >= -40 && a <= 320) open = Math.max(open, Math.sin(Math.PI * Math.min(1, Math.max(0, a + 40) / 300)));
    if (wt + 260 <= t) lastEnd = Math.max(lastEnd, wt + 260);
    if (wt > t + 400) break;
  }
  if (open === 0 && lastEnd > -1e8) {
    const d = t - lastEnd;
    if (d >= 0 && d < 220) open = (1 - d / 220) * 0.5;
  }
  return open;
}

export type Viseme = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';
const VIS: Record<string, Viseme> = { b: 'A', m: 'A', p: 'A', k: 'B', s: 'B', t: 'B', g: 'B', z: 'B', c: 'B', e: 'C', a: 'C', f: 'D', v: 'D', o: 'E', u: 'F', w: 'F', i: 'H', y: 'H' };
export function visemeAt(t: number, wordTimes: number[], words: string[]): Viseme {
  let idx = -1;
  for (let i = 0; i < wordTimes.length; i++) {
    if (wordTimes[i] <= t && t < wordTimes[i] + 300) idx = i;
    if (wordTimes[i] > t + 60) break;
  }
  if (idx < 0 || idx >= words.length) return 'X';
  const w = words[idx].toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 'X';
  if (w.startsWith('th')) return 'G';
  if (w.startsWith('sh') || w.startsWith('ch')) return 'B';
  if (w.startsWith('oo')) return 'F';
  return VIS[w[0]] ?? 'X';
}

/** Blink envelope 0..1 (1 = closed). */
export function blinkAt(t: number): number {
  const period = 3400;
  const n = Math.floor(t / period);
  const jitter = (hash01(n * 31 + 7) - 0.5) * 1600;
  const start = n * period + jitter + 400;
  const a = t - start;
  if (a < 0 || a > 150) return 0;
  return Math.sin((a / 150) * Math.PI);
}

/** Walk cycle: returns stride phase 0..1 per stride pair. */
export function walkPhase(t: number, speed = 1): number {
  return (t / 760 / speed / 2) % 1;
}

// ── drawing ─────────────────────────────────────────────────────────────────
function tapered(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, bow: number): void {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  // bowed centreline control point
  const cx = (x0 + x1) / 2 + nx * bow * len, cy = (y0 + y1) / 2 + ny * bow * len;
  const t0x = cx - x0, t0y = cy - y0, t1x = x1 - cx, t1y = y1 - cy;
  const l0 = Math.hypot(t0x, t0y) || 1, l1 = Math.hypot(t1x, t1y) || 1;
  const n0x = -t0y / l0, n0y = t0x / l0;
  const n1x = -t1y / l1, n1y = t1x / l1;
  // the body of the limb: two bowed sides joined by straight ends
  ctx.beginPath();
  ctx.moveTo(x0 + n0x * r0, y0 + n0y * r0);
  ctx.quadraticCurveTo(cx + nx * ((r0 + r1) / 2), cy + ny * ((r0 + r1) / 2), x1 + n1x * r1, y1 + n1y * r1);
  ctx.lineTo(x1 - n1x * r1, y1 - n1y * r1);
  ctx.quadraticCurveTo(cx - nx * ((r0 + r1) / 2), cy - ny * ((r0 + r1) / 2), x0 - n0x * r0, y0 - n0y * r0);
  ctx.closePath();
  ctx.fill();
  // round ends, filled as plain discs (never as part of the outline — a cap
  // arc that sweeps the wrong way cuts a hole out of the limb)
  ctx.beginPath(); ctx.arc(x1, y1, r1, 0, Math.PI * 2); ctx.fill();
}

export interface PresenterOpts {
  pose?: PoseName | Pose;
  poseBlend?: { from: PoseName | Pose; to: PoseName | Pose; t: number };
  flip?: boolean;
  look?: number;          // -1..1 eye shift
  nod?: number;           // 0..1 nod amount
  talk?: number;
  wordTimes?: number[];
  wordTexts?: string[];
  beatT?: number;
  walk?: number;          // stride phase while walking (0..1); undefined = standing
  walkAmount?: number;    // 0..1 blend into the walk cycle
  alpha?: number;
  shadow?: number;
  accent?: string;
  rim?: boolean;
  /** hand-held prop: a small card */
  holdCard?: { value: string; label: string; tone?: string };
  breathe?: boolean;
  lean?: number;
}

function resolve(p: PoseName | Pose | undefined): Pose {
  if (!p) return REST;
  return typeof p === 'string' ? POSES[p] : p;
}

export function drawPresenter(
  ctx: CanvasRenderingContext2D,
  cx: number, groundY: number, scale: number, t: number, o: PresenterOpts = {}
): { handX: number; handY: number } {
  const p = pal();
  const ink = p.ink, ink2 = p.ink2, paper = p.surface;
  const accent = o.accent ?? p.storm;
  let pose = resolve(o.pose ?? 'rest');
  if (o.poseBlend) pose = lerpPose(resolve(o.poseBlend.from), resolve(o.poseBlend.to), clamp01(o.poseBlend.t));

  // walking blend
  const walkAmt = o.walkAmount ?? (o.walk !== undefined ? 1 : 0);
  const ph = (o.walk ?? 0) * Math.PI * 2;
  if (walkAmt > 0) {
    const s = Math.sin(ph), c = Math.cos(ph);
    const w: Pose = {
      ...pose,
      nearLeg: [28 * s, -Math.max(0, -42 * c) + 4],
      farLeg: [-28 * s, Math.max(0, 42 * c) + 4],
      nearArm: [14 + 16 * -s, 8 + 6 * -s], farArm: [-14 + 16 * s, -8 - 6 * s],
      hipX: 0, lean: 4,
    };
    pose = lerpPose(pose, w, walkAmt);
  }
  const breathe = o.breathe === false ? 0 : Math.sin((t / 3100) * Math.PI * 2);
  const hipX = pose.hipX + (walkAmt > 0 ? 0 : Math.sin(t / 5200) * 1.6);
  const bob = walkAmt > 0 ? -Math.abs(Math.sin(ph)) * 5 * walkAmt : breathe * 0.8;
  const lean = pose.lean + (o.lean ?? 0);
  const shLift = pose.shoulderLift + breathe * 1.2;
  const nod = o.nod ?? 0;

  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.translate(cx, groundY);
  ctx.scale(o.flip ? -scale : scale, scale);

  if ((o.shadow ?? 1) > 0) {
    ctx.save();
    ctx.scale(o.flip ? -1 : 1, 1);
    groundShadow(ctx, 0, 4, 74, 13, 0.34 * (o.shadow ?? 1));
    ctx.restore();
  }
  ctx.translate(hipX, bob);

  // joints
  const hipL: [number, number] = [-RIG.hipHalf, RIG.hipY], hipR: [number, number] = [RIG.hipHalf, RIG.hipY];
  const leanR = lean * D2R;
  const shoulderY = RIG.shoulderY - shLift;
  const shX = Math.sin(leanR) * (RIG.hipY - shoulderY) * 0.6;
  const shL: [number, number] = [shX - RIG.shoulderHalf, shoulderY], shR: [number, number] = [shX + RIG.shoulderHalf, shoulderY];

  const arm = (sh: [number, number], a: [number, number], target: [number, number] | undefined, bend: number) => {
    const ang = target ? ik(sh[0], sh[1], target[0], target[1], RIG.upperArm, RIG.foreArm, bend) : a;
    const ex = sh[0] + Math.sin(ang[0] * D2R) * RIG.upperArm, ey = sh[1] + Math.cos(ang[0] * D2R) * RIG.upperArm;
    const hx = ex + Math.sin(ang[1] * D2R) * RIG.foreArm, hy = ey + Math.cos(ang[1] * D2R) * RIG.foreArm;
    return { ex, ey, hx, hy, aU: ang[0], aL: ang[1] };
  };
  // near arm = screen-right arm (drawn in front); far arm = screen-left
  const near = arm(shR, pose.nearArm, pose.handTarget, 1);
  const far = arm(shL, pose.farArm, pose.farHandTarget, -1);
  const leg = (hip: [number, number], l: [number, number]) => {
    const kx = hip[0] + Math.sin(l[0] * D2R) * RIG.thigh, ky = hip[1] + Math.cos(l[0] * D2R) * RIG.thigh;
    const ax = kx + Math.sin(l[1] * D2R) * RIG.shin, ay = ky + Math.cos(l[1] * D2R) * RIG.shin;
    return { kx, ky, ax, ay };
  };
  const nearLeg = leg(hipR, pose.nearLeg), farLeg = leg(hipL, pose.farLeg);

  const limb = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, color: string, bow: number) => {
    ctx.fillStyle = color;
    tapered(ctx, x0, y0, x1, y1, r0, r1, bow);
  };
  const shoe = (ax: number, ay: number, dir: number) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(ax - 8, ay + 1);
    ctx.lineTo(ax - 8, ay - 5);
    ctx.quadraticCurveTo(ax + 4, ay - 9, ax + 22, ay - 5);
    ctx.quadraticCurveTo(ax + 24, ay - 2, ax + 22, ay + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(paper, 0.35);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ax - 4, ay - 6);
    ctx.lineTo(ax + 16, ay - 4);
    ctx.stroke();
    void dir;
  };

  // ── far side (behind the coat)
  limb(far.ex, far.ey, far.hx, far.hy, 6.4, 4.6, ink2, -0.05);
  limb(shL[0], shL[1], far.ex, far.ey, 8.6, 6.4, ink2, 0.04);
  ctx.fillStyle = ink2;
  ctx.beginPath(); ctx.arc(far.hx, far.hy, RIG.hand - 0.8, 0, Math.PI * 2); ctx.fill();
  limb(farLeg.kx, farLeg.ky, farLeg.ax, farLeg.ay, 8, 5.4, ink2, 0.03);
  limb(hipL[0], hipL[1], farLeg.kx, farLeg.ky, 12, 8, ink2, -0.02);
  shoe(farLeg.ax, farLeg.ay, -1);

  // ── coat / torso
  ctx.save();
  ctx.translate(0, RIG.hipY);
  ctx.rotate(leanR * 0.35);
  ctx.translate(0, -RIG.hipY);
  const hem = RIG.coatHem;
  ctx.beginPath();
  ctx.moveTo(shL[0] - 2, shL[1] + 2);
  ctx.quadraticCurveTo(shX, shoulderY - 12, shR[0] + 2, shR[1] + 2);
  ctx.quadraticCurveTo(shR[0] + 4, -200, RIG.waistHalf + 6, RIG.waistY);
  ctx.quadraticCurveTo(RIG.waistHalf + 8, -120, 36, hem);
  ctx.lineTo(-34, hem);
  ctx.quadraticCurveTo(-RIG.waistHalf - 8, -120, -RIG.waistHalf - 6, RIG.waistY);
  ctx.quadraticCurveTo(shL[0] - 4, -200, shL[0] - 2, shL[1] + 2);
  ctx.closePath();
  const coatGrad = ctx.createLinearGradient(-36, shoulderY, 40, hem);
  coatGrad.addColorStop(0, ink);
  coatGrad.addColorStop(0.55, ink);
  coatGrad.addColorStop(1, alpha(ink, 0.9));
  ctx.fillStyle = coatGrad;
  ctx.fill();
  // shirt V
  ctx.beginPath();
  ctx.moveTo(-11, RIG.neckY + 2);
  ctx.lineTo(11, RIG.neckY + 2);
  ctx.lineTo(2, -188);
  ctx.lineTo(-2, -188);
  ctx.closePath();
  ctx.fillStyle = paper;
  ctx.fill();
  // lapels
  ctx.strokeStyle = alpha(paper, 0.14);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, RIG.neckY + 1); ctx.lineTo(-4, -188); ctx.lineTo(-20, -206);
  ctx.moveTo(12, RIG.neckY + 1); ctx.lineTo(4, -188); ctx.lineTo(20, -206);
  ctx.stroke();
  // tie
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-4, RIG.neckY + 3); ctx.lineTo(4, RIG.neckY + 3); ctx.lineTo(3.2, -196); ctx.lineTo(0, -190); ctx.lineTo(-3.2, -196);
  ctx.closePath();
  ctx.fill();
  // rim light (upper-right key)
  if (o.rim !== false) {
    ctx.strokeStyle = alpha(paper, 0.38);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(shR[0] - 6, shR[1] - 8);
    ctx.quadraticCurveTo(shR[0] + 3, shR[1] + 8, shR[0] + 2, -150);
    ctx.stroke();
  }
  // coat hem shadow line
  ctx.strokeStyle = alpha(paper, 0.08);
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-34, hem + 1); ctx.lineTo(36, hem + 1); ctx.stroke();
  ctx.restore();

  // ── near leg + shoe
  limb(hipR[0], hipR[1], nearLeg.kx, nearLeg.ky, 12.5, 8.5, ink, -0.02);
  limb(nearLeg.kx, nearLeg.ky, nearLeg.ax, nearLeg.ay, 8.2, 5.6, ink, 0.03);
  shoe(nearLeg.ax, nearLeg.ay, 1);

  // ── neck + head
  ctx.fillStyle = ink;
  tapered(ctx, shX, RIG.neckY + 6, shX + pose.headTilt * 0.4, RIG.head.y + RIG.head.ry - 6, 7.5, 8, 0);
  ctx.save();
  const headX = shX + pose.headTilt * 0.9 + (o.look ?? 0) * 1.5;
  const headY = RIG.head.y + nod * 5 + breathe * 0.5;
  ctx.translate(headX, headY);
  ctx.rotate((pose.headTilt + nod * 6) * D2R * 0.5);
  // hair cap: a slightly fuller dome
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.ellipse(0, 0, RIG.head.rx, RIG.head.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // rim highlight on the dome
  ctx.strokeStyle = alpha(paper, 0.42);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, RIG.head.rx - 1.2, RIG.head.ry - 1.2, 0, -1.45, 0.25);
  ctx.stroke();
  // face
  const look = (o.look ?? 0) * 3.5;
  const blink = blinkAt(t);
  const ex = 7.6, ey = -2;
  ctx.fillStyle = paper;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * ex + look, ey, 2.7, 3.3 * (1 - blink * 0.92), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // brows
  ctx.strokeStyle = alpha(paper, 0.8);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * (ex - 3) + look, ey - 8.5);
    ctx.lineTo(sgn * (ex + 3) + look, ey - 9.5 + (sgn > 0 ? -0.6 : 0));
    ctx.stroke();
  }
  // mouth (viseme-shaped)
  const talk = o.talk ?? (o.wordTimes ? talkAt(t, o.wordTimes) : 0);
  const vis: Viseme = o.wordTimes && o.wordTexts && o.beatT !== undefined ? visemeAt(o.beatT, o.wordTimes, o.wordTexts) : 'X';
  const mw = vis === 'D' || vis === 'H' ? 7.5 : vis === 'F' || vis === 'E' ? 4.2 : 6;
  const mh = 0.8 + (vis === 'A' ? talk * 2 : talk * 7.5);
  ctx.fillStyle = alpha(paper, 0.92);
  ctx.beginPath();
  ctx.ellipse(look * 0.6, 11.5, mw, Math.max(0.9, mh), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ── near arm (in front)
  limb(shR[0], shR[1], near.ex, near.ey, 9, 6.8, ink, 0.05);
  limb(near.ex, near.ey, near.hx, near.hy, 6.6, 4.8, ink, -0.06);
  // cuff
  {
    const aL = near.aL * D2R;
    const bx = near.hx - Math.sin(aL) * 5.5, by = near.hy - Math.cos(aL) * 5.5;
    ctx.strokeStyle = alpha(paper, 0.6);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - Math.cos(aL) * 4.4, by + Math.sin(aL) * 4.4);
    ctx.lineTo(bx + Math.cos(aL) * 4.4, by - Math.sin(aL) * 4.4);
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(near.hx, near.hy, RIG.hand, 0, Math.PI * 2); ctx.fill();
  if (pose.index) {
    const aL = near.aL * D2R;
    ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(near.hx, near.hy);
    ctx.lineTo(near.hx + Math.sin(aL) * 11, near.hy + Math.cos(aL) * 11);
    ctx.stroke();
  }
  if (o.holdCard) {
    ctx.save();
    ctx.translate(near.hx + 4, near.hy - 10);
    ctx.rotate(-0.12);
    ctx.fillStyle = paper;
    ctx.fillRect(-26, -34, 52, 68);
    ctx.strokeStyle = alpha(ink, 0.2); ctx.lineWidth = 1.2; ctx.strokeRect(-26, -34, 52, 68);
    ctx.fillStyle = o.holdCard.tone ?? accent;
    ctx.font = '600 15px "DM Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(o.holdCard.value, 0, -4);
    ctx.fillStyle = alpha(ink, 0.7);
    ctx.font = '500 7px "Manrope", sans-serif';
    ctx.fillText(o.holdCard.label.slice(0, 14), 0, 10);
    ctx.restore();
  }
  ctx.restore();

  // hand position in screen space (for scenes that tap a datum)
  const sx = o.flip ? -1 : 1;
  return { handX: cx + sx * scale * (near.hx + hipX), handY: groundY + scale * (near.hy + bob) };
}
