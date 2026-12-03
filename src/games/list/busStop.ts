// Game 2, «قَائِدُ الْمَوْقِفِ»: the player is the bus-stop captain (orange vest). Pupils wait for the school bus
// on the pavement; now and then one drifts toward the road. Run to them to send them back behind the yellow line
// before they reach the kerb. Balls get kicked toward the road: catch them, or a pupil will chase the ball into
// the street. Three buses per stage; each stage has more pupils and they wander faster.
import type { GameApi, GameDef, GameInstance } from '../types';
import { text, type G } from '../draw';
import { PH, PW, R, alarm, asphalt, bus, car, draw, houseBlock, kidFront, kidSide, overlap, palmTree, walk, type Input, type Look, type P } from '../pixel';

const ME: Look = { shirt: '#2B3A55', pants: '#2B3A55', vest: true, skin: 2 };
const SHIRTS = ['#E5484D', '#3D7BE0', '#27AE60', '#9B51E0', '#F2994A', '#14A3A3', '#D64F9A', '#7A5BD6'];
const CAR_COLORS = ['#E5484D', '#2F80ED', '#ECEFF3', '#27AE60', '#3A3F4B', '#F2994A'];
const ROAD0 = 34;
const KERB = 90; // pavement starts
const LINE = 106; // yellow line (feet must stay below)
const BUS_STOP_X = 120;
const LIVES = 3;
const MAX = 520;
const BUSES = 3;

interface Kid {
  x: number;
  y: number;
  hx: number;
  hy: number;
  look: Look;
  state: 'idle' | 'wander' | 'back' | 'chase';
  wait: number;
  step: number;
  dx: number;
}
interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kid: Kid;
}
interface Car {
  x: number;
  v: number;
  color: string;
  far: boolean;
}

