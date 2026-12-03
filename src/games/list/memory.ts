// 10. Road signs memory: flip two cards at a time and find the six pairs of road-safety signs.
import type { GameDef } from '../types';
import { GH, GW } from '../types';
import { INK, busSide, circle, fillRR, hit, kid, manIcon, octagon, shade, text, trafficLight, type Box, type G } from '../draw';

type Sign = 'stop' | 'zebra' | 'light' | 'bus' | 'belt' | 'school';
const NAMES: Record<Sign, string> = {
  stop: 'قِفْ',
  zebra: 'مَمَرُّ مُشَاةٍ',
  light: 'إِشَارَةُ الْمُرُورِ',
  bus: 'الْحَافِلَةُ الْمَدْرَسِيَّةُ',
  belt: 'حِزَامُ الْأَمَانِ',
  school: 'مِنْطَقَةُ مَدْرَسَةٍ',
};
const COLS = 4;
const ROWS = 3;

export const memoryGame: GameDef = {
  id: 'memory',
  title: 'ذَاكِرَةُ الْإِشَارَاتِ',
  how: 'اقْلِبْ بِطَاقَتَيْنِ فِي كُلِّ مَرَّةٍ وَابْحَثْ عَنِ الْإِشَارَتَيْنِ الْمُتَشَابِهَتَيْنِ. حَاوِلْ بِأَقَلِّ عَدَدٍ مِنَ الْمُحَاوَلَاتِ.',
  lesson: 'إِشَارَاتُ الطَّرِيقِ تَتَكَلَّمُ مَعِي: «قِفْ» يَعْنِي أَتَوَقَّفُ، وَالْمَمَرُّ مَكَانُ عُبُورِي، وَمِنْطَقَةُ الْمَدْرَسَةِ تُذَكِّرُ السَّائِقِينَ بِالْهُدُوءِ.',
  color: '#2F6FB5',
  icon(g, x, y, s) {
    fillRR(g, x - s * 1.5, y - s * 0.9, s * 1.3, s * 1.8, s * 0.2, '#2F6FB5');
    text(g, '؟', x - s * 0.85, y, s, '#FFFFFF');
    fillRR(g, x + s * 0.2, y - s * 0.9, s * 1.3, s * 1.8, s * 0.2, '#FFFFFF');
    drawSign(g, 'stop', x + s * 0.85, y, s * 0.55);
  },
  create(api) {
    const signs: Sign[] = ['stop', 'zebra', 'light', 'bus', 'belt', 'school'];
    const deck = [...signs, ...signs].sort(() => Math.random() - 0.5);
    const open: number[] = [];
    const matched = new Set<number>();
    const flip = deck.map(() => 0); // 0 back .. 1 face
    let moves = 0;
    let wait = 0;
    let endT = -1;
    const box = (i: number): Box => {
      const w = 230;
      const h = 180;
      const gap = 24;
      const x0 = (GW - (COLS * w + (COLS - 1) * gap)) / 2;
      const y0 = 100;
      return { x: x0 + (i % COLS) * (w + gap), y: y0 + Math.floor(i / COLS) * (h + gap), w, h };
    };

    return {
      hud: () => ({ score: matched.size / 2, progress: matched.size / deck.length }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) {
          const pairs = deck.length / 2;
          const extra = Math.max(0, moves - pairs);
          api.end(Math.max(1, pairs - Math.floor(extra / 3)), pairs);
        }
        deck.forEach((_, i) => {
          const want = open.includes(i) || matched.has(i) ? 1 : 0;
          flip[i] += (want - flip[i]) * Math.min(1, dt * 12);
        });
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) open.length = 0;
        }
      },
      draw(g) {
        g.fillStyle = '#E8F1FB';
        g.fillRect(0, 70, GW, GH - 70);
        deck.forEach((s, i) => {
          const b = box(i);
          const f = flip[i];
          const sx = Math.abs(Math.cos(f * Math.PI));
          const face = f > 0.5;
          g.save();
          g.translate(b.x + b.w / 2, b.y + b.h / 2);
          g.scale(Math.max(0.02, sx), 1);
          fillRR(g, -b.w / 2, -b.h / 2 + 7, b.w, b.h, 22, face ? (matched.has(i) ? '#1D9A61' : '#C9BFA8') : shade('#2F6FB5', -0.3));
          fillRR(g, -b.w / 2, -b.h / 2, b.w, b.h, 22, face ? (matched.has(i) ? '#DFF7EA' : '#FFFFFF') : '#2F6FB5');
          if (face) {
            drawSign(g, s, 0, -16, 52);
            text(g, NAMES[s], 0, b.h / 2 - 26, 22, INK);
          } else {
            circle(g, 0, 0, 44, '#4B88CC');
            text(g, '؟', 0, 4, 56, '#FFFFFF');
          }
          g.restore();
        });
        text(g, `الْمُحَاوَلَاتُ: ${moves}`, GW / 2, GH - 22, 26, INK);
      },
      down(x, y) {
        if (wait > 0 || endT > 0) return;
        const i = deck.findIndex((_, j) => hit(box(j), x, y));
        if (i < 0 || matched.has(i) || open.includes(i)) return;
        open.push(i);
        api.sfx('slide', 0.4);
        if (open.length === 2) {
          moves++;
          const [a, b] = open;
          if (deck[a] === deck[b]) {
            matched.add(a);
            matched.add(b);
            open.length = 0;
            const bb = box(b);
            api.good(bb.x + bb.w / 2, bb.y + 30);
            api.toast(NAMES[deck[a]], '#2F6FB5');
            if (matched.size === deck.length) endT = 1.2;
          } else wait = 0.9;
        }
      },
    };
  },
};

