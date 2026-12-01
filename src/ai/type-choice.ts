import type { AiLevelSpec, GameConfig } from '../config';
import type { Rng } from '../sim/rng';
import { topology } from '../sim/routes';
import { relayFactorAt } from '../sim/types-effects';
import type { BuildableType, BuildKind, Faction, GameState, Planet } from '../sim/types';
import { BUILDABLE, isBuildable, maxLevelOf, rateOf } from '../sim/upgrade';
import { terrain } from './situation';

/** What the type choice needs from the controller's decision (REQ-N5.13). */
export interface TypeContext {
  state: GameState;
  config: GameConfig;
  spec: AiLevelSpec;
  faction: Faction;
  rng: Rng;
  front: Set<string>;
  hinterland: Set<string>;
  /** Own planets bordering a hostile planet (decision E17). */
  border: Set<string>;
  /** Hostile strike potential at a planet (ships). */
  strike: (p: Planet) => number;
  /** Types this AI may build; null = all. */
  allowed: readonly BuildableType[] | null;
  /** Tick since which a planet lies in the hinterland without interruption (Medium's change rule). */
  hinterlandSince: ReadonlyMap<string, number>;
}

export interface BuildChoice {
  kind: BuildKind;
  target?: BuildableType;
}

/** Seconds of game the AI still expects (payback horizon). */
export function remainingSeconds(state: GameState, config: GameConfig): number {
  return Math.max(config.ai.minRemaining, config.ai.expectedGame - state.tick / config.tickRate);
}

const allowedTypes = (ctx: TypeContext) => BUILDABLE.filter((t) => !ctx.allowed || ctx.allowed.includes(t));

/** Whether the planet is one of the map's chokepoints (top fifth of the betweenness). */
export function isChokepoint(state: GameState, p: Planet): boolean {
  return terrain(state).chokepoints.has(state.planets.indexOf(p));
}

/** Own route neighbours of a planet. */
function ownRoutes(state: GameState, i: number, owner: Faction): number[] {
  return topology(state).adjacency[i].filter((j) => state.planets[j].owner === owner);
}

/** Whether an own relay lies within two route nodes of the planet. */
function relayNearby(state: GameState, i: number, owner: Faction): boolean {
  const { adjacency } = topology(state);
  const near = new Set([i, ...adjacency[i], ...adjacency[i].flatMap((j) => adjacency[j])]);
  return [...near].some((j) => j !== i && state.planets[j].owner === owner && state.planets[j].type === 'relay');
}

/**
 * Seconds saved per use of the own routes a relay on `p` at `level` would boost and that are not
 * boosted yet (REQ-N5.06): each route's flight time × (1 − 1 / factor).
 */
