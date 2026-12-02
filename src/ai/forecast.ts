import type { GameConfig } from '../config';
import { siegeTick, type SiegeLike } from '../sim/battle';
import { progressPerTick } from '../sim/fleet';
import { producesFor, productionTick } from '../sim/production';
import { towerOf } from '../sim/tower';
import { buildTick, capOf, rateOf } from '../sim/upgrade';
import { legSpeed } from '../sim/routes';
import { findBattle, findPlanet } from '../sim/state';
import type { Fleet, GameState, Owner, Planet } from '../sim/types';
import type { Threat } from './estimate';

// Same tolerance as the simulation's movement.
const EPSILON = 1e-9;

/** Forecast for one planet without new orders (REQ-N3.06). */
export interface PlanetForecast {
  /** Owner and ships at the end of the horizon. */
  owner: Owner;
  ships: number;
  /** Tick offset at which the current owner loses the planet, or null if it holds. */
  fallsAt: number | null;
  /** Fewest ships the current owner has there within the horizon (0 if it falls). */
  minShips: number;
  /** Ships the attacker holds right after the fall (0 if it holds): the defender lacked this many + 1. */
  deficit: number;
  /** Ships after each full second (index 0 = after 1 s). */
  shipsBySecond: number[];
  ownerBySecond: Owner[];
}

interface Arrival {
  tick: number;
  owner: Owner;
  ships: number;
}

/** Ticks until a flying fleet arrives where its flight ends, mirroring the simulation's movement. */
function arrival(state: GameState, config: GameConfig, fleet: Fleet): { tick: number; planetId: string } | null {
  if (fleet.battleId !== null) return null;
  let ticks = Math.max(1, Math.ceil((1 - EPSILON - fleet.progress) / progressPerTick(state, config, fleet)));
  let at = findPlanet(state, fleet.toId);
  for (const next of fleet.route) {
    // The flight ends at the first planet that is not the fleet's own (no flying through).
    if (!at || at.owner !== fleet.owner) break;
    const to = findPlanet(state, next);
    if (!to) break;
    const perTick = legSpeed(state, config, fleet.owner, at, to, false) / config.tickRate / Math.hypot(to.x - at.x, to.y - at.y);
    ticks += Math.ceil((1 - EPSILON) / perTick);
    at = to;
  }
  return at ? { tick: ticks, planetId: at.id } : null;
}

/**
 * Predicts every planet over `horizon` seconds from production, cap, flying fleets and running
 * battles, using the simulation's own battle and production steps. New orders are not included;
 * fleets held in route battles are left out (their arrival is unknown).
 */
export function forecast(state: GameState, config: GameConfig, horizon: number): Map<string, PlanetForecast> {
  const ticks = Math.round(horizon * config.tickRate);
  const arrivals = new Map<string, Arrival[]>();
  for (const f of state.fleets) {
    const a = arrival(state, config, f);
    if (!a || a.tick > ticks) continue;
    const list = arrivals.get(a.planetId) ?? [];
    list.push({ tick: a.tick, owner: f.owner, ships: f.ships });
    arrivals.set(a.planetId, list);
  }
  const result = new Map<string, PlanetForecast>();
  for (const planet of state.planets) result.set(planet.id, forecastPlanet(state, config, planet, arrivals.get(planet.id) ?? [], ticks));
  return result;
}

/**
 * Fast path for a planet without arrivals or battle: only production, which is exact in closed form
 * (one ship each time the accumulated progress passes a whole number, until the cap).
 */
function quietPlanet(config: GameConfig, planet: Planet, ticks: number): PlanetForecast {
  const cap = capOf(planet, config);
  const producing = producesFor(planet.owner, config) && planet.ships < cap;
  const rate = rateOf(planet, config) / config.tickRate;
  const at = (t: number) => (producing ? Math.min(cap, planet.ships + Math.floor(planet.productionProgress + rate * t + EPSILON)) : planet.ships);
  const shipsBySecond: number[] = [];
  const ownerBySecond: Owner[] = [];
  for (let t = config.tickRate; t <= ticks; t += config.tickRate) {
    shipsBySecond.push(at(t));
    ownerBySecond.push(planet.owner);
  }
  return { owner: planet.owner, ships: at(ticks), fallsAt: null, minShips: planet.ships, deficit: 0, shipsBySecond, ownerBySecond };
}

