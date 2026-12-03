// Game 1, «إلى المدرسة بأمان»: a top-down street crossing game. Walk the pupil from home (bottom) to school (top)
// across one, two, then three roads. Cross only on the zebra and only while the green man shows; on green the
// cars stop at their stop line (and they always wait while someone is on the zebra). Stepping onto the road
// anywhere else, or onto the zebra on red, costs a life; so does being hit. Stars on the pavements add points.
import type { GameApi, GameDef, GameInstance } from '../types';
import { text, type G } from '../draw';
import {
  PH,
  PW,
  R,
  TOP,
  adult,
  asphalt,
  carTop,
  draw,
  grass,
  kidFront,
  kidSide,
  overlap,
  palmTree,
  pedSignal,
  school,
  star,
  walk,
  zebra,
  type Input,
  type P,
} from '../pixel';

const LOOK = { shirt: '#3D7BE0', pants: '#2B3A55', bag: '#FF6B3D', skin: 1 };
const CAR_COLORS = ['#E5484D', '#2F80ED', '#F2C94C', '#27AE60', '#9B51E0', '#F2994A', '#ECEFF3', '#3A3F4B'];
const ROAD_H = 28;
const WALK_H = 16;
const START_H = 22;
const ZW = 22;
const LIVES = 3;
const MAX = 330;

interface Car {
  x: number;
  v: number;
  v0: number;
  color: string;
}
interface Road {
  y: number; // top
  zx: number; // zebra left
  /** Seconds into the signal cycle. */
  t: number;
  red: number; // red-man seconds
  green: number; // green-man seconds
  lanes: { dir: 1 | -1; cars: Car[]; next: number }[];
}
interface Star {
  x: number;
  y: number;
  got: boolean;
}

function walkGreen(r: Road) {
  return r.t % (r.red + r.green) >= r.red;
}
function blinking(r: Road) {
  const c = r.t % (r.red + r.green);
  return c >= r.red + r.green - 1.3;
}

