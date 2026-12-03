// 4. Inside the bus: the bus is moving. Tap a pupil who unbuckles, puts an arm out of the window or stands up,
// before the time on his badge runs out.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, circle, cloud, fillRR, palm, shade, text } from '../draw';

const SEATS = 7;
const SX0 = 150;
const SDX = 150;
const FLOOR = 600;
const DURATION = 40;
const SHIRTS = ['#E5484D', '#2F6FB5', '#3DBE6E', '#F5C518', '#9B6BF2', '#14B8A6', '#FF8A3D'];
const SKIN = ['#F2C9A0', '#E0AC7E', '#C68E5E', '#A86F45', '#8A5636'];
type Ev = 'belt' | 'hand' | 'stand';
const LABEL: Record<Ev, string> = { belt: 'الْحِزَامُ', hand: 'الْيَدُ دَاخِلًا', stand: 'اجْلِسْ' };

export const busGame: GameDef = {
  id: 'bus',
  title: 'دَاخِلَ الْحَافِلَةِ',
  how: 'الْحَافِلَةُ تَسِيرُ. اضْغَطْ عَلَى الطَّالِبِ الَّذِي فَكَّ حِزَامَهُ أَوْ أَخْرَجَ يَدَهُ مِنَ النَّافِذَةِ أَوْ وَقَفَ، قَبْلَ أَنْ يَنْتَهِيَ وَقْتُهُ.',
  lesson: 'فِي الْحَافِلَةِ أَجْلِسُ فِي مَقْعَدِي، وَأَرْبِطُ الْحِزَامَ، وَلَا أُخْرِجُ يَدِي أَوْ رَأْسِي مِنَ النَّافِذَةِ حَتَّى تَتَوَقَّفَ الْحَافِلَةُ.',
  color: '#F7B80F',
  icon(g, x, y, s) {
    fillRR(g, x - s * 1.7, y - s * 1.0, s * 3.4, s * 1.8, s * 0.3, '#F7B80F');
    fillRR(g, x - s * 1.4, y - s * 0.75, s * 1.2, s * 0.8, s * 0.12, '#9FD3F0');
    fillRR(g, x + s * 0.2, y - s * 0.75, s * 1.2, s * 0.8, s * 0.12, '#9FD3F0');
    circle(g, x - s * 0.8, y - s * 0.25, s * 0.3, '#E0AC7E');
    circle(g, x + s * 0.8, y - s * 0.25, s * 0.3, '#C68E5E');
    g.strokeStyle = '#1B1D22';
    g.lineWidth = s * 0.12;
    g.beginPath();
    g.moveTo(x - s * 1.05, y - s * 0.05);
    g.lineTo(x - s * 0.55, y + s * 0.45);
    g.stroke();
    circle(g, x - s * 1.1, y + s * 0.95, s * 0.35, '#1B1D22');
    circle(g, x + s * 1.1, y + s * 0.95, s * 0.35, '#1B1D22');
  },
  create(api) {
    type Seat = { ev: Ev | null; left: number; fix: number; skin: string; shirt: string };
    const seats: Seat[] = Array.from({ length: SEATS }, (_, i) => ({ ev: null, left: 0, fix: 0, skin: SKIN[i % SKIN.length], shirt: SHIRTS[i % SHIRTS.length] }));
    let time = DURATION;
    let next = 1.2;
    let score = 0;
    let total = 0;
    let lives = 3;
    let scroll = 0;
    let endT = -1;
    const limit = () => Math.max(2.4, 4 - (DURATION - time) * 0.03);

    return {
      hud: () => ({ score, lives, maxLives: 3, time }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, Math.max(1, total));
        if (endT > 0) return;
        time -= dt;
        scroll += dt * 260;
        if (time <= 0) {
          endT = 0.3;
          return;
        }
        next -= dt;
        if (next <= 0) {
          const free = seats.map((s, i) => (s.ev ? -1 : i)).filter((i) => i >= 0);
          if (free.length) {
            const s = seats[api.pick(free)];
            s.ev = api.pick(['belt', 'hand', 'stand'] as const);
            s.left = limit();
            total++;
            api.sfx('tap', 0.4);
          }
          next = api.rnd(0.9, 1.8);
        }
        seats.forEach((s, i) => {
          if (s.fix > 0) s.fix -= dt;
          if (!s.ev) return;
          s.left -= dt;
          if (s.left <= 0) {
            s.ev = null;
            lives--;
            api.bad(SX0 + i * SDX + 40, 260, 'انْتَبِهْ!');
            if (lives <= 0) endT = 0.8;
          }
        });
      },
      draw(g, t) {
        // outside: sky and passing palms through the windows
        g.fillStyle = '#BFE6FF';
        g.fillRect(0, BAR, GW, GH - BAR);
        for (let i = 0; i < 6; i++) {
          const x = ((i * 300 - scroll * 0.5) % 1800) + 1800;
          cloud(g, (x % 1800) - 200, 140 + (i % 2) * 40, 60);
        }
        for (let i = 0; i < 8; i++) {
          const x = ((((i * 260 - scroll) % 2080) + 2080) % 2080) - 200;
          palm(g, GW - x, 470, 90);
        }
        // bus body (cutaway): yellow walls around big windows, cream interior below
        g.fillStyle = '#F7B80F';
        g.fillRect(0, BAR, GW, 60);
        g.fillRect(0, 430, GW, GH - 430);
        for (let i = 0; i <= SEATS; i++) g.fillRect(SX0 - 85 + i * SDX, BAR, 22, 380);
        g.fillStyle = '#E6E0D0';
        g.fillRect(0, 450, GW, FLOOR - 450);
        g.fillStyle = '#4A4F57';
        g.fillRect(0, FLOOR, GW, GH - FLOOR);
        g.fillStyle = '#17191D';
        g.fillRect(0, 430, GW, 12);
        // driver area on the right
        fillRR(g, GW - 150, 330, 120, 210, 20, '#2A2E36');
        circle(g, GW - 60, 330, 46, '#14161A');
        circle(g, GW - 60, 330, 30, '#BFE6FF');
        text(g, 'السَّائِقُ', GW - 90, 570, 26, INK);
        seats.forEach((s, i) => {
          const x = SX0 + i * SDX;
          const shake = s.ev ? Math.sin(t * 20 + i) * 2 : 0;
          // seat
          fillRR(g, x - 70, 360, 30, 210, 12, '#255E9E');
          fillRR(g, x - 70, 500, 120, 34, 12, '#2C6FB8');
          const standing = s.ev === 'stand';
          const by = standing ? -90 : 0;
          // body + head
          fillRR(g, x - 38 + shake, 410 + by, 70, 100, 22, s.shirt);
          fillRR(g, x - 10 + shake, 505 + by, 70, 26, 12, '#2B3A55');
          if (standing) fillRR(g, x + 20, 430, 26, 160, 10, '#2B3A55');
          circle(g, x + shake, 375 + by, 36, s.skin);
          g.beginPath();
          g.arc(x + shake, 368 + by, 36, Math.PI * 1.05, Math.PI * 1.95);
          g.fillStyle = '#2E2A28';
          g.fill();
          circle(g, x + 14 + shake, 372 + by, 5, INK);
          // arm: out of the window, or resting
          if (s.ev === 'hand') {
            g.save();
            g.translate(x + 10, 420);
            g.rotate(-2.4);
            fillRR(g, -10, 0, 22, 110, 10, s.shirt);
            circle(g, 1, 115, 13, s.skin);
            g.restore();
          } else fillRR(g, x + 4 + shake, 440 + by, 22, 60, 10, shade(s.shirt, -0.15));
          // belt
          if (!s.ev || s.ev === 'hand') {
            g.strokeStyle = '#1B1D21';
            g.lineWidth = 9;
            g.beginPath();
            g.moveTo(x - 32, 418);
            g.lineTo(x + 28, 496);
            g.stroke();
          }
          if (s.fix > 0) {
            g.globalAlpha = Math.min(1, s.fix * 2);
            circle(g, x, 300, 26, '#22B573');
            g.globalAlpha = 1;
          }
          if (s.ev) {
            const k = Math.max(0, s.left / limit());
            fillRR(g, x - 62, 214 + by * 0.4, 130, 46, 23, '#E5484D');
            text(g, LABEL[s.ev], x + 3, 238 + by * 0.4, 22, '#FFFFFF');
            fillRR(g, x - 50, 266 + by * 0.4, 106, 8, 4, '#FFFFFF');
            fillRR(g, x - 50, 266 + by * 0.4, 106 * k, 8, 4, '#FFAA1F');
          }
        });
      },
      down(x, y) {
        seats.forEach((s, i) => {
          const sx = SX0 + i * SDX;
          if (s.ev && Math.abs(x - sx) < 70 && y > 200 && y < 620) {
            s.ev = null;
            s.fix = 0.6;
            score++;
            api.good(sx, 300);
            api.sfx('seatbelt', 0.5);
          }
        });
      },
    };
  },
};
