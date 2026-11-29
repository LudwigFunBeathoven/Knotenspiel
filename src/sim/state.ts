import type { Battle, GameState, MapDef, Planet } from './types';

/** Creates a fresh game state from a validated map. The map is not mutated. */
export function createGame(map: MapDef): GameState {
  const factions = (['player', 'enemy'] as const).filter((f) => map.planets.some((p) => p.owner === f));
  return {
    world: { ...map.world },
    tick: 0,
    planets: map.planets.map((p) => ({ ...p, productionProgress: 0 })),
    fleets: [],
    battles: [],
    nextFleetId: 1,
    factions: [...factions],
    status: 'playing',
    winner: null,
    endTick: null,
    produced: { player: 0, enemy: 0 },
    lost: { player: 0, enemy: 0 },
    events: [],
  };
}

export function findPlanet(state: GameState, id: string): Planet | undefined {
  return state.planets.find((p) => p.id === id);
}

export function findBattle(state: GameState, planetId: string): Battle | undefined {
  return state.battles.find((b) => b.planetId === planetId);
}
