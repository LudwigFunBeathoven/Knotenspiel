import type { GameConfig } from '../config';
import { findPlanet } from './state';
import type { Fleet, GameState, Owner, Planet } from './types';

// Guards against float drift when summing per-tick progress such as 1/120.
const EPSILON = 1e-9;

/** Ships sent from a stock: share rounded down, at least 1, never more than available. */
export function sendCount(ships: number, ratio: number): number {
  if (ships <= 0) return 0;
  return Math.min(ships, Math.max(1, Math.floor(ships * ratio)));
}

/**
 * Launches a fleet from `fromId` to `toId` on behalf of `owner`.
 * Returns null if the order is invalid (unknown planet, same planet, foreign source, no ships).
 */
export function launchFleet(
  state: GameState,
  config: GameConfig,
  owner: Owner,
  fromId: string,
  toId: string,
): Fleet | null {
  const from = findPlanet(state, fromId);
  const to = findPlanet(state, toId);
  if (!from || !to || from === to || from.owner !== owner) return null;
  const ships = sendCount(from.ships, config.sendRatio);
  if (ships === 0) return null;
  from.ships -= ships;
  const fleet: Fleet = { id: state.nextFleetId++, owner, ships, fromId, toId, progress: 0 };
  state.fleets.push(fleet);
  return fleet;
}

/** Progress a fleet makes per tick on its route. */
export function progressPerTick(state: GameState, config: GameConfig, fleet: Fleet): number {
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return 1;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return distance > 0 ? config.fleetSpeed / config.tickRate / distance : 1;
}

/** Applies an arriving fleet to its target: reinforcement, or 1:1 combat and possible capture. */
export function resolveArrival(planet: Planet, fleet: Fleet): void {
  if (planet.owner === fleet.owner) {
    planet.ships += fleet.ships;
    return;
  }
  if (fleet.ships > planet.ships) {
    planet.owner = fleet.owner;
    planet.ships = fleet.ships - planet.ships;
    planet.productionProgress = 0;
  } else {
    // Tie or defeat: the defender keeps the planet, possibly with zero ships.
    planet.ships -= fleet.ships;
  }
}

/** Moves all fleets by one tick and resolves arrivals in fleet order. Mutates the state. */
export function moveFleets(state: GameState, config: GameConfig): void {
  const remaining: Fleet[] = [];
  for (const fleet of state.fleets) {
    fleet.progress = Math.min(1, fleet.progress + progressPerTick(state, config, fleet));
    if (fleet.progress < 1 - EPSILON) {
      remaining.push(fleet);
      continue;
    }
    const target = findPlanet(state, fleet.toId);
    if (target) resolveArrival(target, fleet);
  }
  state.fleets = remaining;
}
