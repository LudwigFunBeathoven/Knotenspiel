import type { GameState, MapDef } from './types';

/** Creates a fresh game state from a validated map. The map is not mutated. */
export function createGame(map: MapDef): GameState {
  return {
    tick: 0,
    planets: map.planets.map((p) => ({ ...p })),
  };
}
