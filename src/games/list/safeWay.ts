// Game 4, «الطَّرِيقُ الْآمِنُ لِلْبَيْتِ»: a top-down neighbourhood maze. Collect the three stars, then walk
// home. Strangers wander the streets; when they spot the pupil they follow him offering sweets. Never let one
// reach you: run to a safe adult (the police officer or the teacher). Strangers cannot enter the green area
// around a safe adult. Stage 2 and 3 have new maps and more strangers.
import type { GameApi, GameDef, GameInstance } from '../types';
import { text, type G } from '../draw';
import { PW, R, adult, draw, kidFront, kidSide, shadeHex, star, type Btn, type Input, type Look, type P } from '../pixel';

const LOOK: Look = { shirt: '#D64F9A', pants: '#2B3A55', bag: '#F2C94C', skin: 1, hair: '#3A2414' };
const T = 16;
const Y0 = 24;
const COLS = 20;
const ROWS = 10;
const LIVES = 3;
const MAX = 420;
const MAPS = [
  [
    '####################',
    '#K...#......#.....o#',
    '#.##.#.####.#.###..#',
    '#.#o......P......#.#',
    '#.#.###.##.####..#.#',
    '#.....S..........#.#',
    '###.##.####.#.##...#',
    '#o..#.......#....#.#',
    '#.#...###.T.###...H#',
    '####################',
  ],
  [
    '####################',
    '#H..#....o.....#..o#',
    '##.##.####.###.#.#.#',
    '#.....#..P...#...#.#',
    '#.###.#.###.##.###.#',
    '#...#...S#.......S.#',
    '###.#.##.#.#####.###',
    '#o..T.#....#.......#',
    '#.###...##...###.#K#',
    '####################',
  ],
  [
    '####################',
    '#K....#..S.......#o#',
    '#.###.#.####.###.#.#',
    '#.#o....#.P..#.....#',
    '#.#.###.#.##.#.###.#',
    '#...#.S.........S#.#',
    '##.##.###.##.###.#.#',
    '#o.T..#...#....#...#',
    '#.###...#.S.##...#H#',
    '####################',
  ],
];
const ROOFS = ['#C9775A', '#B9AE98', '#8FA3B5', '#D6B27A', '#A7B98A', '#C79A8A'];
const DIRS: Record<Exclude<Btn, 'a'>, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

interface Walker {
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  f: number;
  sx: number;
  sy: number;
  dir: [number, number];
  chase: boolean;
}