function forecastPlanet(state: GameState, config: GameConfig, planet: Planet, arrivals: Arrival[], ticks: number): PlanetForecast {
  const running = findBattle(state, planet.id);
  if (!running && arrivals.length === 0 && !planet.build) return quietPlanet(config, planet, ticks);
  // (A quiet fortress has nobody to shoot at.)
  // Local copy including upgrades and a running build (REQ-N4.12).
  const local = {
    owner: planet.owner,
    size: planet.size,
    ships: planet.ships,
    productionProgress: planet.productionProgress,
    type: planet.type,
    level: planet.level,
    build: planet.build ? { ...planet.build } : null,
    towerProgress: planet.towerProgress,
  };
  let siege: SiegeLike | null = running
    ? { attackers: running.attackers.map((a) => ({ owner: a.owner, ships: a.ships })), progress: running.progress, round: running.round, carry: running.carry ?? 0 }
    : null;
  const start = planet.owner;
  let shots = 0;
  let fallsAt: number | null = null;
  let deficit = 0;
  let minShips = planet.ships;
  const shipsBySecond: number[] = [];
  const ownerBySecond: Owner[] = [];
  const sorted = [...arrivals].sort((a, b) => a.tick - b.tick);
  let next = 0;
  for (let t = 1; t <= ticks; t++) {
    while (next < sorted.length && sorted[next].tick === t) {
      const a = sorted[next++];
      if (a.owner === local.owner) {
        local.ships += a.ships;
      } else {
        siege ??= { attackers: [], progress: 0, round: 0 };
        const side = siege.attackers.find((s) => s.owner === a.owner);
        if (side) side.ships += a.ships;
        else siege.attackers.push({ owner: a.owner, ships: a.ships });
      }
    }
    // The fortress's own tower shoots the besiegers (REQ-N5.15); fleets still on their way are left out.
    const tower = towerOf(local, config);
    if (tower && tower.rate > 0) {
      local.towerProgress += tower.rate / config.tickRate;
      while (local.towerProgress >= 1 - EPSILON && siege && siege.attackers.length > 0) {
        local.towerProgress = Math.max(0, local.towerProgress - 1);
        // Shots rotate among the smallest sides up to the tower's target count (REQ-N7.02).
        const smallest = [...siege.attackers].sort((a, b) => a.ships - b.ships).slice(0, tower.targets);
        const side = smallest[shots++ % smallest.length];
        side.ships -= 1;
        if (side.ships <= 0) siege.attackers = siege.attackers.filter((a) => a !== side);
      }
      local.towerProgress = Math.min(local.towerProgress, 1);
    }
    if (siege) {
      const r = siegeTick(local, siege, config);
      if (r.outcome === 'defended' || (r.outcome === 'captured' && siege.attackers.length === 0)) siege = null;
    }
    buildTick(local);
    if (config.battle.siegeProduction || !siege) productionTick(local, config);
    if (fallsAt === null && local.owner !== start) {
      fallsAt = t;
      deficit = local.ships + 1;
    }
    if (fallsAt === null) minShips = Math.min(minShips, local.ships);
    if (t % config.tickRate === 0) {
      shipsBySecond.push(local.ships);
      ownerBySecond.push(local.owner);
    }
  }
  return { owner: local.owner, ships: local.ships, fallsAt, minShips: fallsAt === null ? minShips : 0, deficit, shipsBySecond, ownerBySecond };
}

/** Ships a planet can give away now without falling within the horizon (REQ-N3.06). */
export function surplus(f: PlanetForecast, reserved = 0): number {
  return f.fallsAt === null ? Math.max(0, f.minShips - reserved) : 0;
}

/** Own planets the forecast sees fall: threats with the ships missing to hold them (REQ-N3.06). */
export function forecastThreats(state: GameState, fc: Map<string, PlanetForecast>, me: Owner, tickRate: number): Threat[] {
  const result: Threat[] = [];
  for (const planet of state.planets) {
    if (planet.owner !== me) continue;
    const f = fc.get(planet.id);
    if (!f || f.fallsAt === null) continue;
    result.push({ planet, hostile: f.deficit + planet.ships, eta: f.fallsAt / tickRate, deficit: f.deficit });
  }
  return result;
}