function create(api: GameApi): GameInstance {
  let level = 1;
  let score = 0;
  let lives = LIVES;
  let kids: Kid[] = [];
  let ball: Ball | null = null;
  let ballT = 6;
  let cars: Car[] = [];
  let carT = 1;
  let cx = PW / 2;
  let cy = 140;
  let face: 'up' | 'down' | 'left' | 'right' = 'up';
  let cStep = 0;
  // the bus: 'off' (waiting), 'in' (arriving), 'stop' (door open), 'out' (leaving)
  let bx = -70;
  let bv = 0;
  let bState: 'off' | 'in' | 'stop' | 'out' = 'off';
  let bT = 3;
  let busesDone = 0;
  let busClean = true;
  let freeze = 0;
  let over = 0;
  let next = false;

  function build() {
    const n = 4 + level * 2;
    kids = [];
    for (let i = 0; i < n; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const hx = 26 + col * 56 + api.rnd(-6, 6) + (row % 2) * 24;
      const hy = 118 + row * 26 + api.rnd(-3, 3);
      kids.push({ x: hx, y: hy, hx, hy, look: { shirt: SHIRTS[i % SHIRTS.length], skin: i % 4, bag: SHIRTS[(i + 3) % SHIRTS.length], hair: i % 3 === 2 ? '#5A3A22' : undefined }, state: 'idle', wait: api.rnd(1.5, 6), step: 0, dx: 0 });
    }
    ball = null;
    ballT = 7 - level;
    bx = -70;
    bState = 'off';
    bT = 2.5;
    busesDone = 0;
  }
  build();

  const wanderSpeed = () => 6 + level * 3.2;

  function lose(msg: string, x: number, y: number) {
    lives--;
    freeze = 0.8;
    busClean = false;
    api.bad(x, y, msg);
    api.sfx('horn', 0.6);
    for (const k of kids) if (k.state === 'wander' || k.state === 'chase') k.state = 'back';
    ball = null;
    if (lives <= 0) over = 1.2;
  }

  function updateBus(dt: number) {
    if (bState === 'off') {
      bT -= dt;
      if (bT <= 0) {
        bState = 'in';
        bx = -70;
        bv = 46 + level * 6;
        busClean = true;
        api.sfx('busEngine', 0.4);
      }
    } else if (bState === 'in') {
      const d = BUS_STOP_X - bx;
      bv = Math.min(46 + level * 6, Math.max(6, d * 1.4));
      bx += bv * dt;
      if (d < 0.5) {
        bx = BUS_STOP_X;
        bState = 'stop';
        bT = 2.6;
        api.sfx('doorHiss', 0.5);
      }
    } else if (bState === 'stop') {
      bT -= dt;
      if (bT <= 0) {
        bState = 'out';
        bv = 0;
        busesDone++;
        if (busClean) {
          score += 40;
          api.good(BUS_STOP_X + 30, 64, 'الْجَمِيعُ خَلْفَ الْخَطِّ!');
        }
        api.sfx('doorHiss', 0.4);
      }
    } else {
      bv = Math.min(70, bv + 40 * dt);
      bx += bv * dt;
      if (bx > PW + 10) {
        if (busesDone >= BUSES) {
          next = true;
          freeze = 1.2;
        } else {
          bState = 'off';
          bT = api.rnd(4, 7) - level * 0.6;
        }
      }
    }
  }

  function updateCars(dt: number) {
    carT -= dt;
    if (carT <= 0) {
      const far = Math.random() < 0.55 || bState !== 'off';
      cars.push({ x: far ? PW + 10 : -40, v: api.rnd(50, 75) + level * 6, color: api.pick(CAR_COLORS), far });
      carT = api.rnd(1.2, 2.8);
    }
    for (const c of cars) {
      if (!c.far) {
        // near-lane cars slow down behind the bus
        const gap = bx - (c.x + 30);
        if (bState !== 'off' && gap > -5 && gap < 50) c.v = Math.min(c.v, Math.max(0, gap * 1.5), bState === 'stop' ? 0 : 999);
        else c.v = Math.min(80, c.v + 30 * dt);
      }
      c.x += (c.far ? -1 : 1) * c.v * dt;
    }
    cars = cars.filter((c) => c.x > -60 && c.x < PW + 60);
  }

  return {
    update(dt, inp: Input) {
      if (over > 0) {
        over -= dt;
        if (over <= 0) api.end(score, MAX, false);
        return;
      }
      updateCars(dt);
      if (freeze > 0) {
        freeze -= dt;
        if (next && freeze <= 0) {
          next = false;
          if (level >= 3) return api.end(score, MAX, true);
          level++;
          build();
          api.toast(`الْمَرْحَلَةُ ${level}: طُلَّابٌ أَكْثَرُ!`, '#F2A20C');
        }
        return;
      }
      updateBus(dt);
      // captain
      const sp = 62;
      let dx = 0;
      let dy = 0;
      if (inp.held('left')) dx -= 1;
      if (inp.held('right')) dx += 1;
      if (inp.held('up')) dy -= 1;
      if (inp.held('down')) dy += 1;
      if (dx && dy) {
        dx *= 0.72;
        dy *= 0.72;
      }
      cx = Math.max(2, Math.min(PW - 12, cx + dx * sp * dt));
      cy = Math.max(KERB - 13, Math.min(PH - 17, cy + dy * sp * dt));
      if (dx || dy) {
        cStep += dt * 10;
        face = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right';
      }
      // pupils
      for (const k of kids) {
        if (k.state === 'idle') {
          k.wait -= dt;
          if (k.wait <= 0 && kids.filter((o) => o.state === 'wander' || o.state === 'chase').length < 1 + level) {
            k.state = 'wander';
            k.dx = api.rnd(-0.4, 0.4);
          }
        } else if (k.state === 'wander' || k.state === 'chase') {
          const v = k.state === 'chase' ? 24 + level * 3 : wanderSpeed();
          k.y -= v * dt;
          k.x = Math.max(4, Math.min(PW - 14, k.x + k.dx * v * dt));
          k.step += dt * (k.state === 'chase' ? 12 : 6);
          if (overlap(cx, cy + 2, 10, 14, k.x, k.y + 2, 10, 14)) {
            score += k.state === 'chase' ? 15 : 5;
            api.good(k.x + 5, k.y - 2, k.state === 'chase' ? 'لَا تَجْرِ خَلْفَ الْكُرَةِ!' : 'ارْجِعْ خَلْفَ الْخَطِّ');
            k.state = 'back';
          } else if (k.y + 15 < KERB + 1) {
            lose(k.state === 'chase' ? 'لَا تَجْرِ خَلْفَ الْكُرَةِ إِلَى الشَّارِعِ!' : 'ابْتَعِدْ عَنِ الشَّارِعِ!', k.x + 5, k.y);
            return;
          }
        } else if (k.state === 'back') {
          const ex = k.hx - k.x;
          const ey = k.hy - k.y;
          const d = Math.hypot(ex, ey);
          if (d < 1) {
            k.state = 'idle';
            k.wait = api.rnd(3, 8) - level;
          } else {
            k.x += (ex / d) * Math.min(d, 34 * dt);
            k.y += (ey / d) * Math.min(d, 34 * dt);
            k.step += dt * 8;
          }
        }
      }
      // ball
      ballT -= dt;
      if (!ball && ballT <= 0) {
        const idle = kids.filter((k) => k.state === 'idle');
        if (idle.length) {
          const k = api.pick(idle);
          ball = { x: k.x + 3, y: k.y + 10, vx: api.rnd(-8, 8), vy: -(20 + level * 4), kid: k };
          api.sfx('bounce', 0.5);
        }
        ballT = api.rnd(6, 10) - level;
      }
      if (ball) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x < 2 || ball.x > PW - 6) ball.vx *= -1;
        if (overlap(cx, cy + 4, 10, 12, ball.x, ball.y, 4, 4)) {
          score += 10;
          api.good(ball.x, ball.y - 4, 'أَمْسَكْتَ الْكُرَةَ');
          ball = null;
        } else if (ball.y < KERB - 2) {
          // gone into the road: the nearest idle pupil runs after it
          const idle = kids.filter((k) => k.state === 'idle');
          if (idle.length) {
            const bxp = ball.x;
            const k = idle.reduce((a, b) => (Math.abs(a.x - bxp) < Math.abs(b.x - bxp) ? a : b));
            k.state = 'chase';
            k.dx = Math.sign(bxp - k.x) * 0.25;
            api.toast('طَالِبٌ يَجْرِي خَلْفَ الْكُرَةِ! أَوْقِفْهُ', '#E5484D');
          }
          ball = null;
        }
      }
      // anyone past the line while the bus or a car is near spoils the clean stop
      if (bState === 'in' && kids.some((k) => k.y + 15 < LINE)) busClean = false;
    },

    draw(p: P, t: number) {
      // far side
      R(p, 0, 0, PW, ROAD0, '#BFE6FF');
      houseBlock(p, 4, ROAD0 - 4, 60, 22, '#E9D9B8');
      houseBlock(p, 72, ROAD0 - 4, 46, 18, '#F0C9A8');
      palmTree(p, 128, ROAD0 - 4);
      houseBlock(p, 140, ROAD0 - 4, 70, 24, '#DCE3EA');
      houseBlock(p, 218, ROAD0 - 4, 48, 20, '#E9D9B8');
      palmTree(p, 276, ROAD0 - 4);
      houseBlock(p, 286, ROAD0 - 4, 40, 18, '#F0C9A8');
      walk(p, 0, ROAD0 - 4, PW, 4);
      // road
      asphalt(p, 0, ROAD0, PW, KERB - ROAD0);
      for (let x = 0; x < PW; x += 16) R(p, x, 61, 9, 1, '#F2F2EE');
      // far cars, bus, near cars
      for (const c of cars) if (c.far) car(p, c.x, 59, c.color, true, 'none', t);
      if (bState !== 'off') bus(p, bx, KERB - 2, false, bState === 'stop', bState === 'stop');
      for (const c of cars) if (!c.far) car(p, c.x, KERB - 2, c.color, false, c.v < 20 ? 'brake' : 'none', t);
      // kerb + pavement
      R(p, 0, KERB - 2, PW, 2, '#A9A28F');
      for (let x = 0; x < PW; x += 6) R(p, x, KERB - 2, 3, 2, '#E8E2D0');
      walk(p, 0, KERB, PW, PH - KERB);
      // the yellow line
      R(p, 0, LINE, PW, 2, '#FFC20E');
      for (let x = 2; x < PW; x += 10) R(p, x, LINE, 5, 2, '#FFD84A');
      // shelter
      R(p, 254, 94, 2, 18, '#7A8494');
      R(p, 300, 94, 2, 18, '#7A8494');
      R(p, 250, 92, 56, 3, '#2E7D4F');
      R(p, 258, 104, 38, 3, '#8A5A3A');
      R(p, 296, 82, 10, 10, '#2E7D4F');
      R(p, 298, 84, 6, 6, '#FFC20E');
      // pupils + captain, sorted by depth
      const all: { y: number; f: () => void }[] = kids.map((k) => ({
        y: k.y,
        f: () => {
          R(p, k.x + 1, k.y + 15, 9, 1, 'rgba(0,0,0,0.22)');
          const moving = k.state !== 'idle';
          const fr = moving ? Math.floor(k.step) % 3 : 0;
          if (k.state === 'back') draw(p, kidFront(k.look, fr), k.x, k.y);
          else draw(p, kidFront(k.look, fr, moving), k.x, k.y);
          if ((k.state === 'wander' || k.state === 'chase') && k.y + 15 < LINE && Math.sin(t * 16) > -0.3) alarm(p, k.x + 2, k.y - 9);
        },
      }));
      all.push({
        y: cy,
        f: () => {
          R(p, cx + 1, cy + 15, 9, 1, 'rgba(0,0,0,0.25)');
          const fr = Math.floor(cStep) % 3;
          if (face === 'left' || face === 'right') draw(p, kidSide(ME, fr), cx - 1, cy, face === 'left');
          else draw(p, kidFront(ME, fr, face === 'up'), cx, cy);
          R(p, cx + 3, cy - 3, 4, 2, '#FFB020');
        },
      });
      all.sort((a, b) => a.y - b.y).forEach((o) => o.f());
      if (ball) {
        const b = Math.abs(Math.sin(t * 10)) * 2;
        R(p, ball.x, ball.y + 3, 4, 1, 'rgba(0,0,0,0.25)');
        R(p, ball.x, ball.y - b, 4, 4, '#FFFFFF');
        R(p, ball.x + 1, ball.y - b + 1, 2, 2, '#E5484D');
      }
    },

    drawHi(g: G) {
      text(g, 'قِفْ خَلْفَ الْخَطِّ', 1220, LINE * 4 + 28, 22, '#9A6A00', 700, 'right');
    },

    hud: () => ({ score, lives: Math.max(0, lives), maxLives: LIVES, level, progress: busesDone / BUSES }),
  };
}

