import { defaultConfig, type GameConfig } from '../src/config';
import mapData from '../src/data/map-01.json';
import { parseMap } from '../src/sim/map';
import { createGame, findPlanet } from '../src/sim/state';
import type { Command, GameState, Planet } from '../src/sim/types';

export function newGame(): GameState {
  return createGame(parseMap(mapData, defaultConfig));
}

export function config(overrides: Partial<GameConfig> = {}): GameConfig {
  return { ...defaultConfig, ...overrides };
}

export function planet(state: GameState, id: string): Planet {
  const p = findPlanet(state, id);
  if (!p) throw new Error(`no planet ${id}`);
  return p;
}

/** Ticks for the given number of seconds at the default tick rate. */
export function seconds(s: number): number {
  return Math.round(s * defaultConfig.tickRate);
}

/** Player send command with the fixed share of part 1 by default. */
export function sendCmd(from: string, to: string, share = 0.5): Command {
  return { type: 'send', owner: 'player', sources: [from], target: to, share };
}
