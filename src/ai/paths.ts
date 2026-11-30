import type { GameConfig } from '../config';
import { fleetRemainingSeconds, planFrom, type Plan } from '../sim/routes';
import type { Fleet, GameState, Owner, Planet } from '../sim/types';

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
