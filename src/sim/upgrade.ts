import type { GameConfig, TypeEconomy } from '../config';
import { findBattle, findPlanet } from './state';
import type { BuildableType, BuildKind, Faction, GameState, Owner, Planet, PlanetSize, PlanetType } from './types';

export const BUILDABLE: readonly BuildableType[] = ['shipyard', 'fortress', 'relay'];

export const isBuildable = (t: PlanetType | undefined): t is BuildableType => t === 'shipyard' || t === 'fortress' || t === 'relay';

/** What production and cap depend on. */
export interface Upgradable {
  size: PlanetSize;
  type?: PlanetType;
  level?: number;
}

function economy(config: GameConfig, type: PlanetType | undefined): TypeEconomy | null {
  return type && type !== 'none' ? config.types[type] : null;
}

/** Highest level of a type (0 without type). */
export function maxLevelOf(config: GameConfig, type: PlanetType): number {
  return economy(config, type)?.maxLevel ?? 0;
}

/** Ships per second (REQ-N5.01): rate of the size × (1 + p × level). */
export function rateOf(p: Upgradable, config: GameConfig): number {
  const e = economy(config, p.type);
  return config.productionPerSecondBySize[p.size] * (1 + (e ? e.production * (p.level ?? 0) : 0));
}

/** Cap (REQ-N5.01): cap of the size × (1 + c × level), rounded down. */
export function capOf(p: Upgradable, config: GameConfig): number {
  const e = economy(config, p.type);
  return Math.floor(config.capBySize[p.size] * (1 + (e ? e.cap * (p.level ?? 0) : 0)) + 1e-9);
}

/** The faction's capital, if it has one. */
export function capitalOf(state: GameState, owner: Owner): Planet | undefined {
  return owner === 'neutral' ? undefined : state.planets.find((p) => p.owner === owner && p.type === 'capital');
}

/** Cost factor at the start of a build (REQ-N5.03): +escalationPerPlanet per planet held beyond the first. */
export function escalationOf(state: GameState, config: GameConfig, owner: Owner): number {
  const held = state.planets.filter((p) => p.owner === owner).length;
  return 1 + config.upgrade.escalationPerPlanet * Math.max(0, held - 1);
}

/** Cost before the surcharge. */
function baseCost(state: GameState, config: GameConfig, planet: Planet, kind: BuildKind): number {
  const u = config.upgrade;
  switch (kind) {
    case 'type':
    case 'change':
      return u.cost[0] * planet.size;
    case 'level':
      return u.cost[Math.min(planet.level, u.cost.length - 1)] * planet.size;
    case 'capital-level':
      return u.capitalCost[Math.min(planet.level, u.capitalCost.length - 1)] * planet.size;
    case 'relocate':
      return (capitalOf(state, planet.owner) ? u.relocateCost : u.reelectCost) * planet.size;
  }
}

/** Cost of a build on `planet` for its owner, with the surcharge, rounded up. */
export function upgradeCostOf(state: GameState, config: GameConfig, planet: Planet, kind: BuildKind): number {
  return Math.ceil(baseCost(state, config, planet, kind) * escalationOf(state, config, planet.owner) - 1e-9);
}

/**
 * Seconds a build takes (REQ-N6.03): with 'linear' scaling the level it builds × the base time (type
 * choice = level 1); type change, relocation and re-election `slowFactor` × the base time at any level.
 * `level` is the planet's current level.
 */
export function buildSeconds(config: GameConfig, kind: BuildKind, level = 0): number {
  const u = config.upgrade;
  if (kind === 'change' || kind === 'relocate') return u.buildTime * u.slowFactor;
  if (u.buildTimeScaling === 'flat' || kind === 'type') return u.buildTime;
  return u.buildTime * (level + 1);
}

/** Whether the faction may make a planet its capital now: relocation once, re-election after every loss. */
export function relocationOpen(state: GameState, owner: Owner): boolean {
  if (owner === 'neutral') return false;
  if (state.planets.some((p) => p.owner === owner && p.build?.kind === 'relocate')) return false;
  return !capitalOf(state, owner) || state.relocation[owner as Faction] === 'open';
}

export type UpgradeError = 'invalid-planet' | 'busy' | 'in-battle' | 'invalid-kind' | 'max-level' | 'no-relocation' | 'too-expensive';

/** Why a build order would fail, or null if it is valid. */
export function upgradeError(
  state: GameState,
  config: GameConfig,
  owner: Owner,
  planetId: string,
  kind: BuildKind,
  target?: BuildableType,
): UpgradeError | null {
  const planet = findPlanet(state, planetId);
  if (!planet || planet.owner !== owner || owner === 'neutral') return 'invalid-planet';
  if (planet.build) return 'busy';
  if (findBattle(state, planet.id)) return 'in-battle';
  switch (kind) {
    case 'type':
      if (planet.type !== 'none' || !isBuildable(target)) return 'invalid-kind';
      break;
    case 'level':
      if (!isBuildable(planet.type)) return 'invalid-kind';
      if (planet.level >= maxLevelOf(config, planet.type)) return 'max-level';
      break;
    case 'change':
      if (!isBuildable(planet.type) || !isBuildable(target) || target === planet.type) return 'invalid-kind';
      break;
    case 'capital-level':
      if (planet.type !== 'capital') return 'invalid-kind';
      if (planet.level >= maxLevelOf(config, 'capital')) return 'max-level';
      break;
    case 'relocate':
      if (planet.type === 'capital') return 'invalid-kind';
      if (!relocationOpen(state, owner)) return 'no-relocation';
      break;
  }
  if (planet.ships < upgradeCostOf(state, config, planet, kind)) return 'too-expensive';
  return null;
}

