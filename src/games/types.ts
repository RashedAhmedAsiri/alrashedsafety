// Smartboard games: shared types. The runtime owns a 1280 x 744 canvas (the classroom smartboard's aspect) that
// the board shows as its texture in "games" mode. Each game is a real-time pixel-art game: it draws on a small
// 320 x 186 canvas (src/games/pixel.ts) that the runtime scales up 4x with nearest-neighbour sampling, and it
// reads the arrows / space (or the on-screen pad) through an Input.
import type { SfxName } from '../core/types';
import type { G } from './draw';
import type { Input, P } from './pixel';

export const GW = 1280;
export const GH = 744;
/** Height of the top bar the runtime draws over every game (title, score, lives, exit). */
export const BAR = 70;

export interface GameHud {
  score?: number;
  lives?: number;
  maxLives?: number;
  level?: number;
  /** 0..1 progress bar (distance to school / home, time left...). */
  progress?: number;
}

export interface GameApi {
  sfx(name: SfxName, volume?: number): void;
  /** A right move: green pop at low-res (x, y), Alrashed smiles. */
  good(x?: number, y?: number, label?: string): void;
  /** A wrong / dangerous move: red pop at low-res (x, y), Alrashed looks worried. */
  bad(x?: number, y?: number, label?: string): void;
  /** A short message in a banner over the game for ~1.6 s. */
  toast(msg: string, color?: string): void;
  /** Finish: score out of max decides the stars (0..3); won = reached the goal. */
  end(score: number, max: number, won: boolean): void;
  rnd(a: number, b: number): number;
  pick<T>(arr: readonly T[]): T;
}

export interface GameInstance {
  update(dt: number, input: Input): void;
  /** Draw on the 320 x 186 low-res canvas (rows 0..17 sit under the top bar). */
  draw(p: P, t: number): void;
  /** Optional overlay on the full-res canvas (Arabic labels), in 1280 x 744 pixels. */
  drawHi?(g: G, t: number): void;
  hud?(): GameHud;
}

export interface GameDef {
  id: string;
  title: string;
  /** How to play (one or two short sentences, shown before the game). */
  how: string;
  /** Which keys do what (shown under «how»). */
  keys: string;
  /** The safety rule behind the game (shown on the result screen). */
  lesson: string;
  color: string;
  /** Thumbnail scene, drawn on a 142 x 50 low-res canvas (scaled 4x on the tile). */
  icon(p: P, t: number): void;
  create(api: GameApi): GameInstance;
}
