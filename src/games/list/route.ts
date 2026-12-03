// 9. The safe way to school: walk from home to school on a map. Cross the roads only on a zebra crossing and
// only when its pedestrian light is green.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, ROAD, WALK, button, carTop, fillRR, hit, house, kidTop, manIcon, shade, text, tree, type Box, asphalt, paving, lawn } from '../draw';

const MAP = ['BSSHHHSSHHHHH', 'SSSSSSSSSSSSS', 'RRRRZRRRRRRRR', 'SSSSSSSSSSSSS', 'RRRRRRRRRRZRR', 'HHHTHHSSSSSSA'];
const C = 84;
const COLS = 13;
const ROWS = 6;
const X0 = (GW - COLS * C) / 2;
const Y0 = BAR + 14;

export const routeGame: GameDef = {
  id: 'route',
  title: 'الطَّرِيقُ إِلَى الْمَدْرَسَةِ',
  how: 'امْشِ مِنَ الْبَيْتِ إِلَى الْمَدْرَسَةِ بِالْأَسْهُمِ أَوْ بِالضَّغْطِ عَلَى الْمُرَبَّعِ الْمُجَاوِرِ. اعْبُرْ مِنْ مَمَرِّ الْمُشَاةِ وَالْإِشَارَةُ خَضْرَاءُ فَقَطْ.',
  lesson: 'أَخْتَارُ أَكْثَرَ الطُّرُقِ أَمَانًا وَلَيْسَ أَقْصَرَهَا: أَمْشِي عَلَى الرَّصِيفِ وَأَعْبُرُ مِنْ مَمَرِّ الْمُشَاةِ عِنْدَ الْإِشَارَةِ الْخَضْرَاءِ.',
  color: '#3DBE6E',
  icon(g, x, y, s) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) fillRR(g, x - s * 1.6 + i * s * 0.8, y - s * 1.1 + j * s * 0.8, s * 0.74, s * 0.74, 6, j === 1 ? (i === 2 ? '#F4F4F0' : ROAD) : WALK);
    kidTop(g, x - s * 0.4, y - s * 0.75, s * 0.25, '#E5484D', '#2F6FB5');
    manIcon(g, x + s * 0.85, y + s * 0.5, s * 0.5, '#2BD46B', true);
  },
  create(api) {
    let pr = 5;
    let pc = 12;
    let lives = 3;
    let steps = 0;
    let endT = -1;
    let flash = 0;
    let pressed: string | null = null;
    const cars = [0, 1].map((k) => ({ row: k === 0 ? 2 : 4, x: k * 500, v: k === 0 ? -170 : 190 }));
    const lightGreen = (c: number) => (performance.now() / 1000 + c * 1.3) % 7 < 3.4;
    const arrows: Record<string, Box> = {
      up: { x: GW / 2 - 50, y: GH - 112, w: 100, h: 50 },
      down: { x: GW / 2 - 50, y: GH - 58, w: 100, h: 50 },
      left: { x: GW / 2 - 170, y: GH - 85, w: 100, h: 60 },
      right: { x: GW / 2 + 70, y: GH - 85, w: 100, h: 60 },
    };
    const cell = (r: number, c: number) => MAP[r]?.[c] ?? 'H';

    const tryMove = (dr: number, dc: number) => {
      if (endT > 0) return;
      const r = pr + dr;
      const c = pc + dc;
      const k = cell(r, c);
      const cx = X0 + c * C + C / 2;
      const cy = Y0 + r * C + C / 2;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || k === 'H' || k === 'T') return;
      if (k === 'R') {
        lives--;
        api.bad(cx, cy, 'اعْبُرْ مِنْ مَمَرِّ الْمُشَاةِ');
        api.sfx('horn', 0.5);
        flash = 0.4;
      } else if (k === 'Z' && !lightGreen(c)) {
        lives--;
        api.bad(cx, cy, 'انْتَظِرِ الْإِشَارَةَ الْخَضْرَاءَ');
        flash = 0.4;
      } else {
        pr = r;
        pc = c;
        steps++;
        api.sfx('tap', 0.3);
        if (k === 'Z') api.good(cx, cy - 20);
        if (k === 'B') {
          api.good(cx, cy, 'وَصَلْتَ بِأَمَانٍ');
          endT = 1.0;
        }
      }
      if (lives <= 0) endT = 0.8;
    };

    return {
      hud: () => ({ lives, maxLives: 3, score: steps }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(lives, 3);
        if (flash > 0) flash -= dt;
        for (const car of cars) {
          car.x += car.v * dt;
          if (car.x < -150) car.x = COLS * C + 150;
          if (car.x > COLS * C + 150) car.x = -150;
        }
      },
      draw(g, t) {
        lawn(g, 0, BAR, GW, GH - BAR);
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++) {
            const k = MAP[r][c];
            const x = X0 + c * C;
            const y = Y0 + r * C;
            if (k === 'R' || k === 'Z') {
              asphalt(g, x, y, C, C);
              g.fillStyle = '#F5C518';
              g.fillRect(x + 10, y + C / 2 - 3, C - 40, 6);
              if (k === 'Z') {
                asphalt(g, x, y, C, C);
                g.fillStyle = '#F4F4F0';
                for (let i = 0; i < 5; i++) g.fillRect(x + 6 + i * 16, y + 4, 9, C - 8);
                const green = lightGreen(c);
                fillRR(g, x + C - 30, y - 34, 26, 30, 6, '#202329');
                manIcon(g, x + C - 17, y - 18, 12, green ? '#2BD46B' : '#FF3030', green);
              }
            } else if (k === 'S' || k === 'A' || k === 'B') {
              paving(g, x, y, C, C);
              g.strokeStyle = 'rgba(0,0,0,0.07)';
              g.strokeRect(x + 0.5, y + 0.5, C - 1, C - 1);
            } else if (k === 'T') tree(g, x + C / 2, y + C - 6, 50);
            else house(g, x + 6, y + C - 4, C - 12, C - 18, ['#F2D7A6', '#E9C3A0', '#DDE6C8'][(r + c) % 3]);
            if (k === 'A') {
              house(g, x + 8, y + C - 6, C - 16, C - 26, '#FFB38A');
              text(g, 'الْبَيْتُ', x + C / 2, y + 14, 20, INK);
            }
            if (k === 'B') {
              fillRR(g, x + 4, y + 4, C - 8, C - 8, 12, '#22B573');
              text(g, 'الْمَدْرَسَةُ', x + C / 2, y + C / 2, 18, '#FFFFFF');
            }
          }
        g.save();
        g.beginPath();
        g.rect(X0, Y0, COLS * C, ROWS * C);
        g.clip();
        for (const car of cars) carTop(g, X0 + car.x, Y0 + car.row * C + (car.v < 0 ? C * 0.3 : C * 0.7), 74, car.v < 0 ? '#E5484D' : '#2F6FB5', car.v < 0 ? -1 : 1);
        g.restore();
        const kx = X0 + pc * C + C / 2;
        const ky = Y0 + pr * C + C / 2 + Math.sin(t * 6) * 2;
        if (flash > 0) {
          g.globalAlpha = flash * 2;
          g.fillStyle = '#E5484D';
          g.fillRect(X0 + pc * C, Y0 + pr * C, C, C);
          g.globalAlpha = 1;
        }
        kidTop(g, kx, ky, 22, '#E5484D', '#2F6FB5');
        for (const [name, b] of Object.entries(arrows)) {
          const p = pressed === name;
          fillRR(g, b.x, b.y + 5, b.w, b.h, 14, shade('#2D8CFF', -0.3));
          fillRR(g, b.x, b.y + (p ? 4 : 0), b.w, b.h, 14, '#2D8CFF');
          const ax = b.x + b.w / 2;
          const ay = b.y + b.h / 2 + (p ? 4 : 0);
          const rot = name === 'up' ? -Math.PI / 2 : name === 'down' ? Math.PI / 2 : name === 'left' ? Math.PI : 0;
          g.save();
          g.translate(ax, ay);
          g.rotate(rot);
          g.beginPath();
          g.moveTo(14, 0);
          g.lineTo(-8, -13);
          g.lineTo(-8, 13);
          g.closePath();
          g.fillStyle = '#FFFFFF';
          g.fill();
          g.restore();
        }
        void button;
      },
      down(x, y) {
        pressed = Object.entries(arrows).find(([, b]) => hit(b, x, y))?.[0] ?? null;
        if (!pressed) {
          const c = Math.floor((x - X0) / C);
          const r = Math.floor((y - Y0) / C);
          if (Math.abs(r - pr) + Math.abs(c - pc) === 1) tryMove(r - pr, c - pc);
        }
      },
      up(x, y) {
        if (pressed && hit(arrows[pressed], x, y)) {
          const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[pressed as 'up' | 'down' | 'left' | 'right'];
          tryMove(d[0], d[1]);
        }
        pressed = null;
      },
      key(k) {
        if (k === 'ArrowUp') tryMove(-1, 0);
        if (k === 'ArrowDown') tryMove(1, 0);
        if (k === 'ArrowLeft') tryMove(0, -1);
        if (k === 'ArrowRight') tryMove(0, 1);
      },
    };
  },
};
