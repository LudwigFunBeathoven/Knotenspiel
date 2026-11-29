import type { GameConfig } from '../config';
import { joinBattle } from './battle';
import { findPlanet } from './state';
import type { Fleet, GameState } from './types';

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

/**
 * Moves all fleets by one tick. Arrivals at own planets reinforce the garrison (also above the cap);
 * arrivals at foreign planets join or open a battle there. Mutates the state.
 */
export function moveFleets(state: GameState, config: GameConfig): void {
  const remaining: Fleet[] = [];
  for (const fleet of state.fleets) {
    fleet.progress = Math.min(1, fleet.progress + progressPerTick(state, config, fleet));
    if (fleet.progress < 1 - EPSILON) {
      remaining.push(fleet);
      continue;
    }
    const target = findPlanet(state, fleet.toId);
    const source = findPlanet(state, fleet.fromId);
    if (!target) continue;
    if (target.owner === fleet.owner) {
      target.ships += fleet.ships;
      state.events.push({ type: 'arrival', planetId: target.id, owner: fleet.owner, outcome: 'reinforce' });
    } else {
      const angle = source ? Math.atan2(source.y - target.y, source.x - target.x) : 0;
      joinBattle(state, target, fleet, angle);
      state.events.push({ type: 'arrival', planetId: target.id, owner: fleet.owner, outcome: 'engage' });
    }
  }
  state.fleets = remaining;
}
