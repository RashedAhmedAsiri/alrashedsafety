// Smartboard mini-games: shared types. Every game is a small canvas program drawn on a 1280 x 744 canvas
// (the classroom smartboard's aspect, 2.1 x 1.22 m) and shown as the board's texture in "games" mode.
import type { SfxName } from '../core/types';
import type { G } from './draw';

export const GW = 1280;
export const GH = 744;
/** Height of the top bar the runtime draws over every game (title, score, lives, exit). */
export const BAR = 70;

export interface GameHud {
  score?: number;
  lives?: number;
  maxLives?: number;
  /** Seconds left. */
  time?: number;
  /** 0..1 progress bar. */
  progress?: number;
}

export interface GameApi {
  sfx(name: SfxName, volume?: number): void;
  /** A right move: green pop at (x, y), Alrashed smiles. */
  good(x?: number, y?: number, label?: string): void;
  /** A wrong / dangerous move: red pop at (x, y), Alrashed looks worried. */
  bad(x?: number, y?: number, label?: string): void;
  /** A short message in a banner over the game for ~1.6 s. */
  toast(msg: string, color?: string): void;
  /** Finish: score out of max decides the stars (0..3). */
  end(score: number, max: number): void;
  rnd(a: number, b: number): number;
  pick<T>(arr: readonly T[]): T;
}

export interface GameInstance {
  update(dt: number): void;
  draw(g: G, t: number): void;
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  up?(x: number, y: number): void;
  key?(k: string): void;
  hud?(): GameHud;
}

export interface GameDef {
  id: string;
  title: string;
  /** How to play (one or two short sentences, shown before the game). */
  how: string;
  /** The safety rule behind the game (shown on the result screen). */
  lesson: string;
  color: string;
  /** Thumbnail picture, drawn centred at (x, y) in a box about 2s x 2s. */
  icon(g: G, x: number, y: number, s: number): void;
  create(api: GameApi): GameInstance;
}
