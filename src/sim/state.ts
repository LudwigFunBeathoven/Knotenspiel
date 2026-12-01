import type { Battle, Faction, GameState, MapDef, Planet } from './types';

/** Creates a fresh game state from a validated map. The map is not mutated. */
export function createGame(map: MapDef): GameState {
  const factions = (['player', 'enemy'] as const).filter((f) => map.planets.some((p) => p.owner === f));
  return {
    world: { ...map.world },
    routes: map.routes.map(([a, b]) => [a, b] as [string, string]),
    tick: 0,
    // Start planets are their faction's capital at level 0 (REQ-N5.07); neutral planets keep their preset type.
    planets: map.planets.map((p) => ({
      ...p,
      productionProgress: 0,
      type: p.owner === 'neutral' ? (p.type ?? 'none') : 'capital',
      level: p.owner === 'neutral' ? (p.level ?? 0) : 0,
      build: null,
      towerProgress: 0,
      towerShots: 0,
    })),
    fleets: [],
    battles: [],
    routeBattles: [],
    nextFleetId: 1,
    nextBattleId: 1,
    factions: [...factions],
    status: 'playing',
    winner: null,
    endTick: null,
    produced: { player: 0, enemy: 0 },
    lost: { player: 0, enemy: 0 },
    wasted: { player: 0, enemy: 0 },
    relocation: { player: 'open', enemy: 'open' },
    flown: { player: { all: 0, boosted: 0, staging: 0 }, enemy: { all: 0, boosted: 0, staging: 0 } },
    version: 0,
    events: [],
  };
}

export function findPlanet(state: GameState, id: string): Planet | undefined {
  return state.planets.find((p) => p.id === id);
}

export function findBattle(state: GameState, planetId: string): Battle | undefined {
  return state.battles.find((b) => b.planetId === planetId);
}

/** Ships of a faction on planets, in flight and attacking in battles. */
export function totalShips(state: GameState, faction: Faction): number {
  const planets = state.planets.filter((p) => p.owner === faction).reduce((s, p) => s + p.ships, 0);
  const fleets = state.fleets.filter((f) => f.owner === faction).reduce((s, f) => s + f.ships, 0);
  const fighting = state.battles.flatMap((b) => b.attackers).filter((a) => a.owner === faction).reduce((s, a) => s + a.ships, 0);
  return planets + fleets + fighting;
}
