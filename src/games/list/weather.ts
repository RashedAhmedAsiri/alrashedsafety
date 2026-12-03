// 7. Dress for the weather: dust storm, heavy rain, strong sun, cold wind. Pick the two things you need.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, circle, cloud, fillRR, hit, kid, shade, sun, text, type Box, type G } from '../draw';

type Item = 'mask' | 'goggles' | 'umbrella' | 'raincoat' | 'cap' | 'water' | 'jacket' | 'scarf' | 'ball' | 'icecream';
const NAMES: Record<Item, string> = {
  mask: 'كِمَامَةٌ',
  goggles: 'نَظَّارَةٌ وَاقِيَةٌ',
  umbrella: 'مِظَلَّةٌ',
  raincoat: 'مِعْطَفُ مَطَرٍ',
  cap: 'قُبَّعَةٌ',
  water: 'مَاءٌ',
  jacket: 'جَاكِيتٌ',
  scarf: 'وِشَاحٌ',
  ball: 'كُرَةٌ',
  icecream: 'آيْسْ كْرِيمٌ',
};
interface Round {
  kind: 'dust' | 'rain' | 'sun' | 'cold';
  title: string;
  need: [Item, Item];
}
const ROUNDS: Round[] = [
  { kind: 'dust', title: 'عَاصِفَةٌ غُبَارِيَّةٌ', need: ['mask', 'goggles'] },
  { kind: 'rain', title: 'مَطَرٌ غَزِيرٌ', need: ['umbrella', 'raincoat'] },
  { kind: 'sun', title: 'شَمْسٌ حَارَّةٌ', need: ['cap', 'water'] },
  { kind: 'cold', title: 'رِيَاحٌ بَارِدَةٌ', need: ['jacket', 'scarf'] },
];
const ALL: Item[] = ['mask', 'goggles', 'umbrella', 'raincoat', 'cap', 'water', 'jacket', 'scarf', 'ball', 'icecream'];

