import { describe, expect, it } from 'vitest';
import { defaultConfig, type MapSize } from '../src/config';
import { generateMap } from '../src/gen/generate';
import { resolveBattles } from '../src/sim/battle';
import { moveFleets } from '../src/sim/fleet';
import { resolveRouteBattles } from '../src/sim/route-battle';
import mapData from '../src/data/map-01.json';
import { parseMap } from '../src/sim/map';
import { buildRoutes, plan } from '../src/sim/routes';
import { send } from '../src/sim/send';
import { createGame } from '../src/sim/state';
import type { Fleet, GameState, MapDef } from '../src/sim/types';
import { config, planet } from './helpers';

const cfg = config({ routes: { ownFactor: 2, normalFactor: 1, spaceFactor: 0.5 } });

/** A line of planets a – b – c – d (routes only between neighbours) plus a far planet e off the line. */
function line(): GameState {
  const p = (id: string, x: number, y: number, owner: 'player' | 'enemy' | 'neutral', ships = 10) =>
    ({ id, name: id, x, y, size: 1 as const, owner, ships });
  const planets = [p('a', 100, 100, 'player'), p('b', 300, 100, 'player'), p('c', 500, 100, 'neutral'), p('d', 700, 100, 'enemy'), p('e', 300, 500, 'neutral')];
  const map: MapDef = { name: 'line', world: { width: 900, height: 700 }, planets, routes: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['b', 'e']] };
  return createGame(map);
}

function connected(map: MapDef): boolean {
  const seen = new Set([map.planets[0].id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [a, b] of map.routes) {
      if (seen.has(a) !== seen.has(b)) {
        seen.add(a);
        seen.add(b);
        grew = true;
      }
    }
  }
  return seen.size === map.planets.length;
}

describe('route network', () => {
  for (const size of ['s', 'm', 'l'] as MapSize[]) {
    it(`is connected and point-symmetric on generated maps (${size})`, () => {
      for (let seed = 0; seed < 200; seed++) {
        const map = generateMap(size, seed, defaultConfig);
        expect(connected(map)).toBe(true);
        const byPos = (x: number, y: number) => map.planets.find((q) => Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - y) < 1e-6)!.id;
        const keys = new Set(map.routes.map(([a, b]) => [a, b].sort().join('|')));
        for (const [a, b] of map.routes) {
          const pa = map.planets.find((q) => q.id === a)!;
          const pb = map.planets.find((q) => q.id === b)!;
          const twin = [byPos(map.world.width - pa.x, map.world.height - pa.y), byPos(map.world.width - pb.x, map.world.height - pb.y)];
          expect(keys.has(twin.sort().join('|'))).toBe(true);
        }
      }
    });
  }

  it('links the practice map as a chain', () => {
    const map = parseMap(mapData, defaultConfig);
    expect(map.routes).toEqual(buildRoutes(map.planets));
    expect(map.routes).toEqual([['home', 'neutral-a'], ['neutral-a', 'neutral-b'], ['neutral-b', 'enemy']]);
  });
});

describe('planning', () => {
  it('is fast in the own network and normal on other routes', () => {
    const state = line();
    const toB = plan(state, cfg, 'player', 'a', 'b')!;
    expect(toB.space).toBe(false);
    expect(toB.seconds).toBeCloseTo(200 / (200 * 2));
    const toC = plan(state, cfg, 'player', 'a', 'c')!;
    expect(toC.waypoints).toEqual(['b', 'c']);
    expect(toC.seconds).toBeCloseTo(0.5 + 1);
  });

  it('does not fly through foreign planets', () => {
    const state = line();
    const toD = plan(state, cfg, 'player', 'a', 'd')!;
    // The route via c (neutral) is closed; open space is the only way.
    expect(toD.space).toBe(true);
    expect(toD.waypoints).toEqual(['d']);
    expect(toD.seconds).toBeCloseTo(600 / 100);
  });

  it('prefers open space only when it is faster', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    const toD = plan(state, cfg, 'player', 'a', 'd')!;
    expect(toD.space).toBe(false);
    expect(toD.waypoints).toEqual(['b', 'c', 'd']);
  });
});

describe('flight along routes', () => {
  function run(state: GameState, ticks: number) {
    for (let i = 0; i < ticks; i++) moveFleets(state, cfg);
  }

  it('passes own planets and arrives at the target', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    send(state, cfg, 'player', ['a'], 'c', 1);
    run(state, 200);
    expect(state.fleets).toHaveLength(0);
    expect(planet(state, 'c').ships).toBe(20);
    expect(planet(state, 'b').ships).toBe(10);
  });

  it('stops and attacks when a waypoint was lost meanwhile', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    send(state, cfg, 'player', ['a'], 'd', 1);
    planet(state, 'b').owner = 'enemy';
    run(state, 200);
    expect(state.fleets).toHaveLength(0);
    expect(state.battles.map((b) => b.planetId)).toEqual(['b']);
  });
});

