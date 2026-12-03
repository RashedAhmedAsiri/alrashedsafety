// Shared 2D drawing helpers for the smartboard games (canvas 1280 x 744, see ./types.ts).
// Everything is drawn with plain canvas paths in the app's flat toy style: no images, works offline.
import { FONT_FAMILY } from '../core/fonts';

export type G = CanvasRenderingContext2D;
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const INK = '#1E2A3B';
export const PAPER = '#FFF8EC';
export const ROAD = '#3A3F47';
export const WALK = '#D9CDB4';
export const GRASS = '#7CC36A';
export const SKY = '#BFE6FF';

export const hit = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}

export function fillRR(g: G, x: number, y: number, w: number, h: number, r: number, color: string) {
  rr(g, x, y, w, h, r);
  g.fillStyle = color;
  g.fill();
}

export function circle(g: G, x: number, y: number, r: number, color: string) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}

export function text(g: G, s: string, x: number, y: number, size: number, color = INK, weight = 700, align: CanvasTextAlign = 'center') {
  g.font = `${weight} ${size}px ${FONT_FAMILY}`;
  g.direction = 'rtl';
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(s, x, y);
}

/** Centered multi-line text wrapped to maxW (RTL). Returns the height used. */
export function wrap(g: G, s: string, x: number, y: number, maxW: number, size: number, color = INK, weight = 500, lineH = 1.45): number {
  g.font = `${weight} ${size}px ${FONT_FAMILY}`;
  g.direction = 'rtl';
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  lines.forEach((l, i) => text(g, l, x, y + i * size * lineH, size, color, weight));
  return lines.length * size * lineH;
}

/** A chunky toy button (solid color, darker edge, white label). */
export function button(g: G, b: Box, label: string, color: string, pressed = false, size = 30) {
  const d = pressed ? 2 : 7;
  fillRR(g, b.x, b.y + 7, b.w, b.h, 22, shade(color, -0.25));
  fillRR(g, b.x, b.y + 7 - d, b.w, b.h, 22, color);
  text(g, label, b.x + b.w / 2, b.y + 7 - d + b.h / 2 + 2, size, '#fff');
}

