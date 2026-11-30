import type { GameConfig } from '../config';
import { topology } from '../sim/routes';
import type { Faction, GameState, Route } from '../sim/types';

/** What depends only on the map (REQ-N3.05): computed once per map. */
export interface Terrain {
  /** Shortest route distance between planets i and j (world units), Infinity if unconnected. */
  routeDistance: Float64Array;
  /**
   * Chokepoint value per planet: share of shortest route paths between all other planet pairs
   * that pass through the planet (betweenness, ties split), 0..1.
   */
  choke: number[];
  /** Planets in the top fifth of the chokepoint value. */
  chokepoints: Set<number>;
}

const terrainCache = new WeakMap<readonly Route[], Terrain>();

/** Brandes' algorithm on the weighted route graph. */
export function terrain(state: GameState): Terrain {
  const cached = terrainCache.get(state.routes);
  if (cached) return cached;
  const { adjacency, length } = topology(state);
  const n = state.planets.length;
  const routeDistance = new Float64Array(n * n).fill(Infinity);
  const between = new Float64Array(n);
  for (let s = 0; s < n; s++) {
    const dist = new Float64Array(n).fill(Infinity);
    const sigma = new Float64Array(n);
    const preds: number[][] = Array.from({ length: n }, () => []);
    const order: number[] = [];
    const done = new Uint8Array(n);
    dist[s] = 0;
    sigma[s] = 1;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0) break;
      done[u] = 1;
      order.push(u);
      for (const v of adjacency[u]) {
        const d = dist[u] + length[u * n + v];
        if (d < dist[v] - 1e-9) {
          dist[v] = d;
          sigma[v] = sigma[u];
          preds[v] = [u];
        } else if (Math.abs(d - dist[v]) <= 1e-9) {
          sigma[v] += sigma[u];
          preds[v].push(u);
        }
      }
    }
    for (let t = 0; t < n; t++) routeDistance[s * n + t] = dist[t];
    const delta = new Float64Array(n);
    for (let k = order.length - 1; k >= 0; k--) {
      const w = order[k];
      for (const v of preds[w]) delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      if (w !== s) between[w] += delta[w];
    }
  }
  const pairs = (n - 1) * (n - 2);
  const choke = Array.from(between, (b) => (pairs > 0 ? b / pairs : 0));
  const sorted = [...choke].sort((a, b) => b - a);
  const threshold = sorted[Math.max(0, Math.ceil(n / 5) - 1)] ?? Infinity;
  const chokepoints = new Set(choke.map((c, i) => (c > 0 && c >= threshold ? i : -1)).filter((i) => i >= 0));
  const result = { routeDistance, choke, chokepoints };
  terrainCache.set(state.routes, result);
  return result;
}

/** Per-decision picture for one faction. */
export interface Situation {
  /** Own planets with a route to a foreign planet (neutral included, PO decision E16) or hostile strength in reach. */
  front: Set<string>;
  hinterland: Set<string>;
  /** Hostile strength in reach minus own ships, per front planet (≥ 0). */
  need: Map<string, number>;
  /** Number of own route-connected parts a planet would join if owned (2+ means it links parts). */
  links: Map<string, number>;
}

export function situation(state: GameState, config: GameConfig, me: Faction): Situation {
  const { adjacency } = topology(state);
  const { routeDistance } = terrain(state);
  const n = state.planets.length;
  const reach = config.ai.frontReach * config.fleetSpeed;
  const front = new Set<string>();
  const hinterland = new Set<string>();
  const need = new Map<string, number>();

  // Own parts: connected components of the own planets along routes.
  const part = new Int32Array(n).fill(-1);
  let parts = 0;
  state.planets.forEach((p, i) => {
    if (p.owner !== me || part[i] >= 0) return;
    const stack = [i];
    part[i] = parts;
    while (stack.length) {
      const u = stack.pop()!;
      for (const v of adjacency[u]) {
        if (part[v] < 0 && state.planets[v].owner === me) {
          part[v] = parts;
          stack.push(v);
        }
      }
    }
    parts += 1;
  });

  state.planets.forEach((p, i) => {
    if (p.owner !== me) return;
    const foreignNeighbour = adjacency[i].some((j) => state.planets[j].owner !== me);
    let hostile = 0;
    for (let j = 0; j < n; j++) {
      const q = state.planets[j];
      if (q.owner === me || q.owner === 'neutral') continue;
      if (routeDistance[j * n + i] <= reach) hostile += q.ships;
    }
    for (const f of state.fleets) if (f.owner !== me && f.targetId === p.id) hostile += f.ships;
    if (foreignNeighbour || hostile > 0) {
      front.add(p.id);
      need.set(p.id, Math.max(0, Math.ceil(hostile * config.ai.threatShare) - p.ships));
    } else {
      hinterland.add(p.id);
    }
  });

  const links = new Map<string, number>();
  state.planets.forEach((p, i) => {
    if (p.owner === me) return;
    const touching = new Set(adjacency[i].map((j) => part[j]).filter((c) => c >= 0));
    links.set(p.id, touching.size);
  });
  return { front, hinterland, need, links };
}

/**
 * Own planets with a route to a hostile (non-neutral) planet: the border with the enemy. Used by
 * the figure "ships at the front" (decision E17); the AI itself keeps the wider front of E16.
 */
export function hostileBorder(state: GameState, me: Faction): Set<string> {
  const { adjacency } = topology(state);
  const border = new Set<string>();
  state.planets.forEach((p, i) => {
    if (p.owner !== me) return;
    if (adjacency[i].some((j) => state.planets[j].owner !== me && state.planets[j].owner !== 'neutral')) border.add(p.id);
  });
  return border;
}
