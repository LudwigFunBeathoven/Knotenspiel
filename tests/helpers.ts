import { defaultConfig, type GameConfig } from '../src/config';
import mapData from '../src/data/map-01.json';
import { parseMap } from '../src/sim/map';
import { createGame, findPlanet } from '../src/sim/state';
import type { Command, GameState, Planet } from '../src/sim/types';

export function newGame(): GameState {
  return createGame(parseMap(mapData, defaultConfig));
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
    upgrade: {
      maxLevel: 2, levelBonus: 0.5, capitalBonus: 1, cost: [10, 20], escalation: 0.2, buildTime: 3,
      capitalTimeFactor: 2, levelLoss: 1, capitalCost: 15, capitalLoss: 'final', rebuildCostFactor: 2,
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

/** Player (or other owner) upgrade command. */
export function upgradeCmd(planetId: string, kind: 'level' | 'capital' = 'level', owner: 'player' | 'enemy' = 'player'): Command {
  return { type: 'upgrade', owner, planet: planetId, kind };
}
