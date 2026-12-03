// 6. A stranger at the gate: someone you do not know says something; pick the safe answer.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, button, carSide, circle, fillRR, hit, kid, shade, text, wrap, type Box, lawn } from '../draw';

interface Round {
  say: string;
  good: string;
  bad: [string, string];
  car?: boolean;
}
const ROUNDS: Round[] = [
  {
    say: 'تَعَالَ مَعِي، أُمُّكَ أَرْسَلَتْنِي لِآخُذَكَ',
    good: 'لَا أَذْهَبُ، وَأُخْبِرُ الْمُعَلِّمَ',
    bad: ['أَذْهَبُ مَعَهُ بِسُرْعَةٍ', 'أَنْتَظِرُ مَعَهُ خَارِجَ الْبَوَّابَةِ'],
  },
  {
    say: 'ارْكَبْ، سَأُوصِلُكَ إِلَى الْبَيْتِ',
    good: 'أَبْتَعِدُ عَنِ السَّيَّارَةِ وَأُخْبِرُ الْحَارِسَ',
    bad: ['أَقْتَرِبُ لِأَرَى مَنْ هُوَ', 'أَرْكَبُ لِأَنَّهُ لَطِيفٌ'],
    car: true,
  },
  { say: 'خُذْ هَذِهِ الْحَلْوَى مَجَّانًا', good: 'أَقُولُ: لَا، شُكْرًا، وَأَبْتَعِدُ', bad: ['آخُذُهَا وَآكُلُهَا', 'أَذْهَبُ مَعَهُ لِيُعْطِيَنِي الْمَزِيدَ'] },
  { say: 'مَا اسْمُكَ؟ وَأَيْنَ بَيْتُكَ؟', good: 'لَا أُعْطِي مَعْلُومَاتِي لِغَرِيبٍ', bad: ['أُخْبِرُهُ بِعُنْوَانِي', 'أُعْطِيهِ رَقْمَ أُمِّي'] },
  { say: 'سَاعِدْنِي أَبْحَثُ عَنْ قِطَّتِي الضَّائِعَةِ', good: 'أَقُولُ: اسْأَلْ شَخْصًا كَبِيرًا', bad: ['أَذْهَبُ مَعَهُ لِلْبَحْثِ', 'أَدْخُلُ سَيَّارَتَهُ'], car: true },
  { say: 'لَا تُخْبِرْ أَحَدًا عَنْ حَدِيثِنَا، هَذَا سِرٌّ', good: 'أُخْبِرُ أَهْلِي وَمُعَلِّمِي فَوْرًا', bad: ['أَحْفَظُ السِّرَّ', 'أَتَحَدَّثُ مَعَهُ كُلَّ يَوْمٍ'] },
];

