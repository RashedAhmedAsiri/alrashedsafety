// Game 3, «طَرِيقُ الْبَيْتِ فِي الْمَطَرِ»: a side-scrolling runner on a rainy pavement. The pupil runs home by
// himself; jump over puddles (slippery), open drains and cones. When a parked car shows WHITE reversing lights it
// is about to back out across the pavement: stop and wait until it has gone. Umbrellas give a shield, stars add
// points; each stage is longer and faster.
import type { GameApi, GameDef, GameInstance } from '../types';
import { text, type G } from '../draw';
import { PH, PW, R, TOP, car, draw, houseBlock, kidSide, palmTree, shadeHex, star, type Input, type Look, type P } from '../pixel';

const LOOK: Look = { shirt: '#27AE60', pants: '#2B3A55', bag: '#3D7BE0', skin: 0 };
const GROUND = 150; // feet line
const KX = 70; // the runner's screen x
const LIVES = 3;
const MAX = 480;
const LEN = [1300, 1700, 2100];
const SPEED = [50, 60, 70];
const CAR_COLORS = ['#E5484D', '#2F80ED', '#ECEFF3', '#3A3F4B', '#F2994A', '#27AE60'];

type Kind = 'puddle' | 'drain' | 'cone' | 'car' | 'umbrella' | 'star';
interface Ob {
  kind: Kind;
  x: number; // world x (left)
  w: number;
  y?: number; // pickups: height above ground
  done?: boolean;
  /** car: 0 = in the driveway, 1 = across the pavement, 2 = gone to the road. */
  carY?: number;
  carT?: number;
  color?: string;
  praised?: boolean;
}

