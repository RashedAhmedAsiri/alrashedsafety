// 8. Spot the danger: a busy street near school hides six dangers. Find and tap them all.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, ROAD, WALK, carTop, circle, fillRR, house, kidTop, pedLight, text, zebraV, type G, asphalt, paving } from '../draw';

interface Spot {
  x: number;
  y: number;
  r: number;
  label: string;
}
const HAZARDS: Spot[] = [
  { x: 205, y: 660, r: 62, label: 'فَتْحَةُ مَجَارٍ مَكْشُوفَةٌ' },
  { x: 470, y: 470, r: 70, label: 'يَجْرِي خَلْفَ الْكُرَةِ' },
  { x: 1015, y: 300, r: 72, label: 'خَلْفَ سَيَّارَةٍ تَرْجِعُ' },
  { x: 790, y: 410, r: 58, label: 'بَيْنَ السَّيَّارَاتِ الْمُتَوَقِّفَةِ' },
  { x: 640, y: 540, r: 58, label: 'يَنْظُرُ فِي الْجَوَّالِ فِي الشَّارِعِ' },
  { x: 1160, y: 650, r: 66, label: 'سِلْكُ كَهْرَبَاءٍ فِي الْمَاءِ' },
];
const SAFE: Spot[] = [
  { x: 300, y: 500, r: 60, label: 'هَذَا آمِنٌ: يَعْبُرُ مِنْ مَمَرِّ الْمُشَاةِ مَعَ أَبِيهِ' },
  { x: 120, y: 350, r: 50, label: 'هَذَا آمِنٌ: يَنْتَظِرُ عَلَى الرَّصِيفِ' },
];
const DURATION = 60;

