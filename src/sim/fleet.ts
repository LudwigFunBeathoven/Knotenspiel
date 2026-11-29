import type { GameConfig } from '../config';
import { findPlanet } from './state';
import type { Fleet, GameState, Planet, SimEvent } from './types';

// Guards against float drift when summing per-tick progress such as 1/120.
const EPSILON = 1e-9;

/** Progress a fleet makes per tick on its route. */
export function progressPerTick(state: GameState, config: GameConfig, fleet: Fleet): number {
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return 1;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return distance > 0 ? config.fleetSpeed / config.tickRate / distance : 1;
}

/** Applies an arriving fleet to its target: reinforcement, or 1:1 combat and possible capture. */
export function resolveArrival(planet: Planet, fleet: Fleet): SimEvent {
  const event = (outcome: 'reinforce' | 'defended' | 'captured'): SimEvent => ({
    type: 'arrival',
    planetId: planet.id,
    attacker: fleet.owner,
    outcome,
  });
  if (planet.owner === fleet.owner) {
    planet.ships += fleet.ships;
    return event('reinforce');
  }
  if (fleet.ships > planet.ships) {
    planet.owner = fleet.owner;
    planet.ships = fleet.ships - planet.ships;
    planet.productionProgress = 0;
    return event('captured');
  }
  // Tie or defeat: the defender keeps the planet, possibly with zero ships.
  planet.ships -= fleet.ships;
  return event('defended');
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
    if (target) state.events.push(resolveArrival(target, fleet));
  }
  state.fleets = remaining;
}
