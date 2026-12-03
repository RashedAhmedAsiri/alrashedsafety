// Pixel-art toolkit for the smartboard games: every game draws on a small 320 x 186 canvas that is scaled up 4x
// with nearest-neighbour sampling, so every pixel is a crisp square. Characters are string sprites (one letter =
// one pixel, '.' = clear) with swappable palettes; vehicles and tiles are drawn from integer rectangles.

export const PW = 320;
export const PH = 186;
/** Low-res rows hidden under the runtime's top bar (70 px / 4). */
export const TOP = 18;

export type P = CanvasRenderingContext2D;

export function R(g: P, x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/* ------------------------------------------------------------------ sprites */

export type Pal = Record<string, string>;
const cache = new Map<string, HTMLCanvasElement>();

/** A sprite from rows of letters; cached per palette. */
export function spr(rows: string[], pal: Pal, key: string): HTMLCanvasElement {
  const k = key + JSON.stringify(pal);
  let c = cache.get(k);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const col = pal[ch];
      if (ch !== '.' && col) {
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
  cache.set(k, c);
  return c;
}

export function draw(g: P, s: HTMLCanvasElement, x: number, y: number, flip = false) {
  x = Math.round(x);
  y = Math.round(y);
  if (!flip) g.drawImage(s, x, y);
  else {
    g.save();
    g.translate(x + s.width, y);
    g.scale(-1, 1);
    g.drawImage(s, 0, 0);
    g.restore();
  }
}

const SKIN = ['#F2C9A0', '#E0AC7E', '#C68E5E', '#A86F45'];
export interface Look {
  shirt: string;
  pants?: string;
  hair?: string;
  skin?: number;
  bag?: string;
  vest?: boolean;
}
const pal = (l: Look): Pal => {
  const sk = SKIN[(l.skin ?? 1) % SKIN.length];
  return {
    H: l.hair ?? '#2B211D',
    S: sk,
    s: shadeHex(sk, -0.18),
    E: '#1B1D22',
    W: '#FFFFFF',
    M: '#B24A4A',
    T: l.shirt,
    t: shadeHex(l.shirt, -0.25),
    V: l.vest ? '#FFB020' : l.shirt,
    v: l.vest ? '#FFF27A' : shadeHex(l.shirt, -0.25),
    P: l.pants ?? '#2B3A55',
    K: '#3A3F4B',
    k: '#F4F4F4',
    B: l.bag ?? l.shirt,
    b: shadeHex(l.bag ?? l.shirt, -0.3),
  };
};

// Child, front view (top-down games), 10 x 16, two walking frames.
const KID_FRONT_TOP = [
  '...HHHH...',
  '..HHHHHH..',
  '.HHHHHHHH.',
  '.HSSSSSSH.',
  '.SEWSSEWS.',
  '.SSSSSSSS.',
  '..sSMMSs..',
  '..VTTTTV..',
  '.VvTTTTvV.',
  'SVTTTTTTVS',
  'S.tTTTTt.S',
  '..PPPPPP..',
];
const KID_FRONT_LEGS = [
  ['..PP..PP..', '..PP..PP..', '.KKK..KKK.', '.kkk..kkk.'],
  ['..PP..PP..', '..PP...PP.', '.KKK...KKK', '.kkk......'],
  ['..PP..PP..', '.PP...PP..', 'KKK...KKK.', '......kkk.'],
];
// Child, back view (walking up), same size.
const KID_BACK_TOP = [
  '...HHHH...',
  '..HHHHHH..',
  '.HHHHHHHH.',
  '.HHHHHHHH.',
  '.sHHHHHHs.',
  '..SSSSSS..',
  '..BBBBBB..',
  '.VBbbbbBV.',
  '.VBBBBBBV.',
  'SVBBBBBBVS',
  'S.tBBBBt.S',
  '..PPPPPP..',
];

export function kidFront(look: Look, frame: number, back = false): HTMLCanvasElement {
  const f = frame % 3;
  const rows = [...(back ? KID_BACK_TOP : KID_FRONT_TOP), ...KID_FRONT_LEGS[f]];
  return spr(rows, pal(look), `kf${back ? 'b' : ''}${f}`);
}

// Child, side view facing right (runner), 12 x 16, three running frames.
const KID_SIDE_TOP = [
  '....HHHH....',
  '...HHHHHH...',
  '..HHHHHHHH..',
  '..BHHSSSSS..',
  '.BBHSSSEWS..',
  '.BBHSSSSSS..',
  '.BBbsSSSM...',
  '.BBbTTTTT...',
  '.BBbTTTSTT..',
  '.BBbTTTTSS..',
  '..bbTTTTT...',
  '....PPPPP...',
];
const KID_SIDE_LEGS = [
  ['....PP.PP...', '...PP...PP..', '..KKK...KKK.', '............'],
  ['....PPPP....', '....PPPP....', '....KKKK....', '............'],
  ['...PP..PP...', '..PP....PP..', '.KKK.....KK.', '..........K.'],
];
export function kidSide(look: Look, frame: number, jump = false): HTMLCanvasElement {
  const f = jump ? 2 : frame % 3;
  return spr([...KID_SIDE_TOP, ...KID_SIDE_LEGS[f]], pal(look), `ks${f}`);
}

// A grown-up (stranger: dark coat, cap and sunglasses; or a police officer / teacher), 12 x 22.
const ADULT = [
  '...CCCCCC...',
  '..CCCCCCCC..',
  '.ccCCCCCCcc.',
  '...SSSSSS...',
  '...GGSSGG...',
  '...SSSSSS...',
  '....SMMS....',
  '...TTTTTT...',
  '..TTTTTTTT..',
  '.TTTTXTTTTT.',
  '.TTTTXTTTTT.',
  '.TTTTTTTTTT.',
  '.STTTTTTTTS.',
  '.S.TTTTTT.S.',
  '...TTTTTT...',
  '...PPPPPP...',
  '...PP..PP...',
  '...PP..PP...',
  '...PP..PP...',
  '...PP..PP...',
  '..KKK..KKK..',
  '............',
];
export function adult(kind: 'stranger' | 'police' | 'teacher', frame = 0): HTMLCanvasElement {
  const p: Pal =
    kind === 'stranger'
      ? { C: '#2A2D33', c: '#1B1D22', S: '#D9A77A', G: '#0E0F12', M: '#7A3A3A', T: '#4B5263', X: '#3A3F4B', P: '#2A2D33', K: '#16181C' }
      : kind === 'police'
        ? { C: '#1E3A7A', c: '#162B5C', S: '#E0AC7E', G: '#1B1D22', M: '#B24A4A', T: '#2F5BB7', X: '#FFD24A', P: '#1E2A44', K: '#16181C' }
        : { C: '#FFFFFF', c: '#E6E6E6', S: '#C68E5E', G: '#1B1D22', M: '#B24A4A', T: '#FFFFFF', X: '#22B573', P: '#E9E2D0', K: '#5A4636' };
  const rows = ADULT.map((r, i) => (i >= 16 && frame % 2 ? (i % 2 ? r.replace('PP..PP', '.PP.PP') : r) : r));
  return spr(rows, p, `ad${kind}${frame % 2}`);
}

/* ------------------------------------------------------------------ vehicles (side view, facing right) */

/** Car 28 x 13, wheels on y (bottom). lights: tail lamp state. */
export function car(g: P, x: number, y: number, color: string, flip = false, lights: 'none' | 'brake' | 'reverse' = 'none', t = 0) {
  x = Math.round(x);
  y = Math.round(y) - 13;
  const d = shadeHex(color, -0.25);
  const l = shadeHex(color, 0.3);
  const X = (dx: number, w: number) => (flip ? x + 28 - dx - w : x + dx);
  R(g, X(1, 26), y + 12, 26, 1, 'rgba(0,0,0,0.3)');
  // roof and windows
  R(g, X(8, 12), y, 12, 1, d);
  R(g, X(7, 14), y + 1, 14, 4, d);
  R(g, X(8, 5), y + 1, 5, 4, '#9FD3F0');
  R(g, X(14, 6), y + 1, 6, 4, '#BFE4F8');
  R(g, X(9, 1), y + 1, 1, 2, '#E8F6FF');
  // body
  R(g, X(1, 26), y + 5, 26, 5, color);
  R(g, X(2, 24), y + 5, 24, 1, l);
  R(g, X(1, 26), y + 9, 26, 1, d);
  R(g, X(13, 1), y + 5, 1, 4, d);
  R(g, X(16, 2), y + 6, 2, 1, d);
  // lamps
  R(g, X(26, 2), y + 6, 2, 2, '#FFF1A8');
  const tail = lights === 'reverse' ? '#FFFFFF' : lights === 'brake' ? '#FF2A2A' : '#A32424';
  R(g, X(0, 2), y + 6, 2, 2, tail);
  if (lights !== 'none' && Math.sin(t * 12) > -0.5) {
    g.globalAlpha = 0.45;
    R(g, X(-4, 4), y + 5, 4, 4, tail);
    g.globalAlpha = 1;
  }
  // wheels
  for (const wx of [4, 19]) {
    R(g, X(wx, 5), y + 9, 5, 4, '#16181C');
    R(g, X(wx + 2, 1), y + 10, 1, 2, '#AEB5BF');
  }
}

/** School bus 60 x 24, wheels on y. */
export function bus(g: P, x: number, y: number, flip = false, door = false, arm = false) {
  x = Math.round(x);
  y = Math.round(y) - 24;
  const X = (dx: number, w: number) => (flip ? x + 60 - dx - w : x + dx);
  R(g, X(1, 58), y + 23, 58, 1, 'rgba(0,0,0,0.3)');
  R(g, X(0, 50), y, 50, 20, '#E3A409');
  R(g, X(1, 48), y + 1, 48, 18, '#F7B80F');
  R(g, X(1, 48), y + 1, 48, 1, '#FFD24A');
  R(g, X(50, 9), y + 9, 9, 11, '#F7B80F');
  R(g, X(57, 2), y + 11, 2, 4, '#2A2D33');
  R(g, X(57, 2), y + 16, 2, 2, '#FFF1A8');
  for (let i = 0; i < 6; i++) {
    R(g, X(3 + i * 6, 5), y + 3, 5, 6, '#17191D');
    R(g, X(3 + i * 6, 4), y + 3, 4, 5, '#9FD3F0');
    R(g, X(3 + i * 6, 1), y + 3, 1, 2, '#E8F6FF');
  }
  R(g, X(40, 6), y + 3, 6, 15, '#17191D');
  if (!door) R(g, X(41, 4), y + 4, 4, 13, '#9FD3F0');
  R(g, X(47, 3), y + 3, 3, 6, '#9FD3F0');
  R(g, X(1, 48), y + 11, 48, 1, '#17191D');
  R(g, X(1, 48), y + 14, 48, 1, '#17191D');
  R(g, X(2, 2), y + 1, 2, 2, '#C8202A');
  R(g, X(46, 2), y + 1, 2, 2, '#C8202A');
  if (arm) {
    R(g, X(34, 3), y + 9, 3, 1, '#17191D');
    R(g, X(31, 5), y + 6, 5, 5, '#D0262E');
    R(g, X(32, 3), y + 8, 3, 1, '#FFFFFF');
  }
  for (const wx of [8, 44]) {
    R(g, X(wx - 1, 9), y + 18, 9, 2, '#17191D');
    R(g, X(wx, 7), y + 19, 7, 5, '#16181C');
    R(g, X(wx + 2, 3), y + 20, 3, 3, '#D9DEE5');
  }
}

/* ------------------------------------------------------------------ tiles and scenery */

export function asphalt(g: P, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, '#3A3F47');
  for (let i = 0; i < (w * h) / 40; i++) R(g, x + ((i * 37) % w), y + ((i * 23) % h), 1, 1, i % 3 ? '#41474F' : '#33383F');
}
export function walk(g: P, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, '#D9CDB4');
  for (let tx = x; tx < x + w; tx += 8) R(g, tx, y, 1, h, '#C8BB9F');
  for (let ty = y; ty < y + h; ty += 8) R(g, x, ty, w, 1, '#C8BB9F');
}
export function grass(g: P, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, '#6DBB5A');
  for (let i = 0; i < (w * h) / 30; i++) R(g, x + ((i * 29) % w), y + ((i * 17) % h), 1, 1, i % 2 ? '#5AA74A' : '#82CC6C');
}
export function curb(g: P, x: number, y: number, w: number) {
  R(g, x, y, w, 2, '#A9A28F');
  for (let tx = x; tx < x + w; tx += 6) R(g, tx, y, 3, 2, '#E8E2D0');
}
export function zebra(g: P, x: number, y: number, w: number, h: number) {
  for (let ty = y + 1; ty < y + h - 1; ty += 4) R(g, x, ty, w, 2, '#F2F2EE');
}
export function palmTree(g: P, x: number, y: number) {
  R(g, x, y - 18, 2, 18, '#9A6B43');
  R(g, x + 1, y - 18, 1, 18, '#7E5434');
  for (const [dx, dy, w] of [[-7, -21, 6], [3, -21, 6], [-5, -23, 12], [-8, -19, 4], [6, -19, 4]] as [number, number, number][]) R(g, x + dx, y + dy, w, 2, '#3FA35B');
  R(g, x - 2, y - 22, 6, 2, '#2F8A47');
}
export function houseBlock(g: P, x: number, y: number, w: number, h: number, c: string) {
  R(g, x, y - h, w, h, c);
  R(g, x, y - h, w, 2, shadeHex(c, -0.2));
  for (let px = x; px < x + w; px += 5) R(g, px, y - h - 2, 3, 2, shadeHex(c, -0.2));
  for (let wx = x + 4; wx < x + w - 8; wx += 10) {
    R(g, wx, y - h + 5, 6, 6, shadeHex(c, -0.35));
    R(g, wx + 1, y - h + 6, 4, 4, '#9FD3F0');
    R(g, wx + 1, y - h + 6, 1, 1, '#E8F6FF');
  }
  R(g, x + w - 9, y - 10, 6, 10, '#8A5A3A');
  R(g, x + w - 5, y - 6, 1, 1, '#FFD24A');
}
export function pedSignal(g: P, x: number, y: number, green: boolean, blink = false) {
  R(g, x + 2, y + 10, 1, 8, '#3A3E46');
  R(g, x, y, 5, 11, '#202329');
  if (!green) {
    R(g, x + 1, y + 1, 3, 4, '#FF3030');
    R(g, x + 1, y + 6, 3, 4, '#173A24');
  } else {
    R(g, x + 1, y + 1, 3, 4, '#4A1C1E');
    if (!blink) R(g, x + 1, y + 6, 3, 4, '#2BD46B');
    else R(g, x + 1, y + 6, 3, 4, '#173A24');
  }
}
export function star(g: P, x: number, y: number, t = 0) {
  const c = Math.sin(t * 6) > 0 ? '#FFD24A' : '#FFC020';
  R(g, x + 2, y, 1, 1, c);
  R(g, x + 1, y + 1, 3, 1, c);
  R(g, x, y + 2, 5, 1, c);
  R(g, x + 1, y + 3, 3, 1, c);
  R(g, x, y + 4, 2, 1, c);
  R(g, x + 3, y + 4, 2, 1, c);
}
export function heartPx(g: P, x: number, y: number, c = '#FF4D6A') {
  R(g, x + 1, y, 2, 1, c);
  R(g, x + 4, y, 2, 1, c);
  R(g, x, y + 1, 7, 2, c);
  R(g, x + 1, y + 3, 5, 1, c);
  R(g, x + 2, y + 4, 3, 1, c);
  R(g, x + 3, y + 5, 1, 1, c);
}

