import { defaultConfig, type GameConfig } from '../src/config';
import mapData from '../src/data/map-01.json';
import { parseMap } from '../src/sim/map';
import { createGame, findPlanet } from '../src/sim/state';
import type { GameState, Planet } from '../src/sim/types';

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
