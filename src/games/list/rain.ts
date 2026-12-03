// 12. Walking home in the rain: move between three lanes of the sidewalk and keep away from open drains,
// flood water and fallen electric wires.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, circle, fillRR, kid, text, type G } from '../draw';

const LANES = [430, 640, 850];
const KID_Y = 650;
const DURATION = 35;
type Kind = 'drain' | 'flood' | 'wire';
const NAMES: Record<Kind, string> = { drain: 'فَتْحَةُ تَصْرِيفٍ', flood: 'مِيَاهُ سَيْلٍ', wire: 'سِلْكُ كَهْرَبَاءٍ' };

export const rainGame: GameDef = {
  id: 'rain',
  title: 'فِي الْمَطَرِ',
  how: 'أَنْتَ تَمْشِي إِلَى الْبَيْتِ فِي الْمَطَرِ. اضْغَطْ يَمِينَ الشَّاشَةِ أَوْ يَسَارَهَا لِتَبْتَعِدَ عَنْ فَتَحَاتِ التَّصْرِيفِ وَالسُّيُولِ وَالْأَسْلَاكِ.',
  lesson:
    'فِي الْمَطَرِ لَا أَمْشِي فِي الْمَاءِ وَلَا أَقْتَرِبُ مِنَ السُّيُولِ أَوْ فَتَحَاتِ الْمَجَارِي أَوْ أَعْمِدَةِ الْكَهْرَبَاءِ، وَأَمْشِي بِبُطْءٍ حَتَّى لَا أَنْزَلِقَ.',
  color: '#4F7F9A',
  icon(g, x, y, s) {
    fillRR(g, x - s * 1.6, y - s * 1.2, s * 3.2, s * 2.4, s * 0.2, '#8FA6B8');
    drawObstacle(g, 'drain', x - s * 0.8, y - s * 0.4, s * 0.6, 0);
    drawObstacle(g, 'wire', x + s * 0.8, y - s * 0.5, s * 0.6, 0);
    kid(g, x, y + s * 1.05, s * 0.4, '#FFC400', { bag: '#2F6FB5' });
  },
  create(api) {
    type Ob = { lane: number; y: number; kind: Kind; hit: boolean };
    const obs: Ob[] = [];
    let lane = 1;
    let kx = LANES[1];
    let time = DURATION;
    let next = 1;
    let lives = 3;
    let avoided = 0;
    let total = 0;
    let scroll = 0;
    let endT = -1;
    const speed = () => 240 + (DURATION - time) * 5;

    const move = (d: number) => {
      lane = Math.max(0, Math.min(2, lane + d));
      api.sfx('tap', 0.3);
    };

    return {
      hud: () => ({ lives, maxLives: 3, score: avoided, progress: 1 - time / DURATION }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(avoided, Math.max(1, total));
        if (endT > 0) return;
        time -= dt;
        if (time <= 0) {
          endT = 0.4;
          return;
        }
        scroll += speed() * dt;
        kx += (LANES[lane] - kx) * Math.min(1, dt * 14);
        next -= dt;
        if (next <= 0) {
          const free = [0, 1, 2].sort(() => Math.random() - 0.5);
          const n = Math.random() < 0.35 ? 2 : 1;
          for (let i = 0; i < n; i++) obs.push({ lane: free[i], y: BAR - 60, kind: api.pick(['drain', 'flood', 'wire'] as const), hit: false });
          total += n;
          next = api.rnd(0.9, 1.5) * (260 / speed());
        }
        for (const o of obs) {
          o.y += speed() * dt;
          if (!o.hit && Math.abs(o.y - (KID_Y - 40)) < 50 && Math.abs(LANES[o.lane] - kx) < 80) {
            o.hit = true;
            lives--;
            api.bad(LANES[o.lane], KID_Y - 160, NAMES[o.kind]);
            if (o.kind === 'flood') api.sfx('drips', 0.6);
            if (lives <= 0) endT = 0.8;
          }
        }
        for (let i = obs.length - 1; i >= 0; i--)
          if (obs[i].y > GH + 80) {
            if (!obs[i].hit) avoided++;
            obs.splice(i, 1);
          }
      },
      draw(g, t) {
        g.fillStyle = '#5F7385';
        g.fillRect(0, BAR, GW, GH - BAR);
        // wide wet sidewalk with tiles scrolling
        fillRR(g, 300, BAR, 680, GH - BAR, 0, '#A9B4BE');
        g.strokeStyle = 'rgba(255,255,255,0.18)';
        g.lineWidth = 2;
        for (let y = (scroll % 80) + BAR - 80; y < GH; y += 80) {
          g.beginPath();
          g.moveTo(300, y);
          g.lineTo(980, y);
          g.stroke();
        }
        g.fillStyle = '#3A3F47';
        g.fillRect(0, BAR, 280, GH - BAR);
        g.fillStyle = '#4C7A3E';
        g.fillRect(1000, BAR, 280, GH - BAR);
        g.fillStyle = '#C9CED4';
        g.fillRect(280, BAR, 20, GH - BAR);
        g.fillRect(980, BAR, 20, GH - BAR);
        for (const o of obs) drawObstacle(g, o.kind, LANES[o.lane], o.y, 70, t);
        kid(g, kx, KID_Y + 40, 46, '#FFC400', { bag: '#2F6FB5', walk: Math.sin(t * 10) });
        // umbrella over the kid
        g.beginPath();
        g.arc(kx + 10, KID_Y - 85, 70, Math.PI, 0);
        g.fillStyle = '#E5484D';
        g.fill();
        g.fillStyle = '#3A3E46';
        g.fillRect(kx + 8, KID_Y - 85, 4, 80);
        // rain
        g.strokeStyle = 'rgba(225,238,255,0.6)';
        g.lineWidth = 2;
        for (let i = 0; i < 90; i++) {
          const x = (i * 149 + t * 80) % GW;
          const y = BAR + ((i * 89 + t * 900) % (GH - BAR));
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x - 5, y + 18);
          g.stroke();
        }
        // side tap hints
        g.globalAlpha = 0.5;
        text(g, '◀', 150, GH - 60, 70, '#FFFFFF');
        text(g, '▶', GW - 150, GH - 60, 70, '#FFFFFF');
        g.globalAlpha = 1;
        void INK;
      },
      down(x) {
        move(x < GW / 2 ? -1 : 1);
      },
      key(k) {
        if (k === 'ArrowLeft') move(-1);
        if (k === 'ArrowRight') move(1);
      },
    };
  },
};