function create(api: GameApi): GameInstance {
  let level = 1;
  let score = 0;
  let lives = LIVES;
  let map: string[] = [];
  let stars: { x: number; y: number; got: boolean }[] = [];
  let safe = new Set<string>();
  let adults: { x: number; y: number; kind: 'police' | 'teacher'; met: boolean }[] = [];
  let home = { x: 0, y: 0 };
  let me: Walker;
  let strangers: Walker[] = [];
  let face: 'up' | 'down' | 'left' | 'right' = 'down';
  let step = 0;
  let want: Exclude<Btn, 'a'> | null = null;
  let inv = 0;
  let freeze = 0;
  let over = 0;
  let next = false;
  let time = 0;
  let homeHint = 0;
  /** Roof colour per wall tile: one colour per house block, the outer edge a grey wall. */
  let roof = new Map<string, string>();

  const wall = (x: number, y: number) => x < 0 || y < 0 || x >= COLS || y >= ROWS || map[y][x] === '#';
  const key = (x: number, y: number) => `${x},${y}`;
  const walker = (x: number, y: number): Walker => ({ tx: x, ty: y, nx: x, ny: y, f: 0, sx: x, sy: y, dir: [0, 0], chase: false });
  const pos = (w: Walker) => ({ x: w.tx + (w.nx - w.tx) * w.f, y: w.ty + (w.ny - w.ty) * w.f });

  function build() {
    map = MAPS[level - 1];
    stars = [];
    adults = [];
    safe = new Set();
    strangers = [];
    const spawns: [number, number][] = [];
    map.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === 'K') me = walker(x, y);
        if (c === 'o') stars.push({ x, y, got: false });
        if (c === 'H') home = { x, y };
        if (c === 'P' || c === 'T') adults.push({ x, y, kind: c === 'P' ? 'police' : 'teacher', met: false });
        if (c === 'S') spawns.push([x, y]);
      }),
    );
    for (const a of adults)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if (Math.abs(dx) + Math.abs(dy) <= 1 && !wall(a.x + dx, a.y + dy)) safe.add(key(a.x + dx, a.y + dy));
    strangers = spawns.slice(0, level + (level === 3 ? 1 : 0)).map(([x, y]) => walker(x, y));
    time = 0;
    face = 'down';
    roof = new Map();
    let id = 0;
    for (let y = 1; y < ROWS - 1; y++)
      for (let x = 1; x < COLS - 1; x++) {
        if (!wall(x, y) || roof.has(key(x, y))) continue;
        const c = ROOFS[(id++ * 5 + level) % ROOFS.length];
        const st: [number, number][] = [[x, y]];
        roof.set(key(x, y), c);
        while (st.length) {
          const [a, b] = st.pop()!;
          for (const [dx, dy] of Object.values(DIRS)) {
            const u = a + dx;
            const v = b + dy;
            if (u < 1 || v < 1 || u > COLS - 2 || v > ROWS - 2 || !wall(u, v) || roof.has(key(u, v))) continue;
            roof.set(key(u, v), c);
            st.push([u, v]);
          }
        }
      }
  }
  build();

  /** BFS distances from the pupil's tile over streets (strangers' view: safe zones excluded). */
  function distances(fx: number, fy: number) {
    const d = new Map<string, number>();
    const q: [number, number][] = [[fx, fy]];
    d.set(key(fx, fy), 0);
    while (q.length) {
      const [x, y] = q.shift()!;
      const n = d.get(key(x, y))!;
      for (const [dx, dy] of Object.values(DIRS)) {
        const a = x + dx;
        const b = y + dy;
        if (wall(a, b) || d.has(key(a, b))) continue;
        d.set(key(a, b), n + 1);
        q.push([a, b]);
      }
    }
    return d;
  }

  function strangerStep(s: Walker, dist: Map<string, number>, meSafe: boolean) {
    const opts = (Object.values(DIRS) as [number, number][]).filter(([dx, dy]) => {
      const a = s.tx + dx;
      const b = s.ty + dy;
      return !wall(a, b) && !safe.has(key(a, b)) && !(a === home.x && b === home.y);
    });
    if (!opts.length) return;
    const here = dist.get(key(s.tx, s.ty)) ?? 99;
    s.chase = !meSafe && inv <= 0 && here <= 5 + level;
    let pick: [number, number];
    if (s.chase) pick = opts.reduce((a, b) => ((dist.get(key(s.tx + a[0], s.ty + a[1])) ?? 99) <= (dist.get(key(s.tx + b[0], s.ty + b[1])) ?? 99) ? a : b));
    else {
      const fwd = opts.filter(([dx, dy]) => !(dx === -s.dir[0] && dy === -s.dir[1]));
      pick = api.pick(fwd.length ? fwd : opts);
    }
    s.dir = pick;
    s.nx = s.tx + pick[0];
    s.ny = s.ty + pick[1];
    s.f = 0;
  }

  function caught() {
    lives--;
    inv = 2;
    freeze = 0.9;
    const p = pos(me);
    api.bad(p.x * T + 8, Y0 + p.y * T, 'لَا تَقْتَرِبْ مِنَ الْغُرَبَاءِ!');
    api.sfx('beep', 0.6);
    if (lives <= 0) {
      over = 1.2;
      return;
    }
    const k = MAPS[level - 1].findIndex((r) => r.includes('K'));
    me = walker(MAPS[level - 1][k].indexOf('K'), k);
    strangers.forEach((s) => {
      s.tx = s.nx = s.sx;
      s.ty = s.ny = s.sy;
      s.f = 0;
    });
    api.toast('إِذَا تَبِعَكَ غَرِيبٌ فَاذْهَبْ إِلَى شَخْصٍ آمِنٍ', '#E5484D');
  }

  return {
    update(dt, inp: Input) {
      if (over > 0) {
        over -= dt;
        if (over <= 0) api.end(score, MAX, false);
        return;
      }
      if (freeze > 0) {
        freeze -= dt;
        if (next && freeze <= 0) {
          next = false;
          if (level >= 3) return api.end(score, MAX, true);
          level++;
          build();
          api.toast(`الْمَرْحَلَةُ ${level}: حَيٌّ جَدِيدٌ وَغُرَبَاءُ أَكْثَرُ`, '#D64F9A');
        }
        return;
      }
      time += dt;
      if (inv > 0) inv -= dt;
      if (homeHint > 0) homeHint -= dt;
      // input: the last pressed direction wins while it is held
      for (const b of ['up', 'down', 'left', 'right'] as const) if (inp.hit(b)) want = b;
      if (want && !inp.held(want)) want = (['up', 'down', 'left', 'right'] as const).find((b) => inp.held(b)) ?? null;
      // the pupil
      if (me.nx !== me.tx || me.ny !== me.ty) {
        me.f += dt * 4.2;
        step += dt * 9;
        if (me.f >= 1) {
          me.tx = me.nx;
          me.ty = me.ny;
          me.f = 0;
        }
      }
      if (me.nx === me.tx && me.ny === me.ty && want) {
        const [dx, dy] = DIRS[want];
        face = want;
        if (!wall(me.tx + dx, me.ty + dy)) {
          me.nx = me.tx + dx;
          me.ny = me.ty + dy;
          me.f = 0;
        }
      }
      const p = pos(me);
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);
      const meSafe = safe.has(key(cx, cy));
      for (const s of stars)
        if (!s.got && s.x === cx && s.y === cy) {
          s.got = true;
          score += 20;
          api.sfx('chime', 0.5);
          const left = stars.filter((o) => !o.got).length;
          api.good(s.x * T + 8, Y0 + s.y * T, left ? `بَقِيَ ${left}` : 'الْآنَ اذْهَبْ إِلَى الْبَيْتِ');
        }
      for (const a of adults)
        if (!a.met && Math.abs(a.x - cx) + Math.abs(a.y - cy) <= 1) {
          a.met = true;
          score += 10;
          api.good(a.x * T + 8, Y0 + a.y * T - 6, a.kind === 'police' ? 'شُرْطِيٌّ: شَخْصٌ آمِنٌ' : 'مُعَلِّمٌ: شَخْصٌ آمِنٌ');
        }
      if (cx === home.x && cy === home.y) {
        if (stars.every((s) => s.got)) {
          score += 60 + Math.max(0, Math.round(60 - time));
          next = true;
          freeze = 1.6;
          api.good(home.x * T + 8, Y0 + home.y * T, level >= 3 ? 'وَصَلْتَ الْبَيْتَ بِأَمَانٍ!' : 'أَحْسَنْتَ!');
          api.sfx('cheer', 0.5);
          return;
        } else if (homeHint <= 0) {
          homeHint = 3;
          api.toast('اجْمَعِ النُّجُومَ الثَّلَاثَ أَوَّلًا', '#D64F9A');
        }
      }
      // strangers
      const dist = distances(cx, cy);
      const sp = 1.7 + level * 0.35;
      for (const s of strangers) {
        if (s.nx === s.tx && s.ny === s.ty) strangerStep(s, dist, meSafe);
        s.f += dt * (s.chase ? sp * 1.08 : sp * 0.8);
        if (s.f >= 1) {
          s.tx = s.nx;
          s.ty = s.ny;
          s.f = 0;
          strangerStep(s, dist, meSafe);
        }
        const q = pos(s);
        if (inv <= 0 && !meSafe && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 0.7) {
          caught();
          return;
        }
      }
    },

    draw(p: P, t: number) {
      R(p, 0, 0, PW, Y0, '#8FA3B5');
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          const px = x * T;
          const py = Y0 + y * T;
          if (wall(x, y)) {
            const c = roof.get(key(x, y)) ?? '#8C96A3';
            const same = (u: number, v: number) => wall(u, v) && (roof.get(key(u, v)) ?? '#8C96A3') === c;
            R(p, px, py, T, T, c);
            if (!same(x, y + 1)) R(p, px, py + T - 3, T, 3, shadeHex(c, -0.35));
            if (!same(x, y - 1)) R(p, px, py, T, 1, shadeHex(c, 0.3));
            if (!same(x - 1, y)) R(p, px, py, 1, T, shadeHex(c, 0.15));
            if (!same(x + 1, y)) R(p, px + T - 1, py, 1, T, shadeHex(c, -0.25));
            if (!roof.has(key(x, y))) {
              for (let k = 2; k < T; k += 5) R(p, px + k, py + 3, 2, 2, '#77818E');
            } else if ((x * 3 + y * 5) % 7 === 0) {
              R(p, px + 4, py + 4, 6, 5, '#E8ECEF'); // water tank
              R(p, px + 5, py + 5, 4, 3, '#C9D1D8');
            } else if ((x + y * 2) % 9 === 0) {
              R(p, px + 9, py + 7, 4, 3, '#AEB5BF'); // AC unit
              R(p, px + 10, py + 8, 2, 1, '#6A727D');
            }
          } else {
            R(p, px, py, T, T, '#D9CDB4');
            R(p, px, py, T, 1, '#C8BB9F');
            R(p, px, py, 1, T, '#C8BB9F');
            if (safe.has(key(x, y))) {
              p.globalAlpha = 0.35 + 0.1 * Math.sin(t * 4);
              R(p, px + 1, py + 1, T - 1, T - 1, '#2BD46B');
              p.globalAlpha = 1;
            }
          }
        }
      // home
      const hx = home.x * T;
      const hy = Y0 + home.y * T;
      R(p, hx + 1, hy + 2, 14, 13, '#F0C9A8');
      R(p, hx, hy, 16, 4, '#B24A4A');
      R(p, hx + 6, hy + 8, 5, 7, stars.every((s) => s.got) ? '#2E7D4F' : '#8A5A3A');
      R(p, hx + 2, hy + 6, 3, 3, '#9FD3F0');
      // stars
      for (const s of stars) if (!s.got) star(p, s.x * T + 5, Y0 + s.y * T + 5 + Math.round(Math.sin(t * 4 + s.x)), t);
      // safe adults
      for (const a of adults) draw(p, adult(a.kind, Math.floor(t * 2)), a.x * T + 2, Y0 + a.y * T - 7);
      // strangers
      for (const s of strangers) {
        const q = pos(s);
        const sx = Math.round(q.x * T + 2);
        const sy = Math.round(Y0 + q.y * T - 7);
        R(p, sx + 1, sy + 21, 10, 1, 'rgba(0,0,0,0.25)');
        draw(p, adult('stranger', Math.floor((s.f + s.tx + s.ty) * 2)), sx, sy, s.dir[0] < 0);
        if (s.chase) {
          R(p, sx + 8, sy - 9, 11, 8, '#FFFFFF');
          R(p, sx + 9, sy - 1, 2, 2, '#FFFFFF');
          R(p, sx + 11, sy - 7, 5, 4, '#FF5C9A');
          R(p, sx + 10, sy - 6, 1, 2, '#FFD24A');
          R(p, sx + 16, sy - 6, 1, 2, '#FFD24A');
        }
      }
      // the pupil
      if (lives > 0 && !(inv > 0 && Math.sin(t * 30) > 0)) {
        const q = pos(me);
        const kx = Math.round(q.x * T + 3);
        const ky = Math.round(Y0 + q.y * T - 2);
        const moving = me.nx !== me.tx || me.ny !== me.ty;
        const f = moving ? Math.floor(step) % 3 : 0;
        R(p, kx + 1, ky + 15, 9, 1, 'rgba(0,0,0,0.25)');
        if (face === 'left' || face === 'right') draw(p, kidSide(LOOK, f), kx - 1, ky, face === 'left');
        else draw(p, kidFront(LOOK, f, face === 'up'), kx, ky);
      }
    },

    drawHi(g: G) {
      text(g, 'الْبَيْتُ', (home.x * T + 8) * 4, (Y0 + home.y * T) * 4 - 12, 22, '#5A3A22', 700);
    },

    hud: () => ({ score, lives: Math.max(0, lives), maxLives: LIVES, level, progress: stars.filter((s) => s.got).length / 3 }),
  };
}

