import { describe, expect, it } from 'vitest';
import { cutPlanets, hostileOnWay, spaceAllowed } from '../src/ai/network';
import { plannedTransfers } from '../src/ai/redistribute';
import { situation } from '../src/ai/situation';
import { defaultConfig } from '../src/config';
import { plan } from '../src/sim/routes';
import { createGame } from '../src/sim/state';
import type { GameState, MapDef, Owner, Route } from '../src/sim/types';
import { config } from './helpers';

const cfg = config({ ai: { ...defaultConfig.ai, frontReach: 1 } });

function graph(points: [string, number, number, Owner, number][], routes: Route[]): GameState {
  const planets = points.map(([id, x, y, owner, ships]) => ({ id, name: id, x, y, size: 1 as const, owner, ships }));
  const map: MapDef = { name: 't', world: { width: 2000, height: 1000 }, planets, routes };
  return createGame(map);
}

describe('network helpers (REQ-N3.08)', () => {
  it('finds planets whose loss splits a network', () => {
    const pts: [string, number, number, Owner, number][] = [['a', 100, 100, 'enemy', 5], ['b', 300, 100, 'enemy', 5], ['c', 500, 100, 'enemy', 5], ['d', 300, 300, 'enemy', 5]];
    const star = graph(pts, [['a', 'b'], ['b', 'c'], ['b', 'd']]);
    expect([...cutPlanets(star, 'enemy')]).toEqual(['b']);
    // Topology is cached per route list (one per map), so a different network is a new game.
    const meshed = graph(pts, [['a', 'b'], ['b', 'c'], ['b', 'd'], ['a', 'd'], ['c', 'd']]);
    expect(cutPlanets(meshed, 'enemy').size).toBe(0);
  });

  it('counts hostile fleets on the routes of a planned way', () => {
    const s = graph(
      [['a', 100, 100, 'player', 20], ['b', 300, 100, 'player', 5], ['c', 500, 100, 'enemy', 5]],
      [['a', 'b'], ['b', 'c']],
    );
    s.fleets.push({ id: 9, owner: 'enemy', ships: 7, fromId: 'c', toId: 'b', progress: 0.3, targetId: 'b', route: [], space: false, battleId: null });
    const way = plan(s, cfg, 'player', 'a', 'c')!;
    expect(way.waypoints).toEqual(['b', 'c']);
    expect(hostileOnWay(s, 'player', 'a', way)).toBe(7);
  });

  it('allows open space only when clearly faster or the only way', () => {
    expect(spaceAllowed({ waypoints: ['x'], space: true, seconds: 5, routeSeconds: 10 }, defaultConfig)).toBe(true);
    expect(spaceAllowed({ waypoints: ['x'], space: true, seconds: 9, routeSeconds: 10 }, defaultConfig)).toBe(false);
    expect(spaceAllowed({ waypoints: ['x'], space: true, seconds: 9, routeSeconds: Infinity }, defaultConfig)).toBe(true);
    expect(spaceAllowed({ waypoints: ['x'], space: false, seconds: 9, routeSeconds: 9 }, defaultConfig)).toBe(true);
  });
});

describe('redistribution (REQ-N3.07)', () => {
  // a (hinterland) – b (front, next to neutral c) – c neutral; d (front, next to enemy e) further away.
  const map = () =>
    graph(
      [
        ['a', 100, 100, 'player', 30], ['b', 300, 100, 'player', 5], ['c', 500, 100, 'neutral', 5],
        ['d', 100, 500, 'player', 5], ['e', 100, 700, 'enemy', 40],
      ],
      [['a', 'b'], ['b', 'c'], ['a', 'd'], ['d', 'e']],
    );

  it('Medium sends hinterland surplus to the nearest front planet', () => {
    const s = map();
    const sit = situation(s, cfg, 'player');
    const t = plannedTransfers(s, cfg, defaultConfig.ai.levels.normal, 'player', sit, (p) => p.ships - 2);
    expect(t.map((x) => [x.from.id, x.to.id, x.ships])).toEqual([['a', 'b', 28]]);
  });

  it('Hard sends to the front planet with the highest need', () => {
    const s = map();
    const sit = situation(s, cfg, 'player');
    expect(sit.need.get('d')).toBeGreaterThan(sit.need.get('b')!);
    const t = plannedTransfers(s, cfg, defaultConfig.ai.levels.hard, 'player', sit, (p) => p.ships - 2);
    expect(t.map((x) => [x.from.id, x.to.id])).toEqual([['a', 'd']]);
  });

  it('Easy does not redistribute; small surpluses stay', () => {
    const s = map();
    const sit = situation(s, cfg, 'player');
    expect(plannedTransfers(s, cfg, defaultConfig.ai.levels.easy, 'player', sit, (p) => p.ships)).toEqual([]);
    expect(plannedTransfers(s, cfg, defaultConfig.ai.levels.normal, 'player', sit, () => 2)).toEqual([]);
  });
});