export const busStopGame: GameDef = {
  id: 'busStop',
  title: 'قَائِدُ الْمَوْقِفِ',
  how: 'أَنْتَ قَائِدُ مَوْقِفِ الْحَافِلَةِ. أَرْجِعْ كُلَّ طَالِبٍ يَقْتَرِبُ مِنَ الشَّارِعِ إِلَى خَلْفِ الْخَطِّ الْأَصْفَرِ، وَأَمْسِكِ الْكُرَةَ قَبْلَ أَنْ تَصِلَ إِلَى الشَّارِعِ.',
  keys: 'الْأَسْهُمُ: تَحَرَّكْ وَالْمَسِ الطَّالِبَ أَوِ الْكُرَةَ',
  lesson: 'انْتَظِرِ الْحَافِلَةَ خَلْفَ الْخَطِّ الْأَصْفَرِ حَتَّى تَقِفَ تَمَامًا، وَلَا تَجْرِ خَلْفَ الْكُرَةِ إِلَى الشَّارِعِ.',
  color: '#F2A20C',
  icon(p: P, t: number) {
    R(p, 0, 0, 142, 50, '#BFE6FF');
    asphalt(p, 0, 4, 142, 26);
    bus(p, 30, 29, false, true, true);
    walk(p, 0, 30, 142, 20);
    R(p, 0, 36, 142, 1, '#FFC20E');
    draw(p, kidFront({ shirt: '#E5484D', bag: '#3D7BE0' }, 0), 20, 33);
    draw(p, kidFront({ shirt: '#27AE60', bag: '#F2994A', skin: 2 }, 0), 104, 33);
    draw(p, kidFront({ shirt: '#9B51E0', skin: 3 }, Math.floor(t * 6) % 3, true), 120, 25);
    alarm(p, 122, 16);
    draw(p, kidSide(ME, Math.floor(t * 8) % 3), 84, 33);
  },
  create,
};
