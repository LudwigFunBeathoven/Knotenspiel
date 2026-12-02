import type { GameConfig } from '../config';
import { topology } from './routes';
import type { GameState, PlanetType } from './types';

/**
 * Defender strength at a planet (REQ-N5.04): a fortress makes the attacker lose `strength` ships per
 * exchange; also for neutral fortresses and during a build. 1 elsewhere.
 */
export function defenderStrength(p: { type?: PlanetType; level?: number }, config: GameConfig): number {
  if (p.type !== 'fortress') return 1;
  const s = config.types.fortress.strength;
  return s[Math.min(Math.max(1, p.level ?? 1), s.length) - 1];
}

interface RelayCache {
  version: number;
  routes: GameState['routes'];
  /** Boosted routes as "i,j" with planet indices i < j. */
  boosted: Set<string>;
  /** Attack routes (R1) as "owner|i>j": from an own planet i to a foreign or neutral planet j. */
  staging: Set<string>;
}

const relayCache = new WeakMap<GameState, RelayCache>();

const key = (i: number, j: number) => (i < j ? `${i},${j}` : `${j},${i}`);

/**
 * Own routes a relay boosts (REQ-N5.06): level 1 the routes ending at the relay, level 2 also every
 * route whose both ends lie within two nodes of it (counted over all routes). Only routes whose both
 * ends belong to the relay's owner; several relays do not stack. Routes in reach from an own to a
 * foreign planet are the attack routes of R1. Recomputed when `state.version` changes (captures and
 * finished builds), not every tick.
 */
export function boostedRoutes(state: GameState): Set<string> {
  return relayNet(state).boosted;
}

function relayNet(state: GameState): RelayCache {
  const cached = relayCache.get(state);
  if (cached && cached.version === state.version && cached.routes === state.routes) return cached;
  const net = computeRelayNet(state);
  relayCache.set(state, net);
  return net;
}

/**
 * Invariant (REQ-N6.12): the cached relay network matches one computed from the current owners and
 * types. False means someone changed owner, type or level without raising `state.version`.
 */
export function relayNetConsistent(state: GameState): boolean {
  const cached = relayNet(state);
  const fresh = computeRelayNet(state);
  const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));
  return same(cached.boosted, fresh.boosted) && same(cached.staging, fresh.staging);
}

function computeRelayNet(state: GameState): RelayCache {
  const { adjacency } = topology(state);
  const boosted = new Set<string>();
  const staging = new Set<string>();
  state.planets.forEach((relay, r) => {
    if (relay.type !== 'relay' || relay.owner === 'neutral') return;
    const owner = relay.owner;
    const reach = relay.level >= 2 ? 2 : 1;
    const hops = new Map<number, number>([[r, 0]]);
    let frontier = [r];
    for (let d = 1; d <= reach; d++) {
      const next: number[] = [];
      for (const u of frontier) {
        for (const v of adjacency[u]) {
          if (hops.has(v)) continue;
          hops.set(v, d);
          next.push(v);
        }
      }
      frontier = next;
    }
    for (const [u] of hops) {
      for (const v of adjacency[u]) {
        if (reach === 1 && u !== r && v !== r) continue;
        if (!hops.has(v)) continue;
        const ownU = state.planets[u].owner === owner;
        const ownV = state.planets[v].owner === owner;
        if (ownU && ownV) boosted.add(key(u, v));
        else if (ownU) staging.add(`${owner}|${u}>${v}`);
      }
    }
  });
  return { version: state.version, routes: state.routes, boosted, staging };
}

/**
 * Factor for a fleet of `owner` leaving its own planet i towards a foreign or neutral planet j on a
 * route in a relay's reach (R1 "Aufmarsch", REQ-N6.02); 1 elsewhere or when `attackFactor` is 1.
 */
export function stagingFactorAt(state: GameState, config: GameConfig, owner: string, i: number, j: number): number {
  const f = config.types.relay.attackFactor;
  return f !== 1 && relayNet(state).staging.has(`${owner}|${i}>${j}`) ? f : 1;
}

export function stagingFactor(state: GameState, config: GameConfig, owner: string, fromId: string, toId: string): number {
  if (config.types.relay.attackFactor === 1) return 1;
  const { index } = topology(state);
  const i = index.get(fromId);
  const j = index.get(toId);
  return i === undefined || j === undefined ? 1 : stagingFactorAt(state, config, owner, i, j);
}

/** Speed factor of a relay on the route between two planets (1 if not boosted). */
export function relayFactor(state: GameState, config: GameConfig, fromId: string, toId: string): number {
  const { index } = topology(state);
  const i = index.get(fromId);
  const j = index.get(toId);
  if (i === undefined || j === undefined) return 1;
  return boostedRoutes(state).has(key(i, j)) ? config.types.relay.factor : 1;
}

/** Same for planet indices (route planning). */
export function relayFactorAt(state: GameState, config: GameConfig, i: number, j: number): number {
  return boostedRoutes(state).has(key(i, j)) ? config.types.relay.factor : 1;
}
