// 1. Safe crossing: top-down street with a zebra crossing. Tap «اعبر» only when there is a big gap in BOTH lanes.
// The near lane comes from the left (traffic drives on the right), the far lane from the right.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { GRASS, ROAD, WALK, button, carTop, fillRR, hit, kidTop, palm, text, zebraV, type Box, asphalt, paving, lawn } from '../draw';

const ROAD_Y0 = 270;
const ROAD_Y1 = 560;
const MID = (ROAD_Y0 + ROAD_Y1) / 2;
const ZX = GW / 2;
const COLORS = ['#E5484D', '#2F6FB5', '#3DBE6E', '#F5C518', '#FFFFFF', '#9B6BF2', '#14B8A6', '#FF8A3D'];
const GOAL = 5;

export const crossing: GameDef = {
  id: 'crossing',
  title: 'عُبُورٌ آمِنٌ',
  how: 'انْظُرْ إِلَى الْيَسَارِ ثُمَّ الْيَمِينِ. اضْغَطْ «اعْبُرْ» عِنْدَمَا يَكُونُ الطَّرِيقُ خَالِيًا. اعْبُرْ خَمْسَ مَرَّاتٍ بِأَمَانٍ.',
  lesson: 'أَعْبُرُ مِنْ مَمَرِّ الْمُشَاةِ فَقَطْ، وَأَنْظُرُ يَسَارًا ثُمَّ يَمِينًا ثُمَّ يَسَارًا، وَأَعْبُرُ مَاشِيًا عِنْدَمَا يَخْلُو الطَّرِيقُ.',
  color: '#2D8CFF',
  icon(g, x, y, s) {
    asphalt(g, x - s * 2, y - s * 0.7, s * 4, s * 1.4);
    zebraV(g, x - s * 0.35, x + s * 0.35, y - s * 0.7, y + s * 0.7);
    carTop(g, x - s * 1.3, y + s * 0.35, s * 1.0, '#E5484D', 1);
    kidTop(g, x, y + s * 0.95, s * 0.28, '#F5C518', '#2F6FB5');
  },
  create(api) {
    type Car = { x: number; lane: 0 | 1; v: number; w: number; color: string; braking: number };
    const cars: Car[] = [];
    const next = [api.rnd(0.2, 1.2), api.rnd(0.6, 1.8)];
    let kidY = ROAD_Y1 + 70;
    let walking = false;
    let score = 0;
    let lives = 3;
    let pressed = false;
    let freeze = 0;
    let done = false;
    let endT = -1;
    const go: Box = { x: GW - 290, y: GH - 130, w: 250, h: 96 };
    const laneY = (l: 0 | 1) => (l === 0 ? MID + 72 : MID - 72);

    const spawn = (lane: 0 | 1) => {
      const dir = lane === 0 ? 1 : -1;
      cars.push({ x: dir === 1 ? -120 : GW + 120, lane, v: dir * api.rnd(230, 360), w: api.rnd(150, 190), color: api.pick(COLORS), braking: 0 });
    };
    const startWalk = () => {
      if (walking || freeze > 0 || done) return;
      walking = true;
      api.sfx('footsteps', 0.4);
    };

    return {
      hud: () => ({ score, lives, maxLives: 3, progress: score / GOAL }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, GOAL);
        if (freeze > 0) freeze -= dt;
        for (const l of [0, 1] as const) {
          next[l] -= dt;
          if (next[l] <= 0) {
            spawn(l);
            next[l] = api.rnd(1.1, 2.9);
          }
        }
        for (const c of cars) c.x += c.v * dt * (c.braking > 0 ? 0.15 : 1);
        for (const c of cars) if (c.braking > 0) c.braking -= dt;
        for (let i = cars.length - 1; i >= 0; i--) if (cars[i].x < -300 || cars[i].x > GW + 300) cars.splice(i, 1);
        if (walking) {
          kidY -= 140 * dt;
          // hit test while on the road
          if (kidY < ROAD_Y1 + 10 && kidY > ROAD_Y0 - 10) {
            for (const c of cars) {
              const ly = laneY(c.lane);
              if (Math.abs(ly - kidY) < 55 && Math.abs(c.x - ZX) < c.w / 2 + 18) {
                c.braking = 1.2;
                api.sfx('screech', 0.6);
                api.sfx('horn', 0.5);
                api.bad(ZX, kidY - 40, 'خَطَرٌ!');
                lives--;
                walking = false;
                kidY = ROAD_Y1 + 70;
                freeze = 1.0;
                if (lives <= 0) {
                  done = true;
                  endT = 0.8;
                }
                return;
              }
            }
          }
          if (kidY <= ROAD_Y0 - 70) {
            score++;
            walking = false;
            api.good(ZX, ROAD_Y0 - 120, 'عَبَرْتَ بِأَمَانٍ');
            kidY = ROAD_Y1 + 70;
            freeze = 0.5;
            if (score >= GOAL) {
              done = true;
              endT = 0.7;
            }
          }
        }
      },
      draw(g, t) {
        // sidewalks, grass, palms
        lawn(g, 0, BAR, GW, GH - BAR);
        paving(g, 0, ROAD_Y0 - 120, GW, 120);
        paving(g, 0, ROAD_Y1, GW, 120);
        g.fillStyle = '#B9AE96';
        g.fillRect(0, ROAD_Y0 - 8, GW, 8);
        g.fillRect(0, ROAD_Y1, GW, 8);
        for (const x of [120, 380, 900, 1160]) palm(g, x, ROAD_Y0 - 128, 60);
        // road + markings + zebra
        asphalt(g, 0, ROAD_Y0, GW, ROAD_Y1 - ROAD_Y0);
        g.fillStyle = '#F5C518';
        for (let x = 0; x < GW; x += 80) g.fillRect(x, MID - 3, 44, 6);
        zebraV(g, ZX - 70, ZX + 70, ROAD_Y0, ROAD_Y1);
        // direction arrows
        g.globalAlpha = 0.35;
        text(g, '←', 200, MID - 72, 60, '#FFFFFF');
        text(g, '→', 200, MID + 72, 60, '#FFFFFF');
        g.globalAlpha = 1;
        for (const c of cars) carTop(g, c.x, laneY(c.lane), c.w, c.color, c.v > 0 ? 1 : -1, c.braking > 0 ? 'brake' : 'none');
        // the kid (bobbing while walking)
        const bob = walking ? Math.sin(t * 16) * 3 : 0;
        kidTop(g, ZX + bob, kidY, 26, '#F5C518', '#2F6FB5');
        // school on the far side
        fillRR(g, ZX - 150, BAR + 8, 300, 60, 16, '#22B573');
        text(g, 'الْمَدْرَسَةُ', ZX, BAR + 40, 30, '#FFFFFF');
        button(g, go, 'اعْبُرْ', walking || freeze > 0 ? '#8A94A6' : '#22B573', pressed, 40);
        text(g, 'انْظُرْ يَسَارًا ثُمَّ يَمِينًا', 330, GH - 82, 28, '#1E2A3B');
      },
      down(x, y) {
        if (hit(go, x, y)) pressed = true;
      },
      up(x, y) {
        if (pressed && hit(go, x, y)) startWalk();
        pressed = false;
      },
      key(k) {
        if (k === ' ' || k === 'ArrowUp' || k === 'Enter') startWalk();
      },
    };
  },
};
