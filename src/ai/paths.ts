import type { GameConfig } from '../config';
import type { Planet } from '../sim/types';

/**
 * Travel time between two planets in seconds. Part 2 flies in straight lines; part 3 replaces this
 * with route lengths. All AI code asks this module, never computes distances itself.
 */
export function travelSeconds(from: Planet, to: Planet, config: GameConfig): number {
  return Math.hypot(to.x - from.x, to.y - from.y) / config.fleetSpeed;
}