function create(api: GameApi): GameInstance {
  let level = 1;
  let score = 0;
  let lives = LIVES;
  let dist = 0;
  let obs: Ob[] = [];
  let ky = 0; // height above ground (>= 0)
  let vy = 0;
  let step = 0;
  let speed = 0;
  let shield = false;
  let inv = 0;
  let freeze = 0;
  let over = 0;
  let next = false;
  let flash = 0;
  let thunderT = 6;
  let stopHint = 0;
  let hold = false;

  const len = () => LEN[level - 1];

  function build() {
    obs = [];
    let x = 220;
    const kinds: Kind[] = ['puddle', 'drain', 'cone', 'car', 'puddle', 'cone', 'drain', 'car'];
    while (x < len() - 120) {
      const k = api.pick(kinds);
      if (k === 'car') {
        obs.push({ kind: 'car', x, w: 30, carY: 0, carT: 0, color: api.pick(CAR_COLORS) });
        x += 110;
      } else {
        const w = k === 'puddle' ? Math.round(api.rnd(14, 20)) : k === 'drain' ? 12 : 6;
        obs.push({ kind: k, x, w });
        x += w;
      }
      // a pickup in the gap now and then
      const gap = api.rnd(70, 130) - level * 8;
      if (Math.random() < 0.55) obs.push({ kind: Math.random() < 0.18 && !shield ? 'umbrella' : 'star', x: x + gap / 2, w: 6, y: Math.random() < 0.5 ? 4 : 18 });
      x += gap;
    }
    dist = 0;
    ky = 0;
    vy = 0;
  }
  build();

  function lose(msg: string, wx: number) {
    if (inv > 0) return;
    if (shield) {
      shield = false;
      inv = 1.2;
      api.toast('الْمِظَلَّةُ حَمَتْكَ هَذِهِ الْمَرَّةَ', '#3D7BE0');
      api.sfx('pop', 0.6);
      return;
    }
    lives--;
    inv = 1.6;
    freeze = 0.6;
    api.bad(wx - dist + KX, GROUND - 20, msg);
    if (lives <= 0) over = 1.2;
  }

  return {
    update(dt, inp: Input) {
      if (over > 0) {
        over -= dt;
        if (over <= 0) api.end(score, MAX, false);
        return;
      }
      if (flash > 0) flash -= dt;
      thunderT -= dt;
      if (thunderT <= 0) {
        flash = 0.25;
        thunderT = api.rnd(7, 13);
        api.sfx('thunder', 0.35);
      }
      if (inv > 0) inv -= dt;
      if (stopHint > 0) stopHint -= dt;
      if (freeze > 0) {
        freeze -= dt;
        if (next && freeze <= 0) {
          next = false;
          if (level >= 3) return api.end(score, MAX, true);
          level++;
          build();
          api.toast(`الْمَرْحَلَةُ ${level}: أَسْرَعُ وَأَطْوَلُ`, '#14A3A3');
        }
        return;
      }
      // controls
      hold = inp.held('left') || inp.held('down');
      const fast = inp.held('right');
      const target = hold ? 0 : SPEED[level - 1] * (fast ? 1.3 : 1);
      speed += (target - speed) * Math.min(1, dt * (hold ? 10 : 3));
      if ((inp.hit('up') || inp.hit('a')) && ky <= 0) {
        vy = 100;
        api.sfx('whoosh', 0.35);
      }
      vy -= 270 * dt;
      ky = Math.max(0, ky + vy * dt);
      if (ky <= 0) vy = Math.max(0, vy);
      dist += speed * dt;
      step += speed * dt * 0.12;
      const fx = dist + 5; // the runner's feet (world x), body x .. x+10
      for (const o of obs) {
        if (o.done) continue;
        if (o.kind === 'car') {
          // lights come on as the runner approaches, then it backs out across the pavement and away
          const ahead = o.x - fx;
          if (o.carT! === 0 && ahead < 120) o.carT = 0.001;
          if (o.carT! > 0) {
            o.carT! += dt;
            const k = o.carT!;
            o.carY = k < 1.1 ? 0 : k < 2.0 ? (k - 1.1) / 0.9 : k < 3.6 ? 1 : Math.min(2, 1 + (k - 3.6) / 0.8);
            if (k > 4.6) o.done = true;
          }
          if (!o.praised && ahead < 40 && ahead > 0 && o.carY! < 1.6 && o.carT! > 0 && speed < 4) {
            o.praised = true;
            stopHint = 3;
            score += 15;
            api.good(KX + 6, GROUND - 30, 'أَحْسَنْتَ! تَوَقَّفْتَ');
            api.sfx('ding', 0.5);
          }
          const across = o.carY! > 0.45 && o.carY! < 1.6;
          if (across && fx + 6 > o.x + 1 && fx - 2 < o.x + o.w - 1) {
            api.sfx('horn', 0.7);
            lose('تَوَقَّفْ! سَيَّارَةٌ تَرْجِعُ لِلْخَلْفِ', o.x);
            dist = o.x - 14; // knocked back
            speed = 0;
          }
          continue;
        }
        if (o.kind === 'star' || o.kind === 'umbrella') {
          const oy = GROUND - o.y! - 6;
          const kyTop = GROUND - ky - 16;
          if (fx + 5 > o.x && fx - 3 < o.x + 6 && oy < kyTop + 16 && oy + 6 > kyTop) {
            o.done = true;
            if (o.kind === 'star') {
              score += 10;
              api.sfx('chime', 0.45);
            } else {
              shield = true;
              api.toast('مِظَلَّةٌ! تَحْمِيكَ مِنْ خَطَرٍ وَاحِدٍ', '#3D7BE0');
              api.sfx('powerUp', 0.5);
            }
          }
          continue;
        }
        // ground hazards: the feet over them while on the ground
        const over2 = fx + 3 > o.x + 1 && fx - 1 < o.x + o.w - 1;
        if (o.kind === 'cone') {
          if (over2 && ky < 7) {
            o.done = true;
            api.sfx('thud', 0.6);
            lose('اقْفِزْ فَوْقَ الْحَوَاجِزِ', o.x);
          }
        } else if (over2 && ky <= 0) {
          o.done = true;
          if (o.kind === 'puddle') {
            api.sfx('splash', 0.6);
            lose('الْمَاءُ يُزْلِقُ! ابْتَعِدْ عَنِ الْبِرَكِ', o.x);
          } else {
            api.sfx('splash', 0.6);
            lose('ابْتَعِدْ عَنْ فَتَحَاتِ التَّصْرِيفِ!', o.x);
          }
        } else if (fx > o.x + o.w + 2 && !o.done) {
          o.done = true;
          score += 5;
        }
      }
      if (dist >= len()) {
        score += 60;
        next = true;
        freeze = 1.6;
        api.good(KX + 6, GROUND - 30, level >= 3 ? 'وَصَلْتَ الْبَيْتَ!' : 'أَحْسَنْتَ!');
        api.sfx('cheer', 0.5);
      }
    },

    draw(p: P, t: number) {
      // rainy sky
      for (let y = 0; y < 110; y += 10) R(p, 0, y, PW, 10, shadeHex('#7D8FA6', y / 300));
      // far houses (parallax 0.3)
      const far = dist * 0.3;
      for (let i = -1; i < 9; i++) {
        const hx = Math.round(i * 46 - (far % 46));
        const n = Math.floor((far + i * 46) / 46);
        houseBlock(p, hx, 128, 40, 22 + (n % 3) * 6, ['#B9AE98', '#A9B4BE', '#C2A792'][((n % 3) + 3) % 3]);
      }
      // wall with driveways (parallax 1)
      R(p, 0, 128, PW, 14, '#B9A98A');
      for (let x = -((dist | 0) % 12); x < PW; x += 12) R(p, x, 128, 1, 14, '#A3937A');
      R(p, 0, 127, PW, 2, '#CDBFA2');
      for (const o of obs) if (o.kind === 'car') R(p, o.x - dist + KX - 4, 126, o.w + 8, 16, '#8D8676');
      // pavement
      R(p, 0, 142, PW, 10, '#D9CDB4');
      for (let x = -((dist | 0) % 8); x < PW; x += 8) R(p, x, 142, 1, 10, '#C8BB9F');
      R(p, 0, GROUND + 1, PW, 2, '#E8E2D0');
      // road
      R(p, 0, GROUND + 3, PW, PH - GROUND - 3, '#3A3F47');
      for (let x = -((dist * 1.0) % 24); x < PW; x += 24) R(p, x, 172, 12, 1, '#F2F2EE');
      R(p, 0, GROUND + 3, PW, 1, 'rgba(255,255,255,0.2)');
      // palms (foreground beside the wall)
      for (let i = 0; i < 4; i++) {
        const px = Math.round(i * 110 - (dist % 110) + 30);
        palmTree(p, px, 142);
      }
      // obstacles
      for (const o of obs) {
        const sx = Math.round(o.x - dist + KX);
        if (sx < -40 || sx > PW + 10) continue;
        if (o.kind === 'puddle' && !o.done) {
          R(p, sx, GROUND - 1, o.w, 3, '#5E86B5');
          R(p, sx + 1, GROUND - 2, o.w - 2, 1, '#7FA6D2');
          R(p, sx + 3 + Math.round(Math.sin(t * 5) * 2), GROUND - 1, 3, 1, '#CFE3F5');
        } else if (o.kind === 'puddle') {
          R(p, sx, GROUND - 1, o.w, 3, '#5E86B5');
        } else if (o.kind === 'drain') {
          R(p, sx - 1, GROUND - 2, o.w + 2, 4, '#5C6068');
          R(p, sx, GROUND - 1, o.w, 3, '#0D0F12');
          R(p, sx + o.w - 1, GROUND - 6, 5, 2, '#7A7F88'); // lifted cover
          R(p, sx + 2, GROUND, 2, 1, '#4C78A8');
        } else if (o.kind === 'cone' && !o.done) {
          R(p, sx + 2, GROUND - 8, 2, 2, '#FF7A1A');
          R(p, sx + 1, GROUND - 6, 4, 2, '#FFFFFF');
          R(p, sx + 1, GROUND - 4, 4, 3, '#FF7A1A');
          R(p, sx, GROUND - 1, 6, 1, '#3A3F47');
        } else if (o.kind === 'cone') {
          R(p, sx, GROUND - 2, 6, 2, '#FF7A1A');
        } else if (o.kind === 'car') {
          const cy = o.carY ?? 0;
          // from the driveway (y 140) across the pavement (y 152) down to the road (y 172)
          const yy = cy <= 1 ? 140 + cy * 12 : 152 + (cy - 1) * 20;
          const lit = (o.carT ?? 0) > 0 && cy < 2;
          car(p, sx, yy, o.color!, true, lit ? 'reverse' : 'none', t);
          if (lit && Math.sin(t * 12) > 0) {
            R(p, sx + 32, yy - 22, 5, 7, '#FFFFFF');
            R(p, sx + 34, yy - 21, 1, 3, '#E5484D');
            R(p, sx + 34, yy - 17, 1, 1, '#E5484D');
          }
        } else if (!o.done && o.kind === 'star') {
          star(p, sx, GROUND - o.y! - 6, t + o.x);
        } else if (!o.done && o.kind === 'umbrella') {
          const uy = GROUND - o.y! - 7;
          R(p, sx - 1, uy, 8, 2, '#3D7BE0');
          R(p, sx, uy - 1, 6, 1, '#3D7BE0');
          R(p, sx + 3, uy + 2, 1, 5, '#2B2B2B');
          R(p, sx + 2, uy + 6, 1, 1, '#2B2B2B');
        }
      }
      // home at the end
      const hx = Math.round(len() - dist + KX + 20);
      if (hx < PW + 10) {
        houseBlock(p, hx, GROUND - 6, 60, 40, '#F0C9A8');
        R(p, hx + 6, GROUND - 6, 48, 6, '#D9CDB4');
      }
      // the runner
      if (lives > 0 && !(inv > 0 && Math.sin(t * 30) > 0)) {
        const y = GROUND - 16 - Math.round(ky);
        R(p, KX + 1, GROUND, 10, 1, 'rgba(0,0,0,0.25)');
        draw(p, kidSide(LOOK, speed < 3 ? 1 : Math.floor(step) % 3, ky > 0), KX, y);
        if (shield) {
          R(p, KX - 2, y - 6, 16, 2, '#3D7BE0');
          R(p, KX, y - 7, 12, 1, '#5C96F0');
          R(p, KX + 6, y - 4, 1, 6, '#2B2B2B');
        }
      }
      // rain
      p.globalAlpha = 0.55;
      for (let i = 0; i < 90; i++) {
        const rx = (i * 53 + t * 40) % (PW + 20);
        const ry = (i * 97 + t * 180) % (PH - TOP);
        R(p, rx - 10, TOP + ry, 1, 3, '#D6E6F5');
      }
      p.globalAlpha = 1;
      if (flash > 0) {
        p.globalAlpha = flash * 2;
        R(p, 0, 0, PW, PH, '#FFFFFF');
        p.globalAlpha = 1;
      }
    },

    drawHi(g: G) {
      const hx = len() - dist + KX + 20;
      if (hx < PW) text(g, 'الْبَيْتُ', (hx + 30) * 4, (GROUND - 40) * 4 - 14, 26, '#5A3A22', 700);
      if (hold) text(g, 'مُتَوَقِّفٌ', (KX + 6) * 4, (GROUND - 30) * 4, 24, '#FFFFFF', 700);
    },

    hud: () => ({ score, lives: Math.max(0, lives), maxLives: LIVES, level, progress: Math.min(1, dist / len()) }),
  };
}

