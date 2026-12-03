// The smartboard games runtime: one offscreen canvas (1280 x 744) that the classroom smartboard shows as its
// texture while the app is in "games" mode. Screens: the games grid → a game's intro card → the game → the
// result card (stars + the safety rule). The board mesh forwards pointer events (its UV → canvas pixels) and
// the classroom frame loop calls tick(dt). Alrashed reacts to good / bad moves with his face and a gesture.
import { playSfx } from '../audio/sfx';
import { useApp } from '../core/store';
import { useStage } from '../core/stage';
import type { Expression, RobotClip, SfxName } from '../core/types';
import { BAR, GH, GW, type GameApi, type GameDef, type GameInstance } from './types';
import { INK, PAPER, button, check, circle, cross, fillRR, heart, hit, shade, star, text, wrap, type Box, type G } from './draw';
import { GAMES } from './list';

type Screen = 'menu' | 'intro' | 'play' | 'result';
interface Popup {
  x: number;
  y: number;
  label: string;
  color: string;
  t: number;
  kind: 'good' | 'bad';
}

const TITLE = 'أَلْعَابُ السَّلَامَةِ خَارِجَ الْمَدْرَسَةِ';
const COLS = 4;
const ROWS = 3;

function tileBox(i: number): Box {
  const x0 = 40;
  const y0 = 112;
  const gap = 20;
  const w = (GW - x0 * 2 - gap * (COLS - 1)) / COLS;
  const h = (GH - y0 - 28 - gap * (ROWS - 1)) / ROWS;
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  // right to left (Arabic reading order)
  return { x: GW - x0 - w - col * (w + gap), y: y0 + row * (h + gap), w, h };
}

const BTN = {
  start: { x: GW / 2 + 30, y: 560, w: 300, h: 90 } as Box,
  back: { x: GW / 2 - 330, y: 560, w: 300, h: 90 } as Box,
  again: { x: GW / 2 + 30, y: 610, w: 300, h: 86 } as Box,
  list: { x: GW / 2 - 330, y: 610, w: 300, h: 86 } as Box,
  exit: { x: 14, y: 10, w: 50, h: 50 } as Box,
};

class Runtime {
  canvas: HTMLCanvasElement | null = null;
  private g: G | null = null;
  screen: Screen = 'menu';
  def: GameDef | null = null;
  private inst: GameInstance | null = null;
  private t = 0;
  private screenT = 0;
  private popups: Popup[] = [];
  private toastMsg: { msg: string; color: string; t: number } | null = null;
  private result = { score: 0, max: 1, stars: 0 };
  private pressed: string | null = null;
  private hover = -1;
  private faceUntil = 0;
  /** Bumped on every drawn frame so the board texture knows to upload. */
  version = 0;