export const weatherGame: GameDef = {
  id: 'weather',
  title: 'الْبَسْ حَسَبَ الطَّقْسِ',
  how: 'انْظُرْ إِلَى الطَّقْسِ، ثُمَّ اخْتَرِ الشَّيْئَيْنِ اللَّذَيْنِ يَحْمِيَانِكَ فِي الطَّرِيقِ إِلَى الْمَدْرَسَةِ.',
  lesson: 'فِي الْغُبَارِ أَلْبَسُ الْكِمَامَةَ، وَفِي الْمَطَرِ أَحْمِلُ الْمِظَلَّةَ وَأَبْتَعِدُ عَنِ السُّيُولِ، وَفِي الْحَرِّ أَلْبَسُ قُبَّعَةً وَأَشْرَبُ الْمَاءَ.',
  color: '#8B5CF6',
  icon(g, x, y, s) {
    cloud(g, x - s * 0.3, y - s * 0.3, s * 1.3, '#D7DDE8');
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = '#2D8CFF';
      g.lineWidth = s * 0.08;
      g.beginPath();
      g.moveTo(x - s * 1.0 + i * s * 0.4, y + s * 0.4);
      g.lineTo(x - s * 1.1 + i * s * 0.4, y + s * 0.75);
      g.stroke();
    }
    sun(g, x + s * 1.0, y - s * 0.7, s * 0.4);
    drawItem(g, 'umbrella', x + s * 0.9, y + s * 0.6, s * 0.55);
  },
  create(api) {
    const order = [...ROUNDS].sort(() => Math.random() - 0.5);
    let r = 0;
    let items: Item[] = [];
    let picked: Item[] = [];
    let wrong: Item[] = [];
    let score = 0;
    let lives = 3;
    let wait = 0;
    let endT = -1;
    let pressed = -1;
    const box = (j: number): Box => ({ x: GW - 120 - (j % 3) * 230 - 210, y: 250 + Math.floor(j / 3) * 230, w: 210, h: 200 });
    const deal = () => {
      const need = order[r].need;
      const others = ALL.filter((i) => !need.includes(i))
        .sort(() => Math.random() - 0.5)
        .slice(0, 4);
      items = [...need, ...others].sort(() => Math.random() - 0.5);
      picked = [];
      wrong = [];
    };
    deal();
    const max = order.length * 2;

    return {
      hud: () => ({ score, lives, maxLives: 3, progress: r / order.length }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, max);
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) {
            r++;
            if (r >= order.length) endT = 0.2;
            else deal();
          }
        }
      },
      draw(g, t) {
        if (r >= order.length) return;
        const rd = order[r];
        // weather panel (left)
        const W0 = 40;
        const W1 = 500;
        const sky = rd.kind === 'dust' ? '#E3B77B' : rd.kind === 'rain' ? '#7D8BA1' : rd.kind === 'sun' ? '#8FD3FF' : '#B9D6EA';
        g.fillStyle = shade(sky, 0.5);
        g.fillRect(0, BAR, GW, GH - BAR);
        fillRR(g, W0, BAR + 30, W1 - W0, GH - BAR - 60, 30, sky);
        g.save();
        g.beginPath();
        g.rect(W0, BAR + 30, W1 - W0, GH - BAR - 60);
        g.clip();
        if (rd.kind === 'sun') sun(g, W1 - 110, BAR + 130, 55);
        if (rd.kind === 'rain' || rd.kind === 'cold') cloud(g, 200, BAR + 120, 120, rd.kind === 'rain' ? '#5E6B80' : '#E8F0F7');
        g.fillStyle = '#C9B48E';
        g.fillRect(W0, GH - 160, W1 - W0, 130);
        // the kid wears what was picked
        const kx = (W0 + W1) / 2;
        const ky = GH - 110;
        kid(g, kx, ky, 80, '#2F6FB5', { bag: '#E5484D', cap: picked.includes('cap') ? '#E5484D' : undefined });
        for (const p of picked) wearItem(g, p, kx, ky, 80);
        if (rd.kind === 'rain') {
          g.strokeStyle = 'rgba(220,235,255,0.8)';
          g.lineWidth = 3;
          for (let i = 0; i < 60; i++) {
            const x = W0 + ((i * 53 + t * 120) % (W1 - W0));
            const y = BAR + 30 + ((i * 97 + t * 700) % (GH - BAR - 60));
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x - 6, y + 18);
            g.stroke();
          }
        }
        if (rd.kind === 'dust') {
          g.fillStyle = 'rgba(200,150,80,0.35)';
          for (let i = 0; i < 40; i++) circle(g, W0 + ((i * 71 + t * 260) % (W1 - W0)), BAR + 60 + ((i * 113) % (GH - BAR - 120)), 10 + (i % 5) * 6, 'rgba(210,160,90,0.3)');
        }
        if (rd.kind === 'cold') {
          g.strokeStyle = 'rgba(255,255,255,0.8)';
          g.lineWidth = 4;
          for (let i = 0; i < 6; i++) {
            const y = BAR + 220 + i * 60;
            const x = W0 + ((t * 300 + i * 90) % (W1 - W0));
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + 40, y - 20, x + 90, y);
            g.stroke();
          }
        }
        g.restore();
        fillRR(g, W0 + 30, BAR + 50, W1 - W0 - 60, 64, 32, 'rgba(30,42,59,0.8)');
        text(g, rd.title, (W0 + W1) / 2, BAR + 83, 34, '#FFFFFF');
        text(g, 'اخْتَرْ شَيْئَيْنِ يَحْمِيَانِكَ', GW - 400, BAR + 70, 36, INK);
        items.forEach((it, j) => {
          const b = box(j);
          const p = pressed === j;
          const isPicked = picked.includes(it);
          const isWrong = wrong.includes(it);
          const c = isPicked ? '#22B573' : isWrong ? '#E5484D' : '#FFFFFF';
          fillRR(g, b.x, b.y + 8, b.w, b.h, 26, shade(isPicked || isWrong ? c : '#C9BFA8', -0.2));
          fillRR(g, b.x, b.y + (p ? 5 : 0), b.w, b.h, 26, c);
          drawItem(g, it, b.x + b.w / 2, b.y + 80 + (p ? 5 : 0), 56);
          text(g, NAMES[it], b.x + b.w / 2, b.y + 165 + (p ? 5 : 0), 26, isPicked || isWrong ? '#FFFFFF' : INK);
        });
      },
      down(x, y) {
        pressed = items.findIndex((_, j) => hit(box(j), x, y));
      },
      up(x, y) {
        const j = items.findIndex((_, k) => hit(box(k), x, y));
        if (j >= 0 && j === pressed && wait <= 0 && r < order.length) {
          const it = items[j];
          if (!picked.includes(it) && !wrong.includes(it)) {
            const b = box(j);
            if (order[r].need.includes(it)) {
              picked.push(it);
              score++;
              api.good(b.x + b.w / 2, b.y + 40);
              if (picked.length === 2) {
                wait = 1.4;
                api.toast('أَنْتَ جَاهِزٌ لِلطَّرِيقِ!', '#22B573');
              }
            } else {
              wrong.push(it);
              lives--;
              api.bad(b.x + b.w / 2, b.y + 40, 'لَا يَحْمِيكَ');
              if (lives <= 0) endT = 0.8;
            }
          }
        }
        pressed = -1;
      },
    };
  },
};