export const safeWayGame: GameDef = {
  id: 'safeWay',
  title: 'الطَّرِيقُ الْآمِنُ لِلْبَيْتِ',
  how: 'اجْمَعِ النُّجُومَ الثَّلَاثَ ثُمَّ اذْهَبْ إِلَى الْبَيْتِ. إِذَا تَبِعَكَ غَرِيبٌ يَعْرِضُ الْحَلْوَى فَاهْرُبْ إِلَى الشُّرْطِيِّ أَوِ الْمُعَلِّمِ؛ الْمِنْطَقَةُ الْخَضْرَاءُ آمِنَةٌ.',
  keys: 'الْأَسْهُمُ: تَحَرَّكْ فِي الشَّوَارِعِ',
  lesson: 'لَا تَتَحَدَّثْ مَعَ الْغُرَبَاءِ وَلَا تَأْخُذْ مِنْهُمْ شَيْئًا. إِذَا تَبِعَكَ أَحَدٌ فَاذْهَبْ إِلَى شَخْصٍ آمِنٍ وَأَخْبِرْ أَهْلَكَ.',
  color: '#D64F9A',
  icon(p: P, t: number) {
    R(p, 0, 0, 142, 50, '#D9CDB4');
    for (const [x, y, w, h, c] of [
      [0, 0, 40, 18, '#C9775A'],
      [56, 0, 30, 18, '#8FA3B5'],
      [102, 0, 40, 18, '#D6B27A'],
      [0, 34, 56, 16, '#A7B98A'],
      [72, 34, 70, 16, '#C79A8A'],
    ] as [number, number, number, number, string][]) {
      R(p, x, y, w, h, c);
      R(p, x, y + h - 2, w, 2, shadeHex(c, -0.35));
    }
    p.globalAlpha = 0.4;
    R(p, 108, 18, 30, 16, '#2BD46B');
    p.globalAlpha = 1;
    draw(p, adult('police', 0), 120, 13);
    draw(p, adult('stranger', Math.floor(t * 3)), 20 + Math.round((t * 6) % 10), 13);
    draw(p, kidSide(LOOK, Math.floor(t * 8) % 3), 70, 18);
    star(p, 46, 22, t);
  },
  create,
};
