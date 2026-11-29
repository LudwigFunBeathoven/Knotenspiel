import { describe, expect, it } from 'vitest';
import { defaultConfig, type MapSize } from '../src/config';
import { generateMap } from '../src/gen/generate';
import { moveFleets } from '../src/sim/fleet';
import mapData from '../src/data/map-01.json';
import { parseMap } from '../src/sim/map';
import { buildRoutes, plan } from '../src/sim/routes';
import { send } from '../src/sim/send';
import { createGame } from '../src/sim/state';
import type { GameState, MapDef } from '../src/sim/types';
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

  it('hostile fleets meeting on a route fight 1:1 and the survivor flies on', () => {
    const state = line();
    planet(state, 'c').owner = 'player';
    planet(state, 'd').ships = 4;
    planet(state, 'c').ships = 10;
    send(state, cfg, 'player', ['c'], 'd', 1); // 10 ships c → d
    send(state, cfg, 'enemy', ['d'], 'c', 1); // 4 ships d → c
    const clashes: number[] = [];
    for (let i = 0; i < 60 && state.fleets.length > 0; i++) {
      state.events = [];
      moveFleets(state, cfg);
      for (const e of state.events) if (e.type === 'clash') clashes.push(e.losses);
    }
    expect(clashes).toEqual([4]);
    expect(state.lost.enemy).toBe(4);
  });
});
