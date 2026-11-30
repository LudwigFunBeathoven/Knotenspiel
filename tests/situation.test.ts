import { describe, expect, it } from 'vitest';
import { hostileBorder, situation, terrain } from '../src/ai/situation';
import { defaultConfig } from '../src/config';
import { generateMap } from '../src/gen/generate';
import { createGame } from '../src/sim/state';
import type { GameState, MapDef, Owner, Route } from '../src/sim/types';
import { config } from './helpers';

const cfg = config({ ai: { ...defaultConfig.ai, frontReach: 1 } });

function graph(points: [string, number, number, Owner][], routes: Route[]): GameState {
  const planets = points.map(([id, x, y, owner]) => ({ id, name: id, x, y, size: 1 as const, owner, ships: 10 }));
  const map: MapDef = { name: 't', world: { width: 2000, height: 1000 }, planets, routes };
  return createGame(map);
}

const chokeOf = (state: GameState, id: string) => terrain(state).choke[state.planets.findIndex((p) => p.id === id)];

describe('terrain: chokepoint value', () => {
  it('chain: the middle is the strongest chokepoint, the ends are none', () => {
    const s = graph(
      [['a', 100, 100, 'player'], ['b', 300, 100, 'neutral'], ['c', 500, 100, 'neutral'], ['d', 700, 100, 'neutral'], ['e', 900, 100, 'enemy']],
      [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']],
    );
    expect(chokeOf(s, 'c')).toBeGreaterThan(chokeOf(s, 'b'));
    expect(chokeOf(s, 'b')).toBeGreaterThan(0);
    expect(chokeOf(s, 'a')).toBe(0);
    expect(terrain(s).routeDistance[0 * 5 + 4]).toBe(800);
  });

  it('hourglass: the connector is the top chokepoint', () => {
    const s = graph(
      [
        ['l1', 100, 100, 'player'], ['l2', 100, 300, 'neutral'], ['l3', 300, 200, 'neutral'],
        ['x', 500, 200, 'neutral'],
        ['r1', 700, 200, 'neutral'], ['r2', 900, 100, 'neutral'], ['r3', 900, 300, 'enemy'],
      ],
      [['l1', 'l2'], ['l2', 'l3'], ['l1', 'l3'], ['l3', 'x'], ['x', 'r1'], ['r1', 'r2'], ['r2', 'r3'], ['r1', 'r3']],
    );
    const values = s.planets.map((p) => chokeOf(s, p.id));
    expect(Math.max(...values)).toBe(chokeOf(s, 'x'));
    expect(terrain(s).chokepoints.has(s.planets.findIndex((p) => p.id === 'x'))).toBe(true);
    expect(chokeOf(s, 'l1')).toBe(0);
  });

  it('ring: all planets are equal', () => {
    const pts: [string, number, number, Owner][] = Array.from({ length: 6 }, (_, i) => [
      `p${i}`, 500 + 300 * Math.cos((i * Math.PI) / 3), 500 + 300 * Math.sin((i * Math.PI) / 3), i === 0 ? 'player' : i === 3 ? 'enemy' : 'neutral',
    ]);
    const routes: Route[] = Array.from({ length: 6 }, (_, i) => [`p${i}`, `p${(i + 1) % 6}`]);
    const s = graph(pts, routes);
    const values = s.planets.map((p) => chokeOf(s, p.id));
    for (const v of values) expect(v).toBeCloseTo(values[0], 9);
  });

  it('is computed for a large map in under 20 ms', () => {
    let worst = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createGame(generateMap('l', seed, defaultConfig));
      const t0 = performance.now();
      terrain(s);
      worst = Math.max(worst, performance.now() - t0);
    }
    expect(worst).toBeLessThan(20);
  });
});

describe('situation: front and hinterland', () => {
  const chain = () =>
    graph(
      [['a', 100, 100, 'player'], ['b', 300, 100, 'player'], ['c', 500, 100, 'player'], ['d', 700, 100, 'enemy'], ['e', 900, 100, 'neutral']],
      [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']],
    );

  it('own planets next to foreign ones are front, the rest hinterland', () => {
    const sit = situation(chain(), cfg, 'player');
    expect([...sit.front]).toEqual(['c']);
    expect([...sit.hinterland].sort()).toEqual(['a', 'b']);
  });

  it('a neutral neighbour also makes a planet front (decision E16)', () => {
    const s = chain();
    s.planets.find((p) => p.id === 'c')!.owner = 'neutral';
    expect([...situation(s, cfg, 'player').front]).toEqual(['b']);
  });

  it('need is the hostile strength in reach minus own ships', () => {
    const s = chain();
    s.planets.find((p) => p.id === 'd')!.ships = 30;
    // 30 hostile ships within reach (200 units) of c, 80 % assumed to strike, c holds 10.
    expect(situation(s, cfg, 'player').need.get('c')).toBe(14);
  });

  it('a target linking two own parts is marked', () => {
    const s = chain();
    s.planets.find((p) => p.id === 'b')!.owner = 'neutral';
    const sit = situation(s, cfg, 'player');
    expect(sit.links.get('b')).toBe(2);
    expect(sit.links.get('e')).toBe(0);
  });
});

describe('hostile border (decision E17)', () => {
  it('counts only own planets with a route to an enemy planet', () => {
    const s = graph(
      [['a', 100, 100, 'player'], ['b', 300, 100, 'player'], ['c', 500, 100, 'neutral'], ['d', 300, 300, 'enemy']],
      [['a', 'b'], ['b', 'c'], ['b', 'd'], ['a', 'c']],
    );
    expect([...hostileBorder(s, 'player')]).toEqual(['b']);
    expect([...situation(s, cfg, 'player').front].sort()).toEqual(['a', 'b']);
  });
});
