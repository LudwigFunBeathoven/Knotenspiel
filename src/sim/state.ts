import type { Battle, GameState, MapDef, Planet } from './types';

/** Creates a fresh game state from a validated map. The map is not mutated. */
export function createGame(map: MapDef): GameState {
  return {
    world: { ...map.world },
    tick: 0,
    planets: map.planets.map((p) => ({ ...p, productionProgress: 0 })),
    fleets: [],
    battles: [],
    nextFleetId: 1,
    status: 'playing',
    endTick: null,
    events: [],
  };
}

export function findPlanet(state: GameState, id: string): Planet | undefined {
  return state.planets.find((p) => p.id === id);
}

export function findBattle(state: GameState, planetId: string): Battle | undefined {
  return state.battles.find((b) => b.planetId === planetId);
}
