// 2. Pedestrian light: walk ONLY on the steady green man. Red = cars pass; blinking green = too late, wait.
import type { GameDef } from '../types';
import { BAR, GH, GW } from '../types';
import { ROAD, WALK, button, carSide, fillRR, hit, house, kid, pedLight, text, trafficLight, type Box, asphalt, paving } from '../draw';

const GROUND = 560;
const DURATION = 45;

export const pedLightGame: GameDef = {
  id: 'pedLight',
  title: 'إِشَارَةُ الْمُشَاةِ',
  how: 'اضْغَطْ «امْشِ» فَقَطْ عِنْدَمَا يَظْهَرُ الرَّجُلُ الْأَخْضَرُ ثَابِتًا. إِذَا كَانَ أَحْمَرَ أَوْ يُومِضُ فَانْتَظِرْ.',
  lesson: 'أَعْبُرُ عِنْدَمَا تَكُونُ إِشَارَةُ الْمُشَاةِ خَضْرَاءَ، وَإِذَا بَدَأَتْ تُومِضُ وَأَنَا عَلَى الرَّصِيفِ أَنْتَظِرُ الْمَرَّةَ الْقَادِمَةَ.',
  color: '#22B573',
  icon(g, x, y, s) {
    pedLight(g, x - s * 0.6, y - s * 0.9, s * 0.8, 'green');
    kid(g, x + s * 0.7, y + s * 0.95, s * 0.6, '#E5484D', { bag: '#2F6FB5' });
  },
  create(api) {
    type Phase = 'red' | 'green' | 'blink';
    let phase: Phase = 'red';
    let left = api.rnd(2, 3.5);
    let time = DURATION;
    let score = 0;
    let greens = 0;
    let usedThisGreen = false;
    let lives = 3;
    let pressed = false;
    let cross = -1; // 0..1 walking across
    let carX = -300;
    let carColor = '#2F6FB5';
    let endT = -1;
    const walk: Box = { x: GW / 2 - 140, y: GH - 128, w: 280, h: 96 };

    const press = () => {
      if (endT > 0 || cross >= 0) return;
      if (phase === 'green' && !usedThisGreen) {
        usedThisGreen = true;
        score++;
        cross = 0;
        api.good(GW / 2, GROUND - 260, 'أَحْسَنْتَ');
        api.sfx('footsteps', 0.4);
      } else if (phase === 'green') {
        api.toast('عَبَرْتَ مَرَّةً، انْتَظِرِ الْإِشَارَةَ التَّالِيَةَ');
      } else {
        lives--;
        api.bad(GW / 2, GROUND - 260, phase === 'red' ? 'الْإِشَارَةُ حَمْرَاءُ' : 'تُومِضُ، انْتَظِرْ');
        if (phase === 'red') api.sfx('horn', 0.6);
        if (lives <= 0) endT = 0.8;
      }
    };

    return {
      hud: () => ({ score, lives, maxLives: 3, time }),
      update(dt) {
        if (endT > 0 && (endT -= dt) <= 0) api.end(score, Math.max(1, greens));
        if (endT > 0) return;
        time -= dt;
        if (time <= 0) {
          endT = 0.3;
          return;
        }
        left -= dt;
        if (left <= 0) {
          if (phase === 'red') {
            phase = 'green';
            left = api.rnd(2.2, 3.2);
            greens++;
            usedThisGreen = false;
            api.sfx('chime', 0.3);
          } else if (phase === 'green') {
            phase = 'blink';
            left = 1.6;
          } else {
            phase = 'red';
            left = api.rnd(2.2, 4.5);
            carX = -300;
            carColor = api.pick(['#2F6FB5', '#E5484D', '#3DBE6E', '#F5C518', '#9B6BF2']);
          }
        }
        if (phase === 'red') {
          carX += 520 * dt;
          if (carX > GW + 300) {
            carX = -300;
            carColor = api.pick(['#2F6FB5', '#E5484D', '#3DBE6E', '#F5C518', '#9B6BF2']);
          }
        }
        if (cross >= 0) {
          cross += dt / 1.6;
          if (cross >= 1) cross = -1;
        }
      },
      draw(g, t) {
        const sky = g.createLinearGradient(0, BAR, 0, GROUND);
        sky.addColorStop(0, '#BFE6FF');
        sky.addColorStop(1, '#E9F6FF');
        g.fillStyle = sky;
        g.fillRect(0, BAR, GW, GH - BAR);
        house(g, 60, GROUND - 60, 260, 210, '#F2D7A6');
        house(g, 900, GROUND - 60, 320, 250, '#E9C3A0');
        paving(g, 0, GROUND - 60, GW, 60);
        asphalt(g, 0, GROUND, GW, GH - GROUND);
        g.fillStyle = '#F4F4F0';
        for (let x = GW / 2 - 150; x < GW / 2 + 150; x += 40) g.fillRect(x, GROUND + 4, 24, GH - GROUND - 8);
        // car traffic light: green for cars while the men are red
        trafficLight(g, 1060, GROUND - 330, 110, phase === 'red' ? 'green' : 'red');
        const blinkOff = phase === 'blink' && Math.sin(t * 18) < 0;
        pedLight(g, 210, GROUND - 400, 150, phase === 'red' ? 'red' : 'green', blinkOff);
        if (phase === 'red') carSide(g, carX, GH - 40, 300, carColor, 1);
        // kid: waits at the curb, or walks across
        const kx = cross >= 0 ? GW / 2 + (cross - 0.5) * 360 : GW / 2 - 40;
        const ky = cross >= 0 ? GROUND + 60 + Math.sin(cross * Math.PI) * 40 : GROUND - 8;
        kid(g, kx, ky, 58, '#E5484D', { bag: '#2F6FB5', walk: cross >= 0 ? Math.sin(t * 14) : 0 });
        button(g, walk, 'امْشِ', '#22B573', pressed, 42);
        const label = phase === 'red' ? 'انْتَظِرْ' : phase === 'blink' ? 'لَا تَبْدَأِ الْعُبُورَ' : 'الْآنَ!';
        fillRR(g, 120, GROUND - 470, 180, 54, 27, phase === 'green' ? '#22B573' : '#E5484D');
        text(g, label, 210, GROUND - 442, 28, '#FFFFFF');
      },
      down(x, y) {
        if (hit(walk, x, y)) pressed = true;
      },
      up(x, y) {
        if (pressed && hit(walk, x, y)) press();
        pressed = false;
      },
      key(k) {
        if (k === ' ' || k === 'Enter') press();
      },
    };
  },
};
