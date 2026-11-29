import type { GameConfig } from '../config';
import type { Planet } from '../sim/types';

/**
 * Returns the planet under a world position, or null.
 * `tolerance` extends each radius in world units so slightly missed clicks still count;
 * if several planets qualify, the nearest centre wins.
 */
export function planetAt(
  planets: readonly Planet[],
  config: GameConfig,
  x: number,
  y: number,
  tolerance: number,
): Planet | null {
  let best: Planet | null = null;
  let bestDist = Infinity;
  for (const p of planets) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= config.radiusBySize[p.size] + tolerance && d < bestDist) {
      best = p;
      bestDist = d;
    }
  }
  return best;
}
