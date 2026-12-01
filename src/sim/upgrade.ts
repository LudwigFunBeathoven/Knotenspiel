import type { GameConfig } from '../config';
import { findBattle, findPlanet } from './state';
import type { Faction, GameState, Owner, Planet, PlanetSize, UpgradeCommand } from './types';

/** What production and cap depend on. */
export interface Upgradable {
  size: PlanetSize;
  level?: number;
  capital?: boolean;
}

/** Multiplier on production and cap (REQ-N4.01): 1 + levelBonus × level, +capitalBonus for the capital. */
export function multiplier(p: Upgradable, config: GameConfig): number {
  return 1 + config.upgrade.levelBonus * (p.level ?? 0) + (p.capital ? config.upgrade.capitalBonus : 0);
}

/** Ships per second. */
export function rateOf(p: Upgradable, config: GameConfig): number {
  return config.productionPerSecondBySize[p.size] * multiplier(p, config);
}

/** Cap, rounded down. */
export function capOf(p: Upgradable, config: GameConfig): number {
  return Math.floor(config.capBySize[p.size] * multiplier(p, config));
}

/** Levels a faction holds or is building (counts for the surcharge; the capital does not). */
export function heldLevels(state: GameState, owner: Owner): number {
  let n = 0;
  for (const p of state.planets) {
    if (p.owner !== owner) continue;
    n += p.level;
    if (p.build?.kind === 'level') n += 1;
  }
  return n;
}

/** Cost of the next level on `planet` for its owner (REQ-N4.02); `pending` = levels ordered but not yet applied. */
export function levelCost(state: GameState, config: GameConfig, planet: Planet, pending = 0): number {
  const base = config.upgrade.cost[planet.level] * planet.size;
  return Math.ceil(base * (1 + config.upgrade.escalation * (heldLevels(state, planet.owner) + pending)) - 1e-9);
}

/** Cost of the capital on `planet` (no surcharge; higher after a lost capital with rule 'rebuild'). */
export function capitalCost(state: GameState, config: GameConfig, planet: Planet): number {
  const factor = planet.owner !== 'neutral' && state.capitalChoice[planet.owner] === 'rebuild' ? config.upgrade.rebuildCostFactor : 1;
  return config.upgrade.capitalCost * planet.size * factor;
}

/** Whether the faction may still start a capital (no finished capital, no capital build running, choice not used up). */
export function capitalAvailable(state: GameState, owner: Owner): boolean {
  if (owner === 'neutral' || state.capitalChoice[owner] === 'done') return false;
  return !state.planets.some((p) => p.owner === owner && (p.capital || p.build?.kind === 'capital'));
}

export type UpgradeError = 'invalid-planet' | 'busy' | 'in-battle' | 'max-level' | 'no-capital' | 'too-expensive';

export function upgradeCostOf(state: GameState, config: GameConfig, planet: Planet, kind: UpgradeCommand['kind']): number {
  return kind === 'level' ? levelCost(state, config, planet) : capitalCost(state, config, planet);
}

/** Why an upgrade order would fail, or null if it is valid. */
export function upgradeError(state: GameState, config: GameConfig, owner: Owner, planetId: string, kind: UpgradeCommand['kind']): UpgradeError | null {
  const planet = findPlanet(state, planetId);
  if (!planet || planet.owner !== owner || owner === 'neutral') return 'invalid-planet';
  if (planet.build) return 'busy';
  if (findBattle(state, planet.id)) return 'in-battle';
  if (kind === 'level' && planet.level >= config.upgrade.maxLevel) return 'max-level';
  if (kind === 'capital' && !capitalAvailable(state, owner)) return 'no-capital';
  if (planet.ships < upgradeCostOf(state, config, planet, kind)) return 'too-expensive';
  return null;
}

/**
 * The single entry point for upgrades and the capital, used by input, AI and bot runner
 * (REQ-N4.02–N4.05). Pays from the planet's stock and starts the build.
 */
export function orderUpgrade(
  state: GameState,
  config: GameConfig,
  owner: Owner,
  planetId: string,
  kind: UpgradeCommand['kind'],
): { ok: true; cost: number } | { ok: false; error: UpgradeError } {
  const error = upgradeError(state, config, owner, planetId, kind);
  if (error) return { ok: false, error };
  const planet = findPlanet(state, planetId)!;
  const cost = upgradeCostOf(state, config, planet, kind);
  const seconds = config.upgrade.buildTime * (kind === 'capital' ? config.upgrade.capitalTimeFactor : 1);
  const ticks = Math.max(1, Math.round(seconds * config.tickRate));
  planet.ships -= cost;
  planet.build = { kind, ticksLeft: ticks, totalTicks: ticks, cost };
  state.events.push({ type: 'build-start', planetId, owner, kind, cost });
  return { ok: true, cost };
}

/** What a build step needs; shared by the simulation and the AI forecast. */
export interface BuildLike {
  level: number;
  capital: boolean;
  build: Planet['build'];
}

/**
 * One tick of building for one planet: a build that reached zero last tick takes effect now
 * ('applied'); a running build counts down and reports 'ended' when it reaches zero.
 */
export function buildTick(p: BuildLike, config: GameConfig): 'applied' | 'ended' | null {
  const build = p.build;
  if (!build) return null;
  if (build.ticksLeft <= 0) {
    if (build.kind === 'level') p.level = Math.min(config.upgrade.maxLevel, p.level + 1);
    else p.capital = true;
    p.build = null;
    return 'applied';
  }
  build.ticksLeft -= 1;
  return build.ticksLeft === 0 ? 'ended' : null;
}

/** One tick of building on all planets (REQ-N4.03). Mutates the state. */
export function advanceBuilds(state: GameState, config: GameConfig): void {
  for (const planet of state.planets) {
    const kind = planet.build?.kind;
    if (!kind) continue;
    const result = buildTick(planet, config);
    if (result === 'applied' && kind === 'capital' && planet.owner !== 'neutral') state.capitalChoice[planet.owner] = 'done';
    if (result === 'ended') state.events.push({ type: 'build-end', planetId: planet.id, owner: planet.owner, kind });
  }
}

/** What a capture does to upgrades (REQ-N4.04); shared with the AI forecast. */
export function captureLoss(planet: { level?: number; capital?: boolean; build?: Planet['build'] }, config: GameConfig): { lost: number; taken: number } {
  const before = planet.level ?? 0;
  const after = config.upgrade.levelLoss === 'all' ? 0 : Math.max(0, before - config.upgrade.levelLoss);
  planet.level = after;
  planet.capital = false;
  planet.build = null;
  return { lost: before - after, taken: after };
}

/** Records the effects of a capture on the losing faction's capital choice and emits events. */
export function onCaptured(state: GameState, config: GameConfig, planet: Planet, from: Owner, before: { level: number; capital: boolean; build: Planet['build'] }): void {
  if (before.build) state.events.push({ type: 'build-abort', planetId: planet.id, owner: from, kind: before.build.kind });
  if (before.capital && from !== 'neutral') {
    state.capitalChoice[from as Faction] = config.upgrade.capitalLoss === 'rebuild' ? 'rebuild' : 'done';
  }
  const lost = before.level - planet.level;
  state.events.push({ type: 'level-capture', planetId: planet.id, from, to: planet.owner, lost, taken: planet.level, capitalLost: before.capital });
}