/** Item pictures, centred at (x, y), size about s. */
export function drawItem(g: G, it: Item, x: number, y: number, s: number) {
  switch (it) {
    case 'mask':
      fillRR(g, x - s * 0.7, y - s * 0.4, s * 1.4, s * 0.8, s * 0.3, '#DDEFFF');
      g.strokeStyle = '#9CB8D0';
      g.lineWidth = s * 0.06;
      for (const k of [-0.15, 0.05, 0.25]) {
        g.beginPath();
        g.moveTo(x - s * 0.55, y + k * s);
        g.lineTo(x + s * 0.55, y + k * s);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x - s * 0.7, y - s * 0.2);
      g.lineTo(x - s, y - s * 0.4);
      g.moveTo(x + s * 0.7, y - s * 0.2);
      g.lineTo(x + s, y - s * 0.4);
      g.stroke();
      break;
    case 'goggles':
      fillRR(g, x - s * 0.9, y - s * 0.12, s * 1.8, s * 0.24, s * 0.1, '#3A3E46');
      fillRR(g, x - s * 0.8, y - s * 0.35, s * 0.7, s * 0.7, s * 0.25, '#4FB3E8');
      fillRR(g, x + s * 0.1, y - s * 0.35, s * 0.7, s * 0.7, s * 0.25, '#4FB3E8');
      break;
    case 'umbrella':
      g.beginPath();
      g.arc(x, y, s * 0.9, Math.PI, 0);
      g.fillStyle = '#E5484D';
      g.fill();
      g.strokeStyle = '#3A3E46';
      g.lineWidth = s * 0.08;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + s * 0.8);
      g.arc(x - s * 0.15, y + s * 0.8, s * 0.15, 0, Math.PI);
      g.stroke();
      break;
    case 'raincoat':
      g.beginPath();
      g.moveTo(x - s * 0.4, y - s * 0.8);
      g.lineTo(x + s * 0.4, y - s * 0.8);
      g.lineTo(x + s * 0.8, y + s * 0.8);
      g.lineTo(x - s * 0.8, y + s * 0.8);
      g.closePath();
      g.fillStyle = '#FFC400';
      g.fill();
      circle(g, x, y - s * 0.8, s * 0.3, '#FFC400');
      break;
    case 'cap':
      g.beginPath();
      g.arc(x, y + s * 0.2, s * 0.6, Math.PI, 0);
      g.fillStyle = '#2D8CFF';
      g.fill();
      fillRR(g, x, y + s * 0.1, s * 0.95, s * 0.2, s * 0.1, '#1E63B8');
      break;
    case 'water':
      fillRR(g, x - s * 0.3, y - s * 0.6, s * 0.6, s * 1.4, s * 0.2, '#7CC8F2');
      fillRR(g, x - s * 0.16, y - s * 0.85, s * 0.32, s * 0.28, s * 0.06, '#2D8CFF');
      break;
    case 'jacket':
      fillRR(g, x - s * 0.6, y - s * 0.6, s * 1.2, s * 1.4, s * 0.25, '#2F6FB5');
      fillRR(g, x - s * 0.95, y - s * 0.55, s * 0.4, s * 1.1, s * 0.18, '#2F6FB5');
      fillRR(g, x + s * 0.55, y - s * 0.55, s * 0.4, s * 1.1, s * 0.18, '#2F6FB5');
      g.fillStyle = '#C9D1DA';
      g.fillRect(x - s * 0.03, y - s * 0.6, s * 0.06, s * 1.4);
      break;
    case 'scarf':
      fillRR(g, x - s * 0.8, y - s * 0.3, s * 1.6, s * 0.4, s * 0.2, '#E5484D');
      fillRR(g, x + s * 0.2, y - s * 0.1, s * 0.36, s * 1.0, s * 0.12, '#C93A3F');
      break;
    case 'ball':
      circle(g, x, y, s * 0.7, '#FFFFFF');
      circle(g, x, y, s * 0.25, '#1E2A3B');
      g.strokeStyle = '#1E2A3B';
      g.lineWidth = s * 0.06;
      g.beginPath();
      g.arc(x, y, s * 0.7, 0, Math.PI * 2);
      g.stroke();
      break;
    case 'icecream':
      g.beginPath();
      g.moveTo(x - s * 0.35, y);
      g.lineTo(x + s * 0.35, y);
      g.lineTo(x, y + s * 0.9);
      g.closePath();
      g.fillStyle = '#E3B77B';
      g.fill();
      circle(g, x, y - s * 0.2, s * 0.42, '#FF9FC3');
      break;
  }
}

