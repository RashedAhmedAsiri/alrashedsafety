// 5. Behind the yellow line: pupils wait at the bus stop and some drift toward the road. Tap them back behind
// the yellow line before the bus arrives.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, ROAD, WALK, busSide, fillRR, kidTop, text, asphalt, paving, lawn } from '../draw';

const LINE = 420;
const CURB = 470;
const BUSES = 4;
const KIDS = 6;
const SHIRTS = ['#E5484D', '#2F6FB5', '#3DBE6E', '#9B6BF2', '#14B8A6', '#FF8A3D'];
const BAGS = ['#F5C518', '#E5484D', '#2F6FB5', '#F5C518', '#3DBE6E', '#2F6FB5'];

export const busStopGame: GameDef = {
  id: 'busStop',
  title: 'خَلْفَ الْخَطِّ الْأَصْفَرِ',
  how: 'بَعْضُ الطُّلَّابِ يَقْتَرِبُونَ مِنَ الشَّارِعِ. اضْغَطْ عَلَيْهِمْ لِيَرْجِعُوا خَلْفَ الْخَطِّ الْأَصْفَرِ قَبْلَ وُصُولِ الْحَافِلَةِ.',
  lesson: 'أَنْتَظِرُ الْحَافِلَةَ عَلَى الرَّصِيفِ خَلْفَ الْخَطِّ الْأَصْفَرِ، وَلَا أَقْتَرِبُ مِنْهَا حَتَّى تَتَوَقَّفَ تَمَامًا وَيُفْتَحَ الْبَابُ.',
  color: '#14B8A6',
  icon(g, x, y, s) {
    paving(g, x - s * 2, y - s, s * 4, s * 1.2);
    g.fillStyle = '#FFC400';
    g.fillRect(x - s * 2, y + s * 0.05, s * 4, s * 0.12);
    asphalt(g, x - s * 2, y + s * 0.2, s * 4, s);
    kidTop(g, x - s * 0.8, y - s * 0.4, s * 0.3, '#E5484D', '#F5C518');
    kidTop(g, x + s * 0.4, y - s * 0.5, s * 0.3, '#2F6FB5', '#3DBE6E');
    busSide(g, x, y + s * 1.15, s * 2.6);
  },
  create(api) {
    type Kid = { x: number; y: number; tx: number; ty: number; drift: number; v: number };
    const kids: Kid[] = Array.from({ length: KIDS }, (_, i) => {
      const x = 200 + i * 170;
      return { x, y: 300, tx: x, ty: 300, drift: api.rnd(2, 6), v: 60 };
    });
    let busX = -500;
    let busState: 'wait' | 'come' | 'stop' | 'go' = 'wait';
    let busT = 4;
    let buses = 0;
    let score = 0;
    let max = 0;
    let endT = -1;

    const arrive = () => {
      let safe = 0;
      kids.forEach((k) => {
        if (k.y > LINE - 6) api.bad(k.x, k.y - 40, k.y > CURB ? 'فِي الشَّارِعِ!' : 'تَجَاوَزَ الْخَطَّ');
        else safe++;
      });
      score += safe;
      max += KIDS;
      if (safe === KIDS) api.good(GW / 2, 220, 'الْجَمِيعُ فِي أَمَانٍ');
    };

    return {
      hud: () => ({ score, progress: buses / BUSES }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, Math.max(1, max));
        if (endT > 0) return;
        for (const k of kids) {
          k.drift -= dt;
          if (k.drift <= 0) {
            // wander: mostly toward the road (that is the problem!)
            k.tx = Math.max(80, Math.min(GW - 80, k.x + api.rnd(-140, 140)));
            k.ty = Math.random() < 0.5 ? api.rnd(LINE + 20, CURB + 70) : api.rnd(180, 380);
            k.v = api.rnd(25, 45);
            k.drift = api.rnd(3, 6);
          }
          const dx = k.tx - k.x;
          const dy = k.ty - k.y;
          const d = Math.hypot(dx, dy);
          if (d > 2) {
            const st = Math.min(d, k.v * dt);
            k.x += (dx / d) * st;
            k.y += (dy / d) * st;
          }
        }
        if (busState === 'wait') {
          busT -= dt;
          if (busT <= 0) {
            busState = 'come';
            busX = -500;
            api.sfx('busEngine', 0.4);
            api.toast('الْحَافِلَةُ قَادِمَةٌ!', '#F0476B');
          }
        } else if (busState === 'come') {
          busX += 300 * dt;
          if (busX >= GW / 2) {
            busX = GW / 2;
            busState = 'stop';
            busT = 1.4;
            api.sfx('doorHiss', 0.5);
            arrive();
            buses++;
          }
        } else if (busState === 'stop') {
          busT -= dt;
          if (busT <= 0) busState = 'go';
        } else {
          busX += 380 * dt;
          if (busX > GW + 500) {
            busState = 'wait';
            busT = api.rnd(6, 8);
            if (buses >= BUSES) endT = 0.3;
          }
        }
      },
      draw(g, t) {
        lawn(g, 0, BAR, GW, 90);
        paving(g, 0, BAR + 90, GW, CURB - BAR - 90);
        g.strokeStyle = 'rgba(0,0,0,0.06)';
        g.lineWidth = 2;
        for (let x = 0; x < GW; x += 60) {
          g.beginPath();
          g.moveTo(x, BAR + 90);
          g.lineTo(x, CURB);
          g.stroke();
        }
        g.fillStyle = '#FFC400';
        g.fillRect(0, LINE, GW, 14);
        g.fillStyle = '#B9AE96';
        g.fillRect(0, CURB - 8, GW, 8);
        asphalt(g, 0, CURB, GW, GH - CURB);
        // bus stop shelter and sign
        fillRR(g, 60, BAR + 100, 300, 70, 14, '#2F6FB5');
        text(g, 'مَوْقِفُ الْحَافِلَةِ', 210, BAR + 136, 28, '#FFFFFF');
        // warning stripe when the bus comes
        if (busState === 'come' && Math.sin(t * 10) > 0) {
          g.globalAlpha = 0.25;
          g.fillStyle = '#F0476B';
          g.fillRect(0, LINE + 14, GW, CURB - LINE - 14);
          g.globalAlpha = 1;
        }
        for (const k of kids) {
          const i = kids.indexOf(k);
          kidTop(g, k.x, k.y, 24, SHIRTS[i], BAGS[i]);
          if (k.y > LINE - 6) {
            circle2(g, k.x + 26, k.y - 34);
          }
        }
        if (busState !== 'wait') busSide(g, busX, GH - 20, 520, { door: busState === 'stop', arm: busState === 'stop' });
        text(g, 'اضْغَطْ عَلَى مَنْ تَجَاوَزَ الْخَطَّ الْأَصْفَرَ', GW - 330, BAR + 40, 26, INK);
      },
      down(x, y) {
        let best: Kid | null = null;
        let bd = 70;
        for (const k of kids) {
          const d = Math.hypot(k.x - x, k.y - y);
          if (d < bd) {
            bd = d;
            best = k;
          }
        }
        if (best && best.y > LINE - 40) {
          best.ty = api.rnd(200, 330);
          best.tx = best.x;
          best.v = 260;
          best.drift = api.rnd(3, 5);
          api.sfx('whistle', 0.35);
        }
      },
    };
  },
};

function circle2(g: CanvasRenderingContext2D, x: number, y: number) {
  g.beginPath();
  g.arc(x, y, 16, 0, Math.PI * 2);
  g.fillStyle = '#E5484D';
  g.fill();
  text(g, '!', x, y + 2, 24, '#FFFFFF');
}
