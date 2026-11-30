import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { runSeries } from '../src/game/series';

const setup = { size: 's' as const, a: 'hard' as const, b: 'easy' as const, runs: 6, seed: 3, maxMinutes: 20 };

describe('runSeries', () => {
  it('gives the same report for the same seed', () => {
    expect(JSON.stringify(runSeries(setup, defaultConfig))).toBe(JSON.stringify(runSeries(setup, defaultConfig)));
  });

  it('alternates start positions and derives a distinct seed per game', () => {
    const { games } = runSeries(setup, defaultConfig);
    expect(games.map((g) => g.seatA)).toEqual(['player', 'enemy', 'player', 'enemy', 'player', 'enemy']);
    expect(new Set(games.map((g) => g.seed)).size).toBe(6);
  });

  it('plays 100 large games well within 5 minutes', () => {
    const t0 = performance.now();
    runSeries({ ...setup, size: 'l', a: 'normal', b: 'normal', runs: 20 }, defaultConfig);
    // 20 games measured; extrapolated to 100 they must stay below 300 s.
    expect(((performance.now() - t0) / 20) * 100).toBeLessThan(300_000);
  }, 120_000);
});
