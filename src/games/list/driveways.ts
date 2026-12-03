// 11. Cars coming out: walk along the sidewalk past the houses. A car with WHITE lights is about to back out:
// hold to stop (press and hold anywhere, or the space bar) and walk again when the way is clear.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, ROAD, WALK, carTop, fillRR, house, kid, kidTop, palm, text, asphalt, paving, lawn } from '../draw';

const SW0 = 430;
const SW1 = 530;
const DRIVES = [260, 470, 680, 890, 1100];
const COLORS = ['#E5484D', '#2F6FB5', '#3DBE6E', '#F5C518', '#9B6BF2'];
const PARK_Y = 330;
const OUT_Y = 610;

export const drivewaysGame: GameDef = {
  id: 'driveways',
  title: 'سَيَّارَةٌ تَخْرُجُ',
  how: 'امْشِ عَلَى الرَّصِيفِ إِلَى الْمَدْرَسَةِ. إِذَا رَأَيْتَ الْأَضْوَاءَ الْبَيْضَاءَ فِي خَلْفِ السَّيَّارَةِ فَاضْغَطْ مُطَوَّلًا لِتَتَوَقَّفَ، ثُمَّ اتْرُكْ لِتَمْشِيَ.',
  lesson: 'الضَّوْءُ الْأَبْيَضُ خَلْفَ السَّيَّارَةِ يَعْنِي أَنَّهَا سَتَرْجِعُ لِلْخَلْفِ. أَتَوَقَّفُ وَأَبْتَعِدُ عَنْهَا، فَالسَّائِقُ قَدْ لَا يَرَانِي.',
  color: '#9B6BF2',
  icon(g, x, y, s) {
    paving(g, x - s * 2, y + s * 0.2, s * 4, s * 0.7);
    g.save();
    g.translate(x + s * 0.3, y - s * 0.4);
    g.rotate(Math.PI / 2);
    carTop(g, 0, 0, s * 1.6, '#E5484D', -1, 'reverse');
    g.restore();
    kidTop(g, x - s * 0.9, y + s * 0.55, s * 0.3, '#F5C518', '#2F6FB5');
  },
  create(api) {
    type Car = { x: number; y: number; state: 'parked' | 'lights' | 'back' | 'out' | 'in'; t: number; done: boolean; color: string };
    const cars: Car[] = DRIVES.map((x, i) => ({ x, y: PARK_Y, state: 'parked', t: api.rnd(6, 14), done: false, color: COLORS[i] }));
    let kx = 60;
    let holding = false;
    let lives = 3;
    let passed = 0;
    const hitAt = new Set<number>();
    const crossed = new Set<number>();
    let endT = -1;
    let stun = 0;

    return {
      hud: () => ({ score: passed, lives, maxLives: 3, progress: (kx - 60) / (GW - 160) }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(passed, DRIVES.length);
        if (endT > 0) return;
        if (stun > 0) stun -= dt;
        const moving = !holding && stun <= 0;
        if (moving) kx += 120 * dt;
        cars.forEach((c, i) => {
          c.t -= dt;
          // make sure every car comes out once as the kid gets near (that is the lesson)
          if (c.state === 'parked' && !c.done && kx > c.x - 300 && kx < c.x - 150) {
            c.state = 'lights';
            c.t = 1.3;
            c.done = true;
            api.sfx('servo', 0.3);
          }
          if (c.state === 'parked' && c.t <= 0 && (kx < c.x - 320 || kx > c.x + 120)) {
            c.state = 'lights';
            c.t = 1.3;
          }
          if (c.state === 'lights' && c.t <= 0) {
            c.state = 'back';
            api.sfx('engineRoar', 0.25);
          }
          if (c.state === 'back') {
            c.y += 150 * dt;
            if (c.y >= OUT_Y) {
              c.state = 'out';
              c.t = 0.8;
            }
          }
          if (c.state === 'out' && c.t <= 0) c.state = 'in';
          if (c.state === 'in') {
            c.y -= 170 * dt;
            if (c.y <= PARK_Y) {
              c.y = PARK_Y;
              c.state = 'parked';
              c.t = api.rnd(8, 14);
            }
          }
          // collision: the car body crosses the sidewalk where the kid is
          const top = c.y - 80;
          const bottom = c.y + 80;
          if ((c.state === 'back' || c.state === 'in') && bottom > SW0 + 20 && top < SW1 - 20 && Math.abs(kx - c.x) < 62) {
            lives--;
            hitAt.add(i);
            stun = 1;
            kx = c.x - 150;
            api.bad(c.x, SW0 - 40, 'تَوَقَّفْ عِنْدَ الضَّوْءِ الْأَبْيَضِ');
            api.sfx('horn', 0.6);
            if (lives <= 0) endT = 0.8;
          }
        });
        // passing a driveway
        DRIVES.forEach((x, i) => {
          if (kx > x + 70 && !crossed.has(i)) {
            crossed.add(i);
            if (!hitAt.has(i)) {
              passed++;
              api.good(x, SW0 - 30);
            }
          }
        });
        if (kx >= GW - 100) {
          kx = GW - 100;
          if (endT < 0) endT = 0.8;
        }
      },
      draw(g, t) {
        g.fillStyle = '#BFE6FF';
        g.fillRect(0, BAR, GW, 120);
        lawn(g, 0, BAR + 120, GW, SW0 - BAR - 120);
        DRIVES.forEach((x, i) => {
          house(g, x - 95, BAR + 150, 190, 90, ['#F2D7A6', '#E9C3A0', '#DDE6C8', '#F5E1C8', '#E8D2B0'][i]);
          g.fillStyle = '#9AA0A8';
          g.fillRect(x - 60, BAR + 150, 120, SW1 - BAR - 150);
        });
        palm(g, 120, BAR + 300, 60);
        paving(g, 0, SW0, GW, SW1 - SW0);
        DRIVES.forEach((x) => {
          g.fillStyle = '#B5B9BF';
          g.fillRect(x - 60, SW0, 120, SW1 - SW0);
        });
        asphalt(g, 0, SW1, GW, GH - SW1);
        g.fillStyle = '#F5C518';
        for (let x = 0; x < GW; x += 90) g.fillRect(x, GH - 70, 50, 6);
        fillRR(g, GW - 150, SW0 - 120, 140, 110, 14, '#22B573');
        text(g, 'الْمَدْرَسَةُ', GW - 80, SW0 - 65, 24, '#FFFFFF');
        for (const c of cars) {
          g.save();
          g.translate(c.x, c.y);
          g.rotate(Math.PI / 2);
          const lights = c.state === 'lights' || c.state === 'back' ? (Math.sin(t * 14) > -0.6 ? 'reverse' : 'none') : 'none';
          carTop(g, 0, 0, 160, c.color, -1, lights);
          g.restore();
        }
        const walkK = !holding && stun <= 0 ? Math.sin(t * 12) : 0;
        kid(g, kx, (SW0 + SW1) / 2 + 30, 34, '#F5C518', { bag: '#2F6FB5', walk: walkK });
        fillRR(g, 20, GH - 60, 520, 46, 23, holding ? '#E5484D' : 'rgba(30,42,59,0.8)');
        text(g, holding ? 'مُتَوَقِّفٌ… اتْرُكْ لِتَمْشِيَ' : 'اضْغَطْ مُطَوَّلًا لِلتَّوَقُّفِ', 280, GH - 36, 26, '#FFFFFF');
        void INK;
      },
      down() {
        holding = true;
      },
      up() {
        holding = false;
      },
      key(k) {
        if (k === ' ') holding = !holding;
      },
    };
  },
};