/* ------------------------------------------------------------------ input */

export type Btn = 'up' | 'down' | 'left' | 'right' | 'a';
export interface Input {
  held(b: Btn): boolean;
  /** True once per press (consumes it). */
  hit(b: Btn): boolean;
}

export function shadeHex(hex: string, k: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `#${((1 << 24) | (f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}

/* ------------------------------------------------------------------ more art */

/** Car seen from above, 22 x 12, front toward +x (or -x when dir = -1). (x, y) = top-left. */
export function carTop(g: P, x: number, y: number, color: string, dir: 1 | -1 = 1, brake = false) {
  x = Math.round(x);
  y = Math.round(y);
  const d = shadeHex(color, -0.3);
  const l = shadeHex(color, 0.25);
  const X = (dx: number, w: number) => (dir === 1 ? x + dx : x + 22 - dx - w);
  R(g, X(1, 22), y + 2, 22, 11, 'rgba(0,0,0,0.28)');
  for (const wx of [3, 15]) {
    R(g, X(wx, 4), y, 4, 1, '#16181C');
    R(g, X(wx, 4), y + 11, 4, 1, '#16181C');
  }
  R(g, X(0, 22), y + 1, 22, 10, d);
  R(g, X(1, 20), y + 1, 20, 9, color);
  R(g, X(1, 20), y + 2, 20, 1, l);
  R(g, X(14, 3), y + 2, 3, 8, '#9FD3F0'); // windscreen
  R(g, X(14, 1), y + 2, 1, 3, '#E8F6FF');
  R(g, X(4, 2), y + 2, 2, 8, '#7FB6D6'); // rear window
  R(g, X(6, 8), y + 2, 8, 8, l); // roof
  R(g, X(6, 8), y + 9, 8, 1, d);
  R(g, X(21, 1), y + 2, 1, 2, '#FFF1A8'); // headlamps
  R(g, X(21, 1), y + 8, 1, 2, '#FFF1A8');
  const tail = brake ? '#FF2A2A' : '#A32424';
  R(g, X(0, 1), y + 2, 1, 2, tail);
  R(g, X(0, 1), y + 8, 1, 2, tail);
  if (brake) {
    g.globalAlpha = 0.4;
    R(g, X(-2, 2), y + 1, 2, 4, '#FF2A2A');
    R(g, X(-2, 2), y + 7, 2, 4, '#FF2A2A');
    g.globalAlpha = 1;
  }
}

/** A school building with a gate, its bottom on y. */
export function school(g: P, x: number, y: number, w: number, h: number) {
  R(g, x, y - h, w, h, '#E9D9B8');
  R(g, x, y - h, w, 3, '#C9B48E');
  for (let px = x; px < x + w; px += 6) R(g, px, y - h - 2, 4, 2, '#C9B48E');
  for (let wx = x + 5; wx < x + w - 6; wx += 11) {
    if (Math.abs(wx + 3 - (x + w / 2)) < 12) continue;
    if (h < 20 && wx > x + w - 14) continue;
    R(g, wx, y - h + 6, 7, Math.min(7, h - 10), '#8C7A5C');
    R(g, wx + 1, y - h + 7, 5, Math.min(5, h - 12), '#9FD3F0');
  }
  const gx = x + w / 2 - 8;
  R(g, gx - 14, y - h + 4, 44, 5, '#2E7D4F'); // sign board
  R(g, gx, y - 12, 16, 12, '#5A4636');
  R(g, gx + 1, y - 11, 14, 11, '#3B2E24');
  R(g, gx + 7, y - 11, 1, 11, '#5A4636');
}

/** Tiny "!" alarm bubble. */
export function alarm(g: P, x: number, y: number, c = '#FF3B3B') {
  R(g, x, y, 5, 7, c);
  R(g, x + 2, y + 1, 1, 3, '#FFFFFF');
  R(g, x + 2, y + 5, 1, 1, '#FFFFFF');
}

/** Axis-aligned overlap. */
export const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
