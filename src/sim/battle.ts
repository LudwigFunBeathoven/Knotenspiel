import type { GameConfig } from '../config';
import { findBattle, findPlanet } from './state';
import { defenderStrength } from './types-effects';
import type { Battle, Fleet, GameState, Owner, Planet, PlanetType } from './types';
import { captureLoss, onCaptured } from './upgrade';

// Guards against float drift when summing per-tick fractions.
const EPSILON = 1e-9;

/** Exchanges per second (ships lost by each side) for a battle with `total` ships involved. */
export function battleRate(total: number, config: GameConfig): number {
  return config.battle.baseRate + config.battle.perShip * total;
}

/**
 * A hostile fleet arrives at `planet`: it joins the running battle there or opens one.
 * Fleets of a faction already attacking merge with that side.
 */
export function joinBattle(state: GameState, planet: Planet, fleet: Fleet, angle: number): void {
  let battle = findBattle(state, planet.id);
  if (!battle) {
    // The exchange rotation starts at the tick, not at the first side in the list: mirrored fleets
    // arriving in the same tick join in fleet-list order (REQ-N6.13).
    battle = { planetId: planet.id, attackers: [], progress: 0, round: state.tick };
    state.battles.push(battle);
  }
  const side = battle.attackers.find((a) => a.owner === fleet.owner);
  if (side) side.ships += fleet.ships;
  else battle.attackers.push({ owner: fleet.owner, ships: fleet.ships, angle });
}

/** Ships still fighting as attackers, by owner (used by elimination and AI estimates). */
export function attackingShips(battle: Battle): number {
  return battle.attackers.reduce((sum, a) => sum + a.ships, 0);
}

/** What a planet battle needs to know about the planet; shared with the AI forecast. */
export interface DefenderLike {
  owner: Owner;
  ships: number;
  productionProgress: number;
  type?: PlanetType;
  level?: number;
  build?: Planet['build'];
}

/** What a planet battle needs to know about the attackers; shared with the AI forecast. */
export interface SiegeLike {
  attackers: { owner: Owner; ships: number }[];
  progress: number;
  round: number;
  carry?: number;
}

export interface SiegeTick {
  /** Exchanges in this tick. */
  losses: number;
  /** Ships lost per attacking owner. */
  attackerLosses: Map<Owner, number>;
  /** Owner of the defending garrison during the exchanges. */
  defender: Owner;
  outcome: 'ongoing' | 'defended' | 'captured';
}

/**
 * One tick of a planet battle, without side effects beyond the two objects. Each exchange removes one
 * defender ship and one attacker ship, at a fortress `strength` attacker ships (REQ-N5.04; fractions
 * carry over to the next exchange). With several attacking factions the exchanges rotate among them.
 * When the garrison reaches zero, the strongest attacker takes the planet with its
 * remaining ships; other attackers keep fighting the new owner.
 */
export function siegeTick(planet: DefenderLike, siege: SiegeLike, config: GameConfig): SiegeTick {
  const defender = planet.owner;
  const strength = defenderStrength(planet, config);
  const total = planet.ships + siege.attackers.reduce((s, a) => s + a.ships, 0);
  siege.progress += battleRate(total, config) / config.tickRate;
  const attackerLosses = new Map<Owner, number>();
  let losses = 0;
  while (siege.progress >= 1 - EPSILON && planet.ships > 0 && siege.attackers.length > 0) {
    siege.progress = Math.max(0, siege.progress - 1);
    // Canonical order by owner, so the turn does not follow the order of arrival (REQ-N6.13).
    const turn = siege.attackers.length > 1 ? [...siege.attackers].sort((x, y) => (x.owner < y.owner ? -1 : x.owner > y.owner ? 1 : 0)) : siege.attackers;
    const side = turn[siege.round % turn.length];
    siege.round += 1;
    const owed = strength + (siege.carry ?? 0);
    const loss = Math.floor(owed + EPSILON);
    siege.carry = Math.max(0, owed - loss);
    const taken = Math.min(side.ships, loss);
    side.ships -= taken;
    planet.ships -= 1;
    losses += 1;
    attackerLosses.set(side.owner, (attackerLosses.get(side.owner) ?? 0) + taken);
    siege.attackers = siege.attackers.filter((a) => a.ships > 0);
  }
  if (planet.ships === 0) {
    // Equal strongest attackers destroy each other, as on routes; the next strongest may take the
    // planet. No tie follows the order of arrival (REQ-N6.13).
    for (;;) {
      const most = Math.max(0, ...siege.attackers.map((a) => a.ships));
      const tied = siege.attackers.filter((a) => a.ships === most);
      if (tied.length < 2) break;
      for (const a of tied) attackerLosses.set(a.owner, (attackerLosses.get(a.owner) ?? 0) + a.ships);
      siege.attackers = siege.attackers.filter((a) => !tied.includes(a));
    }
  }
  if (siege.attackers.length === 0) return { losses, attackerLosses, defender, outcome: 'defended' };
  if (planet.ships === 0) {
    const winner = siege.attackers.reduce((w, a) => (a.ships > w.ships ? a : w));
    planet.owner = winner.owner;
    planet.ships = winner.ships;
    planet.productionProgress = 0;
    // The capture costs a level, ends the capital and aborts a running build (REQ-N5.08).
    if (planet.type !== undefined) captureLoss(planet as { type: PlanetType; level: number });
    siege.attackers = siege.attackers.filter((a) => a !== winner);
    siege.progress = 0;
    siege.carry = 0;
    return { losses, attackerLosses, defender, outcome: 'captured' };
  }
  return { losses, attackerLosses, defender, outcome: 'ongoing' };
}

/** Advances one battle by one tick (see siegeTick) and records losses and events. */
function advanceBattle(state: GameState, config: GameConfig, battle: Battle): boolean {
  const planet = findPlanet(state, battle.planetId);
  if (!planet) return false;
  const before = { type: planet.type, level: planet.level, build: planet.build };
  const tick = siegeTick(planet, battle, config);
  for (const [owner, n] of tick.attackerLosses) if (owner !== 'neutral') state.lost[owner] += n;
  if (tick.defender !== 'neutral') state.lost[tick.defender] += tick.losses;
  if (tick.losses > 0) state.events.push({ type: 'battle-loss', planetId: planet.id, losses: tick.losses, attackers: Object.fromEntries(tick.attackerLosses) });
  if (tick.outcome === 'defended') {
    state.events.push({ type: 'battle-end', planetId: planet.id, outcome: 'defended', owner: planet.owner });
    return false;
  }
  if (tick.outcome === 'captured') {
    onCaptured(state, planet, tick.defender, before);
    state.events.push({ type: 'battle-end', planetId: planet.id, outcome: 'captured', owner: planet.owner });
    return battle.attackers.length > 0;
  }
  return true;
}

/** Advances all battles by one tick and removes finished ones. Mutates the state. */
export function resolveBattles(state: GameState, config: GameConfig): void {
  state.battles = state.battles.filter((b) => advanceBattle(state, config, b));
}