/** What the kid wears (feet at x, y; kid scale s). */
function wearItem(g: G, it: Item, x: number, y: number, s: number) {
  const head = y - s * 2.25;
  if (it === 'mask') fillRR(g, x - s * 0.3, head - s * 0.02, s * 0.6, s * 0.3, s * 0.12, '#DDEFFF');
  if (it === 'goggles') {
    fillRR(g, x - s * 0.42, head - s * 0.18, s * 0.84, s * 0.12, s * 0.05, '#3A3E46');
    fillRR(g, x - s * 0.34, head - s * 0.24, s * 0.28, s * 0.22, s * 0.08, '#4FB3E8');
    fillRR(g, x + s * 0.06, head - s * 0.24, s * 0.28, s * 0.22, s * 0.08, '#4FB3E8');
  }
  if (it === 'umbrella') {
    g.beginPath();
    g.arc(x + s * 0.5, head - s * 0.7, s * 1.0, Math.PI, 0);
    g.fillStyle = '#E5484D';
    g.fill();
    g.fillStyle = '#3A3E46';
    g.fillRect(x + s * 0.47, head - s * 0.7, s * 0.06, s * 1.6);
  }
  if (it === 'raincoat') {
    g.globalAlpha = 0.85;
    fillRR(g, x - s * 0.55, y - s * 1.9, s * 1.1, s * 1.3, s * 0.3, '#FFC400');
    g.globalAlpha = 1;
  }
  if (it === 'water') fillRR(g, x - s * 0.85, y - s * 1.35, s * 0.22, s * 0.5, s * 0.08, '#7CC8F2');
  if (it === 'jacket') {
    fillRR(g, x - s * 0.5, y - s * 1.9, s * 1.0, s * 1.1, s * 0.3, '#2F6FB5');
    g.fillStyle = '#C9D1DA';
    g.fillRect(x - s * 0.03, y - s * 1.9, s * 0.06, s * 1.1);
  }
  if (it === 'scarf') fillRR(g, x - s * 0.45, y - s * 1.92, s * 0.9, s * 0.22, s * 0.1, '#E5484D');
}
