// Preview of the smartboard games as a flat 2D canvas (no 3D), for quick checks and screenshots.
//   ?dev=Games                       the games grid
//   ?dev=Games&game=<id>             a game's intro card
//   &play=1&t=<seconds>              start it and run t seconds of game time (simulated; &keys=1 presses random keys)
//   &result=<score>/<max>            jump to its result screen
import { useEffect, useRef } from 'react';
import { fontsReady } from '../core/fonts';
import { games } from '../games/runtime';
import { GH, GW } from '../games/types';

const q = new URLSearchParams(location.search);

export default function GamesPreview() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    void fontsReady.then(() => {
      const c = games.ensure();
      c.style.width = '100%';
      c.style.height = 'auto';
      host.current?.appendChild(c);
      const id = q.get('game');
      if (id) games.open(id);
      if (id && q.get('play') === '1') {
        games.pointer('down', GW / 2 + 100, 600);
        games.pointer('up', GW / 2 + 100, 600);
        const T = Number(q.get('t') ?? 2);
        const keys = q.get('keys') === '1';
        const KS = ['ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowRight', ' '];
        let held = '';
        for (let s = 0; s < T * 60; s++) {
          games.tick(1 / 60);
          if (keys && s % 30 === 0) {
            if (held) games.key(held, false);
            held = KS[Math.floor(Math.random() * KS.length)];
            games.key(held, true);
          }
        }
        if (held) games.key(held, false);
      }
      const res = q.get('result');
      if (id && res) {
        games.pointer('down', GW / 2 + 100, 600);
        games.pointer('up', GW / 2 + 100, 600);
        const [a, b] = res.split('/').map(Number);
        (games as unknown as { finish(s: number, m: number): void }).finish(a, b);
      }
      const loop = () => {
        games.tick(1 / 60);
        raf = requestAnimationFrame(loop);
      };
      loop();
      setTimeout(() => ((window as unknown as { __ready: boolean }).__ready = true), 300);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={host} style={{ width: '100vw', background: '#222' }} />;
}
