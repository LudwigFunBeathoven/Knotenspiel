import type { GameConfig } from '../config';
import type { Planet } from '../sim/types';

/**
 * Returns the planet under a world position, or null.
 * Each planet's hit radius is its drawn radius plus `tolerance`, but at least `minRadius`
 * (all in world units). If several planets qualify, the nearest centre wins.
 */
export function planetAt(
  planets: readonly Planet[],
  config: GameConfig,
  x: number,
  y: number,
  tolerance: number,
  minRadius = 0,
): Planet | null {
  let best: Planet | null = null;
  let bestDist = Infinity;
  for (const p of planets) {
    const d = Math.hypot(p.x - x, p.y - y);
    const r = Math.max(config.radiusBySize[p.size] + tolerance, minRadius);
    if (d <= r && d < bestDist) {
      best = p;
      bestDist = d;
    }
  }
  return best;
}
