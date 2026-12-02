import type { GameConfig } from '../config';
import { joinBattle } from './battle';
import { legSpeed } from './routes';
import { joinRouteBattle, openRouteBattle, placeAt, posOn, routeOf } from './route-battle';
import { findPlanet } from './state';
import { relayFactor, stagingFactor } from './types-effects';
import type { Fleet, GameState } from './types';

// Guards against float drift when summing per-tick progress such as 1/120.
const EPSILON = 1e-9;

/** Progress a fleet makes per tick on its route. */
export function progressPerTick(state: GameState, config: GameConfig, fleet: Fleet): number {
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return 1;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const speed = legSpeed(state, config, fleet.owner, from, to, fleet.space);
  return distance > 0 ? speed / config.tickRate / distance : 1;
}

/** Flight distance per faction, and the part on relay-boosted routes (REQ-N5.10). */
function recordFlight(state: GameState, config: GameConfig, fleet: Fleet, progress: number): void {
  if (fleet.owner === 'neutral' || progress <= 0) return;
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return;
  const distance = progress * Math.hypot(to.x - from.x, to.y - from.y);
  const flown = state.flown[fleet.owner];
  flown.all += distance;
  if (fleet.space || from.owner !== fleet.owner) return;
  if (to.owner === fleet.owner) {
    if (relayFactor(state, config, from.id, to.id) > 1) flown.boosted += distance;
  } else if (stagingFactor(state, config, fleet.owner, from.id, to.id) > 1) {
    flown.staging += distance;
  }
}

/** True if `pos` lies on the way from `before` to `after` (inclusive at the far end). */
function onTheWay(before: number, after: number, pos: number): boolean {
  return after >= before ? pos > before - EPSILON && pos <= after + EPSILON : pos < before + EPSILON && pos >= after - EPSILON;
}

/**
 * Moves all fleets by one tick. A fleet held in a route battle does not move. A fleet that would pass
 * a running route battle stops there and joins it (blockade). At the end of a leg a fleet continues
 * if it stands on an own planet and has route left; otherwise it arrives: own planet → reinforcement,
 * foreign planet → battle (no flying through foreign planets). Then hostile fleets meeting on a route
 * open a battle there. Mutates the state.
 */
export function moveFleets(state: GameState, config: GameConfig): void {
  // Phase 1: move; a running battle on the way stops the fleet there (blockade).
  const before = new Map<number, number>();
  for (const fleet of state.fleets) {
    if (fleet.battleId !== null) continue;
    const route = fleet.space ? null : routeOf(state, fleet.fromId, fleet.toId);
    const start = route ? posOn(fleet, route[0]) : 0;
    const was = fleet.progress;
    fleet.progress = Math.min(1, fleet.progress + progressPerTick(state, config, fleet));
    recordFlight(state, config, fleet, fleet.progress - was);
    if (!route) continue;
    const end = posOn(fleet, route[0]);
    const blocking = state.routeBattles
      .filter((b) => b.a === route[0] && b.b === route[1] && onTheWay(start, end, b.pos))
      .sort((x, y) => Math.abs(x.pos - start) - Math.abs(y.pos - start))[0];
    if (blocking) {
      placeAt(fleet, route[0], blocking.pos);
      joinRouteBattle(blocking, fleet);
    } else {
      before.set(fleet.id, start);
    }
  }

  // Phase 2: encounters on routes, before anyone leaves the route at its end.
  detectEncounters(state, before);

  // Phase 3: leg ends.
  const remaining: Fleet[] = [];
  for (const fleet of state.fleets) {
    if (fleet.battleId !== null || fleet.progress < 1 - EPSILON) {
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
}

/**
 * Hostile fleets on the same route whose order changed during this tick met: head-on or by catching
 * up. They stop at the meeting point and open a route battle (REQ-N3.03). Open space has no encounters.
 */
function detectEncounters(state: GameState, before: Map<number, number>): void {
  // Group the moving route fleets by route, so only fleets on the same route are compared.
  const groups = new Map<[string, string], Fleet[]>();
  for (const f of state.fleets) {
    if (!before.has(f.id)) continue;
    const route = routeOf(state, f.fromId, f.toId);
    if (!route) continue;
    const list = groups.get(route);
    if (list) list.push(f);
    else groups.set(route, [f]);
  }
  for (const [[a, b], moving] of groups) {
    for (let i = 0; i < moving.length; i++) {
      for (let j = i + 1; j < moving.length; j++) {
        const f = moving[i];
        const g = moving[j];
        if (f.owner === g.owner || f.owner === 'neutral' || g.owner === 'neutral') continue;
        if (f.battleId !== null || g.battleId !== null) {
          // One of them already fights here this tick: the other joins if it passed the point.
          const [held, free] = f.battleId !== null ? [f, g] : [g, f];
          if (free.battleId !== null) continue;
          const battle = state.routeBattles.find((r) => r.id === held.battleId)!;
          if (onTheWay(before.get(free.id)!, posOn(free, a), battle.pos)) {
            placeAt(free, a, battle.pos);
            joinRouteBattle(battle, free);
          }
          continue;
        }
        const f0 = before.get(f.id)!;
        const g0 = before.get(g.id)!;
        const f1 = posOn(f, a);
        const g1 = posOn(g, a);
        const d0 = f0 - g0;
        const d1 = f1 - g1;
        if (d0 * d1 > 0 && Math.abs(d1) > EPSILON) continue;
        const t = Math.abs(d0 - d1) < EPSILON ? 0 : d0 / (d0 - d1);
        const meet = Math.min(1, Math.max(0, f0 + (f1 - f0) * t));
        openRouteBattle(state, a, b, meet, [f, g]);
      }
    }
  }
}
