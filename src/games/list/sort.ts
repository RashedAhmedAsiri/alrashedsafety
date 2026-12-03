// 3. Safe or danger? A card drifts down; drop it in the right basket (tap a basket or the arrow keys).
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { INK, check, cross, fillRR, hit, shade, text, wrap, type Box } from '../draw';

const SAFE = [
  'أَعْبُرُ مِنْ مَمَرِّ الْمُشَاةِ',
  'أَنْتَظِرُ الرَّجُلَ الْأَخْضَرَ لِأَعْبُرَ',
  'أَنْظُرُ يَسَارًا وَيَمِينًا قَبْلَ الْعُبُورِ',
  'أَرْبِطُ حِزَامَ الْأَمَانِ فِي الْحَافِلَةِ',
  'أَنْتَظِرُ الْحَافِلَةَ خَلْفَ الْخَطِّ الْأَصْفَرِ',
  'أُمْسِكُ يَدَ الْكَبِيرِ عِنْدَ عُبُورِ الشَّارِعِ',
  'أَبْتَعِدُ عَنْ مِيَاهِ السُّيُولِ',
  'أَلْبَسُ الْكِمَامَةَ فِي الْغُبَارِ',
  'أَنْزِلُ بَعْدَ تَوَقُّفِ الْحَافِلَةِ تَمَامًا',
  'أُخْبِرُ مُعَلِّمِي إِذَا كَلَّمَنِي غَرِيبٌ',
  'أَنْزِلُ مِنَ السَّيَّارَةِ مِنْ جِهَةِ الرَّصِيفِ',
  'أَلْعَبُ الْكُرَةَ فِي الْحَدِيقَةِ بَعِيدًا عَنِ الشَّارِعِ',
];
const DANGER = [
  'أَجْرِي خَلْفَ الْكُرَةِ إِلَى الشَّارِعِ',
  'أَعْبُرُ مِنْ بَيْنِ السَّيَّارَاتِ الْمُتَوَقِّفَةِ',
  'أُخْرِجُ يَدِي مِنْ نَافِذَةِ الْحَافِلَةِ',
  'أَرْكَبُ سَيَّارَةَ شَخْصٍ غَرِيبٍ',
  'أَلْعَبُ قُرْبَ فَتْحَةِ الْمَجَارِي',
  'أَقِفُ خَلْفَ سَيَّارَةٍ تَرْجِعُ لِلْخَلْفِ',
  'أَعْبُرُ وَإِشَارَةُ الْمُشَاةِ حَمْرَاءُ',
  'أَمْشِي فِي مِيَاهِ السُّيُولِ',
  'أَقِفُ فِي الْمَمَرِّ وَالْحَافِلَةُ تَسِيرُ',
  'أَنْظُرُ فِي الْجَوَّالِ وَأَنَا أَعْبُرُ',
  'أَلْمِسُ عَمُودَ الْكَهْرَبَاءِ فِي الْمَطَرِ',
  'أَجْلِسُ عَلَى حَافَةِ الرَّصِيفِ قُرْبَ السَّيَّارَاتِ',
];
const ROUNDS = 12;