export const strangerGame: GameDef = {
  id: 'stranger',
  title: 'الْغَرِيبُ عِنْدَ الْبَوَّابَةِ',
  how: 'شَخْصٌ لَا تَعْرِفُهُ يُكَلِّمُكَ. اقْرَأْ مَا يَقُولُ ثُمَّ اخْتَرِ التَّصَرُّفَ الْآمِنَ.',
  lesson: 'لَا أَذْهَبُ مَعَ غَرِيبٍ، وَلَا آخُذُ مِنْهُ شَيْئًا، وَلَا أُعْطِيهِ مَعْلُومَاتِي، وَأُخْبِرُ الْمُعَلِّمَ أَوْ أَهْلِي فَوْرًا.',
  color: '#F0476B',
  icon(g, x, y, s) {
    stranger(g, x + s * 0.7, y + s * 1.1, s * 0.55);
    kid(g, x - s * 0.8, y + s * 1.1, s * 0.48, '#3DBE6E', { bag: '#E5484D' });
    fillRR(g, x - s * 0.3, y - s * 1.2, s * 1.3, s * 0.6, s * 0.3, '#FFFFFF');
    text(g, '؟', x + s * 0.35, y - s * 0.9, s * 0.5, INK);
  },
  create(api) {
    const order = [...ROUNDS].sort(() => Math.random() - 0.5);
    let i = 0;
    let score = 0;
    let opts: { label: string; ok: boolean }[] = [];
    let chosen = -1;
    let wait = 0;
    let pressed = -1;
    let endT = -1;
    const boxes: Box[] = [0, 1, 2].map((j) => ({ x: GW - 560, y: 300 + j * 130, w: 520, h: 104 }));
    const deal = () => {
      const r = order[i];
      opts = [
        { label: r.good, ok: true },
        { label: r.bad[0], ok: false },
        { label: r.bad[1], ok: false },
      ].sort(() => Math.random() - 0.5);
      chosen = -1;
    };
    deal();

    return {
      hud: () => ({ score, progress: i / order.length }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, order.length);
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) {
            i++;
            if (i >= order.length) endT = 0.2;
            else deal();
          }
        }
      },
      draw(g, t) {
        // the school gate
        g.fillStyle = '#BFE6FF';
        g.fillRect(0, BAR, GW, GH - BAR);
        g.fillStyle = '#E9D8B8';
        g.fillRect(0, 230, 700, 330);
        lawn(g, 0, 560, GW, GH - 560);
        g.fillStyle = '#5A606B';
        for (let x = 60; x < 660; x += 34) g.fillRect(x, 240, 10, 320);
        g.fillRect(40, 250, 640, 10);
        g.fillRect(40, 520, 640, 10);
        fillRR(g, 470, 270, 190, 46, 10, '#22B573');
        text(g, 'بَوَّابَةُ الْمَدْرَسَةِ', 565, 294, 22, '#FFFFFF');
        if (i >= order.length) return;
        const r = order[i];
        if (r.car) carSide(g, 520, 640, 300, '#3A3E46', -1);
        stranger(g, r.car ? 340 : 470, 640, 72);
        kid(g, 150, 650, 62, '#3DBE6E', { bag: '#E5484D' });
        // speech bubble
        const bx = 80;
        const by = BAR + 20;
        fillRR(g, bx, by, 620, 120, 30, '#FFFFFF');
        g.beginPath();
        g.moveTo(bx + 420, by + 118);
        g.lineTo(bx + 450, by + 160);
        g.lineTo(bx + 470, by + 118);
        g.fillStyle = '#FFFFFF';
        g.fill();
        wrap(g, `«${r.say}»`, bx + 310, by + (r.say.length > 30 ? 40 : 60), 560, 32, INK, 700, 1.3);
        text(g, 'مَاذَا تَفْعَلُ؟', GW - 300, 250, 38, INK, 700);
        opts.forEach((o, j) => {
          const b = boxes[j];
          let c = '#2D8CFF';
          if (chosen >= 0) c = o.ok ? '#22B573' : j === chosen ? '#E5484D' : '#8A94A6';
          const p = pressed === j;
          fillRR(g, b.x, b.y + 8, b.w, b.h, 24, shade(c, -0.3));
          fillRR(g, b.x, b.y + (p ? 5 : 0), b.w, b.h, 24, c);
          wrap(g, o.label, b.x + b.w / 2, b.y + b.h / 2 + 5 + (p ? 5 : 0) - (o.label.length > 26 ? 16 : 0), b.w - 40, 30, '#FFFFFF', 700, 1.15);
        });
        if (chosen >= 0 && opts[chosen].ok) {
          const k = Math.min(1, (0.25 + Math.sin(t * 6) * 0.05) * 4);
          circle(g, 150, 440, 40 * k, '#22B573');
        }
      },
      down(x, y) {
        pressed = boxes.findIndex((b) => hit(b, x, y));
      },
      up(x, y) {
        const j = boxes.findIndex((b) => hit(b, x, y));
        if (j >= 0 && j === pressed && chosen < 0 && wait <= 0 && i < order.length) {
          chosen = j;
          if (opts[j].ok) {
            score++;
            api.good(boxes[j].x + 60, boxes[j].y + 50, 'تَصَرُّفٌ آمِنٌ');
          } else api.bad(boxes[j].x + 60, boxes[j].y + 50, 'هَذَا خَطَرٌ');
          wait = 1.8;
        }
        pressed = -1;
      },
      key(k) {
        const n = Number(k);
        if (n >= 1 && n <= 3 && chosen < 0 && wait <= 0) {
          pressed = n - 1;
          this.up!(boxes[n - 1].x + 10, boxes[n - 1].y + 10);
        }
      },
    };
  },
};

/** A grown-up in sunglasses and a cap (the stranger), feet at (x, y). */
function stranger(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  fillRR(g, x - s * 0.36, y - s * 1.3, s * 0.3, s * 1.3, s * 0.1, '#3A3E46');
  fillRR(g, x + s * 0.06, y - s * 1.3, s * 0.3, s * 1.3, s * 0.1, '#3A3E46');
  fillRR(g, x - s * 0.55, y - s * 2.6, s * 1.1, s * 1.4, s * 0.3, '#6B7280');
  fillRR(g, x - s * 0.8, y - s * 2.5, s * 0.26, s * 1.1, s * 0.12, '#6B7280');
  fillRR(g, x + s * 0.54, y - s * 2.5, s * 0.26, s * 1.1, s * 0.12, '#6B7280');
  circle(g, x, y - s * 3.0, s * 0.5, '#D9A77A');
  g.beginPath();
  g.arc(x, y - s * 3.15, s * 0.52, Math.PI, 0);
  g.fillStyle = '#1F2937';
  g.fill();
  fillRR(g, x - s * 0.1, y - s * 3.2, s * 0.8, s * 0.13, s * 0.06, '#1F2937');
  fillRR(g, x - s * 0.4, y - s * 3.08, s * 0.8, s * 0.2, s * 0.08, '#111');
}
