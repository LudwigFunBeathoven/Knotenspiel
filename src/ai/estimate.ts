import type { AiLevelSpec, GameConfig } from '../config';
import { findBattle } from '../sim/state';
import type { Faction, GameState, Planet } from '../sim/types';
import { towerOf } from '../sim/tower';
import { defenderStrength } from '../sim/types-effects';
import { capOf, rateOf } from '../sim/upgrade';
import { fleetEta } from './paths';
import { terrain } from './situation';


/** Ships a planet produces within `seconds`, respecting its cap and a running siege. */
export function productionWithin(state: GameState, config: GameConfig, planet: Planet, seconds: number): number {
  if (planet.owner === 'neutral' || (planet.owner === 'enemy' && !config.enemyProduces)) return 0;
  if (!config.battle.siegeProduction && findBattle(state, planet.id)) return 0;
  const room = capOf(planet, config) - planet.ships;
  if (room <= 0) return 0;
  return Math.min(room, Math.floor(rateOf(planet, config) * seconds));
}

/** Ships of `me` already committed to a planet: fleets on the way and attackers in a battle there. */
export function committed(state: GameState, me: Faction, planetId: string): number {
  const fleets = state.fleets.filter((f) => f.owner === me && f.targetId === planetId).reduce((s, f) => s + f.ships, 0);
  const battle = findBattle(state, planetId);
  const fighting = battle?.attackers.filter((a) => a.owner === me).reduce((s, a) => s + a.ships, 0) ?? 0;
  return fleets + fighting;
}

/**
 * Expected garrison of a foreign planet when a fleet of `me` arrives after `seconds`,
 * at the level's estimate quality (REQ-N2.05).
 */
export function expectedGarrison(
  state: GameState,
  config: GameConfig,
  spec: AiLevelSpec,
  me: Faction,
  target: Planet,
  seconds: number,
): number {
  let garrison = target.ships;
  if (spec.estimate === 'current') return garrison;
  garrison += productionWithin(state, config, target, seconds);
  if (spec.estimate === 'production') return garrison;
  for (const f of state.fleets) {
    if (f.targetId !== target.id || f.owner === me) continue;
    if (fleetEta(state, config, f) > seconds) continue;
    garrison += f.owner === target.owner ? f.ships : -f.ships;
  }
  const battle = findBattle(state, target.id);
  for (const a of battle?.attackers ?? []) if (a.owner !== me) garrison -= a.ships;
  return Math.max(0, garrison);
}

/**
 * Smallest attack that takes a garrison which keeps producing `rate` ships/s during the siege
 * (siege production, REQ-N2.04): attackers ≥ strength × (garrison + rate × duration) + tower losses,
 * with the duration from the battle rate at the mean total. A fortress adds its strength and its
 * tower shooting `towerRate` ships/s during the approach (`approach` seconds in range) and the battle
 * (REQ-N5.15). Upgraded planets produce a lot (REQ-N4.12).
 */
export function siegeNeed(garrison: number, rate: number, config: GameConfig, strength = 1, towerRate = 0, approach = 0): number {
  if (!(garrison > 0) || !Number.isFinite(garrison)) return garrison;
  const prod = config.battle.siegeProduction && rate > 0 ? rate : 0;
  if (prod === 0 && strength === 1 && towerRate === 0) return garrison;
  const { baseRate, perShip } = config.battle;
  const enough = (a: number) => {
    const speed = baseRate + (perShip * (a + garrison)) / 2;
    if (speed <= prod) return false;
    const seconds = garrison / (speed - prod);
    return a >= strength * (garrison + prod * seconds) + towerRate * (seconds + approach);
  };
  let lo = garrison;
  let hi = garrison * 2 + 1;
  for (let i = 0; i < 30 && !enough(hi); i++) hi *= 2;
  for (let i = 0; i < 12 && hi - lo > 0.5; i++) {
    const mid = (lo + hi) / 2;
    if (enough(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * Ships an attack on `planet` needs for an expected garrison: siege production of an owned planet;
 * with `towerAware` also a fortress's strength and its tower during approach and battle (REQ-N5.15).
 */
export function targetNeed(planet: Planet, expected: number, config: GameConfig, towerAware: boolean): number {
  const tower = towerAware ? towerOf(planet, config) : null;
  const strength = towerAware ? defenderStrength(planet, config) : 1;
  const approach = tower ? tower.range / config.fleetSpeed : 0;
  const rate = planet.owner === 'neutral' ? 0 : rateOf(planet, config);
  return siegeNeed(expected, rate, config, strength, tower?.rate ?? 0, approach);
}

export interface Threat {
  planet: Planet;
  /** Hostile ships on the way or fighting there. */
  hostile: number;
  /** Seconds until the first hostile fleet arrives (0 if already fighting). */
  eta: number;
  /** Ships missing to hold the planet, at least 1 when threatened. */
  deficit: number;
}

/** Own planets that will fall unless reinforced. */
export function threats(state: GameState, config: GameConfig, me: Faction): Threat[] {
  const result: Threat[] = [];
  for (const planet of state.planets) {
    if (planet.owner !== me) continue;
    const incoming = state.fleets.filter((f) => f.targetId === planet.id && f.owner !== me);
    const battle = findBattle(state, planet.id);
    const fighting = battle?.attackers.reduce((s, a) => s + a.ships, 0) ?? 0;
    const hostile = incoming.reduce((s, f) => s + f.ships, 0) + fighting;
    if (hostile === 0) continue;
    const eta = fighting > 0 ? 0 : Math.min(...incoming.map((f) => fleetEta(state, config, f)));
    const lastEta = Math.max(0, ...incoming.map((f) => fleetEta(state, config, f)));
    const defence = planet.ships + productionWithin(state, config, planet, eta) + committed(state, me, planet.id);
    if (hostile >= defence) result.push({ planet, hostile, eta: Math.min(eta, lastEta), deficit: hostile - defence + 1 });
  }
  return result;
}

/**
 * Strongest strike a single hostile planet could land on `planet`: a share of its garrison minus what
 * `planet` produces while that strike is under way; plus hostile fleets already heading there.
 */
export function strikePotential(state: GameState, config: GameConfig, me: Faction, planet: Planet): number {
  const rate = planet.owner === 'neutral' ? 0 : rateOf(planet, config);
  // Strike time from the map's precomputed route distances (normal route speed) or straight through
  // open space; cheaper than planning every hostile planet's way and close enough for an estimate.
  const { routeDistance } = terrain(state);
  const n = state.planets.length;
  const j = state.planets.indexOf(planet);
  const routeSpeed = config.fleetSpeed * config.routes.normalFactor;
  const spaceSpeed = config.fleetSpeed * config.routes.spaceFactor;
  let strongest = 0;
  state.planets.forEach((q, i) => {
    if (q.owner === me || q.owner === 'neutral' || q === planet) return;
    const seconds = Math.min(routeDistance[i * n + j] / routeSpeed, Math.hypot(q.x - planet.x, q.y - planet.y) / spaceSpeed);
    strongest = Math.max(strongest, q.ships * config.ai.threatShare - rate * seconds);
  });
  const incoming = state.fleets.filter((f) => f.targetId === planet.id && f.owner !== me).reduce((s, f) => s + f.ships, 0);
  return Math.ceil(strongest + incoming);
}