export function drawSign(g: G, s: Sign, x: number, y: number, r: number) {
  switch (s) {
    case 'stop':
      octagon(g, x, y, r, '#FFFFFF');
      octagon(g, x, y, r * 0.9, '#D0262E');
      text(g, 'قف', x, y + 2, r * 0.6, '#FFFFFF');
      break;
    case 'zebra':
      fillRR(g, x - r, y - r, r * 2, r * 2, r * 0.2, '#2D6FD0');
      g.beginPath();
      g.moveTo(x, y - r * 0.8);
      g.lineTo(x + r * 0.8, y + r * 0.65);
      g.lineTo(x - r * 0.8, y + r * 0.65);
      g.closePath();
      g.fillStyle = '#FFFFFF';
      g.fill();
      manIcon(g, x, y + r * 0.1, r * 0.45, INK, true);
      break;
    case 'light':
      trafficLight(g, x, y - r * 0.85, r * 1.05, 'green');
      break;
    case 'bus':
      busSide(g, x, y + r * 0.45, r * 2.1);
      break;
    case 'belt':
      circle(g, x, y, r, '#2D8CFF');
      circle(g, x, y - r * 0.45, r * 0.22, '#FFFFFF');
      fillRR(g, x - r * 0.3, y - r * 0.2, r * 0.6, r * 0.7, r * 0.15, '#FFFFFF');
      g.strokeStyle = '#D0262E';
      g.lineWidth = r * 0.14;
      g.beginPath();
      g.moveTo(x - r * 0.35, y - r * 0.25);
      g.lineTo(x + r * 0.3, y + r * 0.45);
      g.stroke();
      break;
    case 'school':
      g.beginPath();
      g.moveTo(x, y - r);
      g.lineTo(x + r, y + r * 0.8);
      g.lineTo(x - r, y + r * 0.8);
      g.closePath();
      g.fillStyle = '#D0262E';
      g.fill();
      g.beginPath();
      g.moveTo(x, y - r * 0.68);
      g.lineTo(x + r * 0.72, y + r * 0.62);
      g.lineTo(x - r * 0.72, y + r * 0.62);
      g.closePath();
      g.fillStyle = '#FFFFFF';
      g.fill();
      kid(g, x - r * 0.18, y + r * 0.55, r * 0.22, INK);
      kid(g, x + r * 0.2, y + r * 0.55, r * 0.17, INK);
      break;
  }
}
