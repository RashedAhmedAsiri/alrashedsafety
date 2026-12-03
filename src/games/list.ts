// The smartboard games, in menu order (first = top right). Real-time pixel games, all about safety OUTSIDE school.
import type { GameDef } from './types';
import { streetGame } from './list/street';
import { busStopGame } from './list/busStop';
import { rainRunGame } from './list/rainRun';
import { safeWayGame } from './list/safeWay';

export const GAMES: GameDef[] = [streetGame, busStopGame, rainRunGame, safeWayGame];