  ensure(): HTMLCanvasElement {
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = GW;
      this.canvas.height = GH;
      this.g = this.canvas.getContext('2d');
    }
    return this.canvas;
  }

  /** Back to the grid of games (also when entering games mode). */
  openMenu() {
    this.inst = null;
    this.def = null;
    this.go('menu');
  }

  /** Open a game's intro card by id (dev tools / tests). */
  open(id: string) {
    const d = GAMES.find((x) => x.id === id);
    if (!d) return;
    this.def = d;
    this.go('intro');
  }

  private go(s: Screen) {
    this.screen = s;
    this.screenT = 0;
    this.pressed = null;
    this.popups = [];
    this.toastMsg = null;
  }

  private start() {
    if (!this.def) return;
    const api: GameApi = {
      sfx: (n: SfxName, v?: number) => sfx(n, v),
      good: (x = GW / 2, y = GH / 2, label = '') => {
        this.popups.push({ x, y, label, color: '#22B573', t: 0, kind: 'good' });
        sfx('chime', 0.5);
        this.react('happy');
      },
      bad: (x = GW / 2, y = GH / 2, label = '') => {
        this.popups.push({ x, y, label, color: '#E5484D', t: 0, kind: 'bad' });
        sfx('thud', 0.6);
        this.react('worried', 'headShake');
      },
      toast: (msg, color = INK) => {
        this.toastMsg = { msg, color, t: 0 };
      },
      end: (score, max) => this.finish(score, max),
      rnd: (a, b) => a + Math.random() * (b - a),
      pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    };
    this.inst = this.def.create(api);
    this.go('play');
    sfx('whoosh', 0.5);
  }

  private finish(score: number, max: number) {
    if (this.screen !== 'play') return;
    const k = max > 0 ? score / max : 0;
    const stars = k >= 0.9 ? 3 : k >= 0.6 ? 2 : k >= 0.3 ? 1 : 0;
    this.result = { score, max, stars };
    this.go('result');
    if (stars >= 2) {
      sfx('cheer', 0.5);
      sfx('confetti', 0.5);
      this.react('celebration', 'celebrate', 2.4);
    } else {
      sfx('pop', 0.6);
      this.react('gentle', 'nod', 1.4);
    }
  }

  private react(face: Expression, clip?: RobotClip, dur = 1.2) {
    try {
      useApp.getState().set({ expression: face });
      this.faceUntil = this.t + Math.max(1.2, dur);
      if (clip) useStage.getState().patchActor('alrashed', { clip, clipStart: performance.now(), clipDuration: dur, clipSpeed: 1 });
    } catch {
      /* the stage may not be up in previews */
    }
  }

  tick(dt: number) {
    const g = this.g;
    if (!g) return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.screenT += dt;
    if (this.faceUntil && this.t > this.faceUntil) {
      this.faceUntil = 0;
      useApp.getState().set({ expression: 'smile' });
    }
    if (this.screen === 'play' && this.inst) this.inst.update(dt);
    for (const p of this.popups) p.t += dt;
    this.popups = this.popups.filter((p) => p.t < 1);
    if (this.toastMsg) {
      this.toastMsg.t += dt;
      if (this.toastMsg.t > 1.9) this.toastMsg = null;
    }
    this.draw(g);
    this.version++;
  }

  private draw(g: G) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, GW, GH);
    if (this.screen === 'menu') this.drawMenu(g);
    else if (this.screen === 'intro') this.drawIntro(g);
    else if (this.screen === 'play' && this.inst && this.def) {
      g.save();
      this.inst.draw(g, this.t);
      g.restore();
      // soft vignette so every scene reads like a lit screen
      const v = g.createRadialGradient(GW / 2, GH / 2, GH * 0.45, GW / 2, GH / 2, GW * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.22)');
      g.fillStyle = v;
      g.fillRect(0, 0, GW, GH);
      this.drawBar(g);
      this.drawPopups(g);
    } else if (this.screen === 'result') this.drawResult(g);
    g.restore();
  }

  private background(g: G, color: string) {
    const gr = g.createLinearGradient(0, 0, 0, GH);
    gr.addColorStop(0, shade(color, 0.82));
    gr.addColorStop(1, shade(color, 0.6));
    g.fillStyle = gr;
    g.fillRect(0, 0, GW, GH);
    // soft dots
    g.globalAlpha = 0.18;
    for (let i = 0; i < 26; i++) circle(g, (i * 197) % GW, ((i * 131) % GH) + Math.sin(this.t * 0.6 + i) * 6, 10 + (i % 4) * 6, '#FFFFFF');
    g.globalAlpha = 1;
  }

  private drawMenu(g: G) {
    this.background(g, '#FF6B3D');
    text(g, TITLE, GW / 2, 58, 46, INK, 700);
    GAMES.slice(0, COLS * ROWS).forEach((d, i) => {
      const b = tileBox(i);
      const pop = Math.min(1, Math.max(0, (this.screenT - i * 0.04) / 0.25));
      const k = 1 - Math.pow(1 - pop, 3);
      g.save();
      g.globalAlpha = k;
      g.translate(0, (1 - k) * 30);
      const pressed = this.pressed === `tile${i}`;
      const dy = pressed ? 4 : 0;
      fillRR(g, b.x, b.y + 8, b.w, b.h, 26, shade(d.color, -0.3));
      fillRR(g, b.x, b.y + dy, b.w, b.h, 26, '#FFFFFF');
      fillRR(g, b.x + 10, b.y + 10 + dy, b.w - 20, b.h * 0.6, 20, shade(d.color, 0.55));
      g.save();
      g.beginPath();
      g.rect(b.x + 10, b.y + 10 + dy, b.w - 20, b.h * 0.6);
      g.clip();
      d.icon(g, b.x + b.w / 2, b.y + 10 + dy + b.h * 0.3, b.h * 0.25);
      g.restore();
      text(g, d.title, b.x + b.w / 2, b.y + b.h * 0.82 + dy, 27, INK, 700);
      // number badge
      circle(g, b.x + b.w - 26, b.y + 28 + dy, 19, d.color);
      text(g, String(i + 1), b.x + b.w - 26, b.y + 30 + dy, 22, '#fff');
      g.restore();
    });
  }

  private drawIntro(g: G) {
    const d = this.def!;
    this.background(g, d.color);
    const k = 1 - Math.pow(1 - Math.min(1, this.screenT / 0.3), 3);
    g.save();
    g.translate(GW / 2, GH / 2);
    g.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    g.translate(-GW / 2, -GH / 2);
    g.globalAlpha = k;
    fillRR(g, 110, 58, GW - 220, GH - 100, 40, shade(d.color, -0.3));
    fillRR(g, 110, 50, GW - 220, GH - 100, 40, PAPER);
    fillRR(g, GW / 2 - 150, 80, 300, 200, 30, shade(d.color, 0.55));
    g.save();
    g.beginPath();
    g.rect(GW / 2 - 150, 80, 300, 200);
    g.clip();
    d.icon(g, GW / 2, 180, 80);
    g.restore();
    text(g, d.title, GW / 2, 330, 52, INK, 700);
    wrap(g, d.how, GW / 2, 400, 880, 31, '#3E4C63', 500);
    button(g, BTN.start, 'اِبْدَأْ', '#22B573', this.pressed === 'start', 38);
    button(g, BTN.back, 'رُجُوعٌ', '#8A94A6', this.pressed === 'back', 34);
    g.restore();
  }

  private drawResult(g: G) {
    const d = this.def!;
    this.background(g, d.color);
    const { stars, score, max } = this.result;
    fillRR(g, 110, 38, GW - 220, GH - 70, 40, shade(d.color, -0.3));
    fillRR(g, 110, 30, GW - 220, GH - 70, 40, PAPER);
    const title = stars === 3 ? 'مُمْتَازٌ! أَنْتَ بَطَلُ السَّلَامَةِ' : stars === 2 ? 'أَحْسَنْتَ!' : stars === 1 ? 'جَيِّدٌ، تَقْدِرُ أَفْضَلَ' : 'حَاوِلْ مَرَّةً أُخْرَى';
    text(g, title, GW / 2, 100, 50, INK, 700);
    for (let i = 0; i < 3; i++) {
      const appear = Math.min(1, Math.max(0, (this.screenT - 0.2 - i * 0.25) / 0.25));
      const on = i < stars;
      const r = 62 * (on ? 0.6 + 0.4 * appear : 1);
      const x = GW / 2 + (1 - i) * 160;
      star(g, x, 215 + (i === 1 ? -18 : 0), 66, '#E2D9C3');
      if (on && appear > 0) star(g, x, 215 + (i === 1 ? -18 : 0), r, '#FFC93C');
    }
    text(g, `${score} مِنْ ${max}`, GW / 2, 318, 40, '#3E4C63', 700);
    fillRR(g, 200, 360, GW - 400, 210, 26, shade(d.color, 0.7));
    text(g, 'تَذَكَّرْ', GW / 2, 398, 30, shade(d.color, -0.35), 700);
    wrap(g, d.lesson, GW / 2, 448, GW - 480, 31, INK, 500);
    button(g, BTN.again, 'مَرَّةً أُخْرَى', '#22B573', this.pressed === 'again', 34);
    button(g, BTN.list, 'الْأَلْعَابُ', '#FF6B3D', this.pressed === 'list', 34);
  }

  private drawBar(g: G) {
    const d = this.def!;
    const h = this.inst?.hud?.() ?? {};
    g.fillStyle = 'rgba(30, 42, 59, 0.86)';
    g.fillRect(0, 0, GW, BAR);
    text(g, d.title, GW - 30, BAR / 2 + 2, 32, '#FFFFFF', 700, 'right');
    // exit (top left)
    fillRR(g, BTN.exit.x, BTN.exit.y, BTN.exit.w, BTN.exit.h, 14, this.pressed === 'exit' ? '#B83A3E' : '#E5484D');
    cross(g, BTN.exit.x + 25, BTN.exit.y + 25, 26, '#FFFFFF');
    let x = 100;
    if (h.lives !== undefined) {
      const n = h.maxLives ?? 3;
      for (let i = 0; i < n; i++) heart(g, x + i * 40, BAR / 2 + 2, 30, i < h.lives ? '#FF4D6A' : '#4B5568');
      x += n * 40 + 30;
    }
    if (h.score !== undefined) {
      star(g, x + 10, BAR / 2, 18, '#FFC93C');
      text(g, String(h.score), x + 50, BAR / 2 + 2, 32, '#FFFFFF', 700);
      x += 110;
    }
    if (h.time !== undefined) {
      circle(g, x + 12, BAR / 2, 17, '#FFFFFF');
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x + 12, BAR / 2);
      g.lineTo(x + 12, BAR / 2 - 11);
      g.moveTo(x + 12, BAR / 2);
      g.lineTo(x + 20, BAR / 2 + 3);
      g.stroke();
      text(g, String(Math.max(0, Math.ceil(h.time))), x + 55, BAR / 2 + 2, 32, h.time < 5 ? '#FF8A8A' : '#FFFFFF', 700);
      x += 110;
    }
    if (h.progress !== undefined) {
      fillRR(g, x, BAR / 2 - 10, 260, 20, 10, '#4B5568');
      fillRR(g, x, BAR / 2 - 10, Math.max(20, 260 * Math.min(1, h.progress)), 20, 10, '#2BD46B');
    }
  }

  private drawPopups(g: G) {
    for (const p of this.popups) {
      const a = 1 - p.t;
      const y = p.y - p.t * 60;
      g.globalAlpha = Math.max(0, a);
      circle(g, p.x, y, 34, '#FFFFFF');
      if (p.kind === 'good') check(g, p.x, y, 40, p.color);
      else cross(g, p.x, y, 40, p.color);
      if (p.label) {
        g.font = `700 28px "IBM Plex Sans Arabic"`;
        const w = g.measureText(p.label).width + 30;
        fillRR(g, p.x - w / 2, y + 40, w, 44, 22, p.color);
        text(g, p.label, p.x, y + 63, 28, '#FFFFFF', 700);
      }
      g.globalAlpha = 1;
    }
    if (this.toastMsg) {
      const { msg, color, t } = this.toastMsg;
      const a = Math.min(1, t / 0.15) * (t > 1.6 ? Math.max(0, 1 - (t - 1.6) / 0.3) : 1);
      g.globalAlpha = a;
      g.font = `700 36px "IBM Plex Sans Arabic"`;
      const w = Math.min(GW - 80, g.measureText(msg).width + 80);
      fillRR(g, GW / 2 - w / 2, BAR + 22, w, 70, 35, color);
      text(g, msg, GW / 2, BAR + 59, 36, '#FFFFFF', 700);
      g.globalAlpha = 1;
    }
  }

  /** Pointer in canvas pixels. */
  pointer(type: 'down' | 'move' | 'up', x: number, y: number) {
    if (type === 'move') {
      if (this.screen === 'menu') this.hover = GAMES.findIndex((_, i) => hit(tileBox(i), x, y));
      if (this.screen === 'play') this.inst?.move?.(x, y);
      return;
    }
    const target = this.targetAt(x, y);
    if (type === 'down') {
      this.pressed = target;
      if (this.screen === 'play' && !target) this.inst?.down?.(x, y);
      return;
    }
    // up
    const was = this.pressed;
    this.pressed = null;
    if (this.screen === 'play' && !was) this.inst?.up?.(x, y);
    if (!target || target !== was) return;
    sfx('pop', 0.7);
    if (target.startsWith('tile')) {
      this.def = GAMES[Number(target.slice(4))];
      this.go('intro');
    } else if (target === 'start' || target === 'again') this.start();
    else if (target === 'back' || target === 'list' || target === 'exit') this.openMenu();
  }

  key(k: string) {
    if (this.screen === 'play') this.inst?.key?.(k);
    else if (k === 'Enter' || k === ' ') {
      if (this.screen === 'intro' || this.screen === 'result') this.start();
    } else if (k === 'Escape') this.openMenu();
  }

  private targetAt(x: number, y: number): string | null {
    if (this.screen === 'menu') {
      const i = GAMES.slice(0, COLS * ROWS).findIndex((_, j) => hit(tileBox(j), x, y));
      return i >= 0 ? `tile${i}` : null;
    }
    if (this.screen === 'intro') return hit(BTN.start, x, y) ? 'start' : hit(BTN.back, x, y) ? 'back' : null;
    if (this.screen === 'result') return hit(BTN.again, x, y) ? 'again' : hit(BTN.list, x, y) ? 'list' : null;
    if (this.screen === 'play') return hit(BTN.exit, x, y) ? 'exit' : null;
    return null;
  }
}

function sfx(n: SfxName, v?: number) {
  try {
    playSfx(n, v !== undefined ? { volume: v } : undefined);
  } catch {
    /* audio locked */
  }
}

export const games = new Runtime();
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __games: Runtime }).__games = games;
