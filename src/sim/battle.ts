import type { GameConfig } from '../config';
import { findBattle, findPlanet } from './state';
import type { Battle, Fleet, GameState, Planet } from './types';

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
    battle = { planetId: planet.id, attackers: [], progress: 0, round: 0 };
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

/**
 * Advances one battle by one tick. Each exchange removes one attacker ship and one defender ship;
 * with several attacking factions the exchanges rotate among them. When the garrison reaches zero,
 * the strongest attacker (earliest on ties) takes the planet with its remaining ships; other
 * attackers keep fighting the new owner. Returns false once the battle is over.
 */
function advanceBattle(state: GameState, config: GameConfig, battle: Battle): boolean {
  const planet = findPlanet(state, battle.planetId);
  if (!planet) return false;
  const total = planet.ships + attackingShips(battle);
  battle.progress += battleRate(total, config) / config.tickRate;

  let losses = 0;
  while (battle.progress >= 1 - EPSILON && planet.ships > 0 && battle.attackers.length > 0) {
    battle.progress = Math.max(0, battle.progress - 1);
    const side = battle.attackers[battle.round % battle.attackers.length];
    battle.round += 1;
    side.ships -= 1;
    planet.ships -= 1;
    losses += 1;
    if (side.owner !== 'neutral') state.lost[side.owner] += 1;
    if (planet.owner !== 'neutral') state.lost[planet.owner] += 1;
    battle.attackers = battle.attackers.filter((a) => a.ships > 0);
  }
  if (losses > 0) state.events.push({ type: 'battle-loss', planetId: planet.id, losses });

  if (battle.attackers.length === 0) {
    state.events.push({ type: 'battle-end', planetId: planet.id, outcome: 'defended', owner: planet.owner });
    return false;
  }
  if (planet.ships === 0) {
    let winner = battle.attackers[0];
    for (const a of battle.attackers) if (a.ships > winner.ships) winner = a;
    planet.owner = winner.owner;
    planet.ships = winner.ships;
    planet.productionProgress = 0;
    battle.attackers = battle.attackers.filter((a) => a !== winner);
    battle.progress = 0;
    state.events.push({ type: 'battle-end', planetId: planet.id, outcome: 'captured', owner: winner.owner });
    return battle.attackers.length > 0;
  }
  return true;
}

/** Advances all battles by one tick and removes finished ones. Mutates the state. */
export function resolveBattles(state: GameState, config: GameConfig): void {
  state.battles = state.battles.filter((b) => advanceBattle(state, config, b));
}