export const sortGame: GameDef = {
  id: 'sort',
  title: 'آمِنٌ أَمْ خَطَرٌ؟',
  how: 'اقْرَأِ الْبِطَاقَةَ ثُمَّ اضْغَطِ السَّلَّةَ الصَّحِيحَةَ: الْخَضْرَاءَ «آمِنٌ» أَوِ الْحَمْرَاءَ «خَطَرٌ» قَبْلَ أَنْ تَسْقُطَ.',
  lesson: 'قَبْلَ أَيِّ تَصَرُّفٍ فِي الطَّرِيقِ أَسْأَلُ نَفْسِي: هَلْ هَذَا آمِنٌ؟ وَإِذَا لَمْ أَتَأَكَّدْ أَسْأَلُ شَخْصًا كَبِيرًا.',
  color: '#FFAA1F',
  icon(g, x, y, s) {
    fillRR(g, x - s * 1.6, y - s * 0.2, s * 1.2, s * 1.0, s * 0.25, '#22B573');
    check(g, x - s, y + s * 0.3, s * 0.7, '#FFFFFF');
    fillRR(g, x + s * 0.4, y - s * 0.2, s * 1.2, s * 1.0, s * 0.25, '#E5484D');
    cross(g, x + s, y + s * 0.3, s * 0.6, '#FFFFFF');
    fillRR(g, x - s * 0.7, y - s * 1.1, s * 1.4, s * 0.8, s * 0.15, '#FFFFFF');
    text(g, '؟', x, y - s * 0.68, s * 0.7, INK);
  },
  create(api) {
    const shuffle = <T>(a: T[]) =>
      a
        .map((v) => [Math.random(), v] as const)
        .sort((p, q) => p[0] - q[0])
        .map((p) => p[1]);
    const deck = shuffle([
      ...shuffle(SAFE)
        .slice(0, ROUNDS / 2)
        .map((s) => ({ s, safe: true })),
      ...shuffle(DANGER)
        .slice(0, ROUNDS / 2)
        .map((s) => ({ s, safe: false })),
    ]);
    let i = 0;
    let y = BAR + 30;
    let score = 0;
    let fly: { dir: 1 | -1; t: number; ok: boolean } | null = null;
    let endT = -1;
    let pressed: 'safe' | 'danger' | null = null;
    const safeBin: Box = { x: GW - 420, y: GH - 200, w: 360, h: 170 };
    const dangerBin: Box = { x: 60, y: GH - 200, w: 360, h: 170 };
    const speed = () => 52 + i * 4;

    const answer = (safe: boolean) => {
      if (fly || endT > 0 || i >= deck.length) return;
      const ok = deck[i].safe === safe;
      if (ok) {
        score++;
        api.good(safe ? safeBin.x + safeBin.w / 2 : dangerBin.x + dangerBin.w / 2, GH - 250);
      } else api.bad(safe ? safeBin.x + safeBin.w / 2 : dangerBin.x + dangerBin.w / 2, GH - 250, deck[i].safe ? 'هَذَا آمِنٌ' : 'هَذَا خَطَرٌ');
      fly = { dir: safe ? 1 : -1, t: 0, ok };
    };

    return {
      hud: () => ({ score, progress: i / deck.length }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, deck.length);
        if (endT > 0) return;
        if (fly) {
          fly.t += dt / 0.45;
          if (fly.t >= 1) {
            fly = null;
            i++;
            y = BAR + 30;
            if (i >= deck.length) endT = 0.4;
          }
          return;
        }
        y += speed() * dt;
        if (y > GH - 440) {
          api.bad(GW / 2, GH - 300, deck[i].safe ? 'كَانَ آمِنًا' : 'كَانَ خَطَرًا');
          fly = { dir: deck[i].safe ? 1 : -1, t: 0, ok: false };
        }
      },
      draw(g) {
        g.fillStyle = '#FFF3DC';
        g.fillRect(0, BAR, GW, GH - BAR);
        // baskets
        for (const [b, safe] of [
          [safeBin, true],
          [dangerBin, false],
        ] as [Box, boolean][]) {
          const c = safe ? '#22B573' : '#E5484D';
          const p = pressed === (safe ? 'safe' : 'danger');
          fillRR(g, b.x, b.y + 10, b.w, b.h, 30, shade(c, -0.3));
          fillRR(g, b.x, b.y + (p ? 6 : 0), b.w, b.h, 30, c);
          if (safe) check(g, b.x + b.w / 2, b.y + 60 + (p ? 6 : 0), 64, '#FFFFFF');
          else cross(g, b.x + b.w / 2, b.y + 60 + (p ? 6 : 0), 56, '#FFFFFF');
          text(g, safe ? 'آمِنٌ' : 'خَطَرٌ', b.x + b.w / 2, b.y + 128 + (p ? 6 : 0), 40, '#FFFFFF');
        }
        if (i >= deck.length) return;
        // the card
        let cx = GW / 2;
        let cy = y;
        let rot = 0;
        let alpha = 1;
        if (fly) {
          const target = fly.dir === 1 ? safeBin.x + safeBin.w / 2 : dangerBin.x + dangerBin.w / 2;
          cx = GW / 2 + (target - GW / 2) * fly.t;
          cy = y + (GH - 160 - y) * fly.t;
          rot = fly.dir * fly.t * 0.4;
          alpha = 1 - fly.t * 0.6;
        }
        g.save();
        g.globalAlpha = alpha;
        g.translate(cx, cy + 110);
        g.rotate(rot);
        const w = 640;
        const h = 220;
        fillRR(g, -w / 2, -h / 2 + 8, w, h, 30, '#E2D3B6');
        fillRR(g, -w / 2, -h / 2, w, h, 30, '#FFFFFF');
        fillRR(g, -w / 2 + 16, -h / 2 + 16, 70, 70, 35, '#FFAA1F');
        text(g, String(i + 1), -w / 2 + 51, -h / 2 + 53, 34, '#FFFFFF');
        g.font = `700 40px "IBM Plex Sans Arabic"`;
        const two = g.measureText(deck[i].s).width > w - 120;
        wrap(g, deck[i].s, 0, two ? -26 : 0, w - 120, 40, INK, 700, 1.3);
        g.restore();
      },
      down(x, y2) {
        pressed = hit(safeBin, x, y2) ? 'safe' : hit(dangerBin, x, y2) ? 'danger' : null;
      },
      up(x, y2) {
        if (pressed === 'safe' && hit(safeBin, x, y2)) answer(true);
        if (pressed === 'danger' && hit(dangerBin, x, y2)) answer(false);
        pressed = null;
      },
      key(k) {
        if (k === 'ArrowRight') answer(true);
        if (k === 'ArrowLeft') answer(false);
      },
    };
  },
};
