import type { GameConfig } from '../config';
import { fleetRemainingSeconds, legSpeed, planFrom, type Plan } from '../sim/routes';
import type { Fleet, GameState, Owner, Planet } from '../sim/types';
import { fleetPosition, towerOf } from '../sim/tower';

/** Plans per (tick, owner, source); a decision asks many targets from few sources. */
let cache: { state: GameState; tick: number; plans: Map<string, Map<string, Plan>> } | null = null;

function plansFrom(state: GameState, config: GameConfig, owner: Owner, sourceId: string): Map<string, Plan> {
  if (!cache || cache.state !== state || cache.tick !== state.tick) cache = { state, tick: state.tick, plans: new Map() };
  const key = `${owner}:${sourceId}`;
  let plans = cache.plans.get(key);
  if (!plans) {
    plans = planFrom(state, config, owner, sourceId);
    cache.plans.set(key, plans);
  }
  return plans;
}

/**
 * Flight time in seconds for a fleet of `owner` from one planet to another, along the fastest way
 * (routes through own planets, or open space). All AI code asks this module for travel times.
 */
export function travelSeconds(state: GameState, config: GameConfig, owner: Owner, from: Planet, to: Planet): number {
  if (from === to) return 0;
  return plansFrom(state, config, owner, from.id).get(to.id)?.seconds ?? Infinity;
}

/** The full plan (way, space or route) for a fleet of `owner`; cached per tick like travelSeconds. */
export function planOf(state: GameState, config: GameConfig, owner: Owner, from: Planet, to: Planet): Plan | undefined {
  return from === to ? undefined : plansFrom(state, config, owner, from.id).get(to.id);
}

/** Seconds until a fleet reaches its final target. */
export function fleetEta(state: GameState, config: GameConfig, fleet: Fleet): number {
  return fleetRemainingSeconds(state, config, fleet);
}

/** Length of the part of segment a–b that lies within `r` of point c. */
function insideLength(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, r: number): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return 0;
  // Solve |a + t (b − a) − c| = r for t in [0, 1].
  const fx = a.x - c.x;
  const fy = a.y - c.y;
  const B = 2 * (fx * dx + fy * dy);
  const C = fx * fx + fy * fy - r * r;
  const disc = B * B - 4 * len2 * C;
  if (disc <= 0) return 0;
  const sq = Math.sqrt(disc);
  const t0 = Math.max(0, (-B - sq) / (2 * len2));
  const t1 = Math.min(1, (-B + sq) / (2 * len2));
  return t1 > t0 ? (t1 - t0) * Math.sqrt(len2) : 0;
}

/**
 * Ships a fleet of `owner` is expected to lose to hostile fortress towers on the way from `from` along
 * `plan` (REQ-N5.15): seconds within each tower's range × its rate. A tower with several targets
 * (REQ-N7.02) splits its rate among this fleet and the other hostile groups already in its range. The
 * target itself is left out (its tower counts in the siege need). Also returns the fortresses passed.
 */
export function towerLoss(
  state: GameState,
  config: GameConfig,
  owner: Owner,
  from: Planet,
  plan: Plan,
  targetId: string,
): { ships: number; towers: string[] } {
  const forts = state.planets.filter((p) => p.type === 'fortress' && p.owner !== owner && p.id !== targetId);
  if (forts.length === 0) return { ships: 0, towers: [] };
  let ships = 0;
  const towers = new Set<string>();
  let at: Planet = from;
  for (const id of plan.waypoints) {
    const to = state.planets.find((p) => p.id === id);
    if (!to) break;
    const speed = legSpeed(state, config, owner, at, to, plan.space);
    for (const fort of forts) {
      const tower = towerOf(fort, config)!;
      const inside = insideLength(at, to, fort, tower.range);
      if (inside <= 0 || tower.rate <= 0) continue;
      ships += ((inside / speed) * tower.rate) / (tower.targets > 1 ? Math.min(tower.targets, 1 + groupsInRange(state, fort, tower.range)) : 1);
      towers.add(fort.id);
    }
    at = to;
  }
  return { ships, towers: [...towers] };
}

/** Hostile groups (fleets of others than the fortress's owner) now within a tower's range. */
function groupsInRange(state: GameState, fort: Planet, range: number): number {
  return state.fleets.filter((fl) => {
    if (fl.owner === fort.owner) return false;
    const pos = fleetPosition(state, fl);
    return pos !== null && Math.hypot(pos.x - fort.x, pos.y - fort.y) <= range;
  }).length;
}