export const spotGame: GameDef = {
  id: 'spot',
  title: 'اكْتَشِفِ الْخَطَرَ',
  how: 'فِي هَذَا الشَّارِعِ سِتَّةُ أَخْطَارٍ. ابْحَثْ عَنْهَا وَاضْغَطْ عَلَيْهَا قَبْلَ انْتِهَاءِ الْوَقْتِ.',
  lesson: 'عَيْنَايَ مَفْتُوحَتَانِ فِي الطَّرِيقِ: أَبْتَعِدُ عَنِ الْحُفَرِ وَالْأَسْلَاكِ وَالسَّيَّارَاتِ الَّتِي تَتَحَرَّكُ، وَلَا أَلْعَبُ قُرْبَ الشَّارِعِ.',
  color: '#E5484D',
  icon(g, x, y, s) {
    asphalt(g, x - s * 2, y - s * 0.4, s * 4, s * 1.2);
    circle(g, x - s * 0.4, y + s * 0.2, s * 0.25, '#FFFFFF');
    kidTop(g, x + s * 0.4, y - s * 0.6, s * 0.3, '#F5C518', '#2F6FB5');
    g.strokeStyle = '#E5484D';
    g.lineWidth = s * 0.15;
    g.beginPath();
    g.arc(x - s * 0.9, y - s * 0.6, s * 0.65, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(x - s * 0.45, y - s * 0.15);
    g.lineTo(x - s * 0.1, y + s * 0.25);
    g.stroke();
  },
  create(api) {
    const found = new Set<number>();
    const wrongShown = new Set<number>();
    let time = DURATION;
    let endT = -1;
    const max = HAZARDS.length;

    return {
      hud: () => ({ score: found.size, time }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(found.size, max);
        if (endT > 0) return;
        time -= dt;
        if (time <= 0) endT = 0.6;
      },
      draw(g, t) {
        scene(g, t);
        HAZARDS.forEach((h, i) => {
          if (!found.has(i)) return;
          g.strokeStyle = '#E5484D';
          g.lineWidth = 8;
          g.beginPath();
          g.arc(h.x, h.y, h.r, 0, Math.PI * 2);
          g.stroke();
          g.font = `700 22px "IBM Plex Sans Arabic"`;
          const w = g.measureText(h.label).width + 26;
          const ly = h.y - h.r - 22 < BAR + 20 ? h.y + h.r + 22 : h.y - h.r - 22;
          fillRR(g, h.x - w / 2, ly - 18, w, 36, 18, '#E5484D');
          text(g, h.label, h.x, ly + 1, 22, '#FFFFFF');
        });
        fillRR(g, GW / 2 - 170, GH - 52, 340, 44, 22, 'rgba(30,42,59,0.8)');
        text(g, `وَجَدْتَ ${found.size} مِنْ ${max}`, GW / 2, GH - 29, 26, '#FFFFFF');
      },
      down(x, y) {
        if (endT > 0) return;
        const i = HAZARDS.findIndex((h, j) => !found.has(j) && Math.hypot(h.x - x, h.y - y) < h.r);
        if (i >= 0) {
          found.add(i);
          api.good(HAZARDS[i].x, HAZARDS[i].y);
          if (found.size === max) endT = 1.2;
          return;
        }
        const s = SAFE.findIndex((h) => Math.hypot(h.x - x, h.y - y) < h.r);
        if (s >= 0) {
          time = Math.max(0, time - 3);
          api.bad(SAFE[s].x, SAFE[s].y);
          if (!wrongShown.has(s)) api.toast(SAFE[s].label, '#22B573');
          wrongShown.add(s);
        }
      },
    };
  },
};

function scene(g: G, t: number) {
  // houses and the school at the top
  g.fillStyle = '#BFE6FF';
  g.fillRect(0, BAR, GW, 200);
  house(g, 30, 270, 220, 150, '#F2D7A6');
  house(g, 300, 270, 260, 170, '#E9C3A0');
  fillRR(g, 600, BAR + 40, 280, 160, 10, '#F5E6C8');
  text(g, 'الْمَدْرَسَةُ', 740, BAR + 80, 30, '#22B573');
  // driveway with the reversing car
  g.fillStyle = '#9AA0A8';
  g.fillRect(940, BAR + 20, 150, 250);
  house(g, 1110, 270, 160, 160, '#DDE6C8');
  // top sidewalk
  paving(g, 0, 270, GW, 110);
  g.fillStyle = '#9AA0A8';
  g.fillRect(940, 270, 150, 110);
  // road
  asphalt(g, 0, 380, GW, 220);
  g.fillStyle = '#F5C518';
  for (let x = 0; x < GW; x += 90) g.fillRect(x, 488, 50, 6);
  zebraV(g, 255, 345, 380, 600);
  // bottom sidewalk
  paving(g, 0, 600, GW, GH - 600);
  // parked cars along the top lane, a kid squeezing between them
  carTop(g, 690, 412, 150, '#2F6FB5', 1);
  carTop(g, 890, 412, 150, '#3DBE6E', 1);
  kidTop(g, 790, 410 + Math.sin(t * 3) * 3, 20, '#9B6BF2', '#F5C518');
  // a ball on the road and the kid running after it
  circle(g, 500, 520, 16, '#FFFFFF');
  circle(g, 500, 520, 6, '#E5484D');
  kidTop(g, 450, 430 + Math.sin(t * 8) * 4, 22, '#F5C518', '#2F6FB5');
  // the reversing car with white lights and a kid behind it
  const back = Math.sin(t * 1.5) * 6;
  g.save();
  g.translate(1015, 180 + back);
  g.rotate(Math.PI / 2);
  carTop(g, 0, 0, 160, '#E5484D', -1, Math.sin(t * 6) > -0.3 ? 'reverse' : 'none');
  g.restore();
  kidTop(g, 1015, 310, 20, '#14B8A6', '#E5484D');
  // phone kid on the road (not on the crossing)
  kidTop(g, 640, 540, 20, '#FF8A3D', '#2F6FB5');
  fillRR(g, 624, 516, 16, 22, 4, '#1E2A3B');
  // the father and son on the zebra crossing (safe), with the green man
  kidTop(g, 285, 500, 26, '#FFFFFF');
  kidTop(g, 318, 512, 18, '#E5484D', '#2F6FB5');
  pedLight(g, 380, 292, 34, 'green');
  // kid waiting on the sidewalk (safe)
  kidTop(g, 120, 340, 20, '#3DBE6E', '#F5C518');
  // the open manhole with its cover beside it
  g.fillStyle = '#1B1D21';
  g.beginPath();
  g.ellipse(205, 662, 46, 26, 0, 0, Math.PI * 2);
  g.fill();
  circle(g, 270, 640, 24, '#6B7280');
  // fallen wire over a puddle by a pole
  g.fillStyle = 'rgba(80,140,200,0.6)';
  g.beginPath();
  g.ellipse(1160, 668, 80, 30, 0, 0, Math.PI * 2);
  g.fill();
  fillRR(g, 1220, 560, 18, 140, 6, '#6B7280');
  g.strokeStyle = '#1B1D21';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(1229, 570);
  g.quadraticCurveTo(1180, 610, 1150, 668);
  g.stroke();
  if (Math.sin(t * 20) > 0.3) {
    g.strokeStyle = '#FFE14D';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(1140, 660);
    g.lineTo(1130, 645);
    g.lineTo(1145, 640);
    g.lineTo(1132, 625);
    g.stroke();
  }
  void INK;
}