function create(api: GameApi): GameInstance {
  let level = 1;
  let score = 0;
  let lives = LIVES;
  let roads: Road[] = [];
  let stars: Star[] = [];
  let schoolY = 0; // bottom of the school band
  let kx = 0;
  let ky = 0;
  let face: 'up' | 'down' | 'left' | 'right' = 'up';
  let step = 0;
  let inv = 0; // invulnerable after a hit
  let freeze = 0; // short pause after a hit / level clear
  let clear = false;
  let lvlTime = 0;
  let enteredOk = new Map<number, boolean>();
  let safe = { x: 0, y: 0 };
  let whistle = 0;
  let over = 0;

  const footY = () => ky + 15;
  /** Bottom of the school building (its gate). */
  const gateY = () => Math.min(TOP + 36, schoolY - 1);
  const footX = () => kx + 5;

  function build() {
    const n = level;
    roads = [];
    stars = [];
    let y = PH - START_H;
    const speed = 26 + level * 9;
    for (let i = 0; i < n; i++) {
      y -= ROAD_H;
      const r: Road = {
        y,
        zx: Math.round(api.rnd(70, PW - 70 - ZW)),
        t: api.rnd(0, 3),
        red: api.rnd(3.4, 4.6) + level * 0.3,
        green: 4.6 - level * 0.4,
        lanes: [
          { dir: -1, cars: [], next: api.rnd(0.2, 1.2) },
          { dir: 1, cars: [], next: api.rnd(0.2, 1.2) },
        ],
      };
      // a few cars already on the road
      for (const ln of r.lanes)
        for (let k = 0; k < 2; k++) {
          const v0 = speed * api.rnd(0.85, 1.2);
          let x = api.rnd(-10, PW - 20);
          if (x > r.zx - 30 && x < r.zx + ZW + 8) x = r.zx + (ln.dir === 1 ? -60 - k * 34 : ZW + 40 + k * 34);
          ln.cars.push({ x, v: v0, v0, color: api.pick(CAR_COLORS) });
        }
      for (const ln of r.lanes) ln.cars.sort((a, b) => (a.x - b.x) * ln.dir);
      roads.push(r);
      y -= WALK_H;
      // stars on the pavement above this road, away from the zebra
      for (let k = 0; k < 2; k++) {
        const sx = Math.round(api.rnd(24, PW - 30));
        stars.push({ x: sx, y: y + 5, got: false });
      }
    }
    schoolY = y;
    kx = PW / 2 - 5;
    ky = PH - START_H + 3;
    safe = { x: kx, y: ky };
    face = 'up';
    lvlTime = 0;
    enteredOk = new Map();
    clear = false;
  }
  build();

  /** The band under the pupil's feet: 'road' i, 'walk', or 'school'. */
  function bandAt(fy: number): { kind: 'road' | 'walk' | 'school'; i: number } {
    if (fy < gateY() + 2) return { kind: 'school', i: -1 };
    for (let i = 0; i < roads.length; i++) if (fy >= roads[i].y && fy < roads[i].y + ROAD_H) return { kind: 'road', i };
    return { kind: 'walk', i: -1 };
  }

  function lose(msg: string, x: number, y: number) {
    lives--;
    inv = 1.8;
    freeze = 0.7;
    api.bad(x, y, msg);
    if (lives <= 0) {
      over = 1.2;
      return;
    }
    kx = safe.x;
    ky = safe.y;
    face = 'up';
  }

  function updateCars(dt: number) {
    for (let ri = 0; ri < roads.length; ri++) {
      const r = roads[ri];
      r.t += dt;
      const kidOn = bandAt(footY()).kind === 'road' && bandAt(footY()).i === ri;
      const mustStop = walkGreen(r) || kidOn;
      for (let li = 0; li < 2; li++) {
        const ln = r.lanes[li];
        const cy = r.y + 1 + li * 14;
        ln.next -= dt;
        if (ln.next <= 0) {
          const spawnX = ln.dir === 1 ? -26 : PW + 4;
          const last = ln.cars[ln.cars.length - 1];
          const room = !last || (ln.dir === 1 ? last.x > spawnX + 30 : last.x < spawnX - 30);
          if (room) {
            const v0 = (26 + level * 9) * api.rnd(0.85, 1.25);
            ln.cars.push({ x: spawnX, v: v0, v0, color: api.pick(CAR_COLORS) });
          }
          ln.next = api.rnd(1.1, 2.4) - level * 0.2;
        }
        // stop line just before the zebra (front bumper may not cross it)
        const stopFront = ln.dir === 1 ? r.zx - 3 : r.zx + ZW + 3;
        for (let k = 0; k < ln.cars.length; k++) {
          const c = ln.cars[k];
          const front = ln.dir === 1 ? c.x + 22 : c.x;
          let room = Infinity;
          if (mustStop) {
            const d = (stopFront - front) * ln.dir;
            if (d >= -1) room = Math.max(0, d);
          }
          const ahead = ln.cars[k - 1];
          if (ahead) {
            const gap = ln.dir === 1 ? ahead.x - (c.x + 22) - 5 : c.x - (ahead.x + 22) - 5;
            room = Math.min(room, Math.max(0, gap));
          }
          const want = Math.min(c.v0, room * 3.2);
          c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 9 : 2.5));
          c.x += ln.dir * c.v * dt;
          // hit?
          if (inv <= 0 && overlap(kx + 2, ky + 9, 6, 7, c.x + 1, cy + 1, 20, 10)) {
            api.sfx('thud', 0.8);
            lose('انْتَبِهْ لِلسَّيَّارَاتِ!', kx + 5, ky);
          }
        }
        ln.cars = ln.cars.filter((c) => c.x > -40 && c.x < PW + 40);
      }
    }
  }

  return {
    update(dt, inp: Input) {
      if (over > 0) {
        over -= dt;
        if (over <= 0) api.end(score, MAX, false);
        return;
      }
      updateCars(dt);
      if (inv > 0) inv -= dt;
      if (whistle > 0) whistle -= dt;
      if (freeze > 0) {
        freeze -= dt;
        if (clear && freeze <= 0) {
          if (level >= 3) api.end(score, MAX, true);
          else {
            level++;
            build();
            api.toast(`الْمَرْحَلَةُ ${level}: ${level === 2 ? 'شَارِعَانِ' : 'ثَلَاثَةُ شَوَارِعَ'}`, '#3D7BE0');
          }
        }
        return;
      }
      lvlTime += dt;
      // move
      const sp = 40;
      let dx = 0;
      let dy = 0;
      if (inp.held('left')) dx -= 1;
      if (inp.held('right')) dx += 1;
      if (inp.held('up')) dy -= 1;
      if (inp.held('down')) dy += 1;
      if (dx && dy) dy = 0; // grid-like: one axis at a time
      const before = bandAt(footY());
      kx = Math.max(2, Math.min(PW - 12, kx + dx * sp * dt));
      ky = Math.max(TOP - 4, Math.min(PH - 16, ky + dy * sp * dt));
      if (dx || dy) {
        step += dt * 8;
        face = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right';
      }
      const now = bandAt(footY());
      if (now.kind === 'walk') safe = { x: kx, y: ky };
      // stepping onto a road
      if (now.kind === 'road' && before.kind !== 'road') {
        const r = roads[now.i];
        const onZebra = footX() >= r.zx - 1 && footX() <= r.zx + ZW + 1;
        if (!onZebra) {
          whistle = 1;
          api.sfx('whistle', 0.7);
          lose('اعْبُرْ مِنْ مَمَرِّ الْمُشَاةِ فَقَطْ', kx + 5, ky);
          return;
        }
        if (!walkGreen(r)) {
          lose('انْتَظِرِ الرَّجُلَ الْأَخْضَرَ', kx + 5, ky);
          return;
        }
        enteredOk.set(now.i, true);
        api.sfx('pop', 0.4);
      }
      // walking off the zebra sideways while on the road
      if (now.kind === 'road') {
        const r = roads[now.i];
        if (footX() < r.zx - 2 || footX() > r.zx + ZW + 2) {
          kx = Math.max(r.zx - 6, Math.min(r.zx + ZW - 3, kx));
        }
      }
      // stars
      for (const s of stars)
        if (!s.got && overlap(kx + 1, ky + 4, 8, 12, s.x, s.y, 5, 5)) {
          s.got = true;
          score += 10;
          api.sfx('chime', 0.5);
        }
      // school!
      if (now.kind === 'school') {
        const bonus = Math.max(0, Math.round(30 - lvlTime));
        score += 50 + bonus;
        clear = true;
        freeze = 1.6;
        api.good(kx + 5, ky - 4, level >= 3 ? 'وَصَلْتَ الْمَدْرَسَةَ!' : 'أَحْسَنْتَ!');
        api.sfx('cheer', 0.5);
      }
    },

    draw(p: P, t: number) {
      grass(p, 0, 0, PW, PH);
      // school yard + building
      walk(p, 0, 0, PW, schoolY);
      const sb = gateY();
      const sh = Math.min(34, sb - TOP + 2);
      if (schoolY - TOP > 44) {
        // a big yard: lawn on both sides of the path to the gate
        grass(p, 0, TOP + 36, PW / 2 - 14, schoolY - TOP - 40);
        grass(p, PW / 2 + 14, TOP + 36, PW / 2 - 14, schoolY - TOP - 40);
        for (let x = 8; x < PW - 8; x += 26) if (Math.abs(x - PW / 2) > 30) palmTree(p, x, TOP + 54 + ((x * 7) % 3) * 14);
      }
      school(p, PW / 2 - 56, sb, 112, sh);
      // flag
      R(p, PW / 2 + 62, sb - 30, 1, 30, '#9AA0A8');
      R(p, PW / 2 + 63, sb - 30, 10, 6, '#1E7B46');
      R(p, PW / 2 + 65, sb - 28, 6, 1, '#FFFFFF');
      R(p, 0, schoolY - 1, PW, 1, '#A9A28F');
      // start pavement
      walk(p, 0, PH - START_H, PW, START_H);
      for (const r of roads) {
        walk(p, 0, r.y - WALK_H, PW, WALK_H);
        asphalt(p, 0, r.y, PW, ROAD_H);
        R(p, 0, r.y, PW, 1, '#E8E2D0');
        R(p, 0, r.y + ROAD_H - 1, PW, 1, '#E8E2D0');
        for (let x = 0; x < PW; x += 14) if (x + 8 < r.zx - 6 || x > r.zx + ZW + 6) R(p, x, r.y + 13, 8, 1, '#F2F2EE');
        // stop lines
        R(p, r.zx - 4, r.y + 15, 1, 12, '#F2F2EE');
        R(p, r.zx + ZW + 3, r.y + 1, 1, 12, '#F2F2EE');
        zebra(p, r.zx, r.y, ZW, ROAD_H);
        R(p, r.zx - 1, r.y, 1, ROAD_H, 'rgba(255,255,255,0.25)');
      }
      // cars
      for (const r of roads)
        r.lanes.forEach((ln, li) => {
          const cy = r.y + 1 + li * 14;
          for (const c of ln.cars) carTop(p, c.x, cy, c.color, ln.dir, c.v < c.v0 * 0.6);
        });
      // signals (both pavements, right of the zebra)
      for (const r of roads) {
        const gr = walkGreen(r);
        const bl = gr && blinking(r) && Math.sin(t * 14) > 0;
        pedSignal(p, r.zx + ZW + 2, r.y + ROAD_H + 1, gr, bl);
        pedSignal(p, r.zx - 7, r.y - WALK_H, gr, bl);
      }
      // the crossing guard by the first road
      const r0 = roads[0];
      draw(p, adult('police', 0), r0.zx - 18, r0.y + ROAD_H - 4);
      if (whistle > 0) {
        R(p, r0.zx - 7, r0.y + ROAD_H - 3, 3, 2, '#C0C4CC');
        R(p, r0.zx - 4, r0.y + ROAD_H - 6, 1, 1, '#FFFFFF');
        R(p, r0.zx - 2, r0.y + ROAD_H - 8, 1, 1, '#FFFFFF');
      }
      // stars
      for (const s of stars) if (!s.got) star(p, s.x, s.y + Math.round(Math.sin(t * 4 + s.x) * 0.8), t + s.x);
      // the pupil
      if (lives > 0 && !(inv > 0 && Math.sin(t * 30) > 0)) {
        const f = Math.floor(step) % 3;
        R(p, kx + 1, ky + 15, 9, 1, 'rgba(0,0,0,0.25)');
        if (face === 'left' || face === 'right') draw(p, kidSide(LOOK, f), kx - 1, ky, face === 'left');
        else draw(p, kidFront(LOOK, f, face === 'up'), kx, ky);
      }
    },

    drawHi(g: G) {
      text(g, 'مَدْرَسَةُ الرَّاشِدِ', (PW / 2) * 4, (gateY() - Math.min(34, gateY() - TOP + 2) + 6) * 4 + 2, 20, '#FFFFFF', 700);
    },

    hud: () => ({ score, lives: Math.max(0, lives), maxLives: LIVES, level }),
  };
}

