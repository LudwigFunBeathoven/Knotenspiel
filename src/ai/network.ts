import type { GameConfig } from '../config';
import { topology } from '../sim/routes';
import { routeOf } from '../sim/route-battle';
import type { Faction, GameState, Owner } from '../sim/types';
import type { Plan } from '../sim/routes';

/**
 * Planets whose loss splits `owner`'s route network into more parts (articulation points of the
 * subgraph of its planets, Tarjan). Used by Hard to attack cutting chokepoints (REQ-N3.08).
 */
export function cutPlanets(state: GameState, owner: Owner): Set<string> {
  const { adjacency } = topology(state);
  const n = state.planets.length;
  const mine = (i: number) => state.planets[i].owner === owner;
  const disc = new Int32Array(n).fill(-1);
  const low = new Int32Array(n);
  const cuts = new Set<string>();
  let time = 0;
  const visit = (u: number, parent: number) => {
    disc[u] = low[u] = time++;
    let children = 0;
    for (const v of adjacency[u]) {
      if (!mine(v)) continue;
      if (disc[v] < 0) {
        children += 1;
        visit(v, u);
        low[u] = Math.min(low[u], low[v]);
        if (parent >= 0 && low[v] >= disc[u]) cuts.add(state.planets[u].id);
      } else if (v !== parent) {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
    if (parent < 0 && children > 1) cuts.add(state.planets[u].id);
  };
  for (let i = 0; i < n; i++) if (mine(i) && disc[i] < 0) visit(i, -1);
  return cuts;
}

/** Hostile ships flying on the routes of a planned way: battles the attack will meet on its way. */
export function hostileOnWay(state: GameState, me: Faction, sourceId: string, plan: Plan): number {
  if (plan.space) return 0;
  const edges = new Set<string>();
  let prev = sourceId;
  for (const next of plan.waypoints) {
    const r = routeOf(state, prev, next);
    if (r) edges.add(r.join('|'));
    prev = next;
  }
  let ships = 0;
  for (const f of state.fleets) {
    if (f.owner === me || f.owner === 'neutral' || f.space) continue;
    const r = routeOf(state, f.fromId, f.toId);
    if (r && edges.has(r.join('|'))) ships += f.ships;
  }
  return ships;
}

/** True if an AI that avoids open space may use this plan: route way, or space clearly faster, or no route at all. */
export function spaceAllowed(plan: Plan, config: GameConfig): boolean {
  if (!plan.space || plan.routeSeconds === Infinity) return true;
  return plan.seconds <= plan.routeSeconds * (1 - config.ai.spaceAdvantage);
}
