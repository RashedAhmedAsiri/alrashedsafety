// The smartboard games, in menu order (first = top right). Every game is about safety OUTSIDE school.
import type { GameDef } from './types';
import { crossing } from './list/crossing';
import { pedLightGame } from './list/pedLight';
import { sortGame } from './list/sort';
import { busGame } from './list/bus';
import { busStopGame } from './list/busStop';
import { strangerGame } from './list/stranger';
import { weatherGame } from './list/weather';
import { spotGame } from './list/spot';
import { routeGame } from './list/route';
import { memoryGame } from './list/memory';
import { drivewaysGame } from './list/driveways';
import { rainGame } from './list/rain';

export const GAMES: GameDef[] = [crossing, pedLightGame, busStopGame, busGame, drivewaysGame, strangerGame, sortGame, spotGame, routeGame, weatherGame, rainGame, memoryGame];