export function relaySavedSeconds(ctx: TypeContext, p: Planet, level: number): { seconds: number; flow: number } {
  const { state, config, faction } = ctx;
  const { adjacency, length } = topology(state);
  const n = state.planets.length;
  const r = state.planets.indexOf(p);
  const hops = new Map<number, number>([[r, 0]]);
  let frontier = [r];
  for (let d = 1; d <= (level >= 2 ? 2 : 1); d++) {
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
  const speed = config.fleetSpeed * config.routes.ownFactor;
  const gain = 1 - 1 / config.types.relay.factor;
  let saved = 0;
  // Production that flows over the boosted routes: the own planets in the relay's reach.
  let flow = 0;
  for (const [k] of hops) if (state.planets[k].owner === faction) flow += rateOf(state.planets[k], config);
  for (const [u] of hops) {
    for (const v of adjacency[u]) {
      if (v < u || !hops.has(v) || (level < 2 && u !== r && v !== r)) continue;
      const own = (k: number) => k === r || state.planets[k].owner === faction;
      if (!own(u) || !own(v) || relayFactorAt(state, config, u, v) > 1) continue;
      saved += (length[u * n + v] / speed) * gain;
    }
  }
  return { seconds: saved, flow };
}

/**
 * Hard's value of a type on a level, in ships over the remaining game (REQ-N5.13): the production
 * gain for every type; for a fortress also the threat it holds back (strike potential × chokepoint
 * × strength and tower, once per minute); for a relay also the flight time it saves for the
 * production of the own planets in its reach (once per minute).
 */
export function typeValue(ctx: TypeContext, p: Planet, type: BuildableType, level: number): number {
  const { state, config } = ctx;
  const remaining = remainingSeconds(state, config);
  const minutes = remaining / 60;
  const econ = (rateOf({ size: p.size, type, level }, config) - rateOf({ size: p.size }, config)) * remaining;
  if (type === 'shipyard') return econ;
  if (type === 'fortress') {
    const f = config.types.fortress;
    const i = Math.min(level, f.strength.length) - 1;
    const { choke } = terrain(state);
    const top = Math.max(...choke, 1e-9);
    const position = 0.5 + choke[state.planets.indexOf(p)] / top;
    return econ + ctx.strike(p) * position * (f.strength[i] - 1 + f.towerRate[i]) * minutes * config.ai.fortressWeight;
  }
  const relay = relaySavedSeconds(ctx, p, level);
  return econ + relay.seconds * relay.flow * minutes * config.ai.relayWeight;
}

/** Values of all allowed types on level 1 (Hard; also shown in the debug view). */
export function typeValues(ctx: TypeContext, p: Planet): Partial<Record<BuildableType, number>> {
  return Object.fromEntries(allowedTypes(ctx).map((t) => [t, Math.round(typeValue(ctx, p, t, 1))]));
}

/** Type for a planet without type, by level (REQ-N5.13); null = no build here. */
export function chooseType(ctx: TypeContext, p: Planet): BuildableType | null {
  const types = allowedTypes(ctx);
  if (types.length === 0) return null;
  const { state, spec } = ctx;
  if (spec.typeChoice === 'random') {
    const total = types.reduce((s, t) => s + spec.typeMix[t], 0);
    let r = ctx.rng.next() * total;
    for (const t of types) {
      r -= spec.typeMix[t];
      if (r < 0) return t;
    }
    return types[types.length - 1];
  }
  if (spec.typeChoice === 'rules') {
    const pick = (t: BuildableType) => (types.includes(t) ? t : types.includes('shipyard') ? 'shipyard' : types[0]);
    // Fortresses only on chokepoints at the hostile border (E17): on the wide front (E16) they also
    // faced neutral planets and cost Medium games against shipyards only (N5.3 probe: 38–47 % → 53–55 %).
    if (ctx.front.has(p.id)) return ctx.border.has(p.id) && isChokepoint(state, p) ? pick('fortress') : null;
    const i = state.planets.indexOf(p);
    if (ownRoutes(state, i, ctx.faction).length >= ctx.config.ai.relayMinRoutes && !relayNearby(state, i, ctx.faction)) return pick('relay');
    return pick('shipyard');
  }
  let best: BuildableType = types[0];
  for (const t of types) if (typeValue(ctx, p, t, 1) > typeValue(ctx, p, best, 1)) best = t;
  return best;
}

/** The next build of a planet apart from the capital: choose a type, or the next level of its type. */
export function nextBuild(ctx: TypeContext, p: Planet): BuildChoice | null {
  if (p.type === 'none') {
    const target = chooseType(ctx, p);
    return target ? { kind: 'type', target } : null;
  }
  if (!isBuildable(p.type) || p.level >= maxLevelOf(ctx.config, p.type)) return null;
  // Medium builds on the front only fortresses.
  if (ctx.spec.typeChoice === 'rules' && ctx.front.has(p.id) && p.type !== 'fortress') return null;
  return { kind: 'level' };
}

/**
 * Type change (REQ-N5.13): Medium turns a fortress that has lain in the hinterland for
 * `ai.hinterlandChange` seconds into a shipyard; Hard changes when another type is worth at least
 * `ai.changeFactor` times the current one. Easy never changes.
 */
export function changeFor(ctx: TypeContext, p: Planet): BuildChoice | null {
  if (!isBuildable(p.type)) return null;
  const { state, config, spec } = ctx;
  const types = allowedTypes(ctx).filter((t) => t !== p.type);
  if (spec.typeChange === 'hinterland') {
    const since = ctx.hinterlandSince.get(p.id);
    const long = since !== undefined && state.tick - since >= config.ai.hinterlandChange * config.tickRate;
    return p.type === 'fortress' && long && types.includes('shipyard') ? { kind: 'change', target: 'shipyard' } : null;
  }
  if (spec.typeChange !== 'value') return null;
  const current = typeValue(ctx, p, p.type, p.level);
  const level = Math.max(1, p.level - 1);
  let best: BuildChoice | null = null;
  let bestValue = Math.max(current, 1) * config.ai.changeFactor;
  for (const t of types) {
    const v = typeValue(ctx, p, t, level);
    if (v >= bestValue) {
      best = { kind: 'change', target: t };
      bestValue = v;
    }
  }
  return best;
}
