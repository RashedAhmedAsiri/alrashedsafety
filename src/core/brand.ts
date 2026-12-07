// The Alrasheed brand. The logo itself (book-top shield + Sahm's face + «الراشد») lives in ./logoPaths.ts and is
// drawn by drawHatIcon / drawWordmark below and by ui/Logo.tsx + ui/BrandMark.tsx. Older notes:
// The Alrasheed brand, kept deliberately simple (flat colour, few shapes, no outlines or gloss):
//
//   Wordmark  «الراشد» in the app's own font (IBM Plex Sans Arabic Bold) where the three dots of the ش
//             are replaced by one small yellow hard hat, Sahm's hat. The text drawn is «الراسد» (the
//             same letters without the dots, identical advance width) and the hat sits where the dots
//             would be. Hat position measured from the font: the dots of the ش span x −0.33…−0.04 em
//             from the word's centre and y −0.64…−0.37 em above the baseline.
//   Hat icon  the app icon, favicon and robot chest badge: the hard hat as a pictogram on a navy tile,
//             half-circle dome, brim, one cut for the ridge and a teal dot for his beacon light.
//             Same drawing as public/icons/icon.svg (512 × 512 box).

import { LOCKUP_BOX, LOGO_CUT, LOGO_INK, NAME_OFFSET, NAME_PATHS, SHIELD_BOX, SHIELD_PATHS } from './logoPaths';

export const BRAND = {
  ink: '#1E2A3B',
  hat: '#FFC93C',
  teal: '#14B8A6',
  beacon: '#2DD4BF',
  paper: '#FFF8EC',
} as const;

/** The word as drawn (ش without its dots); the hat stands in for the dots. */
export const WORD_DOTLESS = 'الراسد';
export const WORD_FONT = '"IBM Plex Sans Arabic", sans-serif';
/** Wordmark metrics in em, x from the word's centre (text-anchor middle, RTL), y up from the baseline is negative. */
export const WORDMARK = {
  width: 2.478,
  ascent: 0.74,
  descent: 0.24,
  hat: { cx: -0.185, brimTop: -0.425, brimH: 0.055, brimW: 0.4, domeRx: 0.152, domeRy: 0.165 },
} as const;

/** The hat for the wordmark as an SVG path in em units (dome + brim), centred on the dots' place. */
export function wordHatPath(): string {
  const h = WORDMARK.hat;
  const r = h.brimH / 2;
  const x0 = h.cx - h.brimW / 2;
  const x1 = h.cx + h.brimW / 2;
  const y0 = h.brimTop;
  const y1 = h.brimTop + h.brimH;
  const n = (v: number) => +v.toFixed(4);
  return (
    `M${n(h.cx - h.domeRx)} ${n(y0)} A${n(h.domeRx)} ${n(h.domeRy)} 0 0 1 ${n(h.cx + h.domeRx)} ${n(y0)} Z ` +
    `M${n(x0 + r)} ${n(y0)} H${n(x1 - r)} A${n(r)} ${n(r)} 0 0 1 ${n(x1 - r)} ${n(y1)} H${n(x0 + r)} A${n(r)} ${n(r)} 0 0 1 ${n(x0 + r)} ${n(y0)} Z`
  );
}

/** Draws «الراشد» (the approved logo's outlined name) centred on x, with its baseline at y, sized like a `px` font. */
export function drawWordmark(ctx: CanvasRenderingContext2D, x: number, y: number, px: number, color: string = LOGO_INK) {
  const s = (0.74 * px) / 100; // name outlines: ascender top ~4, baseline ~104 in their own units
  ctx.save();
  ctx.translate(x - 160 * s, y - 104 * s);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  for (const d of NAME_PATHS) ctx.fill(new Path2D(d));
  ctx.restore();
}

/** Hard hat icon shapes in a 512 × 512 box (drawn without the tile when it sits on something navy). */
export const HAT_ICON = {
  tile: { r: 112, fill: BRAND.ink },
  dome: 'M96 318 A160 160 0 0 1 416 318 Z',
  brim: { x: 64, y: 318, w: 384, h: 40, r: 20 },
  ridge: { x: 238, y: 160, w: 36, h: 158 },
  beacon: { cx: 256, cy: 112, r: 28 },
} as const;

/** Draws the logo shield (book-top shield with Sahm's face) centred on (cx, cy) in a `size` px square.
 *  With tile, a white rounded tile sits behind it (the app icon); without, just the shield. Name kept for callers. */
export function drawHatIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, { tile = true } = {}) {
  ctx.save();
  if (tile) {
    ctx.fillStyle = LOGO_CUT;
    ctx.beginPath();
    ctx.roundRect(cx - size / 2, cy - size / 2, size, size, size * 0.22);
    ctx.fill();
  }
  const h = size * (tile ? 0.73 : 0.96);
  const s = h / SHIELD_BOX.h;
  ctx.translate(cx - (SHIELD_BOX.x + SHIELD_BOX.w / 2) * s, cy - (SHIELD_BOX.y + SHIELD_BOX.h / 2) * s);
  ctx.scale(s, s);
  for (const [d, k] of SHIELD_PATHS) {
    ctx.fillStyle = k === 'ink' ? LOGO_INK : LOGO_CUT;
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
}

/** Draws the full logo (name above the shield, as in ui/Logo.tsx) centred on (cx, cy), `h` px tall. */
export function drawLogoLockup(ctx: CanvasRenderingContext2D, cx: number, cy: number, h: number, color: string = LOGO_INK) {
  const s = h / LOCKUP_BOX.h;
  ctx.save();
  ctx.translate(cx - (LOCKUP_BOX.x + LOCKUP_BOX.w / 2) * s, cy - (LOCKUP_BOX.y + LOCKUP_BOX.h / 2) * s);
  ctx.scale(s, s);
  ctx.save();
  ctx.translate(NAME_OFFSET.x, NAME_OFFSET.y);
  ctx.fillStyle = color;
  for (const d of NAME_PATHS) ctx.fill(new Path2D(d));
  ctx.restore();
  for (const [d, k] of SHIELD_PATHS) {
    ctx.fillStyle = k === 'ink' ? color : LOGO_CUT;
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
}

/** Draws the logo side by side for wide signs: the shield on the right (reading side), «الراشد» on its
 *  left, centred on (cx, cy), `h` px tall (the shield's height). About 2.8 h wide. */
export function drawLogoWide(ctx: CanvasRenderingContext2D, cx: number, cy: number, h: number, color: string = LOGO_INK) {
  const shieldW = (SHIELD_BOX.w / SHIELD_BOX.h) * h;
  const px = h * 0.78;
  const nameW = 2.37 * px;
  const gap = h * 0.16;
  const total = shieldW + gap + nameW;
  const left = cx - total / 2;
  drawHatIcon(ctx, left + nameW + gap + shieldW / 2, cy, h / 0.96, { tile: false });
  drawWordmark(ctx, left + nameW / 2, cy + px * 0.3, px, color);
}
