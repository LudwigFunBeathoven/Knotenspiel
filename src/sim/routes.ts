import type { GameConfig } from '../config';
import { findPlanet } from './state';
import { relayFactor, relayFactorAt, stagingFactor, stagingFactorAt } from './types-effects';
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

/**
 * Speed in world units per second for a fleet of `owner` flying from `from` to `to`: own network
 * (×ownFactor, a relay adds its factor, REQ-N5.06), other routes, or open space.
 */
export function legSpeed(state: GameState, config: GameConfig, owner: Owner, from: Planet, to: Planet, space: boolean): number {
  if (space) return config.fleetSpeed * config.routes.spaceFactor;
  const own = from.owner === owner && to.owner === owner;
  if (!own) return config.fleetSpeed * config.routes.normalFactor * (from.owner === owner ? stagingFactor(state, config, owner, from.id, to.id) : 1);
  return config.fleetSpeed * config.routes.ownFactor * relayFactor(state, config, from.id, to.id);
}

export interface Plan {
  /** Planets to visit after the source; the last one is the target. */
  waypoints: string[];
  space: boolean;
  /** Expected flight time in seconds with the current owners. */
  seconds: number;
  /** Fastest time along routes (Infinity if no route way exists), also when open space is faster. */
  routeSeconds: number;
}

interface Topology {
  index: Map<string, number>;
  /** Neighbour indices per planet. */
  adjacency: number[][];
  /** Centre distances between all planets (positions never change). */
  length: Float64Array;
}

const topologyCache = new WeakMap<readonly Route[], Topology>();

/** Index, adjacency and distances of a map; computed once per route list (REQ-N3.05: once per map). */
export function topology(state: GameState): Topology {
  let topo = topologyCache.get(state.routes);
  if (topo) return topo;
  const n = state.planets.length;
  const index = new Map(state.planets.map((p, i) => [p.id, i]));
  const adjacency: number[][] = state.planets.map(() => []);
  for (const [a, b] of state.routes) {
    const i = index.get(a)!;
    const j = index.get(b)!;
    adjacency[i].push(j);
    adjacency[j].push(i);
  }
  const length = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) length[i * n + j] = dist(state.planets[i], state.planets[j]);
  topo = { index, adjacency, length };
  topologyCache.set(state.routes, topo);
  return topo;
}

/**
 * Fastest way from `sourceId` to every planet for a fleet of `owner`: along routes, passing only
 * through own planets (no flying through foreign ones), or straight through open space (slow).
 */
export function planFrom(state: GameState, config: GameConfig, owner: Owner, sourceId: string): Map<string, Plan> {
  const plans = new Map<string, Plan>();
  const { index, adjacency, length } = topology(state);
  const s = index.get(sourceId);
  if (s === undefined) return plans;
  const planets = state.planets;
  const n = planets.length;
  const base = config.fleetSpeed;
  const own = base * config.routes.ownFactor;
  const normal = base * config.routes.normalFactor;
  const time = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  time[s] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && time[i] < Infinity && (u < 0 || time[i] < time[u])) u = i;
    if (u < 0) break;
    done[u] = 1;
    // Fleets continue only from the source or own planets; foreign planets end the flight.
    if (u !== s && planets[u].owner !== owner) continue;
    const uOwn = planets[u].owner === owner;
    for (const v of adjacency[u]) {
      if (done[v]) continue;
      const speed =
        uOwn && planets[v].owner === owner ? own * relayFactorAt(state, config, u, v) : uOwn ? normal * stagingFactorAt(state, config, owner, u, v) : normal;
      const t = time[u] + length[u * n + v] / speed;
      if (t < time[v]) {
        time[v] = t;
        prev[v] = u;
      }
    }
  }
  const spaceSpeed = base * config.routes.spaceFactor;
  for (let t = 0; t < n; t++) {
    if (t === s) continue;
    const target = planets[t];
    const spaceTime = length[s * n + t] / spaceSpeed;
    if (spaceTime < time[t]) {
      plans.set(target.id, { waypoints: [target.id], space: true, seconds: spaceTime, routeSeconds: time[t] });
      continue;
    }
    const waypoints: string[] = [];
    for (let i: number = t; i !== s && i >= 0; i = prev[i]) waypoints.unshift(planets[i].id);
    plans.set(target.id, { waypoints, space: false, seconds: time[t], routeSeconds: time[t] });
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
  let seconds = ((1 - fleet.progress) * dist(from, to)) / legSpeed(state, config, fleet.owner, from, to, fleet.space);
  for (const id of fleet.route) {
    from = to;
    to = findPlanet(state, id);
    if (!from || !to) break;
    seconds += dist(from, to) / legSpeed(state, config, fleet.owner, from, to, false);
  }
  return seconds;
}
