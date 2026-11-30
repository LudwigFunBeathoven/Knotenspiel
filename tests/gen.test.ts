import { describe, expect, it } from 'vitest';
import { defaultConfig, type MapSize } from '../src/config';
import { generateMap } from '../src/gen/generate';
import { checkRules } from '../src/gen/rules';
import { diagonal, worldFor } from '../src/gen/world';
import { validateMap } from '../src/sim/map';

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