/** Darken (k < 0) or lighten (k > 0) a #RRGGBB color. */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  const r = f((n >> 16) & 255);
  const gg = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1)}`;
}

export function star(g: G, x: number, y: number, r: number, color: string) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr2 = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

export function heart(g: G, x: number, y: number, s: number, color: string) {
  g.beginPath();
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.95, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  g.fillStyle = color;
  g.fill();
}

export function check(g: G, x: number, y: number, s: number, color = '#22B573') {
  g.strokeStyle = color;
  g.lineWidth = s * 0.22;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - s * 0.45, y);
  g.lineTo(x - s * 0.1, y + s * 0.35);
  g.lineTo(x + s * 0.5, y - s * 0.4);
  g.stroke();
}

export function cross(g: G, x: number, y: number, s: number, color = '#E5484D') {
  g.strokeStyle = color;
  g.lineWidth = s * 0.22;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - s * 0.4, y - s * 0.4);
  g.lineTo(x + s * 0.4, y + s * 0.4);
  g.moveTo(x + s * 0.4, y - s * 0.4);
  g.lineTo(x - s * 0.4, y + s * 0.4);
  g.stroke();
}

const SKINS = ['#F2C9A0', '#E0AC7E', '#C68E5E', '#A86F45', '#8A5636'];

/** A cartoon child seen from the front, feet at (x, y), height about 2.6 * s. */
export function kid(g: G, x: number, y: number, s: number, shirt: string, o: { skin?: number; bag?: string; walk?: number; arm?: number; cap?: string; girl?: boolean } = {}) {
  const skin = SKINS[(o.skin ?? 1) % SKINS.length];
  const w = o.walk ?? 0;
  const dark = shade(shirt, -0.22);
  // ground shadow
  g.globalAlpha = 0.22;
  g.beginPath();
  g.ellipse(x, y + s * 0.02, s * 0.62, s * 0.13, 0, 0, Math.PI * 2);
  g.fillStyle = '#000';
  g.fill();
  g.globalAlpha = 1;
  // legs (trousers with a darker inner edge) and shoes with white soles
  const legL = Math.max(0, w) * s * 0.12;
  const legR = Math.max(0, -w) * s * 0.12;
  fillRR(g, x - s * 0.32, y - s * 0.95 + legL, s * 0.26, s * 0.95, s * 0.1, '#2B3A55');
  fillRR(g, x + s * 0.06, y - s * 0.95 + legR, s * 0.26, s * 0.95, s * 0.1, '#2B3A55');
  fillRR(g, x - s * 0.1, y - s * 0.95 + legL, s * 0.04, s * 0.8, s * 0.02, '#22304A');
  fillRR(g, x - s * 0.4, y - s * 0.16 + legL, s * 0.38, s * 0.17, s * 0.08, '#3A3F4B');
  fillRR(g, x + s * 0.02, y - s * 0.16 + legR, s * 0.38, s * 0.17, s * 0.08, '#3A3F4B');
  fillRR(g, x - s * 0.4, y - s * 0.04 + legL, s * 0.38, s * 0.06, s * 0.03, '#F4F4F4');
  fillRR(g, x + s * 0.02, y - s * 0.04 + legR, s * 0.38, s * 0.06, s * 0.03, '#F4F4F4');
  // backpack behind, with a top handle
  if (o.bag) {
    fillRR(g, x - s * 0.58, y - s * 1.98, s * 1.16, s * 1.0, s * 0.22, shade(o.bag, -0.2));
    fillRR(g, x - s * 0.55, y - s * 1.95, s * 1.1, s * 0.95, s * 0.2, o.bag);
  }
  // body: shirt with a side shade, collar and hem
  fillRR(g, x - s * 0.45, y - s * 1.85, s * 0.9, s * 1.0, s * 0.25, shirt);
  fillRR(g, x + s * 0.22, y - s * 1.8, s * 0.2, s * 0.9, s * 0.18, dark);
  g.beginPath();
  g.moveTo(x - s * 0.18, y - s * 1.85);
  g.lineTo(x, y - s * 1.68);
  g.lineTo(x + s * 0.18, y - s * 1.85);
  g.closePath();
  g.fillStyle = shade(shirt, 0.35);
  g.fill();
  fillRR(g, x - s * 0.45, y - s * 0.96, s * 0.9, s * 0.1, s * 0.05, dark);
  // bag straps over the shoulders
  if (o.bag) {
    fillRR(g, x - s * 0.36, y - s * 1.84, s * 0.1, s * 0.75, s * 0.05, shade(o.bag, -0.3));
    fillRR(g, x + s * 0.26, y - s * 1.84, s * 0.1, s * 0.75, s * 0.05, shade(o.bag, -0.3));
  }
  // arms (sleeve, skin, hand)
  const a = o.arm ?? 0;
  for (const side of [-1, 1] as const) {
    g.save();
    g.translate(x + side * s * 0.45, y - s * 1.7);
    g.rotate(side < 0 ? 0.15 + w * 0.3 : -0.15 - w * 0.3 - a);
    const ox = side < 0 ? -s * 0.2 : -s * 0.02;
    fillRR(g, ox, 0, s * 0.22, s * 0.8, s * 0.1, skin);
    fillRR(g, ox, 0, s * 0.22, s * 0.36, s * 0.1, side < 0 ? shirt : dark);
    circle(g, ox + s * 0.11, s * 0.85, s * 0.13, skin);
    g.restore();
  }
  // neck, head, ears
  fillRR(g, x - s * 0.1, y - s * 1.95, s * 0.2, s * 0.16, s * 0.05, shade(skin, -0.1));
  circle(g, x - s * 0.5, y - s * 2.22, s * 0.11, shade(skin, -0.06));
  circle(g, x + s * 0.5, y - s * 2.22, s * 0.11, shade(skin, -0.06));
  circle(g, x, y - s * 2.25, s * 0.5, skin);
  if (o.girl) {
    g.beginPath();
    g.arc(x, y - s * 2.3, s * 0.56, Math.PI, 0);
    g.fillStyle = '#2E2A28';
    g.fill();
    fillRR(g, x - s * 0.58, y - s * 2.35, s * 0.2, s * 0.7, s * 0.1, '#2E2A28');
    fillRR(g, x + s * 0.38, y - s * 2.35, s * 0.2, s * 0.7, s * 0.1, '#2E2A28');
  } else {
    g.beginPath();
    g.arc(x, y - s * 2.32, s * 0.52, Math.PI * 1.02, Math.PI * 1.98);
    g.quadraticCurveTo(x + s * 0.2, y - s * 2.42, x - s * 0.05, y - s * 2.36);
    g.quadraticCurveTo(x - s * 0.3, y - s * 2.45, x - s * 0.51, y - s * 2.3);
    g.fillStyle = '#2E2A28';
    g.fill();
    g.globalAlpha = 0.35;
    g.beginPath();
    g.ellipse(x - s * 0.15, y - s * 2.66, s * 0.18, s * 0.05, -0.3, 0, Math.PI * 2);
    g.fillStyle = '#8A7F78';
    g.fill();
    g.globalAlpha = 1;
  }
  if (o.cap) {
    g.beginPath();
    g.arc(x, y - s * 2.45, s * 0.52, Math.PI, 0);
    g.fillStyle = o.cap;
    g.fill();
    fillRR(g, x - s * 0.1, y - s * 2.5, s * 0.75, s * 0.14, s * 0.07, shade(o.cap, -0.2));
    circle(g, x, y - s * 2.96, s * 0.06, shade(o.cap, -0.2));
  }
  // eyes with a shine, brows, cheeks, smile
  circle(g, x - s * 0.18, y - s * 2.22, s * 0.075, INK);
  circle(g, x + s * 0.18, y - s * 2.22, s * 0.075, INK);
  circle(g, x - s * 0.16, y - s * 2.245, s * 0.025, '#FFFFFF');
  circle(g, x + s * 0.2, y - s * 2.245, s * 0.025, '#FFFFFF');
  g.strokeStyle = '#2E2A28';
  g.lineWidth = s * 0.04;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - s * 0.27, y - s * 2.36);
  g.lineTo(x - s * 0.1, y - s * 2.38);
  g.moveTo(x + s * 0.1, y - s * 2.38);
  g.lineTo(x + s * 0.27, y - s * 2.36);
  g.stroke();
  g.globalAlpha = 0.35;
  circle(g, x - s * 0.3, y - s * 2.1, s * 0.08, '#FF7A7A');
  circle(g, x + s * 0.3, y - s * 2.1, s * 0.08, '#FF7A7A');
  g.globalAlpha = 1;
  g.beginPath();
  g.arc(x, y - s * 2.1, s * 0.15, 0.2 * Math.PI, 0.8 * Math.PI);
  g.strokeStyle = INK;
  g.lineWidth = s * 0.05;
  g.stroke();
}

/** A child seen from above (for top-down maps), centre (x, y), radius about s. */
export function kidTop(g: G, x: number, y: number, s: number, shirt: string, bag?: string) {
  g.globalAlpha = 0.22;
  g.beginPath();
  g.ellipse(x + s * 0.15, y + s * 0.2, s * 1.1, s * 0.7, 0, 0, Math.PI * 2);
  g.fillStyle = '#000';
  g.fill();
  g.globalAlpha = 1;
  circle(g, x - s * 0.95, y - s * 0.1, s * 0.28, '#E0AC7E');
  circle(g, x + s * 0.95, y - s * 0.1, s * 0.28, '#E0AC7E');
  fillRR(g, x - s, y - s * 0.55, s * 2, s * 1.1, s * 0.5, shirt);
  fillRR(g, x - s, y + s * 0.15, s * 2, s * 0.4, s * 0.2, shade(shirt, -0.18));
  if (bag) {
    fillRR(g, x - s * 0.62, y + s * 0.18, s * 1.24, s * 0.66, s * 0.22, shade(bag, -0.2));
    fillRR(g, x - s * 0.6, y + s * 0.2, s * 1.2, s * 0.58, s * 0.2, bag);
    fillRR(g, x - s * 0.3, y + s * 0.5, s * 0.6, s * 0.18, s * 0.08, shade(bag, 0.25));
  }
  circle(g, x, y - s * 0.05, s * 0.62, '#2E2A28');
  g.globalAlpha = 0.35;
  circle(g, x - s * 0.18, y - s * 0.25, s * 0.2, '#8A7F78');
  g.globalAlpha = 1;
}

/** A car seen from above, centre (x, y), length w along the travel direction (dir 1 = right, -1 = left). */
export function carTop(g: G, x: number, y: number, w: number, color: string, dir: 1 | -1 = 1, lights: 'none' | 'brake' | 'reverse' = 'none') {
  const h = w * 0.5;
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  // shadow and wheels peeking out
  fillRR(g, -w / 2 + 4, -h / 2 + 6, w, h, h * 0.3, 'rgba(0,0,0,0.28)');
  for (const wx of [-w * 0.3, w * 0.28]) for (const wy of [-h / 2 - 2, h / 2 - 8]) fillRR(g, wx - w * 0.07, wy, w * 0.14, 10, 4, '#15171B');
  // body with a lighter roof-line highlight
  fillRR(g, -w / 2, -h / 2, w, h, h * 0.3, shade(color, -0.12));
  fillRR(g, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, h * 0.28, color);
  fillRR(g, -w * 0.4, -h * 0.06, w * 0.8, h * 0.12, h * 0.06, shade(color, 0.18));
  // bonnet crease lines
  g.strokeStyle = shade(color, -0.18);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(w * 0.3, -h * 0.28);
  g.lineTo(w * 0.46, -h * 0.22);
  g.moveTo(w * 0.3, h * 0.28);
  g.lineTo(w * 0.46, h * 0.22);
  g.stroke();
  // cabin: windscreen, roof, rear screen, side windows
  fillRR(g, -w * 0.3, -h * 0.4, w * 0.58, h * 0.8, h * 0.18, '#26303C');
  const ws = g.createLinearGradient(w * 0.12, 0, w * 0.3, 0);
  ws.addColorStop(0, '#7FB9DC');
  ws.addColorStop(1, '#CDEBFA');
  g.fillStyle = ws;
  rr(g, w * 0.12, -h * 0.36, w * 0.16, h * 0.72, h * 0.1);
  g.fill();
  fillRR(g, -w * 0.28, -h * 0.33, w * 0.1, h * 0.66, h * 0.08, '#8FC6E6');
  fillRR(g, -w * 0.16, -h * 0.36, w * 0.27, h * 0.72, h * 0.14, shade(color, -0.08));
  fillRR(g, -w * 0.12, -h * 0.3, w * 0.18, h * 0.1, 3, shade(color, 0.22));
  // mirrors
  fillRR(g, w * 0.1, -h / 2 - 6, w * 0.06, 8, 3, shade(color, -0.25));
  fillRR(g, w * 0.1, h / 2 - 2, w * 0.06, 8, 3, shade(color, -0.25));
  // head lamps (front) and tail lamps (rear)
  fillRR(g, w / 2 - w * 0.05, -h * 0.42, w * 0.05, h * 0.18, 3, '#FFF6C9');
  fillRR(g, w / 2 - w * 0.05, h * 0.24, w * 0.05, h * 0.18, 3, '#FFF6C9');
  const tail = lights === 'reverse' ? '#FFFFFF' : lights === 'brake' ? '#FF2A2A' : '#9E2A2A';
  fillRR(g, -w / 2, -h * 0.42, w * 0.05, h * 0.18, 3, tail);
  fillRR(g, -w / 2, h * 0.24, w * 0.05, h * 0.18, 3, tail);
  if (lights !== 'none') {
    const glow = g.createRadialGradient(-w / 2, 0, 2, -w / 2, 0, h * 0.9);
    glow.addColorStop(0, lights === 'reverse' ? 'rgba(255,255,255,0.75)' : 'rgba(255,40,40,0.6)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(-w / 2, 0, h * 0.9, Math.PI / 2, Math.PI * 1.5);
    g.fill();
  }
  g.restore();
}

/** A car seen from the side, wheels on y, facing right when dir = 1, length w. */
export function carSide(g: G, x: number, y: number, w: number, color: string, dir: 1 | -1 = 1, lights: 'none' | 'reverse' | 'brake' = 'none') {
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  const h = w * 0.36;
  g.globalAlpha = 0.25;
  g.beginPath();
  g.ellipse(0, -2, w * 0.52, h * 0.1, 0, 0, Math.PI * 2);
  g.fillStyle = '#000';
  g.fill();
  g.globalAlpha = 1;
  // cabin
  g.beginPath();
  g.moveTo(-w * 0.34, -h * 0.84);
  g.lineTo(-w * 0.21, -h * 1.32);
  g.quadraticCurveTo(-w * 0.18, -h * 1.36, -w * 0.14, -h * 1.36);
  g.lineTo(w * 0.13, -h * 1.36);
  g.quadraticCurveTo(w * 0.17, -h * 1.36, w * 0.19, -h * 1.3);
  g.lineTo(w * 0.32, -h * 0.84);
  g.closePath();
  g.fillStyle = shade(color, -0.06);
  g.fill();
  // body with a light top edge and a dark sill
  fillRR(g, -w / 2, -h * 0.88, w, h * 0.6, h * 0.2, color);
  fillRR(g, -w / 2 + 6, -h * 0.86, w - 12, h * 0.1, h * 0.05, shade(color, 0.25));
  fillRR(g, -w / 2 + 4, -h * 0.4, w - 8, h * 0.1, h * 0.05, shade(color, -0.3));
  // windows
  const glass = g.createLinearGradient(0, -h * 1.3, 0, -h * 0.88);
  glass.addColorStop(0, '#CDEBFA');
  glass.addColorStop(1, '#6FA9CC');
  g.fillStyle = glass;
  g.beginPath();
  g.moveTo(-w * 0.28, -h * 0.9);
  g.lineTo(-w * 0.18, -h * 1.26);
  g.lineTo(-w * 0.02, -h * 1.26);
  g.lineTo(-w * 0.02, -h * 0.9);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.02, -h * 0.9);
  g.lineTo(w * 0.02, -h * 1.26);
  g.lineTo(w * 0.14, -h * 1.26);
  g.lineTo(w * 0.26, -h * 0.9);
  g.closePath();
  g.fill();
  // door seams and handles
  g.strokeStyle = shade(color, -0.25);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -h * 1.26);
  g.lineTo(0, -h * 0.36);
  g.moveTo(-w * 0.27, -h * 0.88);
  g.lineTo(-w * 0.27, -h * 0.38);
  g.stroke();
  fillRR(g, -w * 0.12, -h * 0.74, w * 0.06, 5, 2, shade(color, -0.35));
  fillRR(g, w * 0.12, -h * 0.74, w * 0.06, 5, 2, shade(color, -0.35));
  // mirror
  fillRR(g, w * 0.22, -h * 1.0, w * 0.05, h * 0.1, 3, shade(color, -0.2));
  // wheels: tyre, rim, hub, arch
  for (const wx of [-w * 0.3, w * 0.3]) {
    g.beginPath();
    g.arc(wx, -h * 0.28, h * 0.36, Math.PI, 0);
    g.fillStyle = '#1F2228';
    g.fill();
    circle(g, wx, -h * 0.28, h * 0.3, '#1B1D22');
    circle(g, wx, -h * 0.28, h * 0.17, '#C9D1DA');
    circle(g, wx, -h * 0.28, h * 0.07, '#7D8590');
    for (let i = 0; i < 5; i++) {
      const an = (i / 5) * Math.PI * 2;
      circle(g, wx + Math.cos(an) * h * 0.12, -h * 0.28 + Math.sin(an) * h * 0.12, h * 0.025, '#7D8590');
    }
  }
  // bumpers and lamps
  fillRR(g, w / 2 - 12, -h * 0.5, 14, h * 0.14, 4, '#2A2D33');
  fillRR(g, -w / 2 - 2, -h * 0.5, 14, h * 0.14, 4, '#2A2D33');
  fillRR(g, w / 2 - 9, -h * 0.78, 9, h * 0.16, 3, '#FFF6C9');
  const tail = lights === 'reverse' ? '#FFFFFF' : lights === 'brake' ? '#FF2A2A' : '#B23030';
  fillRR(g, -w / 2, -h * 0.78, 9, h * 0.18, 3, tail);
  if (lights !== 'none') {
    g.globalAlpha = 0.4;
    circle(g, -w / 2 - 4, -h * 0.69, h * 0.3, lights === 'reverse' ? '#FFFFFF' : '#FF2A2A');
    g.globalAlpha = 1;
  }
  g.restore();
}

/** The yellow school bus from the side, wheels on y, facing right, length w. */
export function busSide(g: G, x: number, y: number, w: number, o: { door?: boolean; arm?: boolean } = {}) {
  const h = w * 0.32;
  g.save();
  g.translate(x, y);
  g.globalAlpha = 0.25;
  g.beginPath();
  g.ellipse(0, -2, w * 0.5, h * 0.08, 0, 0, Math.PI * 2);
  g.fillStyle = '#000';
  g.fill();
  g.globalAlpha = 1;
  // body and hood
  fillRR(g, -w / 2, -h, w * 0.86, h * 0.86, h * 0.12, '#E3A409');
  fillRR(g, -w / 2 + 3, -h + 3, w * 0.86 - 6, h * 0.82, h * 0.11, '#F7B80F');
  fillRR(g, w * 0.34, -h * 0.52, w * 0.16, h * 0.38, h * 0.1, '#F7B80F');
  fillRR(g, w * 0.47, -h * 0.44, w * 0.025, h * 0.2, 4, '#2A2D33'); // grille
  circle(g, w * 0.485, -h * 0.4, h * 0.04, '#FFF6C9'); // head lamp
  fillRR(g, -w / 2, -h * 0.98, w * 0.86, h * 0.06, h * 0.03, '#FFD24A'); // roof highlight
  // red and amber warning lamps on the cap
  circle(g, -w * 0.44, -h * 0.92, h * 0.035, '#C8202A');
  circle(g, -w * 0.4, -h * 0.92, h * 0.035, '#FFA41C');
  circle(g, w * 0.3, -h * 0.92, h * 0.035, '#FFA41C');
  circle(g, w * 0.34, -h * 0.92, h * 0.035, '#C8202A');
  // rub rails
  g.fillStyle = '#17191D';
  g.fillRect(-w / 2, -h * 0.4, w * 0.86, h * 0.04);
  g.fillRect(-w / 2, -h * 0.28, w * 0.86, h * 0.03);
  g.fillRect(-w / 2, -h * 0.58, w * 0.86, h * 0.025);
  // windows with frames, a sash line and a glint
  for (let i = 0; i < 6; i++) {
    const wx = -w * 0.46 + i * w * 0.11;
    fillRR(g, wx - 2, -h * 0.9 - 2, w * 0.09 + 4, h * 0.32 + 4, 5, '#17191D');
    const gl = g.createLinearGradient(0, -h * 0.9, 0, -h * 0.58);
    gl.addColorStop(0, '#CDEBFA');
    gl.addColorStop(1, '#79B3D6');
    g.fillStyle = gl;
    rr(g, wx, -h * 0.9, w * 0.09, h * 0.32, 4);
    g.fill();
    g.fillStyle = '#17191D';
    g.fillRect(wx, -h * 0.76, w * 0.09, 2);
    g.globalAlpha = 0.5;
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.moveTo(wx + 4, -h * 0.88);
    g.lineTo(wx + w * 0.03, -h * 0.88);
    g.lineTo(wx + 4, -h * 0.66);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
  }
  // door (folding, two leaves) and windscreen
  fillRR(g, w * 0.22 - 2, -h * 0.9 - 2, w * 0.1 + 4, h * 0.76 + 4, 5, '#17191D');
  if (o.door) fillRR(g, w * 0.22, -h * 0.9, w * 0.1, h * 0.72, 4, '#2A2D33');
  else {
    fillRR(g, w * 0.22, -h * 0.9, w * 0.048, h * 0.72, 4, '#9FD3F0');
    fillRR(g, w * 0.272, -h * 0.9, w * 0.048, h * 0.72, 4, '#9FD3F0');
  }
  fillRR(g, w * 0.335, -h * 0.9, w * 0.02, h * 0.38, 3, '#9FD3F0');
  text(g, 'مدرسة الراشد', -w * 0.15, -h * 0.5, Math.round(h * 0.13), '#17191D');
  // bumper
  fillRR(g, w * 0.44, -h * 0.2, w * 0.07, h * 0.08, 4, '#17191D');
  fillRR(g, -w / 2 - 4, -h * 0.22, w * 0.05, h * 0.08, 4, '#17191D');
  // wheels in black arches
  for (const wx of [-w * 0.3, w * 0.35]) {
    g.beginPath();
    g.arc(wx, -h * 0.12, h * 0.22, Math.PI, 0);
    g.fillStyle = '#17191D';
    g.fill();
    circle(g, wx, -h * 0.12, h * 0.17, '#1B1D22');
    circle(g, wx, -h * 0.12, h * 0.09, '#E8ECF1');
    circle(g, wx, -h * 0.12, h * 0.035, '#7D8590');
  }
  if (o.arm) {
    g.fillStyle = '#17191D';
    g.fillRect(w * 0.12, -h * 0.62, w * 0.05, 6);
    octagon(g, w * 0.2, -h * 0.6, h * 0.12, '#FFFFFF');
    octagon(g, w * 0.2, -h * 0.6, h * 0.105, '#D0262E');
    text(g, 'قف', w * 0.2, -h * 0.6, Math.round(h * 0.1), '#fff');
  }
  g.restore();
}

export function octagon(g: G, x: number, y: number, r: number, color: string) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

/** Car traffic light: 'red' | 'amber' | 'green'. Box centred on x, top at y, scale s (box 0.6s x 1.6s). */
export function trafficLight(g: G, x: number, y: number, s: number, on: 'red' | 'amber' | 'green' | 'off') {
  fillRR(g, x - s * 0.06, y + s * 1.5, s * 0.12, s * 1.6, 4, '#3A3E46');
  fillRR(g, x - s * 0.32, y, s * 0.64, s * 1.62, s * 0.14, '#202329');
  const lamps: ['red' | 'amber' | 'green', string, string][] = [
    ['red', '#FF3030', '#5A1A1D'],
    ['amber', '#FFB020', '#5A4012'],
    ['green', '#2BD46B', '#164A2A'],
  ];
  lamps.forEach(([k, onC, offC], i) => circle(g, x, y + s * 0.3 + i * s * 0.5, s * 0.2, on === k ? onC : offC));
}

/** Pedestrian signal: red standing man / green walking man. */
export function pedLight(g: G, x: number, y: number, s: number, on: 'red' | 'green' | 'off', blink = false) {
  fillRR(g, x - s * 0.05, y + s * 1.9, s * 0.1, s * 1.4, 4, '#3A3E46');
  fillRR(g, x - s * 0.45, y, s * 0.9, s * 2.0, s * 0.14, '#202329');
  const red = on === 'red';
  const green = on === 'green' && !blink;
  manIcon(g, x, y + s * 0.5, s * 0.36, red ? '#FF3030' : '#4A1C1E', false);
  manIcon(g, x, y + s * 1.5, s * 0.36, green ? '#2BD46B' : '#173A24', true);
}

export function manIcon(g: G, x: number, y: number, s: number, color: string, walking: boolean) {
  circle(g, x, y - s * 0.75, s * 0.2, color);
  g.strokeStyle = color;
  g.lineWidth = s * 0.22;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y - s * 0.5);
  g.lineTo(x, y + s * 0.15);
  if (walking) {
    g.moveTo(x, y + s * 0.15);
    g.lineTo(x - s * 0.35, y + s * 0.75);
    g.moveTo(x, y + s * 0.15);
    g.lineTo(x + s * 0.3, y + s * 0.75);
    g.moveTo(x, y - s * 0.35);
    g.lineTo(x - s * 0.35, y + s * 0.05);
    g.moveTo(x, y - s * 0.35);
    g.lineTo(x + s * 0.35, y - s * 0.05);
  } else {
    g.moveTo(x - s * 0.12, y + s * 0.15);
    g.lineTo(x - s * 0.12, y + s * 0.75);
    g.moveTo(x + s * 0.12, y + s * 0.15);
    g.lineTo(x + s * 0.12, y + s * 0.75);
    g.moveTo(x - s * 0.3, y - s * 0.4);
    g.lineTo(x - s * 0.3, y + s * 0.1);
    g.moveTo(x + s * 0.3, y - s * 0.4);
    g.lineTo(x + s * 0.3, y + s * 0.1);
  }
  g.stroke();
}

export function tree(g: G, x: number, y: number, s: number) {
  fillRR(g, x - s * 0.1, y - s * 0.9, s * 0.2, s * 0.9, 4, '#8A5A3A');
  circle(g, x, y - s * 1.2, s * 0.55, '#4FAE5A');
  circle(g, x - s * 0.3, y - s * 0.95, s * 0.38, '#5CBF66');
  circle(g, x + s * 0.32, y - s * 1.0, s * 0.4, '#47A052');
}

export function palm(g: G, x: number, y: number, s: number) {
  g.strokeStyle = '#9A6B43';
  g.lineWidth = s * 0.16;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + s * 0.2, y - s, x + s * 0.05, y - s * 1.8);
  g.stroke();
  g.fillStyle = '#3FA35B';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    g.beginPath();
    g.ellipse(x + s * 0.05 + Math.cos(a) * s * 0.45, y - s * 1.8 + Math.sin(a) * s * 0.3 + s * 0.15, s * 0.5, s * 0.12, a, 0, Math.PI * 2);
    g.fill();
  }
}

export function cloud(g: G, x: number, y: number, s: number, color = '#FFFFFF') {
  circle(g, x, y, s * 0.5, color);
  circle(g, x + s * 0.5, y + s * 0.1, s * 0.4, color);
  circle(g, x - s * 0.5, y + s * 0.12, s * 0.38, color);
  fillRR(g, x - s * 0.85, y + s * 0.05, s * 1.7, s * 0.42, s * 0.2, color);
}

export function sun(g: G, x: number, y: number, r: number) {
  g.strokeStyle = '#FFC93C';
  g.lineWidth = r * 0.14;
  g.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25);
    g.lineTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6);
    g.stroke();
  }
  circle(g, x, y, r, '#FFC93C');
}

/** Zebra crossing stripes across a vertical band (x0..x1) from y0 to y1, stripes running horizontally. */
export function zebraV(g: G, x0: number, x1: number, y0: number, y1: number) {
  g.fillStyle = '#F4F4F0';
  for (let y = y0 + 8; y < y1 - 8; y += 36) g.fillRect(x0, y, x1 - x0, 20);
}

/** Building facade with a parapet, framed windows, a door and an AC unit. */
export function house(g: G, x: number, y: number, w: number, h: number, color: string) {
  g.globalAlpha = 0.18;
  g.fillStyle = '#000';
  g.fillRect(x + 6, y - h + 6, w, h);
  g.globalAlpha = 1;
  fillRR(g, x, y - h, w, h, 6, color);
  g.fillStyle = shade(color, 0.12);
  g.fillRect(x, y - h, w * 0.12, h);
  g.fillStyle = shade(color, -0.15);
  g.fillRect(x - 6, y - h - 10, w + 12, 14);
  // crenellated parapet (local style)
  for (let px = x; px < x + w - 10; px += 22) g.fillRect(px, y - h - 18, 12, 9);
  const n = Math.max(1, Math.floor(w / 60));
  const rows = h > 120 ? 2 : 1;
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < n; i++) {
      const wx = x + 18 + i * 60;
      const wy = y - h + 22 + r * 62;
      fillRR(g, wx - 3, wy - 3, 40, 46, 5, shade(color, -0.25));
      const gl = g.createLinearGradient(0, wy, 0, wy + 40);
      gl.addColorStop(0, '#CDEBFA');
      gl.addColorStop(1, '#7FB4D6');
      g.fillStyle = gl;
      rr(g, wx, wy, 34, 40, 4);
      g.fill();
      g.fillStyle = shade(color, -0.25);
      g.fillRect(wx + 16, wy, 2, 40);
    }
  if (h > 70 && w > 90) {
    fillRR(g, x + w - 52, y - 54, 34, 54, 4, '#8A5A3A');
    circle(g, x + w - 24, y - 26, 2.5, '#FFD24A');
    fillRR(g, x + w - 60, y - h + 14, 30, 20, 3, '#DADDE2');
    g.fillStyle = '#9AA0A8';
    for (let k = 0; k < 4; k++) g.fillRect(x + w - 57, y - h + 18 + k * 4, 24, 1.5);
  }
}

/** Asphalt with a little grain. */
export function asphalt(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle = ROAD;
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < (w * h) / 900; i++) g.fillRect(x + ((i * 97.3) % w), y + ((i * 53.7) % h), 2, 2);
  g.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < (w * h) / 1400; i++) g.fillRect(x + ((i * 61.1) % w), y + ((i * 131.9) % h), 3, 2);
}

/** Sidewalk paving with tile joints. */
export function paving(g: G, x: number, y: number, w: number, h: number, tile = 44) {
  g.fillStyle = WALK;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(120,100,70,0.18)';
  g.lineWidth = 1.5;
  g.beginPath();
  for (let tx = x; tx <= x + w; tx += tile) {
    g.moveTo(tx, y);
    g.lineTo(tx, y + h);
  }
  for (let ty = y; ty <= y + h; ty += tile) {
    g.moveTo(x, ty);
    g.lineTo(x + w, ty);
  }
  g.stroke();
}

/** Grass with a few blades. */
export function lawn(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle = GRASS;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(40,110,50,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < (w * h) / 1600; i++) {
    const bx = x + ((i * 89.7) % w);
    const by = y + ((i * 47.3) % h);
    g.moveTo(bx, by);
    g.lineTo(bx - 2, by - 7);
    g.moveTo(bx + 4, by);
    g.lineTo(bx + 6, by - 6);
  }
  g.stroke();
}