describe('route battles (REQ-N3.03)', () => {
  function fleet(id: number, owner: 'player' | 'enemy', ships: number, fromId: string, toId: string, progress: number): Fleet {
    return { id, owner, ships, fromId, toId, progress, targetId: toId, route: [], space: false, battleId: null };
  }

  /** Steps movement and route battles until the predicate holds; returns the tick count. */
  function until(state: GameState, done: () => boolean, max = 1000): number {
    let t = 0;
    while (!done() && t < max) {
      state.events = [];
      moveFleets(state, cfg);
      resolveRouteBattles(state, cfg);
      resolveBattles(state, cfg);
      t++;
    }
    return t;
  }

  it('head-on: both stop and fight over time; the survivor flies on to its target', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    planet(state, 'c').ships = 10;
    planet(state, 'd').ships = 4;
    send(state, cfg, 'player', ['c'], 'd', 1);
    send(state, cfg, 'enemy', ['d'], 'c', 1);
    until(state, () => state.routeBattles.length > 0);
    const battle = state.routeBattles[0];
    expect(battle.pos).toBeGreaterThan(0.4);
    expect(battle.pos).toBeLessThan(0.6);
    expect(state.fleets.every((f) => f.battleId === battle.id)).toBe(true);
    moveFleets(state, cfg);
    resolveRouteBattles(state, cfg);
    expect(state.routeBattles).toHaveLength(1); // takes time, not instant
    until(state, () => state.routeBattles.length === 0);
    expect(state.fleets).toHaveLength(1);
    expect(state.fleets[0].ships).toBe(6);
    expect(state.fleets[0].battleId).toBeNull();
    until(state, () => state.fleets.length === 0 && state.battles.length === 0);
    expect(planet(state, 'd').owner).toBe('player');
  });

  it('catching up on the same route also opens a battle', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    // Enemy ahead at half the route b → c (normal speed), player behind in its own network (×2).
    state.fleets.push(fleet(50, 'enemy', 3, 'b', 'c', 0.5));
    state.fleets.push(fleet(51, 'player', 8, 'b', 'c', 0.1));
    until(state, () => state.routeBattles.length > 0, 200);
    expect(state.routeBattles).toHaveLength(1);
    expect(state.routeBattles[0].pos).toBeGreaterThan(0.5);
  });

  it('blocks the route: later fleets of both sides join instead of passing', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    planet(state, 'c').ships = 40;
    planet(state, 'd').ships = 40;
    send(state, cfg, 'player', ['c'], 'd', 0.5);
    send(state, cfg, 'enemy', ['d'], 'c', 0.5);
    until(state, () => state.routeBattles.length > 0);
    send(state, cfg, 'player', ['c'], 'd', 0.5);
    send(state, cfg, 'enemy', ['d'], 'c', 0.5);
    until(state, () => state.fleets.every((f) => f.battleId !== null), 200);
    const battle = state.routeBattles[0];
    expect(battle.sides.map((s) => s.fleetIds.length)).toEqual([2, 2]);
  });

  it('a tie destroys both sides', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    planet(state, 'c').ships = 5;
    planet(state, 'd').ships = 5;
    send(state, cfg, 'player', ['c'], 'd', 1);
    send(state, cfg, 'enemy', ['d'], 'c', 1);
    until(state, () => state.fleets.length === 0, 400);
    expect(state.fleets).toHaveLength(0);
    expect(state.routeBattles).toHaveLength(0);
    expect(state.lost).toEqual({ player: 5, enemy: 5 });
  });

  it('fleets in open space never meet', () => {
    const state = line();
    const a = fleet(60, 'player', 5, 'a', 'd', 0);
    const b = fleet(61, 'enemy', 5, 'd', 'a', 0);
    a.space = true;
    b.space = true;
    state.fleets.push(a, b);
    until(state, () => state.fleets.length === 0, 400);
    expect(state.lost).toEqual({ player: 0, enemy: 0 });
  });

  it('is deterministic', () => {
    const run = () => {
      const state = line();
      planet(state, 'c').owner = 'player';
      planet(state, 'c').ships = 17;
      planet(state, 'd').ships = 13;
      send(state, cfg, 'player', ['c'], 'd', 0.7);
      send(state, cfg, 'enemy', ['d'], 'c', 0.9);
      until(state, () => state.fleets.length === 0 && state.battles.length === 0);
      return JSON.stringify(state);
    };
    expect(run()).toBe(run());
  });
});
