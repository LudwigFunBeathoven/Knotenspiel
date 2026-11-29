import type { GameConfig } from '../config';
import { findPlanet } from './state';
import type { Fleet, GameState, Owner, Planet, PlanetDef, Route } from './types';

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Route network of a map: the Gabriel graph of the planet centres. An edge a–b exists unless some
 * third planet lies inside the circle with diameter a–b. It is connected, planar and symmetric for
 * symmetric maps, and denser than the relative neighbourhood graph (fewer dead ends).
 */
export function buildRoutes(planets: readonly PlanetDef[]): Route[] {
  const routes: Route[] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      const d = dist(a, b);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const blocked = planets.some((r, k) => k !== i && k !== j && dist(mid, r) < d / 2 - 1e-9);
      if (!blocked) routes.push([a.id, b.id]);
    }
  }
  return routes;
}

export function neighbours(state: GameState, id: string): string[] {
  const result: string[] = [];
  for (const [a, b] of state.routes) {
    if (a === id) result.push(b);
    else if (b === id) result.push(a);
  }
  return result;
}

export function hasRoute(state: GameState, a: string, b: string): boolean {
  return state.routes.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/** Speed in world units per second for a fleet of `owner` flying from `from` to `to`. */
export function legSpeed(config: GameConfig, owner: Owner, from: Planet, to: Planet, space: boolean): number {
  if (space) return config.fleetSpeed * config.routes.spaceFactor;
  const own = from.owner === owner && to.owner === owner;
  return config.fleetSpeed * (own ? config.routes.ownFactor : config.routes.normalFactor);
}

export interface Plan {
  /** Planets to visit after the source; the last one is the target. */
  waypoints: string[];
  space: boolean;
  /** Expected flight time in seconds with the current owners. */
  seconds: number;
}

/**
 * Fastest way from `sourceId` to every planet for a fleet of `owner`: along routes, passing only
 * through own planets (no flying through foreign ones), or straight through open space (slow).
 */
export function planFrom(state: GameState, config: GameConfig, owner: Owner, sourceId: string): Map<string, Plan> {
  const source = findPlanet(state, sourceId);
  const plans = new Map<string, Plan>();
  if (!source) return plans;
  const time = new Map<string, number>([[sourceId, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  for (;;) {
    let current: string | null = null;
    for (const [id, t] of time) if (!done.has(id) && (current === null || t < time.get(current)!)) current = id;
    if (current === null) break;
    done.add(current);
    const node = findPlanet(state, current)!;
    // Fleets continue only from the source or own planets; foreign planets end the flight.
    if (current !== sourceId && node.owner !== owner) continue;
    for (const nextId of neighbours(state, current)) {
      if (done.has(nextId)) continue;
      const next = findPlanet(state, nextId)!;
      const t = time.get(current)! + dist(node, next) / legSpeed(config, owner, node, next, false);
      if (t < (time.get(nextId) ?? Infinity)) {
        time.set(nextId, t);
        prev.set(nextId, current);
      }
    }
  }
  for (const target of state.planets) {
    if (target.id === sourceId) continue;
    const spaceTime = dist(source, target) / legSpeed(config, owner, source, target, true);
    const routeTime = time.get(target.id) ?? Infinity;
    if (spaceTime < routeTime) {
      plans.set(target.id, { waypoints: [target.id], space: true, seconds: spaceTime });
      continue;
    }
    const waypoints: string[] = [];
    for (let id: string | undefined = target.id; id && id !== sourceId; id = prev.get(id)) waypoints.unshift(id);
    plans.set(target.id, { waypoints, space: false, seconds: routeTime });
  }
  return plans;
}

export function plan(state: GameState, config: GameConfig, owner: Owner, sourceId: string, targetId: string): Plan | undefined {
  return planFrom(state, config, owner, sourceId).get(targetId);
}

/** Seconds a fleet still needs to its final target, with the current owners. */
export function fleetRemainingSeconds(state: GameState, config: GameConfig, fleet: Fleet): number {
  let from = findPlanet(state, fleet.fromId);
  let to = findPlanet(state, fleet.toId);
  if (!from || !to) return 0;
  let seconds = ((1 - fleet.progress) * dist(from, to)) / legSpeed(config, fleet.owner, from, to, fleet.space);
  for (const id of fleet.route) {
    from = to;
    to = findPlanet(state, id);
    if (!from || !to) break;
    seconds += dist(from, to) / legSpeed(config, fleet.owner, from, to, false);
  }
  return seconds;
}
