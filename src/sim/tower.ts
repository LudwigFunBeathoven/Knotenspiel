import type { GameConfig } from '../config';
import { findPlanet } from './state';
import type { AttackerSide, Battle, Faction, Fleet, GameState, Planet } from './types';

// Guards against float drift when summing per-tick fractions.
const EPSILON = 1e-9;

type Target =
  | { kind: 'fleet'; fleet: Fleet; ships: number; distance: number; x: number; y: number }
  | { kind: 'siege'; battle: Battle; side: AttackerSide; ships: number; distance: number; x: number; y: number };

/** Position of a fleet on its current leg (routes and open space are straight lines). */
export function fleetPosition(state: GameState, fleet: Fleet): { x: number; y: number } | null {
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return null;
  return { x: from.x + (to.x - from.x) * fleet.progress, y: from.y + (to.y - from.y) * fleet.progress };
}

/** Range and shots per second of a fortress tower (REQ-N5.05). */
export function towerOf(p: Pick<Planet, 'type' | 'level'>, config: GameConfig): { range: number; rate: number } | null {
  if (p.type !== 'fortress') return null;
  const f = config.types.fortress;
  const i = Math.min(Math.max(1, p.level), f.towerRange.length) - 1;
  return { range: f.towerRange[i], rate: f.towerRate[i] };
}

/**
 * Hostile targets in range: fleets (flying, in open space or held in route battles) and attackers
 * besieging a planet in range, the fortress itself included. Hostile means not the fortress's owner;
 * a neutral fortress fires at every faction.
 */
function targets(state: GameState, fort: Planet, range: number): Target[] {
  const result: Target[] = [];
  for (const fleet of state.fleets) {
    if (fleet.owner === fort.owner || fleet.ships <= 0) continue;
    const pos = fleetPosition(state, fleet);
    if (!pos) continue;
    const distance = Math.hypot(pos.x - fort.x, pos.y - fort.y);
    if (distance <= range + EPSILON) result.push({ kind: 'fleet', fleet, ships: fleet.ships, distance, ...pos });
  }
  for (const battle of state.battles) {
    const planet = findPlanet(state, battle.planetId);
    if (!planet) continue;
    const distance = Math.hypot(planet.x - fort.x, planet.y - fort.y);
    if (distance > range + EPSILON) continue;
    for (const side of battle.attackers) {
      if (side.owner === fort.owner || side.ships <= 0) continue;
      result.push({ kind: 'siege', battle, side, ships: side.ships, distance, x: planet.x, y: planet.y });
    }
  }
  return result;
}

/**
 * The smallest hostile group in range, the nearest on ties. A full tie (mirrored fleets on a mirrored
 * map) picks in canonical order, rotated with tick and shot count: no faction is hit first because
 * of its place in the fleet list (REQ-N6.13).
 */
function pick(list: Target[], shot: number): Target | null {
  let best: Target[] = [];
  for (const t of list) {
    const b = best[0];
    if (!b || t.ships < b.ships || (t.ships === b.ships && t.distance < b.distance - EPSILON)) best = [t];
    else if (t.ships === b.ships && Math.abs(t.distance - b.distance) <= EPSILON) best.push(t);
  }
  if (best.length < 2) return best[0] ?? null;
  // Canonical order (owner, then group), so the choice does not depend on the fleet list.
  const ownerOf = (t: Target) => (t.kind === 'fleet' ? t.fleet.owner : t.side.owner);
  const idOf = (t: Target) => (t.kind === 'fleet' ? t.fleet.id : -1);
  best.sort((x, y) => (ownerOf(x) < ownerOf(y) ? -1 : ownerOf(x) > ownerOf(y) ? 1 : idOf(x) - idOf(y)));
  return best[shot % best.length];
}

/**
 * One tick of all fortress towers (REQ-N5.05): each accumulates rate / tickRate shots and destroys one
 * ship of its target per shot. Without a target a tower keeps at most one shot ready. Runs after fleet
 * movement and before the battles; emptied flying fleets disappear, emptied fleets in route battles and
 * emptied besieging sides are cleared by the battles. Mutates the state.
 */
export function fireTowers(state: GameState, config: GameConfig): void {
  let emptied = false;
  for (const fort of state.planets) {
    const tower = towerOf(fort, config);
    if (!tower || tower.rate <= 0) continue;
    fort.towerProgress += tower.rate / config.tickRate;
    while (fort.towerProgress >= 1 - EPSILON) {
      const target = pick(targets(state, fort, tower.range), state.tick + fort.towerShots);
      if (!target) {
        fort.towerProgress = Math.min(fort.towerProgress, 1);
        break;
      }
      fort.towerProgress = Math.max(0, fort.towerProgress - 1);
      fort.towerShots += 1;
      const victim = target.kind === 'fleet' ? target.fleet.owner : target.side.owner;
      if (target.kind === 'fleet') {
        target.fleet.ships -= 1;
        if (target.fleet.ships <= 0) emptied = true;
      } else {
        target.side.ships -= 1;
        if (target.side.ships <= 0) target.battle.attackers = target.battle.attackers.filter((a) => a !== target.side);
      }
      if (victim !== 'neutral') state.lost[victim as Faction] += 1;
      state.events.push({ type: 'tower-hit', planetId: fort.id, owner: fort.owner, victim, x: target.x, y: target.y });
    }
  }
  if (emptied) state.fleets = state.fleets.filter((f) => f.ships > 0 || f.battleId !== null);
}