export const rainRunGame: GameDef = {
  id: 'rainRun',
  title: 'إِلَى الْبَيْتِ فِي الْمَطَرِ',
  how: 'اقْفِزْ فَوْقَ الْبِرَكِ وَفَتَحَاتِ التَّصْرِيفِ وَالْحَوَاجِزِ. إِذَا رَأَيْتَ أَضْوَاءً بَيْضَاءَ خَلْفَ سَيَّارَةٍ فَتَوَقَّفْ حَتَّى تَخْرُجَ.',
  keys: 'أَعْلَى أَوْ A: اقْفِزْ • يَسَارٌ أَوْ أَسْفَلُ: تَوَقَّفْ • يَمِينٌ: أَسْرِعْ',
  lesson: 'فِي الْمَطَرِ ابْتَعِدْ عَنِ الْبِرَكِ وَفَتَحَاتِ التَّصْرِيفِ، وَالْأَضْوَاءُ الْبَيْضَاءُ خَلْفَ السَّيَّارَةِ تَعْنِي أَنَّهَا سَتَرْجِعُ لِلْخَلْفِ: تَوَقَّفْ.',
  color: '#14A3A3',
  icon(p: P, t: number) {
    for (let y = 0; y < 50; y += 10) R(p, 0, y, 142, 10, shadeHex('#7D8FA6', y / 150));
    R(p, 0, 24, 142, 10, '#B9A98A');
    R(p, 0, 34, 142, 8, '#D9CDB4');
    R(p, 0, 42, 142, 8, '#3A3F47');
    R(p, 30, 39, 18, 3, '#5E86B5');
    car(p, 92, 38 + Math.round(Math.max(0, Math.sin(t)) * 2), '#E5484D', true, 'reverse', t);
    draw(p, kidSide(LOOK, 2, true), 34, 18);
    p.globalAlpha = 0.6;
    for (let i = 0; i < 30; i++) R(p, (i * 37 + t * 30) % 150 - 6, (i * 23 + t * 90) % 50, 1, 3, '#D6E6F5');
    p.globalAlpha = 1;
  },
  create,
};
