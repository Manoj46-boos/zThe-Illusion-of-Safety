/**
 * Thumbnails — the script's three packaging concepts, drawn in the house
 * register (1280×720). Documentary typography, no faces, no arrows.
 *   0 "THE CLAUSE" · 1 "FOUR VERDICTS" · 2 "THE COLUMN"
 */

import { pal, alpha, W, H, surface, roundRect, label, text, setFont, wrap, FONT_DISPLAY, FONT_MONO, FONT_UI, setRegister, toneColor } from './theme';
import { pressureWash, isobarField, stamp } from './effects';
import { seasonMap } from './charts';

export function drawThumbnail(ctx: CanvasRenderingContext2D, w: number, h: number, variant: number): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.scale(w / W, h / H);
  setRegister(variant === 1 ? 1 : 0);
  const p = pal();
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, W, H);
  pressureWash(ctx, 0, variant === 1 ? p.ember : p.storm, 1.3);
  isobarField(ctx, 0, 1.4);

  if (variant === 0) {
    // THE CLAUSE — a filing page, one amber sentence, the coupon in small caps
    surface(ctx, 300, 150, 1320, 760, { r: 8 });
    label(ctx, 'VICTORY PIONEER ILS INTERVAL FUND · STATEMENT OF ADDITIONAL INFORMATION', 360, 220, { size: 18, color: p.ink3, track: 0.18 });
    const lines = ['The Fund may invest in insurance-linked securities, including catastrophe bonds issued by special purpose vehicles.',
      'These instruments are subject to the risk that a qualifying catastrophe event will occur during the risk period.'];
    lines.forEach((ln) => wrap(ctx, ln, 1200, { size: 34, family: FONT_DISPLAY }).forEach((l, i) => text(ctx, l, 360, 300 + i * 48 + (ln === lines[1] ? 40 : 0), { size: 34, weight: 500, family: FONT_DISPLAY, color: p.ink2 })));
    ctx.fillStyle = alpha(p.amber, 0.5);
    roundRect(ctx, 340, 420, 1240, 120, 6); ctx.fill();
    text(ctx, '"could lose a portion or all of the principal', 380, 476, { size: 46, weight: 600, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'it has invested in an ILS."', 380, 524, { size: 46, weight: 600, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'SEC EDGAR · 2026', 1540, 860, { size: 20, color: p.ink3, family: FONT_MONO, align: 'right' });
    label(ctx, '8.41% COUPON', 360, 860, { size: 34, color: toneColor('storm'), track: 0.2 });
  } else if (variant === 1) {
    // FOUR VERDICTS — the track, four tags, SAME STORM.
    seasonMap(ctx, 160, 120, 1600, 560, [{ pts: [[0.84, 0.2], [0.76, 0.34], [0.7, 0.46], [0.6, 0.56]], tone: 'ember' }], 5000, 0, 'HURRICANE Ian · SEPTEMBER 2022'.toUpperCase());
    const tags = [['−100%', 'ember', 300], ['≈ −100%', 'ember', 720], ['PAR', 'glass', 1140], ['REDEEMED', 'glass', 1450]];
    tags.forEach(([t, tone, x]) => stamp(ctx, t as string, (x as number) + 110, 560, 1000, toneColor(tone as string), 34));
    text(ctx, 'SAME STORM.', 160, 820, { size: 120, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, 'Four bonds. Four verdicts.', 160, 890, { size: 44, weight: 500, family: FONT_DISPLAY, italic: true, color: p.ink2 });
  } else {
    // THE COLUMN — one row shifting NON-METRO → METRO
    surface(ctx, 220, 170, 1480, 560, { r: 10 });
    label(ctx, 'CATASTROPHE EVENT REPORT · 2011 RISK PERIOD', 270, 240, { size: 18, color: p.ink3, track: 0.18 });
    const heads = ['EVENT', 'LOCATION', 'NON-METRO', 'METRO'];
    heads.forEach((hd, i) => label(ctx, hd, 270 + [0, 260, 700, 1000][i], 310, { size: 20, color: p.ink3, track: 0.18 }));
    const rows = [['EVENT 11-042', 'Joplin, MO', 0], ['EVENT 11-077', 'Springfield, MA', 1], ['EVENT 11-104', 'Tuscaloosa, AL', 2]];
    rows.forEach(([ev, loc, cls], i) => {
      const y = 380 + i * 100;
      text(ctx, ev as string, 270, y, { size: 28, family: FONT_MONO, color: p.ink2 });
      text(ctx, loc as string, 530, y, { size: 32, weight: 500, color: p.ink });
      const x = 270 + (cls === 2 ? 1000 : (i === 2 ? 700 : 850 + i * 120));
      setFont(ctx, 20, 600, FONT_UI);
      ctx.fillStyle = cls === 2 || i === 2 ? alpha(p.amber, 0.9) : alpha(p.storm, 0.14);
      roundRect(ctx, x, y - 34, 170, 46, 4); ctx.fill();
      ctx.fillStyle = cls === 2 || i === 2 ? alpha(p.paper, 0.95) : toneColor('storm');
      ctx.textBaseline = 'middle'; ctx.fillText(cls === 2 || i === 2 ? 'METRO' : 'NON-METRO', x + 16, y - 10); ctx.textBaseline = 'alphabetic';
    });
    text(ctx, 'THIS LINE ERASED', 220, 850, { size: 96, weight: 500, family: FONT_DISPLAY, color: p.ink });
    text(ctx, '$100M.', 220, 940, { size: 96, weight: 500, family: FONT_DISPLAY, italic: true, color: toneColor('ember') });
  }
  ctx.restore();
}
