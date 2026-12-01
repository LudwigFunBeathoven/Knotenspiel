import { describe, expect, it } from 'vitest';
import { defaultConfig, type MapSize } from '../src/config';
import { generateMap } from '../src/gen/generate';
import { checkRules } from '../src/gen/rules';
import { diagonal, worldFor } from '../src/gen/world';
import { validateMap } from '../src/sim/map';
import { terrain } from '../src/ai/situation';
import { createGame } from '../src/sim/state';

const cfg = defaultConfig;
const SIZES: MapSize[] = ['s', 'm', 'l'];

describe('generateMap', () => {
  for (const size of SIZES) {
    it(`produces valid maps for 1000 seeds (size ${size})`, () => {
      const spec = cfg.mapGen.sizes[size];
      for (let seed = 0; seed < 1000; seed++) {
        const map = generateMap(size, seed, cfg);
        expect(() => validateMap(map, cfg)).not.toThrow();
        expect(checkRules(map, spec, cfg)).toEqual([]);
      }
    });
  }

  it('is deterministic: same size and seed give the same map', () => {
    for (const size of SIZES) {
      expect(JSON.stringify(generateMap(size, 4711, cfg))).toBe(JSON.stringify(generateMap(size, 4711, cfg)));
    }
    expect(JSON.stringify(generateMap('m', 1, cfg))).not.toBe(JSON.stringify(generateMap('m', 2, cfg)));
  });

  it('builds a large map in under 50 ms', () => {
    generateMap('l', 0, cfg); // warm-up
    let worst = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const t0 = performance.now();
      generateMap('l', seed, cfg);
      worst = Math.max(worst, performance.now() - t0);
    }
    expect(worst).toBeLessThan(50);
  });

  it('places a centre planet on medium and large maps only', () => {
    for (const size of SIZES) {
      const map = generateMap(size, 9, cfg);
      const centre = map.planets.find((p) => p.x === map.world.width / 2 && p.y === map.world.height / 2);
      expect(Boolean(centre)).toBe(cfg.mapGen.sizes[size].center);
    }
  });

  it('gives every planet a unique star name', () => {
    const map = generateMap('l', 3, cfg);
    expect(new Set(map.planets.map((p) => p.name)).size).toBe(map.planets.length);
  });
});

describe('worldFor', () => {
  it('scales the world with the longest flight', () => {
    for (const size of SIZES) {
      const w = worldFor(size, cfg);
      const flight = (diagonal(w) * cfg.mapGen.routeShareOfDiagonal) / cfg.fleetSpeed;
      expect(flight).toBeCloseTo(cfg.mapGen.sizes[size].longestFlight, 0);
    }
  });
});

describe('preset types (REQ-N5.09)', () => {
  const maps = (size: 's' | 'm' | 'l', n: number) => Array.from({ length: n }, (_, i) => generateMap(size, i + 1, defaultConfig));

  it('about 20 % of the planets apart from the starts on Mittel and Groß, at least one per side on Klein; level 1, higher garrison', () => {
    for (const size of ['m', 'l'] as const) {
      for (const map of maps(size, 200)) {
        const share = map.planets.filter((p) => p.type).length / (map.planets.length - 2);
        expect(share, `${size} ${map.name}`).toBeGreaterThanOrEqual(0.15);
        expect(share, `${size} ${map.name}`).toBeLessThanOrEqual(0.25);
      }
    }
    for (const map of maps('s', 200)) expect(map.planets.filter((p) => p.type).length).toBeGreaterThanOrEqual(2);
    for (const map of maps('l', 20)) {
      for (const p of map.planets.filter((q) => q.type)) {
        expect(p.level).toBe(1);
        expect(p.owner).toBe('neutral');
      }
    }
  });

  it('never on start planets or their neighbours; symmetric; fortresses on the top chokepoints', () => {
    const ranks: number[] = [];
    for (const size of ['s', 'm', 'l'] as const) {
      for (const map of maps(size, 200)) {
        const starts = map.planets.filter((p) => p.owner !== 'neutral').map((p) => p.id);
        const near = new Set(map.routes.flatMap(([a, b]) => (starts.includes(a) ? [b] : starts.includes(b) ? [a] : [])));
        for (const p of map.planets.filter((q) => q.type)) expect(near.has(p.id) || starts.includes(p.id)).toBe(false);
        expect(checkRules(map, defaultConfig.mapGen.sizes[size], defaultConfig)).toEqual([]);
        const { choke } = terrain(createGame(map));
        const sorted = [...choke].sort((a, b) => b - a);
        map.planets.forEach((p, i) => p.type === 'fortress' && ranks.push(sorted.indexOf(choke[i]) / map.planets.length));
      }
    }
    ranks.sort((a, b) => a - b);
    expect(ranks[Math.floor(ranks.length / 2)]).toBeLessThan(0.2);
  });

  it('the map check rejects asymmetric preset types', () => {
    const map = generateMap('m', 3, defaultConfig);
    const typed = map.planets.find((p) => p.type && p.x !== map.world.width / 2)!;
    typed.type = typed.type === 'relay' ? 'fortress' : 'relay';
    expect(checkRules(map, defaultConfig.mapGen.sizes.m, defaultConfig).some((e) => e.includes('symmetric'))).toBe(true);
  });
});
