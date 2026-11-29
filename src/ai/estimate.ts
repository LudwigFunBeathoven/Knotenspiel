import type { AiLevelSpec, GameConfig } from '../config';
import { findBattle, findPlanet } from '../sim/state';
import type { Faction, GameState, Planet } from '../sim/types';
import { travelSeconds } from './paths';

/** Seconds until a fleet reaches its target. */
export function fleetEta(state: GameState, config: GameConfig, fleet: GameState['fleets'][number]): number {
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return 0;
  return travelSeconds(from, to, config) * (1 - fleet.progress);
}

/** Ships a planet produces within `seconds`, respecting its cap and a running siege. */
export function productionWithin(state: GameState, config: GameConfig, planet: Planet, seconds: number): number {
  if (planet.owner === 'neutral' || (planet.owner === 'enemy' && !config.enemyProduces)) return 0;
  if (findBattle(state, planet.id)) return 0;
  const room = config.capBySize[planet.size] - planet.ships;
  if (room <= 0) return 0;
  return Math.min(room, Math.floor(config.productionPerSecondBySize[planet.size] * seconds));
}

/** Ships of `me` already committed to a planet: fleets on the way and attackers in a battle there. */
export function committed(state: GameState, me: Faction, planetId: string): number {
  const fleets = state.fleets.filter((f) => f.owner === me && f.toId === planetId).reduce((s, f) => s + f.ships, 0);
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
    if (f.toId !== target.id || f.owner === me) continue;
    if (fleetEta(state, config, f) > seconds) continue;
    garrison += f.owner === target.owner ? f.ships : -f.ships;
  }
  const battle = findBattle(state, target.id);
  for (const a of battle?.attackers ?? []) if (a.owner !== me) garrison -= a.ships;
  return Math.max(0, garrison);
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
    const incoming = state.fleets.filter((f) => f.toId === planet.id && f.owner !== me);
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
  const rate = planet.owner === 'neutral' ? 0 : config.productionPerSecondBySize[planet.size];
  let strongest = 0;
  for (const q of state.planets) {
    if (q.owner === me || q.owner === 'neutral' || q === planet) continue;
    strongest = Math.max(strongest, q.ships * config.ai.threatShare - rate * travelSeconds(q, planet, config));
  }
  const incoming = state.fleets.filter((f) => f.toId === planet.id && f.owner !== me).reduce((s, f) => s + f.ships, 0);
  return Math.ceil(strongest + incoming);
}