export const streetGame: GameDef = {
  id: 'street',
  title: 'إِلَى الْمَدْرَسَةِ بِأَمَانٍ',
  how: 'أَوْصِلِ الطَّالِبَ إِلَى الْمَدْرَسَةِ. اعْبُرْ مِنْ مَمَرِّ الْمُشَاةِ فَقَطْ، وَحِينَ يَظْهَرُ الرَّجُلُ الْأَخْضَرُ. اجْمَعِ النُّجُومَ فِي الطَّرِيقِ.',
  keys: 'الْأَسْهُمُ: تَحَرَّكْ',
  lesson: 'اعْبُرْ مِنْ مَمَرِّ الْمُشَاةِ فَقَطْ، وَانْتَظِرِ الرَّجُلَ الْأَخْضَرَ، وَانْظُرْ يَمِينًا وَيَسَارًا قَبْلَ أَنْ تَعْبُرَ.',
  color: '#3D7BE0',
  icon(p: P, t: number) {
    grass(p, 0, 0, 142, 50);
    walk(p, 0, 0, 142, 10);
    asphalt(p, 0, 10, 142, 28);
    R(p, 0, 10, 142, 1, '#E8E2D0');
    R(p, 0, 37, 142, 1, '#E8E2D0');
    for (let x = 0; x < 142; x += 14) if (x < 50 || x > 84) R(p, x, 23, 8, 1, '#F2F2EE');
    zebra(p, 58, 10, 22, 28);
    walk(p, 0, 38, 142, 12);
    carTop(p, 18 + ((t * 20) % 20), 25, '#E5484D', 1, true);
    carTop(p, 96, 11, '#F2C94C', -1, true);
    pedSignal(p, 82, 30, true);
    draw(p, kidFront(LOOK, Math.floor(t * 6) % 3, true), 64, 18 - Math.round((t * 4) % 4));
    star(p, 120, 41, t);
    star(p, 10, 2, t);
  },
  create,
};
