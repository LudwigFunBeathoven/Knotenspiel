import { describe, expect, it } from 'vitest';
import type { HistoryPoint } from '../src/game/match';
import { decisionPoint, leadChanges, quantile, smoothedLead } from '../src/game/metrics';

const h = (pairs: [number, number][]): HistoryPoint[] => pairs.map(([p, e], t) => ({ t, ships: { player: p, enemy: e } }));

describe('metrics', () => {
  it('smooths the lead over a window', () => {
    expect(smoothedLead(h([[10, 0], [0, 10], [0, 10]]), 'player', 'enemy', 2)).toEqual([10, 0, -10]);
  });

  it('counts lead changes and ignores ties', () => {
    expect(leadChanges([1, 2, 0, -1, -3, 0, 4])).toBe(2);
    expect(leadChanges([0, 0, 5])).toBe(0);
  });

  it('finds the point after which the winner leads for good', () => {
    expect(decisionPoint([-1, 1, -1, 2, 3, 4])).toBe(0.5);
    expect(decisionPoint([1, 1, 1, 1])).toBe(0);
    expect(decisionPoint([1, 1, 1, -1])).toBe(1);
  });

  it('computes quantiles with interpolation', () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([5, 1, 3], 0.9)).toBeCloseTo(4.6);
  });
});
