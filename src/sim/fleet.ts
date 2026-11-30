import type { GameConfig } from '../config';
import { joinBattle } from './battle';
import { legSpeed } from './routes';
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
  const speed = legSpeed(config, fleet.owner, from, to, fleet.space);
  return distance > 0 ? speed / config.tickRate / distance : 1;
}

/**
 * Moves all fleets by one tick. At the end of a leg a fleet continues if it stands on an own planet
 * and has route left; otherwise it arrives: own planet → reinforcement, foreign planet → battle
 * (no flying through foreign planets). Then hostile fleets meeting on a route fight. Mutates the state.
 */
export function moveFleets(state: GameState, config: GameConfig): void {
  const remaining: Fleet[] = [];
  for (const fleet of state.fleets) {
    fleet.progress = Math.min(1, fleet.progress + progressPerTick(state, config, fleet));
    if (fleet.progress < 1 - EPSILON) {
      remaining.push(fleet);
      continue;
    }
    const node = findPlanet(state, fleet.toId);
    const source = findPlanet(state, fleet.fromId);
    if (!node) continue;
    if (fleet.route.length > 0 && node.owner === fleet.owner) {
      fleet.fromId = node.id;
      fleet.toId = fleet.route.shift()!;
      fleet.progress = 0;
      remaining.push(fleet);
      continue;
    }
    if (node.owner === fleet.owner) {
      node.ships += fleet.ships;
      state.events.push({ type: 'arrival', planetId: node.id, owner: fleet.owner, outcome: 'reinforce' });
    } else {
      const angle = source ? Math.atan2(source.y - node.y, source.x - node.x) : 0;
      joinBattle(state, node, fleet, angle);
      state.events.push({ type: 'arrival', planetId: node.id, owner: fleet.owner, outcome: 'engage' });
    }
  }
  state.fleets = remaining;
  resolveEncounters(state);
}

/**
 * Hostile fleets flying towards each other on the same route fight where they meet, 1:1;
 * survivors fly on. Fleets in open space never meet.
 */
function resolveEncounters(state: GameState): void {
  const onRoute = state.fleets.filter((f) => !f.space);
  for (let i = 0; i < onRoute.length; i++) {
    const a = onRoute[i];
    for (let j = i + 1; j < onRoute.length && a.ships > 0; j++) {
      const b = onRoute[j];
      if (b.ships <= 0 || a.owner === b.owner || a.fromId !== b.toId || a.toId !== b.fromId) continue;
      if (a.progress < 1 - b.progress) continue;
      const losses = Math.min(a.ships, b.ships);
      a.ships -= losses;
      b.ships -= losses;
      for (const f of [a, b]) if (f.owner !== 'neutral') state.lost[f.owner] += losses;
      const from = findPlanet(state, a.fromId);
      const to = findPlanet(state, a.toId);
      if (from && to) {
        const x = from.x + (to.x - from.x) * a.progress;
        const y = from.y + (to.y - from.y) * a.progress;
        state.events.push({ type: 'clash', x, y, owners: [a.owner, b.owner], losses });
      }
    }
  }
  state.fleets = state.fleets.filter((f) => f.ships > 0);
}
