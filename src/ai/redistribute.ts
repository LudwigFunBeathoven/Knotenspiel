import type { AiLevelSpec, GameConfig } from '../config';
import type { Faction, GameState, Planet } from '../sim/types';
import { planOf } from './paths';
import { terrain, type Situation } from './situation';

export interface Transfer {
  from: Planet;
  to: Planet;
  ships: number;
}

/**
 * Redistribution to the front (REQ-N3.07): hinterland planets send what they can spare through the
 * own network to front planets. Medium: to the nearest front planet. Hard: to the front planet with
 * the highest need weighted by its chokepoint value and distance.
 */
export function plannedTransfers(
  state: GameState,
  config: GameConfig,
  spec: AiLevelSpec,
  me: Faction,
  sit: Situation,
  giveOf: (p: Planet) => number,
): Transfer[] {
  if (spec.redistribute === 'none' || sit.front.size === 0) return [];
  const { choke } = terrain(state);
  const top = Math.max(...choke, 1e-9);
  const index = new Map(state.planets.map((p, i) => [p.id, i]));
  const fronts = state.planets.filter((p) => sit.front.has(p.id));
  const transfers: Transfer[] = [];
  for (const h of state.planets) {
    if (h.owner !== me || !sit.hinterland.has(h.id)) continue;
    const give = giveOf(h);
    if (give < config.ai.minTransfer) continue;
    let best: Planet | null = null;
    let bestScore = -Infinity;
    for (const f of fronts) {
      const plan = planOf(state, config, me, h, f);
      // Only through the own network: a route way whose stops are all own planets.
      if (!plan || plan.space || plan.waypoints.some((id) => state.planets[index.get(id)!].owner !== me)) continue;
      const score =
        spec.redistribute === 'nearest'
          ? -plan.seconds
          : ((sit.need.get(f.id) ?? 0) + 1) * (1 + config.ai.chokeWeight * (choke[index.get(f.id)!] / top)) / (1 + plan.seconds);
      if (score > bestScore) {
        bestScore = score;
        best = f;
      }
    }
    if (best) transfers.push({ from: h, to: best, ships: give });
  }
  return transfers;
}
