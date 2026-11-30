import type { GameConfig } from '../config';
import { battleRate } from './battle';
import { findPlanet } from './state';
import type { Fleet, GameState, Owner, RouteBattle } from './types';

const indexCache = new WeakMap<readonly (readonly [string, string])[], Map<string, [string, string]>>();

/** The stored route between two planets, if any, as [a, b]. O(1) via an index per route list. */
export function routeOf(state: GameState, x: string, y: string): [string, string] | null {
  let index = indexCache.get(state.routes);
  if (!index) {
    index = new Map();
    for (const r of state.routes) {
      index.set(`${r[0]}|${r[1]}`, r);
      index.set(`${r[1]}|${r[0]}`, r);
    }
    indexCache.set(state.routes, index);
  }
  return index.get(`${x}|${y}`) ?? null;
}

/** Position of a fleet on its current leg, measured from route end `a`. */
export function posOn(fleet: Fleet, a: string): number {
  return fleet.fromId === a ? fleet.progress : 1 - fleet.progress;
}

/** Sets a fleet to position `pos` (measured from `a`) on its current leg. */
export function placeAt(fleet: Fleet, a: string, pos: number): void {
  fleet.progress = fleet.fromId === a ? pos : 1 - pos;
}

export function battlePoint(state: GameState, battle: RouteBattle): { x: number; y: number } {
  const a = findPlanet(state, battle.a)!;
  const b = findPlanet(state, battle.b)!;
  return { x: a.x + (b.x - a.x) * battle.pos, y: a.y + (b.y - a.y) * battle.pos };
}

/** Adds a fleet to a route battle: its faction's side, or a new side. Holds the fleet. */
export function joinRouteBattle(battle: RouteBattle, fleet: Fleet): void {
  fleet.battleId = battle.id;
  const side = battle.sides.find((s) => s.owner === fleet.owner);
  if (side) side.fleetIds.push(fleet.id);
  else battle.sides.push({ owner: fleet.owner, fleetIds: [fleet.id] });
}

export function openRouteBattle(state: GameState, a: string, b: string, pos: number, fleets: Fleet[]): RouteBattle {
  const battle: RouteBattle = { id: state.nextBattleId++, a, b, pos, sides: [], progress: 0 };
  for (const f of fleets) {
    placeAt(f, a, pos);
    joinRouteBattle(battle, f);
  }
  state.routeBattles.push(battle);
  const point = battlePoint(state, battle);
  state.events.push({ type: 'route-battle', ...point, phase: 'start', owners: battle.sides.map((s) => s.owner), winner: null });
  return battle;
}

function sideShips(state: GameState, side: RouteBattle['sides'][number]): number {
  return side.fleetIds.reduce((sum, id) => sum + (state.fleets.find((f) => f.id === id)?.ships ?? 0), 0);
}

/** Removes one ship from the first fleet of a side that still has ships. */
function takeLoss(state: GameState, side: RouteBattle['sides'][number]): void {
  for (const id of side.fleetIds) {
    const fleet = state.fleets.find((f) => f.id === id);
    if (fleet && fleet.ships > 0) {
      fleet.ships -= 1;
      if (fleet.owner !== 'neutral') state.lost[fleet.owner as Exclude<Owner, 'neutral'>] += 1;
      return;
    }
  }
}

// Guards against float drift when summing per-tick fractions.
const EPSILON = 1e-9;

/**
 * Advances all route battles by one tick: 1:1 exchanges at the planet battle rate between the first
 * two sides. A side without ships drops out; when one side is left its fleets fly on along their
 * planned way, and on a tie all fleets are destroyed. Mutates the state.
 */
export function resolveRouteBattles(state: GameState, config: GameConfig): void {
  for (const battle of state.routeBattles) {
    const total = battle.sides.reduce((sum, s) => sum + sideShips(state, s), 0);
    battle.progress += battleRate(total, config) / config.tickRate;
    let losses = 0;
    while (battle.progress >= 1 - EPSILON && battle.sides.length >= 2) {
      battle.progress = Math.max(0, battle.progress - 1);
      takeLoss(state, battle.sides[0]);
      takeLoss(state, battle.sides[1]);
      losses += 1;
      battle.sides = battle.sides.filter((s) => sideShips(state, s) > 0);
    }
    battle.sides = battle.sides.filter((s) => sideShips(state, s) > 0);
    const point = battlePoint(state, battle);
    if (losses > 0) state.events.push({ type: 'route-battle-loss', ...point, losses });
    if (battle.sides.length <= 1) {
      const winner = battle.sides[0]?.owner ?? null;
      for (const f of state.fleets) if (f.battleId === battle.id) f.battleId = null;
      state.events.push({ type: 'route-battle', ...point, phase: 'end', owners: [], winner });
    }
  }
  state.routeBattles = state.routeBattles.filter((b) => b.sides.length >= 2);
  state.fleets = state.fleets.filter((f) => f.ships > 0);
}