function drawObstacle(g: G, kind: Kind, x: number, y: number, s: number, t: number) {
  if (kind === 'drain') {
    g.fillStyle = '#1B1D21';
    g.beginPath();
    g.ellipse(x, y, s * 0.9, s * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    circle(g, x + s * 1.1, y - s * 0.2, s * 0.4, '#6B7280');
    // warning cone missing: a little ring of water
    g.strokeStyle = 'rgba(160,200,230,0.6)';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(x, y, s * 0.95, s * 0.55, 0, 0, Math.PI * 2);
    g.stroke();
  } else if (kind === 'flood') {
    g.fillStyle = 'rgba(70,120,170,0.85)';
    g.beginPath();
    g.ellipse(x, y, s * 1.2, s * 0.6, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(x + (i - 1) * s * 0.5, y, s * 0.2 + ((t * 0.8 + i * 0.3) % 1) * s * 0.3, 0, Math.PI * 2);
      g.stroke();
    }
  } else {
    fillRR(g, x + s * 0.7, y - s * 1.6, s * 0.2, s * 1.9, 4, '#6B7280');
    g.strokeStyle = '#1B1D21';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x + s * 0.8, y - s * 1.5);
    g.quadraticCurveTo(x, y - s * 0.6, x - s * 0.6, y + s * 0.2);
    g.stroke();
    if (Math.sin(t * 25 + x) > 0.2) {
      g.strokeStyle = '#FFE14D';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x - s * 0.6, y + s * 0.2);
      g.lineTo(x - s * 0.8, y);
      g.lineTo(x - s * 0.5, y - s * 0.05);
      g.lineTo(x - s * 0.75, y - s * 0.3);
      g.stroke();
    }
  }
}