/**
 * The single entry point for builds, used by input, AI and bot runner (REQ-N5.02, N5.03, N5.07).
 * Pays from the planet's stock and starts the build.
 */
export function orderUpgrade(
  state: GameState,
  config: GameConfig,
  owner: Owner,
  planetId: string,
  kind: BuildKind,
  target?: BuildableType,
): { ok: true; cost: number } | { ok: false; error: UpgradeError } {
  const error = upgradeError(state, config, owner, planetId, kind, target);
  if (error) return { ok: false, error };
  const planet = findPlanet(state, planetId)!;
  const cost = upgradeCostOf(state, config, planet, kind);
  const ticks = Math.max(1, Math.round(buildSeconds(config, kind, planet.level) * config.tickRate));
  planet.ships -= cost;
  planet.build = { kind, ticksLeft: ticks, totalTicks: ticks, cost, ...(kind === 'type' || kind === 'change' ? { target } : {}) };
  state.events.push({ type: 'build-start', planetId, owner, kind, cost, escalation: escalationOf(state, config, owner), ...(planet.build.target ? { target: planet.build.target } : {}) });
  return { ok: true, cost };
}

/** What a build step needs; shared by the simulation and the AI forecast. */
export interface BuildLike {
  type: PlanetType;
  level: number;
  build: Planet['build'];
}

/** Applies a finished build to the planet itself (the old capital of a relocation is handled by advanceBuilds). */
function applyBuild(p: BuildLike): void {
  const b = p.build!;
  switch (b.kind) {
    case 'type':
      p.type = b.target!;
      p.level = 1;
      break;
    case 'change':
      p.type = b.target!;
      p.level = Math.max(1, p.level - 1);
      break;
    case 'level':
    case 'capital-level':
      p.level += 1;
      break;
    case 'relocate':
      p.type = 'capital';
      p.level = 0;
      break;
  }
}

/**
 * One tick of building for one planet: a build that reached zero last tick takes effect now
 * ('applied'); a running build counts down and reports 'ended' when it reaches zero. During a
 * build the old type keeps working.
 */
export function buildTick(p: BuildLike): 'applied' | 'ended' | null {
  const build = p.build;
  if (!build) return null;
  if (build.ticksLeft <= 0) {
    applyBuild(p);
    p.build = null;
    return 'applied';
  }
  build.ticksLeft -= 1;
  return build.ticksLeft === 0 ? 'ended' : null;
}

/** One tick of building on all planets (REQ-N4.03). Mutates the state. */
export function advanceBuilds(state: GameState, config: GameConfig): void {
  void config;
  for (const planet of state.planets) {
    const kind = planet.build?.kind;
    if (!kind) continue;
    if (kind === 'relocate' && planet.build!.ticksLeft <= 0 && planet.owner !== 'neutral') {
      // Relocation: the old capital becomes a planet without type and the relocation is used up.
      // Without an old capital (it was lost meanwhile) this is a re-election.
      const old = capitalOf(state, planet.owner);
      if (old) {
        old.type = 'none';
        old.level = 0;
        // A build still running on the old capital ends without effect, as on capture (N6.4: it
        // left a planet without type on level 1).
        if (old.build) {
          state.events.push({ type: 'build-abort', planetId: old.id, owner: old.owner, kind: old.build.kind });
          old.build = null;
        }
        state.relocation[planet.owner] = 'used';
      }
    }
    const result = buildTick(planet);
    if (result === 'applied') state.version += 1;
    if (result === 'ended') state.events.push({ type: 'build-end', planetId: planet.id, owner: planet.owner, kind });
  }
}

/** What a capture does to the type (REQ-N5.08); shared with the AI forecast. */
export function captureLoss(planet: { type: PlanetType; level: number; build?: Planet['build'] }): { lost: number; taken: number; capitalLost: boolean } {
  const before = planet.level;
  const capitalLost = planet.type === 'capital';
  if (capitalLost) {
    planet.type = 'none';
    planet.level = 0;
  } else if (isBuildable(planet.type)) {
    planet.level = Math.max(1, planet.level - 1);
  }
  planet.build = null;
  return { lost: capitalLost ? before : before - planet.level, taken: planet.level, capitalLost };
}

/** Emits the events of a capture (aborted build, type and levels) and marks the change. */
export function onCaptured(state: GameState, planet: Planet, from: Owner, before: { type: PlanetType; level: number; build: Planet['build'] }): void {
  if (before.build) state.events.push({ type: 'build-abort', planetId: planet.id, owner: from, kind: before.build.kind });
  state.events.push({
    type: 'type-capture',
    planetId: planet.id,
    from,
    to: planet.owner,
    planetType: before.type,
    lost: before.type === 'capital' ? before.level : before.level - planet.level,
    taken: planet.level,
    capitalLost: before.type === 'capital',
  });
  state.version += 1;
}
