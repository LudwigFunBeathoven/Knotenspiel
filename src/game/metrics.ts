import type { Faction } from '../sim/types';
import type { HistoryPoint } from './match';

/** Moving average of the ship difference (a − b) over `window` samples (one sample per second). */
export function smoothedLead(history: readonly HistoryPoint[], a: Faction, b: Faction, window: number): number[] {
  const diff = history.map((p) => p.ships[a] - p.ships[b]);
  return diff.map((_, i) => {
    const from = Math.max(0, i - window + 1);
    const slice = diff.slice(from, i + 1);
    return slice.reduce((s, v) => s + v, 0) / slice.length;
  });
}

/** Number of times the leader changes, ignoring ties. */
export function leadChanges(lead: readonly number[]): number {
  let changes = 0;
  let last = 0;
  for (const v of lead) {
    const sign = Math.sign(v);
    if (sign === 0) continue;
    if (last !== 0 && sign !== last) changes += 1;
    last = sign;
  }
  return changes;
}

/**
 * Share of the game (0..1) after which the winner leads without interruption until the end.
 * `lead` is from the winner's perspective.
 */
export function decisionPoint(lead: readonly number[]): number {
  if (lead.length === 0) return 0;
  let i = lead.length;
  while (i > 0 && lead[i - 1] > 0) i -= 1;
  return i / lead.length;
}

export function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
