import { defaultConfig, type GameConfig } from '../src/config';
import mapData from '../src/data/map-01.json';
import { parseMap } from '../src/sim/map';
import { createGame, findPlanet } from '../src/sim/state';
import type { BuildableType, BuildKind, Command, GameState, Planet } from '../src/sim/types';

/**
 * Practice map as in part 4: the preset fortress on neutral-b (REQ-N5.21) is removed, so rule tests
 * start from planets without type; tests that need types set them.
 */
export function newGame(): GameState {
  const state = createGame(parseMap(mapData, defaultConfig));
  Object.assign(state.planets.find((p) => p.id === 'neutral-b')!, { type: 'none', level: 0, ships: 15 });
  return state;
}

/**
 * Test config: the default config with gameplay values pinned, so tests check rules rather than
 * the current tuning. Overrides apply on top.
 */
export function config(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    ...defaultConfig,
    productionPerSecondBySize: { 1: 0.25, 2: 0.5, 3: 0.75 },
    capBySize: { 1: 20, 2: 40, 3: 60 },
    fleetSpeed: 200,
    // Neutral route factors: rule tests see straight flights; tests/routes.test.ts covers routes.
    routes: { ownFactor: 1, normalFactor: 1, spaceFactor: 1 },
    charge: { min: 0.1, time: 1, marks: [0.25, 0.5, 0.75], detent: 0 },
    battle: { baseRate: 2, perShip: 0.1, siegeProduction: true },
    upgrade: { cost: [10, 20], capitalCost: [10, 20, 30], relocateCost: 20, reelectCost: 40, escalationPerPlanet: 0.05, buildTime: 3, slowFactor: 2, buildTimeScaling: 'flat' },
    types: {
      shipyard: { maxLevel: 2, production: 0.5, cap: 0.5 },
      fortress: { maxLevel: 2, production: 0.1, cap: 0.1, strength: [1.25, 1.5], towerRange: [100, 140], towerRate: [0.5, 1], towerTargets: [1, 1] },
      relay: { maxLevel: 2, production: 0.1, cap: 0.1, factor: 1.5, attackFactor: 1 },
      capital: { maxLevel: 3, production: 0.5, cap: 1 },
      preset: { share: 0.2, mix: { fortress: 0.4, relay: 0.4, shipyard: 0.2 }, garrisonPerSize: 10 },
    },
    enemyProduces: true,
    ...overrides,
  };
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

/** Player send command; share 0.5 by default. */
export function sendCmd(from: string, to: string, share = 0.5): Command {
  return { type: 'send', owner: 'player', sources: [from], target: to, share };
}

/** Player (or other owner) build command (REQ-N5.02). */
export function upgradeCmd(planetId: string, kind: BuildKind = 'level', owner: 'player' | 'enemy' = 'player', target?: BuildableType): Command {
  return { type: 'upgrade', owner, planet: planetId, kind, ...(target ? { target } : {}) };
}

/** Marks owners, types or levels changed directly in a test (relay caches follow `state.version`). */
export function touched(state: GameState): void {
  state.version += 1;
}
